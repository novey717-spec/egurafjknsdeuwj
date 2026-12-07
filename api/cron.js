// Kunlik ishlar (Toshkent vaqti):
//  ?job=daily  — tushda guruhlarga "Kun savoli"
//  ?job=night  — kechqurun javobni ochish + eski ma'lumotlarni tozalash
const { sweep } = require('../lib/finish');
const gg = require('../lib/ggame');

module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    res.statusCode = 401;
    return res.end('unauthorized');
  }
  const job = new URL(req.url, 'http://x').searchParams.get('job') || 'night';
  try {
    if (job === 'daily') { await gg.dailySend(); await sweep(); }
    else { await gg.dailyReveal(); await sweep(); }
    res.end('ok');
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.end('error');
  }
};
