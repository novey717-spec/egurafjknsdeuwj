/* Tojli — "Kim ko'proq?" o'yini (Telegram Mini App). Versiya 1.0.0 */
(function () {
  'use strict';
  var VERSION = '1.0.1';
  var BOT = 'tojlibot';
  var tg = window.Telegram && window.Telegram.WebApp;
  var inTg = !!(tg && tg.initData);
  var $app = document.getElementById('app');

  // ---------- Yordamchilar ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var CROWN = '<svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 8l4.5 3.5L12 4l4.5 7.5L21 8l-2 11H5L3 8z"/></svg>';
  var ICON = {
    play: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 19c0-3 3-5 6-5s6 2 6 5M14 19c0-2 2-4 4-4s3 1 3 3"/></svg>',
    poll: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
    dice: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/></svg>',
    x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>'
  };
  var COLORS = ['#E8833A', '#C0469A', '#2E9D5B', '#5B6BD6', '#C2554B', '#1E88A8', '#8E5BC2', '#B07A1E'];
  function avatar(name, uid, photo, size) {
    var h = 0, s = String(uid || name); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    var st = 'background:' + COLORS[h % COLORS.length] + (size ? ';width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.4) + 'px' : '');
    var img = photo && /^https:\/\//.test(photo) ? '<img src="' + esc(photo) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '';
    return '<span class="av" style="' + st + '">' + esc((name || '?').trim().charAt(0).toUpperCase()) + img + '</span>';
  }
  function toast(msg) {
    var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function haptic(kind) { try { if (tg && tg.HapticFeedback) { if (kind === 'ok') tg.HapticFeedback.notificationOccurred('success'); else tg.HapticFeedback.impactOccurred('light'); } } catch (e) {} }
  function guestToken() { try { return localStorage.getItem('tojli_guest'); } catch (e) { return null; } }
  function headers() {
    var h = { 'content-type': 'application/json' };
    if (inTg) h['x-init-data'] = tg.initData; else if (guestToken()) h['x-guest'] = guestToken();
    return h;
  }
  function api(path, data) {
    return fetch(path, data ? { method: 'POST', headers: headers(), body: JSON.stringify(data) } : { headers: headers() })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Xatolik'); e.status = r.status; throw e; } return j; }); });
  }
  function roomLink(code) { return 'https://t.me/' + BOT + '?startapp=r_' + code; }
  function pollLink(id) { return 'https://t.me/' + BOT + '?startapp=p_' + id; }
  function share(url, text) {
    if (inTg) { tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text)); return; }
    if (navigator.share) { navigator.share({ title: 'Tojli', text: text, url: url }).catch(function () {}); return; }
    copy(url);
  }
  function copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast('Nusxalandi ✅'); }, function () { window.prompt('Havolani nusxalang:', text); });
  }
  function banner(anon, key) {
    try { if (sessionStorage.getItem('bn_' + key)) return ''; } catch (e) {}
    return '<div class="banner ' + (anon ? 'green' : 'red') + '"><span>' +
      (anon ? '🔒 Ovozingiz hech kimga ko\'rinmaydi (anonim)' : '👁 Bergan ovozlaringiz ko\'rinadi') +
      '</span><button data-act="closeBanner" data-key="' + esc(key) + '" aria-label="Yopish">' + ICON.x + '</button></div>';
  }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- Tayyor savollar ----------
  var READY = {
    kim: ['Kim guruhimizning lideri?', "Kim birinchi millioner bo'ladi?", "Kim katta boshliq bo'ladi?", "Kim mashhur bo'ladi?", 'Kim birinchi biznes ochadi?', 'Kim eng mehnatkash?', "Kim va'dasini hech qachon buzmaydi?", 'Kim eng sabrli?', 'Kim doim kechikadi?', 'Kim ovqatga birinchi yuguradi?', "Kim eng ko'p uxlaydi?", "Kim telefondan bosh ko'tarmaydi?", 'Kim doim "ertadan boshlayman" deydi?', 'Kimning kulgisi eng kulgili?', "Kim kalit va telefonini ko'p yo'qotadi?", 'Kim birinchi uylanadi / turmushga chiqadi?', "Kim chet elga ko'chib ketadi?", 'Kim birinchi mashina oladi?', "Kim eng katta to'y qiladi?", 'Kim birinchi Hajga boradi?', 'Kim eng aqlli?', 'Kim eng chiroyli kiyinadi?', 'Kim eng mazali osh pishiradi?', "Kim eng yaxshi o'qituvchi bo'lardi?", 'Kim eng yaxshi maslahat beradi?', "Kim eng ko'p yordam beradi?", "Kim ota-onasini eng ko'p hurmat qiladi?", 'Kim eng saxiy?', "Kim eng sodiq do'st?", "Kim eng ko'p jilmayadi?", "Kim cho'l orolida yolg'iz omon qoladi?", "Kim eng yaxshi prezident bo'lardi?", 'Kim kosmosda birinchi uxlab qoladi?', 'Kim pulni bir kunda sarflab yuboradi?'],
    uyoki: [['Osh', 'Somsa'], ['Choy', 'Qahva'], ['Yoz', 'Qish'], ["Tog'", 'Dengiz'], ['Kitob', 'Film'], ['Ertalab', 'Kechqurun'], ['Futbol', 'Basketbol'], ['Shahar', 'Qishloq'], ['Mashina', 'Uy'], ['Mushuk', 'It'], ['Telefon', 'Kompyuter'], ['Shirinlik', "Sho'r narsa"], ['Sayohat', 'Uyda dam olish'], ['Lavash', 'Burger'], ['Biznes', 'Ish']],
    hayoq: ["Chet elda o'qishni xohlaysizmi?", "O'z biznesingizni ochmoqchimisiz?", 'Bugun kayfiyatingiz yaxshimi?', 'Ertalab erta turishni yoqtirasizmi?', "Bu yil yangi til o'rganasizmi?", "Sport bilan shug'ullanasizmi?", "Do'stlar bilan sayohatga borasizmi?", "Kitob o'qishni yoqtirasizmi?"],
    reyting: ["Do'stligimiz necha ballik?", 'Bugungi kayfiyatingiz necha ballik?', 'Bu yil sizga necha ball berasiz?', "O'qish/ishingizdan qanchalik mamnunsiz?", 'Guruhimiz qanchalik kulgili?'],
    variant: [['Eng yaxshi fasl qaysi?', ['Bahor', 'Yoz', 'Kuz', 'Qish']], ['Dam olish kuni nima qilasiz?', ['Uxlayman', "Do'stlar bilan", 'Sport', 'Kitob']], ["Qaysi taom eng mazali?", ['Osh', "Manti", "Lag'mon", 'Shashlik']]]
  };
  var TYPE_NAMES = { kim: "👑 Kim ko'proq?", uyoki: '⚖️ U yoki bu', hayoq: "✅ Ha / Yo'q", reyting: '🔢 Reyting 1–10', variant: '📋 Variantlar' };
  function readyQ(t) {
    if (t === 'kim') return { t: t, text: rnd(READY.kim) };
    if (t === 'uyoki') { var p = rnd(READY.uyoki); return { t: t, text: p[0] + ' yoki ' + p[1] + '?', opts: p.slice() }; }
    if (t === 'hayoq') return { t: t, text: rnd(READY.hayoq) };
    if (t === 'reyting') return { t: t, text: rnd(READY.reyting) };
    var v = rnd(READY.variant); return { t: t, text: v[0], opts: v[1].slice() };
  }

  // ---------- Holat ----------
  var S = { screen: 'home', room: null, poll: null, draft: null, pollTimer: null, polls: 0, busy: false, pending: null };

  function go(screen) {
    S.screen = screen;
    stopPolling();
    render();
    window.scrollTo(0, 0);
    if (tg && tg.BackButton) { if (screen === 'home') tg.BackButton.hide(); else tg.BackButton.show(); }
  }

  // ---------- Ekranlar ----------
  function render() {
    var h = '';
    switch (S.screen) {
      case 'home': h = homeView(); break;
      case 'name': h = nameView(); break;
      case 'create': h = createView(); break;
      case 'room': h = roomView(); break;
      case 'poll': h = pollView(); break;
      case 'notg': h = noTgView(); break;
      case 'error': h = '<div class="hero" style="padding-top:20vh">' + '<div class="logo">' + CROWN + '</div><h2 class="center">' + esc(S.error) + '</h2></div><button class="primary" data-act="home">Bosh sahifa</button>'; break;
    }
    $app.innerHTML = h;
  }

  function homeView() {
    return '<div class="hero"><div class="logo">' + CROWN + '</div><h1>Tojli</h1><p class="muted center">Do\'stlar bilan "Kim ko\'proq?" o\'yini 👑</p></div>' +
      '<button class="menu-card" data-act="newLive"><span class="ic">' + ICON.play + '</span><span><b>Jonli o\'yin</b><span>Do\'stlar bilan hozir birga o\'ynash</span></span></button>' +
      '<button class="menu-card" data-act="newPoll"><span class="ic">' + ICON.poll + '</span><span><b>Ommaviy so\'rovnoma</b><span>Profilga qo\'yiladigan havola · 6–48 soat</span></span></button>' +
      '<p class="label">Xona kodi bilan kirish</p>' +
      '<div class="card stack"><input id="joinCode" maxlength="6" placeholder="Masalan: KX7Q2" autocomplete="off" style="text-transform:uppercase;letter-spacing:3px;font-weight:600"><button class="primary" data-act="joinCode">Kirish</button></div>' +
      '<p class="hint center">🔒 Anonim rejimda kim nimaga ovoz bergani hech kimga ko\'rinmaydi. O\'yin tugagach ovozlar bazadan o\'chiriladi.</p>' +
      '<div class="spacer"></div><p class="small muted center">Tojli v' + VERSION + '</p>';
  }

  function nameView() {
    return '<div class="hero" style="padding-top:12vh"><div class="logo">' + CROWN + '</div><h2 class="center">Ismingiz nima?</h2><p class="muted center">Do\'stlaringiz sizni shu ism bilan ko\'radi</p></div>' +
      '<div class="card stack"><label for="gname" class="small muted">Ism</label><input id="gname" maxlength="30" placeholder="Masalan: Zilola" autocomplete="name"><button class="primary" data-act="saveName">Davom etish</button></div>' +
      '<a class="btn secondary" href="https://t.me/' + BOT + '">Telegram orqali ochish</a>';
  }

  function noTgView() {
    return '<div class="hero" style="padding-top:16vh"><div class="logo">' + CROWN + '</div><h2 class="center">Telegram orqali oching</h2><p class="muted center">O\'yin yoki so\'rovnoma yaratish uchun ilovani Telegram ichida oching. Natijalarni bot sizga yuboradi.</p></div>' +
      '<a class="btn primary" href="https://t.me/' + BOT + '">@' + BOT + ' ni ochish</a><button class="ghost" data-act="home">Orqaga</button>';
  }

  // --- Yaratish ---
  function newDraft(mode) {
    var types = mode === 'live' ? ['kim', 'kim', 'kim', 'uyoki', 'hayoq'] : ['uyoki', 'uyoki', 'hayoq', 'reyting', 'variant'];
    var used = {};
    var qs = types.map(function (t) {
      var q, n = 0; do { q = readyQ(t); n++; } while (used[q.text] && n < 20);
      used[q.text] = 1; return q;
    });
    return { mode: mode, title: '', anon: true, hours: 24, questions: qs };
  }

  function qEditor(q, i) {
    var types = S.draft.mode === 'live' ? ['kim', 'uyoki', 'hayoq', 'reyting', 'variant'] : ['uyoki', 'hayoq', 'reyting', 'variant'];
    var h = '<div class="card qedit"><div class="qhead"><b style="min-width:62px">' + (i + 1) + '-savol</b>' +
      '<select data-act="qtype" data-i="' + i + '" aria-label="Savol turi">' + types.map(function (t) { return '<option value="' + t + '"' + (q.t === t ? ' selected' : '') + '>' + TYPE_NAMES[t] + '</option>'; }).join('') + '</select>' +
      '<button class="icon-btn" data-act="qdice" data-i="' + i + '" aria-label="Boshqa tayyor savol">' + ICON.dice + '</button>' +
      (S.draft.questions.length > 1 ? '<button class="icon-btn" data-act="qdel" data-i="' + i + '" aria-label="Savolni o\'chirish">' + ICON.x + '</button>' : '') + '</div>' +
      '<input data-act="qtext" data-i="' + i + '" maxlength="120" value="' + esc(q.text) + '" placeholder="Savolingizni yozing" aria-label="Savol matni">';
    if (q.t === 'uyoki' || q.t === 'variant') {
      var opts = q.opts || [];
      h += '<div class="' + (q.t === 'uyoki' ? 'pair' : 'stack') + '">' + opts.map(function (o, k) {
        return '<input data-act="qopt" data-i="' + i + '" data-k="' + k + '" maxlength="40" value="' + esc(o) + '" placeholder="' + (k + 1) + '-variant" aria-label="' + (k + 1) + '-variant">';
      }).join('') + '</div>';
      if (q.t === 'variant' && opts.length < 4) h += '<button class="ghost" data-act="qaddopt" data-i="' + i + '">+ Variant qo\'shish</button>';
    }
    if (q.t === 'kim') h += '<p class="hint">Variantlar — xonadagi do\'stlaringiz ismlari</p>';
    if (q.t === 'reyting') h += '<p class="hint">Har kim 1 dan 10 gacha baho beradi, o\'rtachasi chiqadi</p>';
    return h + '</div>';
  }

  function createView() {
    var d = S.draft, live = d.mode === 'live';
    var h = '<h1>' + (live ? 'Jonli o\'yin' : 'Ommaviy so\'rovnoma') + '</h1>' +
      '<p class="muted">' + (live ? 'Tayyor savollarni qoldiring yoki o\'zingiz yozing (ko\'pi bilan 5 ta).' : 'Havolani profilingizga qo\'ying — odamlar muddat tugaguncha ovoz beradi.') + '</p>';
    if (!live) h += '<p class="label">Sarlavha</p><input data-act="ptitle" maxlength="80" value="' + esc(d.title) + '" placeholder="Masalan: Meni qanchalik bilasiz?">';
    h += '<p class="label">Savollar</p>' + d.questions.map(qEditor).join('');
    if (d.questions.length < 5) h += '<button class="secondary" data-act="qadd">+ Savol qo\'shish</button>';
    h += '<p class="label">Ovozlar</p><div class="seg"><button data-act="anon" data-v="1" class="' + (d.anon ? 'on' : '') + '">🟢 Anonim</button><button data-act="anon" data-v="0" class="' + (!d.anon ? 'on' : '') + '">🔴 Ochiq</button></div>' +
      '<p class="hint">' + (d.anon ? 'Kim nimaga ovoz bergani hech kimga, hatto sizga ham ko\'rinmaydi.' : (live ? 'Natijada kim nimaga ovoz bergani hammaga ko\'rinadi. Qatnashchilar buni qizil yozuvda ko\'radi.' : 'Kim nima deb javob bergani faqat sizga ko\'rinadi. Qatnashchilar buni qizil yozuvda ko\'radi.')) + '</p>';
    if (!live) h += '<p class="label">Qancha vaqtdan keyin tugaydi</p><div class="chips">' + [6, 12, 24, 48].map(function (x) { return '<button data-act="hours" data-v="' + x + '" class="' + (d.hours === x ? 'on' : '') + '">' + x + ' soat</button>'; }).join('') + '</div>';
    h += '<button class="primary" data-act="create"' + (S.busy ? ' disabled' : '') + '>' + (live ? 'Xona yaratish' : 'So\'rovnomani yaratish') + '</button>' +
      '<p class="hint center">Tugagach natijalarni @' + BOT + ' sizga yuboradi va ovozlar bazadan o\'chiriladi 🗑</p>';
    return h;
  }

  // --- Jonli xona ---
  function progress(r) {
    var h = '<div class="progress">'; for (var i = 0; i < r.total; i++) h += '<i class="' + (i <= r.qi ? 'on' : '') + '"></i>'; return h + '</div>';
  }
  function reportBtn(kind, ref, qi, q) {
    return q && q.custom ? '<button class="report" data-act="report" data-kind="' + kind + '" data-ref="' + esc(ref) + '" data-qi="' + qi + '">🚩 Shikoyat qilish</button>' : '';
  }

  function resultBlock(res, showVoters) {
    if (res.t === 'reyting') {
      var h = '<div class="card center"><p class="muted small">O\'rtacha baho</p><p style="font-size:44px;font-weight:700;color:var(--accent)">' + (res.avg == null ? '—' : res.avg) + '</p><p class="muted small">' + res.total + ' ta ovoz</p></div>';
      if (showVoters && res.items && res.items.length) h += '<div class="list">' + res.items.map(function (x) { return '<div class="row"><span style="flex:1">' + esc(x.label) + '</span><b>' + x.n + '</b></div>'; }).join('') + '</div>';
      return h;
    }
    var max = Math.max.apply(null, res.items.map(function (x) { return x.n; }).concat([1]));
    if (!res.total) return '<div class="card center muted">Hali ovoz yo\'q</div>';
    return '<div class="card stack">' + res.items.map(function (x, k) {
      var pct = res.total ? Math.round(x.n * 100 / res.total) : 0;
      var lead = (res.t === 'kim' && k === 0 && x.n === max && x.n > 0 ? '👑 ' : '');
      var av = res.t === 'kim' ? avatar(x.label, x.key, x.photo, 28) : '';
      return '<div><div class="bar"><div class="fill" style="width:' + pct + '%"></div>' + av + '<span>' + lead + esc(x.label) + '</span><b>' + x.n + '</b></div>' +
        (showVoters && x.voters && x.voters.length ? '<p class="voters">' + x.voters.map(esc).join(', ') + '</p>' : '') + '</div>';
    }).join('') + '</div>';
  }

  function roomView() {
    var r = S.room;
    if (!r) return '<div class="center muted" style="padding-top:40vh">Yuklanmoqda…</div>';
    var h = banner(r.anon, 'r' + r.code);

    if (r.state === 'lobby') {
      h += '<div class="hero"><div class="logo">' + CROWN + '</div><p class="muted">Xona kodi</p><div class="code">' + esc(r.code) + '</div>' +
        '<p class="muted">' + r.players.length + ' kishi qo\'shildi · ' + r.total + ' ta savol</p></div>' +
        '<p class="label">O\'yinchilar</p><div class="list">' + r.players.map(function (p) {
          return '<div class="row">' + avatar(p.name, p.uid, p.photo) + '<span style="flex:1">' + esc(p.name) + (p.uid === r.me.uid ? ' <span class="muted">(siz)</span>' : '') + '</span>' + (p.uid === r.players[0].uid ? '<span class="small" style="color:var(--accent)">boshlovchi</span>' : '') + '</div>';
        }).join('') + '</div>' +
        '<button class="secondary" data-act="invite">Do\'stlarni taklif qilish</button>' +
        '<button class="ghost" data-act="copyRoom">Havolani nusxalash</button><div class="spacer"></div>';
      h += r.owner
        ? '<button class="primary" data-act="start"' + (r.players.length < 2 || S.busy ? ' disabled' : '') + '>' + (r.players.length < 2 ? 'Kamida 2 kishi kerak' : 'O\'yinni boshlash') + '</button>'
        : '<p class="muted center">Boshlovchi o\'yinni boshlashini kuting… ⏳</p>';
      return h;
    }

    if (r.state === 'vote' || r.state === 'reveal') {
      var q = r.question;
      h += '<div class="qhead" style="justify-content:space-between"><span class="muted small">Savol ' + (r.qi + 1) + ' / ' + r.total + '</span><span class="small" style="color:var(--accent);font-weight:600">' + (r.state === 'vote' ? r.voted + ' / ' + r.players.length + ' ovoz berdi' : 'Natija') + '</span></div>' + progress(r) +
        '<div class="card center" style="padding:24px 16px"><h2>' + esc(q.text) + '</h2></div>' + reportBtn('room', r.code, r.qi, q);
      if (r.state === 'vote') {
        if (r.mine || !r.joined) {
          h += '<div class="card center stack"><div style="color:var(--green)">' + ICON.check + '</div><b>' + (r.joined ? 'Ovozingiz qabul qilindi' : 'Siz bu savolni kuzatyapsiz') + '</b><p class="muted">Boshqalar ovoz berishini kutamiz (' + r.voted + ' / ' + r.players.length + ')</p></div>';
        } else {
          h += choicesView(q, S.pending);
        }
        if (r.owner) h += '<div class="spacer"></div><button class="secondary" data-act="reveal">Natijani hozir ko\'rsatish</button>';
      } else {
        h += resultBlock(r.reveal, !r.anon);
        h += '<div class="spacer"></div>' + (r.owner
          ? '<button class="primary" data-act="next"' + (S.busy ? ' disabled' : '') + '>' + (r.qi + 1 < r.total ? 'Keyingi savol' : 'O\'yinni yakunlash 👑') + '</button>'
          : '<p class="muted center">Boshlovchi keyingi savolga o\'tkazadi… ⏳</p>');
      }
      return h;
    }

    // Tugadi
    var mine = [];
    (r.final || []).forEach(function (res) {
      if (res.t === 'kim' && res.items.length && res.items[0].n > 0) {
        var top = res.items[0].n;
        res.items.forEach(function (x) { if (x.n === top && x.key === r.me.uid) mine.push(res.text.replace(/^Kim(ning)?\s*/i, '').replace(/\?$/, '')); });
      }
    });
    h += '<div class="crown-card"><div class="crown-av"><span class="crown-ic">' + CROWN + '</span>' + avatar(r.me.name, r.me.uid, r.me.photo, 96) + '</div><h2>' + esc(r.me.name) + '</h2>' +
      (mine.length ? '<div>' + mine.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div><p class="muted small">Do\'stlaring seni shunday tanladi 👑</p>'
        : '<p class="muted">Bu safar toj boshqaga nasib qildi. Keyingisida! 😄</p>') + '</div>' +
      '<button class="primary" data-act="shareCrown">Do\'stlarga ulashish</button>' +
      '<p class="label">Barcha natijalar</p>' + (r.final || []).map(function (res) {
        return '<div class="stack"><b>' + esc(res.text) + '</b>' + resultBlock(res, !r.anon) + '</div>';
      }).join('') +
      '<p class="hint center">🗑 O\'yin tugadi, ovozlar bazadan o\'chirildi.</p><button class="secondary" data-act="newLive">Yangi o\'yin</button><button class="ghost" data-act="home">Bosh sahifa</button>';
    return h;
  }

  function choicesView(q, pending, qi) {
    var a = qi == null ? '' : ' data-qi="' + qi + '"';
    var sel = function (k) { return String(pending) === String(k) ? ' sel' : ''; };
    if (q.t === 'kim') {
      if (!q.people.length) return '<div class="card muted center">Ovoz berish uchun boshqa o\'yinchilar kerak</div>';
      return '<div class="list">' + q.people.map(function (p) { return '<button class="choice' + sel(p.uid) + '" data-act="vote" data-c="' + esc(p.uid) + '"' + a + '>' + avatar(p.name, p.uid, p.photo) + esc(p.name) + '</button>'; }).join('') + '</div>';
    }
    if (q.t === 'uyoki') return '<div class="pair">' + q.opts.map(function (o, k) { return '<button class="big' + sel(k) + '" data-act="vote" data-c="' + k + '"' + a + '>' + esc(o) + '</button>'; }).join('') + '</div>';
    if (q.t === 'hayoq') return '<div class="pair"><button class="big' + sel('ha') + '" data-act="vote" data-c="ha"' + a + '>✅ Ha</button><button class="big' + sel('yoq') + '" data-act="vote" data-c="yoq"' + a + '>❌ Yo\'q</button></div>';
    if (q.t === 'reyting') { var h = '<div class="grid10">'; for (var n = 1; n <= 10; n++) h += '<button class="' + sel(n).trim() + '" data-act="vote" data-c="' + n + '"' + a + '>' + n + '</button>'; return h + '</div>'; }
    return '<div class="list">' + q.opts.map(function (o, k) { return '<button class="choice' + sel(k) + '" data-act="vote" data-c="' + k + '"' + a + '>' + esc(o) + '</button>'; }).join('') + '</div>';
  }

  // --- Ommaviy so'rovnoma ---
  function leftText(iso) {
    var ms = new Date(iso) - Date.now(); if (ms <= 0) return 'tugadi';
    var h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    return (h ? h + ' soat ' : '') + m + ' daqiqa qoldi';
  }
  function pollView() {
    var p = S.poll;
    if (!p) return '<div class="center muted" style="padding-top:40vh">Yuklanmoqda…</div>';
    var h = banner(p.anon, 'p' + p.id) +
      '<div class="hero"><div class="logo">' + ICON.poll.replace('width="24" height="24"', 'width="34" height="34"') + '</div><h1 class="center">' + esc(p.title) + '</h1>' +
      '<p class="muted center">' + esc(p.ownerName) + ' · ⏳ ' + leftText(p.expiresAt) + ' · ' + p.voters + ' kishi qatnashdi</p></div>';
    if (p.owner) {
      h += '<div class="card stack"><b>Havolani profilingizga qo\'ying 🔗</b><p class="hint">Telegram bio, Instagram yoki kanalingizga joylang. Muddat tugagach natijani bot yuboradi.</p>' +
        '<input readonly value="' + esc(pollLink(p.id)) + '" aria-label="So\'rovnoma havolasi"><div class="pair"><button class="secondary" style="background:var(--bg)" data-act="copyPoll">Nusxalash</button><button class="primary" data-act="sharePoll">Ulashish</button></div></div>';
    }
    if (!p.answered) {
      S.pollAns = S.pollAns || [];
      h += p.questions.map(function (q, i) {
        return '<div class="stack"><div class="card"><p class="muted small">' + (i + 1) + ' / ' + p.questions.length + '</p><h2 style="font-size:19px;margin-top:4px">' + esc(q.text) + '</h2></div>' + reportBtn('poll', p.id, i, q) + choicesView(q, S.pollAns[i], i) + '</div>';
      }).join('') + '<button class="primary" data-act="pollSubmit"' + (S.busy ? ' disabled' : '') + '>Javoblarni yuborish</button>';
    } else {
      h += '<div class="card center stack"><div style="color:var(--green)">' + ICON.check + '</div><b>Rahmat! Javobingiz qabul qilindi</b></div>';
    }
    if (p.results) {
      h += '<p class="label">Natijalar' + (p.owner ? ' (faqat siz va javob berganlar ko\'radi)' : '') + '</p>' + p.results.map(function (res) {
        return '<div class="stack"><b>' + esc(res.text) + '</b>' + resultBlock(res, false) + '</div>';
      }).join('');
      if (p.details && p.details.length) {
        h += '<p class="label">Kim nima dedi (faqat sizga ko\'rinadi)</p><div class="list">' + p.details.map(function (d) {
          return '<div class="row" style="flex-direction:column;align-items:flex-start;gap:4px"><b>' + esc(d.name) + '</b><span class="small muted">' + (d.answers || []).map(function (a, i) {
            var q = p.questions[i]; var lab = a;
            if (q.t === 'uyoki' || q.t === 'variant') lab = q.opts[a]; if (q.t === 'hayoq') lab = a === 'ha' ? 'Ha' : "Yo'q";
            return (i + 1) + ') ' + esc(lab);
          }).join(' · ') + '</span></div>';
        }).join('') + '</div>';
      }
      h += '<button class="ghost" data-act="pollRefresh">Yangilash</button>';
    }
    h += '<button class="ghost" data-act="home">Bosh sahifa</button>';
    return h;
  }

  // ---------- Amallar ----------
  function setRoom(r) { if (r && !r.same) { S.room = r; if (S.screen === 'room') render(); } }

  function openRoom(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return;
    if (!inTg && !guestToken()) { S.after = { room: code }; return go('name'); }
    S.room = null; S.pending = null; go('room');
    api('/api/room?code=' + code).then(function (r) {
      S.room = r;
      if (!r.joined && r.state !== 'done') return api('/api/room', { a: 'join', code: code }).then(function (r2) { S.room = r2; render(); startPolling(); });
      render(); startPolling();
    }).catch(fatal);
  }

  function openPoll(id) {
    if (!inTg && !guestToken()) { S.after = { poll: id }; return go('name'); }
    S.poll = null; S.pollAns = []; go('poll');
    api('/api/poll?id=' + encodeURIComponent(id)).then(function (p) { S.poll = p; render(); }).catch(fatal);
  }

  function fatal(e) { S.error = e.message || 'Xatolik yuz berdi'; go('error'); }

  function startPolling() {
    stopPolling();
    if (!S.room || S.room.state === 'done') return;
    S.pollTimer = setInterval(function () {
      if (document.hidden || !S.room || S.screen !== 'room') return;
      S.polls++;
      var full = S.polls % 6 === 0; // vaqti-vaqti bilan to'liq yangilash
      api('/api/room?code=' + S.room.code + (full ? '' : '&v=' + S.room.version)).then(function (r) {
        if (r.same) return;
        var changedQ = !S.room || r.qi !== S.room.qi || r.state !== S.room.state;
        if (changedQ) S.pending = null;
        if (r.version !== S.room.version || full) { S.room = r; render(); if (changedQ) haptic(); }
        if (r.state === 'done') stopPolling();
      }).catch(function () {});
    }, 2000);
  }
  function stopPolling() { if (S.pollTimer) clearInterval(S.pollTimer); S.pollTimer = null; }

  function roomAction(a, extra) {
    if (S.busy) return;
    S.busy = true; render();
    var body = Object.assign({ a: a, code: S.room.code }, extra || {});
    api('/api/room', body).then(function (r) {
      S.busy = false; S.room = r; render(); startPolling();
      if (a === 'vote') haptic('ok');
    }).catch(function (e) { S.busy = false; S.pending = null; render(); toast(e.message); });
  }

  function collectDraft() {
    var d = S.draft;
    return d.questions.map(function (q) {
      var o = { t: q.t, text: q.text, custom: !!q.custom };
      if (q.t === 'uyoki' || q.t === 'variant') o.opts = (q.opts || []).filter(function (x) { return String(x).trim(); });
      return o;
    });
  }

  function create() {
    var d = S.draft;
    if (!inTg) return go('notg');
    S.busy = true; render();
    var req = d.mode === 'live'
      ? api('/api/room', { a: 'create', questions: collectDraft(), anon: d.anon })
      : api('/api/poll', { a: 'create', title: d.title, questions: collectDraft(), anon: d.anon, hours: d.hours });
    req.then(function (r) {
      S.busy = false; haptic('ok');
      if (d.mode === 'live') { S.room = r; S.pending = null; go('room'); startPolling(); }
      else { S.poll = r; S.pollAns = []; go('poll'); }
    }).catch(function (e) { S.busy = false; render(); toast(e.message); });
  }

  // Hodisalar (bitta joyda)
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]'); if (!el) return;
    var act = el.getAttribute('data-act'), i = Number(el.getAttribute('data-i'));
    switch (act) {
      case 'home': go('home'); break;
      case 'newLive': if (!inTg) return go('notg'); S.draft = newDraft('live'); go('create'); break;
      case 'newPoll': if (!inTg) return go('notg'); S.draft = newDraft('poll'); go('create'); break;
      case 'joinCode': openRoom(document.getElementById('joinCode').value); break;
      case 'saveName': {
        var n = document.getElementById('gname').value.trim();
        if (!n) return toast('Ismingizni yozing');
        api('/api/misc', { a: 'guest', name: n }).then(function (g) {
          try { localStorage.setItem('tojli_guest', g.token); } catch (e) {}
          var aft = S.after || {}; S.after = null;
          if (aft.room) openRoom(aft.room); else if (aft.poll) openPoll(aft.poll); else go('home');
        }).catch(function (e) { toast(e.message); });
        break;
      }
      case 'closeBanner': try { sessionStorage.setItem('bn_' + el.getAttribute('data-key'), '1'); } catch (e) {} el.closest('.banner').remove(); break;
      case 'qdice': { var t = S.draft.questions[i].t; S.draft.questions[i] = readyQ(t); render(); haptic(); break; }
      case 'qdel': S.draft.questions.splice(i, 1); render(); break;
      case 'qadd': S.draft.questions.push(readyQ(S.draft.mode === 'live' ? 'kim' : 'uyoki')); render(); break;
      case 'qaddopt': { var q = S.draft.questions[i]; q.opts = q.opts || []; if (q.opts.length < 4) q.opts.push(''); q.custom = true; render(); break; }
      case 'anon': S.draft.anon = el.getAttribute('data-v') === '1'; render(); break;
      case 'hours': S.draft.hours = Number(el.getAttribute('data-v')); render(); break;
      case 'create': create(); break;
      case 'invite': share(roomLink(S.room.code), '👑 "Kim ko\'proq?" o\'yiniga qo\'shil! Xona kodi: ' + S.room.code); break;
      case 'copyRoom': copy(roomLink(S.room.code)); break;
      case 'start': roomAction('start'); break;
      case 'reveal': roomAction('reveal'); break;
      case 'next': roomAction('next'); break;
      case 'vote': {
        var c = el.getAttribute('data-c');
        if (el.hasAttribute('data-qi')) { var k = Number(el.getAttribute('data-qi')); S.pollAns[k] = c; haptic(); render(); break; }
        S.pending = c; roomAction('vote', { qi: S.room.qi, choice: c }); break;
      }
      case 'shareCrown': {
        var titles = Array.prototype.map.call(document.querySelectorAll('.crown-card .tag'), function (x) { return x.textContent; });
        share('https://t.me/' + BOT, titles.length ? '👑 Do\'stlarim meni tanladi: ' + titles.join(', ') + '! Sen ham o\'ynab ko\'r:' : '👑 Do\'stlar bilan "Kim ko\'proq?" o\'ynadik! Sen ham sinab ko\'r:');
        break;
      }
      case 'report':
        api('/api/misc', { a: 'report', kind: el.getAttribute('data-kind'), ref: el.getAttribute('data-ref'), qi: Number(el.getAttribute('data-qi')) })
          .then(function () { toast('Rahmat! Admin tekshiradi 🛡'); el.remove(); }).catch(function (e) { toast(e.message); });
        break;
      case 'copyPoll': copy(pollLink(S.poll.id)); break;
      case 'sharePoll': share(pollLink(S.poll.id), '📋 ' + S.poll.title + ' — javob berib ko\'r! Ovozlar sir saqlanadi 🔒'); break;
      case 'pollRefresh': openPoll(S.poll.id); break;
      case 'pollSubmit': {
        var p = S.poll, ans = p.questions.map(function (_, k) { return S.pollAns[k]; });
        if (ans.some(function (x) { return x == null; })) return toast('Hamma savollarga javob bering');
        S.busy = true; render();
        api('/api/poll', { a: 'vote', id: p.id, answers: ans }).then(function (r) { S.busy = false; S.poll = r; haptic('ok'); render(); window.scrollTo(0, 0); })
          .catch(function (e) { S.busy = false; render(); toast(e.message); });
        break;
      }
    }
  });

  // Matn kiritish (qayta chizmasdan, fokus yo'qolmasin)
  document.addEventListener('input', function (ev) {
    var el = ev.target, act = el.getAttribute && el.getAttribute('data-act'); if (!act || !S.draft) return;
    var i = Number(el.getAttribute('data-i')), q = S.draft.questions[i];
    if (act === 'qtext') { q.text = el.value; q.custom = true; }
    if (act === 'qopt') { q.opts[Number(el.getAttribute('data-k'))] = el.value; q.custom = true; }
    if (act === 'ptitle') S.draft.title = el.value;
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target; if (el.getAttribute('data-act') !== 'qtype') return;
    var i = Number(el.getAttribute('data-i')); S.draft.questions[i] = readyQ(el.value); render();
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && ev.target.id === 'joinCode') openRoom(ev.target.value);
    if (ev.key === 'Enter' && ev.target.id === 'gname') document.querySelector('[data-act="saveName"]').click();
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && S.screen === 'room' && S.room && S.room.state !== 'done') {
      api('/api/room?code=' + S.room.code).then(function (r) { S.room = r; render(); }).catch(function () {});
    }
  });

  // ---------- Ishga tushirish ----------
  function boot() {
    if (tg) {
      try {
        tg.ready(); tg.expand();
        if (tg.colorScheme === 'dark') document.documentElement.classList.add('dark');
        var bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
        tg.setHeaderColor && tg.setHeaderColor(bg); tg.setBackgroundColor && tg.setBackgroundColor(bg);
        tg.BackButton.onClick(function () { go('home'); });
      } catch (e) {}
    }
    var url = new URLSearchParams(location.search);
    var sp = (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || url.get('tgWebAppStartParam') || '';
    var room = url.get('r') || (sp.indexOf('r_') === 0 ? sp.slice(2) : '');
    var poll = url.get('p') || (sp.indexOf('p_') === 0 ? sp.slice(2) : '');
    if (room) return openRoom(room);
    if (poll) return openPoll(poll);
    go('home');
  }
  boot();
})();
