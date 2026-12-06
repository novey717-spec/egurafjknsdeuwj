// Kunlik tozalash: muddati o'tgan so'rovnomalarni yakunlash va eski xonalarni o'chirish
const { sweep } = require('../lib/finish');

module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    res.statusCode = 401;
    return res.end('unauthorized');
  }
  try {
    await sweep();
    res.end('ok');
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.end('error');
  }
};
