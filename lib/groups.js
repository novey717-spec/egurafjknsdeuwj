// Guruhlar va haftalik toj reytingi.
// Har o'yin bitta guruhga tegishli. O'yin tugaganda har "Kim…?" savolining g'olibi(lari) shu haftaga 1 ta toj oladi.
const db = require('./db');
const G = require('./game');

// Toshkent vaqti bo'yicha haftaning dushanbasi
const WEEK = "(date_trunc('week', now() at time zone 'Asia/Tashkent'))::date";

async function canUse(groupId, uid) {
  return db.one(
    `select g.id from groups g where g.id=$1 and (g.owner_id=$2 or exists(select 1 from group_members m where m.group_id=g.id and m.uid=$2))`,
    [groupId, uid]);
}

// Xona yaratilganda: tanlangan guruh (a'zo yoki egasi bo'lsa) yoki yangi guruh
async function resolveGroup(me, b) {
  if (b.group) {
    const g = await canUse(String(b.group).slice(0, 12), me.uid);
    if (g) return g.id;
  }
  const name = G.clean(b.groupName, 30) || `${G.clean(me.name, 20)} va do'stlari`;
  let id = null;
  for (let i = 0; i < 4 && !id; i++) {
    const r = await db.one('insert into groups(id, owner_id, name) values($1,$2,$3) on conflict(id) do nothing returning id', [G.code(7), me.uid, name]);
    id = r && r.id;
  }
  if (!id) throw new Error('group create failed');
  await db.q('insert into group_members(group_id, uid, name, photo) values($1,$2,$3,$4) on conflict(group_id, uid) do update set last_at=now()', [id, me.uid, me.name, me.photo || null]);
  return id;
}

// O'yin tugaganda: o'yinchilar guruh a'zosi bo'ladi, g'oliblar toj oladi
async function awardCrowns(groupId, results, players) {
  if (!groupId || !players.length) return;
  const uids = players.map(p => p.uid), names = players.map(p => p.name), photos = players.map(p => p.photo || null);
  await db.q(
    `insert into group_members(group_id, uid, name, photo)
     select $1, u, n, ph from unnest($2::text[], $3::text[], $4::text[]) as t(u, n, ph)
     on conflict(group_id, uid) do update set name=excluded.name, photo=coalesce(excluded.photo, group_members.photo), last_at=now()`,
    [groupId, uids, names, photos]);
  const win = {};
  results.forEach(r => {
    if (r.t !== 'kim' || !r.items.length || !(r.items[0].n > 0)) return;
    const top = r.items[0].n;
    r.items.filter(x => x.n === top).forEach(x => { if (uids.includes(x.key)) win[x.key] = (win[x.key] || 0) + 1; });
  });
  const wu = Object.keys(win);
  if (wu.length) {
    await db.q(
      `insert into crowns(group_id, uid, week, n) select $1, u, ${WEEK}, c from unnest($2::text[], $3::int[]) as t(u, c)
       on conflict(group_id, uid, week) do update set n = crowns.n + excluded.n`,
      [groupId, wu, wu.map(u => win[u])]);
  }
  await db.q('update groups set last_at=now() where id=$1', [groupId]);
}

async function myGroups(uid) {
  return db.q(
    `select g.id, g.name, (g.owner_id=$1) own,
       (select count(*)::int from group_members m where m.group_id=g.id) members,
       (select json_build_object('name', m.name, 'uid', m.uid, 'n', c.n) from crowns c join group_members m on m.group_id=c.group_id and m.uid=c.uid
          where c.group_id=g.id and c.week=${WEEK} order by c.n desc, m.last_at desc limit 1) leader,
       coalesce((select c.n from crowns c where c.group_id=g.id and c.uid=$1 and c.week=${WEEK}), 0) my
     from groups g join group_members gm on gm.group_id=g.id and gm.uid=$1
     order by gm.last_at desc limit 8`, [uid]);
}

async function board(groupId, uid) {
  const g = await db.one(
    `select g.id, g.name, (g.owner_id=$2) own, (select count(*)::int from group_members m where m.group_id=g.id) members
     from groups g where g.id=$1 and (g.owner_id=$2 or exists(select 1 from group_members m where m.group_id=g.id and m.uid=$2))`, [groupId, uid]);
  if (!g) return null;
  const rows = await db.q(
    `select m.uid, m.name, m.photo, c.n from crowns c join group_members m on m.group_id=c.group_id and m.uid=c.uid
     where c.group_id=$1 and c.week=${WEEK} order by c.n desc, m.name limit 30`, [groupId]);
  const last = await db.one(
    `select m.name, c.n from crowns c join group_members m on m.group_id=c.group_id and m.uid=c.uid
     where c.group_id=$1 and c.week=${WEEK} - 7 order by c.n desc limit 1`, [groupId]);
  return Object.assign(g, { week: rows, lastChamp: last });
}

module.exports = { resolveGroup, awardCrowns, myGroups, board, WEEK };
