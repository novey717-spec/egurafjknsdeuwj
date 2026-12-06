// Jonli o'yin xonasi: yaratish, qo'shilish, boshlash, ovoz berish, natija, keyingi savol
const db = require('../lib/db');
const G = require('../lib/game');
const { getUser } = require('../lib/auth');
const { ok, fail, body, guard } = require('../lib/http');
const { getVer, setVer, waitUntil } = require('../lib/cache');
const { endRoom, maybeSweep } = require('../lib/finish');

const MAX_PLAYERS = 30;

async function load(code, uid) {
  return db.one(
    `select r.code, r.owner_id, r.owner_name, r.anon, r.questions, r.state, r.qi, r.counts, r.version, r.final,
       coalesce((select json_agg(json_build_object('uid',p.uid,'name',p.name,'photo',p.photo) order by p.joined_at) from room_players p where p.code=r.code),'[]'::json) players,
       (select count(*)::int from room_marks m where m.code=r.code and m.qi=r.qi) voted,
       exists(select 1 from room_marks m where m.code=r.code and m.qi=r.qi and m.uid=$2) mine,
       case when not r.anon and r.state='reveal'
         then (select json_agg(json_build_object('qi',m.qi,'uid',m.uid,'choice',m.choice)) from room_marks m where m.code=r.code and m.qi=r.qi) end details
     from rooms r where r.code=$1`, [code, uid]);
}

function view(r, me) {
  const players = r.players || [];
  const q = r.questions[r.qi];
  const v = {
    code: r.code, state: r.state, qi: r.qi, total: r.questions.length, anon: r.anon,
    owner: r.owner_id === me.uid, ownerName: r.owner_name, me: { uid: me.uid, name: me.name, photo: me.photo || null },
    players, joined: players.some(p => p.uid === me.uid), voted: r.voted, mine: r.mine, version: r.version
  };
  if ((r.state === 'vote' || r.state === 'reveal') && q) {
    v.question = { t: q.t, text: q.text, custom: q.custom, opts: q.opts || null };
    if (q.t === 'kim') v.question.people = players.filter(p => p.uid !== me.uid);
  }
  if (r.state === 'reveal' && q) {
    const det = r.details ? r.details.map(d => ({ ...d, qi: 0 })) : null;
    v.reveal = G.results([q], { 0: r.counts[r.qi] }, players, det)[0];
  }
  if (r.state === 'done') v.final = r.final;
  return v;
}

async function bump(code, ver) { await setVer('room:' + code, ver); }

module.exports = async (req, res) => {
  try {
    const me = getUser(req);
    if (!me) return fail(res, 401, 'Avval Telegram orqali kiring');
    maybeSweep(waitUntil);

    if (req.method === 'GET') {
      const code = String(req.query.code || '').toUpperCase().slice(0, 8);
      const cv = Number(req.query.v || 0);
      if (cv) {
        const sv = await getVer('room:' + code);
        if (sv != null && sv === cv) return ok(res, { same: true });
      }
      const r = await load(code, me.uid);
      if (!r) return fail(res, 404, 'Xona topilmadi yoki tugagan');
      await bump(code, r.version);
      return ok(res, view(r, me));
    }

    const b = await body(req);
    const code = String(b.code || '').toUpperCase().slice(0, 8);

    if (b.a === 'create') {
      const err = await guard(me, { needTelegram: true });
      if (err) return fail(res, 403, err);
      const v = G.validateQuestions(b.questions, 'live');
      if (v.error) return fail(res, 400, v.error);
      // Spamdan himoya: bir soatda ko'pi bilan 10 ta xona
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

    const room = await db.one('select owner_id, state, qi, questions from rooms where code=$1', [code]);
    if (!room) return fail(res, 404, 'Xona topilmadi yoki tugagan');
    const isOwner = room.owner_id === me.uid;
    let ver = null;

    if (b.a === 'join') {
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      if (room.state === 'done') return fail(res, 410, "Bu o'yin allaqachon tugagan");
      const cnt = await db.one('select count(*)::int n from room_players where code=$1', [code]);
      const already = await db.one('select 1 from room_players where code=$1 and uid=$2', [code, me.uid]);
      if (!already && cnt.n >= MAX_PLAYERS) return fail(res, 409, `Xona to'la (${MAX_PLAYERS} kishi)`);
      await db.q('insert into room_players(code, uid, name, photo) values($1,$2,$3,$4) on conflict(code,uid) do update set name=excluded.name, photo=excluded.photo', [code, me.uid, me.name, me.photo || null]);
      ver = (await db.one('update rooms set version=version+1 where code=$1 returning version', [code])).version;
    } else if (b.a === 'start') {
      if (!isOwner) return fail(res, 403, "Faqat o'yin egasi boshlay oladi");
      const cnt = await db.one('select count(*)::int n from room_players where code=$1', [code]);
      if (cnt.n < 2) return fail(res, 400, "Kamida 2 kishi kerak. Do'stlaringizni taklif qiling!");
      const r = await db.one("update rooms set state='vote', qi=0, version=version+1 where code=$1 and state='lobby' returning version", [code]);
      ver = r && r.version;
    } else if (b.a === 'vote') {
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      const qi = Number(b.qi);
      if (room.state !== 'vote' || room.qi !== qi) return fail(res, 409, "Bu savolga ovoz berish yopilgan");
      const inRoom = await db.one('select 1 from room_players where code=$1 and uid=$2', [code, me.uid]);
      if (!inRoom) return fail(res, 403, "Avval xonaga qo'shiling");
      const q = room.questions[qi];
      const players = q.t === 'kim' ? await db.q('select uid from room_players where code=$1', [code]) : [];
      const choice = G.validChoice(q, b.choice, players, me.uid);
      if (choice == null) return fail(res, 400, q.t === 'kim' ? "O'zingizga ovoz bera olmaysiz 🙂" : "Noto'g'ri tanlov");
      const anon = (await db.one('select anon from rooms where code=$1', [code])).anon;
      // Bitta so'rovda: ovoz belgisi (takror ovozga yo'l yo'q) + hisoblagich
      const r = await db.one(
        `with m as (insert into room_marks(code, qi, uid, choice) values($1,$2,$3,$4) on conflict do nothing returning 1)
         update rooms set counts=${G.incExpr(q, '$2', '$5')}, version=version+1
         where code=$1 and state='vote' and qi=$2 and exists(select 1 from m) returning version`,
        [code, qi, me.uid, anon ? null : choice, choice]);
      if (!r) return fail(res, 409, 'Siz allaqachon ovoz bergansiz');
      ver = r.version;
      // Hamma ovoz bergan bo'lsa — natijani avtomatik ko'rsatamiz
      const auto = await db.one(
        `update rooms set state='reveal', version=version+1 where code=$1 and state='vote' and qi=$2
           and (select count(*) from room_marks where code=$1 and qi=$2) >= (select count(*) from room_players where code=$1)
         returning version`, [code, qi]);
      if (auto) ver = auto.version;
    } else if (b.a === 'reveal') {
      if (!isOwner) return fail(res, 403, "Faqat o'yin egasi");
      const r = await db.one("update rooms set state='reveal', version=version+1 where code=$1 and state='vote' returning version", [code]);
      ver = r && r.version;
    } else if (b.a === 'next') {
      if (!isOwner) return fail(res, 403, "Faqat o'yin egasi");
      if (room.state !== 'reveal') return fail(res, 409, 'Avval natijani ko\'rsating');
      if (room.qi + 1 < room.questions.length) {
        const r = await db.one("update rooms set state='vote', qi=qi+1, version=version+1 where code=$1 and state='reveal' and qi=$2 returning version", [code, room.qi]);
        ver = r && r.version;
      } else {
        await endRoom(code);
      }
    } else {
      return fail(res, 400, "Noma'lum amal");
    }

    const r = await load(code, me.uid);
    if (!r) return fail(res, 404, 'Xona topilmadi');
    await bump(code, r.version || ver);
    return ok(res, view(r, me));
  } catch (e) {
    console.error(e);
    return fail(res, 500, 'Serverda xatolik. Qayta urinib ko\'ring');
  }
};
