// Jonli o'yin xonasi. Har kim barcha savollarni telefonida yechadi va javoblarni OXIRIDA BITTA so'rov bilan yuboradi;
// hamma yuborgach natija avtomatik ochiladi. Bir odam bir vaqtda faqat 1 ta o'yinda bo'ladi.
const db = require('../lib/db');
const G = require('../lib/game');
const { getUser } = require('../lib/auth');
const { ok, fail, body, guard } = require('../lib/http');
const { getVer, setVer, getJSON, setJSON, waitUntil } = require('../lib/cache');
const { endRoom, maybeSweep } = require('../lib/finish');
const groups = require('../lib/groups');

const MAX_PLAYERS = 30;
// Ishlatilmayotgan jonli xona: boshlanmagan va 10 daqiqa davomida hech kim qo'shilmagan — o'chiriladi
const IDLE_MIN = 10;
const IDLE_MSG = "⌛ Xona 10 daqiqa ishlatilmagani uchun yopildi. Yangisini oching!";
const STALE = `r.state='lobby' and r.ends_at is null and greatest(r.created_at, coalesce((select max(p2.joined_at) from room_players p2 where p2.code=r.code), r.created_at)) < now() - interval '${IDLE_MIN} minutes'`;
// Oxirgi faollik vaqti keshda: kutib turgan ekran bazaga bormasdan ham muddat o'tganini biladi
const touchLobby = code => setJSON('rl:' + code, Date.now(), 3600);
async function expire(code) {
  const d = await db.one(`delete from rooms r where r.code=$1 and ${STALE} returning code`, [code]);
  await setJSON('rl:' + code, 0, 60);
  if (d) await setVer('room:' + code, -1);
  return !!d;
}

async function load(code, uid) {
  return db.one(
    `select r.code, r.owner_id, r.owner_name, r.anon, r.questions, r.state, r.counts, r.version, r.final, r.ends_at, r.group_id,
       coalesce((select json_agg(json_build_object('uid',p.uid,'name',p.name,'photo',p.photo,'gone',p.gone,
          'n',(select count(*)::int from room_marks m where m.code=r.code and m.uid=p.uid)) order by p.joined_at)
        from room_players p where p.code=r.code),'[]'::json) players,
       (${STALE}) stale
     from rooms r where r.code=$1`, [code]);
}

function view(r, me) {
  const players = r.players || [];
  const active = players.filter(p => !p.gone);
  const total = r.questions.length;
  const mine = players.find(p => p.uid === me.uid);
  const myN = mine ? mine.n : 0;
  const v = {
    code: r.code, state: r.state, total, anon: r.anon,
    owner: r.owner_id === me.uid, ownerName: r.owner_name, me: { uid: me.uid, name: me.name, photo: me.photo || null },
    players, joined: !!(mine && !mine.gone), gone: !!(mine && mine.gone), myN,
    activeCount: active.length, finished: active.filter(p => p.n >= total).length, version: r.version,
    endsAt: r.ends_at || null, groupId: r.group_id || null
  };
  if (r.state === 'play' && mine && !mine.gone && myN < total) {
    // Hamma savollar birdan beriladi — telefonda yechiladi, oxirida bitta so'rov bilan yuboriladi
    v.questions = r.questions.map(q => ({ t: q.t, text: q.text, custom: q.custom, opts: q.opts || null }));
    v.people = active.map(p => ({ uid: p.uid, name: p.name, photo: p.photo, me: p.uid === me.uid }));
  }
  if (r.state === 'done') {
    v.final = r.final;
    // "Xuddi shunday tuzish" uchun: savollar 1:1 (ovozlarsiz)
    v.questions = r.questions.map(q => ({ t: q.t, text: q.text, custom: !!q.custom, opts: q.opts || null }));
  }
  return v;
}

// Bu odam boshqa xonada "band"mi: chiqmagan va hali javob yubormagan o'yini bor
async function busyElsewhere(uid, code) {
  return db.one(
    `select r.code from rooms r join room_players p on p.code=r.code and p.uid=$1
     where r.state in ('lobby','play') and r.code<>$2 and not p.gone and not (${STALE})
       and (r.state='lobby' or (select count(*) from room_marks m where m.code=r.code and m.uid=$1) < jsonb_array_length(r.questions))
     limit 1`, [uid, code || '']);
}

// Qolgan (chiqmagan) hamma o'yinchi javob yuborgan bo'lsa — o'yin avtomatik tugaydi
async function maybeAutoEnd(code, total) {
  // Muddatli o'yinda kech qo'shiladiganlar bo'lishi mumkin — faqat vaqt tugaganda (yoki egasi) yopadi
  const t = await db.one('select ends_at from rooms where code=$1', [code]);
  if (t && t.ends_at) return;
  const w = await db.one(
    `select count(*) filter (where (select count(*) from room_marks m where m.code=$1 and m.uid=p.uid) < $2)::int waiting,
            count(*) filter (where (select count(*) from room_marks m where m.code=$1 and m.uid=p.uid) >= $2)::int done
     from room_players p where p.code=$1 and not p.gone`, [code, total]);
  if (w && w.waiting === 0 && w.done > 0) await endRoom(code);
}

async function bump(code, ver) { await setVer('room:' + code, ver); }

module.exports = async (req, res) => {
  try {
    const me = getUser(req);
    if (!me) return fail(res, 401, 'Avval Telegram orqali kiring');
    if (req.method !== 'GET') maybeSweep(waitUntil, true);

    if (req.method === 'GET') {
      // Bosh sahifa uchun: mening faol xonam
      if (req.query.mine) {
        // O'zi ochgan yoki o'yinchi bo'lib turgan faol o'yini
        const r = await db.one(
          `select r.code, r.state, (r.owner_id=$1) own from rooms r join room_players p on p.code=r.code and p.uid=$1
           where r.state<>'done' and not p.gone and not (${STALE}) order by (r.owner_id=$1) desc, r.created_at desc limit 1`, [me.uid]);
        return ok(res, { room: r });
      }
      const code = String(req.query.code || '').toUpperCase().slice(0, 8);
      const cv = Number(req.query.v || 0);
      if (cv) {
        const sv = await getVer('room:' + code);
        if (sv != null && sv === cv) {
          const t = await getJSON('rl:' + code);
          if (!(t && Date.now() - Number(t) > IDLE_MIN * 60000)) return ok(res, { same: true });
        }
      }
      let r = await load(code, me.uid);
      if (!r) return fail(res, 404, "Xona topilmadi yoki o'chirilgan");
      if (r.stale && await expire(code)) return fail(res, 404, IDLE_MSG, { idle: true });
      if (r.state === 'play' && r.ends_at && new Date(r.ends_at) <= new Date()) {
        await endRoom(code); // muddat tugadi — natija egasiga yuboriladi
        r = await load(code, me.uid);
      }
      await bump(code, r.version);
      return ok(res, view(r, me));
    }

    const b = await body(req);
    const code = String(b.code || '').toUpperCase().slice(0, 8);

    if (b.a === 'create') {
      const err = await guard(me, { needTelegram: true });
      if (err) return fail(res, 403, err);
      // Bir vaqtda faqat bitta faol xona: borini qaytaramiz
      await db.q(`delete from rooms r where r.owner_id=$1 and ${STALE}`, [me.uid]);
      const existing = await db.one("select code from rooms where owner_id=$1 and state<>'done' order by created_at desc limit 1", [me.uid]);
      if (existing) {
        const r = await load(existing.code, me.uid);
        return ok(res, Object.assign(view(r, me), { existing: true }));
      }
      const busy = await busyElsewhere(me.uid, '');
      if (busy) return fail(res, 409, `Siz hozir ${busy.code} o'yinidasiz. Avval undan chiqing yoki javoblaringizni yuboring.`, { busyCode: busy.code });
      const v = G.validateQuestions(b.questions, b.endsAt ? 'timed' : 'live');
      if (v.error) return fail(res, 400, v.error);
      const recent = await db.one("select count(*)::int n from rooms where owner_id=$1 and created_at > now() - interval '1 hour'", [me.uid]);
      if (recent.n >= 10) return fail(res, 429, "Bir soatda ko'pi bilan 10 ta xona yaratish mumkin. Birozdan keyin urinib ko'ring");
      // Muddatli o'yin: kod bilan qo'shiladi, darhol ochiq, belgilangan vaqtda o'zi tugaydi (10 daqiqa .. 24 soat)
      let endsAt = null;
      if (b.endsAt) {
        const t = new Date(b.endsAt);
        const mins = (t - Date.now()) / 60000;
        if (isNaN(mins) || mins < 9 || mins > 24 * 60 + 1) return fail(res, 400, "Tugash vaqti kamida 10 daqiqa va ko'pi bilan 24 soatdan keyin bo'lsin");
        endsAt = t.toISOString();
      }
      const groupId = await groups.resolveGroup(me, b);
      let created = null;
      for (let i = 0; i < 4 && !created; i++) {
        created = await db.one(
          `insert into rooms(code, owner_id, owner_name, anon, questions, counts, ends_at, state, group_id, lang) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           on conflict(code) do nothing returning code`,
          [G.code(5), me.uid, me.name, b.anon !== false, JSON.stringify(v.questions), JSON.stringify(G.emptyCounts(v.questions)), endsAt, endsAt ? 'play' : 'lobby', groupId, ['uz', 'ru', 'en'].includes(b.lang) ? b.lang : 'uz']);
      }
      if (!created) return fail(res, 500, "Xona yaratib bo'lmadi, qayta urinib ko'ring");
      await db.q('insert into room_players(code, uid, name, photo) values($1,$2,$3,$4)', [created.code, me.uid, me.name, me.photo || null]);
      if (!endsAt) await touchLobby(created.code);
      await db.bumpStat('games');
      const r = await load(created.code, me.uid);
      await bump(created.code, r.version);
      return ok(res, view(r, me));
    }

    const room = await db.one('select owner_id, state, questions, anon, ends_at from rooms where code=$1', [code]);
    if (!room) return fail(res, 404, "Xona topilmadi yoki o'chirilgan");
    const isOwner = room.owner_id === me.uid;
    const total = room.questions.length;

    if (b.a === 'delete') {
      if (!isOwner) return fail(res, 403, "Faqat xona egasi o'chira oladi");
      await db.q('delete from rooms where code=$1', [code]);
      await setVer('room:' + code, -1);
      return ok(res, { deleted: true });
    }

    if (b.a === 'join') {
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      if (room.state === 'lobby' && !room.ends_at && await expire(code)) return fail(res, 404, IDLE_MSG, { idle: true });
      if (room.state === 'done') return fail(res, 410, "Bu o'yin allaqachon tugagan");
      const cnt = await db.one('select count(*)::int n from room_players where code=$1', [code]);
      const already = await db.one('select gone from room_players where code=$1 and uid=$2', [code, me.uid]);
      if (already && already.gone) return fail(res, 410, "Siz bu o'yindan chiqqansiz. Keyingi o'yinga qo'shiling!");
      if (!already) {
        const busy = await busyElsewhere(me.uid, code);
        if (busy) return fail(res, 409, `Siz hozir ${busy.code} o'yinidasiz. Bir vaqtda faqat bitta o'yinda bo'lish mumkin.`, { busyCode: busy.code });
        if (cnt.n >= MAX_PLAYERS) return fail(res, 409, `Xona to'la (${MAX_PLAYERS} kishi)`);
      }
      await db.q('insert into room_players(code, uid, name, photo) values($1,$2,$3,$4) on conflict(code,uid) do update set name=excluded.name, photo=excluded.photo', [code, me.uid, me.name, me.photo || null]);
      await db.q('update rooms set version=version+1 where code=$1', [code]);
      if (room.state === 'lobby') await touchLobby(code);
    } else if (b.a === 'start') {
      if (!isOwner) return fail(res, 403, "Faqat o'yin egasi boshlay oladi");
      const cnt = await db.one('select count(*)::int n from room_players where code=$1 and not gone', [code]);
      if (cnt.n < 2) return fail(res, 400, "Kamida 2 kishi kerak. Do'stlaringizni taklif qiling!");
      if (await expire(code)) return fail(res, 404, IDLE_MSG, { idle: true });
      await db.q("update rooms set state='play', version=version+1 where code=$1 and state='lobby'", [code]);
      await setJSON('rl:' + code, 0, 60);
    } else if (b.a === 'submit') {
      // Barcha javoblar bitta so'rovda: belgilar + hisoblagichlar bitta SQL'da (ikki marta yuborib bo'lmaydi)
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      if (room.state !== 'play') return fail(res, 409, room.state === 'done' ? "O'yin tugab bo'ldi — natijalarni ko'ring" : "O'yin hali boshlanmagan");
      if (room.ends_at && new Date(room.ends_at) <= new Date()) { await endRoom(code); return fail(res, 409, "Vaqt tugadi ⏰ Javoblar qabul qilinmadi"); }
      const players = await db.q('select uid, gone from room_players where code=$1', [code]);
      const meP = players.find(p => p.uid === me.uid);
      if (!meP || meP.gone) return fail(res, 403, "Siz bu o'yinda emassiz");
      const answers = Array.isArray(b.answers) ? b.answers : [];
      const valid = room.questions.map((q, i) => G.validChoice(q, answers[i], players, me.uid));
      if (valid.some(x => x == null)) return fail(res, 400, 'Hamma savollarga javob bering');
      const rows = valid.map((_, i) => `($1, ${i}, $2, $${3 + i})`).join(',');
      const marks = valid.map(c => (room.anon ? null : c));
      const { expr, params } = G.incAll(room.questions, valid, 3 + total);
      const r = await db.one(
        `with m as (insert into room_marks(code, qi, uid, choice) values ${rows} on conflict do nothing returning 1)
         update rooms set counts=${expr}, version=version+1
         where code=$1 and state='play' and exists(select 1 from m) returning version`,
        [code, me.uid, ...marks, ...params]);
      if (!r) return fail(res, 409, 'Siz allaqachon javob yuborgansiz');
      await maybeAutoEnd(code, total);
    } else if (b.a === 'leave') {
      if (isOwner) return fail(res, 400, "Xona egasi chiqa olmaydi — xonani o'chirishingiz mumkin");
      if (room.state === 'lobby') await db.q('delete from room_players where code=$1 and uid=$2', [code, me.uid]);
      else if (room.state === 'play') {
        // Javob yubormagan odam chiqadi: qolganlar uni kutmaydi
        await db.q(`update room_players set gone=true where code=$1 and uid=$2
                    and (select count(*) from room_marks m where m.code=$1 and m.uid=$2) < $3`, [code, me.uid, total]);
      }
      if (room.state !== 'done') {
        await db.q('update rooms set version=version+1 where code=$1', [code]);
        if (room.state === 'play') await maybeAutoEnd(code, total);
        const rr = await db.one('select version from rooms where code=$1', [code]);
        if (rr) await bump(code, rr.version);
      }
      return ok(res, { left: true });
    } else if (b.a === 'vote') {
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      if (room.state !== 'play') return fail(res, 409, "O'yin hozir ovoz qabul qilmayapti");
      const inRoom = await db.one('select 1 from room_players where code=$1 and uid=$2', [code, me.uid]);
      if (!inRoom) return fail(res, 403, "Avval xonaga qo'shiling");
      // Har kim savollarga ketma-ket javob beradi: faqat navbatdagi savolga ovoz qabul qilinadi
      const prog = await db.one('select count(*)::int n from room_marks where code=$1 and uid=$2', [code, me.uid]);
      const qi = Number(b.qi);
      if (qi !== prog.n || qi >= total) return fail(res, 409, 'Bu savolga allaqachon javob bergansiz');
      const q = room.questions[qi];
      const players = q.t === 'kim' ? await db.q('select uid from room_players where code=$1', [code]) : [];
      const choice = G.validChoice(q, b.choice, players, me.uid);
      if (choice == null) return fail(res, 400, "Noto'g'ri tanlov");
      const r = await db.one(
        `with m as (insert into room_marks(code, qi, uid, choice) values($1,$2,$3,$4) on conflict do nothing returning 1)
         update rooms set counts=${G.incExpr(q, '$2', '$5')}, version=version+1
         where code=$1 and state='play' and exists(select 1 from m) returning version`,
        [code, qi, me.uid, room.anon ? null : choice, choice]);
      if (!r) return fail(res, 409, 'Siz allaqachon ovoz bergansiz');
      await maybeAutoEnd(code, total);
    } else if (b.a === 'end') {
      if (!isOwner) return fail(res, 403, "Faqat o'yin egasi yakunlay oladi");
      if (room.state === 'lobby') return fail(res, 409, "O'yin hali boshlanmagan");
      await endRoom(code);
    } else {
      return fail(res, 400, "Noma'lum amal");
    }

    const r = await load(code, me.uid);
    if (!r) return fail(res, 404, 'Xona topilmadi');
    await bump(code, r.version);
    return ok(res, view(r, me));
  } catch (e) {
    console.error(e);
    return fail(res, 500, 'Serverda xatolik. Qayta urinib ko\'ring');
  }
};
