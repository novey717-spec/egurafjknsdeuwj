// Premium (animatsion) emoji: oddiy emoji -> custom_emoji_id.
// Bot egasida Telegram Premium bo'lsa ishlaydi (Bot API 9.4). Bo'lmasa — xabar oddiy emoji bilan qayta yuboriladi.
const db = require('./db');
const { getJSON, setJSON } = require('./cache');

const KEY = 'pemoji';
const VS = /️/g;
const norm = e => String(e || '').replace(VS, '');
let off = { at: 0 }; // "premium ishlamadi" belgisi (1 soat)

async function map() {
  try { const v = await db.getSetting(KEY); return v ? JSON.parse(v) : {}; } catch { return {}; }
}
async function save(m) { await db.setSetting(KEY, JSON.stringify(m)); }

async function isOff() {
  if (Date.now() - off.at < 3600000) return true;
  const c = await getJSON('pe:off');
  if (c && Date.now() - c < 3600000) { off.at = c; return true; }
  return false;
}
async function markOff() { off.at = Date.now(); await setJSON('pe:off', off.at, 3600); }

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function build(m) {
  const keys = Object.keys(m).filter(Boolean).sort((a, b) => b.length - a.length);
  if (!keys.length) return null;
  // ☀ va ☀️ (FE0F bilan) bir xil hisoblanadi
  return new RegExp(keys.map(k => [...k].map(ch => escRe(ch) + '\\uFE0F?').join('')).join('|'), 'gu');
}

// HTML matndagi emojilarni <tg-emoji> bilan o'raydi (teglar ichiga tegmaydi). Ko'pi bilan 90 ta.
function decoText(text, m, re) {
  let n = 0;
  return String(text).split(/(<[^>]*>)/).map(part => {
    if (part.startsWith('<')) return part;
    return part.replace(re, e => {
      const id = m[norm(e)];
      if (!id || n >= 90) return e;
      n++;
      return `<tg-emoji emoji-id="${id}">${e}</tg-emoji>`;
    });
  }).join('');
}
// Tugma matni emoji bilan boshlansa — o'sha emoji tugma ikonkasiga aylanadi
function decoKb(kb, m, re) {
  if (!kb || !Array.isArray(kb.inline_keyboard)) return kb;
  return { ...kb, inline_keyboard: kb.inline_keyboard.map(row => row.map(b => {
    if (!b || typeof b.text !== 'string' || b.icon_custom_emoji_id) return b;
    re.lastIndex = 0;
    const mt = b.text.match(new RegExp('^(?:' + re.source + ')\\s*', 'u'));
    if (!mt) return b;
    const e = norm(mt[0].trim()), rest = b.text.slice(mt[0].length);
    if (!rest || norm(rest).includes(e)) return b; // "🔴 RANDOM 🔴" kabi simmetrik matnga tegmaymiz
    return m[e] ? { ...b, text: rest, icon_custom_emoji_id: m[e] } : b;
  })) };
}

const METHODS = new Set(['sendMessage', 'editMessageText', 'editMessageReplyMarkup']);

// Telegram so'rovini premium emoji bilan bezaydi. Qaytaradi: bezalgan body yoki null (o'zgarmadi)
async function decorate(method, body) {
  if (!METHODS.has(method) || body.parse_mode && body.parse_mode !== 'HTML' && body.text) return null;
  if (await isOff()) return null;
  const m = await map(); const re = build(m);
  if (!re) return null;
  const out = { ...body };
  if (typeof out.text === 'string' && out.parse_mode === 'HTML') out.text = decoText(out.text, m, re);
  if (out.reply_markup) out.reply_markup = decoKb(out.reply_markup, m, re);
  return JSON.stringify(out) === JSON.stringify(body) ? null : out;
}

module.exports = { decorate, markOff, map, save, norm, decoText, build };
