const db = require('./db');
const { isSuperAdmin } = require('./auth');

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(data));
}
const ok = (res, data) => send(res, 200, data);
const fail = (res, status, error, extra) => send(res, status, Object.assign({ error }, extra || {}));

async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}

// Texnik ishlar rejimi va bloklanganlikni tekshiradi. Xato bo'lsa matn qaytaradi.
async function guard(user, { needTelegram = false } = {}) {
  if (!user) return "Avval Telegram orqali kiring";
  if (needTelegram && user.guest) return "Yaratish uchun ilovani Telegram ichida oching";
  const st = await db.touchUser(user);
  const admin = isSuperAdmin(user.uid) || (st && st.admin);
  if (st && st.blocked) return "Siz bloklangansiz";
  if (!admin && (await db.getSetting('maintenance')) === 'on') return "Texnik ishlar ketmoqda, birozdan keyin qaytib keling 🔧";
  return null;
}

module.exports = { ok, fail, body, guard };
