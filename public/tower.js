// 👑 Toj minorasi — "Bilgan tojni oladi" natijasi (sof SVG: ilovada ham, storis rasmida ham ishlaydi)
(function () {
  var INK = '#2B1E3F', GOLD = '#E9B949', GOLDD = '#B9862A', ACC = '#3A5FE5', ACCD = '#2747B8', CREAM = '#FFF8EA';
  var PAL = ['#E03A70', '#3863EE', '#2E9D5B', '#8E5BC2', '#E8833A', '#2BA3B8', '#D94F8A', '#5B7BE8', '#3E9E63', '#C2563A'];
  var CROWN = 'M3 8l4.5 3.5L12 4l4.5 7.5L21 8l-2 11H5L3 8z';
  var FONT = 'Fredoka, Nunito, Arial, sans-serif';
  function x(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function col(name) { var h = 0, s = String(name || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return PAL[h % PAL.length]; }
  function ini(name) { var s = String(name || '?').trim(); return (Array.from ? Array.from(s)[0] : s.charAt(0)) || '?'; }
  function short(name, n) { var a = Array.from ? Array.from(String(name || '')) : String(name || '').split(''); return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join(''); }
  function tw(t, fs) { return Math.round(String(t).length * fs * 0.6); }
  function txt(t, x0, y0, fs, fill, anchor, weight) {
    return '<text x="' + x0 + '" y="' + y0 + '" font-size="' + fs + '" font-weight="' + (weight || 700) + '" fill="' + fill + '" font-family="' + FONT + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + x(t) + '</text>';
  }
  function crownAt(cx, top, size, rot) {
    var s = size / 24;
    return '<path d="' + CROWN + '" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="' + (1.4 / s).toFixed(2) + '" stroke-linejoin="round" transform="translate(' + (cx - size / 2) + ' ' + top + ') rotate(' + (rot || 0) + ' 12 12) scale(' + s.toFixed(3) + ')"/>';
  }
  var CLIP = 'twc', PHOTOS = true;
  function photoImg(url, cx, cy, d) {
    if (!PHOTOS || !url || !/^https:\/\//.test(url)) return '';
    return '<image href="' + x(url) + '" x="' + (cx - d / 2) + '" y="' + (cy - d / 2) + '" width="' + d + '" height="' + d + '" clip-path="url(#' + CLIP + ')" preserveAspectRatio="xMidYMid slice"/>';
  }
  function av(name, cx, cy, d, o) {
    o = o || {}; var r = d / 2;
    var s = '<g class="tw-pop">' + (o.king ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 3) + '" fill="#fff"/>' : '') +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + col(name) + '" stroke="' + (o.king ? GOLD : '#fff') + '" stroke-width="' + (o.king ? 3 : 2) + '"/>' +
      txt(ini(name), cx, (cy + d * 0.19).toFixed(1), Math.round(d * 0.42), '#fff', 'middle') + photoImg(o.photo, cx, cy, d - (o.king ? 3 : 2)) +
      (o.photo && PHOTOS ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + (o.king ? GOLD : '#fff') + '" stroke-width="' + (o.king ? 3 : 2) + '"/>' : '');
    if (o.king) s += '<g class="tw-bob">' + crownAt(cx, cy - r - d * 0.42, d * 0.55, -6) + '</g>';
    if (o.fresh) s += '<circle cx="' + (cx + r * 0.75) + '" cy="' + (cy - r * 0.75) + '" r="4" fill="#FF5C8A" stroke="#fff" stroke-width="2"/>';
    return s + '</g>';
  }
  function more(n, cx, cy, d) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + d / 2 + '" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + txt('+' + n, cx, cy + 3.5, 9, INK, 'middle', 800);
  }
  function throne(cx, w, yt, yb, velvet, gem) {
    var x0 = cx - w / 2, x1 = cx + w / 2, r = w / 2, i = 8;
    return '<path d="M' + x0 + ' ' + yb + ' V' + (yt + r) + ' A' + r + ' ' + r + ' 0 0 1 ' + x1 + ' ' + (yt + r) + ' V' + yb + ' Z" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M' + (x0 + i) + ' ' + (yb - 4) + ' V' + (yt + r) + ' A' + (r - i) + ' ' + (r - i) + ' 0 0 1 ' + (x1 - i) + ' ' + (yt + r) + ' V' + (yb - 4) + ' Z" fill="' + velvet + '"/>' +
      '<path d="M' + (x0 + i + 6) + ' ' + (yt + r + 6) + ' A' + (r - i - 6) + ' ' + (r - i - 6) + ' 0 0 1 ' + (x1 - i - 6) + ' ' + (yt + r + 6) + '" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>' +
      '<circle cx="' + cx + '" cy="' + (yt + 3) + '" r="6" fill="' + gem + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<rect x="' + (x0 - 9) + '" y="' + (yb - 22) + '" width="12" height="20" rx="5" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<rect x="' + (x1 - 3) + '" y="' + (yb - 22) + '" width="12" height="20" rx="5" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<rect x="' + (x0 - 4) + '" y="' + (yb - 6) + '" width="' + (w + 8) + '" height="14" rx="6" fill="' + velvet + '" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<rect x="' + (x0 + 2) + '" y="' + (yb + 8) + '" width="7" height="' + (248 - yb - 8) + '" fill="' + GOLDD + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<rect x="' + (x1 - 9) + '" y="' + (yb + 8) + '" width="7" height="' + (248 - yb - 8) + '" fill="' + GOLDD + '" stroke="' + INK + '" stroke-width="2"/>';
  }
  function plaque(t, cx, y) {
    var w = tw(t, 12) + 16;
    return '<rect x="' + (cx - w / 2) + '" y="' + (y + 3) + '" width="' + w + '" height="19" rx="9.5" fill="' + GOLDD + '"/>' +
      '<rect x="' + (cx - w / 2) + '" y="' + y + '" width="' + w + '" height="19" rx="9.5" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2"/>' + txt(t, cx, y + 14, 12, INK, 'middle');
  }
  function pill(t, x0, y0, bg, fg, sh, act) {
    var w = tw(t, 11) + 14;
    return '<g' + (act ? ' data-act="' + act + '" style="cursor:pointer"' : '') + '><rect x="' + x0 + '" y="' + (y0 + 2) + '" width="' + w + '" height="19" rx="9.5" fill="' + sh + '"/><rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="19" rx="9.5" fill="' + bg + '"/>' + txt(t, x0 + w / 2, y0 + 13.5, 11, fg, 'middle') + '</g>';
  }
  function sparkle(cx, cy, r, cls) {
    return '<path class="' + (cls || '') + '" d="M' + cx + ' ' + (cy - r) + ' L' + (cx + r * .3) + ' ' + (cy - r * .3) + ' L' + (cx + r) + ' ' + cy + ' L' + (cx + r * .3) + ' ' + (cy + r * .3) + ' L' + cx + ' ' + (cy + r) + ' L' + (cx - r * .3) + ' ' + (cy + r * .3) + ' L' + (cx - r) + ' ' + cy + ' L' + (cx - r * .3) + ' ' + (cy - r * .3) + ' Z" fill="' + GOLD + '"/>';
  }

  // 🌇 Samarqand shomi: chetlarda gumbaz va minoralar, bulutlar, qushlar
  function dome(cx, y, w, h, c) { return '<path d="M' + (cx - w / 2) + ' ' + y + ' Q' + (cx - w / 2) + ' ' + (y - h) + ' ' + cx + ' ' + (y - h * 1.25) + ' Q' + (cx + w / 2) + ' ' + (y - h) + ' ' + (cx + w / 2) + ' ' + y + ' Z" fill="' + c + '"/>'; }
  function minaret(cx, y, w, h, c) { return '<rect x="' + (cx - w / 2) + '" y="' + (y - h) + '" width="' + w + '" height="' + h + '" fill="' + c + '"/><rect x="' + (cx - w / 2 - 2) + '" y="' + (y - h + 10) + '" width="' + (w + 4) + '" height="4" fill="' + c + '"/><path d="M' + (cx - w / 2 - 2) + ' ' + (y - h) + ' Q' + cx + ' ' + (y - h - w * 1.6) + ' ' + (cx + w / 2 + 2) + ' ' + (y - h) + ' Z" fill="' + c + '"/>'; }
  function portal(x0, y, w, h, c, hole) { return '<rect x="' + x0 + '" y="' + (y - h) + '" width="' + w + '" height="' + h + '" fill="' + c + '"/><path d="M' + (x0 + w * .25) + ' ' + y + ' V' + (y - h * .55) + ' Q' + (x0 + w * .5) + ' ' + (y - h * .85) + ' ' + (x0 + w * .75) + ' ' + (y - h * .55) + ' V' + y + ' Z" fill="' + hole + '"/>'; }
  function samarkand() {
    var c = '#E39BB2', c2 = '#D486A0', hole = '#C97692';
    // keng ekranda ham fon uzilmasin: chetlarga yana gumbazlar
    var far = '';
    [[-200, .55], [-420, .4], [370, .55], [590, .4]].forEach(function (t) {
      far += '<g transform="translate(' + t[0] + ' 0)" opacity="' + t[1] + '">' + minaret(30, 560, 11, 150, c2) + dome(80, 500, 70, 58, c) + portal(42, 560, 78, 64, c, hole) + minaret(140, 560, 10, 120, c2) + dome(180, 520, 46, 40, c) + '</g>';
    });
    return far + '<g opacity=".8">' + minaret(18, 560, 11, 175, c2) + dome(52, 492, 62, 52, c) + portal(14, 560, 76, 72, c, hole) + minaret(98, 560, 10, 140, c2) +
      minaret(334, 560, 11, 165, c2) + dome(296, 486, 66, 56, c) + portal(258, 560, 78, 78, c, hole) + minaret(250, 560, 10, 125, c2) + '</g>' +
      '<g class="tw-cloud" fill="#fff" opacity=".75"><ellipse cx="58" cy="118" rx="42" ry="11"/><ellipse cx="84" cy="110" rx="26" ry="11"/></g>' +
      '<g class="tw-cloud tw-d2" fill="#fff" opacity=".7"><ellipse cx="292" cy="96" rx="38" ry="10"/><ellipse cx="314" cy="88" rx="22" ry="9"/></g>' +
      '<g class="tw-bird" fill="none" stroke="#2B1E3F" stroke-width="1.6" stroke-linecap="round" opacity=".45"><path d="M36 206 q5 -5 10 0 q5 -5 10 0"/><path d="M58 222 q4 -4 8 0 q4 -4 8 0"/></g>' +
      '<g class="tw-bird tw-d1" fill="none" stroke="#2B1E3F" stroke-width="1.6" stroke-linecap="round" opacity=".45"><path d="M298 176 q4 -4 8 0 q4 -4 8 0"/><path d="M316 196 q4 -4 8 0 q4 -4 8 0"/></g>';
  }
  // m = { players:[{name,score,at}], total, plays, left, closed, seen, sel, uid }
  // o = { interactive, stats, idp }
  function tower(m, o) {
    o = o || {}; m = m || {}; CLIP = (o.idp || 'tw') + 'cc'; PHOTOS = o.photos !== false;
    var total = Math.max(1, m.total || 10), P = (m.players || []).slice(0, 200).filter(function (p) { return !(m.me && p.me); }), id = o.idp || 'tw';
    var kings = P.filter(function (p) { return p.score >= total; });
    var rest = P.filter(function (p) { return p.score < total; });
    var floors = {}; rest.forEach(function (p) { var s = Math.max(0, p.score); (floors[s] = floors[s] || []).push(p); });
    var fresh = function (p) { return m.seen && p.at && p.at > m.seen; };
    var s = '<svg class="tw-svg" viewBox="0 0 350 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Toj minorasi">' +
      '<defs><linearGradient id="' + id + 'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD9B5"/><stop offset=".55" stop-color="#FFC6C2"/><stop offset="1" stop-color="#FFB3C4"/></linearGradient>' +
      '<linearGradient id="' + id + 'lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3C4"/><stop offset="1" stop-color="#FFCF6E"/></linearGradient>' +
      '<linearGradient id="' + id + 'sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFDF6"/><stop offset=".7" stop-color="#FFF6E2"/><stop offset="1" stop-color="#F3E2BF"/></linearGradient>' +
      '<clipPath id="' + id + 'cc" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>' +
      '<radialGradient id="' + id + 'sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE7A0" stop-opacity=".95"/><stop offset="1" stop-color="#FFE3A3" stop-opacity="0"/></radialGradient></defs>' +
      '<rect x="-900" width="2150" height="560" fill="url(#' + id + 'bg)"/>' + samarkand() +
      '<circle class="tw-sun" cx="175" cy="150" r="140" fill="url(#' + id + 'sun)"/>';
    var rays = '';
    for (var a = 180; a <= 360; a += 12) { var rad = a * Math.PI / 180; rays += '<line x1="175" y1="150" x2="' + (175 + 260 * Math.cos(rad)).toFixed(0) + '" y2="' + (150 + 260 * Math.sin(rad)).toFixed(0) + '" stroke="' + GOLD + '" stroke-width="1.5" opacity=".3"/>'; }
    s += '<g class="tw-rays">' + rays + '</g>' + sparkle(28, 64, 10, 'tw-tw') + sparkle(322, 52, 8, 'tw-tw tw-d1') + sparkle(318, 352, 6, 'tw-tw tw-d2') + sparkle(30, 440, 6, 'tw-tw tw-d1');
    [[60, 250, 0], [300, 230, 1.3], [40, 360, 2.4], [312, 470, 0.7], [80, 520, 3.1], [290, 140, 1.9]].forEach(function (q) { s += '<circle class="tw-rise" style="animation-delay:' + q[2] + 's" cx="' + q[0] + '" cy="' + q[1] + '" r="2.5" fill="' + GOLD + '"/>'; });
    // poydevor + tana
    s += '<ellipse cx="175" cy="551" rx="132" ry="7" fill="' + INK + '" opacity=".12"/>' +
      '<rect x="66" y="532" width="218" height="12" rx="3" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<rect x="84" y="520" width="182" height="12" rx="3" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<rect x="95" y="298" width="160" height="222" fill="url(#' + id + 'sh)" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<rect x="96.5" y="299" width="8" height="220" fill="#F3E3C2"/><rect x="245.5" y="299" width="8" height="220" fill="#EAD6AE"/>';
    // qavatlar (yuqoridan pastga: total-1 … 0)
    var nf = total, fh = 218 / nf, d = Math.min(20, fh - 1), selTop = null, selList = null, selS = null;
    for (var k = 0; k < nf; k++) {
      var sc = total - 1 - k, top = 300 + k * fh, list = floors[sc] || [], lit = list.length > 0, on = m.sel === sc && lit, wy = top + 2, wh = fh - 4.5, cy = wy + wh / 2;
      s += '<g' + (o.interactive && lit ? ' data-act="kFloor" data-s="' + sc + '" style="cursor:pointer"' : '') + '>';
      if (o.interactive && lit) s += '<rect x="95" y="' + top + '" width="160" height="' + fh + '" fill="transparent"/>';
      if (on) s += '<rect x="121" y="' + (wy - 2.5) + '" width="131" height="' + (wh + 5) + '" rx="' + ((wh + 5) / 2) + '" fill="' + GOLD + '" opacity=".5"/>';
      s += '<rect x="108" y="' + (cy - 7.5) + '" width="15" height="15" rx="4" fill="' + (lit ? GOLD : '#EFE3CB') + '" stroke="' + INK + '" stroke-width="1.5"/>' + txt(sc, 115.5, (cy + 3.8).toFixed(1), 10, lit ? INK : '#A99A80', 'middle', 800) +
        '<rect x="127" y="' + wy + '" width="117" height="' + wh + '" rx="' + (wh / 2) + '" fill="' + (lit ? 'url(#' + id + 'lit)' : '#E3E8F3') + '" stroke="' + (on ? GOLDD : INK) + '" stroke-width="' + (on ? 2.5 : 1.5) + '"/>' +
        '<line x1="124" y1="' + (wy + wh + 1.5) + '" x2="247" y2="' + (wy + wh + 1.5) + '" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>';
      if (!lit) s += txt('hali hech kim', 185, (cy + 3.3).toFixed(1), 9, '#A3AEC4', 'middle', 600);
      else {
        var show = list.length > 6 ? list.slice(0, 5) : list;
        show.forEach(function (p, j) { s += av(p.name, 142 + j * 17, cy, d, { fresh: fresh(p), photo: p.photo }); });
        if (list.length > 6) s += more(list.length - 5, 142 + 5 * 17, cy, d);
      }
      s += '</g>';
      if (lit && sc === total - 1) {
        s += '<rect x="6" y="' + (cy - 8) + '" width="78" height="16" rx="8" fill="' + ACC + '"/>' + txt('⬆ 1 ta qoldi!', 45, cy + 4, 10, '#fff', 'middle') + '<line x1="84" y1="' + cy + '" x2="94" y2="' + cy + '" stroke="' + ACC + '" stroke-width="2"/>';
      }
      if (on) { selTop = cy; selList = list; selS = sc; }
    }
    // ayvon (kornish + plita)
    s += '<path d="M44 262 L306 262 L255 300 L95 300 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M84 272 L266 272" stroke="' + GOLD + '" stroke-width="3"/><path d="M104 288 L246 288" stroke="' + GOLD + '" stroke-width="2" opacity=".7"/>' +
      '<rect x="16" y="246" width="318" height="16" rx="4" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<path class="tw-flag" d="M24 262 h16 l-8 14 z" fill="#E03A70" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/><path class="tw-flag tw-d1" d="M310 262 h16 l-8 14 z" fill="#3863EE" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>';
    // taxtlar: 1 → o'rtada; 2 → chap va o'ng; 3 → 2·1·3; 4+ → qolganlari ayvonda
    var nk = kings.length, lbl = function (p) { return short(p.name, 9) + ' · ' + total + '/' + total; };
    if (nk === 0) {
      s += crownAt(175, 274, 18, 0) +
        '<rect x="85" y="176" width="180" height="46" rx="16" fill="#fff" stroke="' + INK + '" stroke-width="2" stroke-dasharray="5 4"/>' +
        txt('👑 Taxt hali bo\'sh', 175, 196, 13, INK, 'middle', 800) + txt('Birinchi ' + total + '/' + total + ' kim bo\'ladi?', 175, 213, 11, '#6A5D78', 'middle', 600);
    } else if (nk === 1) {
      s += throne(175, 92, 92, 212, '#E03A70', ACC) + av(kings[0].name, 175, 160, 58, { king: true, fresh: fresh(kings[0]), photo: kings[0].photo }) + plaque(lbl(kings[0]), 175, 232) + crownAt(175, 274, 18, 0);
    } else if (nk === 2) {
      [[105, '#E03A70'], [245, '#3863EE']].forEach(function (t, j) { s += throne(t[0], 84, 108, 214, t[1], '#fff') + av(kings[j].name, t[0], 166, 54, { king: true, fresh: fresh(kings[j]), photo: kings[j].photo }) + plaque(lbl(kings[j]), t[0], 232); });
      s += crownAt(175, 274, 18, 0);
    } else {
      s += throne(72, 70, 150, 218, '#3863EE', '#fff') + throne(278, 70, 150, 218, '#2E9D5B', '#fff') + throne(175, 92, 92, 212, '#E03A70', ACC) +
        av(kings[0].name, 175, 160, 58, { king: true, fresh: fresh(kings[0]), photo: kings[0].photo }) + av(kings[1].name, 72, 188, 46, { king: true, fresh: fresh(kings[1]), photo: kings[1].photo }) + av(kings[2].name, 278, 188, 46, { king: true, fresh: fresh(kings[2]), photo: kings[2].photo }) +
        plaque(short(kings[1].name, 7) + ' · ' + total, 72, 232) + plaque(short(kings[0].name, 7) + ' · ' + total, 175, 232) + plaque(short(kings[2].name, 7) + ' · ' + total, 278, 232);
      var ex = kings.slice(3);
      if (ex.length) {
        var shown = ex.length > 8 ? ex.slice(0, 7) : ex, cnt = shown.length + (ex.length > 8 ? 1 : 0), x0 = 175 - (cnt - 1) * 10.5;
        shown.forEach(function (p, j) { s += av(p.name, x0 + j * 21, 284, 17, { king: false, fresh: fresh(p), photo: p.photo }) + crownAt(x0 + j * 21, 268, 10, 0); });
        if (ex.length > 8) s += more(ex.length - 7, x0 + 7 * 21, 284, 17);
      } else s += crownAt(175, 274, 18, 0);
    }
    // "Siz" — o'yinchi: yerdan boshlab har to'g'ri javobda bir qavat tepaga
    if (m.me) {
      var ms = Math.max(0, Math.min(total, m.me.score || 0)), my;
      if (ms === 0) my = 538; else if (ms >= total) my = 230; else my = 300 + (total - 1 - ms) * fh + fh / 2;
      var mxp = ms >= total ? 316 : 292;
      s += '<line x1="292" y1="540" x2="292" y2="262" stroke="' + GOLD + '" stroke-width="2" stroke-dasharray="3 4" opacity=".8"/>' +
        '<g class="tw-me" style="transform:translate(' + mxp + 'px,' + my.toFixed(1) + 'px)">' +
        '<circle r="20" fill="#FF5C8A" opacity=".25" class="tw-glow"/>' +
        '<circle r="14" fill="' + col(m.me.name) + '" stroke="#FF5C8A" stroke-width="3"/>' + txt(ini(m.me.name), 0, 5, 13, '#fff', 'middle', 800) + photoImg(m.me.photo, 0, 0, 25) +
        (ms >= total ? '<g class="tw-bob">' + crownAt(0, -31, 17, -6) + '</g>' : '') +
        '<rect x="-17" y="' + (ms >= total ? -48 : -33) + '" width="34" height="15" rx="7.5" fill="#FF5C8A"/>' + txt('Siz', 0, (ms >= total ? -37 : -22), 10, '#fff', 'middle', 800) + '</g>';
    }
    // tanlangan qavat — ro'yxat
    if (selList) {
      var mx = 7, rows = selList.slice(0, mx), extra = selList.length - rows.length, hgt = 22 + (rows.length + (extra > 0 ? 1 : 0)) * 15;
      var py = Math.max(262, Math.min(548 - hgt, selTop - 14));
      s += '<line x1="247" y1="' + selTop + '" x2="262" y2="' + selTop + '" stroke="' + GOLDD + '" stroke-width="2" stroke-dasharray="2 3"/>' +
        '<g data-act="kFloor" data-s="' + selS + '" style="cursor:pointer"><rect x="262" y="' + (py + 3) + '" width="82" height="' + hgt + '" rx="12" fill="' + GOLDD + '"/>' +
        '<rect x="262" y="' + py + '" width="82" height="' + hgt + '" rx="12" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + txt(selS + '-qavat · ' + selList.length, 269, py + 16, 11, INK, null, 800);
      rows.forEach(function (p, j) { var yy = py + 31 + j * 15; s += '<circle cx="273" cy="' + (yy - 4) + '" r="4.5" fill="' + col(p.name) + '"/>' + txt(short(p.name, 9), 282, yy, 11, INK, null, 600); });
      if (extra > 0) s += txt('+' + extra + ' kishi', 269, py + 31 + rows.length * 15, 11, '#6A5D78', null, 700);
      s += '</g>';
    }
    // tepada: statistika
    if (o.stats !== false) {
      var avg = P.length ? (P.reduce(function (a2, p) { return a2 + p.score; }, 0) / P.length) : 0;
      var items = [['👥 ' + (m.plays || P.length) + (o.interactive && P.length ? ' · Hammasi ›' : ''), INK, '#fff', '#000', o.interactive && P.length ? 'kAll' : null], ['👑 ' + nk, GOLD, INK, GOLDD]];
      if (P.length) items.push(['📊 ' + (Math.round(avg * 10) / 10), '#fff', INK, '#EADCC2']);
      if (m.closed) items.push(['⏸ Yopilgan', '#fff', INK, '#EADCC2']); else if (m.left) items.push(['⏳ ' + m.left, '#fff', INK, '#EADCC2']);
      var px = 12;
      items.forEach(function (it) { var w = tw(it[0], 11) + 14; if (px + w > 340) return; s += pill(it[0], px, 10, it[1], it[2], it[3], it[4]); px += w + 6; });
    }
    return s + '</svg>';
  }

  // Storis rasmi: 1080×1920
  function story(m, t) {
    t = t || {};
    var inner = tower(m, { stats: false, idp: 'st', photos: false }).replace('<svg class="tw-svg" viewBox="0 0 350 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Toj minorasi">', '<svg x="85" y="360" width="910" height="1456" viewBox="0 0 350 560">');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">' +
      '<defs><linearGradient id="sbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD9B5"/><stop offset="1" stop-color="#FFB3C4"/></linearGradient></defs>' +
      '<rect width="1080" height="1920" fill="url(#sbg)"/>' +
      '<rect x="60" y="80" width="960" height="250" rx="56" fill="#fff" stroke="' + INK + '" stroke-width="6"/>' +
      txt(t.title || 'Meni kim eng yaxshi biladi?', 540, 190, 62, INK, 'middle', 800) +
      txt(t.sub || '', 540, 270, 42, '#6A5D78', 'middle', 600) + inner +
      '<rect x="230" y="1810" width="620" height="80" rx="40" fill="#E03A70"/>' + txt(t.cta || '@tojlibot — sen ham topib ko\'r!', 540, 1863, 38, '#fff', 'middle', 800) + '</svg>';
  }
  // SVG → JPEG (data URL)
  function toJpeg(svg, cb) {
    try {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
          var g = c.getContext('2d'); g.fillStyle = '#FFF1E0'; g.fillRect(0, 0, 1080, 1920); g.drawImage(img, 0, 0, 1080, 1920);
          cb(null, c.toDataURL('image/jpeg', 0.85));
        } catch (e) { cb(e); }
      };
      img.onerror = function () { cb(new Error('img')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch (e) { cb(e); }
  }
  window.TojTower = { svg: tower, story: story, toJpeg: toJpeg };
})();
