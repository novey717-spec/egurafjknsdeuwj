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

function send(chatId, text, extra = {}) {
  return api('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra });
}

const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

function appLink(param) {
  return `https://t.me/${BOT_USERNAME}${param ? `?startapp=${param}` : '?startapp'}`;
}

module.exports = { api, send, esc, appLink, BOT_USERNAME };
