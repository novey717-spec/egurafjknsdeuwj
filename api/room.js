// Jonli o'yin xonasi. Har kim savollarga o'z tezligida javob beradi;
// hamma tugatgach natija avtomatik ochiladi. Bir odamda bir vaqtda faqat 1 ta faol xona.
const db = require('../lib/db');
const G = require('../lib/game');
const { getUser } = require('../lib/auth');
const { ok, fail, body, guard } = require('../lib/http');
const { getVer, setVer, waitUntil } = require('../lib/cache');
const { endRoom, maybeSweep } = require('../lib/finish');

const MAX_PLAYERS = 30;

async function load(code, uid) {
  return db.one(
    `select r.code, r.owner_id, r.owner_name, r.anon, r.questions, r.state, r.counts, r.version, r.final,
       coalesce((select json_agg(json_build_object('uid',p.uid,'name',p.name,'photo',p.photo,
          'n',(select count(*)::int from room_marks m where m.code=r.code and m.uid=p.uid)) order by p.joined_at)
        from room_players p where p.code=r.code),'[]'::json) players
     from rooms r where r.code=$1`, [code]);
}

function view(r, me) {
  const players = r.players || [];
  const total = r.questions.length;
  const mine = players.find(p => p.uid === me.uid);
  const myN = mine ? mine.n : 0;
  const v = {
    code: r.code, state: r.state, total, anon: r.anon,
    owner: r.owner_id === me.uid, ownerName: r.owner_name, me: { uid: me.uid, name: me.name, photo: me.photo || null },
    players, joined: !!mine, myN, finished: players.filter(p => p.n >= total).length, version: r.version
  };
  if (r.state === 'play' && mine && myN < total) {
    const q = r.questions[myN];
    v.qi = myN;
    v.question = { t: q.t, text: q.text, custom: q.custom, opts: q.opts || null };
    if (q.t === 'kim') v.question.people = players.map(p => ({ uid: p.uid, name: p.name, photo: p.photo, me: p.uid === me.uid }));
  }
  if (r.state === 'done') {
    v.final = r.final;
    // "Xuddi shunday tuzish" uchun: savollar 1:1 (ovozlarsiz)
    v.questions = r.questions.map(q => ({ t: q.t, text: q.text, custom: !!q.custom, opts: q.opts || null }));
  }
  return v;
}

async function bump(code, ver) { await setVer('room:' + code, ver); }

module.exports = async (req, res) => {
  try {
    const me = getUser(req);
    if (!me) return fail(res, 401, 'Avval Telegram orqali kiring');
    maybeSweep(waitUntil, req.method !== 'GET');

    if (req.method === 'GET') {
      // Bosh sahifa uchun: mening faol xonam
      if (req.query.mine) {
        const r = await db.one("select code, state from rooms where owner_id=$1 and state<>'done' order by created_at desc limit 1", [me.uid]);
        return ok(res, { room: r });
      }
      const code = String(req.query.code || '').toUpperCase().slice(0, 8);
      const cv = Number(req.query.v || 0);
      if (cv) {
        const sv = await getVer('room:' + code);
        if (sv != null && sv === cv) return ok(res, { same: true });
      }
      const r = await load(code, me.uid);
      if (!r) return fail(res, 404, "Xona topilmadi yoki o'chirilgan");
      await bump(code, r.version);
      return ok(res, view(r, me));
    }

    const b = await body(req);
    const code = String(b.code || '').toUpperCase().slice(0, 8);

    if (b.a === 'create') {
      const err = await guard(me, { needTelegram: true });
      if (err) return fail(res, 403, err);
      // Bir vaqtda faqat bitta faol xona: borini qaytaramiz
      const existing = await db.one("select code from rooms where owner_id=$1 and state<>'done' order by created_at desc limit 1", [me.uid]);
      if (existing) {
        const r = await load(existing.code, me.uid);
        return ok(res, Object.assign(view(r, me), { existing: true }));
      }
      const v = G.validateQuestions(b.questions, 'live');
      if (v.error) return fail(res, 400, v.error);
      const recent = await db.one("select count(*)::int n from rooms where owner_id=$1 and created_at > now() - interval '1 hour'", [me.uid]);
      if (recent.n >= 10) return fail(res, 429, "Bir soatda ko'pi bilan 10 ta xona yaratish mumkin. Birozdan keyin urinib ko'ring");
      let created = null;
      for (let i = 0; i < 4 && !created; i++) {
        created = await db.one(
          `insert into rooms(code, owner_id, owner_name, anon, questions, counts) values($1,$2,$3,$4,$5,$6)
           on conflict(code) do nothing returning code`,
          [G.code(5), me.uid, me.name, b.anon !== false, JSON.stringify(v.questions), JSON.stringify(G.emptyCounts(v.questions))]);
      }
      if (!created) return fail(res, 500, "Xona yaratib bo'lmadi, qayta urinib ko'ring");
      await db.q('insert into room_players(code, uid, name, photo) values($1,$2,$3,$4)', [created.code, me.uid, me.name, me.photo || null]);
      await db.bumpStat('games');
      const r = await load(created.code, me.uid);
      await bump(created.code, r.version);
      return ok(res, view(r, me));
    }

    const room = await db.one('select owner_id, state, questions, anon from rooms where code=$1', [code]);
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
      if (room.state === 'done') return fail(res, 410, "Bu o'yin allaqachon tugagan");
      const cnt = await db.one('select count(*)::int n from room_players where code=$1', [code]);
      const already = await db.one('select 1 from room_players where code=$1 and uid=$2', [code, me.uid]);
      if (!already && cnt.n >= MAX_PLAYERS) return fail(res, 409, `Xona to'la (${MAX_PLAYERS} kishi)`);
      await db.q('insert into room_players(code, uid, name, photo) values($1,$2,$3,$4) on conflict(code,uid) do update set name=excluded.name, photo=excluded.photo', [code, me.uid, me.name, me.photo || null]);
      await db.q('update rooms set version=version+1 where code=$1', [code]);
    } else if (b.a === 'start') {
      if (!isOwner) return fail(res, 403, "Faqat o'yin egasi boshlay oladi");
      const cnt = await db.one('select count(*)::int n from room_players where code=$1', [code]);
      if (cnt.n < 2) return fail(res, 400, "Kamida 2 kishi kerak. Do'stlaringizni taklif qiling!");
      await db.q("update rooms set state='play', version=version+1 where code=$1 and state='lobby'", [code]);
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
      // Hamma barcha savollarga javob bergan bo'lsa — o'yin avtomatik tugaydi
      const all = await db.one(
        `select (select count(*)::int from room_marks where code=$1) marks, (select count(*)::int from room_players where code=$1) players`, [code]);
      if (all.marks >= all.players * total) await endRoom(code);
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
