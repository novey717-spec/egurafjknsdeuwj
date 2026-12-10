// Bir marta ochiladi: botning webhook'i, komandalari va menyu tugmasini sozlaydi.
// Xavfsiz: har doim aynan shu saytning manziliga sozlaydi.
const tg = require('../lib/tg');
const { webhookSecret } = require('../lib/auth');

module.exports = async (req, res) => {
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  if (!process.env.BOT_TOKEN) {
    res.statusCode = 500;
    return res.end("BOT_TOKEN o'rnatilmagan. Vercel > Settings > Environment Variables ga qo'shing va qayta deploy qiling.");
  }
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host;
  const base = `https://${host}`;
  const out = [];
  // Webhook allaqachon to'g'ri bo'lsa, qayta sozlamaymiz: aks holda har chaqiriqda navbatdagi xabarlar tashlanardi
  const wi = await tg.api('getWebhookInfo', {});
  const cur = wi.ok && wi.result ? wi.result : {};
  if (cur.url === `${base}/api/bot` && !cur.last_error_date) {
    out.push(["setWebhook (allaqachon to'g'ri)", { ok: true }]);
  } else {
    out.push(['setWebhook', await tg.api('setWebhook', {
      url: `${base}/api/bot`, secret_token: webhookSecret(),
      allowed_updates: ['message', 'callback_query', 'my_chat_member'], drop_pending_updates: true
    })]);
  }
  out.push(['setMyCommands', await tg.api('setMyCommands', { commands: [{ command: 'start', description: "O'yinni ochish" }] })]);
  const gcmds = {
    uz: [['toj', "👑 TOJ o'yinini boshlash"], ['tojoff', "⛔ O'yinni to'xtatish"], ['kunsavoli', '☀️ Kun savolini yoqish/o\'chirish'], ['til', '🌍 Guruh tili']],
    ru: [['toj', '👑 Начать игру TOJ'], ['tojoff', '⛔ Остановить игру'], ['kunsavoli', '☀️ Вопрос дня вкл/выкл'], ['til', '🌍 Язык группы']],
    en: [['toj', '👑 Start the TOJ game'], ['tojoff', '⛔ Stop the game'], ['kunsavoli', '☀️ Daily question on/off'], ['til', '🌍 Group language']]
  };
  for (const [lc, list] of Object.entries(gcmds)) {
    const body = { commands: list.map(([command, description]) => ({ command, description })), scope: { type: 'all_group_chats' } };
    if (lc !== 'uz') body.language_code = lc;
    out.push(['setMyCommands groups ' + lc, await tg.api('setMyCommands', body)]);
  }
  out.push(['setChatMenuButton', await tg.api('setChatMenuButton', { menu_button: { type: 'web_app', text: "O'ynash", web_app: { url: base } } })]);
  out.push(['setMyDescription', await tg.api('setMyDescription', { description: "👑 Tojli — do'stlar bilan \"Kim ko'proq?\" o'yini va ommaviy so'rovnomalar. Savollar yarating, havolani yuboring, ovozlar sir saqlanadi!" })]);
  // Limit: bot guruhdagi har xabarni olmasin (BotFather > Group Privacy = ON bo'lishi kerak)
  const me = await tg.api('getMe', {});
  const priv = me.ok && me.result && me.result.can_read_all_group_messages
    ? "\n\n⚠️ Group Privacy O'CHIQ: bot guruhdagi HAR xabarni oladi (limit bekor ketadi). BotFather > /mybots > Bot Settings > Group Privacy > Turn on"
    : "\n\n✅ Group Privacy yoqiq: bot guruhda faqat buyruq va tugmalarni oladi";
  res.end(out.map(([k, v]) => `${k}: ${v.ok ? 'OK ✅' : 'XATO ❌ ' + (v.description || '')}`).join('\n') + priv + `\n\nSayt: ${base}\nWebhook: ${base}/api/bot`);
};
