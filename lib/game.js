const crypto = require('crypto');
const tg = require('./tg');
const i18n = require('./i18n');

const TYPES = ['kim', 'uyoki', 'hayoq', 'reyting', 'variant'];
const MAX_Q = 10;
const TYPE_NAMES = { kim: "Kim ko'proq?", uyoki: 'U yoki bu', hayoq: "Ha / Yo'q", reyting: 'Reyting 1–10', variant: 'Variantlar' };

// Yomon so'zlar filtri (oddiy). Qo'shimcha himoya: foydalanuvchilar "Shikoyat" tugmasi orqali xabar beradi.
// Nojo'ya so'zlar: so'z BOSHI bo'yicha tekshiriladi (boshqa so'z ichidan qidirilmaydi — "huyi", "jalb" kabi
// oddiy so'zlar bloklanmasin). Faqat aniq so'kinish o'zaklari va kamsituvchi iboralar.
const BAD_STEMS = ['qotoq', 'jalab', 'dalbayo', 'yeban', 'yoban', 'blya', 'suka', 'pidor', 'haromi', 'fohisha', 'qanjiq', 'sikay', 'sikish', 'siktir', 'gandon', 'zaybal', 'zayeb', 'ebal', 'pizd', 'naxuy', 'nahuy'];
const BAD_WORDS = ['ahmoq', 'tentak', 'xuy', 'chmo', 'mudak', 'debil'];
const BAD_PHRASES = ['eng xunuk', 'eng ahmoq', 'eng semiz', 'eng tentak'];
function isBad(s) {
  const t = String(s || '').toLowerCase().replace(/[ʻʼ'`’]/g, '');
  const words = t.split(/[^a-zа-яёўқғҳ0-9]+/i).filter(Boolean);
  if (words.some(w => BAD_WORDS.includes(w) || BAD_STEMS.some(b => w.startsWith(b)))) return true;
  const flat = ' ' + words.join(' ') + ' ';
  return BAD_PHRASES.some(ph => flat.includes(' ' + ph + ' ') || flat.includes(' ' + ph));
}

function clean(s, max) {
  return String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

// Savollarni tekshiradi. mode: 'live' | 'poll'
const Q_MAX_LEN = 50; // savol matni uchun belgi chegarasi
function validateQuestions(list, mode) {
  if (!Array.isArray(list) || list.length < 1 || list.length > MAX_Q) return { error: `1 tadan ${MAX_Q} tagacha savol bo'lishi kerak` };
  const out = [];
  for (const raw of list) {
    const t = raw && raw.t;
    if (!TYPES.includes(t)) return { error: "Savol turi noto'g'ri" };
    if (t === 'kim' && mode === 'poll') return { error: "Ommaviy so'rovnomada \"Kim ko'proq?\" turi yo'q" };
    if (t === 'kim' && mode === 'timed') return { error: "Vaqtli o'yinda «Kim eng…?» savollari bo'lmaydi — ular faqat jonli o'yinda" };
    if (String((raw && raw.text) || '').trim().length > Q_MAX_LEN) return { error: `Savol ${Q_MAX_LEN} belgidan oshmasin` };
    const text = clean(raw.text, Q_MAX_LEN);
    if (text.length < 3) return { error: 'Savol matni juda qisqa' };
    const q = { t, text, custom: !!raw.custom };
    if (t === 'uyoki' || t === 'variant') {
      const opts = (Array.isArray(raw.opts) ? raw.opts : []).map(o => clean(o, 40)).filter(Boolean);
      const need = t === 'uyoki' ? [2, 2] : [2, 4];
      if (opts.length < need[0] || opts.length > need[1]) return { error: t === 'uyoki' ? "\"U yoki bu\" uchun 2 ta variant yozing" : '2–4 ta variant yozing' };
      q.opts = opts;
    }
    out.push(q);
  }
  return { questions: out };
}

function emptyCounts(questions) {
  const c = {};
  questions.forEach((q, i) => { c[i] = q.t === 'reyting' ? { sum: 0, n: 0 } : {}; });
  return c;
}

// Ovoz kalitini tekshiradi. players faqat 'kim' turi uchun kerak.
function validChoice(q, choice, players, selfUid) {
  const c = String(choice ?? '');
  switch (q.t) {
    case 'uyoki': case 'variant': return /^\d$/.test(c) && Number(c) < q.opts.length ? c : null;
    case 'hayoq': return c === 'ha' || c === 'yoq' ? c : null;
    case 'reyting': { const n = Number(c); return Number.isInteger(n) && n >= 1 && n <= 10 ? String(n) : null; }
    case 'kim': return players.some(p => p.uid === c) ? c : null; // o'zini ham tanlash mumkin
  }
  return null;
}

// Bitta ovozni counts JSON'iga qo'shish uchun SQL ifodasi ($k — kalit, $n — reyting qiymati)
function incExpr(q, iParam, keyParam) {
  if (q.t === 'reyting') {
    return `jsonb_set(jsonb_set(counts, array[${iParam}::text,'sum'], to_jsonb(coalesce((counts->${iParam}::text->>'sum')::int,0) + ${keyParam}::int)),
            array[${iParam}::text,'n'], to_jsonb(coalesce((counts->${iParam}::text->>'n')::int,0) + 1))`;
  }
  return `jsonb_set(counts, array[${iParam}::text, ${keyParam}::text], to_jsonb(coalesce((counts->${iParam}::text->>${keyParam}::text)::int,0) + 1))`;
}

// Bir nechta savolga birdaniga ovoz qo'shish uchun SQL ifodasi (so'rovnoma va xona uchun umumiy)
function incAll(questions, answers, firstParam) {
  let expr = 'counts';
  const params = [];
  questions.forEach((q, i) => {
    const a = answers[i];
    const pn = '$' + (firstParam + params.length);
    params.push(a);
    if (q.t === 'reyting') {
      expr = `jsonb_set(jsonb_set(${expr}, '{${i},sum}', to_jsonb(coalesce((counts->'${i}'->>'sum')::int,0) + ${pn}::int)), '{${i},n}', to_jsonb(coalesce((counts->'${i}'->>'n')::int,0) + 1))`;
    } else {
      expr = `jsonb_set(${expr}, array['${i}', ${pn}::text], to_jsonb(coalesce((counts->'${i}'->>${pn}::text)::int,0) + 1))`;
    }
  });
  return { expr, params };
}

// Natijalarni hisoblaydi: [{t,text,items:[{key,label,n,voters?}],avg?,total}]
function results(questions, counts, players, details) {
  const nameOf = {}, photoOf = {};
  (players || []).forEach(p => { nameOf[p.uid] = p.name; photoOf[p.uid] = p.photo || null; });
  return questions.map((q, i) => {
    const c = (counts && counts[i]) || {};
    const voters = k => details ? details.filter(d => d.qi === i && String(d.choice) === String(k)).map(d => nameOf[d.uid] || d.name || '?') : undefined;
    let items = [];
    if (q.t === 'reyting') {
      const n = Number(c.n || 0), sum = Number(c.sum || 0);
      const out = { t: q.t, text: q.text, custom: q.custom, avg: n ? Math.round((sum / n) * 10) / 10 : null, total: n, items: [] };
      if (details) out.items = details.filter(d => d.qi === i).map(d => ({ label: nameOf[d.uid] || d.name || '?', n: Number(d.choice) }));
      return out;
    }
    if (q.t === 'uyoki' || q.t === 'variant') items = q.opts.map((label, k) => ({ key: String(k), label, n: Number(c[k] || 0), voters: voters(k) }));
    if (q.t === 'hayoq') items = [{ key: 'ha', label: 'Ha', n: Number(c.ha || 0), voters: voters('ha') }, { key: 'yoq', label: "Yo'q", n: Number(c.yoq || 0), voters: voters('yoq') }];
    if (q.t === 'kim') items = Object.keys(c).map(uid => ({ key: uid, label: nameOf[uid] || 'Chiqib ketgan', photo: photoOf[uid] || null, n: Number(c[uid] || 0), voters: voters(uid) })).sort((a, b) => b.n - a.n);
    const total = items.reduce((s, x) => s + x.n, 0);
    return { t: q.t, text: q.text, custom: q.custom, items, total };
  });
}

// Bot orqali yuboriladigan natija matni (egasining tilida)
function resultsText(title, res, anon, lang) {
  const L = k => i18n.t(lang, k);
  const lbl = s => (s === 'Ha' ? L('yes') : s === "Yo'q" ? L('no') : s === 'Chiqib ketgan' ? L('left') : s);
  const lines = [`<b>${tg.esc(title)}</b>`, anon ? L('anon') : L('openv'), ''];
  res.forEach((r, i) => {
    lines.push(`<b>${i + 1}. ${tg.esc(r.text)}</b>`);
    if (r.t === 'reyting') {
      lines.push(r.avg == null ? L('none') : `   ⭐ ${L('avg')}: <b>${r.avg}</b> (${r.total} ${L('votes')})`);
      if (!anon) {
        r.items.slice(0, 25).forEach(x => lines.push(`   • ${tg.esc(x.label)} — ${x.n}`));
        if (r.items.length > 25) lines.push('   ' + L('morep')(r.items.length - 25));
      }
    } else if (!r.items.length || !r.total) {
      lines.push(L('none'));
    } else {
      r.items.forEach((x, k) => {
        const crown = r.t === 'kim' && k === 0 && x.n > 0 ? '👑 ' : '';
        // Ko'p odamli so'rovnomada ismlar ro'yxati juda uzun bo'lmasin: 25 tadan keyin "va yana N"
        const vs = !anon && x.voters && x.voters.length ? x.voters.slice(0, 25).map(tg.esc).join(', ') + (x.voters.length > 25 ? ' ' + L('more')(x.voters.length - 25) : '') : '';
        lines.push(`   ${crown}${tg.esc(lbl(x.label))} — <b>${x.n}</b> ${L('votes')}${vs ? ` (${vs})` : ''}`);
      });
    }
    lines.push('');
  });
  return lines.join('\n'); // uzun bo'lsa tg.send o'zi qismlarga bo'lib yuboradi
}

function code(len) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = crypto.randomBytes(len);
  let s = '';
  for (let i = 0; i < len; i++) s += A[b[i] % A.length];
  return s;
}

// ---- Tayyor savollar ----
const READY = {
  kim: [
    'Kim guruhimizning lideri?', "Kim birinchi millioner bo'ladi?", "Kim katta boshliq bo'ladi?", "Kim mashhur bo'ladi?",
    'Kim birinchi biznes ochadi?', 'Kim eng mehnatkash?', "Kim va'dasini hech qachon buzmaydi?", 'Kim eng sabrli?',
    'Kim doim kechikadi?', 'Kim ovqatga birinchi yuguradi?', "Kim eng ko'p uxlaydi?", 'Kim telefondan bosh ko\'tarmaydi?',
    'Kim doim "ertadan boshlayman" deydi?', 'Kimning kulgisi eng kulgili?', 'Kim kalit va telefonini ko\'p yo\'qotadi?',
    'Kim birinchi uylanadi / turmushga chiqadi?', "Kim chet elga ko'chib ketadi?", 'Kim birinchi mashina oladi?',
    'Kim eng katta to\'y qiladi?', 'Kim birinchi Hajga boradi?', 'Kim eng aqlli?', 'Kim eng chiroyli kiyinadi?',
    'Kim eng mazali osh pishiradi?', "Kim eng yaxshi o'qituvchi bo'lardi?", 'Kim eng yaxshi maslahat beradi?',
    'Kim eng ko\'p yordam beradi?', 'Kim ota-onasini eng ko\'p hurmat qiladi?', 'Kim eng saxiy?', "Kim eng sodiq do'st?",
    "Kim eng ko'p jilmayadi?", 'Kim cho\'l orolida yolg\'iz omon qoladi?', 'Kim eng yaxshi prezident bo\'lardi?',
    'Kim kosmosda birinchi uxlab qoladi?', 'Kim pulni bir kunda sarflab yuboradi?'
  ],
  uyoki: [
    ['Osh', 'Somsa'], ['Choy', 'Qahva'], ['Yoz', 'Qish'], ["Tog'", 'Dengiz'], ['Kitob', 'Film'], ['Ertalab', 'Kechqurun'],
    ['Futbol', 'Basketbol'], ['Shahar', 'Qishloq'], ['Mashina', 'Uy'], ['Mushuk', 'It'], ['Telefon', 'Kompyuter'],
    ['Shirinlik', "Sho'r narsa"], ['Sayohat', 'Uyda dam olish'], ['Lavash', 'Burger'], ['Biznes', 'Ish']
  ],
  hayoq: [
    "Chet elda o'qishni xohlaysizmi?", "O'z biznesingizni ochmoqchimisiz?", 'Bugun kayfiyatingiz yaxshimi?',
    "Ertalab erta turishni yoqtirasizmi?", "Bu yil yangi til o'rganasizmi?", 'Sport bilan shug\'ullanasizmi?',
    "Do'stlar bilan sayohatga borasizmi?", 'Kitob o\'qishni yoqtirasizmi?'
  ],
  reyting: [
    "Do'stligimiz necha ballik? (1–10)", 'Bugungi kayfiyatingiz necha ballik?', 'Bu yil sizga necha ball berasiz?',
    "O'qish/ishingizdan qanchalik mamnunsiz?", 'Guruhimiz qanchalik kulgili?'
  ]
};

module.exports = { MAX_Q, TYPES, TYPE_NAMES, READY, isBad, clean, validateQuestions, emptyCounts, validChoice, incExpr, incAll, results, resultsText, code };
