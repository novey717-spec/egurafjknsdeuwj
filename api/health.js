// Holat tekshiruvi: Runtime Cache ishlayaptimi (bazaga tegmaydi)
const { getVer, setVer } = require('../lib/cache');

module.exports = async (req, res) => {
  const key = 'health:' + Date.now();
  await setVer(key, 7);
  const v = await getVer(key);
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify({ ok: true, cache: v === 7, token: !!process.env.BOT_TOKEN, db: !!process.env.DATABASE_URL }));
};
