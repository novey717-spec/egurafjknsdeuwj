const { neon } = require('@neondatabase/serverless');
const { getJSON: cacheGet, setJSON: cacheSet } = require('./cache');

let _sql = null;
function sql() {
  if (!_sql) _sql = neon(process.env.DATABASE_URL);
  return _sql;
}

// q('select ... where a=$1', [x]) -> rows
async function q(text, params = []) {
  return sql().query(text, params);
}

async function one(text, params = []) {
  const rows = await q(text, params);
  return rows[0] || null;
}

// --- Sozlamalar (masalan maintenance), 30 soniya xotirada saqlanadi ---
const settingsCache = new Map();
async function getSetting(k) {
  const c = settingsCache.get(k);
  if (c && Date.now() - c.at < 30000) return c.v;
  const r = await one('select v from settings where k=$1', [k]);
  const v = r ? r.v : null;
  settingsCache.set(k, { v, at: Date.now() });
  return v;
}
async function setSetting(k, v) {
  await q('insert into settings(k,v) values($1,$2) on conflict(k) do update set v=excluded.v', [k, v]);
  settingsCache.set(k, { v, at: Date.now() });
}

// Foydalanuvchini saqlaydi va blok/admin holatini qaytaradi (faqat Telegram foydalanuvchilari)
// 5 daqiqa xotirada: har ovozda bazaga qayta yozmaslik uchun
const seen = new Map();
async function touchUser(u, src) {
  if (!u || u.guest) return { blocked: false, admin: false };
  const c = seen.get(u.uid);
  if (c && Date.now() - c.at < 10 * 60000) return c.st;
  // Barcha server nusxalari uchun umumiy kesh: odamni soatiga ko'pi bilan 1 marta yozamiz
  const cached = await cacheGet('tu:' + u.uid);
  if (cached) { seen.set(u.uid, { st: cached, at: Date.now() }); return cached; }
  const st = await one(
    `insert into users(id,name,username) values($1,$2,$3)
     on conflict(id) do update set name=excluded.name, username=excluded.username, last_seen=now()
     returning blocked, admin, lang, (xmax = 0) as fresh`,
    [u.uid, u.name, u.username || null]
  );
  if (st && st.fresh) await require('./newuser').notifyNew({ q, one }, u, src || u.startParam); // 🆕 adminga xabar
  if (seen.size > 5000) seen.clear();
  seen.set(u.uid, { st, at: Date.now() });
  if (st) await cacheSet('tu:' + u.uid, { blocked: !!st.blocked, admin: !!st.admin, lang: st.lang || null }, 3600);
  return st;
}

async function bumpStat(field, n = 1) {
  if (!['games', 'polls', 'votes'].includes(field) || !n) return;
  await q(
    `insert into stats_daily(day, ${field}) values ((now() at time zone 'Asia/Tashkent')::date, $1)
     on conflict(day) do update set ${field} = stats_daily.${field} + $1`,
    [n]
  );
}

module.exports = { q, one, getSetting, setSetting, touchUser, bumpStat };
