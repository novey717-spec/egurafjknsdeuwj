// Bot xabarlari uchun 3 tildagi matnlar (uz / ru / en)
const T = {
  uz: {
    start: n => `Salom, ${n}! 👑\n\n<b>Tojli</b> — do'stlaringiz sizni qanchalik bilishini sinaydigan o'yin.\n\n👑 <b>Bilgan tojni oladi</b> — o'zingiz haqingizda 10 ta savol tuzasiz, havolani do'stlaringizga yuborasiz. Eng ko'p to'g'ri topgan toj oladi.\n🏰 Qirolligingiz do'stlar soniga qarab kengayadi.\n👥 <b>Guruhda o'ynash</b> — botni guruhga qo'shing va /toj deb yozing.\n📊 <b>So'rovnoma</b> — hamma yashirin ovoz beradi, natija sizga keladi.\n🤝 <b>Ittifoq</b> — do'stingiz qirolligi bilan birlashing (3 tagacha).\n\n🤫 Maxfiy rejim: kim nima topgani hech kimga ko'rinmaydi.`,
    open: "👑 O'yinni ochish", howto: "❓ Qanday o'ynayman?", addGroup: "➕ Guruhga qo'shish",
    anon: '🟢 Anonim', openv: '🔴 Ochiq ovoz', none: "   Ovoz yo'q", avg: "O'rtacha", votes: 'ta ovoz', more: n => `va yana ${n}`, morep: n => `… va yana ${n} kishi`,
    yes: 'Ha', no: "Yo'q", left: 'Chiqib ketgan',
    roomTitle: c => `Xona ${c} natijalari`, gameOver: n => `👑 <b>O'yin tugadi!</b> (${n} kishi)\n\n`,
    gameTimeout: n => `⏰ <b>O'yin 3 soat ichida tugatilmadi</b>, shuning uchun yopildi. Mavjud natijalar (${n} kishi):\n\n`,
    gameTimed: n => `⏰ <b>Vaqtli o'yin yopildi!</b> (${n} kishi)\n\n`,
    votesDeleted: "\n🗑 Ovozlar bazadan o'chirildi.", poll: "So'rovnoma",
    pollOver: n => `📊 <b>So'rovnomangiz tugadi!</b> ${n} kishi qatnashdi.\n\n`,
    pollDeleted: n => `🗑 <b>So'rovnomani o'chirdingiz.</b> O'chirilguncha ${n} kishi qatnashdi.\n\n`,
    pollAdmin: n => `⛔ <b>So'rovnomangiz admin tomonidan yopildi.</b> ${n} kishi qatnashgan edi.\n\n`,
    pollGone: "\n🗑 So'rovnoma va ovozlar bazadan o'chirildi."
  },
  ru: {
    start: n => `Привет, ${n}! 👑\n\n<b>Tojli</b> — игра, где друзья проверяют, насколько хорошо они тебя знают.\n\n👑 <b>Кто знает — тот и король</b> — составь 10 вопросов о себе и отправь ссылку друзьям. Кто угадает больше всех — получает корону.\n🏰 Твоё королевство растёт вместе с числом друзей.\n👥 <b>Игра в группе</b> — добавь бота в группу и напиши /toj.\n📊 <b>Опрос</b> — все голосуют тайно, результат придёт тебе.\n🤝 <b>Союз</b> — объедини королевство с другом (до 3).\n\n🤫 Скрытый режим: никто не увидит, кто что угадал.`,
    open: '👑 Открыть игру', howto: '❓ Как играть?', addGroup: '➕ Добавить в группу',
    anon: '🟢 Анонимно', openv: '🔴 Открытое голосование', none: '   Нет голосов', avg: 'Среднее', votes: 'голос(ов)', more: n => `и ещё ${n}`, morep: n => `… и ещё ${n} чел.`,
    yes: 'Да', no: 'Нет', left: 'Вышел(ла)',
    roomTitle: c => `Результаты комнаты ${c}`, gameOver: n => `👑 <b>Игра окончена!</b> (${n} чел.)\n\n`,
    gameTimeout: n => `⏰ <b>Игра не завершилась за 3 часа</b>, поэтому закрыта. Имеющиеся результаты (${n} чел.):\n\n`,
    gameTimed: n => `⏰ <b>Игра по времени закрыта!</b> (${n} чел.)\n\n`,
    votesDeleted: '\n🗑 Голоса удалены из базы.', poll: 'Опрос',
    pollOver: n => `📊 <b>Ваш опрос завершён!</b> Участников: ${n}.\n\n`,
    pollDeleted: n => `🗑 <b>Вы удалили опрос.</b> До удаления участвовало: ${n}.\n\n`,
    pollAdmin: n => `⛔ <b>Ваш опрос закрыт администратором.</b> Участвовало: ${n}.\n\n`,
    pollGone: '\n🗑 Опрос и голоса удалены из базы.'
  },
  en: {
    start: n => `Hi, ${n}! 👑\n\n<b>Tojli</b> — a game where friends test how well they know you.\n\n👑 <b>Know me, win the crown</b> — write 10 questions about yourself and send the link to friends. Whoever gets the most right wins the crown.\n🏰 Your kingdom grows with your number of friends.\n👥 <b>Group game</b> — add the bot to a group and type /toj.\n📊 <b>Polls</b> — everyone votes secretly, results come to you.\n🤝 <b>Alliance</b> — unite your kingdom with a friend's (up to 3).\n\n🤫 Private mode: nobody sees who answered what.`,
    open: '👑 Open the game', howto: '❓ How to play?', addGroup: '➕ Add to a group',
    anon: '🟢 Anonymous', openv: '🔴 Open vote', none: '   No votes', avg: 'Average', votes: 'vote(s)', more: n => `and ${n} more`, morep: n => `… and ${n} more`,
    yes: 'Yes', no: 'No', left: 'Left the game',
    roomTitle: c => `Room ${c} results`, gameOver: n => `👑 <b>Game over!</b> (${n} players)\n\n`,
    gameTimeout: n => `⏰ <b>The game wasn't finished within 3 hours</b>, so it was closed. Results so far (${n} players):\n\n`,
    gameTimed: n => `⏰ <b>Timed game closed!</b> (${n} players)\n\n`,
    votesDeleted: '\n🗑 Votes were deleted from the database.', poll: 'Poll',
    pollOver: n => `📊 <b>Your poll has ended!</b> ${n} people took part.\n\n`,
    pollDeleted: n => `🗑 <b>You deleted the poll.</b> ${n} people took part before that.\n\n`,
    pollAdmin: n => `⛔ <b>Your poll was closed by the admin.</b> ${n} people had taken part.\n\n`,
    pollGone: '\n🗑 The poll and its votes were deleted from the database.'
  }
};
const cyr = require('./cyr');
const norm = l => (T[l] ? l : 'uz');
// 'uzc' — o'zbekcha kirill: o'zbekcha matn avtomatik o'giriladi
const t = (l, k) => (l === 'uzc' ? cyr.wrap(T.uz)[k] : T[norm(l)][k]);
const fromTelegram = c => { c = String(c || '').slice(0, 2).toLowerCase(); return c === 'ru' || c === 'en' ? c : (['kk', 'ky', 'tg', 'be', 'uk'].includes(c) ? 'ru' : 'uz'); };
module.exports = { t, norm, fromTelegram };
