// Bot xabarlari uchun 3 tildagi matnlar (uz / ru / en)
const T = {
  uz: {
    start: n => `Salom, ${n}! 👑\n\n<b>Tojli</b> — do'stlar bilan "Kim ko'proq?" o'yini.\n\n✍️ Savollarni tanlaysan\n🔗 Havolani do'stlaringga yuborasan\n🗳 Hamma yashirin ovoz beradi\n📊 Natijani bot senga yuboradi\n\n🔒 Anonim rejimda kim nimaga ovoz bergani hech kimga ko'rinmaydi.`,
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
    start: n => `Привет, ${n}! 👑\n\n<b>Tojli</b> — игра «Кто больше?» с друзьями.\n\n✍️ Выбираешь вопросы\n🔗 Отправляешь ссылку друзьям\n🗳 Все голосуют тайно\n📊 Бот присылает тебе результат\n\n🔒 В анонимном режиме никто не видит, кто за кого голосовал.`,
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
    start: n => `Hi, ${n}! 👑\n\n<b>Tojli</b> — a "Who is most likely?" game with friends.\n\n✍️ Pick the questions\n🔗 Send the link to your friends\n🗳 Everyone votes secretly\n📊 The bot sends you the result\n\n🔒 In anonymous mode nobody can see who voted for whom.`,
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
const norm = l => (T[l] ? l : 'uz');
const t = (l, k) => T[norm(l)][k];
const fromTelegram = c => { c = String(c || '').slice(0, 2).toLowerCase(); return c === 'ru' || c === 'en' ? c : (['kk', 'ky', 'tg', 'be', 'uk'].includes(c) ? 'ru' : 'uz'); };
module.exports = { t, norm, fromTelegram };
