// O'zbek lotin → kirill o'girgich. Brauzerda (window.uzCyr) ham, serverda (require) ham shu fayl ishlaydi.
// HTML teglar, &amp; kabi belgilar, havolalar, @username'lar va "protect" dagi so'zlar (ismlar) o'zgarmaydi.
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.uzCyr = api.cyr; root.uzCyrRe = api.protectRe; }
})(typeof window !== 'undefined' ? window : this, function () {
  var AP = "'ʻʼ‘’`´";
  var MAP = { a: 'а', b: 'б', c: 'с', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'х', y: 'й', z: 'з' };
  var VOW = 'aeiouAEIOUаеёиоуэюяўАЕЁИОУЭЮЯЎ';
  // lotincha qoladigan so'zlar (brend va qisqartmalar)
  var KEEP = new RegExp('^(' + ('tojli tojlibot telegram ok id pro qr url gif sms pdf vip ios android iphone ipad samsung xiaomi redmi google apple youtube instagram tiktok ' +
    'netflix spotify steam roblox pubg fifa gta nba ufc kfc bmw audi tesla toyota lexus porsche ferrari chevrolet nike adidas zara pepsi fanta sprite ' +
    'snickers kpop bts dota lol reel reels stories story online offline email uzum payme premium stars emoji').split(' ').join('|') + ')$', 'i');
  // O'zbek lotin yozuvida "w" va yolg'iz "c" yo'q, so'z ichida katta harf ham bo'lmaydi — bunday so'z chet nomi (WhatsApp, Coca-Cola, iPhone), o'zgarmaydi
  var FOREIGN = /w|c(?!h)|[a-z][A-Z]/;
  var isLat = function (c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'); };
  var isUp = function (c) { return c >= 'A' && c <= 'Z'; };
  var isLetter = function (c) { return !!c && (isLat(c) || /[Ѐ-ӿ]/.test(c)); };
  function word(w) {
    if (KEEP.test(w.replace(/[^A-Za-z]/g, '')) || FOREIGN.test(w) || /W|C(?!H|h)/.test(w)) return w;
    var out = '', i = 0, n = w.length, allUp = w.length > 1 && w === w.toUpperCase();
    var up = function (s, c) { if (!isUp(c)) return s; return allUp ? s.toUpperCase() : s.charAt(0).toUpperCase() + s.slice(1); };
    while (i < n) {
      var c = w[i], l = c.toLowerCase(), d = w[i + 1] || '', dl = d.toLowerCase(), e = w[i + 2] || '';
      if (AP.indexOf(c) >= 0) { // tutuq belgisi: harflar orasida — ъ
        out += (i > 0 && isLat(w[i - 1]) && isLat(d)) ? 'ъ' : c; i++; continue;
      }
      if (!isLat(c)) { out += c; i++; continue; }
      if ((l === 'o' || l === 'g') && d && AP.indexOf(d) >= 0) { out += up(l === 'o' ? 'ў' : 'ғ', c); i += 2; continue; }
      if (l === 's' && dl === 'h') { out += up('ш', c); i += 2; continue; }
      if (l === 'c' && dl === 'h') { out += up('ч', c); i += 2; continue; }
      if (l === 'y') {
        if (dl === 'o' && !(e && AP.indexOf(e) >= 0)) { out += up('ё', c); i += 2; continue; }
        if (dl === 'u') { out += up('ю', c); i += 2; continue; }
        if (dl === 'a') { out += up('я', c); i += 2; continue; }
        if (dl === 'e') { out += up('е', c); i += 2; continue; }
      }
      if (l === 'e') { // so'z boshida va unlidan keyin — э
        var prev = out.charAt(out.length - 1);
        out += up((!prev || !isLetter(prev) || VOW.indexOf(prev) >= 0 || prev === 'ъ') ? 'э' : 'е', c); i++; continue;
      }
      out += up(MAP[l] || c, c); i++;
    }
    return out;
  }
  // Server jadvallari uchun: o'zbekcha (lotin) matnlar jadvalini kirillchaga o'girib beradigan ko'rinish.
  // Funksiya-qoliplarga berilgan matnli argumentlar (ism, kod, sarlavha) o'zgarmaydi.
  function wrap(T) {
    if (!T || typeof Proxy === 'undefined') return T;
    return new Proxy(T, { get: function (o, k) {
      var v = o[k];
      if (typeof v === 'string') return cyr(v);
      if (typeof v === 'function') return function () {
        var a = Array.prototype.slice.call(arguments), r = v.apply(o, a);
        var keep = [];
        a.forEach(function (x) { if (typeof x === 'string' && /[A-Za-z]/.test(x)) { keep.push(x); var e = x.replace(/&(?![a-zA-Z#0-9]+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); if (e !== x) keep.push(e); } });
        return typeof r === 'string' ? cyr(r, protectRe([], keep)) : r;
      };
      if (Array.isArray(v)) return v.map(function (x) { return typeof x === 'string' ? cyr(x) : x; });
      if (v && typeof v === 'object') return wrap(v);
      return v;
    } });
  }
  // pick(JADVAL, til): 'uzc' — kirillcha, aks holda jadvaldagi til (yo'q bo'lsa o'zbekcha)
  function pick(TBL, l) { return l === 'uzc' ? wrap(TBL.uz) : TBL[TBL[l] ? l : 'uz']; }
  function plain(s) { // teglarsiz oddiy matn
    return s.replace(/[A-Za-z][A-Za-z'ʻʼ‘’`´-]*/g, function (w, at) {
      if (/^v$/i.test(w) && /\d/.test(s.charAt(at + 1))) return w; // v4.12 — versiya raqami
      return w.split('-').map(word).join('-');
    });
  }
  // o'zgarmaydigan bo'laklar: <code>…</code>, teglar, &…;, havolalar, @username, /buyruq, {o'zgaruvchi}
  var SKIP = /(<code>[\s\S]*?<\/code>|<[^>]*>|&[a-zA-Z#0-9]+;|https?:\/\/[^\s<]+|\bt\.me\/[^\s<]+|@[A-Za-z0-9_]+|\/[A-Za-z_]{2,}|\{[A-Za-z0-9_]+\})/g;
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // ismlar ro'yxatidan himoya ifodasi (uzunlari birinchi)
  // names — ismlar (to'liq + birinchi so'zi), whole — faqat to'liq holda himoyalanadigan matnlar (masalan, odam yozgan tilak)
  function protectRe(names, whole) {
    var seen = {}, list = [];
    (whole || []).forEach(function (x) { x = String(x == null ? '' : x).trim(); if (x.length >= 2 && /[A-Za-z]/.test(x) && !seen[x]) { seen[x] = 1; list.push(x); } });
    (names || []).forEach(function (x) {
      x = String(x == null ? '' : x).trim(); if (!x) return;
      [x, x.split(/\s+/)[0]].forEach(function (v) { if (v.length >= 2 && /[A-Za-z]/.test(v) && !seen[v]) { seen[v] = 1; list.push(v); } });
      // serverda ism HTML uchun tozalangan holda keladi (&amp; …) — bo'laklari ham himoyalansin
      if (/&[a-zA-Z#0-9]+;/.test(x)) x.split(/&[a-zA-Z#0-9]+;/).forEach(function (v) { v = v.trim(); if (v.length >= 2 && /[A-Za-z]/.test(v) && !seen[v]) { seen[v] = 1; list.push(v); } });
    });
    if (!list.length) return null;
    list.sort(function (a, b) { return b.length - a.length; });
    try { return new RegExp('(^|[^A-Za-z0-9\\u0400-\\u04FF])(' + list.slice(0, 500).map(esc).join('|') + ')(?![A-Za-z0-9\\u0400-\\u04FF])', 'g'); } catch (e) { return null; }
  }
  function skipPlain(s) { // teg, havola va shu kabilarni chetlab o'tib o'giradi
    var parts = s.split(SKIP), out = '';
    for (var i = 0; i < parts.length; i++) out += (i % 2) ? parts[i] : plain(parts[i] || '');
    return out;
  }
  // cyr(matn, himoya): himoya — protectRe() natijasi yoki ismlar massivi. Avval ismlar ajratiladi, qolgani o'giriladi
  function cyr(s, protect) {
    if (s == null) return s;
    s = String(s); if (!/[A-Za-z]/.test(s)) return s;
    var re = protect instanceof RegExp ? protect : (protect && protect.length ? protectRe(protect) : null);
    if (!re) return skipPlain(s);
    var out = '', last = 0, m; re.lastIndex = 0;
    while ((m = re.exec(s))) {
      var start = m.index + m[1].length;
      out += skipPlain(s.slice(last, start)) + m[2]; last = start + m[2].length;
      if (re.lastIndex === m.index) re.lastIndex++;
    }
    return out + skipPlain(s.slice(last));
  }
  return { cyr: cyr, protectRe: protectRe, wrap: wrap, pick: pick };
});
