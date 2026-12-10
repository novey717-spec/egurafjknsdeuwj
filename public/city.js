// 🏰 Qirollik: do'stlar = uychalar (ballga qarab), markazda eng yaxshi bilgan, tepada chiroqlar yoyi
// window.TojCity.mount(el, model)  model = { players:[{name,photo,score,total,me}], lamps:[{name,msg,color}], meLabel }
(function () {
  'use strict';
  var PHI = 35 * Math.PI / 180, CP = Math.cos(PHI), SP = Math.sin(PHI), GAP = 1.12, HW = 0.33, LX = -0.5, LZ = -0.87;
  var AV = ['#ff5e7a', '#4aa8ff', '#2bc2a0', '#b06bff', '#ffb020', '#ff8a3d', '#5a6fe0', '#2bb6c0'];
  var LCOL = ['#E03A70', '#3863EE', '#2E9D5B', '#E8833A', '#8E5BC2', '#2BA3B8', '#FFC93C'];
  var TIER = ['Chodir', 'Kulba', 'Uy', 'Hovli', 'Imorat', "Qo'rg'on", "Ko'shk", 'Saroy', 'Oltin saroy', 'Qirol saroyi'];
  var ROOF = ['#9c7b55', '#b0744a', '#c4593a', '#c4593a', '#2a9d8f', '#2a9d8f', '#2bb6c0', '#2bb6c0', '#2bb6c0', '#2bb6c0'];
  var SEG = 74;
  // ❄️ Qor rejimi (model.snow): qor bilan qoplangan maydon, yog'ayotgan qor, muzlagan ariq, rangi almashadigan
  // girlyanda chiroqlari, archalar va mushaklar. Har qirollik o'zinikini ko'rsatadi (this.fest) — egasi yoqqan bo'lsa.
  // chiroq rangi vaqt o'tishi bilan kamalak bo'ylab aylanadi (har chiroq o'z fazasida)
  var HUES = []; for (var hi = 0; hi < 24; hi++) HUES.push('hsl(' + hi * 15 + ',100%,64%)'); // tayyor ranglar (har kadrda satr yasamaslik uchun)
  function bulbCol(now, k) { return HUES[Math.floor(((k * 67 + now * 0.07) % 360) / 15) % 24]; }
  var SNOW_TOP = '#e3ebf6', SNOW_IN = '#f7fafe';
  function T(s) { try { return window.__tojTr ? window.__tojTr(s) : s; } catch (e) { return s; } }

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, Math.round((n >> 16) * f))), g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f))), b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function hash(s) { s = String(s || ''); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Ismning bosh harfi: bezatilgan shriftlar (𝖘 → S), emoji/surrogat juftlari, ko'rinmas belgilar
  // ko'rinmas belgilarsiz ism (bo'sh bo'lsa — '?'); max — qisqartirish
  function clean(name, max) {
    var s = String(name == null ? '' : name);
    s = s.replace(/[\u0000-\u001f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g, '').replace(/\s+/g, ' ').trim();
    if (!s) return '?';
    var ch = Array.from ? Array.from(s) : s.split('');
    return max && ch.length > max ? ch.slice(0, max - 1).join('') + '…' : s;
  }
  function ini(name) {
    var s = String(name == null ? '' : name);
    try { s = s.normalize('NFKC'); } catch (e) {}
    s = s.replace(/[\u0000-\u001f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g, '').trim();
    var ch = Array.from ? Array.from(s) : s.split('');
    for (var i = 0; i < ch.length; i++) { if (/[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0600-\u06ff0-9]/.test(ch[i])) return ch[i].toUpperCase(); }
    return ch.length ? ch[0] : '?';
  }
  function sc10(p) { var t = p.total || 10; return Math.max(0, Math.min(10, Math.round((p.score || 0) * 10 / t))); }
  var TIERS = [null,
    { h: 0.30, wall: '#a98c66', roof: '#8a6a48' },
    { h: 0.36, wall: '#b79b72', roof: '#9c7b55' },
    { h: 0.42, wall: '#cdb088', roof: '#b0744a' },
    { h: 0.50, wall: '#dcc097', roof: '#c4593a' },
    { h: 0.58, wall: '#dcc097', roof: '#2a9d8f' },
    { h: 0.66, wall: '#e6cf9f', roof: '#2a9d8f', dome: 1 },
    { h: 0.74, wall: '#e6cf9f', roof: '#2bb6c0', dome: 1, band: 1 },
    { h: 0.84, wall: '#efdcb0', roof: '#3f6fb0', dome: 1, band: 1 },
    { h: 0.94, wall: '#efdcb0', roof: '#3f6fb0', dome: 1, band: 1, flag: 1 },
    { h: 1.08, wall: '#e8b73a', roof: '#2bb6c0', dome: 1, band: 1, flag: 1, crown: 1, w: 0.37 }];
  function tier(sc) { return TIERS[Math.max(1, Math.min(10, sc))]; }
  var IMGS = {};
  function img(url) {
    if (!url) return null;
    var im = IMGS[url];
    if (!im) { im = new Image(); im.onerror = function () { im.bad = true; }; im.src = url; IMGS[url] = im; }
    return im.complete && !im.bad && im.naturalWidth ? im : null;
  }
  function ringCells(r) {
    if (!r) return [[0, 0]];
    var out = [], x, z;
    for (x = -r; x <= r; x++) out.push([x, r]);          // old tomon
    for (z = r - 1; z >= -r; z--) out.push([r, z]);
    for (x = r - 1; x >= -r; x--) out.push([x, -r]);
    for (z = -r + 1; z <= r - 1; z++) out.push([-r, z]);
    return out;
  }

  function hull(P) {
    P = P.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    var cr = function (o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }, lo = [], up = [], i;
    for (i = 0; i < P.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], P[i]) <= 0) lo.pop(); lo.push(P[i]); }
    for (i = P.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], P[i]) <= 0) up.pop(); up.push(P[i]); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function inPoly(H, x, y) {
    var s = 0;
    for (var i = 0; i < H.length; i++) { var a = H[i], b = H[(i + 1) % H.length], c = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x); if (c === 0) continue; if (!s) s = c > 0 ? 1 : -1; else if ((c > 0 ? 1 : -1) !== s) return false; }
    return true;
  }
  // 🚀 Sprite kesh: gradientli qismlar bir marta chiziladi, keyin faqat drawImage (telefonda tez)
  var SPR = {}, SPRN = 0;
  function sprite(key, w, h, dpr, draw) {
    var s = SPR[key]; if (s) return s;
    if (++SPRN > 300) { SPR = {}; SPRN = 1; }
    var cv = document.createElement('canvas'); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
    var x = cv.getContext('2d'); x.scale(dpr, dpr); draw(x);
    return (SPR[key] = { cv: cv, w: w, h: h });
  }
  // 🌍 Yer darajalari (egasining do'stlari soniga qarab): 0,1,5,10,20 klassik · 25,30,35,40 neon
  var LAND_TH = [0, 1, 5, 10, 20, 25, 30, 35, 40];
  var LAND = (function () {
    var g = { top: '#5e9c47', inner: '#69a94f', side: '#8a5f3a', rock: '#5b4130', grass: '#4f8a3c', road: 'rgba(222,200,150,.78)', plaza: 'rgba(222,200,150,.88)' };
    function m(o) { var r = {}, k; for (k in g) r[k] = g[k]; for (k in o) r[k] = o[k]; return r; }
    var cl = { flowers: 1, paved: 1, water: 1 };
    return [
      m({ top: '#b98d5c', inner: '#c79e6c', side: '#9a6f45', grass: null, road: 'rgba(110,78,45,.5)', plaza: 'rgba(150,110,70,.55)', cracks: 1, dry: 1, thin: 1 }),
      m({ flowers: 1 }),
      m(cl),
      m({ flowers: 1, paved: 1, water: 1, side: '#2f74b8', grass: null, tile: 1, marble: 1, cypress: 1 }),
      m({ flowers: 1, paved: 1, water: 1, side: '#d9a82e', grass: null, gold: 1, marble: 1, cypress: 1, sun: 1, clouds: 1 }),
      { neon: 1, roofN: '#1a8fa3', acc: '#22d3ee', acc2: '#3b82f6', top: '#10142f', inner: '#141a3c', side: '#232a63', rock: '#14173a' },
      { neon: 1, roofN: '#a3269c', acc: '#ff3df2', acc2: '#22d3ee', top: '#150f33', inner: '#1a1340', side: '#2a1f5e', rock: '#160f33', holo: 1 },
      { neon: 1, roofN: '#5a45b8', acc: '#8b6cff', acc2: '#22d3ee', top: '#120f33', inner: '#17133e', side: '#261f66', rock: '#120f30', holo: 1, thrust: 1, rocks: 1 },
      { neon: 1, roofN: '#1a8fa3', acc: '#22d3ee', acc2: '#ff3df2', top: '#0f1330', inner: '#131a3e', side: '#202a66', rock: '#10132f', holo: 1, thrust: 1, rocks: 1, orbit: 1, aurora: 1, beacon: 1 }
    ];
  })();
  function landOf(f) { var L = 0; for (var i = 0; i < LAND_TH.length; i++) if ((f || 0) >= LAND_TH[i]) L = i; return L; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var ALL = [];
  function City(el) {
    var self = this;
    this.el = el; this.theta = 0.6; this.auto = true; this.drag = null; this.vel = 0; this.resumeT = 0;
    this.zoom = 1; this.panY = 0; this.ptrs = {}; this.pinch = null; this.lastTap = 0; this.off = 0; this.openLamp = null; this.openT = 0; this.card = null; this.items = []; this.hits = []; this.lhits = [];
    el.innerHTML = '<canvas class="cy-cv"></canvas><canvas class="cy-gl"></canvas><div class="cy-bub"></div><div class="cy-card"></div><div class="cy-zm"><button type="button" data-z="1" aria-label="' + T('Yaqinlashtirish') + '">+</button><button type="button" data-z="-1" aria-label="' + T('Uzoqlashtirish') + '">−</button></div><div class="cy-hint">' + T('👆 aylantiring · uychani bosing · 🔍 yaqinlashtiring') + '</div>';
    this.cv = el.firstChild; this.x = this.cv.getContext('2d'); this.gl = el.querySelector('.cy-gl'); this.gx = this.gl.getContext('2d');
    this.bub = el.querySelector('.cy-bub'); this.cardEl = el.querySelector('.cy-card'); this.hintEl = el.querySelector('.cy-hint');
    var cv = this.cv;
    el.querySelector('.cy-zm').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      self.setZoom(self.zoom * (b.getAttribute('data-z') === '1' ? 1.45 : 1 / 1.45));
    });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); self.setZoom(self.zoom * Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
    cv.addEventListener('pointerdown', function (e) {
      self.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(self.ptrs);
      if (ids.length === 2) {
        var p1 = self.ptrs[ids[0]], p2 = self.ptrs[ids[1]];
        self.pinch = { d: Math.hypot(p1.x - p2.x, p1.y - p2.y) || 1, z: self.zoom }; self.drag = null; self.auto = false;
        try { cv.setPointerCapture(e.pointerId); } catch (er) {}
        return;
      }
      var r = el.getBoundingClientRect(), my = e.clientY - r.top;
      self.drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: 0, zone: (self.lamps.length && my < self.garBottom) ? 'g' : 'c' };
      if (self.drag.zone === 'c') { self.auto = false; self.vel = 0; }
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    });
    cv.addEventListener('pointermove', function (e) {
      if (self.ptrs[e.pointerId]) self.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (self.pinch) {
        var ids = Object.keys(self.ptrs); if (ids.length < 2) return;
        var p1 = self.ptrs[ids[0]], p2 = self.ptrs[ids[1]];
        self.setZoom(self.pinch.z * (Math.hypot(p1.x - p2.x, p1.y - p2.y) / self.pinch.d)); return;
      }
      var d = self.drag; if (!d) return;
      if (d.zone === 'c' && self.zoom > 1.02) { self.panY += e.clientY - (d.ly == null ? d.y : d.ly); d.ly = e.clientY; }
      var dx = e.clientX - d.last; d.last = e.clientX; d.moved += Math.abs(dx) + Math.abs(e.clientY - d.y) * 0;
      if (d.zone === 'g') { if (self.lampScroll) self.off -= dx; }
      else { self.theta -= dx * 0.012; self.vel = -dx * 0.012; }
    });
    var up = function (e) {
      delete self.ptrs[e.pointerId];
      if (self.pinch) { if (Object.keys(self.ptrs).length < 2) { self.pinch = null; self.resumeT = performance.now() + 2200; } self.drag = null; return; }
      var d = self.drag; if (!d) return; self.drag = null;
      if (d.moved < 7 && Math.abs(e.clientY - d.y) < 10) {
        var nowT = performance.now();
        if (d.zone === 'c' && nowT - self.lastTap < 300) { self.setZoom(self.zoom > 1.3 ? 1 : 2.2); self.lastTap = 0; }
        else { self.lastTap = nowT; self.tap(e); }
      }
      if (d.zone === 'c') self.resumeT = performance.now() + 2200;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', function (e) { delete self.ptrs[e.pointerId]; self.pinch = null; self.drag = null; self.resumeT = performance.now() + 1500; });
    this.cardEl.addEventListener('click', function () { self.card = null; self.sel = null; self.cardEl.style.display = 'none'; });
    this.cw = el.clientWidth; this.ch = el.clientHeight; this.vis = true;
    if (window.ResizeObserver) { this.ro = new ResizeObserver(function (en) { var r = en[0].contentRect; self.cw = r.width; self.ch = r.height; }); this.ro.observe(el); }
    if (window.IntersectionObserver) { this.io = new IntersectionObserver(function (en) { self.vis = en[0].isIntersecting; }); this.io.observe(el); }
    ALL.push(this);
    start();
  }
  City.prototype.setZoom = function (z) {
    this.zoom = Math.max(1, Math.min(3.2, z));
    if (this.zoom < 1.02) this.panY = 0;
    this.cv.style.touchAction = this.zoom > 1.02 ? 'none' : 'pan-y';
    this.el.classList.toggle('cy-zoomed', this.zoom > 1.02);
  };
  City.prototype.setModel = function (m) {
    m = m || {};
    this.refs = m.refs || 0; this.padX = m.padX || 0; this.fest = !!m.snow; // 🚩 taklif bezaklari; 🤝 yon qirolliklar uchun joy
    var key = JSON.stringify([(m.players || []).map(function (p) { return [p.name, p.score, p.total, !!p.me, p.photo]; }), (m.lamps || []).map(function (l) { return [l.name, l.msg, l.color]; }), m.empty, m.friends]);
    if (key === this.key) return; this.key = key;
    this.landI = landOf(m.friends != null ? m.friends : (m.players || []).length); this.land = LAND[this.landI];
    var P = (m.players || []).slice().sort(function (a, b) { return (b.score / (b.total || 10)) - (a.score / (a.total || 10)) || (a.at || '').localeCompare(b.at || ''); });
    P = P.slice(0, 81);
    var items = [], i = 0, r = 0, cells, j, rank = 0;
    if (!P.length) items.push({ gx: 0, gz: 0, palace: true, p: null });
    while (i < P.length) {
      cells = ringCells(r);
      for (j = 0; j < cells.length && i < P.length; j++, i++) {
        var p = P[i], s = sc10(p);
        items.push({ gx: cells[j][0], gz: cells[j][1], palace: r === 0, p: p, sc: s, t: tier(s), rank: ++rank, col: AV[hash(p.name) % AV.length] });
      }
      if (i < P.length) r++;
    }
    var G = Math.max(2, r);
    // bo'sh kataklarga daraxt (oxirgi halqada)
    var used = {}; items.forEach(function (it) { used[it.gx + ',' + it.gz] = 1; });
    for (var rr = 1; rr <= G; rr++) ringCells(rr).forEach(function (c, k) { if (!used[c[0] + ',' + c[1]] && (k + rr) % 2 === 0) items.push({ gx: c[0], gz: c[1], tree: true }); });
    this.R = G * GAP + 0.92;
    var cR = this.R - 0.26;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { items.push({ x: q[0] * cR, z: q[1] * cR, tree: true, corner: true }); });
    items.forEach(function (it) { if (it.x == null) { it.x = it.gx * GAP; it.z = it.gz * GAP; } });
    this.items = items;
    // bezak nuqtalari (gullar, yoriqlar) — orol o'lchamiga bog'liq, har kadrda bir xil
    var rn = rng(Math.round(this.R * 1000) + 7), RR = this.R - 0.2, deco = [];
    for (var di = 0; di < Math.round(this.R * this.R * 3); di++) {
      var dx = (rn() * 2 - 1) * RR, dz = (rn() * 2 - 1) * RR;
      var ox = Math.abs(((dx / GAP) % 1 + 1.5) % 1 - 0.5), oz = Math.abs(((dz / GAP) % 1 + 1.5) % 1 - 0.5);
      if (ox > 0.4 || oz > 0.4) continue; // ko'chaga tushmasin
      deco.push({ x: dx, z: dz, a: rn() * 6.28, l: 0.12 + rn() * 0.2, c: ['#ff7aa8', '#ffd24a', '#ffffff', '#c58bff'][di % 4] });
    }
    this.deco = deco;
    this.lamps = (m.lamps || []).filter(function (l) { return l && l.msg; });
    this.lampScroll = true;
    this.card = null; this.cardEl.style.display = 'none';
  };
  City.prototype.proj = function (px, py, pz) {
    var c = this.c, s = this.s, x1 = px * c + pz * s, z1 = -px * s + pz * c;
    return { x: this.CX + x1 * this.S, y: this.CY - py * this.S * CP - z1 * this.S * SP, d: z1 };
  };
  City.prototype.bright = function (nx, nz, base) {
    var rx = nx * this.c + nz * this.s, rz = -nx * this.s + nz * this.c;
    return Math.max(0.4, Math.min(1.05, base + 0.34 * (rx * LX + rz * LZ)));
  };
  City.prototype.tap = function (e) {
    var er = this.el ? this.el.getBoundingClientRect() : { left: 0, top: 0 }, lx = e.clientX - er.left, ly = e.clientY - er.top;
    var r = this.cv.getBoundingClientRect(), mx = (e.clientX - r.left) * (this.W / (r.width || this.W)), my = (e.clientY - r.top) * (this.H / (r.height || this.H)), i, h, best = null, bd = 1e9;
    for (i = 0; i < this.lhits.length; i++) { h = this.lhits[i]; if (Math.abs(h.x - lx) < 18 && Math.abs(h.y - ly) < 24) { this.openLamp = h.k; this.openT = performance.now() + 3500; this.card = null; this.cardEl.style.display = 'none'; return; } }
    for (i = 0; i < this.hits.length; i++) {
      h = this.hits[i];
      if (inPoly(h.poly, mx, my) && h.d < bd) { bd = h.d; best = h; } // uyning haqiqiy shakli; eng oldindagisi yutadi
    }
    this.openLamp = null;
    this.sel = best ? best.it : null;
    if (best) { this.card = best.it; this.showCard(best.it); } else { this.card = null; this.cardEl.style.display = 'none'; }
  };
  City.prototype.showCard = function (it) {
    var p = it.p; if (!p) return;
    // rasm yuklanmasa (eskirgan havola) — bosh harf ko'rinib qoladi
    var ph = '<b style="background:' + it.col + '">' + esc(ini(p.name)) + '</b>' + (p.photo ? '<img src="' + esc(p.photo) + '" alt="" onerror="this.remove()">' : '');
    var tot = p.total || 10;
    this.cardEl.innerHTML = '<span class="cy-av">' + ph + '</span><span class="cy-rt"><b>' + esc(clean(p.name, 28)) + (p.me ? ' ' + T('(siz)') : '') + '</b>' +
      '<span class="cy-sc">' + esc(T('✅ ' + (p.score || 0) + '/' + tot + ' topdi · #' + it.rank + '-o\'rin')) + '</span>' +
      '<span class="cy-tr">' + (it.palace ? '👑 ' : '🏠 ') + esc(T(TIER[Math.max(1, it.sc) - 1])) + '</span></span>';
    this.cardEl.style.display = 'flex';
    this.cardT = performance.now() + 6000;
  };

  // ---------- chizish ----------
  City.prototype.poly = function (p, fill, st) {
    var x = this.x; x.beginPath(); x.moveTo(p[0].x, p[0].y); for (var i = 1; i < p.length; i++) x.lineTo(p[i].x, p[i].y); x.closePath(); x.fillStyle = fill; x.fill();
    if (st) { x.strokeStyle = st; x.lineWidth = 1; x.stroke(); }
  };
  function lerp(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
  City.prototype.win = function (w, u0, u1, v0, v1, col) {
    var b0 = lerp(w[0], w[1], u0), b1 = lerp(w[0], w[1], u1), t0 = lerp(w[3], w[2], u0), t1 = lerp(w[3], w[2], u1);
    this.poly([lerp(b0, t0, v0), lerp(b1, t1, v0), lerp(b1, t1, v1), lerp(b0, t0, v1)], col);
  };
  City.prototype.box = function (cx, cz, w, h, wall, base) {
    var self = this, Q = [[-w, -w], [w, -w], [w, w], [-w, w]];
    var B = Q.map(function (q) { return self.proj(cx + q[0], 0, cz + q[1]); }), TQ = Q.map(function (q) { return self.proj(cx + q[0], h, cz + q[1]); });
    var N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    var walls = [0, 1, 2, 3].map(function (i) { var j = (i + 1) % 4; return { p: [B[i], B[j], TQ[j], TQ[i]], n: N[i], d: (B[i].d + B[j].d) / 2 }; }).sort(function (a, b) { return b.d - a.d; });
    walls.forEach(function (wl) { self.poly(wl.p, shade(wall, self.bright(wl.n[0], wl.n[1], base || 0.78))); });
    return { B: B, T: TQ, walls: walls };
  };
  City.prototype.shadow = function (cx, cz, r) {
    var x = this.x, b = this.proj(cx, 0, cz); x.save(); x.globalAlpha = 0.2; x.beginPath(); x.ellipse(b.x, b.y + 2, r * this.S * 1.3, r * this.S * 0.72, 0, 0, 7); x.fillStyle = '#000'; x.fill(); x.restore();
  };
  City.prototype.avatar = function (ax, ay, r, it) {
    var x = this.x, p = it.p, im = p && !this.noPhoto && img(p.photo);
    x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(ax, ay + r); x.lineTo(ax, ay + r + 6); x.stroke();
    x.beginPath(); x.arc(ax, ay, r + 1.8, 0, 7); x.fillStyle = p && p.me ? '#FFC93C' : '#0e1430'; x.fill();
    if (im) { x.save(); x.beginPath(); x.arc(ax, ay, r, 0, 7); x.clip(); x.drawImage(im, ax - r, ay - r, r * 2, r * 2); x.restore(); }
    else {
      x.beginPath(); x.arc(ax, ay, r, 0, 7); x.fillStyle = it.col || '#5a6fe0'; x.fill();
      x.fillStyle = '#fff'; x.font = '700 ' + Math.round(r * 1.15) + 'px Inter,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(ini(p && p.name), ax, ay + 0.5);
    }
  };
  City.prototype.tag = function (cx, cy, t) {
    var x = this.x; x.font = '800 11px Inter,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    var tw = x.measureText(t).width; x.fillStyle = '#FFC93C'; x.beginPath(); if (x.roundRect) x.roundRect(cx - tw / 2 - 7, cy - 8, tw + 14, 16, 8); else x.rect(cx - tw / 2 - 7, cy - 8, tw + 14, 16); x.fill();
    x.fillStyle = '#2a1f05'; x.fillText(t, cx, cy + 0.5);
  };
  // Gumbaz: past asos (baraban) + yumaloq soya (yorug'lik chap-old tomondan, devorlar bilan bir xil)
  City.prototype.dome = function (cx, by, dw, dh, col, drumCol, rimCol) {
    var x = this.x, drH = dw * 0.32, ry = dw * 0.42, top = by - drH, dpr = this.dpr || 1;
    var qw = Math.round(dw * 2) / 2, qh = Math.round(dh * 2) / 2;
    var W = qw * 2 + 4, H = qh + drH + ry * 2 + 6, ox = qw + 2, oy = qh + 3; // sprite ichidagi (cx, top)
    var s = sprite('d|' + col + drumCol + rimCol + '|' + qw + '|' + qh + '|' + dpr, W, H, dpr, function (c) {
      var g = c.createLinearGradient(ox - qw, 0, ox + qw, 0), t = oy, b = oy + drH, r = qw * 0.42;
      g.addColorStop(0, shade(drumCol, 1.04)); g.addColorStop(0.45, shade(drumCol, 0.92)); g.addColorStop(1, shade(drumCol, 0.62));
      c.beginPath(); c.moveTo(ox - qw, t); c.lineTo(ox - qw, b); c.ellipse(ox, b, qw, r, 0, Math.PI, 0, true); c.lineTo(ox + qw, t); c.closePath(); c.fillStyle = g; c.fill();
      var hx = ox - qw * 0.38, hy = t - qh * 0.55;
      g = c.createRadialGradient(hx, hy, qw * 0.08, ox + qw * 0.1, t - qh * 0.3, qw * 1.35);
      g.addColorStop(0, shade(col, 1.45)); g.addColorStop(0.35, shade(col, 1.08)); g.addColorStop(0.75, shade(col, 0.78)); g.addColorStop(1, shade(col, 0.55));
      c.beginPath(); c.moveTo(ox - qw, t);
      c.bezierCurveTo(ox - qw, t - qh * 0.72, ox - qw * 0.5, t - qh * 0.98, ox, t - qh);
      c.bezierCurveTo(ox + qw * 0.5, t - qh * 0.98, ox + qw, t - qh * 0.72, ox + qw, t);
      c.ellipse(ox, t, qw, r, 0, 0, Math.PI, false); c.closePath(); c.fillStyle = g; c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(hx, hy, qw * 0.16, qh * 0.22, -0.5, 0, 7); c.fill();
      c.strokeStyle = rimCol || shade(drumCol, 0.75); c.lineWidth = Math.max(1.2, qw * 0.1);
      c.beginPath(); c.ellipse(ox, t, qw, r, 0, 0, Math.PI, false); c.stroke();
    });
    x.drawImage(s.cv, cx - ox, top - oy, s.w, s.h);
    // aylanadigan detallar (arzon chiziqlar)
    var th = this.theta || 0, k, al, f, zf;
    for (k = 0; k < 6; k++) {
      al = k * Math.PI / 3 + Math.PI / 6 - th; f = Math.cos(al); zf = Math.sin(al);
      if (zf > -0.15) continue;
      var wx = cx + dw * 0.86 * f, ww = Math.max(0.6, dw * 0.13 * -zf), wy = by + ry * -zf * 0.5 - drH * 0.15, wh = drH * 0.62;
      x.fillStyle = 'rgba(40,30,25,' + (0.35 + 0.3 * -zf).toFixed(2) + ')';
      x.beginPath(); x.moveTo(wx - ww, wy); x.lineTo(wx - ww, wy - wh * 0.6); x.quadraticCurveTo(wx, wy - wh * 1.15, wx + ww, wy - wh * 0.6); x.lineTo(wx + ww, wy); x.closePath(); x.fill();
    }
    x.lineWidth = Math.max(1, dw * 0.06);
    for (k = 0; k < 8; k++) {
      al = k * Math.PI / 4 - th; f = Math.cos(al); zf = Math.sin(al);
      if (zf > 0.05) continue;
      x.strokeStyle = 'rgba(0,0,0,' + (0.06 + 0.12 * -zf).toFixed(2) + ')';
      x.beginPath(); x.moveTo(cx + dw * f, top + ry * -zf); x.bezierCurveTo(cx + dw * f, top - dh * 0.5, cx + dw * f * 0.55, top - dh * 0.92, cx, top - dh); x.stroke();
    }
    return top - dh;
  };
  City.prototype.house = function (it) {
    var FEST = this.fest;
    var self = this, t = it.t, w = t.w || HW, h = t.h, x = this.x, L = this.land || LAND[1];
    if (L.neon) { var nt = {}; for (var kk in t) nt[kk] = t[kk]; nt.wall = '#323b86'; nt.roof = t.dome ? L.acc : L.roofN; t = nt; }
    this.shadow(it.x, it.z, w);
    var bx = this.box(it.x, it.z, w, h, t.wall);
    if (t.band) for (var i = 2; i < 4; i++) this.win(bx.walls[i].p, 0, 1, 0.86, 0.97, 'rgba(245,197,66,.9)');
    var wc = L.neon ? L.acc : 'rgba(255,224,150,.9)';
    for (i = 2; i < 4; i++) { this.win(bx.walls[i].p, 0.22, 0.4, 0.35, 0.78, wc); this.win(bx.walls[i].p, 0.6, 0.78, 0.35, 0.78, wc); }
    if (L.neon) this.glow([bx.walls[2].p[3], bx.walls[2].p[2], bx.walls[3].p[2]], L.acc, 1, false);
    var topY;
    if (t.dome) {
      var tc = this.proj(it.x, h, it.z), dw = w * this.S * 0.86, dh = this.S * 0.5;
      this.poly(bx.T, shade(t.wall, 1.06));
      topY = this.dome(tc.x, tc.y, dw, dh, t.roof, t.wall, t.band ? '#e8b73a' : null);
      if (t.crown) {
        var fy = topY, k2 = this.S / 43;
        var gl = x.createRadialGradient(tc.x, fy - 6 * k2, 0, tc.x, fy - 6 * k2, 22 * k2); gl.addColorStop(0, 'rgba(255,214,90,.55)'); gl.addColorStop(1, 'rgba(255,214,90,0)');
        x.fillStyle = gl; x.beginPath(); x.arc(tc.x, fy - 6 * k2, 22 * k2, 0, 7); x.fill();
        x.fillStyle = '#f3d26a'; x.beginPath(); x.moveTo(tc.x - 8 * k2, fy); x.lineTo(tc.x - 5 * k2, fy - 8 * k2); x.lineTo(tc.x - 2.5 * k2, fy - 3.5 * k2); x.lineTo(tc.x, fy - 10 * k2); x.lineTo(tc.x + 2.5 * k2, fy - 3.5 * k2); x.lineTo(tc.x + 5 * k2, fy - 8 * k2); x.lineTo(tc.x + 8 * k2, fy); x.closePath(); x.fill();
        topY = fy - 10 * k2;
      }
    } else {
      var TP = bx.T, apex = this.proj(it.x, h + 0.42, it.z), N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      [0, 1, 2, 3].map(function (i) { var j = (i + 1) % 4; return { t: [TP[i], TP[j], apex], n: N[i], d: (TP[i].d + TP[j].d) / 2 }; })
        .sort(function (a, b) { return b.d - a.d; }).forEach(function (sl) { self.poly(sl.t, shade(t.roof, self.bright(sl.n[0], sl.n[1], 0.9)), 'rgba(0,0,0,.12)'); });
      if (FEST) self.poly([apex, lerp(TP[2], apex, 0.5), lerp(TP[3], apex, 0.5), lerp(TP[0], apex, 0.5)], 'rgba(255,255,255,.95)'); // ❄ qor qopqog'i
      topY = apex.y;
    }
    if (FEST) this.eaves(bx.T, Math.abs(Math.round(it.x * 7 + it.z * 13)));
    if (t.flag) {
      var fp = this.proj(it.x + w, h, it.z + w), fl = this.S * 0.42;
      x.strokeStyle = '#d9c7a0'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(fp.x, fp.y); x.lineTo(fp.x, fp.y - fl); x.stroke();
      this.poly([{ x: fp.x, y: fp.y - fl }, { x: fp.x + fl * 0.6, y: fp.y - fl * 0.82 }, { x: fp.x, y: fp.y - fl * 0.64 }], t.crown ? '#E03A70' : '#3863EE');
    }
    var ax = this.proj(it.x, h, it.z).x;
    if (it.p && it.p.me) this.tag(ax, topY - 12, T('Siz'));
    if (this.sel === it) { x.strokeStyle = '#FFC93C'; x.lineWidth = 2.5; var bb = bx.B; x.beginPath(); x.moveTo(bb[0].x, bb[0].y); for (var q = 1; q < 4; q++) x.lineTo(bb[q].x, bb[q].y); x.closePath(); x.stroke(); }
    var b0 = this.proj(it.x, 0, it.z), pts = bx.B.concat(bx.T), dw2 = w * this.S * 1.05;
    pts.push({ x: ax, y: topY - 4 }, { x: ax - dw2, y: (topY + this.proj(it.x, h, it.z).y) / 2 }, { x: ax + dw2, y: (topY + this.proj(it.x, h, it.z).y) / 2 });
    this.hits.push({ poly: hull(pts), d: b0.d, it: it });
  };
  City.prototype.palace = function (it) {
    var FEST = this.fest;
    var x = this.x, w = 0.46, h = 1.45, L = this.land || LAND[1];
    this.shadow(it.x, it.z, w * 1.1);
    var bx = this.box(it.x, it.z, w, h, L.neon ? '#1d2560' : '#e8b73a', 0.8);
    this.poly(bx.T, L.neon ? '#232c6e' : '#f3d26a');
    if (L.neon) this.glow([bx.walls[2].p[3], bx.walls[2].p[2], bx.walls[3].p[2]], '#F5C542', 1.2, false);
    this.win(bx.walls[3].p, 0.4, 0.6, 0, 0.5, 'rgba(90,60,20,.9)');
    if (FEST) this.eaves(bx.T, 3, true);
    var dc = this.proj(it.x, h, it.z), k = this.S / 43;
    var fy = this.dome(dc.x, dc.y, 19 * k, 40 * k, L.neon ? L.acc : '#2bb6c0', L.neon ? '#1d2560' : '#e8b73a', '#f3d26a') - 2;
    if (FEST) this.strand({ x: dc.x - 19 * k, y: dc.y }, { x: dc.x + 19 * k, y: dc.y }, 8, 10 * k, 5, true); // gumbaz tagidagi girlyanda
    if (!FEST) { x.fillStyle = '#f3d26a'; x.beginPath(); x.moveTo(dc.x - 10, fy); x.lineTo(dc.x - 6, fy - 9); x.lineTo(dc.x - 3, fy - 4); x.lineTo(dc.x, fy - 11); x.lineTo(dc.x + 3, fy - 4); x.lineTo(dc.x + 6, fy - 9); x.lineTo(dc.x + 10, fy); x.closePath(); x.fill(); }
    var p = it.p, ay = fy + 4, r = 0;
    var t = p ? clean(clean(p.name).split(' ')[0], 12) + ' · ' + p.score + '/' + (p.total || 10) + ' 👑' : T('👑 Toj kimga?');
    x.font = '800 12px Inter,system-ui,sans-serif';
    var tw = x.measureText(t).width, ly = fy - 22;
    this.label = { t: t, x: dc.x, y: ly, w: tw }; // yozuv gologramma/orbita ustida chizilsin (scene oxirida)
    var b0 = this.proj(it.x, 0, it.z);
    if (p) { var pp = bx.B.concat(bx.T); pp.push({ x: dc.x, y: ly - 10 }, { x: dc.x - 26, y: ly - 4 }, { x: dc.x + 26, y: ly - 4 }, { x: dc.x - 20 * k, y: dc.y }, { x: dc.x + 20 * k, y: dc.y }); this.hits.push({ poly: hull(pp), d: b0.d - 0.01, it: it }); }
  };
  // 🎄 Girlyanda: ikki nuqta orasida osilgan sim va unga ulangan miltillovchi chiroqlar
  City.prototype.strand = function (a, b, n, sag, seed, halo) {
    var x = this.x, now = this.nowT || 0, i, t, px, py, c, al, r = Math.max(1.7, this.S * 0.06), small = !halo && r < 2.4;
    // sim: bitta egri chiziq (o'rtasi sag ga osilgan)
    if (!small) { x.strokeStyle = 'rgba(18,14,40,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a.x, a.y);
      x.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + sag * 2, b.x, b.y); x.stroke(); }
    for (i = 1; i <= n; i++) {
      t = i / (n + 1); px = a.x + (b.x - a.x) * t; py = a.y + (b.y - a.y) * t + sag * 4 * t * (1 - t) + r * 0.6;
      c = bulbCol(now, seed * 3 + i);
      al = 0.55 + 0.45 * Math.sin(now / 260 + seed * 1.3 + i * 1.7);
      if (halo) { x.globalAlpha = al * 0.3; x.fillStyle = c; x.beginPath(); x.arc(px, py, r * 3, 0, 7); x.fill(); }
      x.fillStyle = c;
      if (small) { if (al > 0.3) x.fillRect(px - r, py - r, r * 2, r * 2); } // katta qirolliklarda mayda chiroqlar — arzon chizish (o'chib-yonadi)
      else { x.globalAlpha = al; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    }
    x.globalAlpha = 1;
  };
  City.prototype.eaves = function (T, seed, halo) { // uy tomining old ikki qirrasi bo'ylab girlyanda
    var sag = this.S * 0.06, a = T[2], c = T[3], b = T[0];
    this.strand(a, c, Math.max(2, Math.min(6, Math.round(Math.hypot(c.x - a.x, c.y - a.y) / (this.S * 0.18)))), sag, seed, halo);
    this.strand(c, b, Math.max(2, Math.min(6, Math.round(Math.hypot(b.x - c.x, b.y - c.y) / (this.S * 0.18)))), sag, seed + 2, halo);
  };
  // 🎄 Archa: uchta qavat, yulduz va chiroqlar (neon davrdagi chiroq ustunlari o'rniga)
  City.prototype.fir = function (b, k, it) {
    var x = this.x, now = this.nowT || 0, i, sd = Math.abs(Math.round(it.x * 7 + it.z * 13)), sr = 4 * k, sy = b.y - 43 * k, sp = [];
    x.save(); x.globalAlpha = 0.2; x.beginPath(); x.ellipse(b.x, b.y + 2, 8 * k, 4 * k, 0, 0, 7); x.fillStyle = '#000'; x.fill(); x.restore();
    x.fillStyle = '#6e4a28'; x.fillRect(b.x - 1.4 * k, b.y - 6 * k, 2.8 * k, 7 * k);
    [[10, -6, -24, '#1d6b44'], [8, -14, -32, '#24804f'], [5.5, -22, -40, '#2f9a5f']].forEach(function (t) {
      x.fillStyle = t[3]; x.beginPath(); x.moveTo(b.x - t[0] * k, b.y + t[1] * k); x.lineTo(b.x + t[0] * k, b.y + t[1] * k); x.lineTo(b.x, b.y + t[2] * k); x.closePath(); x.fill();
    });
    for (i = 0; i < 10; i++) { var ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? sr * 0.45 : sr; sp.push({ x: b.x + Math.cos(ang) * rr, y: sy + Math.sin(ang) * rr }); }
    this.glow(sp, '#ffe27a', 1, true);
    x.fillStyle = '#ffd43b'; x.beginPath(); sp.forEach(function (p, j) { if (j) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); }); x.closePath(); x.fill();
    var bulbs = [[-5, -9], [4.5, -10], [-3, -18], [3, -20], [0, -30], [-1.5, -28]], r = Math.max(1, 1.3 * k);
    for (i = 0; i < bulbs.length; i++) {
      x.globalAlpha = 0.55 + 0.45 * Math.sin(now / 260 + sd + i * 1.7); x.fillStyle = bulbCol(now, sd * 3 + i);
      x.beginPath(); x.arc(b.x + bulbs[i][0] * k, b.y + bulbs[i][1] * k, r, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
  };
  City.prototype.tree = function (it) {
    var FEST = this.fest;
    var x = this.x, b = this.proj(it.x, 0, it.z), k = this.S / 43, L = this.land || LAND[1];
    if (FEST && !L.dry) { this.fir(b, k, it); return; }
    if (L.neon) { // neon chiroq ustuni
      x.strokeStyle = '#7d86b8'; x.lineWidth = 1.3 * k; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x, b.y - 18 * k); x.stroke();
      this.glow([{ x: b.x - 0.5, y: b.y - 19 * k }, { x: b.x + 0.5, y: b.y - 19 * k }], L.acc, 3 * k, false); return;
    }
    if (L.dry) { // qurigan buta
      x.strokeStyle = '#6e4a28'; x.lineWidth = 1.3 * k; x.beginPath();
      x.moveTo(b.x, b.y); x.lineTo(b.x - 5 * k, b.y - 9 * k); x.moveTo(b.x, b.y); x.lineTo(b.x + 5 * k, b.y - 10 * k); x.moveTo(b.x, b.y - 4 * k); x.lineTo(b.x + 1 * k, b.y - 12 * k); x.stroke(); return;
    }
    if (L.cypress) { // sarv
      x.save(); x.globalAlpha = 0.2; x.beginPath(); x.ellipse(b.x, b.y + 2, 6 * k, 3 * k, 0, 0, 7); x.fillStyle = '#000'; x.fill(); x.restore();
      x.fillStyle = '#24603a'; x.beginPath(); x.ellipse(b.x, b.y - 14 * k, 5 * k, 14 * k, 0, 0, 7); x.fill();
      x.fillStyle = '#3f8f4f'; x.beginPath(); x.ellipse(b.x - 1.5 * k, b.y - 16 * k, 2.2 * k, 10 * k, 0, 0, 7); x.fill(); return;
    }
    x.save(); x.globalAlpha = 0.2; x.beginPath(); x.ellipse(b.x, b.y + 2, 9 * k, 4.5 * k, 0, 0, 7); x.fillStyle = '#000'; x.fill(); x.restore();
    x.fillStyle = '#6e4a28'; x.fillRect(b.x - 1.6 * k, b.y - 12 * k, 3.2 * k, 12 * k);
    x.fillStyle = '#2f7a45'; x.beginPath(); x.arc(b.x, b.y - 17 * k, 9 * k, 0, 7); x.fill();
    x.fillStyle = '#479a5e'; x.beginPath(); x.arc(b.x - 3 * k, b.y - 20 * k, 5.5 * k, 0, 7); x.fill();
  };
  City.prototype.glow = function (pts, col, w, closed) {
    var x = this.x; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col;
    [[w * 2.8, 0.26], [w, 1]].forEach(function (l) {
      x.globalAlpha = l[1]; x.lineWidth = l[0]; x.beginPath(); x.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < pts.length; i++) x.lineTo(pts[i].x, pts[i].y); if (closed) x.closePath(); x.stroke();
    });
    x.restore();
  };
  City.prototype.line3 = function (a, b, col, w, dash) {
    var x = this.x, p = this.proj(a[0], a[1], a[2]), q = this.proj(b[0], b[1], b[2]);
    x.strokeStyle = col; x.lineWidth = w; if (dash) x.setLineDash(dash); x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); if (dash) x.setLineDash([]);
  };
  City.prototype.waterfall = function (now, front) {
    var FEST = this.fest;
    var x = this.x, R = this.R, S = this.S, zc = 0.5 * GAP, wd = 0.11;
    // ariq orol chetiga yetadigan joy: yuqori lab va yon devor bo'ylab
    var a = this.proj(R, 0, zc - wd), b = this.proj(R, 0, zc + wd), c = this.proj(R, -0.42, zc + wd), d = this.proj(R, -0.42, zc - wd);
    var cx = (c.x + d.x) / 2, y0 = (c.y + d.y) / 2, cw = Math.max(7, Math.abs(c.x - d.x), S * 0.22), L = S * 1.9;
    if (FEST) { // ❄ muzlagan sharshara: devorda muz, labdan osilgan sumalaklar
      if (front) { var gi = x.createLinearGradient(0, Math.min(a.y, b.y), 0, y0); gi.addColorStop(0, '#f4fbff'); gi.addColorStop(1, '#b9e2f8'); this.poly([a, b, c, d], gi); }
      x.fillStyle = 'rgba(206,236,255,.95)';
      for (var ic = 0; ic < 5; ic++) { var ix = cx - cw / 2 + cw * (ic + 0.5) / 5, il = L * (0.14 + 0.1 * ((ic * 7) % 3)), iw = cw / 9; x.beginPath(); x.moveTo(ix - iw, y0 - 1); x.lineTo(ix + iw, y0 - 1); x.lineTo(ix, y0 + il); x.closePath(); x.fill(); }
      return;
    }
    if (front) {
      // devor bo'ylab oqayotgan suv
      var g0 = x.createLinearGradient(0, Math.min(a.y, b.y), 0, y0); g0.addColorStop(0, '#9fe3ff'); g0.addColorStop(1, '#4fb6ec');
      this.poly([a, b, c, d], g0);
    }
    // tushayotgan suv: pastga qarab kengayadi va so'nadi
    var g = x.createLinearGradient(0, y0, 0, y0 + L);
    g.addColorStop(0, 'rgba(160,228,255,.96)'); g.addColorStop(0.55, 'rgba(90,190,245,.8)'); g.addColorStop(1, 'rgba(90,190,245,0)');
    x.fillStyle = g; x.beginPath();
    x.moveTo(cx - cw / 2, y0); x.lineTo(cx + cw / 2, y0);
    x.quadraticCurveTo(cx + cw * 0.62, y0 + L * 0.5, cx + cw * 0.95, y0 + L);
    x.lineTo(cx - cw * 0.95, y0 + L);
    x.quadraticCurveTo(cx - cw * 0.62, y0 + L * 0.5, cx - cw / 2, y0); x.closePath(); x.fill();
    // oqim chiziqlari (harakatlanadi)
    x.save(); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = Math.max(1, cw * 0.08); x.lineCap = 'round';
    for (var i = 0; i < 4; i++) {
      var fx = -0.3 + i * 0.2, o = ((now / 14 + i * 23) % (L * 0.6));
      x.globalAlpha = 0.65 * (1 - o / (L * 0.6));
      x.beginPath(); x.moveTo(cx + fx * cw, y0 + o); x.lineTo(cx + fx * cw * 1.3, y0 + o + L * 0.28); x.stroke();
    }
    x.restore();
    if (front) { // lab ustidagi ko'pik
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(cx, y0 + 1, cw * 0.62, Math.max(2, cw * 0.18), 0, 0, 7); x.fill();
    }
    // pastdagi suv changi
    x.save();
    for (var m = 0; m < 4; m++) {
      var ph = now / 700 + m * 1.7, mx = cx + Math.sin(ph) * cw * 0.6 + (m - 1.5) * cw * 0.45, my = y0 + L * 0.82 + Math.cos(ph) * 3;
      x.globalAlpha = 0.28; x.fillStyle = '#eaf9ff'; x.beginPath(); x.ellipse(mx, my, cw * 0.7, cw * 0.32, 0, 0, 7); x.fill();
    }
    x.restore();
  };
  City.prototype.backdrop = function (now) {
    var L = this.land, x = this.x, R = this.R, ctr = this.proj(0, 0, 0), W = this.W;
    if (L.sun) {
      var sy = ctr.y - R * this.S * 0.45, sr = R * this.S * 1.5;
      var g = x.createRadialGradient(ctr.x, sy, 0, ctr.x, sy, sr);
      g.addColorStop(0, 'rgba(255,200,90,.38)'); g.addColorStop(0.5, 'rgba(255,190,80,.12)'); g.addColorStop(1, 'rgba(255,190,80,0)');
      x.fillStyle = g; x.beginPath(); x.arc(ctr.x, sy, sr, 0, 7); x.fill();
      x.save(); x.globalAlpha = 0.07; x.strokeStyle = '#ffd98a'; x.lineWidth = Math.max(4, this.S * 0.18);
      for (var ri = 0; ri < 12; ri++) { var ra = ri * 0.5236 + now / 20000; x.beginPath(); x.moveTo(ctr.x + Math.cos(ra) * sr * 0.25, sy + Math.sin(ra) * sr * 0.25); x.lineTo(ctr.x + Math.cos(ra) * sr, sy + Math.sin(ra) * sr); x.stroke(); }
      x.restore();
    }
    if (L.aurora) {
      x.save(); x.globalAlpha = 0.35 + Math.sin(now / 1400) * 0.08;
      var ag = x.createLinearGradient(0, 0, W, 0); ag.addColorStop(0, 'rgba(34,211,238,0)'); ag.addColorStop(0.35, 'rgba(34,211,238,.6)'); ag.addColorStop(0.65, 'rgba(255,61,242,.6)'); ag.addColorStop(1, 'rgba(255,61,242,0)');
      x.fillStyle = ag; var ty = this.cityTop + 4; x.beginPath(); x.moveTo(0, ty + 30);
      for (var px = 0; px <= W; px += 20) x.lineTo(px, ty + 18 + Math.sin(px / 60 + now / 1600) * 12);
      for (px = W; px >= 0; px -= 20) x.lineTo(px, ty + 46 + Math.sin(px / 50 + now / 1300) * 10);
      x.closePath(); x.fill(); x.restore();
    }
    if (L.orbit) this.orbit(now, false);
    if (L.rocks) this.rocksDraw(now, false);
    if (L.clouds) this.cloudsDraw(now, false);
  };
  // ❄ Qor: ekran bo'ylab sekin tushadi (har parcha o'z sonidan chiqadi — tasodifiy emas, har kadrda bir xil)
  City.prototype.snow = function (W, H, now) {
    var x = this.x, i, a, b, c, px, py, r;
    x.save(); x.fillStyle = '#ffffff';
    for (i = 0; i < 90; i++) {
      a = Math.sin(i * 12.9898) * 43758.5453; a -= Math.floor(a);
      b = Math.sin(i * 78.233) * 12345.6789; b -= Math.floor(b);
      c = Math.sin(i * 39.346) * 9876.54321; c -= Math.floor(c);
      py = ((b * H + now * (0.012 + c * 0.02)) % (H + 20)) - 10;
      px = a * W + Math.sin(now / 1100 + i) * (6 + c * 10);
      r = 0.8 + c * 1.8;
      x.globalAlpha = 0.45 + c * 0.5; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    }
    x.restore();
  };
  City.prototype.foreground = function (now) {
    var FEST = this.fest;
    var L = this.land;
    if (this.refs >= 5) this.flags(now);
    if (FEST) { if (!this.still) this.fireworks(now, this.refs >= 10 ? 9 : 6); }
    else if (this.refs >= 10 && !this.still) this.salute(now);
    if (L.holo) this.holo(now);
    if (L.orbit) this.orbit(now, true);
    if (L.rocks) this.rocksDraw(now, true);
    if (L.clouds) this.cloudsDraw(now, true);
  };
  // 🚩 5 ta yangi odam olib kelganga: orol burchaklarida hilpiragan bayroqlar
  City.prototype.flags = function (now) {
    var x = this.x, R = this.R - 0.08, k = this.S / 43, cols = ['#E03A70', '#F5C542', '#3863EE', '#22b07d'];
    var pts = [[-R, -R], [R, -R], [R, R], [-R, R]].map(function (q, i) { return { q: q, i: i }; }), self = this;
    pts.map(function (o) { o.p = self.proj(o.q[0], 0, o.q[1]); return o; }).sort(function (a, b) { return b.p.d - a.p.d; }).forEach(function (o) {
      var b = o.p, h = 30 * k, top = b.y - h, w = 15 * k, wv = Math.sin(now / 260 + o.i * 1.7) * 2.2 * k;
      x.strokeStyle = '#e9dcc0'; x.lineWidth = Math.max(1.2, 1.6 * k); x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x, top); x.stroke();
      x.fillStyle = '#F5C542'; x.beginPath(); x.arc(b.x, top, Math.max(1.2, 1.8 * k), 0, 7); x.fill();
      x.fillStyle = cols[o.i]; x.beginPath(); x.moveTo(b.x, top + 1.5 * k);
      x.quadraticCurveTo(b.x + w * 0.5, top + wv, b.x + w, top + 4 * k + wv); x.lineTo(b.x + w * 0.78, top + 6.5 * k + wv * 0.5);
      x.lineTo(b.x + w, top + 10 * k + wv); x.quadraticCurveTo(b.x + w * 0.5, top + 9 * k + wv, b.x, top + 10.5 * k); x.closePath(); x.fill();
    });
  };
  // 🎆 10 ta yangi odam olib kelganga: qirollik ustida salyut (har ~2.6 soniyada)
  City.prototype.salute = function (now) {
    var x = this.x, c = this.proj(0, 0, 0), S = this.S, R = this.R, cols = ['#FFC93C', '#ff5fa2', '#5ad1ff', '#9dff7a'];
    for (var b = 0; b < 3; b++) {
      var per = 2600, t0 = now + b * 870, t = (t0 % per) / per, n = Math.floor(t0 / per);
      if (t > 0.72) continue;
      var u = t / 0.72, sx = c.x + (((n * 37 + b * 53) % 100) / 100 - 0.5) * R * S * 1.3, sy = c.y - R * S * (0.95 + ((n * 17 + b * 29) % 40) / 100);
      if (u < 0.22) { var yy = c.y - (c.y - sy) * (u / 0.22); x.fillStyle = 'rgba(255,240,200,.9)'; x.beginPath(); x.arc(sx, yy, 1.6, 0, 7); x.fill(); continue; }
      var v = (u - 0.22) / 0.78, rr = (0.25 + 0.75 * Math.sqrt(v)) * S * 1.5, col = cols[(n + b) % cols.length];
      x.save(); x.globalAlpha = Math.max(0, 1 - v); x.fillStyle = col;
      for (var i = 0; i < 18; i++) { var a = i / 18 * 6.283 + n; x.beginPath(); x.arc(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr + v * v * S * 0.5, Math.max(1, 2.1 * (1 - v * 0.6)), 0, 7); x.fill(); }
      x.restore();
    }
  };
  // 🎆 Yangi yil rejimi: osmon bo'ylab ko'p rangli mushaklar (uchish izi, ikki halqa, so'nayotgan uchqunlar)
  City.prototype.fireworks = function (now, count) {
    var x = this.x, c = this.proj(0, 0, 0), S = this.S, R = this.R, W = this.W || 360, per = 3400;
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    for (var b = 0; b < count; b++) {
      var t0 = now + b * (per / count) + b * 190, t = (t0 % per) / per, n = Math.floor(t0 / per);
      if (t > 0.8) continue;
      var u = t / 0.8, h1 = (n * 137 + b * 61) % 100 / 100, h2 = (n * 59 + b * 83) % 100 / 100, h3 = (n * 23 + b * 41) % 100 / 100;
      var skyT = 34, skyB = Math.max(skyT + 50, c.y - R * S * 0.8), sx = W * (0.09 + h1 * 0.82), sy = skyT + h2 * (skyB - skyT);
      var hue = Math.round(h3 * 360), big = 0.8 + h2 * 0.6;
      if (u < 0.2) { // ko'tarilish izi
        var q = u / 0.2, yy = c.y - (c.y - sy) * (1 - (1 - q) * (1 - q)), xx = sx + (c.x - sx) * 0.25 * (1 - q);
        x.globalAlpha = 0.9; x.strokeStyle = 'hsl(' + hue + ',100%,82%)'; x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + (c.x - sx) * 0.02, yy + S * 0.45); x.stroke();
        continue;
      }
      var v = (u - 0.2) / 0.8, e = 1 - Math.pow(1 - v, 2.6), fade = Math.max(0, 1 - v * v), drop = v * v * S * 0.7, N = 22, i, a, rr, px, py;
      if (v < 0.22) { var fr = S * (0.35 + big * 0.5), fg = x.createRadialGradient(sx, sy, 0, sx, sy, fr); fg.addColorStop(0, 'hsla(' + hue + ',100%,92%,.9)'); fg.addColorStop(1, 'hsla(' + hue + ',100%,70%,0)'); x.globalAlpha = 1 - v / 0.22; x.fillStyle = fg; x.beginPath(); x.arc(sx, sy, fr, 0, 7); x.fill(); }
      for (var ring = 0; ring < 2; ring++) {
        rr = e * S * big * (ring ? 0.85 : 1.6); var col = 'hsl(' + ((hue + ring * 150) % 360) + ',100%,' + (ring ? 78 : 66) + '%)', cnt = ring ? 12 : N;
        x.strokeStyle = col; x.fillStyle = col;
        for (i = 0; i < cnt; i++) {
          a = i / cnt * 6.283 + n * 0.7 + ring * 0.26; px = sx + Math.cos(a) * rr; py = sy + Math.sin(a) * rr + drop;
          var tw = v > 0.55 ? 0.55 + 0.45 * Math.sin(now / 45 + i * 2.1 + b) : 1;
          x.globalAlpha = fade * 0.6 * tw; x.lineWidth = Math.max(1, 1.8 * (1 - v));
          x.beginPath(); x.moveTo(sx + Math.cos(a) * rr * 0.72, sy + Math.sin(a) * rr * 0.72 + drop * 0.6); x.lineTo(px, py); x.stroke();
          x.globalAlpha = fade * 0.22 * tw; x.beginPath(); x.arc(px, py, 5.5 * (1 - v * 0.4), 0, 7); x.fill();
          x.globalAlpha = fade * tw; x.beginPath(); x.arc(px, py, Math.max(1, 2.4 * (1 - v * 0.55)), 0, 7); x.fill();
        }
      }
    }
    x.restore();
  };
  City.prototype.orbit = function (now, front) {
    var x = this.x, R = this.R * 1.3, pts = [], k, a;
    x.save(); x.setLineDash([6, 5]); x.lineDashOffset = -now / 40;
    for (k = 0; k <= 64; k++) { a = k / 64 * 6.283; var p = this.proj(R * Math.cos(a), 0.3, R * Math.sin(a)); p.front = p.d < 0; pts.push(p); }
    x.strokeStyle = this.land.acc2; x.lineWidth = front ? 2 : 1.4; x.globalAlpha = front ? 0.95 : 0.5;
    x.beginPath(); var on = false;
    for (k = 0; k < pts.length; k++) { if (pts[k].front === front) { if (!on) { x.moveTo(pts[k].x, pts[k].y); on = true; } else x.lineTo(pts[k].x, pts[k].y); } else on = false; }
    x.stroke(); x.restore();
    if (front) { var s = this.proj(R * Math.cos(now / 2400), 0.3, R * Math.sin(now / 2400)); if (s.d < 0) { x.fillStyle = '#fff'; x.beginPath(); x.arc(s.x, s.y, 3, 0, 7); x.fill(); } }
  };
  City.prototype.rocksDraw = function (now, front) {
    var x = this.x, R = this.R * 1.25, L = this.land;
    for (var i = 0; i < 5; i++) {
      var a = i * 1.257 + now / 9000, h = -0.4 + Math.sin(now / 1500 + i) * 0.35 + (i % 2) * 0.6;
      var p = this.proj(R * Math.cos(a), h, R * Math.sin(a)); if ((p.d < 0) !== front) continue;
      var r = this.S * (0.16 + (i % 3) * 0.05);
      this.poly([{ x: p.x, y: p.y - r * 0.5 }, { x: p.x + r, y: p.y }, { x: p.x, y: p.y + r * 0.5 }, { x: p.x - r, y: p.y }], '#141a48');
      this.poly([{ x: p.x - r, y: p.y }, { x: p.x, y: p.y + r * 0.5 }, { x: p.x, y: p.y + r * 1.4 }], '#0b0e2c');
      this.glow([{ x: p.x, y: p.y - r * 0.5 }, { x: p.x + r, y: p.y }, { x: p.x, y: p.y + r * 0.5 }, { x: p.x - r, y: p.y }], L.acc, 1, true);
    }
  };
  City.prototype.cloudsDraw = function (now, front) {
    var x = this.x, R = this.R, S = this.S, ctr = this.proj(0, 0, 0);
    var cl = front ? [[-1.25, 1.05, 0.62], [1.2, 0.9, 0.55]] : [[-1.45, 0.45, 0.5], [1.5, 0.25, 0.48], [0.1, 1.5, 0.7]];
    x.save(); x.globalAlpha = front ? 0.85 : 0.65;
    cl.forEach(function (c, i) {
      var cx = ctr.x + c[0] * R * S * 0.95 + Math.sin(now / 4000 + i) * 8, cy = ctr.y + c[1] * R * S * 0.55, rx = c[2] * R * S * 0.5, ry = rx * 0.3;
      x.fillStyle = '#f3f5ff'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
      x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(cx - rx * 0.35, cy - ry * 0.8, rx * 0.45, ry * 0.9, 0, 0, 7); x.fill();
      x.beginPath(); x.ellipse(cx + rx * 0.25, cy - ry * 0.6, rx * 0.4, ry * 0.8, 0, 0, 7); x.fill();
    });
    x.restore();
  };
  City.prototype.holo = function (now) {
    var x = this.x, L = this.land, k = this.S / 43, b = this.proj(0, 1.45, 0), top = b.y - 70 * k - 160 * k, w0 = 28 * k, w1 = 14 * k;
    var g = x.createLinearGradient(0, b.y - 50 * k, 0, top); g.addColorStop(0, L.acc + 'aa'); g.addColorStop(1, L.acc + '00');
    x.save(); x.fillStyle = g; x.beginPath(); x.moveTo(b.x - w0, b.y - 46 * k); x.lineTo(b.x + w0, b.y - 46 * k); x.lineTo(b.x + w1, top); x.lineTo(b.x - w1, top); x.closePath(); x.fill();
    x.setLineDash([7, 5]); x.lineDashOffset = -now / 30;
    [[0, 36], [-55, 26], [-105, 17]].forEach(function (r, i) {
      x.globalAlpha = 0.9 - i * 0.2; x.strokeStyle = L.acc; x.lineWidth = 2 - i * 0.4;
      x.beginPath(); x.ellipse(b.x, b.y - 60 * k + r[0] * k, r[1] * k, r[1] * 0.38 * k, 0, 0, 7); x.stroke();
    });
    x.restore();
    if (L.beacon) { var bg = x.createLinearGradient(0, top, 0, 0); bg.addColorStop(0, 'rgba(124,243,255,.7)'); bg.addColorStop(1, 'rgba(124,243,255,0)'); x.fillStyle = bg; x.fillRect(b.x - 1.2, 0, 2.4, top); }
  };
  City.prototype.thrusters = function (now) {
    var x = this.x, R = this.R, L = this.land, self = this, fl = 0.85 + Math.sin(now / 60) * 0.15;
    [[0, -R * 0.95, 0, 1.4], [R * 0.5, -R * 0.45, 0, 0.8], [-R * 0.5, -R * 0.45, 0, 0.8], [0, -R * 0.45, R * 0.5, 0.8], [0, -R * 0.45, -R * 0.5, 0.8]].forEach(function (t) {
      var p = self.proj(t[0], t[1], t[2]), w = self.S * 0.22 * t[3], len = self.S * 0.9 * t[3] * fl;
      var g = x.createLinearGradient(0, p.y, 0, p.y + len); g.addColorStop(0, 'rgba(124,243,255,.95)'); g.addColorStop(1, 'rgba(124,243,255,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(p.x - w, p.y); x.lineTo(p.x + w, p.y); x.lineTo(p.x, p.y + len); x.closePath(); x.fill();
      x.fillStyle = 'rgba(230,253,255,.85)'; x.beginPath(); x.moveTo(p.x - w * 0.45, p.y); x.lineTo(p.x + w * 0.45, p.y); x.lineTo(p.x, p.y + len * 0.55); x.closePath(); x.fill();
      x.fillStyle = '#0b0e2c'; x.beginPath(); x.ellipse(p.x, p.y, w, w * 0.35, 0, 0, 7); x.fill();
      self.glow([{ x: p.x - w, y: p.y }, { x: p.x, y: p.y - w * 0.35 }, { x: p.x + w, y: p.y }, { x: p.x, y: p.y + w * 0.35 }], '#7cf3ff', 1.2, true);
    });
  };
  City.prototype.island = function (now) {
    var FEST = this.fest;
    var self = this, x = this.x, R = this.R, TH = 0.42, AP = -R * 0.95, L = this.land || LAND[1];
    var Q = [[-R, -R], [R, -R], [R, R], [-R, R]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    var top = Q.map(function (q) { return self.proj(q[0], 0, q[1]); }), bot = Q.map(function (q) { return self.proj(q[0], -TH, q[1]); }), apex = this.proj(0, AP, 0);
    // tosh osti
    [0, 1, 2, 3].map(function (i) { var j = (i + 1) % 4; return { p: [bot[i], bot[j], apex], n: N[i], d: (bot[i].d + bot[j].d) / 2 }; }).sort(function (a, b) { return b.d - a.d; })
      .forEach(function (f) {
        self.poly(f.p, shade(L.rock, self.bright(f.n[0], f.n[1], 0.72)));
        if (L.neon) { var m0 = lerp(f.p[0], f.p[1], 0.3), m1 = lerp(f.p[0], f.p[1], 0.7), e0 = lerp(m0, f.p[2], 0.55), e1 = lerp(m1, f.p[2], 0.55); self.glow([m0, e0], L.acc, 1, false); self.glow([m1, e1], L.acc, 1, false); }
        else { x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 1; var s0 = lerp(f.p[0], f.p[2], 0.35), s1 = lerp(f.p[1], f.p[2], 0.35); x.beginPath(); x.moveTo(s0.x, s0.y); x.lineTo(s1.x, s1.y); x.stroke(); }
      });
    // +x tomoni (sharshara devori) kameraga qarab turibdimi — d kichik = yaqin.
    // Orqada bo'lsa sharsharani umuman chizmaymiz: aks holda ustun orolning ostidan "uzilib" chiqib qolardi.
    var wfFront = this.s > -0.05; // normal (1,0,0) → kamera tomonga: -s < 0
    // yon tomonlar
    [0, 1, 2, 3].map(function (i) { var j = (i + 1) % 4; return { p: [top[i], top[j], bot[j], bot[i]], n: N[i], d: (top[i].d + top[j].d) / 2 }; }).sort(function (a, b) { return b.d - a.d; })
      .forEach(function (f) {
        self.poly(f.p, shade(L.side, self.bright(f.n[0], f.n[1], 0.8)));
        var k, t, p;
        if (L.tile) {
          for (k = 1; k < 12; k++) { t = k / 12; p = lerp(lerp(f.p[0], f.p[3], 0.5), lerp(f.p[1], f.p[2], 0.5), t); var r = Math.max(2, self.S * 0.07);
            self.poly([{ x: p.x, y: p.y - r }, { x: p.x + r * 0.8, y: p.y }, { x: p.x, y: p.y + r }, { x: p.x - r * 0.8, y: p.y }], 'rgba(255,255,255,.85)'); }
          x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; var u0 = lerp(f.p[0], f.p[3], 0.15), u1 = lerp(f.p[1], f.p[2], 0.15); x.beginPath(); x.moveTo(u0.x, u0.y); x.lineTo(u1.x, u1.y); x.stroke();
        } else if (L.gold) {
          x.strokeStyle = 'rgba(255,245,204,.9)'; x.lineWidth = 1.2;
          for (k = 0; k < 10; k++) { t = (k + 0.5) / 10; p = lerp(lerp(f.p[0], f.p[3], 0.62), lerp(f.p[1], f.p[2], 0.62), t); var rr = Math.max(2, self.S * 0.08); x.beginPath(); x.arc(p.x, p.y, rr, Math.PI, 0); x.stroke(); }
        } else if (L.neon) {
          self.glow([f.p[3], f.p[2]], L.acc, 1.6, false);
          x.strokeStyle = L.acc2; x.globalAlpha = 0.6; x.lineWidth = 1;
          for (k = 1; k < 8; k++) { t = k / 8; var q0 = lerp(f.p[0], f.p[1], t), q1 = lerp(f.p[3], f.p[2], t); x.beginPath(); x.moveTo(q0.x, q0.y + 3); x.lineTo(lerp(q0, q1, 0.6).x, lerp(q0, q1, 0.6).y); x.stroke(); }
          x.globalAlpha = 1;
        } else {
          var m0 = lerp(f.p[0], f.p[3], 0.5), m1 = lerp(f.p[1], f.p[2], 0.5); x.strokeStyle = 'rgba(50,30,15,.35)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(m0.x, m0.y); x.lineTo(m1.x, m1.y); x.stroke();
        }
        if (L.grass) { x.strokeStyle = FEST ? '#ffffff' : L.grass; x.lineWidth = 3; x.beginPath(); x.moveTo(f.p[0].x, f.p[0].y + 1); x.lineTo(f.p[1].x, f.p[1].y + 1); x.stroke(); }
      });
    // usti
    this.poly(top, FEST ? SNOW_TOP : L.top);
    var I = R - 0.12, inn = [[-I, -I], [I, -I], [I, I], [-I, I]].map(function (q) { return self.proj(q[0], 0, q[1]); });
    this.poly(inn, FEST ? SNOW_IN : L.inner);
    x.save(); x.beginPath(); x.moveTo(inn[0].x, inn[0].y); for (var i = 1; i < 4; i++) x.lineTo(inn[i].x, inn[i].y); x.closePath(); x.clip();
    var G = Math.round((R - 0.92) / GAP), v, vv, p0, p1;
    if (L.neon) {
      x.strokeStyle = L.acc; x.globalAlpha = FEST ? 0.3 : 0.16; x.lineWidth = 1;
      for (v = -G - 1; v <= G + 1; v += 0.5) { vv = v * GAP; this.line3([vv, 0, -R], [vv, 0, R], L.acc, 1); this.line3([-R, 0, vv], [R, 0, vv], L.acc, 1); }
      x.globalAlpha = 1;
      for (v = -G - 0.5; v <= G + 0.5; v += 1) { vv = v * GAP; this.glow([this.proj(vv, 0, -R), this.proj(vv, 0, R)], L.acc, Math.max(1.4, this.S * 0.045), false); this.glow([this.proj(-R, 0, vv), this.proj(R, 0, vv)], L.acc, Math.max(1.4, this.S * 0.045), false); }
      var pl = [[-0.78, -0.78], [0.78, -0.78], [0.78, 0.78], [-0.78, 0.78]].map(function (q) { return self.proj(q[0], 0, q[1]); });
      this.poly(pl, FEST ? SNOW_IN : L.top); this.glow(pl, L.acc2, 1.4, true);
    } else {
      x.lineCap = 'round';
      for (v = -G - 0.5; v <= G + 0.5; v += 1) {
        vv = v * GAP;
        [[[vv, 0, -R], [vv, 0, R]], [[-R, 0, vv], [R, 0, vv]]].forEach(function (s) {
          self.line3(s[0], s[1], L.road, Math.max(L.thin ? 2 : 3, self.S * (L.thin ? 0.06 : 0.12)));
          if (L.paved) self.line3(s[0], s[1], 'rgba(120,110,95,.45)', Math.max(1, self.S * 0.08), [1, 4]);
        });
      }
      if (L.cracks && !FEST) { x.strokeStyle = 'rgba(110,75,45,.55)'; x.lineWidth = 1.1; this.deco.forEach(function (d, i) { if (i % 2) return; var p = self.proj(d.x, 0, d.z), q = self.proj(d.x + Math.cos(d.a) * d.l, 0, d.z + Math.sin(d.a) * d.l); x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); }); }
      if (L.flowers && !FEST) { var fr = Math.max(1.2, this.S * 0.04); this.deco.forEach(function (d) { var p = self.proj(d.x, 0, d.z); x.fillStyle = d.c; x.beginPath(); x.arc(p.x, p.y, fr, 0, 7); x.fill(); }); }
      if (L.water) { var zc = 0.5 * GAP; x.lineCap = 'butt'; this.line3([0.55, 0, zc], [R + 0.02, 0, zc], FEST ? '#8fc4e6' : '#2f8fd0', Math.max(5, this.S * 0.24)); this.line3([0.55, 0, zc], [R + 0.02, 0, zc], FEST ? '#d9f1ff' : '#7fd3ff', Math.max(3, this.S * 0.15));
        if (FEST) { // ❄ muz: ustidagi oq yoriq chiziqlar
          x.lineCap = 'round'; var iw = Math.max(1, this.S * 0.025), n0 = Math.max(3, Math.round((R - 0.55) / 0.5));
          for (var ci = 0; ci < n0; ci++) { var cxx = 0.7 + ci * (R - 0.75) / n0, dz = 0.05 * (ci % 2 ? 1 : -1); this.line3([cxx, 0, zc - dz], [cxx + 0.22, 0, zc + dz], 'rgba(255,255,255,.9)', iw); }
        }
        x.lineCap = 'round'; }
      var pz = [[-0.78, -0.78], [0.78, -0.78], [0.78, 0.78], [-0.78, 0.78]].map(function (q) { return self.proj(q[0], 0, q[1]); });
      this.poly(pz, L.marble ? '#f3efe6' : L.plaza);
      if (L.marble) {
        x.strokeStyle = L.gold ? '#e2b23a' : '#2f74b8'; x.lineWidth = 1.3;
        [[[0, -0.55], [0.55, 0], [0, 0.55], [-0.55, 0]], [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]].forEach(function (sh) { var ps = sh.map(function (q) { return self.proj(q[0], 0, q[1]); }); x.beginPath(); x.moveTo(ps[0].x, ps[0].y); for (var j = 1; j < 4; j++) x.lineTo(ps[j].x, ps[j].y); x.closePath(); x.stroke(); });
      }
    }
    x.restore();
    if (FEST) { // ❄ qor ustidagi uchqunlar (sekin miltillaydi)
      var sr = Math.max(0.8, this.S * 0.022); x.fillStyle = '#bcd6f2';
      this.deco.forEach(function (d, di) { if (di % 2) return; var sp = self.proj(d.x, 0, d.z); x.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(now / 900 + di)); x.beginPath(); x.arc(sp.x, sp.y, sr, 0, 7); x.fill(); });
      x.globalAlpha = 1;
    }
    if (L.gold) { x.strokeStyle = '#F5C542'; x.lineWidth = 3; x.beginPath(); x.moveTo(top[0].x, top[0].y); for (i = 1; i < 4; i++) x.lineTo(top[i].x, top[i].y); x.closePath(); x.stroke(); }
    if (L.neon) this.glow(top, L.acc, 2, true);
    if (FEST) for (var e = 0; e < 4; e++) this.strand(top[e], top[(e + 1) % 4], 12, this.S * 0.1, e * 3, true); // orol chetidagi girlyanda
    if (L.water && wfFront) this.waterfall(now, true);
    if (L.thrust) this.thrusters(now);
  };
  // ---------- 🏮 chiroqlar yoyi ----------
  City.prototype.ropeY = function (px) { var t = (px - this.W / 2) / (this.W / 2 + 20); return 6 + this.sag * (1 - t * t); };
  City.prototype.lantern = function (px, py, l, act, k) {
    var x = this.x, cy = py + 26, col = LCOL[(l.color != null ? l.color : hash(l.name)) % 7], dpr = this.dpr || 1;
    var s = sprite('l|' + col + '|' + dpr, 64, 92, dpr, function (c) {
      var X = 32, P = 4, C = P + 26;
      var gr = c.createRadialGradient(X, C, 0, X, C, 30); gr.addColorStop(0, col + '66'); gr.addColorStop(1, col + '00');
      c.fillStyle = gr; c.beginPath(); c.arc(X, C, 30, 0, 7); c.fill();
      c.strokeStyle = '#c9a46a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(X, P); c.lineTo(X, P + 8); c.stroke();
      c.fillStyle = '#e8b73a'; c.fillRect(X - 7, P + 7, 14, 4);
      c.fillStyle = col; c.beginPath(); c.ellipse(X, C, 13, 16, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1;
      [1.5, 7.5].forEach(function (rx) { c.beginPath(); c.ellipse(X, C, rx, 16, 0, 0, 7); c.stroke(); });
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(X - 5, C - 5, 3, 6, -0.3, 0, 7); c.fill();
      c.fillStyle = '#e8b73a'; c.fillRect(X - 7, C + 14, 14, 4);
      c.strokeStyle = '#e8b73a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X, C + 18); c.lineTo(X, C + 26); c.stroke();
    });
    x.drawImage(s.cv, px - 32, py - 4, 64, 92);
    x.fillStyle = '#fff'; x.font = '800 12px Inter,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ini(l.name), px, cy + 1);
    if (act) { x.strokeStyle = '#fff'; x.lineWidth = 2.2; x.beginPath(); x.ellipse(px, cy, 16, 19, 0, 0, 7); x.stroke(); }
    this.lhits.push({ x: px, y: cy, k: k, l: l });
  };
  City.prototype.garland = function (now) {
    this.gdt = this.gPrev ? now - this.gPrev : 16.7; this.gPrev = now;
    var x = this.x, L = this.lamps, n = L.length, W = this.W, i, k, px;
    this.lhits = [];
    if (!n) { this.garBottom = 0; this.bub.style.display = 'none'; return; }
    if (this.lampScroll && !(this.drag && this.drag.zone === 'g')) this.off += 0.35 * Math.min(6, (this.gdt || 16.7) / 16.7);
    if (this.openLamp != null && now > this.openT) this.openLamp = null;
    x.strokeStyle = '#d6b277'; x.lineWidth = 2.4; x.beginPath();
    for (px = -4; px <= W + 4; px += 2) { var y = this.ropeY(px); if (px === -4) x.moveTo(px, y); else x.lineTo(px, y); }
    x.stroke();
    if (this.lampScroll) {
      // doim yoy bo'ylab aylanadi; kam bo'lsa ham bir vaqtda takror ko'rinmaydi
      var loop = Math.max(n * SEG, W + SEG * 2), sp = loop / n, base = Math.floor(this.off / loop);
      for (var cyc = base - 1; cyc <= base + 1; cyc++) for (i = 0; i < n; i++) {
        px = cyc * loop + i * sp + sp / 2 - this.off; if (px < -24 || px > W + 24) continue;
        k = cyc * n + i; this.lantern(px, this.ropeY(px) - 2, L[i], k === this.openLamp, k);
      }
    } else {
      for (i = 0; i < n; i++) { px = W * (i + 0.5) / n; this.lantern(px, this.ropeY(px) - 2, L[i], i === this.openLamp, i); }
    }
    this.garBottom = this.sag + 70;
    var h = null, self = this;
    if (this.openLamp != null) this.lhits.forEach(function (q) { if (q.k === self.openLamp) h = q; });
    if (h) {
      this.bub.style.display = 'block'; this.bub.style.left = Math.max(115, Math.min(W - 115, h.x)) + 'px'; this.bub.style.top = (h.y + 32) + 'px';
      var html = '<b style="color:' + LCOL[(h.l.color != null ? h.l.color : hash(h.l.name)) % 7] + '">🏮 ' + esc(clean(h.l.name, 24)) + '</b>' + esc(h.l.msg);
      if (this.bub._h !== html) { this.bub.innerHTML = html; this.bub._h = html; }
    } else this.bub.style.display = 'none';
  };
  City.prototype.frame = function (now) {
    var el = this.el, cv = this.cv;
    var W = this.ro ? this.cw : el.clientWidth, H = this.ro ? this.ch : el.clientHeight;
    if (!W || !H) return;
    var dpr = Math.min(1.5, window.devicePixelRatio || 1); this.dpr = dpr;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    var x = this.x; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    var neon = !!(this.land && this.land.neon);
    if (el.classList.contains('cy-neon') !== neon) el.classList.toggle('cy-neon', neon);
    var tt = el.closest && el.closest('.th-top'); if (tt && tt.classList.contains('th-neon') !== neon) tt.classList.toggle('th-neon', neon);
    this.scene(W, H, now, true);
    // chiroqlar alohida (kichraymaydigan) qatlamda
    var gh = Math.ceil(this.sag + 110), gl = this.gl;
    if (gl.width !== Math.round(W * dpr) || gl.height !== Math.round(gh * dpr)) { gl.width = Math.round(W * dpr); gl.height = Math.round(gh * dpr); gl.style.height = gh + 'px'; }
    var gx = this.gx; gx.setTransform(dpr, 0, 0, dpr, 0, 0); gx.clearRect(0, 0, W, gh);
    var keep = this.x; this.x = gx; this.garland(now); this.x = keep;
    var org = '50% ' + Math.round(this.cityTop) + 'px'; if (this._org !== org) { this._org = org; cv.style.transformOrigin = org; }
  };
  City.prototype.scene = function (W, H, now, noGarland) {
    var FEST = this.fest;
    this.W = W; this.H = H; this.nowT = now;
    if (!this.drag) {
      var dt = this.tPrev ? Math.min(100, now - this.tPrev) : 16.7; this.tPrev = now;
      if (this.auto) this.theta += 0.003 * dt / 16.7;
      else if (Math.abs(this.vel) > 0.0001) { this.theta += this.vel; this.vel *= 0.94; }
      if (!this.auto && now > this.resumeT) this.auto = true;
    }
    this.c = Math.cos(this.theta); this.s = Math.sin(this.theta);
    var hasL = this.lamps.length > 0;
    this.sag = Math.min(80, H * 0.13);
    var top = hasL ? this.sag + 52 : 24, avail = H - top - 22; this.cityTop = top;
    var R = this.R, up = Math.max(R * 1.415 * SP, 2.4 * CP), dn = Math.max(R * 0.95 * CP, R * 1.415 * SP + 0.42 * CP);
    // aylanganda (45°) ham orol eni R·√2 — chetlardan kesilmasin (storis ham)
    var fitW = (W / 2 - 6 - (this.padX || 0)) / (R * 1.42), fitH = (avail - 64) / (up + dn);
    var S0 = Math.max(16, Math.min(56, fitW, fitH));
    var used = (up + dn) * S0 + 64;
    var cy0 = top + Math.max(0, (avail - used) / 2) + up * S0 + 58;
    this.S = S0 * this.zoom;
    var lim = (up + dn) * this.S * 0.5;
    this.panY = Math.max(-lim, Math.min(lim, this.panY));
    this.CX = W / 2;
    this.CY = cy0 + (this.zoom - 1) * (S0 * 0.9) + this.panY + Math.sin(now / 900) * 5;
    this.hits = [];
    if (!this.land) this.land = LAND[1];
    this.backdrop(now);
    this.island(now);
    var self = this;
    var order = this.items.map(function (it) { return { it: it, d: self.proj(it.x, 0, it.z).d }; }).sort(function (a, b) { return b.d - a.d; });
    order.forEach(function (o) {
      var it = o.it;
      try { if (it.tree) self.tree(it); else if (it.palace) self.palace(it); else self.house(it); }
      catch (e) { if (!self._errLogged) { self._errLogged = 1; if (window.console) console.error('city item', e); } }
    });
    this.foreground(now);
    if (FEST && !this.still) this.snow(W, H, now);
    if (this.label && this.noLabel) this.label = null;
    if (this.label) { var lb = this.label, xx = this.x; this.label = null;
      xx.font = '800 12px Inter,system-ui,sans-serif'; xx.textAlign = 'center'; xx.textBaseline = 'middle';
      xx.fillStyle = 'rgba(245,197,66,.97)'; xx.beginPath(); if (xx.roundRect) xx.roundRect(lb.x - lb.w / 2 - 8, lb.y - 9, lb.w + 16, 18, 9); else xx.rect(lb.x - lb.w / 2 - 8, lb.y - 9, lb.w + 16, 18); xx.fill();
      xx.fillStyle = '#2a1f05'; xx.fillText(lb.t, lb.x, lb.y + 0.5); }
    if (!noGarland) this.garland(now);
    if (this.cardEl && this.card && now > this.cardT) { this.card = null; this.sel = null; this.cardEl.style.display = 'none'; }
  };

  var raf = 0;
  function loop(now) {
    raf = 0;
    var alive = [];
    for (var i = 0; i < ALL.length; i++) {
      var c = ALL[i];
      if (!document.body.contains(c.el)) { if (c.ro) c.ro.disconnect(); if (c.io) c.io.disconnect(); continue; }
      alive.push(c);
      if (document.hidden || !c.vis || window.__cyBusy) continue;
      if (!c.io) { var r = c.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > (window.innerHeight || 800)) continue; }
      var active = c.drag || c.pinch || (now < c.resumeT) || Math.abs(c.vel) > 0.001;
      if (!active && c.last && now - c.last < 31) continue; // o'zi aylanayotganda 30 kadr/s yetarli
      c.last = now;
      try { c.frame(now); } catch (e) { if (window.console) console.error(e); }
    }
    ALL = alive;
    if (ALL.length) raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf) raf = requestAnimationFrame(loop); }

  // 📸 Storis rasmi (1080x1920 JPEG). Rasm (foto)larsiz — canvas toza qoladi
  function story(model, o) {
    o = o || {};
    var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
    var x = cv.getContext('2d'); x.scale(2, 2);
    var neon = (LAND[landOf(model.friends)] || {}).neon; // neon davrda storis osmoni ham ilovadagidek binafsha
    var g = x.createLinearGradient(0, 0, 0, 960);
    if (neon) { g.addColorStop(0, '#2a1450'); g.addColorStop(0.5, '#170c38'); g.addColorStop(1, '#0a0620'); }
    else { g.addColorStop(0, '#2a3a74'); g.addColorStop(0.5, '#1a2350'); g.addColorStop(1, '#0f1533'); }
    x.fillStyle = g; x.fillRect(0, 0, 540, 960);
    x.fillStyle = 'rgba(255,255,255,.55)'; for (var i = 0; i < 60; i++) { x.beginPath(); x.arc((i * 97) % 540, (i * 53) % 520, (i % 3) * 0.6 + 0.6, 0, 7); x.fill(); }
    var dummy = { style: {} };
    var c = Object.create(City.prototype);
    c.x = x; c.theta = 0.62; c.zoom = 1; c.panY = 0; c.off = 0; c.openLamp = null; c.hits = []; c.lhits = []; c.items = []; c.noPhoto = true;
    c.bub = dummy; c.cardEl = dummy; c.el = null;
    c.setModel({ players: (model.players || []).map(function (p) { return { name: p.name, score: p.score, total: p.total, at: p.at, me: p.me }; }), lamps: (model.lamps || []).slice(0, 7), friends: model.friends, refs: model.refs, snow: model.snow });
    c.lampScroll = false; c.still = true;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.font = '800 38px Inter,system-ui,sans-serif'; x.fillText(o.title || '', 270, 92);
    x.fillStyle = '#FFC93C'; x.font = '700 22px Inter,system-ui,sans-serif'; x.fillText(o.sub || '', 270, 136);
    x.save(); x.translate(0, 150); c.scene(540, 680, 0); x.restore();
    x.fillStyle = '#FFC93C'; if (x.roundRect) { x.beginPath(); x.roundRect(70, 856, 400, 64, 32); x.fill(); } else x.fillRect(70, 856, 400, 64);
    x.fillStyle = '#2a1f05'; x.font = '800 24px Inter,system-ui,sans-serif'; x.fillText(o.cta || '', 270, 889);
    return cv.toDataURL('image/jpeg', 0.9);
  }
  // 🤝 Ittifoqdosh qirolligining kichik suratini chizadi (bosh sahifadagi yon tugmalar uchun) — 360×300 da chizib kichraytiramiz
  var THUMBS = {};
  function thumb(model, w, h) {
    var key = JSON.stringify([w, h, (model.players || []).map(function (p) { return [p.name, p.score, p.total]; }), model.friends, model.refs, !!model.snow]);
    if (THUMBS[key]) return THUMBS[key];
    var dpr = Math.min(2, window.devicePixelRatio || 1), cv = document.createElement('canvas');
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var x = cv.getContext('2d'), VW = 360, VH = 300, sc = Math.min(w / VW, h / VH) * dpr;
    x.translate((cv.width - VW * sc) / 2, (cv.height - VH * sc) / 2); x.scale(sc, sc);
    var dummy = { style: {} }, c = Object.create(City.prototype);
    c.x = x; c.theta = 0.62; c.zoom = 1; c.panY = 0; c.off = 0; c.openLamp = null; c.hits = []; c.lhits = []; c.items = []; c.noPhoto = true; c.noLabel = true; c.still = true;
    c.bub = dummy; c.cardEl = dummy; c.el = null; c.dpr = dpr;
    try {
      c.setModel({ players: (model.players || []).map(function (p) { return { name: p.name, score: p.score, total: p.total, at: p.at }; }), lamps: [], friends: model.friends, refs: model.refs, snow: model.snow });
      c.lampScroll = false; c.scene(VW, VH, 0, true);
    } catch (e) { if (window.console) console.error('thumb', e); }
    var url = cv.toDataURL('image/png');
    var ks = Object.keys(THUMBS); if (ks.length > 30) THUMBS = {};
    return (THUMBS[key] = url);
  }
  window.TojCity = {
    thumb: thumb,
    story: story,
    // el ichida canvas bo'lmasa yaratadi, bo'lsa faqat modelni yangilaydi (morph'dan keyin ham ishlaydi)
    mount: function (el, model) {
      if (!el) return;
      var c = el._city;
      if (!c || !el.querySelector('.cy-cv')) { c = new City(el); el._city = c; }
      c.setModel(model);
      start();
      return c;
    },
    initial: ini,
    landOf: landOf, landTh: LAND_TH,
    tierName: function (sc) { return T(TIER[Math.max(1, Math.min(10, sc)) - 1]); }
  };
})();
