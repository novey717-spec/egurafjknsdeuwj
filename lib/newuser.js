// 🆕 Yangi foydalanuvchi kelganda adminlarga xabar:
//   #12 Ism (bosilsa profili ochiladi)
//   friend of Kimdir (qaysi havola orqali kelgan bo'lsa — test/xona/so'rovnoma egasi)
const tg = require('./tg');

async function notifyNew(db, u, src) {
  try {
    src = String(src || '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 40);
    const n = await db.one("select count(*)::int n from users where id not like 'g\\_%'");
    let fr = null;
    if (src.startsWith('k_')) fr = await db.one('select k.owner_id as id, u.name, u.username from kt k left join users u on u.id = k.owner_id where k.id = $1', [src.slice(2)]);
    else if (src.startsWith('r_')) fr = await db.one('select r.owner_id as id, coalesce(u.name, r.owner_name) as name, u.username from rooms r left join users u on u.id = r.owner_id where r.code = $1', [src.slice(2)]);
    else if (src.startsWith('p_')) fr = await db.one('select p.owner_id as id, coalesce(u.name, p.owner_name) as name, u.username from polls p left join users u on u.id = p.owner_id where p.id = $1', [src.slice(2)]);
    const link = (id, name) => `<a href="tg://user?id=${encodeURIComponent(id)}">${tg.esc(name || '?')}</a>`;
    const un = s => (s ? ' @' + tg.esc(s) : '');
    let t = `#${n ? n.n : '?'} ${link(u.uid, u.name)}${un(u.username)}\n`;
    if (fr && fr.id && String(fr.id) !== String(u.uid)) t += `friend of ${link(fr.id, fr.name)}${un(fr.username)}`;
    else t += "friend of — <i>(havolasiz, o'zi kirdi)</i>";
    const extra = await db.q('select id from users where admin');
    const ids = new Set((process.env.ADMIN_ID || '5523761749').split(',').map(s => s.trim()).filter(Boolean));
    extra.forEach(r => ids.add(String(r.id)));
    await Promise.all([...ids].map(id => tg.send(id, t).catch(() => null)));
  } catch (e) { console.error('notifyNew', e); }
}

module.exports = { notifyNew };
