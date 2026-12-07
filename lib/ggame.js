const { setJSON } = require('./cache');
// Guruhda TOJ o'yini va Kun savoli.
// Limitlarni tejash: bot guruhda admin emas, shuning uchun faqat buyruq va tugma bosilishini oladi.
// Har bosishda bitta SQL; Telegram'ga faqat kerakli tahrirlar; taymer — alohida qisqa chaqiruv (/api/gtick).
const db = require('./db');
const tg = require('./tg');
const bank = require('./gbank');
const { L } = require('./gtext');
const { webhookSecret } = require('./auth');

const QSEC = 30, LOBBY_MIN = 15, MAX_P = 20;
const LET = ['A', 'B', 'C', 'D'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BASE = () => `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'tojli.vercel.app'}`;
const tkDay = () => new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10); // Toshkent sanasi
const nm = s => tg.esc(String(s || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 24) || '?');
const fromName = f => [f.first_name, f.last_name].filter(Boolean).join(' ').slice(0, 24);
const mention = p => { const id = String(p && p.u || "").replace(/\D/g, ""); return id ? `<a href="tg://user?id=${id}">${nm(p.n)}</a>` : nm(p && p.n); };

// --- Telegram yordamchilari ---
const edit = (chat, mid, text, kb) => tg.api('editMessageText', { chat_id: chat, message_id: mid, text, parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: kb || { inline_keyboard: [] } });
const toast = (id, text, alert) => tg.api('answerCallbackQuery', { callback_query_id: id, text: text || '', show_alert: !!alert });

const adminCache = new Map();
async function isAdmin(chat, uid) {
  const k = chat + ':' + uid, c = adminCache.get(k);
  if (c && Date.now() - c.at < 10 * 60000) return c.v;
  const r = await tg.api('getChatMember', { chat_id: chat, user_id: Number(uid) });
  const v = !!(r.ok && ['creator', 'administrator'].includes(r.result.status));
  if (adminCache.size > 5000) adminCache.clear();
  adminCache.set(k, { v, at: Date.now() });
  return v;
}
const canControl = async (g, chat, uid) => g.starter === uid || await isAdmin(chat, uid);

// --- Guruh ma'lumoti ---
async function touchChat(chat, title, lang) {
  return db.one(`insert into gchats(chat_id, title, lang) values($1,$2,$3)
    on conflict(chat_id) do update set title=excluded.title, gone=false, last_active=now() returning *`, [chat, String(title || '').slice(0, 80), lang]);
}
async function addMembers(chat, list) {
  if (!list.length) return;
  const obj = {}; list.forEach(p => { obj[p.u] = String(p.n).slice(0, 24); });
  // Ko'pi bilan 60 kishi saqlanadi (kun savoli uchun)
  await db.q(`update gchats set members = case when (select count(*) from jsonb_object_keys(members)) >= 60 then members else members || $2::jsonb end where chat_id=$1`, [chat, JSON.stringify(obj)]);
}

// --- Savollarni tayyorlash ---
const OWN = {
  uz: { ha: 'Ha', yoq: "Yo'q" }, ru: { ha: 'Да', yoq: 'Нет' }, en: { ha: 'Yes', yoq: 'No' }
};
function fromOwn(qs, lang) {
  const o = OWN[lang] || OWN.uz;
  return qs.map(q => {
    if (q.t === 'kim') return { k: 'kim', text: q.text, opts: [] };
    if (q.t === 'hayoq') return { k: 'g', text: q.text, opts: [o.ha, o.yoq] };
    if (q.t === 'reyting') return { k: 'g', text: q.text + ' (1–10)', opts: ['1–3', '4–6', '7–8', '9–10'] };
    return { k: 'g', text: q.text, opts: (q.opts || []).slice(0, 4) };
  }).filter(q => q.k === 'kim' || q.opts.length >= 2);
}
async function loadOwn(code) {
  code = String(code || '').replace(/[^A-Za-z0-9]/g, '');
  if (code.length === 7) { // ilovadagi "Jonli — guruhda" o'yini
    const d = await db.one('select owner_name, questions from gdraft where code=$1', [code.toUpperCase()]);
    if (d) return { title: d.owner_name, qs: d.questions };
  }
  if (code.length === 5) {
    const r = await db.one("select owner_name, questions from rooms where code=$1", [code.toUpperCase()]);
    if (r) return { title: r.owner_name, qs: r.questions };
  }
  if (code.length >= 6) {
    const p = await db.one('select owner_name, questions from polls where id=$1 and expires_at > now()', [code]);
    if (p) return { title: p.owner_name, qs: p.questions };
  }
  return null;
}

// --- Ko'rinishlar ---
function lobbyText(g) {
  const T = L(g.lang);
  const list = g.players.map((p, i) => `${i + 1}. ${mention(p)}`).join('\n');
  const title = g.src ? T.ownTitle(nm(g.src)) : T.topics[g.topic] || '';
  return T.lobby(title, g.total, list, Math.max(0, 2 - g.players.length));
}
const lobbyKb = g => ({ inline_keyboard: [[{ text: L(g.lang).join, callback_data: 'gj', style: 'success' }, { text: L(g.lang).start, callback_data: 'gs', style: 'primary' }]] });

function qText(g, q, i, first) {
  const T = L(g.lang);
  const guest = q.k === 'kim' ? null : g.players.find(p => p.u === q.g) || { n: '?' };
  const gname = guest ? nm(guest.n) : '';
  const body = q.text.split('{n}').map(tg.esc).join(gname);
  let s = first ? T.go(g.players.map(mention).join(', ')) + '\n\n' : '';
  s += (q.k === 'kim' ? T.qHeadKim(i + 1, g.total) : T.qHead(i + 1, g.total, gname)) + '\n\n<b>' + body + '</b>';
  if (q.k !== 'kim') s += '\n\n' + q.opts.map((o, j) => `${LET[j]}) ${tg.esc(o)}`).join('\n');
  return s;
}
function qKb(g, q, i, answered) {
  const T = L(g.lang);
  let rows;
  if (q.k === 'kim') {
    const btn = g.players.map((p, j) => ({ text: String(p.n).slice(0, 20), callback_data: `ga:${i}:${j}` }));
    rows = []; for (let j = 0; j < btn.length; j += 2) rows.push(btn.slice(j, j + 2));
  } else rows = [q.opts.map((_, j) => ({ text: LET[j], callback_data: `ga:${i}:${j}` }))];
  rows.push([{ text: T.answered(answered, g.players.length), callback_data: 'gx' }]);
  return { inline_keyboard: rows };
}
function qFoot(g, q) {
  const T = L(g.lang);
  if (q.k === 'kim') return T.qFootKim;
  const guest = g.players.find(p => p.u === q.g);
  return T.qFoot(guest ? nm(guest.n) : '?');
}

// --- Taymer: alohida qisqa chaqiruv, u 30 soniya kutib, savolni yopadi ---
async function schedule(chat, qi, ms) {
  try {
    await fetch(`${BASE()}/api/gtick`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-tick': webhookSecret() }, body: JSON.stringify({ chat, qi, ms }) });
  } catch (e) { console.error('schedule', e); }
}

// --- Buyruqlar ---
async function cmdToj(msg, arg, lang) {
  const chat = String(msg.chat.id), uid = String(msg.from.id), name = fromName(msg.from);
  const gc = await touchChat(chat, msg.chat.title, lang);
  lang = gc.lang || lang;
  const T = L(lang);
  const cur = await db.one(`select state, extract(epoch from now()-updated_at)::int age from gg where chat_id=$1`, [chat]);
  if (cur) {
    const stale = cur.state === 'play' ? cur.age > 180 : cur.age > LOBBY_MIN * 60;
    if (!stale) return tg.send(chat, T.busy);
    await db.q('delete from gg where chat_id=$1', [chat]);
  }
  let own = null;
  if (arg) { own = await loadOwn(arg); if (!own) return tg.send(chat, T.codeBad); }
  const qs = own ? fromOwn(own.qs, lang).slice(0, 15) : null;
  if (own && !qs.length) return tg.send(chat, T.codeBad);
  const g = { chat_id: chat, lang, starter: uid, players: [{ u: uid, n: name }], src: own ? own.title : null, topic: own ? 'own' : null, total: qs ? qs.length : 0 };
  const ins = await db.one(`insert into gg(chat_id, state, starter, lang, players, src, topic, total, questions)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict(chat_id) do nothing returning chat_id`,
    [chat, own ? 'lobby' : 'topic', uid, lang, JSON.stringify(g.players), g.src, g.topic, g.total, qs ? JSON.stringify(qs) : null]);
  if (!ins) return tg.send(chat, T.busy);
  let r;
  if (own) r = await tg.send(chat, lobbyText(g), { reply_markup: lobbyKb(g) });
  else {
    const t = T.topics, keys = bank.TOPICS;
    const rows = []; for (let i = 0; i < keys.length; i += 2) rows.push(keys.slice(i, i + 2).map(k => ({ text: t[k], callback_data: 'gt:' + k })));
    rows.push([{ text: t.rnd, callback_data: 'gt:rnd', style: 'danger' }]);
    r = await tg.send(chat, T.topicQ, { reply_markup: { inline_keyboard: rows } });
  }
  if (r && r.ok) await db.q('update gg set msg_id=$2 where chat_id=$1', [chat, r.result.message_id]);
}

async function cmdOff(msg, lang) {
  const chat = String(msg.chat.id), uid = String(msg.from.id);
  const g = await db.one('select starter, lang, msg_id, cur from gg where chat_id=$1', [chat]);
  const T = L((g && g.lang) || lang);
  if (!g) return tg.send(chat, T.noGame);
  if (!(await canControl(g, chat, uid))) return tg.send(chat, T.notStarter);
  await db.q('delete from gg where chat_id=$1', [chat]);
  const mid = g.cur && g.cur.mid;
  if (mid) await tg.api('editMessageReplyMarkup', { chat_id: chat, message_id: mid, reply_markup: { inline_keyboard: [] } });
  return tg.send(chat, T.stopped(nm(fromName(msg.from))));
}

async function cmdDaily(msg, lang) {
  const chat = String(msg.chat.id), uid = String(msg.from.id);
  const gc = await touchChat(chat, msg.chat.title, lang);
  const T = L(gc.lang || lang);
  if (!(await isAdmin(chat, uid))) return tg.send(chat, T.onlyAdmin);
  const r = await db.one('update gchats set daily = not daily where chat_id=$1 returning daily', [chat]);
  return tg.send(chat, r.daily ? T.dOn : T.dOff);
}

const langKb = { inline_keyboard: [[{ text: "🇺🇿 O'zbekcha", callback_data: 'gl:uz' }, { text: '🇷🇺 Русский', callback_data: 'gl:ru' }, { text: '🇬🇧 English', callback_data: 'gl:en' }]] };
async function welcome(chat, title, lang) {
  const gc = await touchChat(chat, title, lang);
  return tg.send(chat, L(gc.lang || lang).welcome, { reply_markup: langKb });
}
async function cmdLang(msg, lang) {
  const gc = await touchChat(String(msg.chat.id), msg.chat.title, lang);
  return tg.send(String(msg.chat.id), L(gc.lang || lang).langQ, { reply_markup: langKb });
}

// --- O'yinni boshlash ---
async function begin(chat, g) {
  const players = g.players.slice().sort(() => Math.random() - 0.5);
  let qs = g.questions || bank.pick(g.topic, g.total, g.lang);
  let gi = 0;
  qs = qs.map(q => q.k === 'kim' ? q : { ...q, g: players[gi++ % players.length].u });
  const upd = await db.one(`update gg set state='play', questions=$2, total=$3, scores='{}', stats='{}', cur=null, updated_at=now()
    where chat_id=$1 and state='lobby' returning *`, [chat, JSON.stringify(qs), qs.length]);
  if (!upd) return;
  await addMembers(chat, g.players);
  if (g.msg_id) await edit(chat, g.msg_id, lobbyText(g));
  await postQ(chat, upd, 0);
}

async function postQ(chat, g, i) {
  const q = g.questions[i];
  const text = qText(g, q, i, i === 0) + '\n\n' + qFoot(g, q);
  const r = await tg.send(chat, text, { reply_markup: qKb(g, q, i, 0) });
  const cur = { qi: i, mid: r && r.ok ? r.result.message_id : null, dl: Date.now() + QSEC * 1000, ans: {} };
  await db.q(`update gg set cur=$2, updated_at=now() where chat_id=$1 and state='play'`, [chat, JSON.stringify(cur)]);
  await schedule(chat, i, QSEC * 1000 + 1500);
}

// Savolni yopish (taymer yoki hamma javob berganda). Faqat bir marta ishlaydi.
async function closeQ(chat, qi) {
  const g = await db.one(`update gg set cur = jsonb_set(cur, '{done}', 'true'), updated_at=now()
    where chat_id=$1 and state='play' and (cur->>'qi')::int=$2 and not coalesce((cur->>'done')::boolean, false) returning *`, [chat, qi]);
  if (!g) return;
  setJSON('ggc:' + chat + ':' + qi, 1, 300).catch(() => {}); // taymer kutishni erta tugatsin
  const T = L(g.lang), q = g.questions[qi], ans = g.cur.ans || {};
  const scores = g.scores || {}, stats = g.stats || {};
  // Ketma-ket 2 ta savolga hech kim javob bermasa — o'yinni to'xtatamiz
  const idle = Object.keys(ans).length ? 0 : (Number(stats._idle) || 0) + 1;
  stats._idle = idle;
  if (idle >= 2) {
    const gone = await db.one(`delete from gg where chat_id=$1 and state='play' returning chat_id`, [chat]);
    if (!gone) return;
    if (g.cur.mid) await edit(chat, g.cur.mid, qText(g, q, qi, false) + '\n\n' + T.noAns);
    await tg.send(chat, T.idleStop);
    return;
  }
  const st = u => (stats[u] = stats[u] || { c: 0, g: 0, gr: 0, ga: 0 });
  const add = (u, n) => { scores[u] = (scores[u] || 0) + n; };
  const name = u => { const p = g.players.find(x => x.u === u); return p ? mention(p) : nm(''); };
  const lines = [];
  if (q.k === 'kim') {
    const cnt = {}; Object.values(ans).forEach(k => { cnt[k] = (cnt[k] || 0) + 1; });
    const max = Math.max(0, ...Object.values(cnt));
    if (!max) lines.push(T.kimNone);
    else {
      const win = Object.keys(cnt).filter(k => cnt[k] === max);
      lines.push(T.kimTop(win.map(k => g.players[k] ? mention(g.players[k]) : '').join(', '), max));
      const same = Object.keys(ans).filter(u => win.includes(String(ans[u])));
      same.forEach(u => add(u, 1));
      if (same.length) lines.push(T.kimSame(same.map(name).join(', ')));
    }
  } else {
    const truth = ans[q.g];
    if (truth == null) lines.push(T.noGuest(name(q.g)));
    else {
      const guessers = Object.keys(ans).filter(u => u !== q.g);
      const right = guessers.filter(u => String(ans[u]) === String(truth));
      guessers.forEach(u => { st(u).g++; });
      right.forEach(u => { add(u, 1); st(u).c++; });
      st(q.g).ga += guessers.length; st(q.g).gr += right.length;
      lines.push(T.right(`${LET[truth]}) ${tg.esc(q.opts[truth])}`));
      lines.push(right.length ? T.guessed(right.map(name).join(', ')) : T.nobody);
      if (right.length) { add(q.g, 1); lines.push(T.guestPt(name(q.g))); }
    }
  }
  if (g.cur.mid) await edit(chat, g.cur.mid, qText(g, q, qi, false) + '\n\n' + lines.join('\n'));
  const next = qi + 1;
  if (next >= g.questions.length) {
    await db.q(`update gg set scores=$2, stats=$3 where chat_id=$1`, [chat, JSON.stringify(scores), JSON.stringify(stats)]);
    return finish(chat, { ...g, scores, stats });
  }
  await db.q(`update gg set scores=$2, stats=$3, updated_at=now() where chat_id=$1`, [chat, JSON.stringify(scores), JSON.stringify(stats)]);
  await sleep(2500);
  const still = await db.one(`select state from gg where chat_id=$1`, [chat]); // /tojoff bosilgan bo'lishi mumkin
  if (still && still.state === 'play') await postQ(chat, { ...g, scores, stats }, next);
}

async function finish(chat, g) {
  const gone = await db.one(`delete from gg where chat_id=$1 and state='play' returning chat_id`, [chat]);
  if (!gone) return;
  const T = L(g.lang);
  const rows = g.players.map(p => ({ ...p, s: g.scores[p.u] || 0, st: g.stats[p.u] || { c: 0, g: 0, gr: 0, ga: 0 } })).sort((a, b) => b.s - a.s);
  const top = rows[0].s, kings = rows.filter(r => r.s === top);
  const medal = ['🥇', '🥈', '🥉'];
  let s = T.over + '\n\n' + (top > 0 ? (kings.length > 1 ? T.kings : T.king)(kings.map(mention).join(', '), top) + '\n\n' : '');
  s += rows.map((r, i) => `${medal[i] || (i + 1) + '.'} ${mention(r)} · ${r.s}`).join('\n');
  const aw = [];
  const best = rows.filter(r => r.st.c > 0).sort((a, b) => b.st.c - a.st.c || a.st.g - b.st.g)[0];
  if (best) aw.push(T.aBest(mention(best), best.st.c, best.st.g));
  const asked = rows.filter(r => r.st.ga > 0);
  const open = asked.filter(r => r.st.gr === r.st.ga).sort((a, b) => b.st.ga - a.st.ga)[0];
  if (open) aw.push(T.aOpen(mention(open)));
  const myst = asked.filter(r => r.st.gr === 0 && r !== open).sort((a, b) => b.st.ga - a.st.ga)[0];
  if (myst) aw.push(T.aMyst(mention(myst)));
  if (aw.length) s += '\n\n' + T.awards + '\n' + aw.join('\n');
  // Xazina: o'yin uchun +1, kuniga 2 tagacha, 30 da to'ladi
  const day = tkDay();
  const prev = await db.one('select gem_day::text d, gem_today, gems from gchats where chat_id=$1', [chat]);
  if (prev) {
    const today = prev.d === day ? prev.gem_today : 0, add = today < 2 ? 1 : 0;
    let gems = prev.gems + add;
    if (gems >= 30) { s += '\n\n' + T.gemsFull; gems = 0; } else s += '\n\n' + T.gems(gems, add);
    await db.q(`update gchats set games=games+1, gems=$2, gem_today=$3, gem_day=$4::date, last_active=now() where chat_id=$1`, [chat, gems, today + add, day]);
  }
  await tg.send(chat, s, { reply_markup: { inline_keyboard: [
    [{ text: T.again, callback_data: 'gn', style: 'success' }],
    [{ text: T.shareGroup, url: `https://t.me/${tg.BOT_USERNAME}?startgroup=toj` }]
  ] } });
}

// --- Tugmalar ---
async function onCallback(cq) {
  const data = String(cq.data || ''), msg = cq.message;
  if (!msg || !msg.chat) return toast(cq.id);
  const chat = String(msg.chat.id), uid = String(cq.from.id), name = fromName(cq.from);
  if (data === 'gx') return toast(cq.id);
  if (data.startsWith('d:')) return dailyAnswer(cq, chat, uid, name, data.slice(2));
  if (data.startsWith('gl:')) { // guruh tilini almashtirish (faqat adminlar)
    const nl = data.slice(3);
    if (!['uz', 'ru', 'en'].includes(nl)) return toast(cq.id);
    const gc = await db.one('select lang from gchats where chat_id=$1', [chat]);
    if (!(await isAdmin(chat, uid))) return toast(cq.id, L((gc && gc.lang) || nl).onlyAdmin, true);
    await db.q('update gchats set lang=$2 where chat_id=$1', [chat, nl]);
    await db.q("update gg set lang=$2 where chat_id=$1 and state in ('topic','count','lobby')", [chat, nl]);
    await toast(cq.id, L(nl).langSet);
    return edit(chat, msg.message_id, L(nl).welcome, langKb);
  }
  if (data === 'gn') { // "Yana o'ynaymiz"
    await toast(cq.id);
    await tg.api('editMessageReplyMarkup', { chat_id: chat, message_id: msg.message_id, reply_markup: { inline_keyboard: [] } });
    return cmdToj({ chat: msg.chat, from: cq.from }, '', null);
  }
  const g = await db.one(`select *, extract(epoch from now()-created_at)::int age from gg where chat_id=$1`, [chat]);
  const T = L((g && g.lang) || 'uz');
  if (!g) { await tg.api('editMessageReplyMarkup', { chat_id: chat, message_id: msg.message_id, reply_markup: { inline_keyboard: [] } }); return toast(cq.id, T.noGame); }

  if (g.state !== 'play' && g.age > LOBBY_MIN * 60) {
    await db.q('delete from gg where chat_id=$1', [chat]);
    await edit(chat, g.msg_id || msg.message_id, T.expired);
    return toast(cq.id);
  }

  if (data.startsWith('gt:')) {
    if (g.state !== 'topic') return toast(cq.id);
    if (!(await canControl(g, chat, uid))) return toast(cq.id, T.notStarter, true);
    const topic = data.slice(3);
    if (topic !== 'rnd' && !bank.TOPICS.includes(topic)) return toast(cq.id);
    const u = await db.one(`update gg set state='count', topic=$2, updated_at=now() where chat_id=$1 and state='topic' returning chat_id`, [chat, topic]);
    if (!u) return toast(cq.id);
    await edit(chat, msg.message_id, T.countQ(T.topics[topic]), { inline_keyboard: [[5, 10, 15].map(n => ({ text: String(n), callback_data: 'gc:' + n }))] });
    return toast(cq.id);
  }
  if (data.startsWith('gc:')) {
    if (g.state !== 'count') return toast(cq.id);
    if (!(await canControl(g, chat, uid))) return toast(cq.id, T.notStarter, true);
    const n = [5, 10, 15].includes(Number(data.slice(3))) ? Number(data.slice(3)) : 5;
    const u = await db.one(`update gg set state='lobby', total=$2, updated_at=now() where chat_id=$1 and state='count' returning *`, [chat, n]);
    if (!u) return toast(cq.id);
    await edit(chat, msg.message_id, lobbyText(u), lobbyKb(u));
    return toast(cq.id);
  }
  if (data === 'gj') {
    if (g.state !== 'lobby') return toast(cq.id);
    if (g.players.some(p => p.u === uid)) return toast(cq.id, T.already);
    if (g.players.length >= MAX_P) return toast(cq.id, T.full, true);
    const u = await db.one(`update gg set players = players || $2::jsonb, updated_at=now()
      where chat_id=$1 and state='lobby' and not (players @> $3::jsonb) and jsonb_array_length(players) < $4 returning *`,
      [chat, JSON.stringify([{ u: uid, n: name }]), JSON.stringify([{ u: uid }]), MAX_P]);
    if (!u) return toast(cq.id, T.already);
    await toast(cq.id, T.joined);
    return edit(chat, msg.message_id, lobbyText(u), lobbyKb(u));
  }
  if (data === 'gs') {
    if (g.state !== 'lobby') return toast(cq.id);
    if (!(await canControl(g, chat, uid))) return toast(cq.id, T.notStarter, true);
    if (g.players.length < 2) return toast(cq.id, T.need2, true);
    await toast(cq.id);
    return begin(chat, g);
  }
  if (data.startsWith('ga:')) {
    const [, qs, ks] = data.split(':');
    const qi = Number(qs), k = Number(ks);
    if (g.state !== 'play' || !g.cur || g.cur.qi !== qi || g.cur.done) return toast(cq.id, T.late);
    if (!g.players.some(p => p.u === uid)) return toast(cq.id, T.notPlayer, true);
    const q = g.questions[qi];
    const max = q.k === 'kim' ? g.players.length : q.opts.length;
    if (!(k >= 0 && k < max)) return toast(cq.id);
    if (Date.now() > g.cur.dl + 3000) { await toast(cq.id, T.late); return closeQ(chat, qi); } // taymer yo'qolgan bo'lsa ham o'yin to'xtamaydi
    const u = await db.one(`update gg set cur = jsonb_set(cur, array['ans', $3::text], to_jsonb($4::int))
      where chat_id=$1 and state='play' and (cur->>'qi')::int=$2 and not coalesce((cur->>'done')::boolean,false) and not (cur->'ans' ? $3::text)
      returning cur, players`, [chat, qi, uid, k]);
    if (!u) return toast(cq.id, T.already);
    await toast(cq.id, q.k !== 'kim' && q.g === uid ? T.gotTruth : T.gotAns);
    const n = Object.keys(u.cur.ans).length;
    if (n >= u.players.length) return closeQ(chat, qi);
    return tg.api('editMessageReplyMarkup', { chat_id: chat, message_id: msg.message_id, reply_markup: qKb(g, q, qi, n) });
  }
  return toast(cq.id);
}

// --- Kun savoli ---
async function dailyAnswer(cq, chat, uid, name, ks) {
  const k = Number(ks);
  const gc = await db.one('select lang, dq from gchats where chat_id=$1', [chat]);
  const T = L((gc && gc.lang) || 'uz');
  if (!gc || !gc.dq || gc.dq.mid !== cq.message.message_id || !(k >= 0 && k < 4)) return toast(cq.id, T.dOld);
  const u = await db.one(`update gchats set dq = jsonb_set(dq, array['ans', $2::text], to_jsonb($3::int)),
      members = case when members ? $2::text or (select count(*) from jsonb_object_keys(members)) >= 60 then members else members || jsonb_build_object($2::text, $4::text) end
    where chat_id=$1 and dq is not null and (dq->>'mid')::bigint=$5 and not (dq->'ans' ? $2::text) returning chat_id`, [chat, uid, k, name, cq.message.message_id]);
  return toast(cq.id, u ? (gc.dq.g === uid ? T.gotTruth : T.dAns) : T.already);
}

// Cron: tushda savol yuborish
async function dailySend() {
  const rows = await db.q(`select chat_id, lang, members from gchats where daily and not gone and last_active > now() - interval '30 days'`);
  let n = 0;
  for (const c of rows) {
    const T = L(c.lang);
    const mem = Object.entries(c.members || {});
    if (mem.length < 2) continue;
    const [gu, gn] = mem[Math.floor(Math.random() * mem.length)];
    const q = bank.random1(c.lang);
    const qt = q.text.split('{n}').map(tg.esc).join(nm(gn));
    const r = await tg.send(c.chat_id, T.dQ(nm(gn), qt, q.opts.map((o, j) => `${LET[j]}) ${tg.esc(o)}`).join('\n')),
      { reply_markup: { inline_keyboard: [q.opts.map((_, j) => ({ text: LET[j], callback_data: 'd:' + j }))] } });
    if (r && r.ok) {
      await db.q('update gchats set dq=$2 where chat_id=$1', [c.chat_id, JSON.stringify({ mid: r.result.message_id, g: gu, gn, q: qt, opts: q.opts, ans: {} })]);
      n++;
    } else if (r && [400, 403].includes(r.error_code)) await db.q('update gchats set gone=true, daily=false where chat_id=$1', [c.chat_id]);
    await sleep(60);
  }
  return n;
}

// Cron: kechqurun javobni ochish
async function dailyReveal() {
  const rows = await db.q(`select chat_id, lang, dq, streak, members from gchats where dq is not null`);
  for (const c of rows) {
    const T = L(c.lang), d = c.dq, ans = d.ans || {}, truth = ans[d.g];
    let text, streak;
    if (truth == null) { streak = 0; text = T.dNoGuest(nm(d.gn), streak); }
    else {
      const guessers = Object.keys(ans).filter(u => u !== d.g);
      const right = guessers.filter(u => ans[u] === truth);
      streak = guessers.length ? (c.streak || 0) + 1 : 0;
      const m = c.members || {};
      const list = right.length ? L(c.lang).guessed(right.map(u => mention({ u, n: m[u] })).join(', ')).replace(' (+1)', '') : L(c.lang).nobody;
      text = T.dRes(`${LET[truth]}) ${tg.esc(d.opts[truth])}`, list, nm(d.gn), right.length > 0, streak);
    }
    await tg.api('editMessageReplyMarkup', { chat_id: c.chat_id, message_id: d.mid, reply_markup: { inline_keyboard: [] } });
    await tg.send(c.chat_id, text, { reply_parameters: { message_id: d.mid, allow_sending_without_reply: true } });
    await db.q('update gchats set dq=null, streak=$2 where chat_id=$1', [c.chat_id, streak]);
    await sleep(60);
  }
}

// Admin: eng faol guruhlar
async function topGroups() {
  const t = await db.one(`select count(*)::int n, count(*) filter (where daily)::int d, count(*) filter (where last_active > now() - interval '7 days')::int w from gchats where not gone`);
  const rows = await db.q(`select title, chat_id, games, streak, daily from gchats where not gone order by games desc, last_active desc limit 15`);
  return `👥 <b>Guruhlar</b>\nJami: ${t.n} · 7 kunda faol: ${t.w} · Kun savoli yoqilgan: ${t.d}\n\n` +
    (rows.length ? rows.map((r, i) => `${i + 1}. ${tg.esc(r.title || r.chat_id)} · 🎮 ${r.games}${r.streak ? ' · 🔥 ' + r.streak : ''}${r.daily ? ' · ☀️' : ''}`).join('\n') : "Hali guruh yo'q 💤");
}

module.exports = { cmdToj, cmdOff, cmdDaily, cmdLang, welcome, onCallback, closeQ, dailySend, dailyReveal, topGroups, touchChat };
