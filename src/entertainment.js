import { randomInt } from "node:crypto";

import { ensureUser } from "./storage.js";

const QUOTES = [
  "Sedikit kemajuan setiap hari akan menghasilkan perubahan besar.",
  "Fokus pada proses, hasil akan mengikuti.",
  "Gagal bukan akhir; itu data untuk percobaan berikutnya.",
  "Belajar hari ini adalah investasi untuk dirimu di masa depan.",
  "Istirahat seperlunya, menyerah jangan.",
  "Konsisten lebih kuat daripada semangat yang hanya sesaat.",
  "Pertanyaan yang baik adalah awal dari jawaban yang hebat.",
  "Keberanian dimulai ketika kamu mencoba meski belum yakin.",
];

const QUIZZES = [
  {
    question: "Planet terbesar di tata surya?",
    answers: ["jupiter"],
  },
  {
    question: "Berapakah 12 × 8?",
    answers: ["96", "sembilan puluh enam"],
  },
  {
    question: "Ibu kota Indonesia saat ini?",
    answers: ["jakarta"],
  },
  {
    question: "Unsur kimia dengan simbol O?",
    answers: ["oksigen", "oxygen"],
  },
  {
    question: "Bahasa yang dijalankan oleh Node.js?",
    answers: ["javascript", "java script"],
  },
  {
    question: "Hewan mamalia terbesar di dunia?",
    answers: ["paus biru", "blue whale"],
  },
];

const quizSessions = new Map();
const guessingSessions = new Map();

function sessionKey(message) {
  return `${message.chat.id}:${message.from.id}`;
}

export function normalizeAnswer(value) {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ");
}

async function addPoints(store, userId, points) {
  return store.mutate((data) => {
    const user = ensureUser(data, userId);
    user.points += points;
    return user.points;
  });
}

function entertainmentMenu() {
  return [
    "🎮 Hiburan",
    "/quiz — mulai kuis",
    "/jawab <jawaban>",
    "/tebakmulai — tebak angka 1-100",
    "/tebak <angka>",
    "/quote — motivasi acak",
    "/profil — statistik dan poin",
  ].join("\n");
}

export function registerEntertainmentCommands(bot, store) {
  bot.onText(/^\/hiburan(?:@\w+)?$/, async (message) => {
    await bot.sendMessage(message.chat.id, entertainmentMenu());
  });

  bot.onText(/^\/quote(?:@\w+)?$/, async (message) => {
    const quote = QUOTES[randomInt(QUOTES.length)];
    await bot.sendMessage(message.chat.id, `✨ “${quote}”`);
  });

  bot.onText(/^\/quiz(?:@\w+)?$/, async (message) => {
    const quiz = QUIZZES[randomInt(QUIZZES.length)];
    quizSessions.set(sessionKey(message), quiz);
    await bot.sendMessage(
      message.chat.id,
      `🧠 Kuis: ${quiz.question}\nJawab dengan /jawab <jawaban>`,
    );
  });

  bot.onText(/^\/jawab(?:@\w+)?(?:\s+([\s\S]+))?$/, async (message, match) => {
    const key = sessionKey(message);
    const quiz = quizSessions.get(key);

    if (!quiz) {
      await bot.sendMessage(message.chat.id, "Mulai kuis dulu dengan /quiz.");
      return;
    }

    const answer = normalizeAnswer(match?.[1]);
    const correct = quiz.answers.some(
      (candidate) => normalizeAnswer(candidate) === answer,
    );

    if (!correct) {
      await bot.sendMessage(message.chat.id, "Belum tepat. Coba lagi!");
      return;
    }

    quizSessions.delete(key);
    const points = await addPoints(store, message.from.id, 10);
    await bot.sendMessage(
      message.chat.id,
      `🎉 Benar! +10 poin. Total poinmu: ${points}.`,
    );
  });

  bot.onText(/^\/tebakmulai(?:@\w+)?$/, async (message) => {
    guessingSessions.set(sessionKey(message), {
      target: randomInt(1, 101),
      attempts: 0,
    });
    await bot.sendMessage(
      message.chat.id,
      "🎯 Aku sudah memilih angka 1-100. Tebak dengan /tebak <angka>.",
    );
  });

  bot.onText(/^\/tebak(?:@\w+)?(?:\s+(\d+))?$/, async (message, match) => {
    const key = sessionKey(message);
    const game = guessingSessions.get(key);

    if (!game) {
      await bot.sendMessage(message.chat.id, "Mulai permainan dengan /tebakmulai.");
      return;
    }

    const guess = Number.parseInt(match?.[1] ?? "", 10);

    if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
      await bot.sendMessage(message.chat.id, "Kirim angka 1-100.");
      return;
    }

    game.attempts += 1;

    if (guess === game.target) {
      guessingSessions.delete(key);
      const reward = Math.max(5, 20 - game.attempts);
      const points = await addPoints(store, message.from.id, reward);
      await bot.sendMessage(
        message.chat.id,
        `🏆 Tepat! ${game.target} ditemukan dalam ${game.attempts} percobaan. +${reward} poin (total ${points}).`,
      );
      return;
    }

    if (game.attempts >= 10) {
      guessingSessions.delete(key);
      await bot.sendMessage(
        message.chat.id,
        `Kesempatan habis. Angkanya ${game.target}. Mulai lagi dengan /tebakmulai.`,
      );
      return;
    }

    await bot.sendMessage(
      message.chat.id,
      guess < game.target
        ? `⬆️ Terlalu kecil. Sisa ${10 - game.attempts} percobaan.`
        : `⬇️ Terlalu besar. Sisa ${10 - game.attempts} percobaan.`,
    );
  });

  bot.onText(/^\/profil(?:@\w+)?$/, async (message) => {
    const user = await store.getUser(message.from.id);
    const completedTasks = user.tasks.filter((task) => task.done).length;
    const displayName = [message.from.first_name, message.from.last_name]
      .filter(Boolean)
      .join(" ");

    await bot.sendMessage(
      message.chat.id,
      [
        `👤 ${displayName || "Pengguna"}`,
        `ID Telegram: ${message.from.id}`,
        `Poin: ${user.points}`,
        `Catatan: ${user.notes.length}`,
        `Tugas selesai: ${completedTasks}/${user.tasks.length}`,
      ].join("\n"),
    );
  });
}
