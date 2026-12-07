// Guruh o'yini taymeri: javobni darhol qaytaradi, keyin fon rejimida kutib savolni yopadi.
// Har savol — alohida qisqa chaqiruv (uzun zanjir bo'lmaydi, vaqt limitiga urilmaydi).
const { waitUntil, getJSON } = require('../lib/cache');
const { webhookSecret } = require('../lib/auth');
const { closeQ } = require('../lib/ggame');

module.exports = async (req, res) => {
  if (req.method !== 'POST' || req.headers['x-tick'] !== webhookSecret()) { res.statusCode = 401; return res.end('no'); }
  const b = req.body && typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
  const chat = String(b.chat || ''), qi = Number(b.qi), ms = Math.min(Math.max(Number(b.ms) || 0, 0), 40000);
  if (!/^-?\d+$/.test(chat) || !Number.isInteger(qi)) { res.statusCode = 400; return res.end('bad'); }
  // Bo'laklab kutamiz: hamma javob berib savol erta yopilsa — kutish ham darhol tugaydi (server vaqti tejaladi)
  const key = 'ggc:' + chat + ':' + qi, end = Date.now() + ms;
  waitUntil((async () => {
    while (Date.now() < end) {
      await new Promise(r => setTimeout(r, Math.min(3000, end - Date.now())));
      if (await getJSON(key)) return;
    }
    await closeQ(chat, qi);
  })().catch(e => console.error('gtick', e)));
  res.end('ok');
};
