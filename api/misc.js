// Mehmon (brauzer) kirishi va shikoyatlar
const db = require('../lib/db');
const { getUser, makeGuest } = require('../lib/auth');
const { ok, fail, body, guard } = require('../lib/http');
const G = require('../lib/game');
const share = require('../lib/share');

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return fail(res, 405, 'POST kerak');
    const b = await body(req);

    if (b.a === 'guest') {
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

    if (b.a === 'consent') {
      // Foydalanish shartlariga rozilik va tanlangan til (bot xabarlari shu tilda bo'ladi)
      const me = getUser(req);
      if (!me || me.guest) return ok(res, { ok: true });
      const lang = ['uz', 'ru', 'en'].includes(b.lang) ? b.lang : 'uz';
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
