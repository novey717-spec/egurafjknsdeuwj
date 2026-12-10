// 🤝 Ittifoq: 3 tagacha qirollik birlashadi — bosh sahifada o'rtada bittasi, chap/o'ngda kichikroq.
// So'rov: egasi "X testingni yechdi" xabari ostidagi tugmani bosadi → X ga so'rov boradi (bot + ilovada karta).
// Qabul qilinsa ikkala guruh birlashadi (jami ko'pi bilan 3 kishi). Hech qanday tasodif/pul yo'q.
const db = require('./db');
const tg = require('./tg');

const MAX = 3, REQ_DAYS = 7;
const T = {
  uz: {
    ask: n => `🤝 <b>${n}</b> qirolliklarni birlashtirmoqchi!\n\nBirlashsangiz, qirolliklaringiz bosh sahifada yonma-yon turadi (3 tagacha). Bosib, birining o'rniga ikkinchisini o'rtaga olib kelasiz 👑`,
    yes: '✅ Birlashish', no: '❌ Yo\'q', see: '👀 Qirolligini ko\'rish', open: '🏰 Qirollikni ochish',
    sent: 'So\'rov yuborildi 🤝', sentApp: 'So\'rov yuborildi 🤝 U ilovaga kirganda ko\'radi',
    already: 'Siz allaqachon ittifoqdoshsiz 🤝', full: 'Ittifoqda joy yo\'q — ko\'pi bilan 3 ta qirollik', self: 'Bu o\'zingiz 🙂',
    notFriend: 'Bu odam qirolligingizni o\'ynamagan', old: 'So\'rov eskirgan ⌛', bad: 'Xatolik, qaytadan urinib ko\'ring',
    joined: n => `🤝 <b>${n}</b> bilan qirolliklaringiz birlashdi! Bosh sahifada yonma-yon turibdi 👑`,
    done: n => `✅ ${n} bilan birlashdingiz 🤝`, declined: 'Rad etildi', left: 'Ittifoqdan chiqdingiz'
  },
  ru: {
    ask: n => `🤝 <b>${n}</b> хочет объединить королевства!\n\nПосле объединения ваши королевства будут рядом на главной (до 3). Нажмите на соседнее — и оно встанет в центр 👑`,
    yes: '✅ Объединиться', no: '❌ Нет', see: '👀 Его королевство', open: '🏰 Открыть королевство',
    sent: 'Запрос отправлен 🤝', sentApp: 'Запрос отправлен 🤝 Увидит, когда откроет приложение',
    already: 'Вы уже в союзе 🤝', full: 'В союзе нет места — максимум 3 королевства', self: 'Это вы 🙂',
    notFriend: 'Этот человек не проходил ваш тест', old: 'Запрос устарел ⌛', bad: 'Ошибка, попробуйте ещё раз',
    joined: n => `🤝 Ваши королевства с <b>${n}</b> объединились! Они рядом на главной 👑`,
    done: n => `✅ Вы объединились с ${n} 🤝`, declined: 'Отклонено', left: 'Вы вышли из союза'
  },
  en: {
    ask: n => `🤝 <b>${n}</b> wants to unite your kingdoms!\n\nOnce united, your kingdoms stand side by side on the home screen (up to 3). Tap one to bring it to the center 👑`,
    yes: '✅ Unite', no: '❌ No', see: '👀 See their kingdom', open: '🏰 Open kingdom',
    sent: 'Request sent 🤝', sentApp: "Request sent 🤝 They'll see it when they open the app",
    already: "You're already allies 🤝", full: 'No room in the alliance — 3 kingdoms max', self: "That's you 🙂",
    notFriend: "This person hasn't taken your test", old: 'Request expired ⌛', bad: 'Something went wrong, try again',
    joined: n => `🤝 Your kingdom is now united with <b>${n}</b>! They stand side by side on the home screen 👑`,
    done: n => `✅ United with ${n} 🤝`, declined: 'Declined', left: 'You left the alliance'
  }
};
const L = l => require('./cyr').pick(T, l);
const isGuest = uid => String(uid).startsWith('g_');

async function langOf(uid) { const r = await db.one('select lang from users where id=$1::text', [String(uid)]); return (r && r.lang) || 'uz'; }
async function nameOf(uid) { const r = await db.one("select coalesce(nullif(nick, ''), name) as name from users where id=$1::text", [String(uid)]); return (r && r.name) || '?'; }

// Odamning ittifoqdagi a'zolari (o'zi bilan). Ittifoqda bo'lmasa — faqat o'zi.
async function members(uid) {
  const rows = await db.q('select uid from ally where gid = (select gid from ally where uid=$1::text) order by joined_at, uid', [String(uid)]);
  return rows.length ? rows.map(r => r.uid) : [String(uid)];
}
async function canJoin(a, b) {
  const ma = await members(a), mb = await members(b);
  if (ma.includes(String(b))) return { err: 'already' };
  const all = [...new Set(ma.concat(mb))];
  if (all.length > MAX) return { err: 'full' };
  return { all };
}

// Egasi (from) → do'sti (to) ga so'rov. Faqat qirolligini o'ynagan odamga.
async function request(from, to) {
  from = String(from); to = String(to);
  const l = L(await langOf(from));
  if (from === to) return { ok: false, msg: l.self };
  if (isGuest(to)) return { ok: false, msg: l.bad };
  const played = await db.one('select 1 from kt_plays p join kt k on k.id=p.id where k.owner_id=$1::text and p.uid=$2::text limit 1', [from, to]);
  if (!played) return { ok: false, msg: l.notFriend };
  const c = await canJoin(from, to);
  if (c.err) return { ok: false, msg: l[c.err] };
  const fromName = await nameOf(from);
  await db.q(`insert into ally_req(from_uid, to_uid, from_name) values($1,$2,$3)
    on conflict(from_uid, to_uid) do update set created_at = now(), from_name = excluded.from_name`, [from, to, fromName]);
  const lt = L(await langOf(to));
  const kt = await db.one('select id from kt where owner_id=$1::text order by created_at desc limit 1', [from]);
  const kb = [[{ text: lt.yes, callback_data: 'al:y:' + from }, { text: lt.no, callback_data: 'al:n:' + from }]];
  if (kt) kb.push([{ text: lt.see, url: tg.appLink('k_' + kt.id) }]);
  const r = await tg.send(to, lt.ask(tg.esc(fromName)), { reply_markup: { inline_keyboard: kb } }).catch(() => null);
  return { ok: true, msg: r && r.ok ? l.sent : l.sentApp };
}

// to — so'rovni olgan odam. yes=true → birlashadi.
async function answer(to, from, yes) {
  to = String(to); from = String(from);
  const l = L(await langOf(to));
  const req = await db.one(`delete from ally_req where from_uid=$1::text and to_uid=$2::text returning created_at`, [from, to]);
  if (!req || new Date(req.created_at) < new Date(Date.now() - REQ_DAYS * 864e5)) return { ok: false, msg: l.old };
  if (!yes) return { ok: true, msg: l.declined };
  const c = await canJoin(from, to);
  if (c.err) return { ok: false, msg: l[c.err] };
  // Bitta guruh: mavjud gid (agar bo'lsa) yoki yangisi — barcha a'zolar shu gid'ga o'tadi
  const ex = await db.one('select gid from ally where uid = any($1::text[]) order by joined_at limit 1', [c.all]);
  const gid = ex ? ex.gid : 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await db.q(`insert into ally(uid, gid) select unnest($1::text[]), $2::text on conflict(uid) do update set gid = excluded.gid`, [c.all, gid]);
  const toName = await nameOf(to), fromName = await nameOf(from);
  const lf = L(await langOf(from));
  await tg.send(from, lf.joined(tg.esc(toName)), { reply_markup: { inline_keyboard: [[{ text: lf.open, url: tg.appLink('') }]] } }).catch(() => null);
  return { ok: true, msg: l.done(fromName) };
}

async function leave(uid) {
  const r = await db.one('delete from ally where uid=$1::text returning gid', [String(uid)]);
  if (r) await db.q('delete from ally where gid=$1::text and (select count(*) from ally where gid=$1::text) < 2', [r.gid]);
  return { ok: true };
}

// Egasi yuborgan, hali javobsiz so'rovlar (natijalar ro'yxatida "⏳" ko'rsatish uchun)
async function outgoing(uid) {
  const rows = await db.q(`select to_uid from ally_req where from_uid=$1::text and created_at > now() - interval '${REQ_DAYS} days'`, [String(uid)]);
  return new Set(rows.map(r => String(r.to_uid)));
}
async function incoming(uid) {
  return db.q(`select from_uid as uid, from_name as name from ally_req where to_uid=$1::text and created_at > now() - interval '${REQ_DAYS} days' order by created_at desc limit 5`, [String(uid)]);
}

// Bot tugmalari: al:r:<uid> (egasi so'radi), al:y:<uid> / al:n:<uid> (do'sti javob berdi)
async function onCallback(cq) {
  const me = String(cq.from.id), [, op, other] = String(cq.data || '').split(':');
  const ans = (text, alert) => tg.api('answerCallbackQuery', { callback_query_id: cq.id, text: String(text || '').slice(0, 190), show_alert: !!alert });
  try {
    if (!/^\d{3,15}$/.test(other || '')) return ans('⛔');
    if (op === 'r') { const r = await request(me, other); return ans(r.msg, !r.ok); }
    if (op === 'y' || op === 'n') {
      const r = await answer(me, other, op === 'y');
      if (cq.message) await tg.api('editMessageReplyMarkup', { chat_id: me, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => null);
      return ans(r.msg, !r.ok);
    }
    return ans('⛔');
  } catch (e) { console.error('ally cb', e); return ans(L('uz').bad, true); }
}

module.exports = { members, request, answer, leave, incoming, outgoing, onCallback, MAX, L };
