// Kunlik ishlar (Toshkent vaqti):
//  ?job=daily  — tushda guruhlarga "Kun savoli"
//  ?job=night  — kechqurun javobni ochish + eski ma'lumotlarni tozalash
const { sweep } = require('../lib/finish');
const gg = require('../lib/ggame');
const nudge = require('../lib/nudge');

module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  // Sir bo'lmasa ham yopiq: aks holda istalgan odam kunlik xabarlarni ishga tushira olardi
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    res.statusCode = 401;
    return res.end('unauthorized');
  }
  const job = new URL(req.url, 'http://x').searchParams.get('job') || 'night';
  try {
    if (job === 'daily') { await gg.dailySend(); await sweep(); }
    else { await gg.dailyReveal(); await sweep(); }
    // Har ikki ishda ham turtkilar (eslatma + "qirolliging qizidi")
    await nudge.playNudges().catch(e => console.error('playNudges', e));
    await nudge.hotNudges().catch(e => console.error('hotNudges', e));
    res.end('ok');
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.end('error');
  }
};
