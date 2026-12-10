// Chiroyli ulashish: rasm + qalin matn + rangli tugma, "via @tojlibot" bilan.
// Telegram savePreparedInlineMessage -> mini appda WebApp.shareMessage(id).
const db = require('./db');
const tg = require('./tg');
const G = require('./game');

const B = s => `<b>${tg.esc(s)}</b>`;
const LEFT = { uz: (h, m) => h ? `${h} soat ${m} daq qoldi` : `${m} daq qoldi`, ru: (h, m) => h ? `осталось ${h} ч ${m} мин` : `осталось ${m} мин`, en: (h, m) => h ? `${h} h ${m} min left` : `${m} min left` };
const TXT = {
  uz: {
    room: (n, c, q, a) => `👑 ${B(n)} seni ${B("«Kim ko'proq?»")} o'yiniga chaqiryapti!\n\n📝 ${B(q + ' ta savol')} · ${a ? '🔒 ' + B('ovozlar sir') : '👀 ' + B("ovozlar ochiq")}\n🔑 Xona kodi: ${B(c)}`,
    roomBtn: "👑 O'yinga qo'shilish",
    crownWon: t => `👑 ${B("Do'stlarim meni tanladi:")} ${B(t)}!\n\nSen ham o'ynab ko'r — ${B("do'stlaring seni qanday ko'radi?")}`,
    crownPlayed: `🎮 ${B("Do'stlarim bilan Tojli o'ynadik!")}\n\n${B("Sen ham o'ynab ko'r")} — do'stlaring seni qanday ko'radi?`,
    crownBtn: "🎮 Men ham o'ynayman",
    poll: (n, t, q, left, end, a) => `📋 ${B(n)} so'rovnoma tuzdi: ${B('«' + t + '»')}\n\n📝 ${B(q + ' ta savol')} · ⏳ ${B(left)}\n${a ? '🔒 ' + B('Javobing sir') : '👀 ' + B("Ochiq — ovozingiz ko'rinadi")}${end ? " — natijani faqat u ko'radi" : ''}`,
    pollBtn: '✍️ Javob berish',
    know: (n, q) => `👑 ${B(n)} seni sinab ko'rmoqchi!\n\n${B('Kim seni eng yaxshi biladi?')} ${B(q + ' ta savol')}, eng ko'p topgan tojni oladi.`,
    knowBtn: '🎯 Testni yechish'
  },
  ru: {
    room: (n, c, q, a) => `👑 ${B(n)} зовёт тебя в игру ${B('«Кто больше?»')}!\n\n📝 ${B('Вопросов: ' + q)} · ${a ? '🔒 ' + B('голоса тайные') : '👀 ' + B('голоса открытые')}\n🔑 Код комнаты: ${B(c)}`,
    roomBtn: '👑 Присоединиться',
    crownWon: t => `👑 ${B('Друзья выбрали меня:')} ${B(t)}!\n\nСыграй и ты — ${B('как тебя видят друзья?')}`,
    crownPlayed: `🎮 ${B('Сыграли с друзьями в Tojli!')}\n\n${B('Сыграй и ты')} — как тебя видят друзья?`,
    crownBtn: '🎮 Я тоже играю',
    poll: (n, t, q, left, end, a) => `📋 ${B(n)} создал(а) опрос: ${B('«' + t + '»')}\n\n📝 ${B('Вопросов: ' + q)} · ⏳ ${B(left)}\n${a ? '🔒 ' + B('Твой ответ тайный') : '👀 ' + B('Открытый — твой голос будет виден')}${end ? ' — результат видит только автор' : ''}`,
    pollBtn: '✍️ Ответить',
    know: (n, q) => `👑 ${B(n)} спрашивает: ${B('кто знает меня лучше всех?')}\n\n📝 ${B('Вопросов: ' + q)} — о нём/ней самом(ой)\n🏆 ${B('Кто угадает больше всех — получит корону!')}\n📊 Рейтинг видит только ${B(n)}`,
    knowBtn: '🎯 Пройти тест'
  },
  en: {
    room: (n, c, q, a) => `👑 ${B(n)} invites you to ${B('"Who is most likely?"')}!\n\n📝 ${B(q + ' questions')} · ${a ? '🔒 ' + B('secret votes') : '👀 ' + B('open votes')}\n🔑 Room code: ${B(c)}`,
    roomBtn: '👑 Join the game',
    crownWon: t => `👑 ${B('My friends picked me:')} ${B(t)}!\n\nPlay too — ${B('how do your friends see you?')}`,
    crownPlayed: `🎮 ${B('Played Tojli with my friends!')}\n\n${B('Play too')} — how do your friends see you?`,
    crownBtn: "🎮 I'll play too",
    poll: (n, t, q, left, end, a) => `📋 ${B(n)} made a poll: ${B('"' + t + '"')}\n\n📝 ${B(q + ' questions')} · ⏳ ${B(left)}\n${a ? '🔒 ' + B('Your answer is secret') : '👀 ' + B('Open — your vote will be visible')}${end ? ' — only the author sees the result' : ''}`,
    pollBtn: '✍️ Answer',
    know: (n, q) => `👑 ${B(n)} asks: ${B('who knows me best?')}\n\n📝 ${B(q + ' questions')} about them\n🏆 ${B('Most right answers wins the crown!')}\n📊 Only ${B(n)} sees the ranking`,
    knowBtn: '🎯 Take the test'
  }
};

// o'zbekcha kirill — o'zbekcha matndan avtomatik (ism, kod, sarlavha o'zgarmaydi)
const cyr = require('./cyr');
TXT.uzc = cyr.wrap(TXT.uz); LEFT.uzc = (h, m) => cyr.cyr(LEFT.uz(h, m));

// Qaytaradi: { id } (PreparedInlineMessage) yoki { error }
async function prepare(me, b, baseUrl) {
  const lang = TXT[b.lang] ? b.lang : 'uz', T = TXT[lang];
  let caption, btn, url, style = 'primary', kind = b.kind;
  if (kind === 'room') {
    const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    const r = await db.one("select code, questions, anon from rooms where code=$1 and state<>'done'", [code]);
    if (!r) return { error: 'Xona topilmadi' };
    caption = T.room(me.name, r.code, r.questions.length, r.anon); btn = T.roomBtn; url = tg.appLink('r_' + r.code);
  } else if (kind === 'crown') {
    const titles = (Array.isArray(b.titles) ? b.titles : []).map(t => G.clean(t, 50)).filter(Boolean).slice(0, 5).join(', ');
    caption = titles ? T.crownWon(titles) : T.crownPlayed; btn = T.crownBtn; url = tg.appLink(''); style = 'success';
  } else if (kind === 'poll') {
    const p = await db.one('select id, title, questions, expires_at, reveal, anon from polls where id=$1 and expires_at > now()', [String(b.id || '').slice(0, 12)]);
    if (!p) return { error: "So'rovnoma topilmadi" };
    const mins = Math.max(1, Math.round((new Date(p.expires_at) - Date.now()) / 60000));
    caption = T.poll(me.name, p.title, p.questions.length, LEFT[lang](Math.floor(mins / 60), mins % 60), p.reveal === 'end', p.anon);
    btn = T.pollBtn; url = tg.appLink('p_' + p.id);
  } else if (kind === 'know') {
    const k = await db.one("select id, owner_name, keys from kt where id=$1 and state='open' and expires_at > now()", [String(b.id || '').slice(0, 12)]);
    if (!k) return { error: 'Test topilmadi' };
    caption = T.know(k.owner_name, k.keys.length); btn = T.knowBtn; url = tg.appLink('k_' + k.id); style = 'success';
  } else return { error: "Noma'lum amal" };
  // Do'stlarga yuborish (know) uchun uz rasmi alohida (know-uz.jpg); ru/en eski rasmda qoladi
  const pic = kind === 'know' ? (lang === 'uz' || lang === 'uzc' ? 'know' : 'crown') : kind;
  const img = `${baseUrl}/share/${pic}-${lang === 'uzc' ? 'uz' : lang}.jpg`; // kirillcha uchun alohida rasm yo'q — o'zbekcha rasm
  const r = await tg.api('savePreparedInlineMessage', {
    user_id: Number(me.uid),
    result: {
      type: 'photo', id: `${kind}${Date.now().toString(36)}`.slice(0, 64), photo_url: img, thumbnail_url: img, photo_width: 1200, photo_height: 675,
      caption, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: btn, url, style }]] }
    },
    allow_user_chats: true, allow_group_chats: true, allow_channel_chats: true, allow_bot_chats: false
  });
  if (!r || !r.ok) { console.error('prepare share', r); return { error: 'share_failed' }; }
  return { id: r.result.id };
}
module.exports = { prepare };
