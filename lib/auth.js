const crypto = require('crypto');

const TOKEN = () => process.env.BOT_TOKEN || '';
// ADMIN_ID faqat env'dan olinadi (kodga qattiq yozilmagan). Vercel'da o'rnatilgan.
const ADMIN_IDS = () => (process.env.ADMIN_ID || '').split(',').map(s => s.trim()).filter(Boolean);

function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}
function safeEq(a, b) {
  const A = Buffer.from(String(a)), B = Buffer.from(String(b));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

// Telegram Mini App initData tekshiruvi (ismni soxtalashtirib bo'lmaydi)
function verifyInitData(initData) {
  if (!initData || !TOKEN()) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const dcs = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = hmac('WebAppData', TOKEN());
  const calc = hmac(secret, dcs).toString('hex');
  if (!safeEq(calc, hash)) return null;
  // Imzo 24 soat amal qiladi (oldin 7 kun edi): o'g'irlangan initData'ni uzoq ishlatib bo'lmasin
  if (Date.now() / 1000 - Number(p.get('auth_date') || 0) > 86400) return null;
  let user;
  try { user = JSON.parse(p.get('user')); } catch { return null; }
  if (!user || !user.id) return null;
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ').trim().slice(0, 40) || 'Foydalanuvchi';
  // Profil rasmi: faqat Telegram havolasi saqlanadi (rasm o'zi emas), o'yin tugagach o'chadi
  const photo = typeof user.photo_url === 'string' && /^https:\/\/([a-z0-9-]+\.)*(t\.me|telegram\.org|telesco\.pe)\//i.test(user.photo_url) ? user.photo_url.slice(0, 300) : null;
  return { uid: String(user.id), name, username: user.username || null, photo, guest: false, startParam: p.get('start_param') || null };
}

// Brauzer orqali kirganlar (Telegramsiz) uchun mehmon tokeni
function guestSecret() { return hmac('TojliGuest', TOKEN()); }
function makeGuest(name) {
  const clean = cleanName(name);
  if (!clean) return null;
  const id = 'g_' + crypto.randomBytes(6).toString('hex');
  const payload = Buffer.from(JSON.stringify({ id, n: clean })).toString('base64url');
  const sig = hmac(guestSecret(), payload).toString('base64url');
  return { token: `${payload}.${sig}`, uid: id, name: clean };
}
function verifyGuest(token) {
  if (!token || !TOKEN()) return null;
  const [payload, sig] = String(token).split('.');
  if (!payload || !sig) return null;
  if (!safeEq(hmac(guestSecret(), payload).toString('base64url'), sig)) return null;
  try {
    const { id, n } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return { uid: id, name: n, guest: true };
  } catch { return null; }
}

function cleanName(s) {
  return String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30);
}

function getUser(req) {
  return verifyInitData(req.headers['x-init-data']) || verifyGuest(req.headers['x-guest']);
}

function isSuperAdmin(uid) { return ADMIN_IDS().includes(String(uid)); }

function webhookSecret() {
  return crypto.createHash('sha256').update('tojli-webhook:' + TOKEN()).digest('hex').slice(0, 48);
}

module.exports = { getUser, makeGuest, isSuperAdmin, webhookSecret, cleanName };
