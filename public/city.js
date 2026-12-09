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
  function T(s) { try { return window.__tojTr ? window.__tojTr(s) : s; } catch (e) { return s; } }

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, Math.round((n >> 16) * f))), g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f))), b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function hash(s) { s = String(s || ''); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Ismning bosh harfi: bezatilgan shriftlar (𝖘 → S), emoji/surrogat juftlari, ko'rinmas belgilar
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
    var key = JSON.stringify([(m.players || []).map(function (p) { return [p.name, p.score, p.total, !!p.me, p.photo]; }), (m.lamps || []).map(function (l) { return [l.name, l.msg, l.color]; }), m.empty]);
    if (key === this.key) return; this.key = key;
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
    var ph = p.photo ? '<img src="' + esc(p.photo) + '" alt="">' : '<b style="background:' + it.col + '">' + esc(ini(p.name)) + '</b>';
    var tot = p.total || 10;
    this.cardEl.innerHTML = '<span class="cy-av">' + ph + '</span><span class="cy-rt"><b>' + esc(p.name) + (p.me ? ' ' + T('(siz)') : '') + '</b>' +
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
    var self = this, t = it.t, w = t.w || HW, h = t.h, x = this.x;
    this.shadow(it.x, it.z, w);
    var bx = this.box(it.x, it.z, w, h, t.wall);
    if (t.band) for (var i = 2; i < 4; i++) this.win(bx.walls[i].p, 0, 1, 0.86, 0.97, 'rgba(245,197,66,.9)');
    for (i = 2; i < 4; i++) { this.win(bx.walls[i].p, 0.22, 0.4, 0.35, 0.78, 'rgba(255,224,150,.9)'); this.win(bx.walls[i].p, 0.6, 0.78, 0.35, 0.78, 'rgba(255,224,150,.9)'); }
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
      topY = apex.y;
    }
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
    var x = this.x, w = 0.46, h = 1.45;
    this.shadow(it.x, it.z, w * 1.1);
    var bx = this.box(it.x, it.z, w, h, '#e8b73a', 0.8);
    this.poly(bx.T, '#f3d26a');
    this.win(bx.walls[3].p, 0.4, 0.6, 0, 0.5, 'rgba(90,60,20,.9)');
    var dc = this.proj(it.x, h, it.z), k = this.S / 43;
    var fy = this.dome(dc.x, dc.y, 19 * k, 40 * k, '#2bb6c0', '#e8b73a', '#f3d26a') - 2;
    x.fillStyle = '#f3d26a'; x.beginPath(); x.moveTo(dc.x - 10, fy); x.lineTo(dc.x - 6, fy - 9); x.lineTo(dc.x - 3, fy - 4); x.lineTo(dc.x, fy - 11); x.lineTo(dc.x + 3, fy - 4); x.lineTo(dc.x + 6, fy - 9); x.lineTo(dc.x + 10, fy); x.closePath(); x.fill();
    var p = it.p, ay = fy + 4, r = 0;
    var t = p ? String(p.name || '').split(' ')[0] + ' · ' + p.score + '/' + (p.total || 10) + ' 👑' : T('👑 Toj kimga?');
    x.font = '800 12px Inter,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    var tw = x.measureText(t).width, ly = fy - 22;
    x.fillStyle = 'rgba(245,197,66,.96)'; x.beginPath(); if (x.roundRect) x.roundRect(dc.x - tw / 2 - 8, ly - 9, tw + 16, 18, 9); else x.rect(dc.x - tw / 2 - 8, ly - 9, tw + 16, 18); x.fill();
    x.fillStyle = '#2a1f05'; x.fillText(t, dc.x, ly + 0.5);
    var b0 = this.proj(it.x, 0, it.z);
    if (p) { var pp = bx.B.concat(bx.T); pp.push({ x: dc.x, y: ly - 10 }, { x: dc.x - 26, y: ly - 4 }, { x: dc.x + 26, y: ly - 4 }, { x: dc.x - 20 * k, y: dc.y }, { x: dc.x + 20 * k, y: dc.y }); this.hits.push({ poly: hull(pp), d: b0.d - 0.01, it: it }); }
  };
  City.prototype.tree = function (it) {
    var x = this.x, b = this.proj(it.x, 0, it.z), k = this.S / 43;
    x.save(); x.globalAlpha = 0.2; x.beginPath(); x.ellipse(b.x, b.y + 2, 9 * k, 4.5 * k, 0, 0, 7); x.fillStyle = '#000'; x.fill(); x.restore();
    x.fillStyle = '#6e4a28'; x.fillRect(b.x - 1.6 * k, b.y - 12 * k, 3.2 * k, 12 * k);
    x.fillStyle = '#2f7a45'; x.beginPath(); x.arc(b.x, b.y - 17 * k, 9 * k, 0, 7); x.fill();
    x.fillStyle = '#479a5e'; x.beginPath(); x.arc(b.x - 3 * k, b.y - 20 * k, 5.5 * k, 0, 7); x.fill();
  };
  City.prototype.island = function () {
    var self = this, x = this.x, R = this.R, TH = 0.42, AP = -R * 0.95, Q = [[-R, -R], [R, -R], [R, R], [-R, R]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    var top = Q.map(function (q) { return self.proj(q[0], 0, q[1]); }), bot = Q.map(function (q) { return self.proj(q[0], -TH, q[1]); }), apex = this.proj(0, AP, 0);
    [0, 1, 2, 3].map(function (i) { var j = (i + 1) % 4; return { p: [bot[i], bot[j], apex], n: N[i], d: (bot[i].d + bot[j].d) / 2 }; }).sort(function (a, b) { return b.d - a.d; })
      .forEach(function (f) { self.poly(f.p, shade('#5b4130', self.bright(f.n[0], f.n[1], 0.72))); });
    [0, 1, 2, 3].map(function (i) { var j = (i + 1) % 4; return { p: [top[i], top[j], bot[j], bot[i]], n: N[i], d: (top[i].d + top[j].d) / 2 }; }).sort(function (a, b) { return b.d - a.d; })
      .forEach(function (f) {
        self.poly(f.p, shade('#8a5f3a', self.bright(f.n[0], f.n[1], 0.8)));
        var m0 = lerp(f.p[0], f.p[3], 0.5), m1 = lerp(f.p[1], f.p[2], 0.5); x.strokeStyle = 'rgba(50,30,15,.35)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(m0.x, m0.y); x.lineTo(m1.x, m1.y); x.stroke();
        x.strokeStyle = '#4f8a3c'; x.lineWidth = 3; x.beginPath(); x.moveTo(f.p[0].x, f.p[0].y + 1); x.lineTo(f.p[1].x, f.p[1].y + 1); x.stroke();
      });
    this.poly(top, '#5e9c47');
    var I = R - 0.12, inn = [[-I, -I], [I, -I], [I, I], [-I, I]].map(function (q) { return self.proj(q[0], 0, q[1]); });
    this.poly(inn, '#69a94f');
    x.save(); x.beginPath(); x.moveTo(inn[0].x, inn[0].y); for (var i = 1; i < 4; i++) x.lineTo(inn[i].x, inn[i].y); x.closePath(); x.clip();
    x.strokeStyle = 'rgba(222,200,150,.75)'; x.lineWidth = Math.max(3, this.S * 0.12); x.lineCap = 'round';
    var G = Math.round((R - 0.92) / GAP);
    for (var v = -G - 0.5; v <= G + 0.5; v += 1) {
      var vv = v * GAP, p0 = this.proj(vv, 0, -R), p1 = this.proj(vv, 0, R); x.beginPath(); x.moveTo(p0.x, p0.y); x.lineTo(p1.x, p1.y); x.stroke();
      p0 = this.proj(-R, 0, vv); p1 = this.proj(R, 0, vv); x.beginPath(); x.moveTo(p0.x, p0.y); x.lineTo(p1.x, p1.y); x.stroke();
    }
    this.poly([[-0.78, -0.78], [0.78, -0.78], [0.78, 0.78], [-0.78, 0.78]].map(function (q) { return self.proj(q[0], 0, q[1]); }), 'rgba(222,200,150,.85)');
    x.restore();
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
      var html = '<b style="color:' + LCOL[(h.l.color != null ? h.l.color : hash(h.l.name)) % 7] + '">🏮 ' + esc(h.l.name) + '</b>' + esc(h.l.msg);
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
    this.scene(W, H, now, true);
    // chiroqlar alohida (kichraymaydigan) qatlamda
    var gh = Math.ceil(this.sag + 110), gl = this.gl;
    if (gl.width !== Math.round(W * dpr) || gl.height !== Math.round(gh * dpr)) { gl.width = Math.round(W * dpr); gl.height = Math.round(gh * dpr); gl.style.height = gh + 'px'; }
    var gx = this.gx; gx.setTransform(dpr, 0, 0, dpr, 0, 0); gx.clearRect(0, 0, W, gh);
    var keep = this.x; this.x = gx; this.garland(now); this.x = keep;
    var org = '50% ' + Math.round(this.cityTop) + 'px'; if (this._org !== org) { this._org = org; cv.style.transformOrigin = org; }
  };
  City.prototype.scene = function (W, H, now, noGarland) {
    this.W = W; this.H = H;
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
    var fitW = (W / 2 - 4) / (R * 1.3), fitH = (avail - 64) / (up + dn);
    var S0 = Math.max(16, Math.min(56, fitW * 1.08, fitH));
    var used = (up + dn) * S0 + 64;
    var cy0 = top + Math.max(0, (avail - used) / 2) + up * S0 + 58;
    this.S = S0 * this.zoom;
    var lim = (up + dn) * this.S * 0.5;
    this.panY = Math.max(-lim, Math.min(lim, this.panY));
    this.CX = W / 2;
    this.CY = cy0 + (this.zoom - 1) * (S0 * 0.9) + this.panY + Math.sin(now / 900) * 5;
    this.hits = [];
    this.island();
    var self = this;
    var order = this.items.map(function (it) { return { it: it, d: self.proj(it.x, 0, it.z).d }; }).sort(function (a, b) { return b.d - a.d; });
    order.forEach(function (o) {
      var it = o.it;
      try { if (it.tree) self.tree(it); else if (it.palace) self.palace(it); else self.house(it); }
      catch (e) { if (!self._errLogged) { self._errLogged = 1; if (window.console) console.error('city item', e); } }
    });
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
    var g = x.createLinearGradient(0, 0, 0, 960); g.addColorStop(0, '#2a3a74'); g.addColorStop(0.5, '#1a2350'); g.addColorStop(1, '#0f1533');
    x.fillStyle = g; x.fillRect(0, 0, 540, 960);
    x.fillStyle = 'rgba(255,255,255,.55)'; for (var i = 0; i < 60; i++) { x.beginPath(); x.arc((i * 97) % 540, (i * 53) % 520, (i % 3) * 0.6 + 0.6, 0, 7); x.fill(); }
    var dummy = { style: {} };
    var c = Object.create(City.prototype);
    c.x = x; c.theta = 0.62; c.zoom = 1; c.panY = 0; c.off = 0; c.openLamp = null; c.hits = []; c.lhits = []; c.items = []; c.noPhoto = true;
    c.bub = dummy; c.cardEl = dummy; c.el = null;
    c.setModel({ players: (model.players || []).map(function (p) { return { name: p.name, score: p.score, total: p.total, at: p.at, me: p.me }; }), lamps: (model.lamps || []).slice(0, 7) });
    c.lampScroll = false;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.font = '800 38px Inter,system-ui,sans-serif'; x.fillText(o.title || '', 270, 92);
    x.fillStyle = '#FFC93C'; x.font = '700 22px Inter,system-ui,sans-serif'; x.fillText(o.sub || '', 270, 136);
    x.save(); x.translate(0, 150); c.scene(540, 680, 0); x.restore();
    x.fillStyle = '#FFC93C'; if (x.roundRect) { x.beginPath(); x.roundRect(70, 856, 400, 64, 32); x.fill(); } else x.fillRect(70, 856, 400, 64);
    x.fillStyle = '#2a1f05'; x.font = '800 24px Inter,system-ui,sans-serif'; x.fillText(o.cta || '', 270, 889);
    return cv.toDataURL('image/jpeg', 0.9);
  }
  window.TojCity = {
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
    tierName: function (sc) { return T(TIER[Math.max(1, Math.min(10, sc)) - 1]); }
  };
})();
