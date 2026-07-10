import { randomInt } from "node:crypto";

import { GAMES, getGame } from "./games/catalog.js";
import { ensureUser } from "./storage.js";

const sessions = new Map();
const memoryTimers = new Map();
const SESSION_TTL_MS = 30 * 60 * 1000;

const HANGMAN_WORDS = [
  { word: "komputer", hint: "Alat elektronik untuk mengolah data." },
  { word: "pelangi", hint: "Muncul berwarna-warni setelah hujan." },
  { word: "indonesia", hint: "Negara kepulauan tempat kita tinggal." },
  { word: "astronaut", hint: "Penjelajah luar angkasa." },
  { word: "cokelat", hint: "Makanan manis berwarna cokelat." },
];

const WORD_BANK = [
  "apel",
  "langit",
  "taman",
  "nanas",
  "singa",
  "angin",
  "naga",
  "awan",
  "nelayan",
  "nyamuk",
  "kertas",
  "sepatu",
  "udara",
  "anggur",
  "roti",
  "ikan",
  "nasi",
  "intan",
  "novel",
  "lampu",
  "ular",
  "rumah",
  "hujan",
  "notasi",
  "istana",
  "air",
  "radio",
  "ombak",
  "kapal",
  "laut",
  "topi",
  "indah",
  "harimau",
  "unta",
];

const MEMORY_WORDS = [
  "bulan",
  "kopi",
  "sepeda",
  "hutan",
  "kamera",
  "jeruk",
  "bintang",
  "pantai",
  "robot",
  "gitar",
  "kucing",
  "pesawat",
  "buku",
  "gunung",
  "es",
];

function randomItem(items) {
  return items[randomInt(items.length)];
}

function randomBetween(minimum, maximum) {
  return randomInt(minimum, maximum + 1);
}

function displayName(message) {
  return [message.from.first_name, message.from.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
}

function sessionKey(message) {
  return `${message.chat.id}:${message.from.id}`;
}

function setSession(message, session) {
  const key = sessionKey(message);
  const timer = memoryTimers.get(key);

  if (timer) {
    clearTimeout(timer);
    memoryTimers.delete(key);
  }

  sessions.set(key, {
    ...session,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return key;
}

function clearSession(message) {
  const key = sessionKey(message);
  const timer = memoryTimers.get(key);

  if (timer) {
    clearTimeout(timer);
    memoryTimers.delete(key);
  }

  return sessions.delete(key);
}

function getSession(message) {
  const session = sessions.get(sessionKey(message));

  if (session && session.expiresAt <= Date.now()) {
    clearSession(message);
    return null;
  }

  return session;
}

export function normalizeAnswer(value) {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, " ");
}

export function maskWord(word, guessedLetters) {
  const guessed = new Set(guessedLetters);
  return [...word]
    .map((letter) => (guessed.has(letter) ? letter.toUpperCase() : "_"))
    .join(" ");
}

export function evaluateCode(secret, guess) {
  let exact = 0;
  const remainingSecret = [];
  const remainingGuess = [];

  for (let index = 0; index < secret.length; index += 1) {
    if (secret[index] === guess[index]) {
      exact += 1;
    } else {
      remainingSecret.push(secret[index]);
      remainingGuess.push(guess[index]);
    }
  }

  let misplaced = 0;

  for (const digit of remainingGuess) {
    const index = remainingSecret.indexOf(digit);

    if (index >= 0) {
      misplaced += 1;
      remainingSecret.splice(index, 1);
    }
  }

  return { exact, misplaced };
}

export function choiceOutcome(player, opponent, beats) {
  if (player === opponent) {
    return "draw";
  }

  return beats[player] === opponent ? "win" : "lose";
}

export function createMathChallenge() {
  const operator = randomItem(["+", "-", "×"]);
  let left = randomBetween(3, 25);
  let right = randomBetween(2, 15);

  if (operator === "-" && right > left) {
    [left, right] = [right, left];
  }

  const answer =
    operator === "+"
      ? left + right
      : operator === "-"
        ? left - right
        : left * right;

  return {
    question: `${left} ${operator} ${right} = ?`,
    answer,
  };
}

export function playerLevel(points) {
  return Math.floor(Math.sqrt(Math.max(0, points) / 50)) + 1;
}

function gameStat(user, slug) {
  user.gameStats[slug] ??= { plays: 0, wins: 0 };
  return user.gameStats[slug];
}

async function recordResult(store, message, game, won, reward = game.reward) {
  return store.mutate((data) => {
    const user = ensureUser(data, message.from.id, displayName(message));
    const stat = gameStat(user, game.slug);

    user.plays += 1;
    stat.plays += 1;

    if (won) {
      user.wins += 1;
      user.points += reward;
      user.streak += 1;
      user.bestStreak = Math.max(user.bestStreak, user.streak);
      stat.wins += 1;
    } else {
      user.streak = 0;
    }

    return {
      points: user.points,
      streak: user.streak,
    };
  });
}

async function finishGame(bot, store, message, session, won, extra = "") {
  clearSession(message);
  const profile = await recordResult(store, message, session.game, won);
  const lines = [];

  if (extra) {
    lines.push(extra);
  }

  if (won) {
    lines.push(
      `🏆 Menang di ${session.game.name}! +${session.game.reward} poin`,
      `Total: ${profile.points} poin · Streak: ${profile.streak}`,
    );
  } else {
    lines.push(`💥 ${session.game.name} berakhir. Streak direset.`);
  }

  await bot.sendMessage(message.chat.id, lines.join("\n"));
}

function quizMessage(game, prompt) {
  return [
    `${game.emoji} ${game.name}`,
    prompt.question,
    "",
    "Jawab dengan /jawab <jawaban>",
  ].join("\n");
}

function createSecretCode() {
  const digits = [];

  while (digits.length < 3) {
    const digit = String(randomInt(10));

    if (!digits.includes(digit)) {
      digits.push(digit);
    }
  }

  return digits.join("");
}

function uniqueRandomWords(count) {
  const available = [...MEMORY_WORDS];
  const selected = [];

  while (selected.length < count) {
    selected.push(available.splice(randomInt(available.length), 1)[0]);
  }

  return selected;
}

export function resolveGame(rawValue) {
  const value = normalizeAnswer(rawValue);

  if (/^\d+$/.test(value)) {
    return GAMES[Number.parseInt(value, 10) - 1];
  }

  const slug = value.replace(/\s+/g, "-");
  return (
    getGame(slug) ??
    GAMES.find((game) => normalizeAnswer(game.name) === value)
  );
}

export async function startGame(bot, store, message, slug) {
  const game = getGame(slug);

  if (!game) {
    await bot.sendMessage(
      message.chat.id,
      "Game tidak ditemukan. Ketik /games untuk melihat 30 game.",
    );
    return;
  }

  clearSession(message);

  if (game.type === "quiz") {
    const prompt = randomItem(game.prompts);
    setSession(message, {
      game,
      prompt,
      attempts: 0,
    });
    await bot.sendMessage(message.chat.id, quizMessage(game, prompt));
    return;
  }

  if (game.type === "hangman") {
    const entry = randomItem(HANGMAN_WORDS);
    const session = {
      game,
      word: entry.word,
      hint: entry.hint,
      guessed: new Set(),
      lives: 6,
    };
    setSession(message, session);
    await bot.sendMessage(
      message.chat.id,
      [
        `${game.emoji} ${game.name}`,
        maskWord(session.word, session.guessed),
        "Nyawa: ❤️❤️❤️❤️❤️❤️",
        "Kirim satu huruf atau kata lengkap dengan /jawab.",
      ].join("\n"),
    );
    return;
  }

  if (game.type === "number") {
    setSession(message, {
      game,
      target: randomBetween(1, 100),
      attempts: 0,
      low: 1,
      high: 100,
    });
    await bot.sendMessage(
      message.chat.id,
      "🔢 Aku memilih angka 1-100. Kamu punya 7 kesempatan.\n/jawab <angka>",
    );
    return;
  }

  if (game.type === "math") {
    const challenge = createMathChallenge();
    setSession(message, { game, ...challenge, attempts: 0 });
    await bot.sendMessage(
      message.chat.id,
      `➗ Math Rush\n${challenge.question}\nJawab dengan /jawab <angka>`,
    );
    return;
  }

  if (game.type === "code") {
    setSession(message, {
      game,
      secret: createSecretCode(),
      attempts: 0,
    });
    await bot.sendMessage(
      message.chat.id,
      [
        "🔐 Pecahkan kode 3 digit berbeda dalam 8 percobaan.",
        "✅ = digit dan posisi tepat",
        "🟡 = digit tepat, posisi salah",
        "Kirim /jawab <3 digit>",
      ].join("\n"),
    );
    return;
  }

  if (game.type === "word-chain") {
    const firstWord = randomItem(WORD_BANK);
    setSession(message, {
      game,
      currentWord: firstWord,
      used: new Set([firstWord]),
      rounds: 0,
    });
    await bot.sendMessage(
      message.chat.id,
      `🔗 Kata pertama: ${firstWord.toUpperCase()}\nBalas kata yang dimulai huruf “${firstWord.at(-1).toUpperCase()}” dengan /jawab.`,
    );
    return;
  }

  if (game.type === "memory") {
    const words = uniqueRandomWords(5);
    const sentMessage = await bot.sendMessage(
      message.chat.id,
      `🧠 Hafalkan selama 6 detik:\n${words.map((word) => word.toUpperCase()).join(" · ")}`,
    );
    const key = setSession(message, {
      game,
      words,
      status: "memorize",
    });
    const timer = setTimeout(async () => {
      const session = sessions.get(key);

      if (!session || session.game.slug !== game.slug) {
        return;
      }

      session.status = "answer";
      await bot
        .deleteMessage(message.chat.id, sentMessage.message_id)
        .catch(() => undefined);
      await bot.sendMessage(
        message.chat.id,
        "⏰ Waktu habis! Sebutkan kelima kata dengan /jawab kata1 kata2 ...",
      );
      memoryTimers.delete(key);
    }, 6_000);

    timer.unref();
    memoryTimers.set(key, timer);
    return;
  }

  if (game.type === "rps") {
    setSession(message, { game });
    await bot.sendMessage(
      message.chat.id,
      "✊ Pilih dengan /jawab batu, /jawab gunting, atau /jawab kertas.",
    );
    return;
  }

  if (game.type === "suit") {
    setSession(message, { game });
    await bot.sendMessage(
      message.chat.id,
      "🐘 Pilih dengan /jawab gajah, /jawab orang, atau /jawab semut.",
    );
    return;
  }

  if (game.type === "battle") {
    setSession(message, {
      game,
      playerHp: 30,
      monsterHp: 35,
      potions: 1,
    });
    await bot.sendMessage(
      message.chat.id,
      [
        "👾 Monster muncul! Kamu 30 HP · Monster 35 HP",
        "/jawab serang — damage besar",
        "/jawab bertahan — kurangi damage",
        "/jawab ramuan — pulihkan 10 HP (1x)",
      ].join("\n"),
    );
  }
}

async function answerQuiz(bot, store, message, session, rawAnswer) {
  const answer = normalizeAnswer(rawAnswer);
  const correct = session.prompt.answers.some(
    (candidate) => normalizeAnswer(candidate) === answer,
  );

  if (correct) {
    await finishGame(bot, store, message, session, true, "🎉 Jawaban benar!");
    return;
  }

  session.attempts += 1;

  if (session.attempts >= 3) {
    await finishGame(
      bot,
      store,
      message,
      session,
      false,
      `Jawaban: ${session.prompt.answers[0]}.`,
    );
    return;
  }

  await bot.sendMessage(
    message.chat.id,
    `Belum tepat. Sisa ${3 - session.attempts} percobaan.`,
  );
}

async function answerHangman(bot, store, message, session, rawAnswer) {
  const answer = normalizeAnswer(rawAnswer).replace(/\s/g, "");

  if (!/^\p{L}+$/u.test(answer)) {
    await bot.sendMessage(message.chat.id, "Kirim satu huruf atau satu kata.");
    return;
  }

  if (answer === session.word) {
    await finishGame(bot, store, message, session, true, `Kata: ${session.word}.`);
    return;
  }

  if (answer.length === 1) {
    if (session.guessed.has(answer)) {
      await bot.sendMessage(message.chat.id, "Huruf itu sudah pernah dicoba.");
      return;
    }

    session.guessed.add(answer);

    if (!session.word.includes(answer)) {
      session.lives -= 1;
    }
  } else {
    session.lives -= 1;
  }

  const solved = [...session.word].every((letter) => session.guessed.has(letter));

  if (solved) {
    await finishGame(bot, store, message, session, true, `Kata: ${session.word}.`);
    return;
  }

  if (session.lives <= 0) {
    await finishGame(
      bot,
      store,
      message,
      session,
      false,
      `Kata yang benar: ${session.word}.`,
    );
    return;
  }

  await bot.sendMessage(
    message.chat.id,
    `${maskWord(session.word, session.guessed)}\nSisa nyawa: ${"❤️".repeat(session.lives)}`,
  );
}

async function answerNumber(bot, store, message, session, rawAnswer) {
  const guess = Number.parseInt(rawAnswer, 10);

  if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
    await bot.sendMessage(message.chat.id, "Kirim angka bulat 1-100.");
    return;
  }

  session.attempts += 1;

  if (guess === session.target) {
    await finishGame(
      bot,
      store,
      message,
      session,
      true,
      `🎯 Tepat dalam ${session.attempts} percobaan!`,
    );
    return;
  }

  if (guess < session.target) {
    session.low = Math.max(session.low, guess + 1);
  } else {
    session.high = Math.min(session.high, guess - 1);
  }

  if (session.attempts >= 7) {
    await finishGame(
      bot,
      store,
      message,
      session,
      false,
      `Angkanya ${session.target}.`,
    );
    return;
  }

  await bot.sendMessage(
    message.chat.id,
    `${guess < session.target ? "⬆️ Terlalu kecil" : "⬇️ Terlalu besar"}. Rentang: ${session.low}-${session.high}.`,
  );
}

async function answerMath(bot, store, message, session, rawAnswer) {
  const answer = Number(rawAnswer);

  if (!Number.isFinite(answer)) {
    await bot.sendMessage(message.chat.id, "Jawaban harus berupa angka.");
    return;
  }

  if (answer === session.answer) {
    await finishGame(bot, store, message, session, true, "⚡ Hitungan tepat!");
    return;
  }

  session.attempts += 1;

  if (session.attempts >= 2) {
    await finishGame(
      bot,
      store,
      message,
      session,
      false,
      `Jawabannya ${session.answer}.`,
    );
    return;
  }

  await bot.sendMessage(message.chat.id, "Belum tepat. Satu kesempatan lagi.");
}

async function answerCode(bot, store, message, session, rawAnswer) {
  const guess = String(rawAnswer ?? "").trim();

  if (!/^\d{3}$/.test(guess)) {
    await bot.sendMessage(message.chat.id, "Kirim tepat 3 digit, contoh /jawab 507.");
    return;
  }

  session.attempts += 1;
  const result = evaluateCode(session.secret, guess);

  if (result.exact === 3) {
    await finishGame(
      bot,
      store,
      message,
      session,
      true,
      `🔓 Kode ${session.secret} terpecahkan!`,
    );
    return;
  }

  if (session.attempts >= 8) {
    await finishGame(
      bot,
      store,
      message,
      session,
      false,
      `Kode yang benar: ${session.secret}.`,
    );
    return;
  }

  await bot.sendMessage(
    message.chat.id,
    `✅ Tepat: ${result.exact} · 🟡 Salah posisi: ${result.misplaced} · Sisa: ${8 - session.attempts}`,
  );
}

async function answerWordChain(bot, store, message, session, rawAnswer) {
  const answer = normalizeAnswer(rawAnswer);
  const requiredLetter = session.currentWord.at(-1);

  if (!/^[a-z]{3,20}$/.test(answer)) {
    await bot.sendMessage(message.chat.id, "Gunakan satu kata 3-20 huruf.");
    return;
  }

  if (!answer.startsWith(requiredLetter)) {
    await bot.sendMessage(
      message.chat.id,
      `Kata harus dimulai huruf “${requiredLetter.toUpperCase()}”.`,
    );
    return;
  }

  if (session.used.has(answer)) {
    await bot.sendMessage(message.chat.id, "Kata itu sudah dipakai.");
    return;
  }

  session.used.add(answer);
  session.rounds += 1;

  if (session.rounds >= 5) {
    await finishGame(
      bot,
      store,
      message,
      session,
      true,
      "🔗 Lima sambungan berhasil!",
    );
    return;
  }

  const botLetter = answer.at(-1);
  const candidates = WORD_BANK.filter(
    (word) => word.startsWith(botLetter) && !session.used.has(word),
  );

  if (candidates.length === 0) {
    await finishGame(bot, store, message, session, true, "Bot kehabisan kata!");
    return;
  }

  const botWord = randomItem(candidates);
  session.used.add(botWord);
  session.currentWord = botWord;
  await bot.sendMessage(
    message.chat.id,
    `Bot: ${botWord.toUpperCase()}\nGiliranmu, mulai huruf “${botWord.at(-1).toUpperCase()}”.`,
  );
}

async function answerMemory(bot, store, message, session, rawAnswer) {
  if (session.status !== "answer") {
    await bot.sendMessage(message.chat.id, "Tunggu sampai pesan hafalan dihapus.");
    return;
  }

  const answers = normalizeAnswer(rawAnswer).split(/[\s,-]+/).filter(Boolean);
  const uniqueAnswers = new Set(answers);
  const correct =
    uniqueAnswers.size === session.words.length &&
    session.words.every((word) => uniqueAnswers.has(word));

  await finishGame(
    bot,
    store,
    message,
    session,
    correct,
    correct
      ? "🧠 Semua kata berhasil diingat!"
      : `Kata-katanya: ${session.words.join(", ")}.`,
  );
}

async function answerChoice(
  bot,
  store,
  message,
  session,
  rawAnswer,
  choices,
  beats,
) {
  const player = normalizeAnswer(rawAnswer);

  if (!choices.includes(player)) {
    await bot.sendMessage(
      message.chat.id,
      `Pilihan: ${choices.join(", ")}.`,
    );
    return;
  }

  const opponent = randomItem(choices);
  const outcome = choiceOutcome(player, opponent, beats);

  if (outcome === "draw") {
    await bot.sendMessage(
      message.chat.id,
      `Seri! Kamu ${player}, bot ${opponent}. Pilih lagi.`,
    );
    return;
  }

  await finishGame(
    bot,
    store,
    message,
    session,
    outcome === "win",
    `Kamu: ${player} · Bot: ${opponent}`,
  );
}

async function answerBattle(bot, store, message, session, rawAnswer) {
  const action = normalizeAnswer(rawAnswer);

  if (!["serang", "bertahan", "ramuan"].includes(action)) {
    await bot.sendMessage(
      message.chat.id,
      "Pilih /jawab serang, /jawab bertahan, atau /jawab ramuan.",
    );
    return;
  }

  const events = [];

  if (action === "serang") {
    const damage = randomBetween(6, 11);
    session.monsterHp -= damage;
    events.push(`⚔️ Kamu memberi ${damage} damage.`);
  } else if (action === "ramuan") {
    if (session.potions === 0) {
      await bot.sendMessage(message.chat.id, "Ramuanmu sudah habis.");
      return;
    }

    if (session.playerHp === 30) {
      await bot.sendMessage(message.chat.id, "HP masih penuh. Simpan ramuanmu.");
      return;
    }

    const healed = Math.min(10, 30 - session.playerHp);
    session.playerHp += healed;
    session.potions -= 1;
    events.push(`🧪 HP pulih ${healed}.`);
  } else {
    events.push("🛡️ Kamu memasang pertahanan.");
  }

  if (session.monsterHp <= 0) {
    await finishGame(
      bot,
      store,
      message,
      session,
      true,
      `${events.join("\n")}\n👾 Monster dikalahkan!`,
    );
    return;
  }

  const rawDamage = randomBetween(4, 9);
  const monsterDamage = action === "bertahan" ? Math.ceil(rawDamage / 2) : rawDamage;
  session.playerHp -= monsterDamage;
  events.push(`👾 Monster memberi ${monsterDamage} damage.`);

  if (session.playerHp <= 0) {
    await finishGame(
      bot,
      store,
      message,
      session,
      false,
      events.join("\n"),
    );
    return;
  }

  await bot.sendMessage(
    message.chat.id,
    [
      ...events,
      `❤️ Kamu: ${session.playerHp}/30 · 👾 Monster: ${session.monsterHp}/35`,
      `Ramuan: ${session.potions}`,
    ].join("\n"),
  );
}

async function answerGame(bot, store, message, rawAnswer) {
  const session = getSession(message);

  if (!session) {
    await bot.sendMessage(
      message.chat.id,
      "Belum ada game aktif. Ketik /games lalu pilih game.",
    );
    return;
  }

  if (!String(rawAnswer ?? "").trim()) {
    await bot.sendMessage(message.chat.id, "Gunakan /jawab <jawaban atau aksi>.");
    return;
  }

  const handlers = {
    quiz: answerQuiz,
    hangman: answerHangman,
    number: answerNumber,
    math: answerMath,
    code: answerCode,
    "word-chain": answerWordChain,
    memory: answerMemory,
    rps: (activeBot, activeStore, activeMessage, activeSession, answer) =>
      answerChoice(
        activeBot,
        activeStore,
        activeMessage,
        activeSession,
        answer,
        ["batu", "gunting", "kertas"],
        { batu: "gunting", gunting: "kertas", kertas: "batu" },
      ),
    suit: (activeBot, activeStore, activeMessage, activeSession, answer) =>
      answerChoice(
        activeBot,
        activeStore,
        activeMessage,
        activeSession,
        answer,
        ["gajah", "orang", "semut"],
        { gajah: "orang", orang: "semut", semut: "gajah" },
      ),
    battle: answerBattle,
  };

  await handlers[session.game.type](
    bot,
    store,
    message,
    session,
    rawAnswer,
  );
}

async function sendHint(bot, message) {
  const session = getSession(message);

  if (!session) {
    await bot.sendMessage(message.chat.id, "Tidak ada game aktif.");
    return;
  }

  if (session.game.type === "quiz") {
    await bot.sendMessage(
      message.chat.id,
      `💡 ${session.prompt.hint ?? `Awalan: ${session.prompt.answers[0][0].toUpperCase()}`}`,
    );
    return;
  }

  if (session.game.type === "hangman") {
    const hiddenLetters = [...new Set(session.word)].filter(
      (letter) => !session.guessed.has(letter),
    );

    if (hiddenLetters.length > 0) {
      session.guessed.add(randomItem(hiddenLetters));
    }

    await bot.sendMessage(
      message.chat.id,
      `💡 ${session.hint}\n${maskWord(session.word, session.guessed)}`,
    );
    return;
  }

  if (session.game.type === "number") {
    await bot.sendMessage(
      message.chat.id,
      `💡 Angka berada di rentang ${session.low}-${session.high}.`,
    );
    return;
  }

  if (session.game.type === "code") {
    const sum = [...session.secret].reduce((total, digit) => total + Number(digit), 0);
    await bot.sendMessage(message.chat.id, `💡 Jumlah ketiga digit adalah ${sum}.`);
    return;
  }

  await bot.sendMessage(message.chat.id, "Game ini tidak memiliki hint.");
}

async function sendProfile(bot, store, message) {
  const user = await store.getUser(message.from.id, displayName(message));
  const winRate = user.plays === 0 ? 0 : Math.round((user.wins / user.plays) * 100);
  const favorite = Object.entries(user.gameStats).sort(
    ([, left], [, right]) => right.plays - left.plays,
  )[0];
  const favoriteGame = favorite ? getGame(favorite[0])?.name : null;

  await bot.sendMessage(
    message.chat.id,
    [
      `🎮 Profil ${user.displayName}`,
      `Level: ${playerLevel(user.points)}`,
      `Poin: ${user.points}`,
      `Main: ${user.plays} · Menang: ${user.wins} (${winRate}%)`,
      `Streak: ${user.streak} · Terbaik: ${user.bestStreak}`,
      `Favorit: ${favoriteGame ?? "belum ada"}`,
    ].join("\n"),
  );
}

async function sendLeaderboard(bot, store, chatId) {
  const users = await store.getLeaderboard(10);

  if (users.length === 0) {
    await bot.sendMessage(chatId, "Leaderboard masih kosong.");
    return;
  }

  await bot.sendMessage(
    chatId,
    [
      "🏆 LEADERBOARD",
      ...users.map(
        (user, index) =>
          `${index + 1}. ${user.displayName} — ${user.points} poin (${user.wins} menang)`,
      ),
    ].join("\n"),
  );
}

async function claimDaily(bot, store, message) {
  const today = new Date().toISOString().slice(0, 10);
  const result = await store.mutate((data) => {
    const user = ensureUser(data, message.from.id, displayName(message));

    if (user.lastDaily === today) {
      return { claimed: false, points: user.points };
    }

    user.lastDaily = today;
    user.points += 25;
    return { claimed: true, points: user.points };
  });

  await bot.sendMessage(
    message.chat.id,
    result.claimed
      ? `🎁 Hadiah harian +25 poin! Total: ${result.points}.`
      : `Hadiah hari ini sudah diambil. Total: ${result.points} poin.`,
  );
}

export function registerGameCommands(bot, store) {
  const play = async (message, slug) => {
    await startGame(bot, store, message, slug);
  };

  bot.onText(/^\/play(?:@\w+)?(?:\s+([\s\S]+))?$/, async (message, match) => {
    const game = resolveGame(match?.[1]);

    if (!game) {
      await bot.sendMessage(
        message.chat.id,
        "Gunakan /play <nomor atau nama-game>. Lihat daftar dengan /games.",
      );
      return;
    }

    await play(message, game.slug);
  });

  bot.onText(/^\/jawab(?:@\w+)?(?:\s+([\s\S]+))?$/, async (message, match) => {
    await answerGame(bot, store, message, match?.[1]);
  });

  bot.onText(/^\/hint(?:@\w+)?$/, async (message) => {
    await sendHint(bot, message);
  });

  bot.onText(/^\/skip(?:@\w+)?$/, async (message) => {
    const session = getSession(message);

    if (!session) {
      await bot.sendMessage(message.chat.id, "Tidak ada game aktif.");
      return;
    }

    clearSession(message);
    await recordResult(store, message, session.game, false);
    await bot.sendMessage(message.chat.id, `${session.game.name} dilewati.`);
  });

  bot.onText(/^\/profil(?:@\w+)?$/, async (message) => {
    await sendProfile(bot, store, message);
  });

  bot.onText(/^\/leaderboard(?:@\w+)?$/, async (message) => {
    await sendLeaderboard(bot, store, message.chat.id);
  });

  bot.onText(/^\/daily(?:@\w+)?$/, async (message) => {
    await claimDaily(bot, store, message);
  });

  bot.onText(/^\/help(?:@\w+)?$/, async (message) => {
    await bot.sendMessage(
      message.chat.id,
      [
        "🎮 NEXUS GAME BOT",
        "/games — daftar 30 game",
        "/play <nama> — mulai game",
        "/jawab <isi> — jawab atau beraksi",
        "/hint — petunjuk",
        "/skip — akhiri game",
        "/profil · /leaderboard · /daily",
      ].join("\n"),
    );
  });

  bot.onText(/^\/ping(?:@\w+)?$/, async (message) => {
    await bot.sendMessage(message.chat.id, "Pong. Game bot aktif.");
  });

  return { play };
}
