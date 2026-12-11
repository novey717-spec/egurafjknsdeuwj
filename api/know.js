// 👑 "Bilgan tojni oladi": odam o'zi haqida 10 ta savolga javob beradi, do'stlari topishga urinadi.
// Anonim emas: egasi kim necha ball olganini (ism + ball) ko'radi. Oddiy o'yinchi faqat o'z o'rnini ko'radi
// ("Siz 2-o'rindasiz"), boshqalarning ismi va bali unga ko'rinmaydi. Bir vaqtda 1 ta faol test.
// Limit tejash: do'stlarning javoblari saqlanmaydi — faqat ball (bitta qator).
const db = require('../lib/db');
const G = require('../lib/game');
const tg = require('../lib/tg');
const cyr = require('../lib/cyr');
const unvon = require('../lib/unvon');
const bank = require('../lib/gbank');
const { getUser } = require('../lib/auth');
const { ok, fail, body, guard } = require('../lib/http');
const { waitUntil, getJSON, setJSON } = require('../lib/cache');
const { maybeSweep } = require('../lib/finish');
const ally = require('../lib/ally');

const N_MIN = 5, N_MAX = 10, DAILY = 10;
const LANGS = ['uz', 'ru', 'en'];
const ACTIVE = "state='open' and expires_at > now()";

// 🎯 Testni yechgan odamning o'ziga keladigan rasmli xabar: «Siz Xda 9/10 ta topdingiz» + unvon
const RES = {
  uz: { t: (n, s, t, e, u) => `🎯 Siz <b>${n}</b>da <b>${s}/${t}</b> ta topdingiz!\n${e} Unvoningiz: <b>${u}</b>`, see: "📊 Natijani ko'rish", share: "📤 Do'stlarga ulashish",
    sh: (n, s, t, u, e) => `👑 Men ${n}ni ${s}/${t} bilaman — unvonim «${u}» ${e} Sen-chi? Sinab ko'r:` },
  ru: { t: (n, s, t, e, u) => `🎯 Вы угадали <b>${s}/${t}</b> у <b>${n}</b>!\n${e} Ваш титул: <b>${u}</b>`, see: '📊 Посмотреть результат', share: '📤 Поделиться с друзьями',
    sh: (n, s, t, u, e) => `👑 Я знаю ${n} на ${s}/${t} — мой титул «${u}» ${e} А ты? Проверь:` },
  en: { t: (n, s, t, e, u) => `🎯 You got <b>${s}/${t}</b> on <b>${n}</b>'s test!\n${e} Your title: <b>${u}</b>`, see: '📊 See my result', share: '📤 Share with friends',
    sh: (n, s, t, u, e) => `👑 I know ${n} ${s}/${t} — my title is “${u}” ${e} And you? Try it:` }
};

const MSG = {
  uz: { played: (n, s, t) => `🎯 <b>${n}</b> «Bilgan tojni oladi» testingni yechdi: <b>${s}/${t}</b> · ${Math.round(s * 100 / t)}%`, lead: (n, s, t) => `👑 Hozir toj: <b>${n}</b> (${s}/${t})`, open: '👑 Natijalarni ko\'rish',
    active: "Sizda faol test bor. Yangisini yaratish uchun avval uni to'xtating yoki o'chiring", own: "Bu o'z testingiz 🙂 Havolani do'stlaringizga yuboring", closed: "Bu test yopilgan ⏸", already: 'Siz bu testni yechgansiz', gone: "Test topilmadi yoki o'chirilgan", limit: "Bugun juda ko'p test yaratdingiz. Ertaga urinib ko'ring", bad: "Savollar noto'g'ri. Qaytadan urinib ko'ring" },
  ru: { played: (n, s, t) => `🎯 <b>${n}</b> прошёл(ла) твой тест «Кто знает — тот и король»: <b>${s}/${t}</b> · ${Math.round(s * 100 / t)}%`, lead: (n, s, t) => `👑 Сейчас корона у: <b>${n}</b> (${s}/${t})`, open: '👑 Смотреть результаты',
    active: 'У вас уже есть активный тест. Чтобы создать новый, сначала остановите или удалите его', own: 'Это ваш тест 🙂 Отправьте ссылку друзьям', closed: 'Этот тест закрыт ⏸', already: 'Вы уже прошли этот тест', gone: 'Тест не найден или удалён', limit: 'Сегодня вы создали слишком много тестов. Попробуйте завтра', bad: 'Ошибка в вопросах. Попробуйте ещё раз' },
  en: { played: (n, s, t) => `🎯 <b>${n}</b> took your "Know me, win the crown" test: <b>${s}/${t}</b> · ${Math.round(s * 100 / t)}%`, lead: (n, s, t) => `👑 Current crown: <b>${n}</b> (${s}/${t})`, open: '👑 See results',
    active: 'You already have an active test. Stop or delete it before creating a new one', own: "This is your own test 🙂 Send the link to your friends", closed: 'This test is closed ⏸', already: "You've already taken this test", gone: 'Test not found or deleted', limit: 'You created too many tests today. Try again tomorrow', bad: 'Something is wrong with the questions. Please try again' }
};
const M = l => MSG[LANGS.includes(l) ? l : 'uz'];
// 🔄 Egasi natijani bekor qilganda do'stga boradigan xabar (do'stning tilida)
const RESET = {
  uz: { t: n => `🔄 <b>${n}</b> sizga «Bilgan tojni oladi» testini qayta ishlashga ruxsat berdi. Oldingi natijangiz o'chirildi — yana bir urinib ko'ring 👑`, b: '🎯 Qayta ishlash' },
  ru: { t: n => `🔄 <b>${n}</b> разрешил(а) вам пройти тест «Кто знает — тот и король» заново. Прошлый результат удалён — попробуйте ещё раз 👑`, b: '🎯 Пройти заново' },
  en: { t: n => `🔄 <b>${n}</b> let you retake the "Know me, win the crown" test. Your previous result was removed — give it another go 👑`, b: '🎯 Retake' }
};
const SNOW_REFS = 10; // ❄️ qor rejimi: 10 ta do'st taklif qilganlarga
const openState = t => t.state === 'open' && new Date(t.expires_at) > new Date() ? 'open' : 'stopped';

function questions(t, withTruth) {
  return t.keys.map((k, i) => {
    const q = bank.byKey(k, t.lang) || { text: '?', opts: [] };
    return withTruth ? { text: q.text, opts: q.opts, truth: t.truth[i] } : { text: q.text, opts: q.opts };
  });
}
// Kesh (Neon'ni bekorga uyg'otmaslik uchun): test qatori 2 daqiqa, reyting — yangi odam yechmaguncha
const ktKey = id => 'kt:' + id;
async function getKt(id) {
  if (!id) return null;
  const c = await getJSON(ktKey(id));
  if (c) return c.deleted ? null : c;
  const t = await db.one('select * from kt where id=$1', [id]);
  if (t) await setJSON(ktKey(id), t, 120);
  return t;
}
const putKt = t => setJSON(ktKey(t.id), t, 120);
async function ranking(id, plays) {
  const key = 'kr:' + id;
  if (plays != null) { const c = await getJSON(key); if (c && c.plays === plays) return c.rows; }
  const rows = await db.q('select uid, name, photo, score, total, created_at from kt_plays where id=$1 order by score desc, created_at asc limit 200', [id]);
  if (plays != null) await setJSON(key, { plays, rows }, 86400);
  return rows;
}


// ---------- Ko'rinish (tekstura, fon, kayfiyat), daraja, tojlar, chiroqlar ----------
const LV = [0, 5, 15, 30];                // daraja chegaralari (ball)
const BGN = [0, 3, 6, 10];                // fon ochilishi uchun kerakli do'stlar soni
const MOODS = 8;                          // 0 oddiy + 7 ta kayfiyat
const levelOf = xp => LV.filter(x => xp >= x).length; // 1..4
// 🏅 Yutuq-bezaklar: earned — hisoblanadi (faqat o'sadi), shown — users.badges da saqlanadi
const ACH_IDS = ['first100', 'firstTower', 'crown1', 'crown3', 'played5', 'played15', 'friends3', 'friends10', 'master'];
function earnedAch(s, ord, level) {
  const e = [];
  if (ord && ord <= 100) e.push('first100');
  if ((s.made || 0) >= 1) e.push('firstTower');
  if ((s.crowns || 0) >= 1) e.push('crown1');
  if ((s.crowns || 0) >= 3) e.push('crown3');
  if ((s.played || 0) >= 5) e.push('played5');
  if ((s.played || 0) >= 15) e.push('played15');
  if ((s.friends || 0) >= 3) e.push('friends3');
  if ((s.friends || 0) >= 10) e.push('friends10');
  if (level >= 4) e.push('master');
  return e;
}
const lookRow = u => ({ tex: u.tex || 0, bg: u.bg || 0, mood: u.mood || 0, mood_until: u.mood_until || null, badges: u.badges || '', snow: !!u.snow });
// ✏️ Ko'rinadigan ism: foydalanuvchi o'zi yozgan (users.nick) yoki Telegram'dagi ismi
async function nickOf(me) {
  if (!me || me.guest) return '';
  let c = await getJSON('nk:' + me.uid);
  if (!c) { const r = await db.one('select nick from users where id=$1::text', [String(me.uid)]); c = { n: (r && r.nick) || '' }; await setJSON('nk:' + me.uid, c, 3600); }
  return c.n || '';
}
async function nameOf(me) { return me ? ((await nickOf(me)) || me.name) : '?'; }
const drop = key => setJSON(key, null, 30); // keshni bekor qilish (null → o'qiganda "yo'q")
async function getLook(uid) {
  const c = await getJSON('ul:' + uid);
  const u = c || await db.one('select tex, bg, mood, mood_until, badges, snow from users where id=$1', [String(uid)]) || {};
  if (!c) await setJSON('ul:' + uid, lookRow(u), 3600);
  const mood = u.mood && u.mood_until && new Date(u.mood_until) > new Date() ? u.mood : 0;
  return { tex: u.tex || 0, bg: u.bg || 0, mood, moodUntil: mood ? u.mood_until : null, badges: String(u.badges || '').split(',').filter(Boolean).slice(0, 5), snow: !!u.snow };
}
async function profile(uid, fresh) {
  if (!fresh) { const c = await getJSON('pf:' + uid); if (c) return c; }
  const r = await db.one(`select
      (select count(*)::int from kt_plays where uid=$1::text) as played,
      (select count(*)::int from kt_plays p join kt k on k.id=p.id where p.uid=$1::text and p.score=p.total and k.owner_id<>$1::text) as crowns,
      (select count(*)::int from kt where owner_id=$1::text) as made,
      (select count(distinct p.uid)::int from kt_plays p join kt k on k.id=p.id where k.owner_id=$1::text and p.uid<>$1::text and p.uid not like 'g\\_%') as friends,
      (1 + (select count(*) from users u2 where u2.created_at < u1.created_at and u2.id not like 'g\\_%'))::int as ord,
      u1.badges as badges
      from users u1 where u1.id=$1::text`, [String(uid)]) || {};
  const list = await db.q(`select k.owner_name as name, p.created_at as at from kt_plays p join kt k on k.id=p.id
      where p.uid=$1::text and p.score=p.total and k.owner_id<>$1::text order by p.created_at desc limit 30`, [String(uid)]);
  const xp = (r.played || 0) + 2 * (r.crowns || 0) + (r.made || 0) + (r.friends || 0), level = levelOf(xp);
  const earned = earnedAch(r, r.ord, level);
  const shown = String(r.badges || '').split(',').filter(x => earned.includes(x)).slice(0, 5);
  const refs = await refsOf(uid);
  const pf = { refs, xp, level, next: LV[level] != null ? LV[level] : null, friends: r.friends || 0, crowns: list.map(x => ({ name: x.name, at: x.at })), crownN: r.crowns || 0, ord: r.ord || null, earned, shown };
  await setJSON('pf:' + uid, pf, 600);
  return pf;
}
async function lampList(t) {
  const n = t.lamps || 0;
  if (!n) return [];
  const c = await getJSON('kl:' + t.id);
  if (c && c.n === n) return c.rows;
  const rows = await db.q('select uid, name, color, msg, created_at from kt_lamps where id=$1::text order by created_at desc limit 40', [t.id]);
  await setJSON('kl:' + t.id, { n, rows }, 86400);
  return rows;
}
// 🌍 Yer bosqichlari (public/city.js LAND_TH bilan bir xil) — bot xabarida "yana N do'st" eslatmasi uchun
const LAND_TH = [0, 1, 5, 10, 20, 25, 30, 35, 40];
const LAND_TXT = {
  uz: { n: ["Bo'sh yer", 'Qishloq', 'Mahalla', 'Shaharcha', 'Shahar', 'Katta shahar', 'Poytaxt', 'Kelajak shahri', 'Buyuk qirollik'],
    p: ['', 'yer yashillanadi 🌱', 'sharshara oqadi 💧', "ko'shin naqshlar 🏘️", "oltin qirg'oq ✨", 'neon davri 🌃', 'gologramma 🔮', "havoga ko'tariladi 🚀", 'kiber poytaxt 👑'],
    up: (n, p) => `🎉 Qirolliging yangi bosqichga chiqdi: <b>${n}</b> — ${p}`, next: (k, n, p) => `🔓 Yana <b>${k}</b> do'st — qirolliging «${n}» bo'ladi: ${p}`, ally: "🤝 Qirolliklarni birlashtirish" },
  ru: { n: ['Пустошь', 'Деревня', 'Махалля', 'Городок', 'Город', 'Большой город', 'Столица', 'Город будущего', 'Великое королевство'],
    p: ['', 'земля зазеленеет 🌱', 'потечёт водопад 💧', 'узорная плитка 🏘️', 'золотой берег ✨', 'неоновая эра 🌃', 'голограмма 🔮', 'взлетит в воздух 🚀', 'кибер-столица 👑'],
    up: (n, p) => `🎉 Твоё королевство вышло на новый уровень: <b>${n}</b> — ${p}`, next: (k, n, p) => `🔓 Ещё <b>${k}</b> друз. — и королевство станет «${n}»: ${p}`, ally: '🤝 Объединить королевства' },
  en: { n: ['Empty land', 'Village', 'Neighborhood', 'Town', 'City', 'Big city', 'Capital', 'Future city', 'Great kingdom'],
    p: ['', 'the land turns green 🌱', 'a waterfall flows 💧', 'patterned tiles 🏘️', 'golden shores ✨', 'neon era 🌃', 'hologram 🔮', 'it takes off 🚀', 'cyber capital 👑'],
    up: (n, p) => `🎉 Your kingdom reached a new stage: <b>${n}</b> — ${p}`, next: (k, n, p) => `🔓 <b>${k}</b> more friends — your kingdom becomes "${n}": ${p}`, ally: '🤝 Unite kingdoms' }
};
const landOf = f => LAND_TH.reduce((a, th, i) => (f >= th ? i : a), 0);
function landLine(lang, friends, isNew) {
  const X = cyr.pick(LAND_TXT, lang), i = landOf(friends);
  if (isNew && LAND_TH[i] === friends && i > 0) return X.up(X.n[i], X.p[i]);
  if (i + 1 < LAND_TH.length) return X.next(LAND_TH[i + 1] - friends, X.n[i + 1], X.p[i + 1]);
  return '';
}
const friendsOf = async uid => { const r = await db.one("select count(distinct p.uid)::int n from kt_plays p join kt k on k.id=p.id where k.owner_id=$1::text and p.uid<>$1::text and p.uid not like 'g\\_%'", [String(uid)]); return r ? r.n : 0; };
// 🚩 Taklif: shu odamning havolasi orqali Tojli'ga yangi kelganlar (users.ref_by)
async function refsOf(uid) {
  const c = await getJSON('rf:' + uid); if (c && c.n != null) return c.n;
  const r = await db.one('select count(*)::int n from users where ref_by=$1::text', [String(uid)]);
  await setJSON('rf:' + uid, { n: r ? r.n : 0 }, 600);
  return r ? r.n : 0;
}
// 🤝 Ittifoqdosh qirolligi (bosh sahifa karuseli uchun): oxirgi testi reytingi, chiroqlari, yer darajasi
async function kingdomOf(uid, viewer) {
  let k = await getJSON('ak:' + uid);
  if (!k) {
    const u = await db.one("select coalesce(nullif(nick, ''), name) as name, snow from users where id=$1::text", [String(uid)]);
    const t = await db.one('select * from kt where owner_id=$1::text order by created_at desc limit 1', [String(uid)]);
    const rows = t ? await ranking(t.id, t.plays) : [], lamps = t ? await lampList(t) : [];
    k = { uid: String(uid), name: (u && u.name) || (t && t.owner_name) || '?', total: t ? t.keys.length : 10, friends: await friendsOf(uid), refs: await refsOf(uid), snow: !!(u && u.snow),
      ranking: rows.map(r => ({ uid: r.uid, name: r.name, photo: r.photo || undefined, score: r.score, total: r.total, at: r.created_at })),
      lamps: lamps.map(l => ({ name: l.name, color: l.color, msg: l.msg })) };
    await setJSON('ak:' + uid, k, 90);
  }
  return { ...k, ranking: k.ranking.map(({ uid: ru, ...r }) => ({ ...r, me: ru === String(viewer) || undefined })) };
}

const BAD = ['http', 'www.', 't.me', '@', 'blyat', 'blya', 'bljat', 'suka', 'pidor', 'pidar', 'nahui', 'nahuy', 'xuy', 'huy ', 'хуй', 'бля', 'сука', 'пизд', 'ебан', 'ебат', 'jalab', 'qanjiq', 'gandon', 'dalbayob', 'dolbayob', 'sikay', 'sikaman', 'skay', 'qotoq', 'amingni', 'onangni'];
// Array.from — emoji (surrogate juft) o'rtasidan kesilib "�" bo'lib qolmasin
const cut = (v, n) => Array.from(String(v || '')).slice(0, n).join('');
const cleanMsg = m => { const x = cut(String(m || '').replace(/\s+/g, ' ').trim(), 60); const l = (' ' + x.toLowerCase() + ' '); return x && !BAD.some(w => l.includes(w)) ? x : null; };

// 🤫 Umumiy ko'rsatkich: nechta odam yechgan va do'stlar o'rtacha necha foiz biladi ("Men seni qancha bilaman?")
function statsOf(rows) {
  const n = rows.length;
  const avg = n ? Math.round(rows.reduce((a, r) => a + (r.total ? r.score * 100 / r.total : 0), 0) / n) : 0;
  return { n, avg };
}
async function view(t, me) {
  const owner = t.owner_id === me.uid;
  const v = { id: t.id, owner, ownerName: t.owner_name, state: openState(t), expiresAt: t.expires_at, plays: t.plays, total: t.keys.length };
  // Qirollik darajasi uchun: egasining do'stlari (qirolligini o'ynagan har xil odamlar) soni
  const frn = await db.one("select count(distinct p.uid)::int n from kt_plays p join kt k on k.id=p.id where k.owner_id=$1::text and p.uid<>$1::text and p.uid not like 'g\\_%'", [t.owner_id]);
  v.friends = frn ? frn.n : 0;
  v.look = await getLook(t.owner_id);
  v.refs = await refsOf(t.owner_id); // 🚩 5 → bayroqlar, 10 → salyut
  const lamps = await lampList(t);
  v.lamps = lamps.map(l => ({ name: l.name, color: l.color, msg: l.msg, uid: owner ? l.uid : undefined }));
  v.lampsN = t.lamps || 0;
  v.myLamp = lamps.some(l => l.uid === me.uid);
  if (owner) {
    v.questions = questions(t, true);
    v.private = !!t.private;
    const rows = await ranking(t.id, t.plays);
    v.avgPct = statsOf(rows).avg;
    // 🤫 Maxfiy rejim: kim nima topgani hech kimga ko'rinmaydi (egasiga ham) — faqat umumiy ko'rsatkich
    if (t.private) { v.stats = statsOf(rows); v.ranking = []; v.crown = null; return v; }
    // 🤝 Natijalardan ittifoq so'rovi yuborish uchun: a'zolar va yuborilgan so'rovlarni belgilaymiz
    let am = new Set(), rq = new Set();
    if (!me.guest) { try { am = new Set(await ally.members(me.uid)); rq = await ally.outgoing(me.uid); } catch (e) { console.error('ally mark', e); } }
    v.ranking = rows.map(r => ({ name: r.name, photo: r.photo || undefined, score: r.score, total: r.total, at: r.created_at,
      uid: r.uid, me: r.uid === me.uid || undefined, ally: am.has(String(r.uid)) || undefined, req: rq.has(String(r.uid)) || undefined }));
    v.crown = rows.length && rows[0].score > 0 ? v.ranking[0] : null;
    return v;
  }
  // Qirollik hammaga ko'rinadi (ism va ball), lekin batafsil ro'yxat faqat egasida
  const rows = await ranking(t.id, t.plays);
  v.private = !!t.private;
  v.ranking = t.private ? [] : rows.map(r => ({ name: r.name, photo: r.photo || undefined, score: r.score, total: r.total, at: r.created_at, me: r.uid === me.uid || undefined }));
  const mine = await db.one('select score, total from kt_plays where id=$1 and uid=$2', [t.id, me.uid]);
  v.played = mine ? { score: mine.score, total: mine.total } : null;
  if (!mine && v.state === 'open') v.questions = questions(t, false);
  if (mine) {
    // Faqat o'z o'rni: necha kishi undan yuqori (teng ballda — oldin yechgan yuqori)
    const r = await db.one(`select 1 + count(*) filter (where p.score > m.score or (p.score = m.score and p.created_at < m.created_at))::int as rank, count(*)::int as n
      from kt_plays p, kt_plays m where p.id=$1 and m.id=$1 and m.uid=$2`, [t.id, me.uid]);
    v.rank = r ? r.rank : null; v.count = r ? r.n : null;
  }
  return v;
}

async function allyInfo(me) {
  if (me.guest) return {};
  try {
    const ids = (await ally.members(me.uid)).filter(x => x !== String(me.uid));
    const allies = await Promise.all(ids.map(x => kingdomOf(x, me.uid)));
    return { allies: allies.map(({ uid, ...k }) => ({ ...k, aid: uid })), allyReq: (await ally.incoming(me.uid)).map(r => ({ aid: r.uid, name: r.name })) };
  } catch (e) { console.error('allyInfo', e); return {}; }
}

module.exports = async (req, res) => {
  try {
    const me = getUser(req);
    if (!me) return fail(res, 401, 'Avval Telegram orqali kiring');
    maybeSweep(waitUntil, req.method !== 'GET');

    if (req.method === 'GET') {
      const q = req.query || {};
      if (q.draft) {
        // Yaratish uchun savollar: har safar tasodifiy 10 tasi + almashtirish uchun zaxira.
        // Odamning oldingi testidagi savollar qaytib chiqmaydi — har gal boshqacha bo'lsin
        const lang = LANGS.includes(q.lang) ? q.lang : 'uz';
        const last = await db.one('select keys from kt where owner_id=$1 order by created_at desc limit 1', [me.uid]);
        return ok(res, { questions: bank.draft(24, lang, last ? last.keys : []) });
      }
      if (q.mine) {
        const t = await db.one(`select * from kt where owner_id=$1 order by created_at desc limit 1`, [me.uid]);
        const prof = q.full && !me.guest ? { ...(await profile(me.uid)), look: await getLook(me.uid), nick: await nickOf(me) } : undefined;
        if (!t) return ok(res, { test: null, me: prof, ...(q.full ? await allyInfo(me) : {}) });
        await putKt(t);
        const rows = await ranking(t.id, t.plays), top = rows[0] && rows[0].score > 0 ? { name: rows[0].name, score: rows[0].score, total: rows[0].total } : null;
        const r = { test: { id: t.id, state: openState(t), plays: t.plays, crown: top }, me: prof };
        if (q.full) { r.view = await view(t, me); Object.assign(r, await allyInfo(me)); } // bosh sahifa: bitta so'rovda test + qirollik + ittifoq
        return ok(res, r);
      }
      const t = await getKt(String(q.id || '').slice(0, 12));
      if (!t) return fail(res, 404, M(q.lang).gone);
      return ok(res, await view(t, me));
    }

    const b = await body(req);
    const L = M(b.lang);

    if (b.a === 'create') {
      const err = await guard(me, { needTelegram: true });
      if (err) return fail(res, 403, err);
      const lang = LANGS.includes(b.lang) ? b.lang : 'uz';
      const active = await db.one(`select id from kt where owner_id=$1 and ${ACTIVE} limit 1`, [me.uid]);
      if (active) return fail(res, 409, L.active, { activeId: active.id });
      const keys = Array.isArray(b.keys) ? b.keys.map(String) : [], truth = Array.isArray(b.truth) ? b.truth.map(Number) : [];
      if (keys.length < N_MIN || keys.length > N_MAX || keys.length !== truth.length || new Set(keys).size !== keys.length) return fail(res, 400, L.bad);
      for (let i = 0; i < keys.length; i++) {
        const qq = bank.byKey(keys[i], lang);
        if (!qq || !Number.isInteger(truth[i]) || truth[i] < 0 || truth[i] >= qq.opts.length) return fail(res, 400, L.bad);
      }
      const day = await db.one("select count(*)::int n from kt where owner_id=$1 and created_at > now() - interval '24 hours'", [me.uid]);
      if (day.n >= DAILY) return fail(res, 429, L.limit);
      let t = null;
      for (let i = 0; i < 4 && !t; i++) {
        t = await db.one(`insert into kt(id, owner_id, owner_name, lang, keys, truth) values($1,$2,$3,$4,$5,$6) on conflict(id) do nothing returning *`,
          [G.code(8), me.uid, await nameOf(me), lang, JSON.stringify(keys), JSON.stringify(truth)]);
      }
      if (!t) return fail(res, 500, L.bad);
      await putKt(t);
      await db.bumpStat('games');
      return ok(res, await view(t, me));
    }

    if (b.a === 'look') {
      // Qirollik ko'rinishi: faqat ochilganlarini tanlash mumkin; profilda 3 ta kichik raqam
      if (me.guest) return fail(res, 400, "Avval Telegram orqali kiring");
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      const pf = await profile(me.uid, true), cur = await getLook(me.uid);
      const tex = b.tex == null ? cur.tex : Number(b.tex), bg = b.bg == null ? cur.bg : Number(b.bg);
      let mood = cur.mood, until = cur.moodUntil;
      if (b.mood != null) { mood = Number(b.mood); until = mood ? new Date(Date.now() + 7 * 864e5).toISOString() : null; }
      if (!(tex >= 0 && tex < pf.level)) return fail(res, 403, (tex + 1) + "-darajada ochiladi 🔒");
      if (!(bg >= 0 && bg < 4 && pf.friends >= BGN[bg])) return fail(res, 403, BGN[bg] + " do'stingiz yechganda ochiladi 🔒");
      if (!(Number.isInteger(mood) && mood >= 0 && mood < MOODS)) return fail(res, 400, L.bad);
      // Bezaklar: faqat yutib olinganlarini ko'rsatish mumkin, ko'pi bilan 5 ta
      const badges = Array.isArray(b.badges) ? b.badges.filter(x => pf.earned.includes(x)).slice(0, 5).join(',') : null;
      const u = await db.one('update users set tex=$2::smallint, bg=$3::smallint, mood=$4::smallint, mood_until=$5::timestamptz, badges=coalesce($6, badges) where id=$1::text returning tex, bg, mood, mood_until, badges, snow', [me.uid, tex, bg, mood, until, badges]);
      if (!u) return fail(res, 400, L.bad);
      await setJSON('ul:' + me.uid, lookRow(u), 3600);
      return ok(res, { me: { ...(await profile(me.uid, true)), look: await getLook(me.uid), nick: await nickOf(me) } });
    }
    if (b.a === 'snow') {
      // ❄️ Qor rejimi: faqat 10 ta do'st taklif qilganlar yoqa oladi; tanlov bazada — qirollikka kirganlar ham ko'radi
      if (me.guest) return fail(res, 400, "Avval Telegram orqali kiring");
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      const on = !!b.on;
      if (on) {
        const r = await db.one('select count(*)::int n from users where ref_by=$1::text', [String(me.uid)]);
        const n = r ? r.n : 0;
        await setJSON('rf:' + me.uid, { n }, 600);
        if (n < SNOW_REFS) return fail(res, 403, 'Qor rejimi uchun yana ' + (SNOW_REFS - n) + " ta do'st taklif qiling ❄️", { need: SNOW_REFS - n });
      }
      const u = await db.one('update users set snow=$2::boolean where id=$1::text returning tex, bg, mood, mood_until, badges, snow', [String(me.uid), on]);
      if (!u) return fail(res, 400, L.bad);
      await setJSON('ul:' + me.uid, lookRow(u), 3600);
      await drop('ak:' + me.uid);
      return ok(res, { me: { ...(await profile(me.uid)), look: await getLook(me.uid), nick: await nickOf(me) } });
    }
    if (b.a === 'nick') {
      // ✏️ Ismni tahrirlash: qirollikda va do'stlar ro'yxatida shu ism ko'rinadi. Bo'sh — Telegram'dagi ismga qaytadi
      if (me.guest) return fail(res, 400, "Avval Telegram orqali kiring");
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      const raw = cut(String(b.name == null ? '' : b.name).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim(), 30);
      const low = ' ' + raw.toLowerCase() + ' ';
      if (raw && BAD.some(w => low.includes(w))) return fail(res, 400, "Bu ismni ishlatib bo'lmaydi. Boshqasini yozing");
      const day = await getJSON('nkd:' + me.uid);
      if (day && day.n >= 5) return fail(res, 429, "Ismni bugun juda ko'p o'zgartirdingiz. Ertaga urinib ko'ring");
      const nm = raw || me.name;
      await db.q('update users set nick=$2 where id=$1::text', [String(me.uid), raw || null]);
      const own = await db.q('update kt set owner_name=$2 where owner_id=$1::text returning *', [String(me.uid), nm]);
      const played = await db.q('update kt_plays set name=$2 where uid=$1::text returning id', [String(me.uid), nm]);
      const lamps = await db.q('update kt_lamps set name=$2 where uid=$1::text returning id', [String(me.uid), cut(nm, 40)]);
      await setJSON('nk:' + me.uid, { n: raw }, 3600);
      await setJSON('nkd:' + me.uid, { n: ((day && day.n) || 0) + 1 }, 86400);
      // keshlar: o'z testlari, o'zi yechgan testlarning reytinglari, chiroqlar, ittifoq surati
      // (reyting va chiroq keshi "eskirgan" deb belgilanadi — keyingi o'qishda bazadan yangilanadi)
      await Promise.all([
        ...own.slice(0, 20).map(r => putKt(r)),
        ...[...new Set(played.slice(0, 100).map(r => r.id))].map(k => setJSON('kr:' + k, { plays: -1, rows: [] }, 60)),
        ...[...new Set(lamps.slice(0, 100).map(r => r.id))].map(k => setJSON('kl:' + k, { n: -1, rows: [] }, 60)),
        drop('ak:' + me.uid)
      ]);
      return ok(res, { name: nm, nick: raw });
    }
    if (b.a === 'ally') {
      // 🤝 ilovadan: kelgan so'rovga javob (yes/no) yoki ittifoqdan chiqish (leave)
      if (me.guest) return fail(res, 400, "Avval Telegram orqali kiring");
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      let r;
      if (b.op === 'leave') r = await ally.leave(me.uid);
      else if (b.op === 'req') r = await ally.request(me.uid, String(b.aid || '').slice(0, 20)); // natijalardan: egasi do'stiga so'rov
      else if (b.op === 'yes' || b.op === 'no') r = await ally.answer(me.uid, String(b.aid || '').slice(0, 20), b.op === 'yes');
      else return fail(res, 400, L.bad);
      if (r && r.ok === false) return fail(res, 409, r.msg);
      return ok(res, { msg: r && r.msg, ...(await allyInfo(me)) });
    }
    if (b.a === 'dm') {
      // Mehmon yozishga ruxsat berdi (requestWriteAccess) — bot keyin xabar yoza oladi
      if (!me.guest) await db.q('update users set can_dm=true where id=$1::text', [me.uid]).catch(() => {});
      return ok(res, { ok: true });
    }

    const id = String(b.id || '').slice(0, 12);
    const t = await getKt(id);
    if (!t) return fail(res, 404, L.gone);
    const owner = t.owner_id === me.uid;

    if (b.a === 'answer') {
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      if (owner) return fail(res, 400, L.own);
      if (openState(t) !== 'open') return fail(res, 410, L.closed);
      const g = Array.isArray(b.guesses) ? b.guesses.map(Number) : [];
      if (g.length !== t.keys.length) return fail(res, 400, L.bad);
      // Bittalab tekshirilgan javoblar o'zgarmaydi (birinchi bosilgani hisobga olinadi)
      const st = await db.q('select k, c from kt_steps where id=$1 and uid=$2', [id, me.uid]);
      for (const r of st) if (r.k >= 0 && r.k < g.length) g[r.k] = r.c;
      const right = t.truth.map((x, i) => g[i] === x);
      const score = right.filter(Boolean).length;
      const myName = await nameOf(me);
      const ins = await db.one(`with p as (insert into kt_plays(id, uid, name, score, total, photo) values($1,$2,$3,$4,$5,$6) on conflict do nothing returning 1)
        update kt set plays = plays + 1 where id=$1 and exists(select 1 from p) returning plays`, [id, me.uid, myName, score, t.keys.length, me.photo || null]);
      if (!ins) return fail(res, 409, L.already);
      await putKt({ ...t, plays: ins.plays });
      waitUntil(db.q('delete from kt_steps where id=$1 and uid=$2', [id, me.uid]).catch(() => {}));
      // Turtki uchun belgilab qo'yamiz: o'ynadi — o'z qirolligini qurmasa, cron eslatadi (faqat bir marta)
      waitUntil(db.q("update users set nudge_due = now() + interval '5 minutes' where id=$1::text and nudge_due is null and not nudge_done", [me.uid]).catch(() => {}));
      // Egasiga xabar (fon rejimida): kim yechdi va hozir toj kimda
      waitUntil((async () => {
        // egasi ilovada kirillchani tanlagan bo'lsa (test o'zbekcha) — xabar ham kirillcha
        const ou = await db.one('select lang from users where id=$1::text', [t.owner_id]).catch(() => null);
        const ol = ou && ou.lang === 'uzc' && t.lang === 'uz' ? 'uzc' : t.lang;
        const O = cyr.pick(MSG, ol);
        const top = await db.one('select name, score, total from kt_plays where id=$1 and score > 0 order by score desc, created_at asc limit 1', [id]);
        // 🌍 #6: yer bosqichi — yangi bosqich ochildimi yoki keyingisiga necha do'st qoldi
        const fr = await friendsOf(t.owner_id);
        const seenBefore = await db.one('select count(*)::int n from kt_plays p join kt k on k.id=p.id where k.owner_id=$1::text and p.uid=$2::text', [t.owner_id, me.uid]);
        const ll = landLine(ol, fr, seenBefore && seenBefore.n === 1);
        const X = cyr.pick(LAND_TXT, ol);
        const kb = [[{ text: O.open, url: tg.appLink('k_' + id), style: 'primary' }]];
        // 🤝 #4: shu do'st bilan qirolliklarni birlashtirish (ittifoqda bo'lmasa)
        if (!me.guest && !(await ally.members(t.owner_id)).includes(String(me.uid))) kb.push([{ text: X.ally, callback_data: 'al:r:' + me.uid }]);
        await tg.send(t.owner_id, O.played(tg.esc(myName), score, t.keys.length) + (top ? '\n' + O.lead(tg.esc(top.name), top.score, top.total) : '') + (ll ? '\n\n' + ll : ''),
          { reply_markup: { inline_keyboard: kb } });
      })().catch(e => console.error('know notify', e)));
      // 🎯 Yechgan odamning o'ziga: rasm (ball + unvon) va «Siz Xda 9/10 ta topdingiz» (mehmonga yozib bo'lmaydi)
      if (!me.guest) waitUntil((async () => {
        const mu = await db.one('select lang from users where id=$1::text', [me.uid]).catch(() => null);
        const ml = mu && (mu.lang === 'uzc' || RES[mu.lang]) ? mu.lang : (RES[b.lang] ? b.lang : t.lang);
        const R = cyr.pick(RES, ml), total = t.keys.length, uv = unvon.of(score, total, ml);
        const own = String(t.owner_name || '').trim() || '…', link = tg.appLink('k_' + id);
        const kb = [[{ text: R.see, url: link, style: 'primary' }],
          [{ text: R.share, url: 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(R.sh(own.split(' ')[0], score, total, uv.t, uv.e)) }]];
        const cap = R.t(tg.esc(own), score, total, uv.e, uv.t), extra = { reply_markup: { inline_keyboard: kb } };
        // rasm faqat 10 savollik test uchun tayyor (public/res/<til>-<ball>.jpg)
        if (total === 10) await tg.photo(me.uid, `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || (req.headers && req.headers.host) || 'tojli.vercel.app'}/res/${RES[ml] || ml === 'uzc' ? ml : 'uz'}-${score}.jpg`, cap, extra);
        else await tg.send(me.uid, cap, extra);
      })().catch(e => console.error('know result msg', e)));
      const v = await view({ ...t, plays: ins.plays }, me);
      v.right = right; // qaysi savollarni topdi (to'g'ri javobning o'zi emas)
      return ok(res, v);
    }

    if (b.a === 'lamp') {
      // 🏮 Testni yechgan odam qirollikka bitta chiroq osadi
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      if (owner) return fail(res, 400, L.own);
      const msg = cleanMsg(b.msg), color = Math.max(0, Math.min(6, Number(b.color) || 0));
      if (!msg) return fail(res, 400, "Tilakni o'zgartiring: havola va so'kinish mumkin emas");
      const r = await db.one(`with ins as (insert into kt_lamps(id, uid, name, color, msg) select $1::text, $2::text, $3::text, $4::smallint, $5::text
          where exists(select 1 from kt_plays where id=$1::text and uid=$2::text) on conflict do nothing returning 1)
        update kt set lamps = lamps + 1 where id=$1::text and exists(select 1 from ins) returning lamps`, [id, me.uid, cut(await nameOf(me), 40), color, msg]);
      if (!r) {
        const has = await db.one('select 1 from kt_lamps where id=$1::text and uid=$2::text', [id, me.uid]);
        return fail(res, has ? 409 : 403, has ? 'Siz chiroq osib bo\'lgansiz 🏮' : 'Avval testni yeching');
      }
      await putKt({ ...t, lamps: r.lamps });
      waitUntil(tg.send(t.owner_id, `🏮 <b>${tg.esc(await nameOf(me))}</b> qirolligingga chiroq osdi: «${tg.esc(msg)}»`,
        { reply_markup: { inline_keyboard: [[{ text: '🏮 Ko\'rish', url: tg.appLink('k_' + id) }]] } }).catch(e => console.error('lamp notify', e)));
      return ok(res, await view({ ...t, lamps: r.lamps }, me));
    }
    if (b.a === 'lampdel') {
      if (!owner) return fail(res, 403, L.gone);
      const r = await db.one(`with d as (delete from kt_lamps where id=$1::text and uid=$2::text returning 1)
        update kt set lamps = greatest(lamps - 1, 0) where id=$1::text and exists(select 1 from d) returning lamps`, [id, String(b.uid || '')]);
      const nt = { ...t, lamps: r ? r.lamps : t.lamps };
      await putKt(nt);
      return ok(res, await view(nt, me));
    }

    if (b.a === 'step') {
      // Bitta javobni tekshirish: birinchi tanlov saqlanadi, qayta bosib bo'lmaydi
      if (owner) return fail(res, 400, L.own);
      if (openState(t) !== 'open') return fail(res, 410, L.closed);
      const k = Number(b.k), c = Number(b.c);
      if (!Number.isInteger(k) || k < 0 || k >= t.keys.length || !Number.isInteger(c) || c < 0 || c > 9) return fail(res, 400, L.bad);
      // Bitta so'rov: allaqachon yechganmi + javobni saqlash (yoki oldin saqlanganini olish)
      const r = await db.one(`with done as (select 1 from kt_plays where id=$1 and uid=$2),
        ins as (insert into kt_steps(id, uid, k, c) select $1::text, $2::text, $3::int, $4::int where not exists(select 1 from done) on conflict do nothing returning c)
        select exists(select 1 from done) as done, coalesce((select c from ins), (select c from kt_steps where id=$1 and uid=$2 and k=$3)) as c`, [id, me.uid, k, c]);
      if (r && r.done) return fail(res, 409, L.already);
      const cc = r ? r.c : c;
      return ok(res, { k, c: cc, right: t.truth[k] === cc });
    }

    if (!owner) return fail(res, 403, L.gone);
    if (b.a === 'privacy') {
      if (!owner) return fail(res, 403, "Faqat test egasi o'zgartira oladi");
      const u = await db.one('update kt set private=$2 where id=$1 returning *', [id, !!b.on]);
      await putKt(u);
      return ok(res, await view(u, me));
    }
    if (b.a === 'reset') {
      // 🔄 Egasi bitta odamning natijasini bekor qiladi — u testni qaytadan ishlay oladi (chirog'i qoladi)
      if (openState(t) !== 'open') return fail(res, 410, "Test yopilgan — natijani bekor qilib bo'lmaydi");
      const uid = String(b.uid || '').slice(0, 40);
      if (!uid || uid === String(me.uid)) return fail(res, 400, L.bad);
      const r = await db.one(`with d as (delete from kt_plays where id=$1::text and uid=$2::text returning name),
          s as (delete from kt_steps where id=$1::text and uid=$2::text)
        update kt set plays = greatest(plays - 1, 0) where id=$1::text and exists(select 1 from d) returning *, (select name from d) as pname`, [id, uid]);
      if (!r) return fail(res, 404, 'Bu natija topilmadi (allaqachon bekor qilingan)');
      const { pname, ...nt } = r;
      await putKt(nt);
      await Promise.all(['pf:' + me.uid, 'pf:' + uid, 'ak:' + me.uid].map(drop));
      // do'stga xabar (mehmon bo'lmasa): o'z tilida, testni ochadigan tugma bilan
      if (!uid.startsWith('g_')) waitUntil((async () => {
        const fu = await db.one('select lang from users where id=$1::text', [uid]);
        const R = cyr.pick(RESET, fu && (fu.lang === 'uzc' || RESET[fu.lang]) ? fu.lang : t.lang);
        await tg.send(uid, R.t(tg.esc(t.owner_name)), { reply_markup: { inline_keyboard: [[{ text: R.b, url: tg.appLink('k_' + id), style: 'primary' }]] } });
      })().catch(e => console.error('reset notify', e)));
      const v = await view(nt, me);
      v.resetName = pname;
      return ok(res, v);
    }
    if (b.a === 'stop') {
      const u = await db.one("update kt set state='stopped' where id=$1 returning *", [id]);
      await putKt(u);
      return ok(res, await view(u, me));
    }
    if (b.a === 'delete') {
      await db.q('delete from kt where id=$1', [id]);
      await setJSON(ktKey(id), { deleted: true }, 120);
      return ok(res, { deleted: true });
    }
    return fail(res, 400, "Noma'lum amal");
  } catch (e) {
    console.error(e);
    return fail(res, 500, 'Xatolik yuz berdi');
  }
};
