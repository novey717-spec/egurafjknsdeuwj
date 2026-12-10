// Mehmon (brauzer) kirishi va shikoyatlar
const db = require('../lib/db');
const { getUser, makeGuest } = require('../lib/auth');
const { ok, fail, body, guard } = require('../lib/http');
const G = require('../lib/game');
const share = require('../lib/share');
const { getJSON, setJSON, hasCache } = require('../lib/cache');

module.exports = async (req, res) => {
  try {
    // Storis rasmi (Telegram serverlari shu manzildan oladi); 1 kun saqlanadi
    if (req.method === 'GET') {
      const id = String((req.query && req.query.img) || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);
      if (!id) return fail(res, 404, 'not found');
      let data = await getJSON('si:' + id);
      if (!data) { const r = await db.one('select data from simg where id=$1', [id]); data = r && r.data; }
      if (!data) return fail(res, 404, 'not found');
      const buf = Buffer.from(data, 'base64');
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
      res.statusCode = 200; return res.end(buf);
    }
    if (req.method !== 'POST') return fail(res, 405, 'POST kerak');
    const b = await body(req);

    if (b.a === 'guest') {
      // Cheklov: bir IP dan soatiga 10 ta mehmon (aks holda skript cheksiz "yangi odam" yaratib do'st sonini sun'iy oshiradi)
      const ip = String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '').split(',')[0].trim() || 'x';
      const lk = 'gl:' + ip, cnt = await getJSON(lk), n = cnt && cnt.n ? cnt.n : 0;
      if (n >= 10) return fail(res, 429, "Juda ko'p urinish. Bir soatdan keyin qayta urining yoki Telegram orqali kiring");
      await setJSON(lk, { n: n + 1 }, 3600);
      const g = makeGuest(b.name);
      if (!g) return fail(res, 400, 'Ismingizni yozing');
      return ok(res, g);
    }

    if (b.a === 'prepShare') {
      const me = getUser(req);
      if (!me || me.guest) return fail(res, 400, 'Avval Telegram orqali kiring');
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const r = await share.prepare(me, b, `https://${host}`);
      if (r.error) return fail(res, r.error === 'share_failed' ? 502 : 400, r.error);
      return ok(res, r);
    }

    if (b.a === 'simg') {
      const me = getUser(req);
      if (!me || me.guest) return fail(res, 400, 'Avval Telegram orqali kiring');
      const err = await guard(me, { needTelegram: true });
      if (err) return fail(res, 403, err);
      const img = String(b.img || '');
      if (!img.startsWith('/9j/') || img.length > 1400000 || !/^[A-Za-z0-9+/=]+$/.test(img)) return fail(res, 400, "Rasm noto'g'ri");
      // Rasm bazaga emas, keshga (1 kun) — Neon uyg'onmaydi; kesh bo'lmasa bazaga
      const ck = 'sic:' + me.uid, cnt = Number(await getJSON(ck)) || 0;
      if (cnt >= 10) return fail(res, 429, "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring");
      await setJSON(ck, cnt + 1, 3600);
      const id = require('crypto').randomBytes(9).toString('hex');
      // Telegram rasmni boshqa server hududidan olishi mumkin — shuning uchun bazaga ham yozamiz (1 kunda o'chadi)
      await db.q('insert into simg(id, uid, data) values($1,$2,$3)', [id, me.uid, img]);
      await setJSON('si:' + id, img, 86400);
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      return ok(res, { url: `https://${host}/api/misc?img=${id}` });
    }

    if (b.a === 'gdraft') {
      // Jonli o'yin endi Telegram guruhda: savollar shu yerda saqlanadi, bot guruhda /start g_KOD bilan oladi
      const me = getUser(req);
      if (!me || me.guest) return fail(res, 400, 'Avval Telegram orqali kiring');
      const err = await guard(me, { needTelegram: true });
      if (err) return fail(res, 403, err);
      const v = G.validateQuestions(b.questions, 'live');
      if (v.error) return fail(res, 400, v.error);
      const day = await db.one("select count(*)::int n from gdraft where owner_id=$1 and created_at > now() - interval '1 hour'", [me.uid]);
      if (day.n >= 20) return fail(res, 429, "Juda ko'p o'yin yaratdingiz. Birozdan keyin urinib ko'ring");
      let r = null;
      for (let i = 0; i < 4 && !r; i++) r = await db.one('insert into gdraft(code, owner_id, owner_name, questions) values($1,$2,$3,$4) on conflict do nothing returning code', [G.code(7), me.uid, me.name, JSON.stringify(v.questions)]);
      if (!r) return fail(res, 500, 'Xatolik, qayta urinib ko\'ring');
      await db.bumpStat('games');
      return ok(res, { code: r.code });
    }

    if (b.a === 'consent') {
      // Foydalanish shartlariga rozilik va tanlangan til (bot xabarlari shu tilda bo'ladi)
      const me = getUser(req);
      if (!me || me.guest) return ok(res, { ok: true });
      const lang = ['uz', 'uzc', 'ru', 'en'].includes(b.lang) ? b.lang : 'uz';
      await db.touchUser(me);
      await db.q('update users set lang=$2, consent_at=coalesce(consent_at, now()) where id=$1', [me.uid, lang]);
      return ok(res, { ok: true });
    }

    if (b.a === 'report') {
      const me = getUser(req);
      const err = await guard(me);
      if (err) return fail(res, 403, err);
      const kind = b.kind === 'poll' ? 'poll' : 'room';
      const ref = String(b.ref || '').slice(0, 12);
      const qi = Number(b.qi);
      const src = kind === 'poll'
        ? await db.one('select questions from polls where id=$1', [ref])
        : await db.one('select questions from rooms where code=$1', [ref]);
      if (!src || !src.questions[qi]) return fail(res, 404, 'Savol topilmadi');
      const dup = await db.one('select 1 from reports where kind=$1 and ref=$2 and reporter=$3 and qtext=$4', [kind, ref, me.uid, src.questions[qi].text]);
      if (!dup) await db.q('insert into reports(kind, ref, qtext, reporter) values($1,$2,$3,$4)', [kind, ref, src.questions[qi].text, me.uid]);
      return ok(res, { ok: true });
    }

    return fail(res, 400, "Noma'lum amal");
  } catch (e) {
    console.error(e);
    return fail(res, 500, 'Serverda xatolik');
  }
};
