// Guruhlar: mening guruhlarim va haftalik toj reytingi
const db = require('../lib/db');
const G = require('../lib/game');
const { getUser } = require('../lib/auth');
const { ok, fail, body, guard } = require('../lib/http');
const groups = require('../lib/groups');

module.exports = async (req, res) => {
  try {
    const me = getUser(req);
    if (!me) return fail(res, 401, 'Avval Telegram orqali kiring');
    if (req.method === 'GET') {
      if (req.query.mine) return ok(res, { groups: me.guest ? [] : await groups.myGroups(me.uid) });
      const b = await groups.board(String(req.query.id || '').slice(0, 12), me.uid);
      if (!b) return fail(res, 404, 'Guruh topilmadi');
      return ok(res, b);
    }
    const b = await body(req);
    if (b.a === 'rename') {
      const err = await guard(me, { needTelegram: true });
      if (err) return fail(res, 403, err);
      const name = G.clean(b.name, 30);
      if (name.length < 2) return fail(res, 400, 'Guruh nomini yozing');
      const r = await db.one('update groups set name=$3 where id=$1 and owner_id=$2 returning id', [String(b.id || ''), me.uid, name]);
      if (!r) return fail(res, 403, "Faqat guruh egasi o'zgartira oladi");
      return ok(res, await groups.board(r.id, me.uid));
    }
    return fail(res, 400, "Noma'lum amal");
  } catch (e) {
    console.error(e);
    return fail(res, 500, "Serverda xatolik. Qayta urinib ko'ring");
  }
};
