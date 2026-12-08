// 👑 Toj qirolligi — "Bilgan tojni oladi" natijasi (sof SVG: ilovada ham, storis rasmida ham ishlaydi)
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

  // 🌇 Samarqand shomi: chetlarda gumbaz va qirolliklar, bulutlar, qushlar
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
  // 🧱 Qirollik teksturasi (darajaga qarab ochiladi): 0 oddiy, 1 marmar, 2 koshin, 3 oltin
  // 10 daraja: odam ko'paygan sari qirollik materiali o'zgaradi (0 Loy … 9 Oltin saroy)
  var LVLN = ['Loy', "G'isht", "Yog'och", 'Tosh', 'Koshin', 'Registon', 'Oltin naqsh', 'Marmar', 'Billur', 'Oltin saroy'];
  var LVLTH = [0, 1, 3, 5, 8, 10, 13, 16, 18, 20]; // har daraja uchun kerakli do'st (odam) soni
  function lvlOf(friends) { var L = 0; for (var i = 0; i < LVLTH.length; i++) if ((friends || 0) >= LVLTH[i]) L = i; return L; }
  function theme(tex, id) {
    var lvl = Math.max(0, Math.min(9, tex | 0));
    var V = function (x0, y0, w, h) { // marmar tomirlari
      return '<g stroke="#9A93A8" stroke-width="1.3" fill="none" opacity=".75" stroke-linecap="round"><path d="M' + x0 + ' ' + (y0 + h * .12) + ' q' + w * .3 + ' ' + h * .05 + ' ' + w * .5 + ' -' + h * .03 + ' t' + w * .5 + ' ' + h * .04 + '"/><path d="M' + x0 + ' ' + (y0 + h * .5) + ' q' + w * .35 + ' -' + h * .06 + ' ' + w * .6 + ' ' + h * .02 + ' t' + w * .4 + ' -' + h * .03 + '"/><path d="M' + (x0 + w * .2) + ' ' + (y0 + h * .78) + ' q' + w * .2 + ' ' + h * .08 + ' ' + w * .45 + ' ' + h * .02 + ' t' + w * .35 + ' ' + h * .06 + '"/><path d="M' + (x0 + w * .7) + ' ' + y0 + ' q-' + w * .08 + ' ' + h * .15 + ' ' + w * .03 + ' ' + h * .3 + '" stroke-width=".9"/></g>';
    };
    // Gradient-asosidagi oddiy darajalar (hajm beruvchi gorizontal gradient) + devor bezagi
    var PAL = {
      0: { c: ['#C08A5A', '#A9754C', '#8A5A36'], pl: '#8A5A36', pr: '#6E4428', tr: '#7A5030', st: '#9C6A44', sr: '#7A5030', dm: '#D8C4A8', pq: '#C9A878' },
      1: { c: ['#B24A34', '#9C3824', '#7A2A1A'], pl: '#7A2A1A', pr: '#5E1F12', tr: '#C25138', st: '#8F3524', sr: '#6E2619', dm: '#E0C4B8', pq: '#C98A7A' },
      2: { c: ['#A8794A', '#8A6239', '#5E3F1E'], pl: '#5E3F1E', pr: '#4A3018', tr: '#D8A24A', st: '#6E4A22', sr: '#4A3018', dm: '#D8C4A0', pq: '#B89060' },
      3: { c: ['#9AA2AC', '#848C96', '#5F666F'], pl: '#5F666F', pr: '#4A5058', tr: '#AAB2BC', st: '#747C86', sr: '#5F666F', dm: '#D4D8DE', pq: '#AAB2BC' },
      5: { c: ['#E6D2A0', '#D8C39A', '#B89F72'], pl: '#B89F72', pr: '#9A8050', tr: '#2BB6C0', st: '#C9B48A', sr: '#A88C54', dm: '#EFE4CC', pq: '#D8C39A' },
      6: { c: ['#B89246', '#8A6A2E', '#5E4418'], pl: '#6E5424', pr: '#5E4418', tr: '#F5C542', st: '#8A6A2E', sr: '#5E4418', dm: '#E8D7A0', pq: '#D4BB82' },
      8: { c: ['#AEF7FF', '#5FE0EF', '#2BB6C8'], pl: '#7BE9F7', pr: '#2496AB', tr: '#EAFEFF', st: '#38C7DD', sr: '#2496AB', dm: '#D6FBFF', pq: '#9AF0F5' }
    };
    if (PAL[lvl]) {
      var p = PAL[lvl], gid = id + 'bd';
      var OV = {
        1: '<g stroke="#5E1F12" stroke-width="1" opacity=".45">' + [320, 342, 364, 386, 408, 430, 452, 474, 496, 518].map(function (y) { return '<line x1="96" y1="' + y + '" x2="254" y2="' + y + '"/>'; }).join('') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (r) { var y = 309 + r * 22; return [116, 156, 196, 236].map(function (x) { return '<line x1="' + (x + (r % 2 ? 20 : 0)) + '" y1="' + y + '" x2="' + (x + (r % 2 ? 20 : 0)) + '" y2="' + (y + 22) + '"/>'; }).join(''); }).join('') + '</g>',
        2: '<g stroke="#4A3018" stroke-width="1.2" opacity=".4">' + [120, 148, 176, 204, 232].map(function (x) { return '<line x1="' + x + '" y1="300" x2="' + x + '" y2="518"/>'; }).join('') + '</g>',
        3: '<g stroke="#4A5058" stroke-width="1" opacity=".4">' + [328, 356, 384, 412, 440, 468, 496].map(function (y) { return '<line x1="96" y1="' + y + '" x2="254" y2="' + y + '"/>'; }).join('') + [132, 175, 218].map(function (x) { return '<line x1="' + x + '" y1="300" x2="' + x + '" y2="518"/>'; }).join('') + '</g>',
        5: '<g fill="none" stroke="#2BB6C0" stroke-width="2.5" opacity=".8"><rect x="104" y="316" width="142" height="18" rx="4"/><rect x="104" y="498" width="142" height="14" rx="4"/></g><path d="M126 500 q49 -48 98 0" fill="none" stroke="#2BB6C0" stroke-width="2" opacity=".55"/>',
        6: '<g stroke="#F5C542" stroke-width="1.6" fill="none" opacity=".9">' + [340, 390, 440, 490].map(function (y) { return '<path d="M110 ' + y + ' q65 -20 130 0 q-65 20 -130 0"/><circle cx="175" cy="' + y + '" r="3.5"/>'; }).join('') + '</g>',
        8: '<g stroke="#EAFEFF" stroke-width="1.1" opacity=".5">' + [320, 360, 400, 440, 480, 515].map(function (y, i) { return '<line x1="96" y1="' + y + '" x2="254" y2="' + (y - 14) + '"/>'; }).join('') + '</g><g fill="#fff" opacity=".6"><polygon points="175,330 182,344 175,358 168,344"/><polygon points="175,420 182,434 175,448 168,434"/></g>'
      };
      return {
        body: 'url(#' + gid + ')', pilL: p.pl, pilR: p.pr, trim: p.tr, stone: p.st, stair: p.sr, dim: p.dm, plq: p.pq,
        defs: '<linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + p.c[2] + '"/><stop offset=".38" stop-color="' + p.c[0] + '"/><stop offset="1" stop-color="' + p.c[1] + '"/></linearGradient>',
        over: OV[lvl] || '', corbelOver: '', slabOver: '',
        cols: function (x) { return '<rect x="' + x + '" y="302" width="11" height="218" fill="url(#' + gid + ')" stroke="' + INK + '" stroke-width="1.8"/><rect x="' + (x - 2) + '" y="298" width="15" height="6" rx="2" fill="' + p.tr + '" stroke="' + INK + '" stroke-width="1.5"/>'; }
      };
    }
    if (lvl === 7) return { // Marmar: oq-kulrang, tomirli, kumush hoshiya
      body: '#F6F4F8', pilL: '#E2DDE8', pilR: '#D3CCDC', trim: '#A9A6B8', stone: '#F1EEF4', stair: '#E9E5EE', dim: '#E6E3EC', plq: '#C9C4D6',
      over: V(95, 298, 160, 222), corbelOver: V(60, 262, 230, 38), slabOver: '<path d="M30 254 q60 -4 120 2 t160 -2" stroke="#9A93A8" stroke-width="1" fill="none" opacity=".7"/>',
      cols: function (x) { return '<rect x="' + x + '" y="302" width="11" height="218" fill="#EEEAF2" stroke="' + INK + '" stroke-width="1.8"/>' + [3, 5.5, 8].map(function (d) { return '<line x1="' + (x + d) + '" y1="306" x2="' + (x + d) + '" y2="516" stroke="#BDB6CA" stroke-width="1"/>'; }).join('') + '<rect x="' + (x - 2) + '" y="298" width="15" height="6" rx="2" fill="#D3CCDC" stroke="' + INK + '" stroke-width="1.5"/>'; }
    };
    if (lvl === 4) return { // Koshin: to'q ko'k, firuza naqsh, oltin hoshiya
      body: '#1C3F99', pilL: '#E9B949', pilR: '#B9862A', trim: GOLD, stone: '#2F57C9', stair: '#2BA3B8', dim: '#C9D6F5', plq: '#E9B949',
      defs: '<pattern id="' + id + 'kp" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#1C3F99"/><path d="M7 0 L14 7 L7 14 L0 7 Z" fill="#2BA3B8"/><path d="M7 3.5 L10.5 7 L7 10.5 L3.5 7 Z" fill="#fff"/><circle cx="0" cy="0" r="2" fill="#E9B949"/><circle cx="14" cy="14" r="2" fill="#E9B949"/><circle cx="14" cy="0" r="2" fill="#E9B949"/><circle cx="0" cy="14" r="2" fill="#E9B949"/></pattern>',
      over: '<rect x="96" y="299" width="158" height="220" fill="url(#' + id + 'kp)"/>',
      corbelOver: '<path d="M60 274 L290 274 L280 282 L70 282 Z" fill="url(#' + id + 'kp)"/>', slabOver: '<rect x="18" y="250" width="314" height="8" fill="url(#' + id + 'kp)"/>',
      cols: function (x) { return '<rect x="' + x + '" y="302" width="11" height="218" fill="url(#' + id + 'kp)" stroke="' + INK + '" stroke-width="1.8"/><rect x="' + (x - 2) + '" y="298" width="15" height="6" rx="2" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="1.5"/>'; }
    };
    if (lvl === 9) return { // Oltin saroy: butun qirollik oltin, yaltiraydi
      body: 'url(#' + id + 'gd)', pilL: '#FFF0B8', pilR: '#C9952E', trim: '#FFF6D6', stone: '#F2C94C', stair: '#E9B949', dim: '#F6E7B5', plq: '#FFF0B8',
      defs: '<linearGradient id="' + id + 'gd" x1="0" x2="1"><stop offset="0" stop-color="#FFE9A0"/><stop offset=".45" stop-color="#F2C94C"/><stop offset="1" stop-color="#B9862A"/></linearGradient>',
      over: [[104, 312], [250, 360], [104, 430], [250, 490], [176, 516]].map(function (q, i) { return '<path class="tw-tw' + (i % 2 ? ' tw-d1' : '') + '" d="M' + q[0] + ' ' + (q[1] - 6) + ' l1.8 4.2 l4.2 1.8 l-4.2 1.8 l-1.8 4.2 l-1.8 -4.2 l-4.2 -1.8 l4.2 -1.8 z" fill="#fff"/>'; }).join(''),
      corbelOver: '<path d="M70 266 L120 266 L105 296 Z" fill="#fff" opacity=".35"/>', slabOver: '<rect x="20" y="248" width="120" height="4" rx="2" fill="#fff" opacity=".5"/>',
      cols: function (x) { return '<rect x="' + x + '" y="302" width="11" height="218" fill="url(#' + id + 'gd)" stroke="' + INK + '" stroke-width="1.8"/><rect x="' + (x - 2) + '" y="298" width="15" height="6" rx="2" fill="#FFF0B8" stroke="' + INK + '" stroke-width="1.5"/>'; }
    };
    return { body: 'url(#' + id + 'sh)', pilL: '#F3E3C2', pilR: '#EAD6AE', trim: GOLD, stone: CREAM, stair: CREAM, dim: '#E3E8F3', plq: '#EFE3CB', over: '', corbelOver: '', slabOver: '', cols: null };
  }
  // 🌄 Fonlar: 0 Samarqand, 1 Oy va yulduzlar, 2 Bulutlar ustida, 3 Tog'lar va bog'
  var BGC = [['#FFD9B5', '#FFC6C2', '#FFB3C4'], ['#1E2A6B', '#33307A', '#4B3A8C'], ['#A9D4FF', '#CDE6FF', '#E6F3FF'], ['#FFE8C2', '#F3EFD6', '#DDF3E4']];
  function seeded(n) { return function () { n = (n * 9301 + 49297) % 233280; return n / 233280; }; }
  function bgArt(bg) {
    var s = '';
    if (bg === 1) {
      var r = seeded(7);
      for (var i = 0; i < 60; i++) s += '<circle class="tw-tw' + (i % 3 ? ' tw-d1' : '') + '" cx="' + (r() * 350).toFixed(0) + '" cy="' + (r() * 420).toFixed(0) + '" r="' + (r() * 1.4 + .5).toFixed(1) + '" fill="#fff" opacity="' + (r() * .6 + .4).toFixed(2) + '"/>';
      s += '<circle cx="292" cy="70" r="24" fill="#FFE7A0"/><circle cx="303" cy="62" r="22" fill="#2E2D78"/>';
      var c = '#2B2560';
      s += '<g opacity=".95">' + dome(45, 560, 60, 55, c) + '<rect x="15" y="505" width="60" height="55" fill="' + c + '"/>' + minaret(100, 560, 10, 120, c) + dome(305, 560, 70, 60, c) + '<rect x="270" y="500" width="70" height="60" fill="' + c + '"/>' + minaret(256, 560, 10, 140, c) +
        dome(-60, 560, 70, 60, c) + '<rect x="-95" y="500" width="70" height="60" fill="' + c + '"/>' + dome(420, 560, 70, 58, c) + '<rect x="385" y="505" width="70" height="55" fill="' + c + '"/></g>';
      s += '<g fill="#FFD36E">' + [[30, 520], [50, 532], [290, 520], [310, 532], [325, 520], [-70, 520], [400, 525]].map(function (q) { return '<rect x="' + q[0] + '" y="' + q[1] + '" width="5" height="7" rx="1"/>'; }).join('') + '</g>';
    } else if (bg === 2) {
      s += '<g class="tw-cloud" fill="#fff"><ellipse cx="50" cy="90" rx="50" ry="16"/><ellipse cx="80" cy="80" rx="30" ry="16"/></g><g class="tw-cloud tw-d2" fill="#fff"><ellipse cx="300" cy="130" rx="54" ry="16"/><ellipse cx="275" cy="120" rx="30" ry="15"/></g>';
      s += '<g fill="#fff" opacity=".95"><ellipse cx="-60" cy="545" rx="90" ry="30"/><ellipse cx="20" cy="540" rx="70" ry="30"/><ellipse cx="90" cy="555" rx="70" ry="28"/><ellipse cx="270" cy="555" rx="80" ry="30"/><ellipse cx="335" cy="535" rx="60" ry="28"/><ellipse cx="420" cy="548" rx="90" ry="30"/></g><g class="tw-cloud" fill="#fff" opacity=".7"><ellipse cx="30" cy="440" rx="40" ry="12"/><ellipse cx="320" cy="400" rx="36" ry="11"/></g>';
      s += '<g class="tw-bird" fill="none" stroke="#2B1E3F" stroke-width="1.6" stroke-linecap="round" opacity=".45"><path d="M40 260 q5 -5 10 0 q5 -5 10 0"/><path d="M60 280 q4 -4 8 0 q4 -4 8 0"/><path d="M300 240 q5 -5 10 0 q5 -5 10 0"/></g>';
    } else if (bg === 3) {
      s += '<path d="M-400 470 L-300 390 L-200 440 L-120 360 L0 470 L60 380 L110 430 L170 350 L230 430 L290 370 L350 450 L430 360 L520 440 L620 380 L750 470 V560 H-400 Z" fill="#C9D6F2"/><path d="M60 380 L45 402 L72 400 Z M170 350 L152 375 L186 372 Z M290 370 L276 390 L302 388 Z M-120 360 L-136 382 L-104 380 Z M430 360 L414 382 L446 380 Z" fill="#fff"/>';
      s += '<path d="M-400 500 Q-200 470 0 500 Q90 470 180 500 T350 495 T700 500 V560 H-400 Z" fill="#9FD7A8"/><path d="M-400 530 Q-150 510 0 530 Q100 510 200 530 T350 525 T700 528 V560 H-400 Z" fill="#7CC58A"/>';
      s += [[30, 520], [58, 528], [300, 515], [328, 524], [-40, 522], [390, 520]].map(function (q) { return '<rect x="' + (q[0] - 2) + '" y="' + (q[1] - 4) + '" width="4" height="16" fill="#8A5A2E"/><circle cx="' + q[0] + '" cy="' + (q[1] - 10) + '" r="11" fill="#3E9E63"/>'; }).join('');
      s += '<g class="tw-cloud" fill="#fff" opacity=".8"><ellipse cx="70" cy="110" rx="40" ry="11"/><ellipse cx="290" cy="80" rx="36" ry="10"/></g>';
    } else s += samarkand();
    return s;
  }
  // 🎭 Kayfiyat ramkalari (1 hafta)
  var MOODT = ['', '📚 Imtihon haftasi', '🌙 Ramazon muborak', '🎂 Bugun tug\'ilgan kunim!', '✈️ Sayohatdaman', '⚽ Futbol kayfiyati', '💪 Sport haftasi', '🎓 Bitiruvchi!'];
  var MOODC = [null, ['#3863EE', '#2747B8'], ['#2E9D5B', '#1F7A44'], ['#E03A70', '#A82552'], ['#2BA3B8', '#1D7F90'], ['#2E9D5B', '#1F7A44'], ['#E8833A', '#B85F1F'], ['#8E5BC2', '#6B3F9A']];
  function emo(e, x0, y0, sz, r) { return '<text x="' + x0 + '" y="' + y0 + '" font-size="' + sz + '" text-anchor="middle"' + (r ? ' transform="rotate(' + r + ' ' + x0 + ' ' + y0 + ')"' : '') + '>' + e + '</text>'; }
  function moodSky(mood) { return mood === 2 ? '<rect x="-900" width="2150" height="300" fill="#3A3585" opacity=".55"/><rect x="-900" y="300" width="2150" height="120" fill="#3A3585" opacity=".25"/>' : ''; }
  function moodArt(mood, bg) {
    if (!mood || !MOODT[mood]) return '';
    var c = MOODC[mood], t = MOODT[mood], w = Math.max(150, Math.min(240, tw(t, 13) + 34)), s = '';
    s += '<g><path d="M' + (175 - w / 2 - 12) + ' 62 h' + (w + 24) + ' l-10 13 l10 13 h-' + (w + 24) + ' l10 -13 z" fill="' + c[1] + '" stroke="' + INK + '" stroke-width="1.5"/><rect x="' + (175 - w / 2) + '" y="56" width="' + w + '" height="30" rx="8" fill="' + c[0] + '" stroke="' + INK + '" stroke-width="2"/>' + txt(t, 175, 76, 13, '#fff', 'middle', 800) + '</g>';
    var bk = function (x0, y0, ww, cc) { return '<rect x="' + x0 + '" y="' + y0 + '" width="' + ww + '" height="9" rx="2" fill="' + cc + '" stroke="' + INK + '" stroke-width="1.3"/>'; };
    if (mood === 1) s += bk(20, 522, 52, '#E03A70') + bk(24, 513, 46, '#2E9D5B') + bk(18, 504, 54, '#FFC93C') + bk(26, 495, 40, '#8E5BC2') + bk(282, 522, 50, '#3863EE') + bk(286, 513, 44, '#E8833A') +
      '<g transform="rotate(8 300 440)"><rect x="276" y="420" width="46" height="40" fill="#FFF59D" stroke="' + INK + '" stroke-width="1.3"/>' + txt('A+', 299, 446, 16, '#E03A70', 'middle', 800) + '</g>' + emo('✏️', 34, 460, 20, -20) + emo('📐', 34, 200, 18) + emo('🎓', 318, 190, 20);
    if (mood === 2) {
      var r = seeded(11); for (var i = 0; i < 24; i++) s += '<circle class="tw-tw" cx="' + (r() * 350).toFixed(0) + '" cy="' + (20 + r() * 200).toFixed(0) + '" r="1.4" fill="#fff"/>';
      if (bg !== 1) s += '<circle cx="300" cy="120" r="20" fill="#FFE7A0"/><circle cx="310" cy="113" r="18" fill="#5A4E8E"/>';
      [40, 78, 272, 310].forEach(function (x0) { var y0 = 262; s += '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + (y0 + 18) + '" stroke="' + INK + '"/><path d="M' + (x0 - 7) + ' ' + (y0 + 18) + ' h14 l-2 4 l3 14 l-6 6 h-4 l-6 -6 l3 -14 z" fill="#E9B949" stroke="' + INK + '" stroke-width="1.2"/><rect x="' + (x0 - 3) + '" y="' + (y0 + 24) + '" width="6" height="9" rx="2" fill="#FFF3C4"/><circle class="tw-sun" cx="' + x0 + '" cy="' + (y0 + 29) + '" r="10" fill="#FFE7A0" opacity=".45"/>'; });
      s += emo('📿', 34, 515, 20) + emo('🕌', 312, 522, 24);
    }
    if (mood === 3) {
      [[24, 180, '#E03A70'], [44, 160, '#FFC93C'], [306, 170, '#3863EE'], [326, 190, '#2E9D5B']].forEach(function (b, i) { s += '<path d="M' + b[0] + ' ' + (b[1] + 20) + ' q6 30 ' + (i < 2 ? 16 : -16) + ' 62" stroke="' + INK + '" stroke-width="1" fill="none"/><g class="tw-bob"><ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="14" ry="18" fill="' + b[2] + '" stroke="' + INK + '" stroke-width="1.4"/></g>'; });
      s += '<rect x="278" y="502" width="54" height="22" rx="4" fill="#FFD1E0" stroke="' + INK + '" stroke-width="1.4"/><rect x="284" y="488" width="42" height="16" rx="4" fill="#fff" stroke="' + INK + '" stroke-width="1.4"/><rect x="303" y="476" width="4" height="12" fill="#3863EE"/><path class="tw-tw" d="M305 468 q4 4 0 8 q-4 -4 0 -8" fill="#FFC93C"/>' + emo('🎁', 40, 522, 22);
      var C = ['#E03A70', '#3863EE', '#FFC93C', '#2E9D5B', '#8E5BC2']; for (var j = 0; j < 26; j++) { var x0 = (j * 71) % 350, y0 = 100 + (j * 47) % 420; if (x0 > 80 && x0 < 270 && y0 > 240) continue; s += '<rect x="' + x0 + '" y="' + y0 + '" width="6" height="3" rx="1" fill="' + C[j % 5] + '" transform="rotate(' + (j * 37) % 180 + ' ' + x0 + ' ' + y0 + ')"/>'; }
    }
    if (mood === 4) s += '<path d="M10 150 q80 -50 170 -10" stroke="#fff" stroke-width="3" stroke-dasharray="6 6" fill="none" opacity=".9"/>' + emo('✈️', 190, 148, 26, 10) +
      '<rect x="282" y="490" width="44" height="34" rx="6" fill="#E8833A" stroke="' + INK + '" stroke-width="1.5"/><rect x="296" y="482" width="16" height="9" rx="3" fill="none" stroke="' + INK + '" stroke-width="2"/>' + emo('📍', 36, 470, 22) + emo('🗺️', 34, 522, 22, -8) + emo('🧭', 316, 200, 18);
    if (mood === 5) s += emo('⚽', 40, 520, 26) + emo('🥅', 306, 522, 30) + emo('🏆', 34, 200, 20) + emo('⚽', 318, 190, 16, 20) + '<path d="M0 548 H350" stroke="#2E9D5B" stroke-width="8" opacity=".5"/>';
    if (mood === 6) s += emo('🏋️', 40, 522, 26) + emo('🏃', 310, 520, 26) + emo('💪', 34, 200, 20) + emo('🥇', 318, 190, 18);
    if (mood === 7) s += emo('🎓', 40, 520, 26) + emo('📜', 310, 520, 24) + emo('🎓', 70, 170, 16, -20) + emo('🎓', 290, 160, 16, 20) + emo('⭐', 30, 220, 16) + emo('⭐', 322, 230, 16);
    return s;
  }
  // 🏮 Chiroqlar: 20 ta joy (ikki yon arqon + ayvon chetlari)
  var LAMPC = ['#E03A70', '#3863EE', '#2E9D5B', '#E8833A', '#8E5BC2', '#2BA3B8', '#FFC93C'];
  var SLOTS = (function () {
    var out = [];
    function rope(x0, y0, x1, y1, cx, cy, n, t0, t1) { for (var j = 0; j < n; j++) { var t = t0 + (t1 - t0) * j / (n - 1); out.push([(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1 + 9]); } }
    rope(22, 262, 78, 522, 20, 430, 7, .3, .96); rope(328, 262, 272, 522, 330, 430, 7, .3, .96); rope(18, 262, 92, 262, 55, 292, 3, .2, .8); rope(258, 262, 332, 262, 295, 292, 3, .2, .8);
    return out;
  })();
  function lampsArt(L, sel, interactive) {
    if (!L || !L.length) return '';
    var s = '<path d="M22 262 Q20 430 78 522" stroke="#6A4A2E" stroke-width="1.4" fill="none"/><path d="M328 262 Q330 430 272 522" stroke="#6A4A2E" stroke-width="1.4" fill="none"/>';
    if (L.length > 14) s += '<path d="M18 262 Q55 292 92 262" stroke="#6A4A2E" stroke-width="1.4" fill="none"/><path d="M258 262 Q295 292 332 262" stroke="#6A4A2E" stroke-width="1.4" fill="none"/>';
    var order = [0, 7, 1, 8, 2, 9, 3, 10, 4, 11, 5, 12, 6, 13, 14, 17, 15, 18, 16, 19];
    L.slice(0, 20).forEach(function (l, i) {
      var p = SLOTS[order[i]], x0 = +p[0].toFixed(1), y0 = +p[1].toFixed(1), c = LAMPC[(l.color || 0) % 7], on = sel === i;
      s += '<g class="tw-lamp" style="animation-delay:' + (-i * .37).toFixed(2) + 's"' + (interactive ? ' data-act="kLamp" data-i="' + i + '"' : '') + '>' +
        (interactive ? '<circle cx="' + x0 + '" cy="' + (y0 + 6) + '" r="14" fill="transparent"/>' : '') +
        '<line x1="' + x0 + '" y1="' + (y0 - 9) + '" x2="' + x0 + '" y2="' + (y0 - 3) + '" stroke="' + INK + '" stroke-width="1"/>' +
        '<circle class="tw-glow2" cx="' + x0 + '" cy="' + (y0 + 6) + '" r="' + (on ? 15 : 11) + '" fill="' + c + '" opacity=".5"/>' +
        '<rect x="' + (x0 - 4) + '" y="' + (y0 - 4) + '" width="8" height="3" rx="1" fill="' + GOLDD + '" stroke="' + INK + '" stroke-width=".8"/>' +
        '<ellipse cx="' + x0 + '" cy="' + (y0 + 6) + '" rx="6" ry="8" fill="' + c + '" stroke="' + INK + '" stroke-width="1.2"/>' +
        '<path d="M' + (x0 - 3) + ' ' + (y0 + 1) + ' q3 5 0 10 M' + (x0 + 3) + ' ' + (y0 + 1) + ' q-3 5 0 10" stroke="#fff" stroke-width=".9" fill="none" opacity=".55"/>' +
        '<rect x="' + (x0 - 3) + '" y="' + (y0 + 13) + '" width="6" height="2.5" rx="1" fill="' + GOLDD + '" stroke="' + INK + '" stroke-width=".8"/><line x1="' + x0 + '" y1="' + (y0 + 16) + '" x2="' + x0 + '" y2="' + (y0 + 21) + '" stroke="' + c + '" stroke-width="1.6"/>' +
        (on ? '<circle cx="' + x0 + '" cy="' + (y0 + 6) + '" r="11" fill="none" stroke="#fff" stroke-width="2"/>' : '') + '</g>';
    });
    if (sel != null && L[sel]) {
      var q = SLOTS[order[sel]], l = L[sel], msg = short(l.msg, 30), nm = '🏮 ' + short(l.name, 16), bw = Math.max(tw(msg, 11), tw(nm, 11)) + 22;
      var right = q[0] < 175, bx = right ? q[0] + 14 : q[0] - 14 - bw, by = Math.max(70, Math.min(500, q[1] - 6));
      s += '<g data-act="kLamp" data-i="' + sel + '"><rect x="' + bx + '" y="' + (by + 3) + '" width="' + bw + '" height="44" rx="12" fill="' + GOLDD + '"/><rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="44" rx="12" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
        txt(nm, bx + 11, by + 17, 11, INK, null, 800) + txt(msg, bx + 11, by + 34, 11, INK, null, 600) + '</g>';
    }
    return s;
  }
  // 🏅 Yutuq-bezaklar: qirollik TEPASIGA osilgan medallar (NFT uslubida), ustiga bosiladi
  var BADGE_EMO = { first100: '🥇', firstTower: '🏛️', crown1: '👑', crown3: '💎', played5: '🎯', played15: '🎓', friends3: '⭐', friends10: '🌟', master: '🏆' };
  var BADGE_RARE = { first100: '#7FE3F2', firstTower: '#CD7F32', crown1: '#F5C542', crown3: '#F5C542', played5: '#C6CCD4', played15: '#F5C542', friends3: '#CD7F32', friends10: '#F5C542', master: '#B06BFF' };
  function badgesArt(badges, tap) {
    if (!badges || !badges.length) return '';
    var b = badges.slice(0, 5).filter(function (x) { return BADGE_EMO[x]; }), n = b.length; if (!n) return '';
    var sp = 42, x0 = 175 - (n - 1) * sp / 2, xr = x0 + (n - 1) * sp, s = '';
    // tepada ip (garland)
    s += '<path d="M' + (x0 - 16) + ' 96 Q175 108 ' + (xr + 16) + ' 96" fill="none" stroke="' + INK + '" stroke-width="1.6" opacity=".55"/>';
    for (var i = 0; i < n; i++) {
      var cx = +(x0 + i * sp).toFixed(1), e = BADGE_EMO[b[i]], rc = BADGE_RARE[b[i]] || GOLD, hy = 100 + Math.abs(cx - 175) * 0.03;
      s += '<g class="tw-badge" style="animation-delay:' + (-i * .3).toFixed(2) + 's"' + (tap ? ' data-act="twBadge" data-id="' + b[i] + '" style="cursor:pointer"' : '') + '>' +
        (tap ? '<circle cx="' + cx + '" cy="' + (hy + 16) + '" r="17" fill="transparent"/>' : '') +
        '<line x1="' + cx + '" y1="' + hy + '" x2="' + cx + '" y2="' + (hy + 6) + '" stroke="' + INK + '" stroke-width="1.6" opacity=".55"/>' +
        '<circle cx="' + cx + '" cy="' + (hy + 16) + '" r="13.5" fill="' + rc + '" stroke="' + INK + '" stroke-width="2"/>' +
        '<circle cx="' + cx + '" cy="' + (hy + 16) + '" r="9.5" fill="#1b2029"/>' +
        '<path d="M' + (cx - 9) + ' ' + (hy + 11) + ' A13.5 13.5 0 0 1 ' + (cx + 9) + ' ' + (hy + 11) + '" fill="none" stroke="#fff" stroke-width="2.5" opacity=".35" stroke-linecap="round"/>' +
        '<text x="' + cx + '" y="' + (hy + 21) + '" text-anchor="middle" font-size="14">' + e + '</text></g>';
    }
    return s;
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
    var TH = theme(m.lvl != null ? m.lvl : (m.tex || 0), id), BG = BGC[m.bg || 0] || BGC[0];
    var s = '<svg class="tw-svg" viewBox="0 0 350 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Toj qirolligi">' +
      '<defs><linearGradient id="' + id + 'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + BG[0] + '"/><stop offset=".55" stop-color="' + BG[1] + '"/><stop offset="1" stop-color="' + BG[2] + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3C4"/><stop offset="1" stop-color="#FFCF6E"/></linearGradient>' +
      '<linearGradient id="' + id + 'sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFDF6"/><stop offset=".7" stop-color="#FFF6E2"/><stop offset="1" stop-color="#F3E2BF"/></linearGradient>' +
      '<clipPath id="' + id + 'cc" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>' +
      (TH.defs || '') + '<radialGradient id="' + id + 'sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE7A0" stop-opacity=".95"/><stop offset="1" stop-color="#FFE3A3" stop-opacity="0"/></radialGradient></defs>' +
      '<rect x="-900" width="2150" height="560" fill="url(#' + id + 'bg)"/>' + moodSky(m.mood || 0) + bgArt(m.bg || 0) +
      '<circle class="tw-sun" cx="175" cy="150" r="140" fill="url(#' + id + 'sun)"/>';
    var rays = '';
    for (var a = 180; a <= 360; a += 12) { var rad = a * Math.PI / 180; rays += '<line x1="175" y1="150" x2="' + (175 + 260 * Math.cos(rad)).toFixed(0) + '" y2="' + (150 + 260 * Math.sin(rad)).toFixed(0) + '" stroke="' + GOLD + '" stroke-width="1.5" opacity=".3"/>'; }
    s += '<g class="tw-rays"' + ((m.bg === 1 || m.mood === 2) ? ' opacity=".3"' : '') + '>' + rays + '</g>' + sparkle(28, 64, 10, 'tw-tw') + sparkle(322, 52, 8, 'tw-tw tw-d1') + sparkle(318, 352, 6, 'tw-tw tw-d2') + sparkle(30, 440, 6, 'tw-tw tw-d1');
    [[60, 250, 0], [300, 230, 1.3], [40, 360, 2.4], [312, 470, 0.7], [80, 520, 3.1], [290, 140, 1.9]].forEach(function (q) { s += '<circle class="tw-rise" style="animation-delay:' + q[2] + 's" cx="' + q[0] + '" cy="' + q[1] + '" r="2.5" fill="' + GOLD + '"/>'; });
    // poydevor + tana
    s += '<ellipse cx="175" cy="551" rx="132" ry="7" fill="' + INK + '" opacity=".12"/>' +
      '<rect x="66" y="532" width="218" height="12" rx="3" fill="' + TH.stair + '" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<rect x="84" y="520" width="182" height="12" rx="3" fill="' + TH.stair + '" stroke="' + INK + '" stroke-width="2.5"/>' +
      (TH.cols ? TH.cols(84) + TH.cols(255) : '') +
      '<rect x="95" y="298" width="160" height="222" fill="' + TH.body + '" stroke="' + INK + '" stroke-width="2.5"/>' + TH.over +
      '<rect x="96.5" y="299" width="8" height="220" fill="' + TH.pilL + '"/><rect x="245.5" y="299" width="8" height="220" fill="' + TH.pilR + '"/>';
    // qavatlar (yuqoridan pastga: total-1 … 0)
    var nf = total, fh = 218 / nf, d = Math.min(20, fh - 1), selTop = null, selList = null, selS = null;
    for (var k = 0; k < nf; k++) {
      var sc = total - 1 - k, top = 300 + k * fh, list = floors[sc] || [], lit = list.length > 0, on = m.sel === sc && lit, wy = top + 2, wh = fh - 4.5, cy = wy + wh / 2;
      s += '<g' + (o.interactive && lit ? ' data-act="kFloor" data-s="' + sc + '" style="cursor:pointer"' : '') + '>';
      if (o.interactive && lit) s += '<rect x="95" y="' + top + '" width="160" height="' + fh + '" fill="transparent"/>';
      if (on) s += '<rect x="121" y="' + (wy - 2.5) + '" width="131" height="' + (wh + 5) + '" rx="' + ((wh + 5) / 2) + '" fill="' + GOLD + '" opacity=".5"/>';
      s += '<rect x="108" y="' + (cy - 7.5) + '" width="15" height="15" rx="4" fill="' + (lit ? GOLD : TH.plq) + '" stroke="' + INK + '" stroke-width="1.5"/>' + txt(sc, 115.5, (cy + 3.8).toFixed(1), 10, lit ? INK : '#A99A80', 'middle', 800) +
        '<rect x="127" y="' + wy + '" width="117" height="' + wh + '" rx="' + (wh / 2) + '" fill="' + (lit ? 'url(#' + id + 'lit)' : TH.dim) + '" stroke="' + (on ? GOLDD : INK) + '" stroke-width="' + (on ? 2.5 : 1.5) + '"/>' +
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
    s += '<path d="M44 262 L306 262 L255 300 L95 300 Z" fill="' + TH.stone + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' + TH.corbelOver +
      '<path d="M84 272 L266 272" stroke="' + TH.trim + '" stroke-width="3"/><path d="M104 288 L246 288" stroke="' + TH.trim + '" stroke-width="2" opacity=".7"/>' +
      '<rect x="16" y="246" width="318" height="16" rx="4" fill="' + TH.stone + '" stroke="' + INK + '" stroke-width="2.5"/>' + TH.slabOver +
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
    s += badgesArt(m.badges, o.interactive || o.lampsTap) + moodArt(m.mood || 0, m.bg || 0) + lampsArt(m.lamps, m.selLamp, o.interactive || o.lampsTap);
    if (m.lamps && m.lamps.length) s += '<rect x="' + (338 - tw('🏮 ' + (m.lampsN || m.lamps.length), 11) - 14) + '" y="36" width="' + (tw('🏮 ' + (m.lampsN || m.lamps.length), 11) + 14) + '" height="19" rx="9.5" fill="#E03A70"/>' + txt('🏮 ' + (m.lampsN || m.lamps.length), 338 - (tw('🏮 ' + (m.lampsN || m.lamps.length), 11) + 14) / 2, 49.5, 11, '#fff', 'middle', 800);
    return s + '</svg>';
  }

  // Storis rasmi: 1080×1920
  function story(m, t) {
    t = t || {};
    var inner = tower(m, { stats: false, idp: 'st', photos: false }).replace('<svg class="tw-svg" viewBox="0 0 350 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Toj qirolligi">', '<svg x="85" y="360" width="910" height="1456" viewBox="0 0 350 560">');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">' +
      '<defs><linearGradient id="sbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (BGC[m.bg || 0] || BGC[0])[0] + '"/><stop offset="1" stop-color="' + (BGC[m.bg || 0] || BGC[0])[2] + '"/></linearGradient></defs>' +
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
  window.TojTower = { bgc: BGC, svg: tower, story: story, toJpeg: toJpeg, lvlOf: lvlOf, lvlNames: LVLN, lvlTh: LVLTH };
})();
