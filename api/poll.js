// Ommaviy so'rovnoma: profilga qo'yiladigan havola, 6/12/24/48 soatdan keyin tugaydi
const db = require('../lib/db');
const G = require('../lib/game');
const { getUser } = require('../lib/auth');
const { ok, fail, body, guard } = require('../lib/http');
const { waitUntil } = require('../lib/cache');
const { finalizePollWithResults, sweep } = require('../lib/finish');

const HOURS = [6, 12, 24, 48];
const DAILY_LIMIT = 5;

function view(p, me, mark) {
  const owner = p.owner_id === me.uid;
  const v = {
    id: p.id, title: p.title, ownerName: p.owner_name, anon: p.anon, owner,
    questions: p.questions.map(q => ({ t: q.t, text: q.text, custom: q.custom, opts: q.opts || null })),
    expiresAt: p.expires_at, answered: !!mark, voters: p.voters
  };
  if (owner || mark) {
    v.results = G.results(p.questions, p.counts, [], null);
  }
  if (owner && !p.anon && p.details) {
    // Ochiq rejimda faqat egasi kim nima deb javob berganini ko'radi
    v.details = p.details.map(d => ({ name: d.name, answers: d.answers }));
  }
  return v;
}

async function load(id, withDetails) {
  return db.one(
    `select p.*, (select count(*)::int from poll_marks m where m.id=p.id) voters
       ${withDetails ? ", (select json_agg(json_build_object('name',m.name,'answers',m.answers)) from poll_marks m where m.id=p.id) details" : ''}
     from polls p where p.id=$1`, [id]);
}

function incAll(questions, answers, firstParam) {
  let expr = 'counts';
  const params = [];
  questions.forEach((q, i) => {
    const a = answers[i];
    const pn = '$' + (firstParam + params.length);
    params.push(a);
    if (q.t === 'reyting') {
      expr = `jsonb_set(jsonb_set(${expr}, '{${i},sum}', to_jsonb(coalesce((counts->'${i}'->>'sum')::int,0) + ${pn}::int)), '{${i},n}', to_jsonb(coalesce((counts->'${i}'->>'n')::int,0) + 1))`;
    } else {
      expr = `jsonb_set(${expr}, array['${i}', ${pn}::text], to_jsonb(coalesce((counts->'${i}'->>${pn}::text)::int,0) + 1))`;
    }
  });
  return { expr, params };
}

module.exports = async (req, res) => {
  try {
    const me = getUser(req);
    if (!me) return fail(res, 401, 'Avval Telegram orqali kiring');

    if (req.method === 'GET' && req.query.mine) {
      // Bosh sahifadagi "Faol so'rovnomalaring" ro'yxati
      const rows = await db.q(
        `select p.id, p.title, p.expires_at, p.created_at, (select count(*)::int from poll_marks m where m.id=p.id) voters
         from polls p where p.owner_id=$1 and p.expires_at > now() order by p.created_at desc limit 5`, [me.uid]);
      return ok(res, { polls: rows });
    }

    if (req.method === 'GET') {
      const id = String(req.query.id || '').slice(0, 12);
      let p = await load(id, false);
      if (!p) return fail(res, 404, "So'rovnoma topilmadi yoki muddati tugagan");
      if (new Date(p.expires_at) < new Date()) {
        waitUntil(finalizePollWithResults(id).catch(e => console.error(e)));
        return fail(res, 410, "Bu so'rovnoma tugagan. Natijalar egasiga yuborildi ✅");
      }
      if (p.owner_id === me.uid && !p.anon) p = await load(id, true);
      const mark = await db.one('select 1 from poll_marks where id=$1 and uid=$2', [id, me.uid]);
      return ok(res, view(p, me, mark));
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
      if (G.isBad(title)) return fail(res, 400, "Sarlavhada nojo'ya so'z bor");
      const recent = await db.one("select count(*)::int n from polls where owner_id=$1 and created_at > now() - interval '24 hours'", [me.uid]);
      if (recent.n >= DAILY_LIMIT) return fail(res, 429, `Bir kunda ko'pi bilan ${DAILY_LIMIT} ta so'rovnoma yaratish mumkin`);
      let created = null;
      for (let i = 0; i < 4 && !created; i++) {
        created = await db.one(
          `insert into polls(id, owner_id, owner_name, title, anon, questions, counts, expires_at)
           values($1,$2,$3,$4,$5,$6,$7, now() + ($8 || ' hours')::interval) on conflict(id) do nothing returning *`,
          [G.code(8), me.uid, me.name, title, b.anon !== false, JSON.stringify(v.questions), JSON.stringify(G.emptyCounts(v.questions)), String(hours)]);
      }
      if (!created) return fail(res, 500, "Yaratib bo'lmadi, qayta urinib ko'ring");
      await db.bumpStat('polls');
      if (Math.random() < 0.3) waitUntil(sweep().catch(e => console.error('sweep', e)));
      const p = await load(created.id, false);
      return ok(res, view(p, me, null));
    }

    if (b.a === 'vote') {
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      const id = String(b.id || '').slice(0, 12);
      const p = await db.one('select * from polls where id=$1 and expires_at > now()', [id]);
      if (!p) return fail(res, 410, "So'rovnoma tugagan yoki topilmadi");
      const answers = Array.isArray(b.answers) ? b.answers : [];
      const valid = p.questions.map((q, i) => G.validChoice(q, answers[i], [], me.uid));
      if (valid.some(x => x == null)) return fail(res, 400, 'Hamma savollarga javob bering');
      const { expr, params } = incAll(p.questions, valid, 5);
      const r = await db.one(
        `with m as (insert into poll_marks(id, uid, name, answers) values($1,$2,$3,$4) on conflict do nothing returning 1)
         update polls set counts=${expr} where id=$1 and exists(select 1 from m) returning id`,
        [id, me.uid, p.anon ? '' : me.name, p.anon ? null : JSON.stringify(valid), ...params]);
      if (!r) return fail(res, 409, 'Siz allaqachon javob bergansiz');
      const fresh = await load(id, false);
      return ok(res, view(fresh, me, true));
    }

    return fail(res, 400, "Noma'lum amal");
  } catch (e) {
    console.error(e);
    return fail(res, 500, 'Serverda xatolik. Qayta urinib ko\'ring');
  }
};
