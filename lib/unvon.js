// 🏷 Unvon: do'st testni yechgach balliga qarab oladigan unvon (public/app.js dagi UNVON bilan bir xil)
const cyr = require('./cyr');
const U = [
  [1, '👑', { uz: "Qalb do'sti", ru: 'Родная душа', en: 'Soul friend' }],
  [0.8, '💛', { uz: "Yaqin do'st", ru: 'Близкий друг', en: 'Close friend' }],
  [0.6, '🤝', { uz: "Yaxshi do'st", ru: 'Хороший друг', en: 'Good friend' }],
  [0.4, '🙂', { uz: 'Shunchaki tanish', ru: 'Просто знакомый', en: 'Just an acquaintance' }],
  [0.2, '👀', { uz: 'Uzoq tanish', ru: 'Дальний знакомый', en: 'Distant acquaintance' }],
  [0, '😅', { uz: 'Tanishmiz xolos', ru: 'Едва знакомы', en: 'Barely know each other' }]
];
// of(ball, jami, til) -> { e: emoji, t: unvon nomi }; til: uz | uzc | ru | en
function of(score, total, lang) {
  const r = total > 0 ? score / total : 0;
  const row = U.find(x => r >= x[0] - 1e-9) || U[U.length - 1];
  const t = lang === 'uzc' ? cyr.cyr(row[2].uz) : (row[2][lang] || row[2].uz);
  return { e: row[1], t };
}
module.exports = { of, U };
