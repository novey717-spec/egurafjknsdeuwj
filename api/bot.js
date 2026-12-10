// Telegram bot webhook: /start va admin komandalar
const db = require('../lib/db');
const tg = require('../lib/tg');
const { isSuperAdmin, webhookSecret } = require('../lib/auth');
const { waitUntil, setJSON, getJSON } = require('../lib/cache');
const { endRoom, finalizePollWithResults } = require('../lib/finish');
const i18n = require('../lib/i18n');
const gg = require('../lib/ggame');
const pe = require('../lib/pemoji');

const HOWTO_URL = 'https://t.me/tojlibotuz/6'; // qo'llanma videosi (kanal posti)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const base = req => `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host}`;

const HELP = `👑 <b>Admin komandalar</b>

/xabar — hammaga xabar (matn, rasm, rasm+matn, inline tugmali — qanday yuborsangiz shunday ketadi)
/bekor — /xabar'ni bekor qilish
/usercount — foydalanuvchilar soni
/stats — bugungi statistika
/topref — top 5 eng ko'p do'st qo'shganlar (username bilan)
/top50 — top 50 (yoki /topref 20 — xohlagan son, max 100)
/games — hozir o'ynalayotgan xonalar
/closegame &lt;kod&gt; — xonani majburan yopish
/polls — faol so'rovnomalar
/poll &lt;id&gt; — so'rovnoma savollari va ma'lumoti
/closepoll &lt;id&gt; — so'rovnomani yopish (natija egasiga boradi)
/user &lt;id&gt; — foydalanuvchi haqida
/block &lt;id&gt; — bloklash
/unblock &lt;id&gt; — blokdan chiqarish
/reports — shikoyat qilingan savollar
/clearreports — shikoyatlarni tozalash
/addadmin &lt;id&gt; — admin qo'shish
/deladmin &lt;id&gt; — adminlikdan olish
/maintenance on|off — texnik ishlar rejimi
/guruhlar — eng faol guruhlar (TOJ o'yini)
/emoji — premium emojilar (qo'shish: shunchaki premium emoji yuboring)
/emojireset — premium emojilarni o'chirish`;

// Faqat havola tugmalari (boshqa botning callback tugmalari bizda ishlamaydi)
function cleanKb(rm) {
  const rows = ((rm && rm.inline_keyboard) || []).map(r => r.filter(b => b.url).map(b => ({ text: b.text, url: b.url }))).filter(r => r.length);
  return rows.length ? { inline_keyboard: rows } : undefined;
}
// Admin yuborgan xabarni (matn / rasm / rasm+matn / video / tugmali) hammaga aynan o'zidek nusxalash
async function broadcastCopy(adminId, src) {
  const users = await db.q("select id from users where not blocked and id not like 'g\\_%' order by created_at");
  let okN = 0, failN = 0; const t0 = Date.now();
  for (const u of users) {
    if (Date.now() - t0 > 280000) { failN += users.length - okN - failN; break; } // server vaqt chegarasi
    const body = { chat_id: u.id, from_chat_id: src.chat, message_id: src.mid };
    if (src.kb) body.reply_markup = src.kb;
    const r = await tg.api('copyMessage', body);
    if (r.ok) okN++; else failN++;
    if (r.error_code === 429 && r.parameters && r.parameters.retry_after) await sleep(r.parameters.retry_after * 1000);
    else await sleep(40); // Telegram cheklovi: soniyasiga ~25 ta
  }
  await tg.send(adminId, `📢 Xabar yuborildi.\n✅ Yetkazildi: ${okN}\n❌ Yetkazilmadi: ${failN} (botni bloklaganlar)`);
}
// /xabar tasdiqlash tugmalari
async function onBcCallback(cq) {
  const uid = String(cq.from.id), d = cq.data;
  const ans = text => tg.api('answerCallbackQuery', { callback_query_id: cq.id, text });
  if (!isSuperAdmin(uid) && !(await extraAdmins()).has(uid)) return ans('⛔');
  const src = await getJSON('bcm:' + uid);
  const done = t => tg.api('editMessageText', { chat_id: uid, message_id: cq.message.message_id, text: t });
  if (d === 'bc:no' || !src) { await setJSON('bcm:' + uid, null, 5); await ans(src ? 'Bekor qilindi' : 'Eskirgan'); return done(src ? '❌ Bekor qilindi' : '⌛ Eskirgan. Qaytadan: /xabar'); }
  const fresh = await db.one('insert into settings(k,v) values($1,$2) on conflict do nothing returning k', ['bc:' + src.chat + ':' + src.mid, '1']);
  if (!fresh) return ans('Allaqachon yuborilgan');
  await setJSON('bcm:' + uid, null, 5);
  await ans('Yuborilmoqda…');
  await done('⏳ Xabar yuborilmoqda...');
  waitUntil(broadcastCopy(uid, src).catch(e => tg.send(uid, '❌ Xatolik: ' + tg.esc(e.message))));
}

async function broadcast(adminId, text) {
  const users = await db.q("select id from users where not blocked and id not like 'g\\_%' order by created_at");
  let okN = 0, failN = 0;
  for (const u of users) {
    const r = await tg.send(u.id, text);
    if (r.ok) okN++; else failN++;
    if (r.error_code === 429 && r.parameters && r.parameters.retry_after) await sleep(r.parameters.retry_after * 1000);
    else await sleep(45); // Telegram cheklovi: soniyasiga ~30 ta xabardan oshmaslik
  }
  await tg.send(adminId, `📢 Xabar yuborildi.\n✅ Yetkazildi: ${okN}\n❌ Yetkazilmadi: ${failN} (botni bloklaganlar)`);
}

// --- Limitni tejash: oddiy foydalanuvchilar uchun bazaga deyarli tegmaymiz ---
const ADMIN_CMDS = new Set(['/help', '/admin', '/xabar', '/usercount', '/stats', '/topref', '/top50', '/games', '/closegame', '/polls', '/poll', '/closepoll', '/user', '/block', '/unblock', '/reports', '/clearreports', '/addadmin', '/deladmin', '/maintenance', '/guruhlar', '/emoji', '/emojireset', '/bekor']);
const lastStart = new Map();   // uid -> vaqt (takroriy /start'ni e'tiborsiz qoldirish)
const known = new Map();       // uid -> {blocked, at} (bazaga har safar bormaslik uchun)
let adminCache = { ids: new Set(), at: 0 };

async function extraAdmins() {
  if (Date.now() - adminCache.at < 5 * 60000) return adminCache.ids;
  const rows = await db.q('select id from users where admin');
  adminCache = { ids: new Set(rows.map(r => r.id)), at: Date.now() };
  return adminCache.ids;
}

async function remember(uid, name, username, src) {
  const k = known.get(uid);
  if (k && Date.now() - k.at < 6 * 3600000) return k;
  const st = await db.touchUser({ uid, name, username, guest: false }, src);
  const v = { blocked: !!(st && st.blocked), admin: !!(st && st.admin), lang: (st && st.lang) || null, at: Date.now() };
  known.set(uid, v);
  if (known.size > 20000) known.clear();
  return v;
}

async function handle(req, msg, updateId) {
  const from = msg.from;
  if (!from || from.is_bot || !msg.chat || msg.chat.type !== 'private') return;
  const uid = String(from.id);
  const text = String(msg.text || '').trim();
  // /xabar'dan keyingi xabar: qanday bo'lsa shunday (matn, rasm, rasm+matn, tugmali) — oldin ko'rsatamiz, tasdiqdan keyin hammaga
  if (!text.startsWith('/') && (isSuperAdmin(uid) || (await extraAdmins()).has(uid)) && (await getJSON('bcw:' + uid))) {
    await setJSON('bcw:' + uid, null, 5);
    const src = { chat: uid, mid: msg.message_id, kb: cleanKb(msg.reply_markup) };
    await setJSON('bcm:' + uid, src, 1800);
    const n = await db.one("select count(*)::int n from users where not blocked and id not like 'g\\_%'");
    await tg.send(uid, '👇 <b>Ko\'rinishi:</b>');
    await tg.api('copyMessage', { chat_id: uid, from_chat_id: uid, message_id: msg.message_id, ...(src.kb ? { reply_markup: src.kb } : {}) });
    return tg.send(uid, `Shu xabar <b>${n ? n.n : 0}</b> kishiga yuborilsinmi?`, { reply_markup: { inline_keyboard: [[{ text: '✅ Yuborish', callback_data: 'bc:go' }, { text: '❌ Bekor', callback_data: 'bc:no' }]] } });
  }
  // Admin premium emoji yuborsa — ularni botga "o'rgatamiz" (oddiy emoji -> premium emoji)
  const ce = (msg.entities || []).filter(e => e.type === 'custom_emoji' && e.custom_emoji_id);
  if (ce.length && !text.startsWith('/') && (isSuperAdmin(uid) || (await extraAdmins()).has(uid))) {
    const raw = String(msg.text || ''), m = await pe.map(), added = [];
    for (const e of ce) {
      const ch = pe.norm(raw.slice(e.offset, e.offset + e.length));
      if (ch && /\p{Extended_Pictographic}|\p{Emoji_Presentation}/u.test(ch)) { m[ch] = e.custom_emoji_id; added.push(ch); }
    }
    if (!added.length) return tg.send(uid, "Premium emoji topilmadi 🤔");
    await pe.save(m);
    return tg.send(uid, `✅ Saqlandi: ${[...new Set(added)].join(' ')}\n\nEndi bot xabarlarida shu emojilar animatsion chiqadi ✨\nHammasi: /emoji`);
  }
  if (!text.startsWith('/')) return; // oddiy xabarlar — butunlay e'tiborsiz
  const [cmdRaw, ...rest] = text.split(/\s+/);
  const cmd = cmdRaw.split('@')[0].toLowerCase();
  const arg = text.slice(cmdRaw.length).trim();
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ').slice(0, 40);

  if (cmd !== '/start') {
    // Admin bo'lmaganlarning komandalari — javobsiz, bazaga so'rovsiz
    if (!ADMIN_CMDS.has(cmd)) return;
    if (!isSuperAdmin(uid) && !(await extraAdmins()).has(uid)) return;
  } else {
    // /start qayta-qayta bosilsa: 60 soniya ichida takrorlari e'tiborsiz (bazaga ham, Telegramga ham so'rov yo'q)
    const last = lastStart.get(uid) || 0;
    if (Date.now() - last < 60000) return;
    lastStart.set(uid, Date.now());
    if (lastStart.size > 20000) lastStart.clear();
  }
  const st = await remember(uid, name, from.username, cmd === '/start' ? rest[0] : null);
  if (st.blocked) return;

  if (cmd === '/start') {
    const p = (rest[0] || '').replace(/[^A-Za-z0-9_]/g, '');
    let url = base(req);
    if (p.startsWith('r_')) url += `/?r=${p.slice(2)}`;
    if (p.startsWith('p_')) url += `/?p=${p.slice(2)}`;
    if (p.startsWith('k_')) url += `/?k=${p.slice(2)}`;
    const lang = st.lang || 'uz'; // ilovada tanlangan til, bo'lmasa o'zbekcha (Telegram ilovasi tili emas)
    const L = k => i18n.t(lang, k);
    return tg.send(uid, L('start')(tg.esc(name)),
      { reply_markup: { inline_keyboard: [
        [{ text: L('open'), web_app: { url }, style: 'primary' }],
        [{ text: L('howto'), url: HOWTO_URL, style: 'success' }],
        [{ text: L('addGroup'), url: `https://t.me/${tg.BOT_USERNAME}?startgroup=toj` }]
      ] } });
  }

  switch (cmd) {
    case '/help': case '/admin':
      return tg.send(uid, HELP);

    case '/xabar': {
      if (arg) { // tezkor: /xabar Salom — oddiy matn
        const fresh = await db.one('insert into settings(k,v) values($1,$2) on conflict do nothing returning k', ['bc:' + updateId, '1']);
        if (!fresh) return;
        await tg.send(uid, '⏳ Xabar yuborilmoqda...');
        waitUntil(broadcast(uid, tg.esc(arg)).catch(e => tg.send(uid, '❌ Xatolik: ' + tg.esc(e.message))));
        return;
      }
      await setJSON('bcw:' + uid, 1, 600);
      return tg.send(uid, "📝 <b>Xabaringizni yuboring</b>\n\nMatn, rasm, rasm+matn, video yoki inline tugmali xabar — qanday yuborsangiz, hammaga aynan shunday boradi. Avval ko'rinishini ko'rsataman, keyin tasdiqlaysiz.\n\nBekor qilish: /bekor");
    }
    case '/bekor':
      await setJSON('bcw:' + uid, null, 5); await setJSON('bcm:' + uid, null, 5);
      return tg.send(uid, '❌ Bekor qilindi');

    case '/usercount': {
      const r = await db.one(`select count(*)::int total,
        count(*) filter (where blocked)::int blocked,
        count(*) filter (where last_seen > now() - interval '24 hours')::int active,
        count(*) filter (where created_at > now() - interval '24 hours')::int fresh from users`);
      return tg.send(uid, `👥 Jami: <b>${r.total}</b>\n🟢 Oxirgi 24 soatda faol: ${r.active}\n🆕 Yangi (24 soat): ${r.fresh}\n🚫 Bloklangan: ${r.blocked}`);
    }

    case '/stats': {
      const d = await db.one("select * from stats_daily where day=(now() at time zone 'Asia/Tashkent')::date") || { games: 0, polls: 0, votes: 0 };
      const live = await db.one("select count(*)::int n from rooms where state<>'done'");
      const polls = await db.one('select count(*)::int n from polls where expires_at > now()');
      const users = await db.one('select count(*)::int n from users');
      return tg.send(uid, `📊 <b>Bugun</b>\n🎮 Yangi o'yinlar: ${d.games}\n📋 Yangi so'rovnomalar: ${d.polls}\n🗳 Ovozlar: ${d.votes}\n\n🟢 Hozir faol xonalar: ${live.n}\n⏳ Faol so'rovnomalar: ${polls.n}\n👥 Jami foydalanuvchilar: ${users.n}`);
    }

    case '/topref': case '/top50': {
      // /topref → 5, /topref 50 yoki /top50 → 50 (ko'pi bilan 100)
      const n = Math.max(1, Math.min(100, parseInt(arg, 10) || (cmd === '/top50' ? 50 : 5)));
      const rows = await db.q(`select u.name, u.username, count(distinct p.uid)::int as friends
        from kt k
        join kt_plays p on p.id = k.id and p.uid <> k.owner_id
        join users u on u.id = k.owner_id
        where k.owner_id not like 'g\\_%'
        group by k.owner_id, u.name, u.username
        order by friends desc, u.name asc
        limit $1::int`, [n]);
      if (!rows.length) return tg.send(uid, "Hali hech kim do'st qo'shmagan");
      const med = ['🥇', '🥈', '🥉'];
      const lines = rows.map((r, i) =>
        `${med[i] || (i + 1) + '.'} <b>${tg.esc(r.name)}</b> ${r.username ? '@' + tg.esc(r.username) : '<i>(username yo\'q)</i>'} — ${r.friends} do'st`);
      // Telegram 4096 belgi limiti: bo'lib yuboramiz
      const chunks = []; let cur = `🏆 <b>Top ${rows.length} — eng ko'p do'st qo'shganlar</b>\n`;
      for (const l of lines) { if ((cur + '\n' + l).length > 3800) { chunks.push(cur); cur = l; } else cur += '\n' + l; }
      chunks.push(cur);
      for (const c of chunks) await tg.send(uid, c);
      return;
    }

    case '/games': {
      const rows = await db.q(`select r.code, r.owner_name, r.state, r.qi, jsonb_array_length(r.questions) total,
        (select count(*)::int from room_players p where p.code=r.code) players
        from rooms r where r.state<>'done' order by r.created_at desc limit 15`);
      if (!rows.length) return tg.send(uid, "Hozir faol xona yo'q 💤");
      const st = { lobby: 'kutish', play: "o'ynalmoqda" };
      return tg.send(uid, '🎮 <b>Faol xonalar</b>\n\n' + rows.map(r => `<code>${r.code}</code> · ${tg.esc(r.owner_name)} · ${r.players} kishi · ${r.total} savol · ${st[r.state] || r.state}`).join('\n'));
    }

    case '/closegame': {
      const c = (rest[0] || '').toUpperCase();
      if (!c) return tg.send(uid, 'Foydalanish: /closegame KX7Q2');
      const r = await db.one('select state from rooms where code=$1', [c]);
      if (!r) return tg.send(uid, 'Xona topilmadi');
      if (r.state !== 'done') await endRoom(c);
      await db.q('delete from rooms where code=$1', [c]);
      return tg.send(uid, `⛔ ${c} xonasi yopildi va o'chirildi.`);
    }

    case '/polls': {
      const rows = await db.q(`select id, title, owner_name, owner_id, voters, anon, reveal, expires_at from polls
        where expires_at > now() order by created_at desc limit 15`);
      if (!rows.length) return tg.send(uid, "Hozir faol so'rovnoma yo'q 💤");
      const left = t => { const m = Math.max(0, Math.round((new Date(t) - Date.now()) / 60000)); return m >= 60 ? Math.floor(m / 60) + ' soat' : m + ' daq'; };
      return tg.send(uid, "📋 <b>Faol so'rovnomalar</b>\n\n" + rows.map(p =>
        `<code>${p.id}</code> · <b>${tg.esc(p.title)}</b>\n   ${tg.esc(p.owner_name)} (<code>${p.owner_id}</code>) · ${p.voters} kishi · ${left(p.expires_at)} qoldi · ${p.anon ? '🟢 anonim' : '🔴 ochiq'}${p.reveal === 'end' ? ' · ⏰ natija soati' : ''}`
      ).join('\n\n') + "\n\nBatafsil: /poll ID · Yopish: /closepoll ID");
    }

    case '/poll': {
      const id = (rest[0] || '').trim();
      if (!id) return tg.send(uid, 'Foydalanish: /poll AB12CD34');
      const p = await db.one('select * from polls where id=$1', [id]);
      if (!p) return tg.send(uid, "So'rovnoma topilmadi (tugagan yoki o'chirilgan bo'lishi mumkin)");
      // Admin savollarni (moderatsiya uchun) ko'radi, natijani emas — ovozlar sirligi saqlanadi
      return tg.send(uid, `📋 <b>${tg.esc(p.title)}</b>\nID: <code>${p.id}</code>\nEgasi: ${tg.esc(p.owner_name)} (<code>${p.owner_id}</code>)\n` +
        `Qatnashdi: ${p.voters} kishi · ${p.anon ? '🟢 anonim' : '🔴 ochiq'}${p.reveal === 'end' ? ' · ⏰ natija soati' : ''}\n` +
        `Tugaydi: ${new Date(p.expires_at).toISOString().slice(0, 16).replace('T', ' ')} UTC\n\n<b>Savollar:</b>\n` +
        p.questions.map((q, i) => `${i + 1}. ${tg.esc(q.text)}${q.custom ? ' ✍️' : ''}`).join('\n') + `\n\nYopish: /closepoll ${p.id}`);
    }

    case '/closepoll': {
      const id = (rest[0] || '').trim();
      if (!id) return tg.send(uid, 'Foydalanish: /closepoll AB12CD34');
      const p = await db.one('select title from polls where id=$1', [id]);
      if (!p) return tg.send(uid, "So'rovnoma topilmadi");
      await setJSON('pm:' + id, { deleted: true }, 49 * 3600);
      await finalizePollWithResults(id, { byAdmin: true });
      return tg.send(uid, `⛔ "${tg.esc(p.title)}" so'rovnomasi yopildi. Natija egasiga yuborildi.`);
    }

    case '/user': {
      const id = (rest[0] || '').replace(/\D/g, '');
      if (!id) return tg.send(uid, 'Foydalanish: /user 123456789');
      const u = await db.one('select * from users where id=$1', [id]);
      if (!u) return tg.send(uid, 'Foydalanuvchi topilmadi');
      const polls = await db.one('select count(*)::int n from polls where owner_id=$1 and expires_at > now()', [id]);
      const rooms = await db.one("select count(*)::int n from rooms where owner_id=$1", [id]);
      return tg.send(uid, `👤 <b>${tg.esc(u.name)}</b> ${u.username ? '@' + tg.esc(u.username) : ''}\nID: <code>${u.id}</code>\nQo'shilgan: ${new Date(u.created_at).toISOString().slice(0, 10)}\nOxirgi faollik: ${new Date(u.last_seen).toISOString().slice(0, 16).replace('T', ' ')} UTC\nFaol so'rovnomalari: ${polls.n}\nXonalari (3 soat ichida): ${rooms.n}\n${u.blocked ? '🚫 Bloklangan' : '✅ Faol'}${u.admin ? '\n👑 Admin' : ''}`);
    }

    case '/block': case '/unblock': {
      const id = (rest[0] || '').replace(/\D/g, '');
      if (!id) return tg.send(uid, `Foydalanish: ${cmd} 123456789`);
      if (cmd === '/block' && isSuperAdmin(id)) return tg.send(uid, "Asosiy adminni bloklab bo'lmaydi");
      const r = await db.one(`update users set blocked=${cmd === '/block'} where id=$1 returning name`, [id]);
      await setJSON('tu:' + id, null, 30);
      if (!r) return tg.send(uid, 'Foydalanuvchi topilmadi');
      return tg.send(uid, cmd === '/block' ? `🚫 ${tg.esc(r.name)} bloklandi` : `✅ ${tg.esc(r.name)} blokdan chiqarildi`);
    }

    case '/reports': {
      const rows = await db.q('select * from reports order by created_at desc limit 10');
      if (!rows.length) return tg.send(uid, "Shikoyatlar yo'q ✅");
      return tg.send(uid, '🚩 <b>Oxirgi shikoyatlar</b>\n\n' + rows.map(r => `• "${tg.esc(r.qtext)}"\n   ${r.kind === 'poll' ? "So'rovnoma" : 'Xona'} <code>${r.ref}</code> · shikoyatchi <code>${r.reporter}</code>`).join('\n\n') + '\n\nXonani yopish: /closegame KOD · So\'rovnomani yopish: /closepoll ID');
    }

    case '/clearreports':
      await db.q('delete from reports');
      return tg.send(uid, '🧹 Shikoyatlar tozalandi');

    case '/addadmin': case '/deladmin': {
      if (!isSuperAdmin(uid)) return tg.send(uid, 'Buni faqat asosiy admin qila oladi');
      const id = (rest[0] || '').replace(/\D/g, '');
      if (!id) return tg.send(uid, `Foydalanish: ${cmd} 123456789`);
      const r = await db.one(`update users set admin=${cmd === '/addadmin'} where id=$1 returning name`, [id]);
      if (!r) return tg.send(uid, "Bu odam avval botga /start yozishi kerak");
      adminCache.at = 0;
      return tg.send(uid, cmd === '/addadmin' ? `👑 ${tg.esc(r.name)} admin qilindi` : `${tg.esc(r.name)} adminlikdan olindi`);
    }

    case '/maintenance': {
      const v = (rest[0] || '').toLowerCase();
      if (v !== 'on' && v !== 'off') return tg.send(uid, 'Foydalanish: /maintenance on  yoki  /maintenance off');
      await db.setSetting('maintenance', v);
      return tg.send(uid, v === 'on' ? "🔧 Texnik ishlar rejimi YOQILDI. Faqat adminlar o'ynay oladi." : '✅ Texnik ishlar rejimi o\'chirildi');
    }

    case '/emoji': {
      const m = await pe.map(), keys = Object.keys(m);
      return tg.send(uid, `✨ <b>Premium emojilar</b> (${keys.length} ta)\n\n` + (keys.length ? keys.join(' ') : "Hali yo'q") +
        `\n\n➕ <b>Qo'shish:</b> menga premium emojilarni oddiy xabar qilib yuboring (bir xabarda bir nechtasi ham bo'ladi). Har biri o'zining oddiy emojisi o'rniga ishlatiladi: masalan premium 👑 → botdagi hamma 👑.\n\nMuhimlari: 👑 🔥 ✅ 🎯 🎁 💎 🏆 🥇 🥈 🥉 🏅 🧠 ☀️ 🌙 ⏳ 🔔 🤫 😅 🎮 📝 👥 🔒 ✋ ▶️ 🤝 🎓 💼 🏡 🍔 ✈️ 😂 🎲 🏁\n\n⚠️ Ishlashi uchun bot egasida Telegram Premium bo'lishi kerak. Bo'lmasa bot avtomatik oddiy emoji ishlatadi.\n🗑 Hammasini o'chirish: /emojireset`);
    }

    case '/emojireset':
      await pe.save({});
      return tg.send(uid, "🗑 Premium emojilar o'chirildi. Bot oddiy emojilarga qaytdi.");

    case '/guruhlar':
      return tg.send(uid, await gg.topGroups());

    default:
      return tg.send(uid, "Noma'lum komanda. /help");
  }
}

// --- Guruhlar: faqat /toj, /tojoff, /kunsavoli va /start (guruhga qo'shilganda). Boshqa hamma narsa e'tiborsiz ---
const GROUP_CMDS = new Set(['/toj', '/tojoff', '/kunsavoli', '/start', '/til']);
// Guruh tili: odam ilovada tanlagan til, bo'lmasa o'zbekcha (Telegram ilovasi tili emas — ko'pchilikda u inglizcha turadi)
const langCache = new Map();
async function userLang(uid) {
  const c = langCache.get(uid);
  if (c && Date.now() - c.at < 3600000) return c.v;
  const r = await db.one('select lang from users where id=$1', [String(uid)]);
  const v = (r && r.lang === 'uzc' ? 'uz' : (r && r.lang)) || 'uz'; // guruhda kirill yo'q — o'zbekcha (lotin)
  if (langCache.size > 20000) langCache.clear();
  langCache.set(uid, { v, at: Date.now() });
  return v;
}
const welcomed = new Map();
const lastCmd = new Map();
async function handleGroup(msg) {
  const from = msg.from, text = String(msg.text || '');
  if (!from || from.is_bot || text[0] !== '/') return;
  const [cmdRaw, ...rest] = text.trim().split(/\s+/);
  const [c, at] = cmdRaw.split('@');
  const cmd = c.toLowerCase();
  if (!GROUP_CMDS.has(cmd)) return;
  if (at && at.toLowerCase() !== tg.BOT_USERNAME.toLowerCase()) return; // boshqa botga yozilgan
  // Bir odam ketma-ket bosib yuborsa: 3 soniya ichidagi takror e'tiborsiz
  const key = msg.chat.id + ':' + from.id + ':' + cmd;
  if (Date.now() - (lastCmd.get(key) || 0) < 3000) return;
  lastCmd.set(key, Date.now()); if (lastCmd.size > 20000) lastCmd.clear();
  const chat = String(msg.chat.id);
  const lang = await userLang(from.id);
  const arg = (rest[0] || '').trim();
  if (cmd === '/start') {
    if (/^g_[A-Za-z0-9]{5,12}$/.test(arg)) return gg.cmdToj(msg, arg.slice(2), lang); // ilovadan "Guruhda o'ynash"
    if (Date.now() - (welcomed.get(chat) || 0) < 120000) return;
    welcomed.set(chat, Date.now());
    return gg.welcome(chat, msg.chat.title, lang);
  }
  if (cmd === '/toj') return gg.cmdToj(msg, arg, lang);
  if (cmd === '/tojoff') return gg.cmdOff(msg, lang);
  if (cmd === '/kunsavoli') return gg.cmdDaily(msg, lang);
  if (cmd === '/til') return gg.cmdLang(msg, lang);
}

async function onMember(m) {
  const chat = m.chat; if (!chat || !['group', 'supergroup'].includes(chat.type)) return;
  const was = m.old_chat_member && m.old_chat_member.status, now = m.new_chat_member && m.new_chat_member.status;
  const inNow = ['member', 'administrator'].includes(now), inBefore = ['member', 'administrator'].includes(was);
  const id = String(chat.id);
  if (inNow && !inBefore) {
    if (Date.now() - (welcomed.get(id) || 0) < 120000) return;
    welcomed.set(id, Date.now());
    return gg.welcome(id, chat.title, m.from ? await userLang(m.from.id) : 'uz');
  }
  if (!inNow && inBefore) {
    await db.q('delete from gg where chat_id=$1', [id]);
    await db.q('update gchats set gone=true, daily=false where chat_id=$1', [id]);
  }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.statusCode = 200; return res.end('Tojli bot ishlayapti 👑'); }
  if (req.headers['x-telegram-bot-api-secret-token'] !== webhookSecret()) { res.statusCode = 401; return res.end('no'); }
  try {
    const u = req.body && typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
    if (u.message && u.message.chat) {
      if (u.message.chat.type === 'private') await handle(req, u.message, u.update_id);
      else if (u.message.chat.type === 'group' || u.message.chat.type === 'supergroup') await handleGroup(u.message);
    } else if (u.callback_query) {
      if (String(u.callback_query.data || '').startsWith('bc:')) await onBcCallback(u.callback_query);
      else if (String(u.callback_query.data || '').startsWith('al:')) await require('../lib/ally').onCallback(u.callback_query); // 🤝 ittifoq
      else await gg.onCallback(u.callback_query);
    }
    else if (u.my_chat_member) await onMember(u.my_chat_member);
  } catch (e) {
    console.error('bot', e);
  }
  res.statusCode = 200;
  res.end('ok');
};
