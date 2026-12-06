// Telegram Bot API yordamchilari
const BOT_USERNAME = process.env.BOT_USERNAME || 'tojlibot';

async function api(method, body) {
  const token = process.env.BOT_TOKEN;
  if (!token) return { ok: false, description: 'BOT_TOKEN yo\'q' };
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    });
    return await r.json();
  } catch (e) {
    return { ok: false, description: String(e && e.message) };
  }
}

// Telegram xabari ko'pi bilan 4096 belgi. Uzun matnni qatorlar bo'yicha bo'lib yuboramiz
// (HTML teglar har qatorning ichida yopiladi, shuning uchun qator chegarasida bo'lish xavfsiz).
function chunks(text, max = 3900) {
  const out = []; let cur = '';
  for (let line of String(text).split('\n')) {
    if (line.length > max) line = line.replace(/<[^>]*>/g, '').slice(0, max - 1) + '…';
    if (cur && cur.length + line.length + 1 > max) { out.push(cur); cur = ''; }
    cur = cur ? cur + '\n' + line : line;
  }
  if (cur) out.push(cur);
  return out.length ? out : [''];
}
async function send(chatId, text, extra = {}) {
  const parts = chunks(text);
  let r = null;
  for (let i = 0; i < parts.length; i++) {
    r = await api('sendMessage', { chat_id: chatId, text: parts[i], parse_mode: 'HTML', disable_web_page_preview: true, ...(i === parts.length - 1 ? extra : {}) });
    if (!r.ok) return r;
  }
  return r;
}

const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

function appLink(param) {
  return `https://t.me/${BOT_USERNAME}${param ? `?startapp=${param}` : '?startapp'}`;
}

module.exports = { api, send, esc, appLink, BOT_USERNAME };
