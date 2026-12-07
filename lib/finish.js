// O'yin/so'rovnoma tugashi: natijani egasiga bot orqali yuborish va ma'lumotlarni o'chirish
const db = require('./db');
const tg = require('./tg');
const G = require('./game');
const { setVer, getJSON, setJSON } = require('./cache');
const groups = require('./groups');
const i18n = require('./i18n');

async function endRoom(code, opts = {}) {
  // Faqat bir marta: holatni 'done' ga atomik o'tkazamiz
  const r = await db.one(
    `update rooms set state='done', ended_at=now(), version=version+1
     where code=$1 and state<>'done' returning *`, [code]);
  if (!r) return null;
  const players = await db.q('select uid,name,photo from room_players where code=$1 order by joined_at', [code]);
  const details = r.anon ? null : await db.q('select qi,uid,choice from room_marks where code=$1', [code]);
  const res = G.results(r.questions, r.counts, players, details);
  const total = res.reduce((s, x) => s + (x.total || 0), 0);
  // Ovozlar yozuvlarini darhol o'chiramiz; faqat yakuniy natija 3 soat ko'rinib turadi
  await db.q('update rooms set final=$2 where code=$1', [code, JSON.stringify(res)]);
  await db.q('delete from room_marks where code=$1', [code]);
  await setVer('room:' + code, r.version);
  await db.bumpStat('votes', total);
  // Guruhning haftalik toj reytingi (xato bo'lsa ham o'yin natijasi buzilmasin)
  try { await groups.awardCrowns(r.group_id, res, players); } catch (e) { console.error('crowns', e); }
  if (!String(r.owner_id).startsWith('g_')) {
    const L = k => i18n.t(r.lang, k);
    const head = opts.timeout ? L('gameTimeout')(players.length) : r.ends_at ? L('gameTimed')(players.length) : L('gameOver')(players.length);
    await tg.send(r.owner_id, head + G.resultsText(L('roomTitle')(code), res, r.anon, r.lang) + L('votesDeleted'));
  }
  return res;
}

async function finalizePoll(id) {
  const p = await db.one('delete from polls where id=$1 returning *', [id]);
  if (!p) return;
  // poll_marks "on delete cascade" bilan o'chadi, shuning uchun avval o'qiymiz
  return p;
}

async function finalizePollWithResults(id, opts = {}) {
  const p = await db.one('select * from polls where id=$1', [id]);
  if (!p) return;
  let details = null;
  if (!p.anon) {
    const marks = await db.q('select uid,name,answers from poll_marks where id=$1', [id]);
    details = [];
    marks.forEach(m => (m.answers || []).forEach((a, qi) => { if (a != null) details.push({ qi, uid: m.uid, name: m.name, choice: a }); }));
  }
  const cnt = await db.one('select count(*)::int n from poll_marks where id=$1', [id]);
  const res = G.results(p.questions, p.counts, [], details);
  const deleted = await finalizePoll(id);
  if (!deleted) return; // boshqa jarayon allaqachon yakunlagan
  await db.bumpStat('votes', cnt ? cnt.n : 0);
  if (!String(p.owner_id).startsWith('g_')) {
    const L = k => i18n.t(p.lang, k), n = cnt ? cnt.n : 0;
    const head = opts.byAdmin ? L('pollAdmin')(n) : opts.deleted ? L('pollDeleted')(n) : L('pollOver')(n);
    await tg.send(p.owner_id, head + G.resultsText(p.title || L('poll'), res, p.anon, p.lang) + L('pollGone'));
  }
}

// Muddati o'tganlarni tozalash (cron + vaqti-vaqti bilan so'rovlar orasida)
async function sweep() {
  const expired = await db.q('select id from polls where expires_at < now() limit 20');
  for (const p of expired) { try { await finalizePollWithResults(p.id); } catch (e) { console.error('poll finalize', e); } }
  // 1) Boshlanmagan (kutish) jonli xonalar — 10 daqiqa hech kim qo'shilmasa o'chadi
  await db.q(`delete from rooms r where r.state='lobby' and r.ends_at is null
    and greatest(r.created_at, coalesce((select max(p.joined_at) from room_players p where p.code=r.code), r.created_at)) < now() - interval '10 minutes'`);
  // 2) Boshlangan, lekin 3 soatda tugamagan o'yinlar — bot mavjud natijani yuboradi, keyin yopiladi
  //    Muddatli o'yin (ends_at) — belgilangan vaqtda yopiladi
  const stale = await db.q("select code, ends_at from rooms where state<>'done' and state<>'lobby' and coalesce(ends_at, created_at + interval '3 hours') < now() limit 20");
  for (const r of stale) { try { await endRoom(r.code, { timeout: !r.ends_at }); } catch (e) { console.error('stale room', e); } }
  // 3) Tugagan o'yin natijasi 1 soat ko'rinadi, keyin butunlay o'chadi (xavfsizlik uchun: 6 soatdan eskisi baribir o'chadi)
  // Eski toj yozuvlari (10 haftadan eski) va 90 kun faolsiz guruhlar
  await db.q("delete from crowns where week < (now() - interval '70 days')::date");
  await db.q("delete from groups where last_at < now() - interval '90 days'");
  // Guruh o'yinlari: osilib qolganlarini o'chirish; 180 kun jim guruhlarni o'chirish
  await db.q("delete from gg where updated_at < now() - interval '1 hour'");
  // "Bilgan tojni oladi" testlari: 7 kun ochiq, natijasi egasida yana 23 kun turadi, keyin o'chadi
  await db.q("delete from kt where created_at < now() - interval '30 days'");
  await db.q("delete from gdraft where created_at < now() - interval '3 days'");
  await db.q("delete from simg where created_at < now() - interval '1 day'");
  await db.q("delete from kt_steps where created_at < now() - interval '1 day'");
  await db.q("delete from gchats where last_active < now() - interval '180 days' and not daily");
  await db.q("delete from rooms where (state='done' and ended_at < now() - interval '1 hour') or (state<>'done' and coalesce(ends_at + interval '2 hours', created_at + interval '6 hours') < now())");
}

// Tozalash: bitta server nusxasida 10 daqiqada ko'pi bilan 1 marta, va hamma nusxalar bo'yicha umumiy kesh orqali:
//  - baza baribir ishlatilayotgan so'rovda (ovoz, yaratish) — 10 daqiqada 1 marta
//  - faqat keshdan javob berilgan so'rovda — 30 daqiqada 1 marta (Neon'ni bekorga uyg'otmaslik uchun)
let lastSweep = 0;
// Tozalash asosan cron'da (kuniga 2 marta). So'rovlar ichida — faqat baza baribir uyg'oq bo'lganda va soatiga 1 martadan ko'p emas
function maybeSweep(waitUntil, dbBusy = true) {
  if (!dbBusy) return;
  const now = Date.now();
  if (now - lastSweep < 60 * 60000) return;
  lastSweep = now;
  waitUntil((async () => {
    const last = await getJSON('sweep:last');
    if (last && now - Number(last) < 60 * 60000) return;
    await setJSON('sweep:last', now, 3600);
    await sweep();
  })().catch(e => console.error('sweep', e)));
}

module.exports = { endRoom, finalizePollWithResults, sweep, maybeSweep };
