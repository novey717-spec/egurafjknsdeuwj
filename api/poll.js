// Ommaviy so'rovnoma: profilga qo'yiladigan havola, 6/12/24/48 soatdan keyin tugaydi
const db = require('../lib/db');
const G = require('../lib/game');
const { getUser } = require('../lib/auth');
const { ok, fail, body, guard } = require('../lib/http');
const { waitUntil, getJSON, setJSON } = require('../lib/cache');
const { finalizePollWithResults, maybeSweep } = require('../lib/finish');

const HOURS = [6, 12, 24, 48];
const DAILY_LIMIT = 5;

// --- Kesh: so'rovnoma o'qish Neon'ga tegmaydi ---
// pm:<id>  — savollar va sozlamalar (o'zgarmaydi), muddat tugaguncha
// pc:<id>  — natijalar (counts + voters), har ovozda yangilanadi
// pv:<id>:<uid> — "bu odam ovoz bergan" belgisi
const META_COLS = 'id, owner_id, owner_name, title, anon, reveal, questions, expires_at';
const ttlUntil = exp => Math.min(49 * 3600, Math.max(60, (new Date(exp) - Date.now()) / 1000 + 600));

async function getMeta(id) {
  let m = await getJSON('pm:' + id);
  if (m) return m.deleted ? null : m;
  m = await db.one(`select ${META_COLS} from polls where id=$1`, [id]);
  if (m) await setJSON('pm:' + id, m, ttlUntil(m.expires_at));
  return m;
}
async function getCounts(id, fromDb) {
  if (!fromDb) { const c = await getJSON('pc:' + id); if (c) return c; }
  const r = await db.one('select counts, voters from polls where id=$1', [id]);
  if (r) await putCounts(id, r, true);
  return r;
}
async function putCounts(id, c, force) {
  if (!force) {
    // Bir vaqtda kelgan ovozlarda eski natija yangisining ustiga yozilmasin
    const cur = await getJSON('pc:' + id);
    if (cur && cur.voters > c.voters) return;
  }
  await setJSON('pc:' + id, { counts: c.counts, voters: c.voters }, 600);
}
async function hasVoted(id, uid, hint) {
  if (await getJSON('pv:' + id + ':' + uid)) return true;
  if (!hint) return false; // yangi odam: bazaga bormaymiz, ovoz berganda baribir tekshiriladi
  const m = await db.one('select 1 from poll_marks where id=$1 and uid=$2', [id, uid]);
  if (m) await markVoted(id, uid);
  return !!m;
}
const markVoted = (id, uid, exp) => setJSON('pv:' + id + ':' + uid, 1, exp ? ttlUntil(exp) : 48 * 3600);

function view(m, me, answered, c, details) {
  const owner = m.owner_id === me.uid;
  const v = {
    id: m.id, title: m.title, ownerName: m.owner_name, anon: m.anon, owner,
    questions: m.questions.map(q => ({ t: q.t, text: q.text, custom: q.custom, opts: q.opts || null })),
    expiresAt: m.expires_at, answered: !!answered, voters: c ? c.voters : null,
    reveal: m.reveal === 'end' ? 'end' : 'live'
  };
  // "Natija soati" rejimi: muddat tugaguncha (yoki yopilguncha) natijani HECH KIM ko'rmaydi, hatto egasi ham —
  // keyin natija faqat egasiga bot orqali keladi
  if (v.reveal === 'end') return v;
  if ((owner || answered) && c) v.results = G.results(m.questions, c.counts, [], null);
  if (owner && !m.anon && details) {
    // Ochiq rejimda faqat egasi kim nima deb javob berganini ko'radi
    v.details = details.map(d => ({ name: d.name, answers: d.answers }));
  }
  return v;
}


module.exports = async (req, res) => {
  try {
    const me = getUser(req);
    if (!me) return fail(res, 401, 'Avval Telegram orqali kiring');
    maybeSweep(waitUntil, req.method !== 'GET');

    if (req.method === 'GET' && req.query.mine) {
      // Bosh sahifadagi "Faol so'rovnomalaring" ro'yxati
      const rows = await db.q(
        `select p.id, p.title, p.expires_at, p.created_at, p.voters
         from polls p where p.owner_id=$1 and p.expires_at > now() order by p.created_at desc limit 5`, [me.uid]);
      return ok(res, { polls: rows });
    }

    if (req.method === 'GET') {
      const id = String(req.query.id || '').slice(0, 12);
      const m = await getMeta(id);
      if (!m) return fail(res, 404, "So'rovnoma topilmadi yoki muddati tugagan");
      if (new Date(m.expires_at) < new Date()) {
        waitUntil(finalizePollWithResults(id).catch(e => console.error(e)));
        return fail(res, 410, "Bu so'rovnoma tugagan. Natijalar egasiga yuborildi ✅");
      }
      if (m.owner_id === me.uid) {
        // Egasi har doim aniq (bazadagi) natijani ko'radi — egasi bitta, yuk kam
        const c = await getCounts(id, true);
        const answered = await hasVoted(id, me.uid, true);
        // Ochiq rejim: "kim nima dedi" — 10 kishigacha hammasi, undan ko'p bo'lsa 5 tadan sahifalab (eng yangisi birinchi)
        let details = null, dpage = 0, dpages = 1;
        if (!m.anon && m.reveal !== 'end') {
          const n = c ? c.voters : 0;
          const size = n > 10 ? 5 : 10;
          dpages = Math.max(1, Math.ceil(n / size));
          dpage = Math.min(Math.max(0, parseInt(req.query.dp, 10) || 0), dpages - 1);
          details = await db.q('select name, answers from poll_marks where id=$1 order by at desc, uid limit $2 offset $3', [id, size, dpage * size]);
        }
        return ok(res, Object.assign(view(m, me, answered, c, details), details ? { dpage, dpages } : {}));
      }
      const answered = await hasVoted(id, me.uid, req.query.voted === '1');
      // Javob bermagan yangi odam: Neon'ga umuman tegmaymiz (faqat kesh)
      const c = answered ? await getCounts(id, false) : await getJSON('pc:' + id);
      return ok(res, view(m, me, answered, c, null));
    }

    const b = await body(req);

    if (b.a === 'create') {
      const err = await guard(me, { needTelegram: true });
      if (err) return fail(res, 403, err);
      const hours = Number(b.hours);
      if (!HOURS.includes(hours)) return fail(res, 400, 'Muddatni tanlang: 6, 12, 24 yoki 48 soat');
      const v = G.validateQuestions(b.questions, 'poll');
      if (v.error) return fail(res, 400, v.error);
      const title = G.clean(b.title, 80) || "So'rovnoma";
      const reveal = b.reveal === 'live' ? 'live' : 'end';
      if (G.isBad(title)) return fail(res, 400, "Sarlavhada nojo'ya so'z bor");
      const recent = await db.one("select count(*)::int n from polls where owner_id=$1 and created_at > now() - interval '24 hours'", [me.uid]);
      if (recent.n >= DAILY_LIMIT) return fail(res, 429, `Bir kunda ko'pi bilan ${DAILY_LIMIT} ta so'rovnoma yaratish mumkin`);
      let created = null;
      for (let i = 0; i < 4 && !created; i++) {
        created = await db.one(
          `insert into polls(id, owner_id, owner_name, title, anon, questions, counts, expires_at, reveal)
           values($1,$2,$3,$4,$5,$6,$7, now() + ($8 || ' hours')::interval, $9) on conflict(id) do nothing returning *`,
          [G.code(8), me.uid, me.name, title, b.anon !== false, JSON.stringify(v.questions), JSON.stringify(G.emptyCounts(v.questions)), String(hours), reveal]);
      }
      if (!created) return fail(res, 500, "Yaratib bo'lmadi, qayta urinib ko'ring");
      await db.bumpStat('polls');
      const meta = { id: created.id, owner_id: created.owner_id, owner_name: created.owner_name, title: created.title, anon: created.anon, reveal: created.reveal, questions: created.questions, expires_at: created.expires_at };
      await setJSON('pm:' + created.id, meta, ttlUntil(created.expires_at));
      await putCounts(created.id, { counts: created.counts, voters: 0 }, true);
      return ok(res, view(meta, me, false, { counts: created.counts, voters: 0 }, []));
    }

    if (b.a === 'delete') {
      // Faqat egasi: hozirgacha yig'ilgan natija botga yuboriladi, keyin hammasi o'chadi
      const id = String(b.id || '').slice(0, 12);
      const p = await db.one('select owner_id from polls where id=$1', [id]);
      if (!p) return fail(res, 404, "So'rovnoma topilmadi");
      if (p.owner_id !== me.uid) return fail(res, 403, "Faqat egasi o'chira oladi");
      await setJSON('pm:' + id, { deleted: true }, 49 * 3600);
      await finalizePollWithResults(id, { deleted: true });
      return ok(res, { deleted: true });
    }

    if (b.a === 'vote') {
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      const id = String(b.id || '').slice(0, 12);
      const p = await getMeta(id);
      if (!p || new Date(p.expires_at) < new Date()) return fail(res, 410, "So'rovnoma tugagan yoki topilmadi");
      const answers = Array.isArray(b.answers) ? b.answers : [];
      const valid = p.questions.map((q, i) => G.validChoice(q, answers[i], [], me.uid));
      if (valid.some(x => x == null)) return fail(res, 400, 'Hamma savollarga javob bering');
      const { expr, params } = G.incAll(p.questions, valid, 5);
      // Bitta so'rov: ovoz belgisi + hisoblagich + yangi natija (ikki marta ovoz berib bo'lmaydi — primary key)
      const r = await db.one(
        `with m as (insert into poll_marks(id, uid, name, answers) values($1,$2,$3,$4) on conflict do nothing returning 1)
         update polls set counts=${expr}, voters=voters+1 where id=$1 and exists(select 1 from m) returning counts, voters`,
        [id, me.uid, p.anon ? '' : me.name, p.anon ? null : JSON.stringify(valid), ...params]);
      if (!r) {
        // Allaqachon javob bergan (masalan boshqa qurilmadan) — xato o'rniga natijani ko'rsatamiz
        const was = await db.one('select 1 from poll_marks where id=$1 and uid=$2', [id, me.uid]);
        if (!was) return fail(res, 410, "So'rovnoma tugagan yoki topilmadi");
        await markVoted(id, me.uid, p.expires_at);
        const c = await getCounts(id, true);
        return ok(res, Object.assign(view(p, me, true, c, null), { already: true }));
      }
      await Promise.all([markVoted(id, me.uid, p.expires_at), putCounts(id, r, false)]);
      return ok(res, view(p, me, true, r, null));
    }

    return fail(res, 400, "Noma'lum amal");
  } catch (e) {
    console.error(e);
    return fail(res, 500, 'Serverda xatolik. Qayta urinib ko\'ring');
  }
};
