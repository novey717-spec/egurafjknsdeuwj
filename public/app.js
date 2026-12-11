/* Tojli — "Kim ko'proq?" o'yini (Telegram Mini App). v2 dizayn */
(function () {
  'use strict';
  var VERSION = '4.14.0';
  var MAXQ = 10;
  var BOT = 'tojlibot';
  var tg = window.Telegram && window.Telegram.WebApp;
  var inTg = !!(tg && tg.initData);
  var tgUser = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || null;
  var $app = document.getElementById('app');

  // ---------- Yordamchilar ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function crown(size, cls) { return '<svg class="' + (cls || '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 8l4.5 3.5L12 4l4.5 7.5L21 8l-2 11H5L3 8z"/></svg>'; }
  var I = {
    poll: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
    key: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="4" y="9" width="16" height="11" rx="2"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg>',
    lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    checkBig: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>'
  };
  var BADIMG = {};
  window.__tjBad = function (img) { BADIMG[img.getAttribute('src')] = 1; img.remove(); };
  var COLORS = ['#E8833A', '#C0469A', '#2E9D5B', '#5B6BD6', '#C2554B', '#1E88A8', '#8E5BC2', '#B07A1E'];
  function avatar(name, uid, photo, size) {
    var h = 0, s = String(uid || name); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    var st = 'background:' + COLORS[h % COLORS.length] + (size ? ';width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.4) + 'px' : '');
    var img = photo && /^https:\/\//.test(photo) && !BADIMG[photo] ? '<img src="' + esc(photo) + '" alt="" decoding="async" referrerpolicy="no-referrer" onerror="window.__tjBad(this)">' : '';
    return '<span class="av" data-notr style="' + st + '">' + esc(window.TojCity && TojCity.initial ? TojCity.initial(name) : (name || '?').trim().charAt(0).toUpperCase()) + img + '</span>';
  }
  var BANK_T = null;
  // ---------- Til (uzc / uz / ru / en) ----------
  // uzc — o'zbekcha kirill: alohida lug'at yo'q, o'zbekcha matn ekranga chiqishda harfma-harf o'giriladi (cyr.js)
  // Ilova matnlari o'zbekcha yozilgan; boshqa tilda ekranga chiqishdan oldin lug'at (i18n.js) bo'yicha almashtiriladi.
  var LANG = (function () { try { return localStorage.getItem('tojli_lang') || ''; } catch (e) { return ''; } })();
  // Birinchi ochilishda: ruscha Telegram — ruscha, qolgan hammasi (inglizcha Telegram ham) — o'zbekcha. Til tanlash ekranida o'zgartirsa bo'ladi
  function guessLang() { var c = (tgUser && tgUser.language_code) || navigator.language || ''; c = String(c).slice(0, 2).toLowerCase(); return ['ru', 'kk', 'ky', 'tg', 'be', 'uk'].indexOf(c) >= 0 ? 'ru' : 'uzc'; }
  var LANGS4 = [['uzc', 'Ўзбекча'], ['uz', "O'zbekcha"], ['ru', 'Русский'], ['en', 'English']];
  function htmlLang() { document.documentElement.lang = LANG === 'uzc' ? 'uz-Cyrl' : (LANG || 'uz'); }
  // Ilgari o'zbekchada (lotin) yurganlar bir marta kirillchaga o'tadi; keyin o'zi lotinni tanlasa — shunday qoladi
  (function () { try { if (!localStorage.getItem('tojli_cyr1')) { if (LANG === 'uz') { LANG = 'uzc'; localStorage.setItem('tojli_lang', 'uzc'); localStorage.setItem('tojli_cyr_sync', '1'); } localStorage.setItem('tojli_cyr1', '1'); } } catch (e) {} })();
  // Ismlar o'girilmaydi: holatdagi (S) barcha ismlardan himoya ifodasi tuziladi
  var PROT = null, PROT_KEY = '';
  var NAME_KEYS = { name: 1, nick: 1, ownerName: 1, owner_name: 1, resetName: 1, from_name: 1, fromName: 1, first_name: 1, by: 1, username: 1 };
  function protNames() {
    var out = [], msgs = [], seen = 0;
    (function walk(o, d) {
      if (!o || d > 6 || seen > 4000) return;
      if (Array.isArray(o)) { for (var i = 0; i < o.length && i < 600; i++) if (o[i] && typeof o[i] === 'object') walk(o[i], d + 1); return; }
      if (Object.getPrototypeOf(o) !== Object.prototype) return;
      for (var k in o) { var v = o[k]; seen++; if (typeof v === 'string') { if (NAME_KEYS[k] && v.length < 80) out.push(v); else if (k === 'msg' && v.length < 200) msgs.push(v); } else if (v && typeof v === 'object') walk(v, d + 1); }
    })(S, 0);
    if (tgUser) { out.push(tgUser.first_name || ''); out.push(((tgUser.first_name || '') + ' ' + (tgUser.last_name || '')).trim()); if (tgUser.username) out.push(tgUser.username); }
    var key = out.join('\u0001') + '\u0002' + msgs.join('\u0001');
    if (key !== PROT_KEY) { PROT_KEY = key; PROT = window.uzCyrRe ? uzCyrRe(out, msgs) : null; } // tilaklar (msg) odam yozganidek qoladi
    return PROT;
  }
  window.__tojTr = function (s) { return tr(s); }; // city.js (canvas) uchun
  function tr(s) {
    if (LANG === 'uzc') return typeof s === 'string' && window.uzCyr ? uzCyr(s, PROT) : s;
    if (!LANG || LANG === 'uz' || !window.I18N || !I18N[LANG] || s == null) return s;
    var D = I18N[LANG], k = String(s), core = k.trim();
    if (!core) return s;
    var lead = k.slice(0, k.indexOf(core)), trail = k.slice(k.indexOf(core) + core.length);
    if (Object.prototype.hasOwnProperty.call(D.t, core)) return lead + D.t[core] + trail;
    for (var i = 0; i < D.p.length; i++) { if (D.p[i][0].test(core)) return lead + core.replace(D.p[i][0], D.p[i][1]) + trail; }
    return s;
  }
  function trDom(root) {
    if (LANG === 'uzc') {
      if (!window.uzCyr) return;
      protNames();
      // til tugmalari ([data-notr]) va odam yozayotgan maydonlar o'girilmaydi
      var wk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (x) { var p = x.parentNode; return p && (p.nodeName === 'TEXTAREA' || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || (p.closest && p.closest('[data-notr]'))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), m, ls = [];
      while ((m = wk.nextNode())) ls.push(m);
      ls.forEach(function (x) { var v = uzCyr(x.nodeValue, PROT); if (v !== x.nodeValue) x.nodeValue = v; });
      root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(function (el) {
        if (el.closest('[data-notr]')) return;
        ['placeholder', 'aria-label', 'title'].forEach(function (a) { var v = el.getAttribute(a); if (v) { var t2 = uzCyr(v, PROT); if (t2 !== v) el.setAttribute(a, t2); } });
      });
      return;
    }
    if (!LANG || LANG === 'uz' || !window.I18N) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (x) { var v = tr(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v; });
    root.querySelectorAll('[placeholder],[aria-label]').forEach(function (el) {
      ['placeholder', 'aria-label'].forEach(function (a) { var v = el.getAttribute(a); if (v) { var t = tr(v); if (t !== v) el.setAttribute(a, t); } });
    });
  }
  function toast(msg) {
    msg = tr(msg);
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
    if (data && LANG) data.lang = LANG;
    return fetch(path, data ? { method: 'POST', headers: headers(), body: JSON.stringify(data) } : { headers: headers() })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Xatolik'); e.status = r.status; e.data = j; throw e; } return j; }); });
  }
  function roomLink(code) { return 'https://t.me/' + BOT + '?startapp=r_' + code; }
  function pollLink(id) { return 'https://t.me/' + BOT + '?startapp=p_' + id; }
  function knowLink(id) { return 'https://t.me/' + BOT + '?startapp=k_' + id; }
  // Ulashish matnlari (Telegram'ga ketadigan matn — foydalanuvchi tilida)
  var SH = {
    uz: { invite: function (c) { return '👑 "Kim ko\'proq?" o\'yiniga qo\'shil! Xona kodi: ' + c; }, pollStory: "🤔 Meni qanchalik bilasan? Savollarimga javob ber — ovozing sir 🔒 ",
      won: function (t) { return '👑 Do\'stlarim meni tanladi: ' + t + '!'; }, played: "👑 Do'stlarim bilan Tojli o'ynadik!", playToo: " Sen ham o'yna 👉 @", tryToo: ' Sen ham o\'ynab ko\'r:',
      poll: function (t) { return '📋 ' + t + ' — javob berib ko\'r! Ovozlar sir saqlanadi 🔒'; },
      knowInvite: function (n) { return '👑 ' + n + ' so\'rayapti: meni qanchalik bilasan? Eng ko\'p topgan tojni oladi!'; },
      knowChallenge: function (n) { return '😏 ' + n + ': meni 10/10 bilaman deb o\'ylaysanmi? Qani, sinab ko\'r 👑'; },
      knowStory: function (c, s, t, k) { return '👑 ' + c + ' meni eng yaxshi biladi — ' + s + '/' + t + '! ' + k + ' kishi urindi. Sen ham urinib ko\'r 👉 '; },
      unvon: function (n, s, t, u, e) { return '👑 Men ' + n + 'ni ' + s + '/' + t + ' bilaman — unvonim «' + u + '» ' + e + ' Sen-chi? Sinab ko\'r:'; } },
    ru: { invite: function (c) { return '👑 Присоединяйся к игре «Кто больше?»! Код комнаты: ' + c; }, pollStory: '🤔 Насколько хорошо ты меня знаешь? Ответь на мои вопросы — голос тайный 🔒 ',
      won: function (t) { return '👑 Друзья выбрали меня: ' + t + '!'; }, played: '👑 Сыграли с друзьями в Tojli!', playToo: ' Сыграй и ты 👉 @', tryToo: ' Попробуй и ты:',
      poll: function (t) { return '📋 ' + t + ' — ответь! Голоса тайные 🔒'; },
      knowInvite: function (n) { return '👑 ' + n + ' спрашивает: насколько хорошо ты меня знаешь? Кто угадает больше всех — получит корону!'; },
      knowChallenge: function (n) { return '😏 ' + n + ': думаешь, знаешь меня на 10/10? Проверь себя 👑'; },
      knowStory: function (c, s, t, k) { return '👑 ' + c + ' знает меня лучше всех — ' + s + '/' + t + '! Пытались: ' + k + '. Попробуй и ты 👉 '; },
      unvon: function (n, s, t, u, e) { return '👑 Я знаю ' + n + ' на ' + s + '/' + t + ' — мой титул «' + u + '» ' + e + ' А ты? Проверь:'; } },
    en: { invite: function (c) { return '👑 Join the "Who is most likely?" game! Room code: ' + c; }, pollStory: '🤔 How well do you know me? Answer my questions — your vote is secret 🔒 ',
      won: function (t) { return '👑 My friends picked me: ' + t + '!'; }, played: '👑 Played Tojli with my friends!', playToo: ' Play too 👉 @', tryToo: ' Try it too:',
      poll: function (t) { return '📋 ' + t + ' — answer it! Votes are secret 🔒'; },
      knowInvite: function (n) { return '👑 ' + n + ' asks: how well do you know me? Most right answers wins the crown!'; },
      knowChallenge: function (n) { return '😏 ' + n + ': think you know me 10/10? Prove it 👑'; },
      knowStory: function (c, s, t, k) { return '👑 ' + c + ' knows me best — ' + s + '/' + t + '! ' + k + ' people tried. Try it too 👉 '; },
      unvon: function (n, s, t, u, e) { return '👑 I know ' + n + ' ' + s + '/' + t + ' — my title is “' + u + '” ' + e + ' And you? Try it:'; } }
  };
  function sh() { return SH[LANG] || SH.uz; }
  // 🎉 Chaqiruv bosqichlari — tabrik ("Qoyil!", "Wooww")
  function celebrateInvites() {
    if (!S.me) return;
    var f = S.me.friends || 0, ms = [1, 3, 5, 10, 20, 25, 30, 35, 40, 50], last = 0;
    try { last = +(localStorage.getItem('fcel') || 0); } catch (e) {}
    var hit = 0; ms.forEach(function (m) { if (f >= m) hit = m; });
    if (hit > last) {
      try { localStorage.setItem('fcel', hit); } catch (e) {}
      var words = { 1: 'Zo\'r boshlanish! Birinchi do\'st 🎉', 3: 'Qoyil! 3 do\'st chaqirding 🎉', 5: 'Wooww, qirolliging gavjum bo\'lyapti! 🔥', 10: 'Ajoyib! 10 kishi seni sinadi 👑', 20: 'Haqiqiy yulduz! 20 do\'st 🌟', 25: 'Neon davri ochildi! 25 do\'st 🌃', 30: 'Gologramma qirollik! 30 do\'st 🔮', 35: 'Qirolliging havoga ko\'tarildi! 35 do\'st 🚀', 40: 'Kiber poytaxt! 40 do\'st 👑', 50: 'Afsona! 50 kishi! 🏆' };
      setTimeout(function () { haptic('ok'); toast(words[hit] || 'Qoyil! 🎉'); }, 500);
    }
  }
  function challengeShare() {
    var mk = S.myKnow; if (!mk) { toast('Avval o\'z testingizni tuzing 👑'); newKnow(); return; }
    richShare({ kind: 'know', id: mk.id }, function () { share(knowLink(mk.id), sh().knowChallenge(myName())); });
  }
  // Chiroyli ulashish (rasm + qalin matn + tugma, "via @tojlibot"). Eski Telegram'da — oddiy havola bilan.
  function richShare(payload, fallback) {
    var can = inTg && tg.shareMessage && tg.isVersionAtLeast && tg.isVersionAtLeast('8.0');
    if (!can) return fallback();
    if (S.sharing) return; S.sharing = true;
    api('/api/misc', Object.assign({ a: 'prepShare' }, payload)).then(function (r) {
      S.sharing = false;
      tg.shareMessage(r.id, function (sent) { if (sent) { haptic('ok'); toast('Yuborildi ✅'); } });
    }).catch(function () { S.sharing = false; fallback(); });
  }
  function share(url, text) {
    if (inTg) { tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text)); return; }
    if (navigator.share) { navigator.share({ title: 'Tojli', text: text, url: url }).catch(function () {}); return; }
    copy(url);
  }
  function copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast('Nusxalandi ✅'); }, function () { window.prompt(tr('Havolani nusxalang:'), text); });
  }
  function banner(anon, key) {
    try { if (sessionStorage.getItem('bn_' + key)) return ''; } catch (e) {}
    return '<div class="banner ' + (anon ? 'green' : 'red') + '">' + (anon ? I.lock : I.eye) + '<span>' +
      (anon ? 'Ovozingiz hech kimga ko\'rinmaydi (anonim)' : 'Bergan ovozlaringiz ko\'rinadi') +
      '</span><button data-act="closeBanner" data-key="' + esc(key) + '" aria-label="Yopish">' + I.x + '</button></div>';
  }
  // ---------- Storis (Telegram shareToStory, Bot API 7.8+) ----------
  var canStory = !!(tg && tg.shareToStory && tg.isVersionAtLeast && tg.isVersionAtLeast('7.8'));
  function storyBtn(kind) {
    return canStory ? '<button class="orange" data-act="story" data-k="' + kind + '">📸 Storisga joylash</button>' : '';
  }
  function postStory(kind, text, link) {
    if (!canStory) return toast('Telegramni yangilang — eski versiyada storis ishlamaydi');
    var params = { text: String(text).slice(0, 200) };
    // Havola-vidjet faqat Telegram Premium foydalanuvchilarda ishlaydi
    if (tgUser && tgUser.is_premium && link) params.widget_link = { url: link, name: 'Tojli' };
    try { tg.shareToStory(location.origin + '/story-' + kind + (LANG === 'ru' || LANG === 'en' ? '-' + LANG : '') + '.jpg', params); haptic('ok'); }
    catch (e) { toast('Storisga joylab bo\'lmadi. Skrinshot qilib joylang 📸'); }
  }
  function cap(x) { x = String(x).trim(); return x.charAt(0).toUpperCase() + x.slice(1); }
  function ask(msg, yes) {
    msg = tr(msg);
    if (tg && tg.showConfirm && inTg) { try { return tg.showConfirm(msg, function (okk) { if (okk) yes(); }); } catch (e) {} }
    if (window.confirm(msg)) yes();
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function leftText(iso) {
    var ms = new Date(iso) - Date.now(); if (isNaN(ms)) return ''; if (ms <= 0) return 'tugadi';
    var h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    if (h >= 48) return Math.floor(h / 24) + ' kun ' + (h % 24) + ' soat qoldi';
    return (h ? h + ' soat ' : '') + m + ' daq qoldi';
  }

  // ---------- Savollar banki ----------
  var TYPES = {
    kim: { b: "👥 Do'st", n: "👥 Do'stlardan biri", ex: "Kim eng aqlli? — javob: do'stlaringning ismi" },
    uyoki: { b: '⚖️ 1 tasi', n: '⚖️ Ikkitadan biri', ex: 'Osh yoki somsa? — 2 ta javob' },
    hayoq: { b: "✅ Ha/Yo'q", n: "✅ Ha yoki Yo'q", ex: "Bugun kayfiyating yaxshimi? — Ha / Yo'q" },
    reyting: { b: '🔢 Baho', n: '🔢 1 dan 10 gacha baho', ex: "Do'stligimiz necha ballik? — 1…10" },
    variant: { b: '📋 Variant', n: '📋 Bir nechta javob', ex: 'Eng yaxshi fasl? — 3–4 ta javob' }
  };
  function badge(t) { return '<span class="badge b-' + t + '">' + TYPES[t].b + '</span>'; }
  var RAW = {
    kulgili: ['Kim doim kechikadi?', 'Kim ovqatga birinchi yuguradi?', "Kim eng ko'p uxlaydi?", "Kim telefondan bosh ko'tarmaydi?", 'Kim doim "ertadan boshlayman" deydi?', 'Kimning kulgisi eng kulgili?', "Kim kalit va telefonini ko'p yo'qotadi?", 'Kim pulni bir kunda sarflab yuboradi?'],
    kelajak: ["Kim birinchi millioner bo'ladi?", "Kim katta boshliq bo'ladi?", "Kim mashhur bo'ladi?", 'Kim birinchi biznes ochadi?', 'Kim birinchi uylanadi / turmushga chiqadi?', "Kim chet elga ko'chib ketadi?", 'Kim birinchi mashina oladi?', "Kim eng katta to'y qiladi?", 'Kim birinchi Hajga boradi?'],
    istedod: ['Kim guruhimizning lideri?', 'Kim eng mehnatkash?', 'Kim eng aqlli?', 'Kim eng chiroyli kiyinadi?', 'Kim eng mazali osh pishiradi?', "Kim eng yaxshi o'qituvchi bo'lardi?", 'Kim eng yaxshi maslahat beradi?', 'Kim eng sabrli?'],
    yaxshilik: ["Kim va'dasini hech qachon buzmaydi?", "Kim eng ko'p yordam beradi?", "Kim ota-onasini eng ko'p hurmat qiladi?", 'Kim eng saxiy?', "Kim eng sodiq do'st?", "Kim eng ko'p jilmayadi?"],
    ssenariy: ["Kim cho'l orolida yolg'iz omon qoladi?", "Kim eng yaxshi prezident bo'lardi?", 'Kim kosmosda birinchi uxlab qoladi?', 'Kim zombi chiqsa birinchi qochadi?'],
    uyoki: [['Osh', 'Somsa'], ['Choy', 'Qahva'], ['Yoz', 'Qish'], ["Tog'", 'Dengiz'], ['Kitob', 'Film'], ['Ertalab', 'Kechqurun'], ['Futbol', 'Basketbol'], ['Shahar', 'Qishloq'], ['Mashina', 'Uy'], ['Mushuk', 'It'], ['Telefon', 'Kompyuter'], ['Shirinlik', "Sho'r narsa"], ['Sayohat', 'Uyda dam olish'], ['Lavash', 'Burger'], ['Biznes', 'Ish']],
    hayoq: ["Chet elda o'qishni xohlaysizmi?", "O'z biznesingizni ochmoqchimisiz?", 'Bugun kayfiyatingiz yaxshimi?', 'Ertalab erta turishni yoqtirasizmi?', "Bu yil yangi til o'rganasizmi?", "Sport bilan shug'ullanasizmi?", "Do'stlar bilan sayohatga borasizmi?", "Kitob o'qishni yoqtirasizmi?"],
    reyting: ["Do'stligimiz necha ballik?", 'Bugungi kayfiyatingiz necha ballik?', 'Bu yil sizga necha ball berasiz?', "O'qish/ishingizdan qanchalik mamnunsiz?", 'Guruhimiz qanchalik kulgili?'],
    variant: [['Eng yaxshi fasl qaysi?', ['Bahor', 'Yoz', 'Kuz', 'Qish']], ['Dam olish kuni nima qilasiz?', ['Uxlayman', "Do'stlar bilan", 'Sport', 'Kitob']], ['Qaysi taom eng mazali?', ['Osh', 'Manti', "Lag'mon", 'Shashlik']]]
  };
  var BANK = [];
  ['kulgili', 'kelajak', 'istedod', 'yaxshilik', 'ssenariy'].forEach(function (c) { RAW[c].forEach(function (t) { BANK.push({ c: c, t: 'kim', text: t }); }); });
  RAW.uyoki.forEach(function (p) { BANK.push({ c: 'uyoki', t: 'uyoki', text: p[0] + ' yoki ' + p[1] + '?', opts: p }); });
  RAW.hayoq.forEach(function (t) { BANK.push({ c: 'hayoq', t: 'hayoq', text: t }); });
  RAW.reyting.forEach(function (t) { BANK.push({ c: 'reyting', t: 'reyting', text: t }); });
  RAW.variant.forEach(function (v) { BANK.push({ c: 'variant', t: 'variant', text: v[0], opts: v[1] }); });
  BANK = shuffle(BANK);
  var CATS_LIVE = [['hammasi', 'Hammasi'], ['kulgili', 'Kulgili'], ['kelajak', 'Kelajak'], ['istedod', "Iste'dod"], ['yaxshilik', 'Yaxshilik'], ['ssenariy', 'Ssenariy'], ['uyoki', 'U yoki bu'], ['hayoq', "Ha/Yo'q"], ['reyting', 'Reyting'], ['variant', 'Variantlar']];
  var CATS_POLL = [['hammasi', 'Hammasi'], ['uyoki', 'U yoki bu'], ['hayoq', "Ha/Yo'q"], ['reyting', 'Reyting'], ['variant', 'Variantlar']];
  function copyQ(b) { return { t: b.t, text: b.text, opts: b.opts ? b.opts.slice() : undefined, custom: false }; }

  // ---------- Holat ----------
  var S = { screen: 'home', room: null, poll: null, draft: null, pollTimer: null, polls: 0, busy: false, pending: null, myPolls: null, showJoin: false };

  function go(screen) {
    setTimeout(syncClosing, 0);
    // 👋 tanishtiruvni hali ko'rmagan odam bosh sahifaga birinchi kelganda bir marta ko'radi (havola bilan kirganlar — o'yindan keyin)
    if (screen === 'home' && !seenOb()) { S.ob = 0; screen = 'welcome'; }
    S.screen = screen;
    stopPolling();
    render(true);
    window.scrollTo(0, 0);
    if (tg && tg.BackButton) { if (screen === 'home' || screen === 'welcome') tg.BackButton.hide(); else tg.BackButton.show(); }
  }

  function render(anim) {
    var h = '';
    switch (S.screen) {
      case 'home': h = homeView(); break;
      case 'name': h = nameView(); break;
      case 'create': h = createView(); break;
      case 'room': h = roomView(); break;
      case 'poll': h = pollView(); break;
      case 'group': h = groupView(); break;
      case 'know': h = knowView(); break;
      case 'welcome': h = welcomeView(); break;
      case 'notg': h = noTgView(); break;
      case 'error': h = '<div class="done-card" style="padding-top:20vh"><span style="color:var(--gold)">' + crown(56) + '</span><h2>' + esc(S.error) + '</h2></div><button class="primary" data-act="home">Bosh sahifa</button>'; break;
    }
    var html = '<div class="stack' + (anim ? ' fade' : '') + '" style="gap:14px;flex:1">' + h + '</div>';
    var t = document.createElement('div'); t.innerHTML = html; trDom(t);
    // Ekran o'zgarmagan bo'lsa — faqat o'zgargan joylarni yangilaymiz (rasmlar qayta yuklanmaydi, miltillamaydi)
    if (anim || !$app.firstElementChild || S.lastScreen !== S.screen) { $app.innerHTML = ''; $app.appendChild(t.firstElementChild); }
    else { morph($app.firstElementChild, t.firstElementChild); }
    S.lastScreen = S.screen;
    document.body.classList.toggle('home-mode', S.screen === 'home');
    document.body.classList.toggle('snow-on', snowNow());
    var dk = darkNow();
    if (dk !== !!S.dark) {
      S.dark = dk; document.documentElement.classList.toggle('ob-mode', dk);
      try { if (tg) { var hc = dk ? '#140A24' : getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); if (tg.setHeaderColor) tg.setHeaderColor(hc); if (tg.setBackgroundColor) tg.setBackgroundColor(hc); } } catch (e) {}
    }
    mountCities();
    if (S.screen === 'home') thScroll();
  }
  // ❄️ Ekrandagi qirollikda qor rejimi yoqilganmi (butun ekran bo'ylab qor qatlami shunga qarab ko'rinadi)
  function snowNow() {
    var mine = !!(S.me && S.me.look && S.me.look.snow);
    if (S.screen === 'home') { var a = S.allySel ? (S.allies || []).filter(function (x) { return x.aid === S.allySel; })[0] : null; return a ? !!a.snow : mine; }
    if (S.screen === 'know' && S.know && !S.kd) return S.know.owner && S.me && S.me.look ? mine : !!(S.know.look && S.know.look.snow);
    return false;
  }
  // 🌙 To'q fonli ekranlar: tanishtiruv va havola orqali kirgan do'stning "Joy egallash" ekrani
  function guestIntro() { var v = S.know; return !!(v && !S.kd && !v.owner && !v.played && v.state === 'open' && !(S.kans && S.kans.id === v.id && S.kans.started)); }
  function darkNow() { return S.screen === 'welcome' || (S.screen === 'know' && guestIntro()); }
  function morph(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.parentNode.replaceChild(b, a); return; }
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    var focused = a === document.activeElement, i, at;
    for (i = 0; i < b.attributes.length; i++) {
      at = b.attributes[i];
      if (focused && at.name === 'value') continue;
      if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    }
    for (i = a.attributes.length - 1; i >= 0; i--) { at = a.attributes[i]; if (!b.hasAttribute(at.name)) a.removeAttribute(at.name); }
    if (a.tagName === 'INPUT' && !focused && a.value !== (b.getAttribute('value') || '')) a.value = b.getAttribute('value') || '';
    if (a.tagName === 'BUTTON' || a.tagName === 'INPUT') a.disabled = b.hasAttribute('disabled');
    if (a.hasAttribute('data-city')) return; // 🏰 canvas'ni qayta chizmaymiz
    var bc = Array.prototype.slice.call(b.childNodes);
    for (i = 0; i < bc.length; i++) { if (i < a.childNodes.length) morph(a.childNodes[i], bc[i]); else a.appendChild(bc[i]); }
    while (a.childNodes.length > bc.length) a.removeChild(a.lastChild);
  }

  var SEND = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>';
  var HOWTO_URL = 'https://t.me/tojlibotuz/6';
  function hideHowto() { try { return localStorage.getItem('tojli_howto2') === '1'; } catch (e) { return false; } }
  var CHEV = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M9 6l6 6-6 6"/></svg>';
  // ---------- Bosh sahifa ----------
  // ---------- 👑 Toj qirolligi (natija) ----------
  function leftShort(iso) {
    var ms = new Date(iso) - Date.now(); if (!(ms > 0)) return ''; // NaN (muddat yo'q) yoki o'tgan
    var h = Math.floor(ms / 3600000);
    return h >= 24 ? Math.floor(h / 24) + ' kun' : h ? h + ' soat' : Math.max(1, Math.floor(ms / 60000)) + ' daq';
  }
  function kSeen(id) {
    S.kseen = S.kseen || {};
    if (!(id in S.kseen)) {
      var prev = ''; try { prev = localStorage.getItem('kseen_' + id) || ''; localStorage.setItem('kseen_' + id, new Date().toISOString()); } catch (e) {}
      S.kseen[id] = prev;
    }
    return S.kseen[id];
  }
  function towerModel(v) {
    var TT = window.TojTower;
    if (!v) { var l0 = (S.me && S.me.look) || {}; return { players: [], total: 10, plays: 0, lvl: TT ? TT.lvlOf((S.me && S.me.friends) || 0) : 0, bg: l0.bg || 0, mood: l0.mood || 0, badges: (S.me && S.me.shown) || [] }; }
    var lk = (v.owner && S.me && S.me.look) || v.look || {};
    var fr = v.friends != null ? v.friends : ((v.owner && S.me && S.me.friends) || 0);
    return { players: (v.ranking || []).map(function (r) { return { name: r.name, photo: r.photo, score: r.score, at: r.at, me: r.me }; }), total: v.total || 10, plays: v.plays,
      left: v.state === 'open' && v.expiresAt ? leftShort(v.expiresAt) : '', closed: v.state !== 'open', seen: kSeen(v.id), sel: S.kfloor,
      lvl: TT ? TT.lvlOf(fr) : 0, bg: lk.bg || 0, mood: lk.mood || 0, badges: (lk.badges && lk.badges.length ? lk.badges : (v.owner && S.me && S.me.shown) || []), lamps: v.lamps || [], lampsN: v.lampsN || 0, selLamp: S.klamp };
  }
  // 🏰 Qirollik (qirollik o'rniga): uychalar = do'stlar, markazda eng yaxshi bilgan, tepada chiroqlar
  var CITY_M = {};
  function cityModel(v, me) {
    var pl = ((v && v.ranking) || []).map(function (r) { return { name: r.name, photo: r.photo, score: r.score, total: r.total || (v && v.total) || 10, at: r.at, me: r.me }; });
    if (me) pl = pl.filter(function (p) { return !p.me; }).concat([me]);
    // 🌍 yer darajasi: qirollik egasining do'stlari soni (mehmonda — serverdan v.friends, egasida — o'zining)
    var fr = v && v.friends != null ? v.friends : (v && v.owner && S.me && S.me.friends != null ? S.me.friends : (!v && S.me ? S.me.friends : null));
    var rf = v && v.refs != null ? v.refs : (S.me && (!v || v.owner) ? S.me.refs || 0 : 0);
    // ❄️ qor rejimi: qirollik egasi yoqqan bo'lsa (o'zinikida — hozirgi tanlov, mehmonda — serverdan)
    var lk = ((!v || v.owner) && S.me && S.me.look) || (v && v.look) || {};
    return { players: pl, lamps: ((v && v.lamps) || []).map(function (l) { return { name: l.name, msg: l.msg, color: l.color }; }), friends: fr, refs: rf, snow: !!lk.snow };
  }
  function cityHtml(key, model, cls) { CITY_M[key] = model; return '<div class="city' + (cls ? ' ' + cls : '') + '" data-city="' + key + '"></div>'; }
  function mountCities() {
    if (!window.TojCity) return;
    var els = document.querySelectorAll('[data-city]');
    for (var i = 0; i < els.length; i++) TojCity.mount(els[i], CITY_M[els[i].getAttribute('data-city')] || {});
  }
  function towerSvg(v, idp) { return window.TojTower ? TojTower.svg(towerModel(v), { interactive: !!(v && v.plays), stats: !!v, idp: idp }) : ''; }
  // 🏷 Unvon: do'st testni yechgach balliga qarab kulgili unvon oladi (10/10 — «Qalb do'sti» … 0-1 — «Tanishmiz xolos»)
  var UNVON = [[1, '👑', "Qalb do'sti"], [0.8, '💛', "Yaqin do'st"], [0.6, '🤝', "Yaxshi do'st"], [0.4, '🙂', 'Shunchaki tanish'], [0.2, '👀', 'Uzoq tanish'], [0, '😅', 'Tanishmiz xolos']];
  function unvon(sc, tot) { var r = tot > 0 ? sc / tot : 0; for (var i = 0; i < UNVON.length; i++) if (r >= UNVON[i][0] - 1e-9) return { e: UNVON[i][1], t: UNVON[i][2] }; return { e: '😅', t: 'Tanishmiz xolos' }; }
  function unvonText(v) { var u = unvon(v.played.score, v.played.total), fn = String(v.ownerName || '').split(' ')[0] || v.ownerName || ''; return tr(sh().unvon(fn, v.played.score, v.played.total, tr(u.t), u.e)); }
  // Unvonni storisga: do'stining qirolligi rasmi + "Men Xni 9/10 bilaman"
  function unvonStory(v) {
    if (!v || !v.played) return;
    if (!canStory) return toast('Telegramni yangilang — eski versiyada storis ishlamaydi');
    if (S.storyBusy) return;
    var u = unvon(v.played.score, v.played.total), fn = String(v.ownerName || '').split(' ')[0] || v.ownerName || '';
    S.storyBusy = true; toast('📸 Rasm tayyorlanmoqda…');
    var data = null; try { data = TojCity.story(cityModel(v), { title: tr('Men ' + fn + 'ni ' + v.played.score + '/' + v.played.total + ' bilaman'), sub: tr('Unvonim:') + ' ' + tr(u.t) + ' ' + u.e, cta: tr("@tojlibot — sen ham topib ko'r!") }); } catch (e) {}
    if (!data) { S.storyBusy = false; return toast('Rasm tayyorlab bo\'lmadi. Skrinshot qilib joylang 📸'); }
    api('/api/misc', { a: 'simg', img: data.split(',')[1] }).then(function (r) {
      S.storyBusy = false;
      var params = { text: String(unvonText(v) + ' ' + knowLink(v.id)).slice(0, 200) };
      if (tgUser && tgUser.is_premium) params.widget_link = { url: knowLink(v.id), name: 'Tojli' };
      try { tg.shareToStory(r.url, params); haptic('ok'); } catch (e) { toast('Storisga joylab bo\'lmadi. Skrinshot qilib joylang 📸'); }
    }).catch(function (e) { S.storyBusy = false; toast(e.message); });
  }
  // Qirollikni storisga: rasm telefonda chiziladi → serverga (1 kun saqlanadi) → Telegram storis
  function towerStory(v) {
    if (!v) return toast('Avval test tuzing 👑');
    if (!v.plays) return toast("Hali hech kim yechmadi — avval havolani do'stlaringizga yuboring");
    if (!canStory) return toast('Telegramni yangilang — eski versiyada storis ishlamaydi');
    if (S.storyBusy) return;
    var kings = (v.ranking || []).filter(function (r) { return r.score >= (v.total || 10); }).length;
    S.storyBusy = true; toast('📸 Rasm tayyorlanmoqda…');
    var data = null; try { data = TojCity.story(cityModel(v), { title: tr('Meni kim eng yaxshi biladi?'), sub: tr(v.plays + ' kishi yechdi · ' + kings + ' kishi ' + (v.total || 10) + '/' + (v.total || 10)), cta: tr("@tojlibot — sen ham topib ko'r!") }); } catch (e) {}
    (function (err, data) {
      if (err || !data) { S.storyBusy = false; return toast('Rasm tayyorlab bo\'lmadi. Skrinshot qilib joylang 📸'); }
      api('/api/misc', { a: 'simg', img: data.split(',')[1] }).then(function (r) {
        S.storyBusy = false;
        var params = { text: String(sh().knowStory(v.ranking[0].name, v.ranking[0].score, v.ranking[0].total, v.plays) + knowLink(v.id)).slice(0, 200) };
        if (tgUser && tgUser.is_premium) params.widget_link = { url: knowLink(v.id), name: 'Tojli' };
        try { tg.shareToStory(r.url, params); haptic('ok'); } catch (e) { toast('Storisga joylab bo\'lmadi. Skrinshot qilib joylang 📸'); }
      }).catch(function (e) { S.storyBusy = false; toast(e.message); });
    })(data ? null : 'x', data);
  }
  // ---------- ⭐ Daraja, 👑 tojlar, 🎨 fonlar, 🎭 kayfiyat ----------
  var LVN = ['Yangi', 'Bilimdon', "Do'st ustasi", 'Toj ustasi'], TEXN = ['Oddiy', 'Marmar', 'Koshin', 'Oltin'];
  var ACHN = [['first100', '🥇', 'Ilk 100', 'Ilk 100'], ['firstTower', '🏛️', 'Birinchi qirollik', 'Qirollik'], ['crown1', '👑', 'Birinchi toj', '1 toj'], ['crown3', '💎', 'Toj yig\'uvchi', '3 toj'], ['played5', '🎯', 'Sinovchi', '5 yechdi'], ['played15', '🎓', 'Tajribali', '15 yechdi'], ['friends3', '⭐', 'Mashhur', '3 do\'st'], ['friends10', '🌟', 'Yulduz', '10 do\'st'], ['master', '🏆', 'Toj ustasi', 'Usta']];
  var BGN = [['Samarqand', 0, 'linear-gradient(#FFD9B5,#FFB3C4)'], ['Oy', 3, 'linear-gradient(#1E2A6B,#4B3A8C)'], ['Bulut', 6, 'linear-gradient(#A9D4FF,#E6F3FF)'], ["Tog'", 10, 'linear-gradient(#FFE8C2,#9FD7A8)']];
  var MOODN = [['✖️', 'Oddiy'], ['📚', 'Imtihon'], ['🌙', 'Ramazon'], ['🎂', "Tug'ilgan kun"], ['✈️', 'Sayohat'], ['⚽', 'Futbol'], ['💪', 'Sport'], ['🎓', 'Bitiruv']];
  function profileView() {
    var me = S.me; if (!me) return '';
    var lk = me.look || {}, TT = window.TojTower, fr = me.friends || 0;
    // 🌍 darajalar = qirollik yerining haqiqiy bosqichlari (city.js LAND_TH) — yer qachon o'zgarsa, daraja ham o'shanda
    var TC = window.TojCity, th = (TC && TC.landTh) || [0, 1, 5, 10, 20, 25, 30, 35, 40], NL = th.length;
    var tl = TC ? TC.landOf(fr) : 0, nextTh = tl < NL - 1 ? th[tl + 1] : null, prevTh = th[tl];
    var pct = nextTh != null ? Math.round((fr - prevTh) * 100 / (nextTh - prevTh)) : 100;
    var LVLEMO = ['🏜️', '🌱', '💧', '🏘️', '✨', '🌃', '🔮', '🚀', '👑'];
    var tlnames = ["Bo'sh yer", 'Qishloq', 'Mahalla', 'Shaharcha', 'Shahar', 'Katta shahar', 'Poytaxt', 'Kelajak shahri', 'Buyuk qirollik'];
    var h = '<div class="pf-card"><div class="pf-lv"><span class="pf-badge">' + LVLEMO[tl] + '</span><span class="rt"><b>' + (tl + 1) + '-daraja · ' + esc(tr(tlnames[tl])) + '</b>' +
      '<span class="pf-sm">' + (nextTh != null ? 'Keyingi darajaga ' + (nextTh - fr) + ' do\'st · ' + esc(tr(tlnames[tl + 1])) + ' 🔓' : 'Eng yuqori daraja! 👑') + '</span>' +
      '<span class="pf-bar"><i style="width:' + Math.max(4, Math.min(100, pct)) + '%"></i></span></span></div>' +
      '<div class="pf-lvls">' + LVLEMO.map(function (e, i) { return '<span class="pf-lvi' + (i <= tl ? ' on' : '') + '" title="' + esc(tr(tlnames[i] || '') + ' · ' + tr(th[i] + ' do\'st')) + '">' + (i <= tl ? e : '🔒') + '</span>'; }).join('') + '</div>' +
      '<span class="pf-sm">👑 ' + (me.crownN || 0) + ' toj · ⭐ ' + fr + ' do\'st </span>' +
      // 🚩 taklif: Tojli'ga havolangiz orqali kelgan yangi odamlar — 5 → bayroqlar, 10 → salyut (tasodif yo'q, faqat mehnat bilan)
      '<span class="pf-sm pf-ref">🚩 <span>Siz olib kelganlar</span>: ' + (me.refs || 0) + ' · <span>' + ((me.refs || 0) >= 10 ? 'Bayroqlar va salyut ochildi 🎆' : (me.refs || 0) >= 5 ? '10 tada — salyut 🎆' : '5 tada — bayroqlar 🚩') + '</span></span>' +
      ((S.allies || []).length ? '<span class="pf-al"><span class="pf-sm">🤝 <span>Ittifoqdoshlar</span>: ' + S.allies.map(function (a) { return esc(a.name); }).join(', ') + '</span><button class="pf-alx" data-act="allyLeave">Chiqish</button></span>' : '') +
      (S.myKnow ? '<button class="secondary" data-act="challenge" style="margin-top:4px">📤 Profilimni ulashish</button>' : '') + '</div>';
    var cr = me.crowns || [];
    h += '<p class="pf-h">👑 Mening tojlarim · ' + (me.crownN || cr.length) + '</p><div class="pf-card"><div class="pf-shelf">' +
      cr.map(function (c) { return '<span class="pf-cr"><span class="c">👑</span>' + esc(String(c.name).slice(0, 10)) + '</span>'; }).join('') +
      '<span class="pf-cr lock"><span class="c">👑</span>?</span></div><span class="pf-sm">Do\'stingning testida 10/10 ol — uning toji javoningga tushadi</span></div>';
    return h;
  }
  function setLook(k, v) {
    if (!S.me || S.lookBusy) return;
    var body = { a: 'look' }; body[k] = v; S.lookBusy = true;
    api('/api/know', body).then(function (r) { S.lookBusy = false; if (r.me) S.me = r.me; haptic('ok'); render(); }).catch(function (e) { S.lookBusy = false; toast(e.message); });
  }
  // 🏮 Mehmon: test tugagach chiroq osish
  function lampCard(v) {
    if (v.myLamp) return '<div class="sec green"><b>🏮 Chirog\'ingiz qirollikda osilgan</b><span class="small">' + esc(v.ownerName) + ' va do\'stlari ko\'radi</span></div>';
    if (v.state !== 'open') return '';
    var c = S.lampC || 0, cols = ['#E03A70', '#3863EE', '#2E9D5B', '#E8833A', '#8E5BC2', '#2BA3B8', '#FFC93C'];
    return '<div class="pf-card"><b style="font-size:17px">🏮 ' + esc(v.ownerName) + 'ning qirolligiga chiroq os</b><span class="pf-sm">Rangini tanla va qisqa tilak yoz</span>' +
      '<div class="lp-cols">' + cols.map(function (x, i) { return '<button class="lp-col' + (c === i ? ' on' : '') + '" data-act="lampColor" data-v="' + i + '" style="background:' + x + '" aria-label="Rang ' + (i + 1) + '">🏮</button>'; }).join('') + '</div>' +
      '<input id="lampMsg" data-act="lampMsg" class="lp-in" maxlength="60" placeholder="Masalan: Sen eng zo\'r do\'stsan 🔥" autocomplete="off" value="' + esc(S.lampMsg || '') + '">' +
      '<button class="th-send" data-act="lampSend"' + (S.busy ? ' disabled' : '') + '>🏮 Chiroqni osish</button><span class="pf-sm center">Har kim bitta chiroq osa oladi · havola va so\'kinish mumkin emas</span></div>';
  }
  // 🏮 Egasi: tilaklar ro'yxati
  function lampList(v) {
    var L = v.lamps || []; if (!L.length) return '';
    var cols = ['#E03A70', '#3863EE', '#2E9D5B', '#E8833A', '#8E5BC2', '#2BA3B8', '#FFC93C'];
    return '<p class="label">🏮 Tilaklar · ' + (v.lampsN || L.length) + '</p><div class="lp-list">' + L.map(function (l) {
      return '<div class="lp-it"><span class="lp-dot" style="background:' + cols[(l.color || 0) % 7] + '">🏮</span><span class="rt"><b>' + esc(l.name) + '</b><span>' + esc(l.msg) + '</span></span>' +
        (l.uid ? '<button class="lp-x" data-act="lampDel" data-uid="' + esc(l.uid) + '" aria-label="O\'chirish">✕</button>' : '') + '</div>';
    }).join('') + '</div>';
  }
  // ---------- Bosh sahifa: tepada qirollik, pastda suriladigan menyu ----------
  // ---------- 🤝 Ittifoq (3 tagacha qirollik yonma-yon) ----------
  function allyModel(a) {
    return { players: (a.ranking || []).map(function (r) { return { name: r.name, photo: r.photo, score: r.score, total: r.total || a.total || 10, at: r.at, me: r.me }; }),
      lamps: (a.lamps || []).map(function (l) { return { name: l.name, msg: l.msg, color: l.color }; }), friends: a.friends || 0, refs: a.refs || 0, snow: !!a.snow };
  }
  function allySides(selA) {
    var al = S.allies || []; if (!al.length || !window.TojCity || !TojCity.thumb) return '';
    var mk = S.myKnow, v = mk && S.homeKnow && S.homeKnow.id === mk.id ? S.homeKnow : null;
    var mine = { aid: 'me', name: tr('Siz'), friends: (S.me && S.me.friends) || 0, model: cityModel(v) };
    var others = (selA ? [mine] : []).concat(al.filter(function (a) { return a !== selA; }).map(function (a) { return { aid: a.aid, name: a.name, friends: a.friends || 0, model: allyModel(a) }; }));
    return others.slice(0, 2).map(function (o, i) {
      var side = others.length === 1 ? 'al-r' : (i ? 'al-r' : 'al-l');
      var nm = Array.from(String(o.name || '?').replace(/[\u200b-\u200f\u2060-\u206f\ufeff]/g, '').trim() || '?'); nm = nm.length > 10 ? nm.slice(0, 9).join('') + '…' : nm.join('');
      return '<button class="al-side ' + side + '" data-act="allyPick" data-v="' + esc(o.aid) + '" aria-label="' + esc(o.name) + '">' +
        '<img src="' + TojCity.thumb(o.model, 84, 70) + '" alt=""><span class="al-nm">' + esc(nm) + '</span><span class="al-fr">⭐ ' + o.friends + '</span></button>';
    }).join('');
  }
  function allyReqHtml() {
    var rq = S.allyReq || []; if (!rq.length) return '';
    var a = rq[0];
    return '<div class="al-req"><span class="al-ic">🤝</span><span class="rt"><b>' + esc(a.name) + ' qirolliklarni birlashtirmoqchi</b><span>Birlashsangiz, qirolliklaringiz yonma-yon turadi 👑</span></span>' +
      '<span class="al-bt"><button class="al-yes" data-act="allyYes" data-v="' + esc(a.aid) + '">Birlashish</button><button class="al-no" data-act="allyNo" data-v="' + esc(a.aid) + '" aria-label="Yo\'q">✕</button></span></div>';
  }
  function allyAct(op, aid) {
    api('/api/know', { a: 'ally', op: op, aid: aid }).then(function (r) {
      S.allies = r.allies || []; S.allyReq = r.allyReq || []; S.allySel = null;
      if (r.msg) toast(r.msg); haptic('ok'); render();
    }).catch(function (e) { toast(e.message); S.allyReq = (S.allyReq || []).filter(function (x) { return x.aid !== aid; }); render(); });
  }
  // 🌸 Mavsumiy hero: faqat qirollik ko'rinishi (hero) bezanadi, menyular o'zgarmaydi
  // Ramazon sanalari oy ko'rilishiga qarab bir kunga farq qilishi mumkin — yil boshida tekshirib yangilang
  var SEASONS = [
    { k: 'navroz', from: '03-20', to: '03-22', label: "🌸 Navro'z" },
    { k: 'ramazon', ranges: [['2027-02-08', '2027-03-09']], label: '🌙 Ramazon' },
    { k: 'mustaqil', from: '08-31', to: '09-01', label: '🇺🇿 Mustaqillik' }
  ];
  function seasonOf(d) {
    var md = ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), iso = d.getFullYear() + '-' + md;
    for (var i = 0; i < SEASONS.length; i++) {
      var s = SEASONS[i];
      if (s.ranges) { for (var j = 0; j < s.ranges.length; j++) if (iso >= s.ranges[j][0] && iso <= s.ranges[j][1]) return s; }
      else if (md >= s.from && md <= s.to) return s;
    }
    return null;
  }
  // ❄️ Qor rejimi tugmachasi (menyu pastida): 10 ta do'st taklif qilganlarga ochiladi
  var SNOW_REFS = 10;
  function snowRow() {
    var me = S.me; if (!me || !inTg) return '';
    var refs = me.refs || 0, on = !!(me.look && me.look.snow);
    if (refs < SNOW_REFS && !on) return '<button class="sw-row sw-lock" data-act="snowLocked"><span class="rt"><b>❄️ Qor rejimi</b><span>🔒 Yana ' + (SNOW_REFS - refs) + ' ta do\'st taklif qiling</span></span><span class="sw"><i></i></span></button>';
    return switchRow(on, '❄️ Qor rejimi', on ? 'Qirolligingizda qor yog\'yapti' : 'Qor, chiroqlar va mushaklar', 'snowToggle');
  }
  // ✏️ Ismni tahrirlash oynasi (#app'dan tashqarida — qayta chizishda yopilib qolmaydi)
  function nameEditClose() { var o = document.getElementById('nmEdit'); if (o) o.remove(); }
  function nameEditOpen() {
    nameEditClose();
    var o = document.createElement('div'); o.id = 'nmEdit'; o.className = 'nm-ov';
    o.innerHTML = '<div class="nm-box" role="dialog" aria-modal="true" aria-labelledby="nmT"><b id="nmT">Ismingiz</b><span class="small muted">Qirollikda va do\'stlar ro\'yxatida shu ism ko\'rinadi</span>' +
      '<input id="nmIn" maxlength="30" autocomplete="off" value="' + esc(myName()) + '">' +
      '<div class="pair"><button class="secondary" data-act="nameCancel">Bekor qilish</button><button class="primary" data-act="nameSave">Saqlash</button></div></div>';
    trDom(o); document.body.appendChild(o);
    var inp = document.getElementById('nmIn'); if (inp) { try { inp.focus(); inp.select(); } catch (e) {} }
  }
  function nameSave() {
    var inp = document.getElementById('nmIn'); if (!inp || S.nmBusy) return;
    var nm = inp.value.replace(/\s+/g, ' ').trim();
    if (nm === myName()) return nameEditClose();
    S.nmBusy = true;
    api('/api/know', { a: 'nick', name: nm }).then(function (r) {
      S.nmBusy = false; if (S.me) S.me.nick = r.nick || '';
      [S.homeKnow, S.know].forEach(function (v) { if (v && v.owner) v.ownerName = r.name; });
      nameEditClose(); haptic('ok'); toast('✅ Ism saqlandi'); render();
    }).catch(function (e) { S.nmBusy = false; toast(e.message); });
  }
  function homeView() {
    var mk = S.myKnow, v = mk && S.homeKnow && S.homeKnow.id === mk.id ? S.homeKnow : null, act = mk && mk.state === 'open';
    // 🤝 ittifoq: o'rtada tanlangan qirollik (default — o'zimniki), chap/o'ngda kichikroq ittifoqdoshlar
    var al = S.allies || [], selA = S.allySel ? al.filter(function (a) { return a.aid === S.allySel; })[0] || null : null;
    var heroM = selA ? allyModel(selA) : cityModel(v); if (al.length) heroM.padX = al.length > 1 ? 58 : 50;
    var cta = !mk ? '<button class="th-cta" data-act="newKnow">' + crown(20) + 'Testingni tuz</button>'
      : (v && !v.plays && act ? '<button class="th-cta" data-act="kShareHome">📤 Havolani yubor</button>' : '');
    var SE = seasonOf(new Date());
    // ✏️ qirollik ostida ism (bosilsa tahrirlanadi) — faqat o'z qirolligida
    var nameChip = !selA && S.me && inTg ? '<button class="th-name" data-act="editName" aria-label="Ismni tahrirlash"><b>' + esc(myName()) + '</b><span>✏️ Tahrirlash</span></button>' : '';
    var tile = function (act2, emo, lab, cls) { return '<button class="th-tile" data-act="' + act2 + '"><span class="th-ic ' + cls + '">' + emo + '</span><span>' + lab + '</span></button>'; };
    var h = '<div class="th-home" id="thHome" style="--H:' + appH() + 'px">' +
      '<div class="th-top th-night' + (SE ? ' th-s-' + SE.k : '') + '" id="thTop"><span class="th-title">' + crown(15) + (selA ? esc(selA.name) + 'ning qirolligi' : (mk ? 'Sizning qirolligingiz' : 'Bilgan tojni oladi')) + (SE && !selA ? ' <span class="th-season">' + SE.label + '</span>' : '') + '</span>' +
        '<div class="th-tw' + (al.length ? ' th-al' : '') + '" id="thTw">' + (mk && !v && !selA ? '<div class="th-load"></div>' : cityHtml('th', heroM)) + (selA ? '' : cta) + nameChip + allySides(selA) + '</div></div>' +
      '<div class="th-scroll" id="thScroll"><div class="th-spacer"></div><div class="th-sheet"><div class="th-hwrap"><i class="th-handle"></i></div>' +
        (act ? '<button class="th-send" data-act="kShareHome">' + SEND + 'Do\'stlarga yuborish</button>' : '<button class="th-send" data-act="newKnow">' + crown(22) + (mk ? 'Yangi test tuzish' : 'Test tuzish') + '</button>') +
        allyReqHtml() +
        '<div class="th-tiles">' + tile('towerStory', '📸', 'Storisga', 'ig') + tile('newLive', '👥', 'Guruhda o\'ynash', 'pink') + tile('newPoll', '📊', 'So\'rovnoma', 'blue') + tile(mk ? 'openMyKnow' : 'newKnow', '👑', mk ? 'Natijalar' : 'Test', 'gold') + '</div>' + snowRow() + profileView() +
        (S.myRoom ? '<button class="poll-mini" data-act="openMyRoom" data-code="' + esc(S.myRoom.code) + '" style="border:2px solid var(--accent)"><span class="t"><span>Faol xonang: ' + esc(S.myRoom.code) + '</span><span class="pill green">' + (S.myRoom.state === 'play' ? "O'ynalmoqda" : 'Kutilmoqda') + '</span></span><span class="meta"><span>Davom etish uchun bosing</span><span>→</span></span></button>' : '') +
        (hideHowto() ? '' : '<div class="howto-bar"><button class="hb-main" data-act="howto"><span class="hb-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span><span class="rt"><b>Qanday o\'ynayman?</b><span>2 daqiqalik video qo\'llanma</span></span></button><button class="hb-x" data-act="hideHow" aria-label="Yopish">' + I.x + '</button></div>');
    if (S.myPolls && S.myPolls.length) {
      h += '<p class="label">Faol so\'rovnomalaring</p>' + S.myPolls.map(function (p) {
        var total = new Date(p.expires_at) - new Date(p.created_at), left = new Date(p.expires_at) - Date.now();
        var pct = Math.max(4, Math.min(100, Math.round(100 - left * 100 / total)));
        return '<button class="poll-mini" data-act="openPoll" data-id="' + esc(p.id) + '"><span class="t"><span>' + esc(p.title) + '</span><span class="pill green">Faol</span></span><span class="meter"><i style="width:' + pct + '%"></i></span><span class="meta"><span>' + p.voters + ' kishi javob berdi</span><span>' + leftText(p.expires_at) + '</span></span></button>';
      }).join('');
    }
    h += '<div class="lang-sw" data-notr>' + LANGS4.map(function (x) { return '<button data-act="setLang" data-v="' + x[0] + '" class="' + ((LANG || 'uzc') === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<p class="small muted center">Ovozlar sir saqlanadi va o\'yin tugagach o\'chiriladi · v' + VERSION + '</p></div></div></div>';
    return h;
  }
  // ❄️ Qor: alohida qatlam (#app'dan tashqarida — qayta chizishda o'chmaydi), faqat CSS animatsiya → surganda ham qotmaydi
  (function snow() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (document.getElementById('snow')) return;
      var box = document.createElement('div'); box.id = 'snow'; box.setAttribute('aria-hidden', 'true');
      var h = '', n = 26;
      for (var i = 0; i < n; i++) {
        var size = (2 + Math.random() * 4).toFixed(1), left = (Math.random() * 100).toFixed(1), dur = (8 + Math.random() * 9).toFixed(1),
          delay = (-Math.random() * 17).toFixed(1), sway = (10 + Math.random() * 22).toFixed(0), op = (0.55 + Math.random() * 0.4).toFixed(2);
        h += '<i style="left:' + left + '%;width:' + size + 'px;height:' + size + 'px;opacity:' + op + ';animation-duration:' + dur + 's;animation-delay:' + delay + 's;--sw:' + sway + 'px"></i>';
      }
      box.innerHTML = h; document.body.appendChild(box);
    } catch (e) {}
  })();
  function thBg() { var b = (S.me && S.me.look && S.me.look.bg) || 0; return (window.TojTower && TojTower.bgc[b]) || ['#FFD9B5', '#FFC6C2', '#FFB3C4']; }
  function appH() { return Math.max(480, window.innerHeight || document.documentElement.clientHeight || 700); }
  function thResize() { var e = document.getElementById('thHome'); if (e) { e.style.setProperty('--H', appH() + 'px'); thScroll(); } }
  window.addEventListener('resize', thResize);
  // Menyu ekranning yarmigacha ko'tariladi, qirollik shunga qarab kichrayadi (faqat transform — qotmaydi)
  var thRaf = 0;
  function thScroll() {
    if (thRaf) return;
    thRaf = requestAnimationFrame(function () {
      thRaf = 0;
      var sc = document.getElementById('thScroll'), tw = document.getElementById('thTw'), top = document.getElementById('thTop');
      if (!sc || !tw || S.screen !== 'home') return;
      var sp = sc.firstElementChild.offsetHeight || 1, p = Math.max(0, Math.min(1, sc.scrollTop / sp));
      var title = top.firstElementChild, th = title ? title.offsetHeight + 6 : 0;
      var h0 = tw.offsetHeight || 1, pt = parseFloat(getComputedStyle(top).paddingTop) || 0, target = sc.getBoundingClientRect().top - pt - 10, k = Math.max(0.3, Math.min(1, target / h0));
      var cy = tw.querySelector('.city');
      if (cy) { // shahar GPU'da silliq kichrayadi (qayta chizilmaydi), chiroqlar ipi to'liq enida qoladi
        tw.style.transform = 'translateY(' + (-th * p).toFixed(1) + 'px)';
        cy.style.setProperty('--cs', (1 - (1 - k) * p).toFixed(3));
        cy.style.setProperty('--cy-off', Math.round(h0 * (1 - k) * p) + 'px');
        tw.classList.toggle('al-hid', p > 0.35);
        tw.style.setProperty('--alp', Math.max(0, 1 - p * 2.5).toFixed(2)); // 🤝 menyu ko'tarilganda yon qirolliklar yashirinadi
      }
      else tw.style.transform = 'translateY(' + (-th * p).toFixed(1) + 'px) scale(' + (1 - (1 - k) * p).toFixed(3) + ')';
      if (title) title.style.opacity = (1 - p).toFixed(2);
    });
  }
  // Scroll paytida qirollik animatsiyalarini pauza qilamiz (scale + animatsiya mobil'da qotiradi), to'xtagach qaytaramiz
  var thPauseT = 0;
  function thPause() { window.__cyBusy = true; var tw = document.getElementById('thTw'); if (tw && !tw.classList.contains('tw-paused')) tw.classList.add('tw-paused'); clearTimeout(thPauseT); thPauseT = setTimeout(function () { window.__cyBusy = false; var t = document.getElementById('thTw'); if (t) t.classList.remove('tw-paused'); }, 180); }
  document.addEventListener('scroll', function (e) { if (e.target && e.target.id === 'thScroll') { thPause(); thScroll(); } }, true);
  document.addEventListener('touchstart', function (e) { if (e.target && e.target.closest && e.target.closest('.th-sheet')) thPause(); }, { passive: true, capture: true });

  function loadHome() {
    if (!inTg) return;
    api('/api/poll?mine=1').then(function (r) { S.myPolls = r.polls || []; if (S.screen === 'home') render(); }).catch(function () {});
    // Bitta so'rov: oxirgi test + qirollik (limit tejash)
    api('/api/know?mine=1&full=1&lang=' + (LANG === 'uzc' ? 'uz' : (LANG || 'uz'))).then(function (r) {
      S.myKnow = r.test || null; if (r.view && r.view.owner) S.homeKnow = r.view; if (r.me) { S.me = r.me; celebrateInvites(); }
      S.allies = r.allies || []; S.allyReq = r.allyReq || [];
      if (S.allySel && !S.allies.some(function (a) { return a.aid === S.allySel; })) S.allySel = null;
      if (S.screen === 'home' || S.screen === 'know') render();
    }).catch(function () {});
  }

  function nameView() {
    return '<div class="done-card" style="padding-top:12vh"><span style="color:var(--gold)">' + crown(56) + '</span><h2>Ismingiz nima?</h2><p class="muted">Do\'stlaringiz sizni shu ism bilan ko\'radi</p></div>' +
      '<div class="card stack"><label for="gname" class="small muted">Ism</label><input id="gname" maxlength="30" placeholder="Masalan: Zilola" autocomplete="name"><button class="primary" data-act="saveName">Davom etish</button></div>' +
      '<a class="btn secondary" href="https://t.me/' + BOT + '">Telegram orqali ochish</a>';
  }
  function noTgView() {
    return '<div class="done-card" style="padding-top:14vh"><span style="color:var(--gold)">' + crown(56) + '</span><h2>Telegram orqali oching</h2><p class="muted">O\'yin yoki so\'rovnoma yaratish uchun ilovani Telegram ichida oching. Natijalarni bot sizga yuboradi.</p></div>' +
      '<a class="btn primary" href="https://t.me/' + BOT + '">@' + BOT + ' ni ochish</a><button class="ghost" data-act="home">Orqaga</button>';
  }

  // ---------- Savollarni tanlash ----------
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function defaultEnd() { var t = new Date(Date.now() + 2 * 3600000); return pad2(t.getHours()) + ':00'; }
  function hhmm(iso) { var t = new Date(iso); return pad2(t.getHours()) + ':' + pad2(t.getMinutes()); }
  // "HH:MM" -> eng yaqin kelajakdagi vaqt (bugun, o'tib ketgan bo'lsa ertaga)
  function endFromHHMM(v) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(v || ''); if (!m) return null;
    var t = new Date(); t.setHours(Number(m[1]), Number(m[2]), 0, 0);
    if (t - Date.now() < 10 * 60000) t = new Date(t.getTime() + 86400000);
    return t;
  }
  function newDraft(mode) {
    var pick = function (t, c) { var b = BANK.filter(function (x) { return x.t === t && (!c || x.c === c); }); return copyQ(b[Math.floor(Math.random() * b.length)]); };
    var qs = mode === 'live'
      ? [pick('kim', 'kelajak'), pick('kim', 'kulgili'), pick('kim', 'istedod'), pick('uyoki'), pick('hayoq')]
      : [pick('uyoki'), pick('hayoq'), pick('reyting')];
    return { mode: mode, title: '', anon: true, hours: 24, reveal: 'end', timed: false, endTime: defaultEnd(), group: S.groups && S.groups.length ? S.groups[0].id : null, groupName: '', questions: qs, cat: 'hammasi', edit: null, compose: null, step: mode === 'live' ? 2 : 1 };
  }
  function optInputs(arr, prefix, i) {
    return (arr || []).map(function (o, k) { return '<input data-act="' + prefix + '" data-i="' + i + '" data-k="' + k + '" maxlength="40" value="' + esc(o) + '" placeholder="' + (k + 1) + '-variant" aria-label="' + (k + 1) + '-variant">'; }).join('');
  }
  // ---------- Yaratish: oddiy (o'yin: 2 qadam, so'rovnoma: 1 sahifa) ----------
  var CHECK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  var BACK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  // O'z savolining javob turini matndan topamiz — foydalanuvchi "tur" haqida o'ylamaydi
  function detectQ(text, live) {
    var v = String(text || '').trim(), lv = v.toLowerCase();
    var m = lv.replace(/\?+$/, '').match(/^(.+?)\s+yoki\s+(.+)$/);
    if (live && /^kim(ning|ga|ni|dan)?\b/.test(lv)) return { t: 'kim' };
    if (m && m[1].split(' ').length <= 3 && m[2].split(' ').length <= 3) {
      var parts = v.replace(/\?+$/, '').split(/\s+yoki\s+/i);
      return { t: 'uyoki', opts: [cap(parts[0]), cap(parts[1])] };
    }
    if (/(necha|qanchalik|nechchi)/.test(lv)) return { t: 'reyting' };
    if (/(mi|mu)\??$/.test(lv.replace(/\?+$/, '?'))) return { t: 'hayoq' };
    return { t: live ? 'kim' : 'hayoq' };
  }
  function suggestions(d) {
    var live = d.mode === 'live' && !d.timed, used = {};
    d.questions.forEach(function (q) { used[q.text.toLowerCase()] = 1; });
    var pool = BANK.filter(function (b) { return (live || b.t !== 'kim') && !used[b.text.toLowerCase()]; });
    if (!pool.length) return [];
    var out = [], off = (d.so || 0) % pool.length;
    for (var k = 0; k < Math.min(4, pool.length); k++) out.push(pool[(off + k) % pool.length]);
    return out;
  }
  function checkRow(on, text, act, attr) {
    return '<button class="ck-row' + (on ? ' on' : '') + '" data-act="' + act + '" ' + attr + ' aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<span class="ck">' + (on ? CHECK : '') + '</span><span class="ck-t">' + esc(text) + '</span></button>';
  }
  function questionPicker(d) {
    var live = d.mode === 'live' && !d.timed, n = d.questions.length, h = '<div class="stack" style="gap:8px">';
    d.questions.forEach(function (q, i) { h += checkRow(true, q.text, 'qdel', 'data-i="' + i + '"'); });
    if (n < MAXQ) suggestions(d).forEach(function (b) { h += checkRow(false, b.text, 'bankAdd', 'data-b="' + BANK.indexOf(b) + '"'); });
    h += '</div>';
    if (n < MAXQ) h += '<button class="ghost" data-act="moreSugg">Boshqa savollarni ko\'rsat</button>';
    else h += '<p class="hint center">' + MAXQ + ' ta savol — bu eng ko\'pi. Bittasini olib tashlab, boshqasini qo\'shsa bo\'ladi.</p>';
    if (n < MAXQ) {
      var o = d.own || { text: '' }, det = o.text.trim().length >= 3 ? (o.manual ? { t: o.manual, opts: detectQ(o.text, live).opts } : detectQ(o.text, live)) : null;
      var kinds = live ? [['kim', "Do'stlardan biri"], ['hayoq', "Ha / Yo'q"], ['reyting', 'Baho 1–10']] : [['hayoq', "Ha / Yo'q"], ['reyting', 'Baho 1–10']];
      h += '<div class="card stack own"><label for="ownq" class="own-l">O\'zing savol yozmoqchimisan?</label>' +
        '<div class="own-row"><input id="ownq" data-act="owntext" maxlength="50" value="' + esc(o.text) + '" placeholder="' + (live ? 'Masalan: Kim eng zo\'r oshpaz?' : 'Masalan: Men erta turamanmi?') + '">' +
        '<button class="own-add" data-act="ownAdd" aria-label="Qo\'shish"' + (det ? '' : ' disabled') + '><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>';
      if (det) {
        h += det.t === 'uyoki'
          ? '<p class="hint">Javoblar: <b>' + esc(det.opts[0]) + '</b> yoki <b>' + esc(det.opts[1]) + '</b></p>'
          : '<div class="kinds"><span class="hint">Javob:</span>' + kinds.map(function (k) { return '<button class="kind' + (det.t === k[0] ? ' on' : '') + '" data-act="ownKind" data-t="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>';
      } else h += '<p class="hint">«Osh yoki somsa?» deb yozsang — ikkita javobli savol bo\'ladi.</p>';
      h += '<p class="hint" id="ownCnt" style="text-align:right;margin-top:-4px">' + o.text.length + ' / 50</p>';
      h += '</div>';
    }
    return h;
  }
  function backBtn(act) { return '<button class="back" data-act="' + act + '" aria-label="Orqaga">' + BACK + '</button>'; }
  function radioCard(on, title, desc, act, v) {
    return '<button class="radio' + (on ? ' on' : '') + '" data-act="' + act + '" data-v="' + v + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="dot"></span><span class="rt"><b>' + title + '</b><span>' + desc + '</span></span></button>';
  }
  function switchRow(on, title, desc, act, icon) {
    return '<button class="sw-row" data-act="' + act + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '">' + (icon || '') + '<span class="rt"><b>' + title + '</b><span>' + desc + '</span></span><span class="sw' + (on ? ' on' : '') + '"><i></i></span></button>';
  }
  // ---------- Birinchi kirish: til + shartlar ----------
  function consented() { try { return localStorage.getItem('tojli_terms1') === '1' && !!localStorage.getItem('tojli_lang'); } catch (e) { return true; } }
  function obLangs() {
    var L = LANG || 'uzc';
    return '<div class="ob-langs" data-notr>' + LANGS4.map(function (x) { return '<button class="' + (L === x[0] ? 'on' : '') + '" data-act="pickLang" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  // Tanishtiruv tugadi: til saqlanadi, keyingi safar ko'rsatilmaydi
  // Tanishtiruvni ko'rganmi: ilgari kirganlar ham bir marta ko'radi (alohida belgi — tojli_ob1)
  function seenOb() { try { return localStorage.getItem('tojli_ob1') === '1'; } catch (e) { return true; } }
  function finishOnboard(sawIntro) {
    setLang(LANG || 'uzc'); try { localStorage.setItem('tojli_terms1', '1'); if (sawIntro) localStorage.setItem('tojli_ob1', '1'); } catch (e) {}
    S.firstRun = false;
    if (inTg) api('/api/misc', { a: 'consent', lang: LANG }).catch(function () {});
  }
  var OB_DEMO = { players: ['Ali', 'Laylo', 'Sardor', 'Madina', 'Jasur', 'Nodira', 'Bekzod', 'Zilola', 'Temur', 'Dilnoza', 'Aziz', 'Kamola', 'Otabek', 'Sevara'].map(function (n, i) { return { name: n, score: [10, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 2][i], total: 10, at: '2026-01-0' + (1 + i % 9) }; }), lamps: [{ name: 'Laylo', msg: '👑', color: 0 }, { name: 'Sardor', msg: '🔥', color: 2 }], friends: 30, refs: 0 };
  // 👋 Tanishtiruv: 3 ta ekran — "Keyingi", "Keyingi", katta "Boshlash"
  function welcomeView() {
    var st = S.ob || 0, h = '<div class="ob-deco" aria-hidden="true">' + (st === 0 ? '<i class="c1"></i><i class="c2"></i>' : '') + '</div>';
    var dots = '<div class="ob-prog" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<i class="' + (i === st ? 'on' : '') + '"></i>'; }).join('') + '</div>';
    if (st === 0) {
      return h + obLangs() + '<div class="spacer"></div>' +
        '<h1 class="ob-h xl">Do\'stlaring seni qanchalik biladi?</h1>' +
        '<p class="ob-p">10 ta savol. Har bir to\'g\'ri javob bir ball. Eng ko\'p ball to\'plagan toj oladi 👑</p>' +
        '<div class="ob-cells" aria-hidden="true">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (i) { return '<i class="' + (i % 2 ? 'p' : 'l') + '">' + i + '</i>'; }).join('') + '</div>' +
        '<div class="spacer"></div>' + dots + '<button class="ob-btn lime" data-act="obNext">Keyingi</button>';
    }
    if (st === 1) {
      var th = ((window.TojCity && TojCity.landTh) || [0, 1, 5, 10, 20, 25, 30, 35, 40]).slice(1);
      return h + '<div class="spacer"></div>' +
        '<h1 class="ob-h">Do\'st qo\'shsangiz, qirollik kengayadi 🏰</h1>' +
        '<p class="ob-p">Daraja do\'stlar soniga qarab ochiladi. Har bir darajada qirollik yangilanadi.</p>' +
        '<div class="ob-scale" aria-hidden="true"><i class="ln"></i><div class="ob-dots">' + th.map(function (t, i) { return '<span class="' + (i === 0 ? 'on' : '') + '"><i></i><b>' + t + '</b></span>'; }).join('') + '</div></div>' +
        '<p class="ob-cap">🌱 Birinchi do\'st testingizni ishlasa, yer yashillanadi</p>' +
        '<div class="spacer"></div>' + dots + '<div class="ob-row"><button class="ob-link" data-act="obBack">Orqaga</button><button class="ob-btn lime" data-act="obNext">Keyingi</button></div>';
    }
    return h + '<div class="ob-city demo">' + cityHtml('ob', OB_DEMO) + '</div>' +
      '<h1 class="ob-h xl">Tayyormisiz? 👑</h1>' +
      '<p class="ob-p">Qirolligingizni quring, do\'stlaringizni sinab ko\'ring.</p>' +
      '<div class="spacer"></div>' + dots + '<button class="ob-btn pink xl" data-act="obStart">Boshlash</button><button class="ob-link center" data-act="obBack">Orqaga</button>';
  }
  function setLang(l) {
    LANG = l; try { localStorage.setItem('tojli_lang', l); } catch (e) {}
    htmlLang();
  }
  function groupPicker(d) {
    var gs = S.groups || [], h = '<h2 style="margin-top:8px;font-size:20px">Qaysi guruh?</h2><p class="hint">Tojlar guruhning haftalik reytingiga yoziladi 👑</p><div class="stack" style="gap:8px">';
    gs.forEach(function (g) { h += radioCard(d.group === g.id, esc(g.name), g.members + ' kishi' + (g.leader ? ' · bu hafta yetakchi: ' + esc(g.leader.name) : ''), 'groupSet', g.id); });
    h += radioCard(!d.group, 'Yangi guruh', 'Masalan: sinfdoshlar, oila, jamoa', 'groupSet', '');
    h += '</div>';
    if (!d.group) h += '<div class="card stack"><label for="gname2" class="own-l">Guruh nomi</label><input id="gname2" data-act="groupName" maxlength="30" value="' + esc(d.groupName) + '" placeholder="Masalan: 11-B sinf"></div>';
    return h;
  }
  function groupView() {
    var g = S.group;
    if (!g) return '<div class="center muted" style="padding-top:40vh">Yuklanmoqda…</div>';
    var h = '<div class="wiz-top">' + backBtn('home') + '<span class="rt"><b style="font-size:22px">' + esc(g.name) + '</b><span>' + g.members + ' kishi</span></span></div>' +
      '<div class="card stack" style="gap:4px;align-items:center;text-align:center"><span style="color:var(--gold)">' + crown(44) + '</span><h2>Bu haftaning toj reytingi</h2><span class="hint">Har «Kim…?» savolida eng ko\'p ovoz olgan 1 ta toj oladi. Dushanba yangilanadi.</span></div>';
    if (!g.week.length) h += '<div class="card center muted">Bu hafta hali toj yo\'q — o\'yin boshlang! 🎮</div>';
    else h += '<div class="list">' + g.week.map(function (x, i) {
      return '<div class="row"><span class="rank' + (i === 0 ? ' first' : '') + '">' + (i + 1) + '</span>' + avatar(x.name, x.uid, x.photo, 40) + '<span class="grow" style="font-weight:700">' + esc(x.name) + '</span><span class="crowns">' + crown(18) + ' ' + x.n + '</span></div>';
    }).join('') + '</div>';
    if (g.lastChamp) h += '<p class="hint center">O\'tgan hafta chempioni: <b>' + esc(g.lastChamp.name) + '</b> (' + g.lastChamp.n + ' toj)</p>';
    h += '<div class="spacer"></div><button class="primary" data-act="groupPlay">Shu guruhda o\'yin boshlash</button>';
    return h;
  }
  function openGroup(id) {
    S.group = null; go('group');
    api('/api/group?id=' + encodeURIComponent(id)).then(function (g) { S.group = g; render(); }).catch(fatal);
  }
  function createView() {
    var d = S.draft, live = d.mode === 'live', n = d.questions.length, h = '';
    var stepTop = function (k, backAct) {
      var kk = live ? k - 1 : k, nn = live ? 2 : 3, arr = live ? [1, 2] : [1, 2, 3];
      return '<div class="wiz-top">' + backBtn(backAct) + '<span class="muted" style="font-weight:600">' + kk + '-qadam / ' + nn + '</span><span class="dots">' + arr.map(function (x) { return '<i' + (x <= kk ? ' class="on"' : '') + '></i>'; }).join('') + '</span></div>';
    };
    var st = d.step || 1;
    if (live && st === 1) {
      // 1 — avval: jonli yoki vaqtli (savollar shunga qarab tanlanadi)
      var et = endFromHHMM(d.endTime);
      h += stepTop(1, 'home') + '<h1 class="h-big">Qanday o\'ynaymiz?</h1><div class="stack" style="gap:10px">' +
        radioCard(!d.timed, 'Jonli — Telegram guruhda', 'Bot guruhingizga keladi, hamma birga o\'ynaydi. «Kim eng…?» savollari bilan', 'timedSet', '0') +
        radioCard(d.timed, 'Vaqtli — kun davomida', 'Har kim o\'zi qulay vaqtda kodni yozib javob beradi. Tanlagan soatingda yopiladi', 'timedSet', '1') + '</div>';
      if (d.timed) h += '<div class="card stack"><label for="endT" class="own-l">Soat nechada yopilsin?</label><input id="endT" type="time" data-act="endTime" value="' + esc(d.endTime) + '" style="font-size:24px;font-weight:800;text-align:center">' +
        '<p class="hint center" id="endHint">' + (et ? (et.getDate() !== new Date().getDate() ? 'Ertaga ' : 'Bugun ') + hhmm(et) + ' da yopiladi' : 'Vaqtni tanlang') + '</p></div>' +
        '<p class="hint">Vaqtli o\'yinda «Kim eng…?» (do\'st tanlanadigan) savollar bo\'lmaydi — odamlar har xil vaqtda kirgani uchun ro\'yxat to\'liq bo\'lmaydi.</p>';
      h += '<div class="bar-pad"></div><div class="dock2"><button class="primary" data-act="toStep" data-v="2">Davom etish →</button></div>';
      return h;
    }
    if (live && st === 2) {
      h += stepTop(2, 'home') + '<h1 class="h-big">Qaysi savollar bo\'lsin?</h1><p class="hint" style="font-size:15px">Belgilanganlar o\'yinda chiqadi. Bossang — olib tashlanadi.</p>' + questionPicker(d) +
        '<div class="bar-pad"></div><div class="dock2"><span class="cnt"><b>' + n + ' ta</b>tanlandi</span><button class="primary" data-act="toStep" data-v="3"' + (n ? '' : ' disabled') + '>Davom etish →</button></div>';
      return h;
    }
    if (live && !d.timed) {
      // Jonli o'yin — Telegram guruhda (bot orqali), xona ochilmaydi
      h += stepTop(3, 'toStep" data-v="2') + '<h1 class="h-big">Qaysi guruhda o\'ynaymiz?</h1>' +
        '<div class="kn-steps">' + ['Pastdagi tugmani bosing va guruhni tanlang', 'Bot guruhda o\'yinni ochadi', "Do'stlaringiz «✋ Men ham!» ni bosadi", 'Siz «▶️ Boshlash» ni bosasiz — har savolga 30 soniya'].map(function (t, i) {
          return '<div class="kn-step" style="--c:var(--accent)"><span class="step">' + (i + 1) + '</span><span>' + t + '</span></div>'; }).join('') + '</div>' +
        '<div class="card stack" style="gap:6px"><b>Tayyor</b><span class="hint" style="font-size:14px">' + n + ' ta savol · guruhda, bot orqali</span></div>' +
        (d.gsent ? '<div class="sec green"><b>✅ Telegram ochildi</b><span class="small">Guruhni tanlagan bo\'lsangiz, o\'yin o\'sha yerda boshlandi. Telegramga qayting 👉</span></div>' : '') +
        '<div class="bar-pad"></div><div class="dock2 col"><button class="primary" data-act="groupGo"' + (S.busy ? ' disabled' : '') + '>👥 ' + (d.gsent ? 'Boshqa guruhni tanlash' : 'Guruhni tanlash') + '</button><span class="hint center">Bot guruhdagi yozishmalarni o\'qimaydi</span></div>';
      return h;
    }
    if (live) {
      h += stepTop(3, 'toStep" data-v="2') + '<h1 class="h-big">Ovozlar ko\'rinsinmi?</h1>' +
        switchRow(d.anon, "Yo'q, sir qolsin", 'Kim kimga ovoz bergani hech kimga ko\'rinmaydi', 'anon', '<span class="sw-ic">' + I.lock + '</span>') +
        '<p class="hint">' + (d.anon ? 'Ko\'pchilik shunday o\'ynaydi — bemalol rost javob berasizlar.' : 'Natijada kim kimga ovoz bergani hammaga ko\'rinadi.') + '</p>' +
        groupPicker(d) +
        '<div class="card stack" style="gap:6px"><b>Tayyor</b><span class="hint" style="font-size:14px">' + (d.timed ? 'Vaqtli o\'yin · ' + (endFromHHMM(d.endTime) ? hhmm(endFromHHMM(d.endTime).toISOString()) + ' da yopiladi' : '') : 'Jonli o\'yin') + ' · ' + n + ' ta savol</span></div>' +
        '<div class="bar-pad"></div><div class="dock2 col"><button class="primary" data-act="create"' + (S.busy ? ' disabled' : '') + '>Xona yaratish</button><span class="hint center">O\'yin tugagach natija senga botda keladi</span></div>';
      return h;
    }
    // So'rovnoma — bitta sahifa
    h += '<div class="wiz-top">' + backBtn('home') + '<h1 style="font-size:24px">Yangi so\'rovnoma</h1></div>' +
      '<div class="card stack"><label for="ptitle" class="own-l">Nomi</label><input id="ptitle" data-act="ptitle" maxlength="80" value="' + esc(d.title) + '" placeholder="Masalan: Meni qanchalik bilasiz?"></div>' +
      '<div class="card stack"><div class="row-h"><b>Savollar</b><span class="muted">' + n + ' ta</span></div>' + questionPicker(d) + '</div>' +
      '<div class="card stack"><b>Qancha vaqt ochiq tursin?</b><div class="dur4">' + [[6, '6 soat'], [12, '12 soat'], [24, '1 kun'], [48, '2 kun']].map(function (x) {
        return '<button data-act="hours" data-v="' + x[0] + '" class="' + (d.hours === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      switchRow(d.reveal === 'end', 'Natijani faqat men ko\'raman', d.reveal === 'end' ? 'Vaqt tugagach bot senga yuboradi' : 'Javob bergan har kim natijani darhol ko\'radi', 'revealToggle') +
      switchRow(!d.anon, 'Kim nima deganini ko\'raman', !d.anon ? 'Javob berganlarning ismi faqat senga ko\'rinadi' : 'Hamma yashirin javob beradi', 'anon') +
      '<div class="bar-pad"></div><div class="dock2"><button class="primary" data-act="create"' + (S.busy || !n ? ' disabled' : '') + '>Havolani olish</button></div>';
    return h;
  }

  // ---------- Jonli xona ----------
  function progress(r) { var h = '<div class="progress">'; for (var i = 0; i < r.total; i++) h += '<i class="' + (i <= r.qi ? 'on' : '') + '"></i>'; return h + '</div>'; }
  function reportBtn(kind, ref, qi, q) { return q && q.custom ? '<button class="report" data-act="report" data-kind="' + kind + '" data-ref="' + esc(ref) + '" data-qi="' + qi + '">Shikoyat qilish</button>' : ''; }

  function resultBlock(res, showVoters, withWinner) {
    if (res.t === 'reyting') {
      var h = '<div class="card center stack" style="gap:6px"><span class="small muted">O\'rtacha baho</span><span class="avg">' + (res.avg == null ? '—' : res.avg) + '</span><span class="small muted">' + res.total + ' ta ovoz</span></div>';
      if (showVoters && res.items && res.items.length) h += '<div class="list">' + res.items.map(function (x) { return '<div class="row"><span class="grow">' + esc(x.label) + '</span><b>' + x.n + '</b></div>'; }).join('') + '</div>';
      return h;
    }
    if (!res.total) return '<div class="card center muted">Hali ovoz yo\'q</div>';
    var out = '', items = res.items.slice();
    if (res.t !== 'kim') items.sort(function (a, b) { return b.n - a.n; });
    var top = items[0];
    if (withWinner && res.t === 'kim' && top && top.n > 0) {
      out += '<div class="winner fade"><span class="crown">' + crown(40) + '</span><span class="ring">' + avatar(top.label, top.key, top.photo, 92) + '</span><span class="nm">' + esc(top.label) + '</span><span class="sc">' + top.n + ' ovoz · ' + Math.round(top.n * 100 / res.total) + '%</span></div>';
    }
    out += '<div class="bars">' + items.map(function (x, k) {
      var pct = Math.round(x.n * 100 / res.total);
      return '<div><div class="bar' + (k === 0 && x.n > 0 ? ' top' : '') + '"><div class="fill" style="width:' + pct + '%"></div>' + (res.t === 'kim' ? avatar(x.label, x.key, x.photo, 28) : '') + '<span class="lb">' + esc(x.label) + '</span><b>' + x.n + '</b></div>' +
        (showVoters && x.voters && x.voters.length ? '<p class="voters">' + x.voters.map(esc).join(', ') + '</p>' : '') + '</div>';
    }).join('') + '</div>';
    return out;
  }

  function choicesView(q, pending, qi) {
    var a = qi == null ? '' : ' data-qi="' + qi + '"';
    var sel = function (k) { return String(pending) === String(k) ? ' sel' : ''; };
    if (q.t === 'kim') {
      if (!q.people || !q.people.length) return '<div class="card muted center">Ovoz berish uchun boshqa o\'yinchilar kerak</div>';
      return '<div class="people">' + q.people.map(function (p) {
        return '<button class="person' + sel(p.uid) + '" data-act="vote" data-c="' + esc(p.uid) + '"' + a + '>' + (sel(p.uid) ? '<span class="ck">' + I.check + '</span>' : '') + avatar(p.name, p.uid, p.photo, 68) + '<span class="nm">' + esc(p.name) + (p.me ? ' (siz)' : '') + '</span></button>';
      }).join('') + '</div>';
    }
    var ck = function (k) { return sel(k) ? '<span class="ck">' + I.check + '</span>' : ''; };
    if (q.t === 'uyoki') return '<div class="pair">' + q.opts.map(function (o, k) { return '<button class="big' + sel(k) + '" data-act="vote" data-c="' + k + '"' + a + '>' + ck(k) + esc(o) + '</button>'; }).join('') + '</div>';
    if (q.t === 'hayoq') return '<div class="pair"><button class="big' + sel('ha') + '" data-act="vote" data-c="ha"' + a + '>' + ck('ha') + '👍 Ha</button><button class="big' + sel('yoq') + '" data-act="vote" data-c="yoq"' + a + '>' + ck('yoq') + '👎 Yo\'q</button></div>';
    if (q.t === 'reyting') { var h = '<div class="grid10">'; for (var n = 1; n <= 10; n++) h += '<button class="' + sel(n).trim() + '" data-act="vote" data-c="' + n + '"' + a + '>' + n + '</button>'; return h + '</div>'; }
    // Variantlar (va 👑 test savollari): har biri alohida katta tugma, harf bilan
    return '<div class="optcs">' + q.opts.map(function (o, k) { return '<button class="optc' + sel(k) + '" data-act="vote" data-c="' + k + '"' + a + '><span class="oc-l">' + 'ABCDEF'.charAt(k) + '</span><span class="oc-t">' + esc(o) + '</span>' + (sel(k) ? '<span class="oc-ck">' + I.check + '</span>' : '') + '</button>'; }).join('') + '</div>';
  }

  // ---------- Javob berish paneli: bitta ekranda bitta savol (xona, so'rovnoma, 👑 test — hammasida bir xil) ----------
  var HOW = { kim: "Bitta odamni bosing (o'zingizni ham tanlasa bo'ladi)", uyoki: 'Ikkitasidan birini bosing', hayoq: "«Ha» yoki «Yo'q»ni bosing", reyting: "1 dan 10 gacha baho bosing: 1 — juda kam, 10 — juda ko'p", variant: 'Bittasini bosing', g: 'Bittasini bosing' };
  function ansLabel(q, a) {
    if (a == null) return '—';
    if (q.t === 'kim') { var pp = (q.people || []).filter(function (x) { return String(x.uid) === String(a); })[0]; return pp ? pp.name : '?'; }
    if (q.t === 'hayoq') return a === 'ha' ? '👍 Ha' : "👎 Yo'q";
    if (q.t === 'reyting') return a + ' / 10';
    return (q.opts || [])[a] != null ? q.opts[a] : '?';
  }
  function firstEmpty(A, n) { for (var k = 0; k < n; k++) if (A.ans[k] == null) return k; return n; }
  function stepper(o) {
    var A = o.A, qs = o.qs, n = qs.length, fe = firstEmpty(A, n), h = o.head || '';
    if (A.i > fe) A.i = fe;
    var dots = '<div class="stp-dots">';
    for (var j = 0; j < n; j++) dots += '<button class="' + (A.ans[j] != null ? 'ok' : '') + (j === A.i ? ' cur' : '') + '" data-act="stepGo" data-i="' + j + '"' + (j > fe ? ' disabled' : '') + ' aria-label="' + (j + 1) + '">' + (A.ans[j] != null && j !== A.i ? '✓' : (j + 1)) + '</button>';
    dots += '</div>';
    if (A.i < n) {
      var q = qs[A.i];
      h += '<div class="stp-top"><span>Savol</span><b>' + (A.i + 1) + ' / ' + n + '</b></div>' + dots +
        '<div class="sec ' + QCOL[A.i % QCOL.length] + ' qcard"><h2 class="qtitle">' + o.title(q) + '</h2>' + (o.sub ? o.sub(q, A.i) : '') +
        '<p class="qhow"><span>👇</span><span>' + HOW[q.t] + '</span></p>' + choicesView(q, A.ans[A.i]) + '</div>' +
        (o.extra ? o.extra(A.i) : '') +
        '<div class="stp-nav">' + (A.i > 0 ? '<button class="secondary" data-act="stepBack">← Orqaga</button>' : '<span></span>') +
        '<button class="primary" data-act="stepNext"' + (A.ans[A.i] == null ? ' disabled' : '') + '>' + (A.i === n - 1 || A.back ? 'Tekshirish →' : 'Keyingi →') + '</button></div>' +
        (o.note ? '<p class="tip">' + o.note + '</p>' : '');
    } else {
      // Yuborish tugmasi TEPADA: odam "javob berdim" deb o'ylab, yubormasdan chiqib ketmasin
      h += dots + '<div class="card send-card fade"><span class="send-ic">' + SEND + '</span><h2>Javoblar hali yuborilmadi</h2><span class="muted">Hammasiga javob berdingiz. Endi pastdagi tugmani bosing 👇</span>' +
        '<button class="primary go" data-act="' + o.submit + '"' + (S.busy ? ' disabled' : '') + '>' + o.submitLabel + '</button>' + (o.warn ? '<span class="small muted">' + o.warn + '</span>' : '') + '</div>' +
        '<p class="label">Javoblaringiz · o\'zgartirish uchun bosing</p>' +
        '<div class="revs">' + qs.map(function (qq, k) {
          return '<button class="rev" data-act="stepGo" data-i="' + k + '"><span class="rv-n">' + (k + 1) + '</span><span class="rt"><span class="rv-q">' + o.title(qq) + '</span><b>' + esc(ansLabel(qq, A.ans[k])) + '</b></span><span class="rv-e">' + I.edit + '</span></button>';
        }).join('') + '</div>';
    }
    return h;
  }
  function curStep() {
    if (S.screen === 'room' && S.room && S.room.questions) return { A: answering(S.room), n: S.room.total };
    if (S.screen === 'poll' && S.poll && S.poll.questions && !S.poll.answered) return { A: pollA(S.poll), n: S.poll.questions.length };
    if (S.screen === 'know') {
      if (S.kd && S.kd.started) return { A: S.kd, n: S.kd.list.length };
    }
    return null;
  }
  function pollA(p) { if (!S.pans || S.pans.id !== p.id) S.pans = { id: p.id, i: 0, ans: [] }; return S.pans; }

  // Javoblar faqat telefonda saqlanadi (xona kodi bo'yicha), yuborilgach tozalanadi
  function answering(r) {
    if (!S.ans || S.ans.code !== r.code) S.ans = { code: r.code, i: 0, ans: [] };
    return S.ans;
  }
  function isAnswering() { return !!(S.screen === 'room' && S.room && S.room.state === 'play' && S.room.questions && !S.room.gone); }
  function syncClosing() {
    if (!tg) return;
    try { var on = isAnswering() && S.ans && S.ans.ans.length > 0; if (on) tg.enableClosingConfirmation(); else tg.disableClosingConfirmation(); } catch (e) {}
  }
  function leaveRoom(then) {
    var r = S.room; if (!r) return then && then();
    api('/api/room', { a: 'leave', code: r.code }).then(function () {
      stopPolling(); S.ans = null; S.room = null; S.myRoom = null; toast("Xonadan chiqdingiz"); then ? then() : (go('home'), loadHome());
    }).catch(function (e) { toast(e.message); });
  }
  // Uyga qaytish: javob berayotgan bo'lsa ogohlantiramiz
  function safeHome() {
    if (S.screen === 'create' && S.draft && S.draft.mode === 'live' && (S.draft.step || 1) > 2) { S.draft.step--; render(true); window.scrollTo(0, 0); return; }
    // Javob berayotganda Telegram "orqaga" tugmasi — oldingi savolga qaytaradi
    var cs = curStep();
    if (cs && cs.A.i > 0) { cs.A.i--; cs.A.back = false; render(true); window.scrollTo(0, 0); return; }
    if (S.screen === 'know' && S.kd && S.kd.started && !S.kd.ans.length) { S.kd.started = false; render(true); return; }
    if (S.screen === 'know' && S.kd && S.kd.ans.length) return ask("Test hali yaratilmadi. Chiqsangiz javoblaringiz saqlanmaydi. Chiqamizmi?", function () { S.kd = null; go('home'); loadHome(); });
    if (isAnswering() && !S.room.owner) {
      return ask("Chiqsangiz javoblaringiz saqlanmaydi va o'yindan chiqasiz. Chiqamizmi?", function () { leaveRoom(); });
    }
    if (isAnswering() && S.room.owner && S.ans && S.ans.ans.length) {
      return ask("Javoblaringiz hali yuborilmagan va saqlanmaydi. Baribir chiqamizmi?", function () { S.ans = null; go('home'); loadHome(); });
    }
    go('home'); loadHome();
  }
  function roomView() {
    var r = S.room;
    if (!r) return '<div class="center muted" style="padding-top:40vh">Yuklanmoqda…</div>';
    var h = banner(r.anon, 'r' + r.code);
    var host = r.players[0];
    var delBtn = r.owner && r.state !== 'done' ? '<button class="ghost" style="color:var(--red)" data-act="deleteRoom">Xonani o\'chirish</button>' : '';

    if (r.state === 'lobby') {
      h += '<div class="ok-h">' + (r.owner ? '<span class="ok-ic">' + I.check + '</span><h1>Xona tayyor!</h1>' : '<span class="ok-ic">' + I.check + '</span><h1>Siz xonadasiz</h1>') + '</div>' +
        '<div class="card code-big"><span class="muted" style="font-weight:600;font-size:14px">Xona kodi</span><span class="code">' + esc(r.code) + '</span><span class="hint center">Do\'stlaring shu havola yoki kod bilan kiradi</span></div>' +
        '<button class="primary" data-act="invite">' + SEND + 'Telegram\'da yuborish</button><button class="secondary" data-act="copyRoom">Havolani nusxalash</button>' +
        (r.owner ? '<button class="secondary" data-act="playGroup" data-id="' + esc(r.code) + '">👥 Guruhda o\'ynash</button>' : '') +
        '<div class="row-h" style="margin-top:8px"><h2 style="font-size:20px">Kelganlar</h2><span class="cnt-b">' + r.players.length + ' kishi</span></div>' +
        '<div class="list">' + r.players.map(function (p) {
          return '<div class="row">' + avatar(p.name, p.uid, p.photo, 40) + '<span class="grow" style="font-weight:600">' + esc(p.name) + (p.uid === r.me.uid ? ' <span class="muted" style="font-weight:500">(sen)</span>' : '') + '</span>' + (host && p.uid === host.uid ? '<span style="color:var(--gold)" aria-label="Boshlovchi">' + crown(18) + '</span>' : '') + '</div>';
        }).join('') + '</div><p class="hint">Yangi kelganlar shu yerda o\'zi paydo bo\'ladi.</p><div class="spacer"></div>';
      h += r.owner
        ? '<button class="dark-btn big" data-act="start"' + (r.players.length < 2 || S.busy ? ' disabled' : '') + '>O\'yinni boshlash</button><p class="hint center">' + (r.players.length < 2 ? 'Kamida 2 kishi kerak — do\'stlaringni chaqir' : 'Hamma kelgach bos') + '</p>' + delBtn
        : '<p class="muted center">Boshlovchi o\'yinni boshlashini kuting…</p><button class="ghost" style="color:var(--red)" data-act="leaveRoom">Xonadan chiqish</button>';
      return h;
    }

    if (r.state === 'play' && r.endsAt) {
      h += '<div class="sec amber" style="gap:6px"><b>⏰ Muddatli o\'yin · ' + hhmm(r.endsAt) + ' da tugaydi</b><span class="small">' + leftText(r.endsAt) + ' · kod: <b>' + esc(r.code) + '</b> · ' + r.activeCount + ' kishi qo\'shildi</span>' +
        (r.owner ? '<div class="pair"><button class="secondary" style="background:var(--card)" data-act="copyRoom">Nusxalash</button><button class="primary" style="min-height:48px" data-act="invite">Taklif qilish</button></div>' : '') + '</div>';
    }
    if (r.state === 'play') {
      // Hali javob berayapti: savollar telefonda yechiladi, oxirida birga yuboriladi
      if (r.questions) {
        var A = answering(r);
        var qsR = r.questions.map(function (q) { return q.t === 'kim' ? Object.assign({}, q, { people: r.people }) : q; });
        h += stepper({ A: A, qs: qsR, title: function (q) { return esc(q.text); }, sub: function (q, i) { return reportBtn('room', r.code, i, q); },
          submit: 'submitRoom', submitLabel: '✅ Javoblarni yuborish', warn: '⚠️ Yubormasangiz javoblaringiz saqlanmaydi.',
          note: '💾 Javoblar oxirida «Yuborish» tugmasi bilan birga saqlanadi' }) +
          '<div class="foot">' + (r.anon ? I.lock : I.eye) + (r.anon ? 'Ovozlar yashirin' : 'Ovozlar ochiq') + ' · ' + r.finished + ' / ' + r.activeCount + ' kishi tugatdi</div>';
        if (!r.owner) h += '<button class="ghost" style="color:var(--red)" data-act="leaveRoom">Xonadan chiqish</button>';
        else h += '<button class="ghost" data-act="endNow">Hozir yakunlash</button>';
        return h;
      }
      // Tugatdi — boshqalarni kutadi
      h += '<div class="card done-card fade"><span class="ok">' + I.checkBig + '</span><h2>' + (r.joined ? 'Sen tugatding!' : 'O\'yin ketmoqda') + '</h2><span class="muted">' + (r.endsAt ? 'Natija ' + hhmm(r.endsAt) + ' da ochiladi ⏳' : 'Hamma tugatgach natija o\'zi ochiladi ⏳') + '</span></div>' +
        '<p class="label">Kim qayerda · ' + r.finished + ' / ' + r.activeCount + ' tugatdi</p><div class="list">' + r.players.map(function (p) {
          var done = p.n >= r.total, pct = p.gone ? 0 : Math.round(p.n * 100 / r.total);
          if (p.gone) return '<div class="row" style="opacity:.55">' + avatar(p.name, p.uid, p.photo) + '<span class="grow">' + esc(p.name) + '</span><span class="small muted">Chiqib ketdi</span></div>';
          return '<div class="row">' + avatar(p.name, p.uid, p.photo) + '<span class="grow"><span style="display:block">' + esc(p.name) + (p.uid === r.me.uid ? ' <span class="muted">(siz)</span>' : '') + '</span><span class="meter" style="margin-top:6px"><i style="width:' + pct + '%"></i></span></span><span class="small" style="font-weight:700;color:' + (done ? 'var(--green)' : 'var(--muted)') + '">' + (done ? 'Tugatdi ✓' : 'Javob bermoqda…') + '</span></div>';
        }).join('') + '</div>' + '<div class="spacer"></div>' +
        (r.owner ? '<p class="tip">Kimdir chiqib ketgan bo\'lsa, kutmasdan yakunlashingiz mumkin.</p><button class="secondary" data-act="endNow">Hozir yakunlash</button>' + delBtn : '');
      return h;
    }

    // Tugadi — toj kartasi.
    // K = toj savollari ("Kim…?") soni. Toj kartasi: g'olib bo'lsang — har doim; yutqazgan bo'lsang — faqat K ≥ 2 da
    // ("Bu safar toj boshqaga"). K = 0 yoki (K = 1 va yutqazdi) — oddiy "O'yin tugadi" kartasi.
    var mine = [], K = 0;
    (r.final || []).forEach(function (res) {
      if (res.t !== 'kim') return;
      K++;
      var top = res.items.length ? res.items[0].n : 0; // items ovozlar bo'yicha kamayish tartibida
      if (top > 0 && res.items.some(function (x) { return x.n === top && x.key === r.me.uid; })) {
        var tt = /^Kim(ning|ga|ni|dan)?\s/i.test(res.text) ? res.text.replace(/^Kim(ning|ga|ni|dan)?\s*/i, '').replace(/\?$/, '') : res.text.replace(/\?$/, '');
        mine.push(tt.charAt(0).toUpperCase() + tt.slice(1));
      }
    });
    S.myTitles = mine;
    var storyHead = '<div class="story fade"><div class="top-line"><span>TOJLI</span><span>' + r.players.length + ' do\'st ovozi</span></div>';
    if (mine.length) {
      h += storyHead + '<span class="crown">' + crown(56) + '</span><span class="ring">' + avatar(r.me.name, r.me.uid, r.me.photo, 116) + '</span>' +
        '<span class="nm">' + esc(r.me.name) + '</span><span class="sub">Do\'stlarim meni shunday tanladi</span><div class="tags">' + mine.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<span class="ad">Sen ham o\'ynab ko\'r · @' + BOT + '</span></div>';
    } else if (K >= 2) {
      h += storyHead + '<span class="crown" style="opacity:.35">' + crown(56) + '</span><span class="ring">' + avatar(r.me.name, r.me.uid, r.me.photo, 116) + '</span>' +
        '<span class="nm">' + esc(r.me.name) + '</span><span class="sub">Bu safar toj boshqaga nasib qildi. Keyingisida!</span>' +
        '<span class="ad">Sen ham o\'ynab ko\'r · @' + BOT + '</span></div>';
    } else {
      h += '<div class="card done-card fade"><span class="ok">' + I.checkBig + '</span><h2>O\'yin tugadi!</h2><span class="muted">' + r.players.length + ' kishi qatnashdi · natijalar pastda 👇</span></div>';
    }
    h +=
      (canStory ? storyBtn('game') : '<p class="hint center">Skrinshot qilib storisga joylang 📸</p>') +
      (r.groupId ? '<button class="secondary" data-act="groupBoard" data-id="' + esc(r.groupId) + '">' + crown(20) + ' Guruhning haftalik reytingi</button>' : '') +
      '<button class="primary" data-act="shareCrown">Do\'stlarga ulashish</button>' +
      (r.questions && r.questions.length ? '<button class="orange" data-act="cloneRoom"' + (S.busy ? ' disabled' : '') + '>🔁 Xuddi shunday tuzish</button>' : '') +
      '<button class="secondary" data-act="newLive">Yangi o\'yin</button>' +
      '<p class="label">Barcha natijalar</p>' + (r.final || []).map(function (res) { return '<div class="stack">' + '<div class="qmeta" style="justify-content:flex-start;gap:8px">' + badge(res.t) + '<b>' + esc(res.text) + '</b></div>' + resultBlock(res, !r.anon, true) + '</div>'; }).join('') +
      '<p class="hint center">O\'yin tugadi, ovozlar bazadan o\'chirildi.</p><button class="ghost" data-act="home">Bosh sahifa</button>';
    return h;
  }

  // ---------- Ommaviy so'rovnoma ----------
  var QCOL = ['blue', 'purple', 'gold', 'green', 'amber', 'teal'];
  function pollView() {
    var p = S.poll;
    if (!p) return '<div class="center muted" style="padding-top:40vh">Yuklanmoqda…</div>';
    var h = banner(p.anon, 'p' + p.id) +
      '<div class="code-card" style="align-items:flex-start;gap:8px"><span class="ic blue" style="width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center">' + I.poll + '</span><h1>' + esc(p.title) + '</h1>' +
      '<span class="small muted">' + esc(p.ownerName) + ' · ' + leftText(p.expiresAt) + (p.voters != null ? ' · ' + p.voters + ' kishi qatnashdi' : '') + '</span></div>';
    if (!p.answered) {
      h += stepper({ A: pollA(p), qs: p.questions, title: function (q) { return esc(q.text); }, sub: function (q, i) { return reportBtn('poll', p.id, i, q); },
        submit: 'pollSubmit', submitLabel: '✅ Javoblarni yuborish', warn: "Yuborgandan keyin o'zgartirib bo'lmaydi" });
    } else {
      h += '<div class="kf-sent fade"><span class="kf-ok">' + I.checkBig + '</span><h2>Yuborildi!</h2><span class="muted">Rahmat! Javobingiz qabul qilindi</span>' +
        (p.reveal === 'end' && !p.owner ? '<span class="muted small">⏰ Natijalar sir — vaqt tugagach faqat ' + esc(p.ownerName) + 'ga yuboriladi</span>' : '') + '</div>' +
        (!p.owner ? '<button class="kf-hero pink" data-act="newKnow"><span class="kf-t">' + crown(28) + '<span>Endi sizning navbatingiz</span></span><span class="kf-s">Do\'stlaringiz sizni qanchalik biladi? Test tuzing</span></button>' : '');
    }
    if (p.owner) {
      h += '<div class="card stack"><b>Havolani profilingizga qo\'ying</b><p class="hint">Telegram bio, Instagram yoki kanalingizga joylang. Muddat tugagach natijani bot yuboradi.</p>' +
        '<input readonly value="' + esc(pollLink(p.id)) + '" aria-label="So\'rovnoma havolasi"><div class="pair"><button class="secondary" style="background:var(--bg)" data-act="copyPoll">Nusxalash</button><button class="primary" style="min-height:50px" data-act="sharePoll">Ulashish</button></div>' + storyBtn('poll') + '<button class="secondary" style="background:var(--bg)" data-act="playGroup" data-id="' + esc(p.id) + '">👥 Guruhda o\'ynash</button></div>';
    }
    if (p.results) {
      h += '<p class="label">Natijalar' + (p.owner ? ' (siz va javob berganlar ko\'radi)' : '') + '</p>' + p.results.map(function (res, k) {
        return '<div class="sec ' + QCOL[k % QCOL.length] + '"><div class="qmeta" style="justify-content:flex-start;gap:8px">' + badge(res.t) + '<b>' + esc(res.text) + '</b></div>' + resultBlock(res, false, false) + '</div>';
      }).join('');
      if (p.details && p.details.length) {
        var paged = p.dpages > 1;
        h += '<p class="label">Kim nima dedi (faqat sizga)' + (paged ? ' · ' + (p.dpage * 5 + 1) + '–' + Math.min(p.voters, p.dpage * 5 + 5) + ' / ' + p.voters : '') + '</p><div class="list">' + p.details.map(function (d) {
          return '<div class="row" style="flex-direction:column;align-items:flex-start;gap:4px"><b>' + esc(d.name) + '</b><span class="small muted">' + (d.answers || []).map(function (a, i) {
            var q = p.questions[i], lab = a;
            if (q.t === 'uyoki' || q.t === 'variant') lab = tr(q.opts[a]); if (q.t === 'hayoq') lab = a === 'ha' ? tr('Ha') : tr("Yo'q");
            return (i + 1) + ') ' + esc(lab);
          }).join(' · ') + '</span></div>';
        }).join('') + '</div>';
        if (paged) h += '<div class="pair"><button class="secondary" data-act="dPage" data-v="-1"' + (p.dpage <= 0 || S.busy ? ' disabled' : '') + '>← Oldingi 5</button><button class="secondary" data-act="dPage" data-v="1"' + (p.dpage >= p.dpages - 1 || S.busy ? ' disabled' : '') + '>Keyingi 5 →</button></div>';
      }
      h += '<button class="ghost" data-act="pollRefresh">Yangilash</button>';
    }
    if (p.owner && p.reveal === 'end') h += '<div class="sec amber"><b>⏰ Natija soati</b><span class="small">Natijani hozircha hech kim, hatto siz ham ko\'rmaysiz. ' + leftText(p.expiresAt) + ' — keyin @' + BOT + ' natijani sizga yuboradi. Erta kerak bo\'lsa, pastdan yoping.</span></div>';
    if (p.owner) h += '<button class="ghost" style="color:var(--red)" data-act="deletePoll"' + (S.busy ? ' disabled' : '') + '>' + (p.reveal === 'end' ? 'Hozir yopish va natijani olish' : 'So\'rovnomani o\'chirish') + '</button>';
    h += '<button class="ghost" data-act="home">Bosh sahifa</button>';
    return h;
  }


  // ---------- 👑 Bilgan tojni oladi ----------
  var KN = '<span class="kn-crown">' + '👑' + '</span>';
  function knowCard() {
    var mk = S.myKnow, act = mk && mk.state === 'open';
    return '<button class="kf-hero" data-act="' + (act ? 'openMyKnow' : 'newKnow') + '"><span class="kf-t">' + crown(30) + '<span>Bilgan tojni oladi</span></span>' +
      '<span class="kf-s">O\'zing haqingda 10 ta savol. Do\'stlaringdan kim seni eng yaxshi biladi?</span>' +
      (act ? '<span class="kf-live">Faol testing · ' + mk.plays + ' kishi yechdi</span>' : '') + '</button>';
  }
  var KN_CTA = '<button class="big-card gold" data-act="newKnow"><span class="bc-ic">' + crown(30) + '</span><span class="rt"><b>Endi o\'z testingni tuz</b><span>Do\'stlaring seni qanchalik biladi?</span></span>' + CHEV + '</button>';
  function knowA(v) { if (!S.kans || S.kans.id !== v.id) S.kans = { id: v.id, i: 0, ans: [], right: [], started: false, wait: false }; return S.kans; }
  function qName(q, name) { return esc(q.text).split('{n}').join('<b>' + esc(name) + '</b>'); }
  function myName() { return (S.me && S.me.nick) || (tgUser && tgUser.first_name) || 'Siz'; }
  function knowSteps(list) { return '<div class="kn-steps">' + list.map(function (t, i) { return '<div class="kn-step"><span class="step">' + (i + 1) + '</span><span>' + t + '</span></div>'; }).join('') + '</div>'; }
  function knowView() {
    var D = S.kd;
    if (D) {
      if (!D.pool) return '<div class="center muted" style="padding-top:40vh">Yuklanmoqda…</div>';
      if (!D.started) {
        return '<div class="kn-hero">' + KN + '<h1 class="h-big">Bilgan tojni oladi</h1><p class="muted">Do\'stlaringizdan kim sizni eng yaxshi biladi? Bilib olamiz!</p></div>' +
          knowSteps(["O'zingiz haqingizda 10 ta savolga rost javob berasiz", "Havolani do'stlaringizga yuborasiz", 'Ular sizni topishga urinadi', "Eng ko'p topgan 👑 tojni oladi"]) +
          '<div class="sec amber"><span class="small">📊 Kim necha ball olganini siz ko\'rasiz. Do\'stlaringiz esa faqat o\'z o\'rnini ko\'radi. Test 7 kun ochiq turadi.</span></div>' +
          '<div class="spacer"></div><button class="primary go" data-act="kBegin">Boshlash →</button><button class="ghost" data-act="home">Bosh sahifa</button>';
      }
      var nm = myName(), qs = D.list.map(function (pi) { return Object.assign({ t: 'g' }, D.pool[pi]); });
      return '<div class="kn-bar">' + crown(18) + '<b>Bilgan tojni oladi</b><span class="small muted">O\'zingiz haqingizda rost javob bering</span></div>' +
        stepper({ A: D, qs: qs, title: function (q) { return qName(q, nm); },
          sub: function () { return '<p class="small muted" style="margin-top:-6px">(' + esc(nm) + ' — bu siz 🙂)</p>'; },
          extra: function () { return D.used < D.pool.length ? '<button class="ghost" data-act="kSwap">🔄 Boshqa savol berish</button>' : ''; },
          submit: 'kCreate', submitLabel: '👑 Testni yaratish', warn: "Keyin havolani do'stlaringizga yuborasiz" });
    }
    var v = S.know;
    if (!v) return '<div class="center muted" style="padding-top:40vh">Yuklanmoqda…</div>';
    return v.owner ? knowOwnerView(v) : knowGuestView(v);
  }
  // Mehmon: tepada qirollik (hozirgi holati), o'zi yerda; har to'g'ri javobda bir qavat ko'tariladi
  function guestTower(v, score) {
    var n = (v.questions && v.questions.length) || (v.played && v.played.total) || v.total || 10;
    return cityHtml('kg', cityModel(v, { name: myName(), score: score, total: n, photo: tgUser && tgUser.photo_url, me: true }));
  }
  function knowGuestView(v) {
    var h = '';
    if (v.played && S.klampStep === v.id && !v.myLamp) {
      // 🏮 Test tugadi → avval chiroq osish (o'tkazib yuborsa ham bo'ladi), keyin natija
      var fn = String(v.ownerName || '').split(' ')[0];
      return '<div class="card center kg-done"><span class="kg-lamp">🏮</span><b style="font-size:20px">✅ Javoblar yuborildi · ' + v.played.score + '/' + v.played.total + '</b>' +
        '<span class="pf-sm">Sizning gaplaringiz chiroq bo\'lib ' + esc(fn) + 'ning qirolligiga osiladi 🏮</span></div>' +
        lampCard(v) + '<button class="ghost" data-act="lampSkip">O\'tkazib yuborish →</button>';
    }
    if (v.played) {
      var sc = v.played.score, tot = v.played.total, r = sc / tot;
      var msg = sc >= tot ? 'Taxtga chiqdingiz! 👑' : r >= 0.6 ? 'Zo\'r natija! 👏' : r >= 0.3 ? 'Yomon emas 🙂' : 'Ko\'proq suhbatlashish kerak ekan 😅';
      h += '<div class="tw-card kg-res">' + guestTower(v, sc) + '</div>';
      var uv = unvon(sc, tot);
      h += '<div class="card kn-res fade"><span class="kn-score">' + sc + '<small>/' + tot + '</small></span>' +
        '<span class="kn-uvl">Unvoningiz</span><span class="kn-uv"><i>' + uv.e + '</i><b>' + uv.t + '</b></span>' +
        '<span class="small muted">' + msg + '</span>' +
        '<div class="kn-uvb"><button class="primary" data-act="kUnvon">📤 Ulashish</button>' + (canStory ? '<button class="orange" data-act="kUnvonStory">📸 Storisga</button>' : '') + '</div></div>';
      h += lampCard(v) + knowBoard(v) + activationCTA(v);
      if (S.kright && S.kright.id === v.id && S.kright.qs) {
        h += '<div class="revs">' + S.kright.qs.map(function (q, k) {
          return '<div class="rev"><span class="rv-n' + (S.kright.right[k] ? ' ok' : ' no') + '">' + (S.kright.right[k] ? '✓' : '✕') + '</span><span class="rt"><span class="rv-q">' + qName(q, v.ownerName) + '</span><span class="small ' + (S.kright.right[k] ? 'ok-t' : 'no-t') + '">' + (S.kright.right[k] ? 'Topdingiz ✅' : 'Topolmadingiz') + '</span></span></div>';
        }).join('') + '</div>';
      }
    } else if (v.state !== 'open') {
      h += '<div class="card done-card"><span style="font-size:40px">⏸</span><h2>Bu test yopilgan</h2><span class="muted">Endi javob qabul qilinmaydi</span></div>';
    } else {
      var A = knowA(v), qs = v.questions || [], n = qs.length, score = A.right.filter(Boolean).length;
      if (!A.started) {
        // 🏰 Havola orqali kirgan do'st: "Boshlash" emas — do'stining qirolligidan "Joy egallash"
        var fn0 = String(v.ownerName || '').split(' ')[0] || v.ownerName || '';
        return (S.firstRun ? obLangs() : '') +
          '<div class="ob-city">' + guestTower(v, 0) + '</div>' +
          '<h1 class="ob-h">' + esc(fn0) + ' sizni qirolligiga chaqirdi 🏰</h1>' +
          '<p class="ob-p">Do\'stingiz haqida qanchalik bilishingizni ko\'rsating. ' + n + ' ta savol: qancha ko\'p topsangiz, qirollikda shuncha katta uy sizniki 🏠</p>' +
          '<p class="ob-note">👀 Anonim emas: ismingiz va ballingiz test egasiga ko\'rinadi</p>' +
          '<div class="spacer"></div><button class="ob-btn pink xl" data-act="kStart">🏰 Joy egallash</button>' +
          '<p class="ob-crown">👑 Eng yaxshi bilgan toj oladi</p>';
      }
      if (A.i >= n) return '<div class="kg-play"><div class="kg-tw">' + guestTower(v, score) + '</div><div class="card center"><b>Natija yuborilmoqda…</b></div></div>';
      var q = qs[A.i], res = A.res;
      h = '<div class="kg-play"><div class="kg-tw">' + guestTower(v, score) + (S.kplus ? '<span class="kg-plus">⬆ +1</span>' : '') + '</div>' +
        '<div class="card kg-q"><div class="kg-n"><span>' + (A.i + 1) + ' / ' + n + '</span><span>✅ ' + score + ' ta topdingiz</span></div>' +
        '<h2 class="qtitle">' + qName(q, v.ownerName) + '</h2><div class="kg-opts">' + (q.opts || []).map(function (o, j) {
          var cls = A.pick === j ? (res === 'ok' ? ' ok' : res === 'no' ? ' no' : ' sel') : '';
          return '<button class="kg-opt' + cls + '" data-act="kPick" data-c="' + j + '"' + (A.wait ? ' disabled' : '') + '>' + esc(o) + '</button>';
        }).join('') + '</div></div></div>';
      return h;
    }
    if (!v.played) h += activationCTA(v);
    h += '<button class="ghost" data-act="home">Bosh sahifa</button>';
    return h;
  }
  function knowSubmit() {
    var KV = S.know, KA = KV && knowA(KV); if (!KA || S.busy) return;
    S.busy = true;
    var kqs = KV.questions;
    api('/api/know', { a: 'answer', id: KV.id, guesses: kqs.map(function (q, k) { return KA.ans[k] == null ? -1 : Number(KA.ans[k]); }) }).then(function (v) {
      S.busy = false; S.kright = { id: KV.id, right: v.right || [], qs: kqs }; S.know = v; S.kans = null; S.klampStep = (!v.myLamp && v.state === 'open') ? v.id : null; haptic('ok'); askWriteAccess(); render(true); window.scrollTo(0, 0);
    }).catch(function (e) { S.busy = false; if (e.status === 409 || e.status === 410) return openKnow(KV.id); render(); toast(e.message); });
  }
  function knowPick(c) {
    var KV = S.know, A = KV && knowA(KV); if (!A || A.wait || A.i >= (KV.questions || []).length) return;
    var at = A.i; A.wait = true; A.pick = c; A.res = null; haptic(); render();
    api('/api/know', { a: 'step', id: KV.id, k: at, c: c }).then(function (r) {
      A.ans[at] = r.c; A.right[at] = !!r.right; A.pick = r.c; A.res = r.right ? 'ok' : 'no';
      if (r.right) { S.kplus = true; haptic('ok'); } else if (tg && tg.HapticFeedback) { try { tg.HapticFeedback.notificationOccurred('error'); } catch (e) {} }
      render();
      setTimeout(function () {
        if (S.kans !== A) return;
        S.kplus = false; A.i = at + 1; A.pick = null; A.res = null; A.wait = false;
        if (A.i >= KV.questions.length) { render(); knowSubmit(); } else render();
      }, 950);
    }).catch(function (e) {
      A.wait = false; A.pick = null; render();
      if (e.status === 409 || e.status === 410) return openKnow(KV.id);
      toast(e.message);
    });
  }
  function knowRanking(list, avg, open) {
    var medal = ['🥇', '🥈', '🥉'];
    // 🤫 "Men seni qancha bilaman?": do'stlar sizni o'rtacha necha foiz bilishi
    var avgTxt = avg != null ? ' · do\'stlar sizni o\'rtacha <b>' + avg + '%</b> biladi' : '';
    return '<p class="label">Reyting · faqat sizga ko\'rinadi' + avgTxt + '</p><div class="list">' + list.map(function (r, k) {
      var pct = Math.round(r.score * 100 / r.total), ru = unvon(r.score, r.total);
      // 🤝 boshqa odam bo'lsa — qirolliklarni birlashtirish tugmasi (ittifoqda bo'lsa — belgi, so'rov yuborilgan bo'lsa — ⏳)
      var al = '';
      if (!r.me && r.uid) al = r.ally ? '<span class="al-tag">🤝 ittifoqda</span>' : r.req ? '<span class="al-tag wait">⏳ so\'rov</span>' : '<button class="al-btn" data-act="allyReq" data-v="' + esc(r.uid) + '" aria-label="Qirolliklarni birlashtirish">🤝</button>';
      return '<div class="row"' + (r.me ? ' style="background:var(--accent-soft)"' : '') + '><span class="rk">' + (medal[k] || (k + 1)) + '</span>' + avatar(r.name, r.name, null, 36) + '<span class="grow"><span style="display:block;font-weight:600">' + esc(r.name) + (r.me ? ' (siz)' : '') + '</span><span class="rk-uv"><i>' + ru.e + '</i><span>' + ru.t + '</span></span><span class="meter" style="margin-top:6px"><i style="width:' + pct + '%"></i></span></span><b>' + r.score + '/' + r.total + '</b>' + al +
        // 🔄 natijani bekor qilish: bu odam testni qaytadan ishlay oladi (faqat ochiq testda)
        (open && !r.me && r.uid ? '<button class="rk-x" data-act="kReset" data-v="' + esc(r.uid) + '" data-n="' + esc(r.name) + '" aria-label="Natijani bekor qilish">✕</button>' : '') + '</div>';
    }).join('') + '</div>';
  }
  // Mehmon yechgandan keyin: faqat o'z o'rni (reyting — faqat egasida)
  function knowBoard(v) {
    if (!v.rank) return '';
    var first = v.rank === 1 && v.played && v.played.score > 0, fn = esc(String(v.ownerName || '').split(' ')[0]);
    var top = v.count > 1 && v.rank <= Math.max(1, Math.ceil(v.count / 2));
    var line = first ? '👑 Hozir toj sizda!' : top ? fn + 'ni do\'stlaridan yaxshi bilasiz!' : fn + 'ni yaxshiroq bilib olish kerak 😅';
    return '<div class="card kn-rank fade"><span class="kn-place">' + (first ? crown(34) : '#' + v.rank) + '</span><span class="rt"><b>Siz ' + v.rank + '-o\'rindasiz</b><span class="small muted">' + v.count + ' kishi ichida · ' + line + '</span></span></div>';
  }
  // Mehmon o'ynab bo'ldi → o'z qirolligingni qur (teskari qiziqish)
  function activationCTA(v) {
    var fn = esc(String((v && v.ownerName) || '').split(' ')[0]);
    var played = v && v.played, sc = played ? v.played.score : 0, tot = played ? v.played.total : 10;
    var pre = fn ? fn + ' ' : '';
    var hook = played ? (pre + 'sizni ' + sc + '/' + tot + ' bildi 👀') : (pre + 'sizni necha biladi? 👀');
    if (S.myKnow) {
      // allaqachon qirolligi bor -> qirolligingni ulash
      return '<div class="claim activ">' +
        '<div class="claim-hook"><b>' + hook + '</b><span>Sizni do\'stlaringiz qanchalik biladi? Qirolligingizni ulashing 👑</span></div>' +
        '<button class="primary claim-go" data-act="kShareHome">📤 Qirolligimni ulashish</button></div>';
    }
    // qirolligi yo'q -> faollashtir (micro-ownership + reciprocity + qiziqish + 1 tap)
    var nm = esc(myName()), ph = tgUser && tgUser.photo_url, uid = (tgUser && tgUser.id) || 'me';
    return '<div class="claim activ">' +
      '<div class="claim-hd">' + avatar(nm, uid, ph, 48) +
        '<span class="rt"><b>' + nm + 'ning qirolligi</b><span>🌱 1-daraja · hali 0 do\'st biladi</span></span>' +
        '<span class="claim-badge">YANGI</span></div>' +
      '<div class="claim-hook"><b>' + hook + '</b><span>Endi navbat sizniki — do\'stlaringiz sizni qanchalik biladi?</span></div>' +
      '<button class="primary claim-go" data-act="newKnow">👑 Qirolligimni ochish</button>' +
      '<span class="claim-sub">⚡ 30 soniya · savollar tayyor</span></div>';
  }
  // Telegram'dan yozishga ruxsat so'rash (turtki xabari uchun) — bir marta
  function askWriteAccess() {
    try {
      if (!tg || !tg.requestWriteAccess || S.askedWrite) return;
      S.askedWrite = true;
      tg.requestWriteAccess(function (ok) { if (ok) api('/api/know', { a: 'dm' }).catch(function () {}); });
    } catch (e) {}
  }
  function knowOwnerView(v) {
    var open = v.state === 'open', medal = ['🥇', '🥈', '🥉'];
    var h = (S.kwarn ? '<div class="sec amber"><b>⚠️ Sizda faol test bor</b><span class="small">Yangisini yaratish uchun avval shu testni to\'xtating yoki o\'chiring.</span><div class="pair"><button class="secondary" data-act="kStop">⏸ To\'xtatish</button><button class="secondary" style="color:var(--red)" data-act="kDelete">🗑 O\'chirish</button></div></div>' : '') +
      '<div class="code-card" style="align-items:flex-start;gap:6px"><span class="kn-title">' + crown(22) + '<b>Bilgan tojni oladi</b><span class="pill ' + (open ? 'green' : 'gray') + '">' + (open ? 'Faol' : "To'xtatilgan") + '</span></span>' +
      '<span class="small muted">' + v.plays + ' kishi yechdi' + (open && v.expiresAt ? ' · ' + leftText(v.expiresAt) : '') + '</span></div>';
    h += '<div class="tw-card city-card">' + cityHtml('kv', cityModel(v)) + '</div>' + (v.plays ? '<button class="orange" data-act="towerStory">📸 Qirollikni storisga joylash</button>' : '');
    if (open) h += '<div class="card stack"><b>Havolani do\'stlaringizga yuboring</b><p class="hint">Qancha ko\'p odam yechsa, shuncha qiziq bo\'ladi 🔥</p>' +
      '<button class="primary" data-act="kShare">' + SEND + 'Do\'stlarga yuborish</button><button class="secondary" data-act="challenge">😏 Do\'stga chaqiriq tashlash</button><button class="secondary" data-act="kCopy">Havolani nusxalash</button></div>';
    h += lampList(v);
    // 🤫 Maxfiy rejim: kim nima topgani yashiriladi, faqat umumiy ko'rsatkich qoladi
    var pvBtn = '<button class="secondary" data-act="kPrivacy" data-v="' + (v.private ? '0' : '1') + '">' + (v.private ? '🔓 Maxfiy rejimni o\'chirish' : '🤫 Maxfiy rejim') + '</button>';
    if (v.private) h += '<div class="card stack" id="kAll"><b>🤫 Maxfiy rejim yoqilgan</b><span class="small">Kim nima topgani ko\'rinmaydi. Do\'stlar sizni o\'rtacha <b>' + (v.stats ? v.stats.avg : 0) + '%</b> biladi (' + (v.stats ? v.stats.n : 0) + ' kishi)</span>' + pvBtn + '</div>';
    else if (v.ranking && v.ranking.length) h += '<div id="kAll">' + knowRanking(v.ranking, v.avgPct, open) + pvBtn + '</div>';
    h += '<details class="card"><summary><b>Sizning javoblaringiz</b></summary><div class="revs" style="margin-top:10px">' + (v.questions || []).map(function (q, k) {
      return '<div class="rev"><span class="rv-n">' + (k + 1) + '</span><span class="rt"><span class="rv-q">' + qName(q, myName()) + '</span><b>' + esc(q.opts[q.truth]) + '</b></span></div>';
    }).join('') + '</div></details>';
    h += '<button class="ghost" data-act="kRefresh">Yangilash</button>';
    if (open) h += '<div class="pair"><button class="secondary" data-act="kStop">⏸ To\'xtatish</button><button class="secondary" style="color:var(--red)" data-act="kDelete">🗑 O\'chirish</button></div>';
    else h += '<button class="primary" data-act="newKnow">➕ Yangi test yaratish</button><button class="ghost" style="color:var(--red)" data-act="kDelete">🗑 O\'chirish</button>';
    return h + '<button class="ghost" data-act="home">Bosh sahifa</button>';
  }
  function openKnow(id, warn) {
    if (!inTg && !guestToken()) { S.after = { know: id }; return go('name'); }
    S.kd = null; S.know = null; S.kwarn = !!warn; go('know');
    api('/api/know?id=' + encodeURIComponent(id) + '&lang=' + (LANG === 'uzc' ? 'uz' : (LANG || 'uz'))).then(function (v) {
      S.know = v; if (v && v.owner && S.myKnow && S.myKnow.id === v.id) S.homeKnow = v; render();
      if (S.kscroll) { S.kscroll = false; setTimeout(function () { var ka = document.getElementById('kAll'); if (ka) ka.scrollIntoView({ block: 'start' }); }, 60); }
    }).catch(fatal);
  }
  function newKnow() {
    if (!inTg) return go('notg');
    S.busy = true;
    api('/api/know?mine=1').then(function (r) {
      S.busy = false; S.myKnow = r.test || null;
      if (S.myKnow && S.myKnow.state === 'open') return openKnow(S.myKnow.id, true);
      S.know = null; S.kwarn = false; S.kd = { started: false, pool: null, i: 0, ans: [] }; go('know');
      return api('/api/know?draft=1&lang=' + (LANG === 'uzc' ? 'uz' : (LANG || 'uz'))).then(function (d) {
        S.kd.pool = d.questions; S.kd.list = []; for (var k = 0; k < Math.min(10, d.questions.length); k++) S.kd.list.push(k);
        S.kd.used = S.kd.list.length; render();
      });
    }).catch(function (e) { S.busy = false; fatal(e); });
  }

  // ---------- Amallar ----------
  function openRoom(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return toast('Xona kodini yozing');
    if (!inTg && !guestToken()) { S.after = { room: code }; return go('name'); }
    S.room = null; S.pending = null; go('room');
    api('/api/room?code=' + code).then(function (r) {
      S.room = r;
      if (r.gone) { S.error = "Siz bu o'yindan chiqqansiz. Keyingi o'yinga qo'shiling!"; return go('error'); }
      if (!r.joined && r.state !== 'done') return api('/api/room', { a: 'join', code: code }).then(function (r2) { S.room = r2; render(); startPolling(); }).catch(function (e) {
        if (e.data && e.data.busyCode) return busyPrompt(e, function () { openRoom(code); });
        fatal(e);
      });
      render(); startPolling();
    }).catch(fatal);
  }
  function openPoll(id) {
    if (!inTg && !guestToken()) { S.after = { poll: id }; return go('name'); }
    S.poll = null; S.pans = null; go('poll');
    var hint = ''; try { if (localStorage.getItem('tv_' + id)) hint = '&voted=1'; } catch (e) {}
    api('/api/poll?id=' + encodeURIComponent(id) + hint).then(function (p) { S.poll = p; render(); }).catch(fatal);
  }
  // Bir vaqtda faqat bitta o'yin: eski o'yinga qaytish yoki undan chiqish
  function busyPrompt(e, retry) {
    var old = e.data.busyCode;
    S.error = e.message; go('error');
    ask(e.message + "\n\nEski o'yindan chiqib, bunisiga o'tamizmi? (Eski o'yindagi javoblaringiz saqlanmaydi)", function () {
      api('/api/room', { a: 'leave', code: old }).then(function () { S.ans = null; retry(); }).catch(function (er) {
        if (er.status === 400) { toast("Bu sizning xonangiz — avval uni o'chiring yoki tugating"); openRoom(old); } else toast(er.message);
      });
    });
  }
  function fatal(e) { S.error = e.message || 'Xatolik yuz berdi'; go('error'); }

  function startPolling() {
    stopPolling(); armDeadline();
    if (!S.room || S.room.state === 'done') return;
    S.delay = 4000;
    var tick = function () {
      S.pollTimer = setTimeout(function () {
        if (!S.room || S.screen !== 'room' || S.room.state === 'done') return;
        if (document.hidden) return tick();
        // Savollar telefonda yechilayotganda serverga so'rov yubormaymiz (limit tejaladi); yuborilgach yana tekshiramiz
        if (isAnswering()) { S.delay = 8000; return tick(); }
        S.polls++;
        var full = S.polls % 8 === 0;
        // Javob berayotgan odamga boshqalarning ovozi shart emas — sekinroq tekshiramiz (limitlar tejaladi)
        var answering = S.room.state === 'play' && S.room.question;
        var max = S.room.endsAt ? 30000 : (answering ? 8000 : (S.room.state === 'lobby' ? 6000 : 4000)), base = S.room.endsAt ? 10000 : (answering ? 5000 : 2000);
        api('/api/room?code=' + S.room.code + (full ? '' : '&v=' + S.room.version)).then(function (r) {
          if (r.same || r.version === S.room.version) { S.delay = Math.min(Math.max(S.delay, base) + 500, max); return tick(); }
          var changedState = r.state !== S.room.state, changedQ = changedState || r.qi !== S.room.qi;
          if (changedQ) S.pending = null;
          S.delay = base;
          S.room = r; render(changedState); if (changedState) haptic('ok');
          if (r.state !== 'done') tick();
        }).catch(function (e) {
          if (e.status === 404) { S.room = null; S.myRoom = null; S.error = (e.data && e.data.idle) ? e.message : "Xona o'chirildi"; return go('error'); }
          S.delay = Math.min(S.delay * 2, 10000); tick();
        });
      }, S.delay);
    };
    tick();
  }
  // Muddat tugashi: hammasiga javob bergan bo'lsa avtomatik yuboriladi, keyin natija yuklanadi
  function armDeadline() {
    if (S.dlTimer) clearTimeout(S.dlTimer); S.dlTimer = null;
    var r = S.room; if (!r || !r.endsAt || r.state !== 'play') return;
    var ms = new Date(r.endsAt) - Date.now();
    if (ms > 2147483000) return;
    S.dlTimer = setTimeout(function () {
      if (!S.room || S.room.code !== r.code || S.screen !== 'room') return;
      var A = S.ans;
      if (isAnswering() && A && A.code === r.code && A.ans.filter(function (x) { return x != null; }).length === r.total) {
        api('/api/room', { a: 'submit', code: r.code, answers: A.ans }).then(function () { S.ans = null; }, function () {}).then(function () { setTimeout(function () { openRoom(r.code); }, 2500); });
      } else {
        if (isAnswering()) toast('Vaqt tugadi ⏰');
        S.ans = null; setTimeout(function () { openRoom(r.code); }, 2500);
      }
    }, Math.max(0, ms - 4000));
  }
  function stopPolling() { if (S.pollTimer) clearTimeout(S.pollTimer); S.pollTimer = null; }

  function roomAction(a, extra) {
    if (S.busy) return;
    S.busy = true; render();
    api('/api/room', Object.assign({ a: a, code: S.room.code }, extra || {})).then(function (r) {
      var changedQ = r.qi !== S.room.qi || r.state !== S.room.state;
      if (changedQ) S.pending = null;
      S.busy = false; S.room = r; render(changedQ); startPolling();
      if (a === 'vote') haptic('ok');
    }).catch(function (e) { S.busy = false; S.pending = null; render(); toast(e.message); });
  }

  function create() {
    var d = S.draft;
    if (!inTg) return go('notg');
    for (var qi = 0; qi < d.questions.length; qi++) {
      var qq = d.questions[qi];
      if (String(qq.text || '').trim().length < 3) { d.edit = qi; render(); return toast((qi + 1) + '-savol matni juda qisqa'); }
      if ((qq.t === 'uyoki' || qq.t === 'variant') && (qq.opts || []).filter(function (x) { return String(x).trim(); }).length < 2) { d.edit = qi; render(); return toast((qi + 1) + '-savolga kamida 2 ta variant yozing'); }
    }
    if (d.mode === 'live' && d.timed && !endFromHHMM(d.endTime)) { return toast('Tugash vaqtini tanlang ⏰'); }
    var qs = d.questions.map(function (q) {
      // Tayyor savollar foydalanuvchi tilida saqlanadi (boshqa o'yinchilar ham shu tilda ko'radi)
      var o = { t: q.t, text: q.custom ? q.text : tr(q.text), custom: !!q.custom };
      if (q.t === 'uyoki' || q.t === 'variant') o.opts = (q.opts || []).filter(function (x) { return String(x).trim(); }).map(function (x) { return q.custom ? x : tr(x); });
      return o;
    });
    S.busy = true; render();
    var req = d.mode === 'live'
      ? api('/api/room', { a: 'create', questions: qs, anon: d.anon, group: d.group || undefined, groupName: d.groupName || undefined, endsAt: d.timed ? (endFromHHMM(d.endTime) || {}).toISOString && endFromHHMM(d.endTime).toISOString() : undefined })
      : api('/api/poll', { a: 'create', title: d.title, questions: qs, anon: d.anon, hours: d.hours, reveal: d.reveal });
    req.then(function (r) {
      S.busy = false; haptic('ok');
      if (d.mode === 'live') { if (r.existing) toast('Sizda faol xona bor — o\'shani ochdim 👇'); S.room = r; S.myRoom = { code: r.code }; S.pending = null; go('room'); startPolling(); }
      else { S.poll = r; S.pans = null; S.myPolls = null; go('poll'); }
    }).catch(function (e) { S.busy = false; if (e.data && e.data.busyCode) return busyPrompt(e, create); render(); toast(e.message); });
  }

  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.id === 'nmEdit') return nameEditClose();
    var el = ev.target.closest('[data-act]'); if (!el || el.disabled) return;
    var act = el.getAttribute('data-act'), i = Number(el.getAttribute('data-i')), d = S.draft;
    switch (act) {
      case 'home': S.draft && S.screen === 'create' ? (go('home'), loadHome()) : safeHome(); break;
      case 'newLive': if (!inTg) return go('notg'); S.draft = newDraft('live'); go('create'); break;
      case 'cloneRoom': {
        // Tugagan o'yinning savollari 1:1, faqat ega — shu tugmani bosgan odam
        if (!inTg) return go('notg');
        var src = S.room;
        S.draft = Object.assign(newDraft('live'), { anon: src.anon, group: src.groupId || null, questions: src.questions.map(function (q) { return { t: q.t, text: q.text, custom: q.custom, opts: q.opts ? q.opts.slice() : null }; }) });
        stopPolling(); create(); break;
      }
      case 'quickStart': if (!inTg) return go('notg'); S.draft = newDraft('live'); create(); break;
      case 'newPoll': if (!inTg) return go('notg'); S.draft = newDraft('poll'); go('create'); break;
      case 'toggleJoin': S.showJoin = !S.showJoin; render(); if (S.showJoin) { var ji = document.getElementById('joinCode'); if (ji) ji.focus(); } break;
      case 'joinCode': openRoom(document.getElementById('joinCode').value); break;
      case 'openPoll': openPoll(el.getAttribute('data-id')); break;
      case 'newKnow': newKnow(); break;
      case 'openMyKnow': if (S.myKnow) openKnow(S.myKnow.id); break;
      case 'setTex': setLook('tex', +el.getAttribute('data-v')); break;
      case 'setBg': setLook('bg', +el.getAttribute('data-v')); break;
      case 'setMood': setLook('mood', +el.getAttribute('data-v')); break;
      case 'kLamp': { var li = +el.getAttribute('data-i'); S.klamp = S.klamp === li ? null : li; haptic(); render(); break; }
      case 'lampSkip': S.klampStep = null; render(true); window.scrollTo(0, 0); break;
      case 'allyPick': {
        var av = el.getAttribute('data-v'); S.allySel = av === 'me' ? null : av; haptic();
        var tw0 = document.getElementById('thTw'); if (tw0) { tw0.classList.remove('al-anim'); void tw0.offsetWidth; tw0.classList.add('al-anim'); }
        render(); break;
      }
      case 'allyYes': allyAct('yes', el.getAttribute('data-v')); break;
      case 'allyReq': {
        var rid = el.getAttribute('data-v');
        api('/api/know', { a: 'ally', op: 'req', aid: rid }).then(function (r) {
          if (S.know && S.know.ranking) S.know.ranking.forEach(function (x) { if (x.uid === rid) x.req = true; });
          toast(r.msg || ''); haptic('ok'); render();
        }).catch(function (e) { toast(e.message); });
        break;
      }
      case 'allyNo': allyAct('no', el.getAttribute('data-v')); break;
      case 'allyLeave': ask('Ittifoqdan chiqilsinmi? Qirolliklaringiz endi yonma-yon turmaydi', function () { allyAct('leave', ''); }); break;
      case 'lampColor': S.lampC = +el.getAttribute('data-v'); haptic(); render(); break;
      case 'lampSend': {
        var lm = document.getElementById('lampMsg'), lv = S.know; if (!lv || S.busy) break;
        var txt = (lm && lm.value || S.lampMsg || '').trim(); if (!txt) { toast('Qisqa tilak yozing 🙂'); break; }
        S.busy = true; render();
        api('/api/know', { a: 'lamp', id: lv.id, color: S.lampC || 0, msg: txt }).then(function (v) { S.busy = false; S.know = v; S.klamp = 0; S.lampMsg = ''; S.klampStep = null; haptic('ok'); render(true); window.scrollTo(0, 0); toast('🏮 Chiroq osildi!'); })
          .catch(function (e) { S.busy = false; render(); toast(e.message); });
        break;
      }
      case 'lampDel': { var du = el.getAttribute('data-uid'), dv = S.know; if (!dv) break;
        ask('Bu tilak o\'chirilsinmi?', function () { api('/api/know', { a: 'lampdel', id: dv.id, uid: du }).then(function (v) { S.know = v; S.homeKnow = v; S.klamp = null; render(); }).catch(function (e) { toast(e.message); }); }); break; }
      case 'towerStory': towerStory(S.screen === 'know' ? S.know : S.homeKnow); break;
      case 'challenge': challengeShare(); break;
      case 'kFloor': { var fs = +el.getAttribute('data-s'); S.kfloor = S.kfloor === fs ? null : fs; haptic(); render(); break; }
      case 'kAll': {
        if (S.screen === 'home') { if (S.myKnow) { S.kscroll = true; openKnow(S.myKnow.id); } }
        else { var ka = document.getElementById('kAll'); if (ka) ka.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        break;
      }
      case 'kShareHome': {
        var hk = S.homeKnow || S.myKnow; if (!hk) break;
        var hid = hk.id, hn = (S.homeKnow && S.homeKnow.ownerName) || myName();
        richShare({ kind: 'know', id: hid }, function () { share(knowLink(hid), sh().knowInvite(hn)); }); break;
      }
      case 'snowToggle': {
        if (!S.me || S.snowBusy) break;
        var son = !(S.me.look && S.me.look.snow); S.snowBusy = true; haptic();
        api('/api/know', { a: 'snow', on: son }).then(function (r) { S.snowBusy = false; if (r.me) S.me = r.me; haptic('ok'); render(); toast(son ? '❄️ Qor rejimi yoqildi' : 'Qor rejimi o\'chirildi'); })
          .catch(function (e) { S.snowBusy = false; toast(e.message); });
        break;
      }
      case 'snowLocked': haptic(); toast('🔒 Yana ' + Math.max(1, SNOW_REFS - ((S.me && S.me.refs) || 0)) + ' ta do\'st taklif qiling'); break;
      case 'editName': nameEditOpen(); break;
      case 'nameCancel': nameEditClose(); break;
      case 'nameSave': nameSave(); break;
      case 'kReset': {
        var ru = el.getAttribute('data-v'), rn = el.getAttribute('data-n') || '', rv = S.know; if (!rv || !ru) break;
        ask(rn + ' natijasi bekor qilinsinmi? U testni qaytadan ishlay oladi, hozirgi bali o\'chadi.', function () {
          api('/api/know', { a: 'reset', id: rv.id, uid: ru }).then(function (v) {
            S.know = v; if (S.myKnow && S.myKnow.id === v.id) { S.homeKnow = v; S.myKnow.plays = v.plays; }
            haptic('ok'); render(); toast('🔄 ' + rn + ' endi qaytadan ishlay oladi');
          }).catch(function (e) { toast(e.message); if (e.status === 404) openKnow(rv.id); });
        });
        break;
      }
      case 'obNext': S.ob = Math.min(2, (S.ob || 0) + 1); haptic(); render(true); window.scrollTo(0, 0); break;
      case 'obBack': S.ob = Math.max(0, (S.ob || 0) - 1); haptic(); render(true); window.scrollTo(0, 0); break;
      case 'obStart': {
        finishOnboard(true); S.ob = 0;
        var oa = S.after || {}; S.after = null; haptic('ok');
        if (oa.room) openRoom(oa.room); else if (oa.poll) openPoll(oa.poll); else if (oa.know) openKnow(oa.know); else { go('home'); loadHome(); }
        break;
      }
      case 'kBegin': if (S.kd) { S.kd.started = true; haptic(); render(true); window.scrollTo(0, 0); } break;
      case 'kStart': if (S.know) { if (S.firstRun) finishOnboard(); knowA(S.know).started = true; haptic(); render(true); window.scrollTo(0, 0); } break;
      case 'kSwap': {
        var KD = S.kd; if (!KD || KD.used >= KD.pool.length) break;
        KD.list[KD.i] = KD.used++; KD.ans[KD.i] = undefined; haptic(); render(true); break;
      }
      case 'kCreate': {
        var KC = S.kd; if (!KC || S.busy) break;
        S.busy = true; render();
        api('/api/know', { a: 'create', keys: KC.list.map(function (pi) { return KC.pool[pi].key; }), truth: KC.ans.map(Number) }).then(function (v) {
          S.busy = false; S.kd = null; S.know = v; S.kwarn = false; S.myKnow = { id: v.id, state: 'open', plays: 0, crown: null }; haptic('ok'); render(true); window.scrollTo(0, 0);
          toast('👑 Test tayyor! Endi do\'stlaringizga yuboring');
        }).catch(function (e) {
          S.busy = false;
          if (e.status === 409 && e.data && e.data.activeId) { toast(e.message); return openKnow(e.data.activeId, true); }
          render(); toast(e.message);
        });
        break;
      }
      case 'kAnswer': knowSubmit(); break;
      case 'kPick': knowPick(Number(el.getAttribute('data-c'))); break;
      case 'kUnvon': if (S.know && S.know.played) { haptic(); share(knowLink(S.know.id), unvonText(S.know)); } break;
      case 'kUnvonStory': unvonStory(S.know); break;
      case 'kShare': { var kid = S.know.id, kn = S.know.ownerName; richShare({ kind: 'know', id: kid }, function () { share(knowLink(kid), sh().knowInvite(kn)); }); break; }
      case 'kCopy': copy(knowLink(S.know.id)); break;
      case 'kRefresh': openKnow(S.know.id, S.kwarn); break;
      case 'kPrivacy': api('/api/know', { a: 'privacy', id: S.know.id, on: el.getAttribute('data-v') === '1' }).then(function (v) { S.know = v; haptic('ok'); render(true); toast(v.private ? '🤫 Maxfiy rejim yoqildi' : '🔓 Reyting ochildi'); }).catch(function (e) { toast(e.message); }); break;
      case 'kStop': ask("Test to'xtatilsinmi? Yangi javoblar qabul qilinmaydi, natijalar sizda qoladi.", function () {
        api('/api/know', { a: 'stop', id: S.know.id }).then(function (v) { S.know = v; S.kwarn = false; if (S.myKnow) S.myKnow.state = 'stopped'; haptic('ok'); render(true); toast("⏸ To'xtatildi. Endi yangi test yaratishingiz mumkin"); }).catch(function (e) { toast(e.message); });
      }); break;
      case 'kDelete': ask("Test butunlay o'chirilsinmi? Natijalar ham o'chadi.", function () {
        var again = S.kwarn;
        api('/api/know', { a: 'delete', id: S.know.id }).then(function () { S.know = null; S.myKnow = null; S.kwarn = false; haptic('ok'); toast("🗑 O'chirildi"); if (again) newKnow(); else { go('home'); loadHome(); } }).catch(function (e) { toast(e.message); });
      }); break;
      case 'saveName': {
        var nm = document.getElementById('gname').value.trim();
        if (!nm) return toast('Ismingizni yozing');
        api('/api/misc', { a: 'guest', name: nm }).then(function (g) {
          try { localStorage.setItem('tojli_guest', g.token); } catch (e) {}
          var aft = S.after || {}; S.after = null;
          if (aft.room) openRoom(aft.room); else if (aft.poll) openPoll(aft.poll); else if (aft.know) openKnow(aft.know); else go('home');
        }).catch(function (e) { toast(e.message); });
        break;
      }
      case 'closeBanner': try { sessionStorage.setItem('bn_' + el.getAttribute('data-key'), '1'); } catch (e) {} el.closest('.banner').remove(); break;
      // Savollar
      case 'bankAdd': if (d.questions.length >= MAXQ) return toast("Ko'pi bilan " + MAXQ + ' ta savol'); d.questions.push(copyQ(BANK[Number(el.getAttribute('data-b'))])); haptic(); render(); break;
      case 'qdel': { var rq = d.questions.splice(i, 1)[0]; if (rq && !rq.custom) d.so = (d.so || 0); haptic(); render(); break; }
      case 'moreSugg': d.so = (d.so || 0) + 4; haptic(); render(); break;
      case 'ownKind': d.own = d.own || { text: '' }; d.own.manual = el.getAttribute('data-t'); haptic(); render(); break;
      case 'ownAdd': {
        var ot = ((d.own || {}).text || '').trim();
        if (ot.length < 3) return toast('Savolni yozing');
        if (d.questions.length >= MAXQ) return toast("Ko'pi bilan " + MAXQ + ' ta savol');
        var dq = detectQ(ot, d.mode === 'live' && !d.timed), q = { t: dq.t === 'uyoki' ? 'uyoki' : (d.own.manual || dq.t), text: ot.charAt(0).toUpperCase() + ot.slice(1) + (/[?!.]$/.test(ot) || ot.length >= 50 ? '' : '?'), custom: true };
        if (q.t === 'uyoki') q.opts = dq.opts;
        d.questions.push(q); d.own = { text: '' }; var oi = document.getElementById('ownq'); if (oi) oi.value = ''; haptic('ok'); render(); break;
      }
      case 'toStep': {
        var ns = Number(el.getAttribute('data-v'));
        if (ns === 2 && d.timed && !endFromHHMM(d.endTime)) return toast('Yopilish vaqtini tanlang ⏰');
        if (ns === 3 && !d.questions.length) return toast('Kamida 1 ta savol tanlang');
        if (ns === 3) { d.gcode = null; d.gsent = false; } // savollar o'zgargan bo'lishi mumkin — guruh uchun yangi kod
        d.step = ns; render(true); window.scrollTo(0, 0); break;
      }
      case 'pickLang': LANG = el.getAttribute('data-v'); htmlLang(); haptic(); render(); break;
      case 'setLang': setLang(el.getAttribute('data-v')); BANK_T = null; if (inTg) api('/api/misc', { a: 'consent', lang: LANG }).catch(function () {}); render(true); break;
      case 'groupSet': d.group = el.getAttribute('data-v') || null; haptic(); render(); break;
      case 'openGroup': openGroup(el.getAttribute('data-id')); break;
      case 'groupPlay': { if (!inTg) return go('notg'); var gid = S.group.id; S.draft = newDraft('live'); S.draft.group = gid; go('create'); break; }
      case 'groupBoard': openGroup(el.getAttribute('data-id')); break;
      case 'revealToggle': d.reveal = d.reveal === 'end' ? 'live' : 'end'; haptic(); render(); break;
      case 'anon': d.anon = !d.anon; haptic(); render(); break;
      case 'anonSet': d.anon = el.getAttribute('data-v') === '1'; haptic(); render(); break;
      case 'howto': if (tg && tg.openTelegramLink && inTg) tg.openTelegramLink(HOWTO_URL); else window.open(HOWTO_URL, '_blank'); break;
      case 'hideHow': try { localStorage.setItem('tojli_howto2', '1'); } catch (e) {} render(); break;
      case 'hours': d.hours = Number(el.getAttribute('data-v')); render(); break;
      case 'timedSet': {
        d.timed = el.getAttribute('data-v') === '1';
        if (d.timed) {
          // Vaqtli o'yinda "Kim…?" savollari yo'q: olib tashlaymiz, kam qolsa boshqa turlardan to'ldiramiz
          d.questions = d.questions.filter(function (q) { return q.t !== 'kim'; });
          if (d.questions.length < 3) { d.so = 0; suggestions(d).slice(0, 4 - d.questions.length).forEach(function (b) { d.questions.push(copyQ(b)); }); }
        } else if (!d.questions.some(function (q) { return q.t === 'kim'; })) {
          var kq = BANK.filter(function (b) { return b.t === 'kim'; }); d.questions = [copyQ(kq[0]), copyQ(kq[5])].concat(d.questions).slice(0, MAXQ);
        }
        d.own = { text: '' }; haptic(); render(); break;
      }
      case 'revealSet': d.reveal = el.getAttribute('data-v'); haptic(); render(); break;
      case 'create': create(); break;
      case 'groupGo': {
        var gd = S.draft; if (!gd || S.busy) break;
        if (!inTg) return go('notg');
        var openG = function (code) { var u = 'https://t.me/' + BOT + '?startgroup=g_' + code; if (tg && tg.openTelegramLink) tg.openTelegramLink(u); else window.open(u, '_blank'); gd.gsent = true; render(); };
        if (gd.gcode) { openG(gd.gcode); break; }
        S.busy = true; render();
        api('/api/misc', { a: 'gdraft', questions: gd.questions }).then(function (r) { S.busy = false; gd.gcode = r.code; haptic('ok'); openG(r.code); })
          .catch(function (e) { S.busy = false; render(); toast(e.message); });
        break;
      }
      // Xona
      case 'invite': { var ic = S.room.code; richShare({ kind: 'room', code: ic }, function () { share(roomLink(ic), sh().invite(ic)); }); break; }
      case 'copyRoom': copy(roomLink(S.room.code)); break;
      case 'playGroup': { // botni guruhga qo'shadi va shu savollar bilan TOJ o'yinini boshlaydi
        var gc = el.getAttribute('data-id');
        var gl = 'https://t.me/' + BOT + '?startgroup=g_' + gc;
        if (inTg && tg.openTelegramLink) tg.openTelegramLink(gl); else window.open(gl, '_blank');
        break;
      }
      case 'start': roomAction('start'); break;
      case 'endNow': ask("O'yinni hozir yakunlaymizmi? Javob bermaganlar kutilmaydi.", function () { roomAction('end'); }); break;
      case 'deleteRoom': ask("Xonani o'chiramizmi? Hamma ovozlar ham o'chadi.", function () {
        api('/api/room', { a: 'delete', code: S.room.code }).then(function () { S.room = null; S.myRoom = null; toast("Xona o'chirildi 🗑"); go('home'); loadHome(); }).catch(function (e) { toast(e.message); });
      }); break;
      case 'openMyRoom': openRoom(el.getAttribute('data-code')); break;
      case 'vote': {
        var ch = el.getAttribute('data-c'), cs = curStep();
        if (!cs) break;
        var A = cs.A, at = A.i; A.ans[at] = ch; haptic(); render(); if (S.screen === 'room') syncClosing();
        // Tanlov ✓ bilan ko'rinadi, keyin o'zi keyingi savolga o'tadi (tekshirishdan kelgan bo'lsa — tekshirishga qaytadi)
        setTimeout(function () { var c2 = curStep(); if (c2 && c2.A === A && A.i === at && A.ans[at] != null) { A.i = A.back ? c2.n : at + 1; A.back = false; render(true); window.scrollTo(0, 0); } }, 420);
        break;
      }
      case 'stepNext': { var c3 = curStep(); if (c3 && c3.A.ans[c3.A.i] != null) { c3.A.i = c3.A.back ? c3.n : c3.A.i + 1; c3.A.back = false; render(true); window.scrollTo(0, 0); } break; }
      case 'stepBack': { var c4 = curStep(); if (c4 && c4.A.i > 0) { c4.A.i--; c4.A.back = false; render(true); window.scrollTo(0, 0); } break; }
      case 'stepGo': {
        var c5 = curStep(), gi = Number(el.getAttribute('data-i'));
        if (!c5 || gi > firstEmpty(c5.A, c5.n)) break;
        c5.A.back = firstEmpty(c5.A, c5.n) >= c5.n; c5.A.i = gi; haptic(); render(true); window.scrollTo(0, 0); break;
      }
      case 'submitRoom': {
        var C = answering(S.room);
        if (S.busy) break;
        S.busy = true; render();
        api('/api/room', { a: 'submit', code: S.room.code, answers: C.ans }).then(function (r) {
          S.busy = false; S.ans = null; S.room = r; haptic('ok'); render(true); syncClosing(); startPolling();
        }).catch(function (e) {
          S.busy = false;
          if (e.status === 409) { S.ans = null; toast(e.message); return openRoom(S.room.code); }
          render(); toast(e.message);
        });
        break;
      }
      case 'leaveRoom': ask(isAnswering() ? "Chiqsangiz javoblaringiz saqlanmaydi. Xonadan chiqamizmi?" : 'Xonadan chiqamizmi?', function () { leaveRoom(); }); break;
      case 'story': {
        if (el.getAttribute('data-k') === 'poll') {
          postStory('poll', sh().pollStory + pollLink(S.poll.id), pollLink(S.poll.id));
        } else if (el.getAttribute('data-k') === 'know' && S.know && S.know.crown) {
          var kc = S.know.crown; postStory('game', sh().knowStory(kc.name, kc.score, kc.total, S.know.plays) + knowLink(S.know.id), knowLink(S.know.id));
        } else {
          var tt = S.myTitles || [];
          postStory('game', (tt.length ? sh().won(tt.join(', ')) : sh().played) + sh().playToo + BOT, 'https://t.me/' + BOT);
        }
        break;
      }
      case 'shareCrown': {
        var t = S.myTitles || [];
        richShare({ kind: 'crown', titles: t }, function () { share('https://t.me/' + BOT, (t.length ? sh().won(t.join(', ')) : sh().played) + sh().tryToo); });
        break;
      }
      case 'report':
        api('/api/misc', { a: 'report', kind: el.getAttribute('data-kind'), ref: el.getAttribute('data-ref'), qi: Number(el.getAttribute('data-qi')) })
          .then(function () { toast('Rahmat! Admin tekshiradi'); el.remove(); }).catch(function (e) { toast(e.message); });
        break;
      // So'rovnoma
      case 'copyPoll': copy(pollLink(S.poll.id)); break;
      case 'sharePoll': { var sp = S.poll; richShare({ kind: 'poll', id: sp.id }, function () { share(pollLink(sp.id), sh().poll(sp.title)); }); break; }
      case 'deletePoll': {
        var dp = S.poll;
        ask("So'rovnoma o'chirilsinmi? Hozirgacha yig'ilgan natija botga yuboriladi, keyin havola ishlamay qoladi.", function () {
          S.busy = true; render();
          api('/api/poll', { a: 'delete', id: dp.id }).then(function () {
            S.busy = false; S.poll = null; S.myPolls = null; haptic('ok'); toast("O'chirildi. Natija botga yuborildi 📩"); go('home');
          }).catch(function (e) { S.busy = false; render(); toast(e.message); });
        });
        break;
      }
      case 'dPage': {
        var np = (S.poll.dpage || 0) + Number(el.getAttribute('data-v'));
        if (np < 0 || np >= S.poll.dpages || S.busy) break;
        S.busy = true; render();
        api('/api/poll?id=' + encodeURIComponent(S.poll.id) + '&dp=' + np).then(function (p2) { S.busy = false; S.poll = p2; render(); })
          .catch(function (e) { S.busy = false; render(); toast(e.message); });
        break;
      }
      case 'pollRefresh': openPoll(S.poll.id); break;
      case 'pollSubmit': {
        var p = S.poll, PA = pollA(p), ans = p.questions.map(function (_, k) { return PA.ans[k]; });
        if (ans.some(function (x) { return x == null; })) return toast('Hamma savollarga javob bering');
        S.busy = true; render();
        api('/api/poll', { a: 'vote', id: p.id, answers: ans }).then(function (r) { S.busy = false; S.poll = r; S.pans = null; try { localStorage.setItem('tv_' + p.id, '1'); } catch (e) {} if (r.already) toast('Siz oldin javob bergansiz — natijalar 👇'); haptic('ok'); render(true); window.scrollTo(0, 0); })
          .catch(function (e) { S.busy = false; render(); toast(e.message); });
        break;
      }
    }
  });

  // Matn kiritish (qayta chizmasdan — fokus yo'qolmasin)
  document.addEventListener('input', function (ev) {
    var el = ev.target, act = el.getAttribute && el.getAttribute('data-act');
    if (act === 'lampMsg') { S.lampMsg = el.value; return; }
    if (!act || !S.draft) return;
    var d = S.draft, i = Number(el.getAttribute('data-i')), k = Number(el.getAttribute('data-k'));
    if (act === 'endTime') { d.endTime = el.value; var hn = document.getElementById('endHint') || el.parentNode.querySelector('.hint:last-child'); var et2 = endFromHHMM(el.value); if (hn) hn.textContent = et2 ? ((et2.getDate() !== new Date().getDate() ? 'Ertaga ' : 'Bugun ') + hhmm(et2) + ' da yopiladi') : 'Vaqtni tanlang'; return; }
    if (act === 'qtext') { d.questions[i].text = el.value; d.questions[i].custom = true; var row = el.closest('.editor').previousElementSibling; if (row) row.querySelector('.txt').textContent = el.value; }
    if (act === 'qopt') { d.questions[i].opts[k] = el.value; d.questions[i].custom = true; }
    if (act === 'groupName') { d.groupName = el.value; return; }
    if (act === 'owntext') { d.own = d.own || { text: '' }; var had = d.own.text.trim().length >= 3; d.own.text = el.value.slice(0, 50); var oc = document.getElementById('ownCnt'); if (oc) oc.textContent = d.own.text.length + ' / 50'; if ((d.own.text.trim().length >= 3) !== had || had) render(); return; }
    if (act === 'ctext') {
      var c = d.compose; c.text = el.value;
      if (!c.manual) {
        var v = el.value.trim().toLowerCase(), live = d.mode === 'live', nt = c.t;
        var m = v.match(/^(.+?)\s+yoki\s+(.+?)\??$/);
        if (live && /^kim(ning|ga|ni)?\b/.test(v)) nt = 'kim';
        else if (m && m[1].split(' ').length <= 3 && m[2].split(' ').length <= 3) { nt = 'uyoki'; c.opts = [cap(m[1]), cap(m[2].replace(/\?$/, ''))]; }
        else if (/(mi|mu)\?$/.test(v)) nt = 'hayoq';
        if (nt !== c.t || nt === 'uyoki') { c.t = nt; render(); }
      }
    }
    if (act === 'copt') d.compose.opts[k] = el.value;
    if (act === 'ptitle') d.title = el.value;
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && ev.target.id === 'joinCode') openRoom(ev.target.value);
    if (ev.key === 'Enter' && ev.target.id === 'ownq') { var ab = document.querySelector('[data-act=ownAdd]'); if (ab && !ab.disabled) ab.click(); }
    if (ev.key === 'Enter' && ev.target.id === 'gname') document.querySelector('[data-act="saveName"]').click();
    if (ev.key === 'Enter' && ev.target.id === 'nmIn') nameSave();
    if (ev.key === 'Escape' && document.getElementById('nmEdit')) nameEditClose();
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && S.screen === 'room' && S.room && S.room.state !== 'done') {
      api('/api/room?code=' + S.room.code).then(function (r) { S.room = r; render(); }).catch(function () {});
    }
  });

  // ---------- Ishga tushirish ----------
  (function boot() {
    if (tg) {
      try {
        tg.ready(); tg.expand(); try { if (tg.disableVerticalSwipes) tg.disableVerticalSwipes(); } catch (e) {}
        // Doim yorug' (Konfetti) mavzu — Telegram qorong'i bo'lsa ham
        var bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
        if (tg.setHeaderColor) tg.setHeaderColor(bg);
        if (tg.setBackgroundColor) tg.setBackgroundColor(bg);
        tg.BackButton.onClick(function () { safeHome(); });
        // Eski Telegram versiyalarida CSS o'zgaruvchilari bo'lmasa — qiymatlarni o'zimiz qo'yamiz
        var applySafe = function () {
          var sa = tg.safeAreaInset || {}, ca = tg.contentSafeAreaInset || {}, st = document.documentElement.style;
          if (sa.top != null || ca.top != null) st.setProperty('--top-safe', ((sa.top || 0) + (ca.top || 0)) + 'px');
          if (sa.bottom != null) st.setProperty('--bot-safe', Math.max(sa.bottom || 0, 0) + 'px');
        };
        applySafe();
        if (tg.onEvent) { tg.onEvent('viewportChanged', function () { setTimeout(thResize, 50); }); tg.onEvent('safeAreaChanged', applySafe); tg.onEvent('contentSafeAreaChanged', applySafe); tg.onEvent('fullscreenChanged', applySafe); }
      } catch (e) {}
    }
    var url = new URLSearchParams(location.search);
    var sp = (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || url.get('tgWebAppStartParam') || '';
    var room = url.get('r') || (sp.indexOf('r_') === 0 ? sp.slice(2) : '');
    var poll = url.get('p') || (sp.indexOf('p_') === 0 ? sp.slice(2) : '');
    var know = url.get('k') || (sp.indexOf('k_') === 0 ? sp.slice(2) : '');
    if (!consented()) {
      if (!LANG) LANG = guessLang(); htmlLang();
      // do'stining havolasi orqali birinchi marta kirgan odam to'g'ri "Joy egallash" ekraniga tushadi (tanishtiruv — keyin, bosh sahifada)
      if (know && !room && !poll) { S.firstRun = true; openKnow(know); loadHome(); return; }
      S.after = room ? { room: room } : (poll ? { poll: poll } : null); S.ob = 0; return go('welcome');
    }
    htmlLang();
    // kirillchaga o'tkazilgan eski foydalanuvchi: bot xabarlari ham kirillchada kelishi uchun serverga bir marta aytamiz
    try { if (inTg && localStorage.getItem('tojli_cyr_sync')) { localStorage.removeItem('tojli_cyr_sync'); api('/api/misc', { a: 'consent', lang: LANG }).catch(function () {}); } } catch (e) {}
    if (room) return openRoom(room);
    if (poll) return openPoll(poll);
    if (know) { openKnow(know); loadHome(); return; } // mehmon oqimida ham qirollik holatini yuklaymiz (ulashish/faollashtirish uchun)
    go('home'); loadHome();
  })();
})();
