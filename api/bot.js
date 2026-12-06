// Telegram bot webhook: /start va admin komandalar
const db = require('../lib/db');
const tg = require('../lib/tg');
const { isSuperAdmin, webhookSecret } = require('../lib/auth');
const { waitUntil, setJSON } = require('../lib/cache');
const { endRoom, finalizePollWithResults } = require('../lib/finish');

const HOWTO_URL = 'https://t.me/tojlibotuz/6'; // qo'llanma videosi (kanal posti)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const base = req => `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host}`;

const HELP = `👑 <b>Admin komandalar</b>

/xabar &lt;matn&gt; — hammaga xabar yuborish
/usercount — foydalanuvchilar soni
/stats — bugungi statistika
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
/maintenance on|off — texnik ishlar rejimi`;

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
const ADMIN_CMDS = new Set(['/help', '/admin', '/xabar', '/usercount', '/stats', '/games', '/closegame', '/polls', '/poll', '/closepoll', '/user', '/block', '/unblock', '/reports', '/clearreports', '/addadmin', '/deladmin', '/maintenance']);
const lastStart = new Map();   // uid -> vaqt (takroriy /start'ni e'tiborsiz qoldirish)
const known = new Map();       // uid -> {blocked, at} (bazaga har safar bormaslik uchun)
let adminCache = { ids: new Set(), at: 0 };

async function extraAdmins() {
  if (Date.now() - adminCache.at < 5 * 60000) return adminCache.ids;
  const rows = await db.q('select id from users where admin');
  adminCache = { ids: new Set(rows.map(r => r.id)), at: Date.now() };
  return adminCache.ids;
}

async function remember(uid, name, username) {
  const k = known.get(uid);
  if (k && Date.now() - k.at < 6 * 3600000) return k;
  const st = await db.touchUser({ uid, name, username, guest: false });
  const v = { blocked: !!(st && st.blocked), admin: !!(st && st.admin), at: Date.now() };
  known.set(uid, v);
  if (known.size > 20000) known.clear();
  return v;
}

async function handle(req, msg, updateId) {
  const from = msg.from;
  if (!from || from.is_bot || !msg.chat || msg.chat.type !== 'private') return;
  const uid = String(from.id);
  const text = String(msg.text || '').trim();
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
  const st = await remember(uid, name, from.username);
  if (st.blocked) return;

  if (cmd === '/start') {
    const p = (rest[0] || '').replace(/[^A-Za-z0-9_]/g, '');
    let url = base(req);
    if (p.startsWith('r_')) url += `/?r=${p.slice(2)}`;
    if (p.startsWith('p_')) url += `/?p=${p.slice(2)}`;
    return tg.send(uid,
      `Salom, ${tg.esc(name)}! 👑\n\n<b>Tojli</b> — do'stlar bilan "Kim ko'proq?" o'yini.\n\n` +
      `✍️ 5 ta savol yarating\n🔗 Havolani do'stlaringizga yuboring\n🗳 Hamma ovoz beradi\n📊 Natijani bot sizga yuboradi\n\n🔒 Anonim rejimda kim nimaga ovoz bergani hech kimga ko'rinmaydi.`,
      { reply_markup: { inline_keyboard: [
        [{ text: "👑 O'yinni ochish", web_app: { url }, style: 'primary' }],
        [{ text: "❓ Qanday o'ynayman?", url: HOWTO_URL, style: 'success' }]
      ] } });
  }

  switch (cmd) {
    case '/help': case '/admin':
      return tg.send(uid, HELP);

    case '/xabar': {
      if (!arg) return tg.send(uid, 'Foydalanish: /xabar Salom hammaga!');
      // Telegram webhook'ni qayta yuborsa ham, xabar ikki marta ketmasligi uchun
      const fresh = await db.one('insert into settings(k,v) values($1,$2) on conflict do nothing returning k', ['bc:' + updateId, '1']);
      if (!fresh) return;
      await tg.send(uid, '⏳ Xabar yuborilmoqda...');
      waitUntil(broadcast(uid, tg.esc(arg)).catch(e => tg.send(uid, '❌ Xatolik: ' + tg.esc(e.message))));
      return;
    }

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

    default:
      return tg.send(uid, "Noma'lum komanda. /help");
  }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.statusCode = 200; return res.end('Tojli bot ishlayapti 👑'); }
  if (req.headers['x-telegram-bot-api-secret-token'] !== webhookSecret()) { res.statusCode = 401; return res.end('no'); }
  try {
    const u = req.body && typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
    if (u.message) await handle(req, u.message, u.update_id);
  } catch (e) {
    console.error('bot', e);
  }
  res.statusCode = 200;
  res.end('ok');
};
