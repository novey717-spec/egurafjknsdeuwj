// Bot turtkilari (cron'da ishlaydi): o'ynab qirolligini qurmaganga eslatma + "qirolliging qizidi" egaga
const db = require('./db');
const tg = require('./tg');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cyr = require('./cyr');
const LANGS = ['uz', 'uzc', 'ru', 'en'];
const L = l => (LANGS.includes(l) ? l : 'uz');

const PLAY = {
  uz: { text: '👑 Do\'stingning qirolligida o\'ynading — endi o\'z qirolligingni qur!\nDo\'stlaring seni qanchalik biladi? Ko\'ramiz 😏', btn: '👑 O\'z qirolligimni qurish' },
  ru: { text: '👑 Ты прошёл тест друга — теперь создай своё королевство!\nПосмотрим, насколько хорошо тебя знают друзья 😏', btn: '👑 Создать своё королевство' },
  en: { text: '👑 You played a friend\'s test — now build your own kingdom!\nLet\'s see how well your friends know you 😏', btn: '👑 Build my kingdom' },
};
const HOT = {
  uz: n => `🔥 Qirolliging qizidi! Allaqachon <b>${n}</b> kishi yechdi.\nKim taxtda ekan — ko'rib qo'y 👑`,
  ru: n => `🔥 Твоё королевство в огне! Уже <b>${n}</b> человек прошли.\nПосмотри, кто на троне 👑`,
  en: n => `🔥 Your kingdom is on fire! Already <b>${n}</b> people played.\nSee who's on the throne 👑`,
};
const HOTBTN = { uz: '👑 Qirollikni ko\'rish', ru: '👑 Открыть королевство', en: '👑 Open kingdom' };
// o'zbekcha kirill — o'zbekcha matndan avtomatik
PLAY.uzc = cyr.wrap(PLAY.uz); HOT.uzc = n => cyr.cyr(HOT.uz(n)); HOTBTN.uzc = cyr.cyr(HOTBTN.uz);

// O'ynadi, lekin o'z qirolligini qurmadi — bir martalik eslatma (faqat yozishga ruxsat berganlarga)
async function playNudges() {
  // Allaqachon qurganlar — belgilab qo'yamiz (ortiqcha xabar ketmasin)
  await db.q("update users set nudge_done=true where nudge_due is not null and not nudge_done and exists(select 1 from kt where owner_id=users.id)").catch(() => {});
  const rows = await db.q(`select id, lang from users
    where nudge_due is not null and nudge_due < now() and not nudge_done and can_dm
      and not exists(select 1 from kt where owner_id=users.id) limit 100`);
  let sent = 0;
  for (const u of rows) {
    await db.q('update users set nudge_done=true where id=$1', [u.id]).catch(() => {}); // bir marta, yuborilmasa ham
    const T = PLAY[L(u.lang)];
    const r = await tg.send(u.id, T.text, { reply_markup: { inline_keyboard: [[{ text: T.btn, url: tg.appLink('') }]] } });
    if (r && r.ok) sent++;
    if (r && r.error_code === 429 && r.parameters && r.parameters.retry_after) await sleep(r.parameters.retry_after * 1000);
    else await sleep(45);
  }
  return sent;
}

// Test ko'p o'ynaldi — egaga milestone xabari (har +10 o'yinda bir marta)
async function hotNudges() {
  const rows = await db.q("select k.id, k.owner_id, case when u.lang = 'uzc' and k.lang = 'uz' then 'uzc' else k.lang end as lang, k.plays from kt k left join users u on u.id = k.owner_id where k.plays >= k.hot_plays + 10 and k.state='open' and k.owner_id not like 'g\\_%' limit 100");
  let sent = 0;
  for (const k of rows) {
    await db.q('update kt set hot_plays=$2 where id=$1', [k.id, k.plays]).catch(() => {});
    const lang = L(k.lang);
    const r = await tg.send(k.owner_id, HOT[lang](k.plays), { reply_markup: { inline_keyboard: [[{ text: HOTBTN[lang], url: tg.appLink('k_' + k.id) }]] } });
    if (r && r.ok) sent++;
    if (r && r.error_code === 429 && r.parameters && r.parameters.retry_after) await sleep(r.parameters.retry_after * 1000);
    else await sleep(45);
  }
  return sent;
}

module.exports = { playNudges, hotNudges };
