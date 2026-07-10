import { GAMES, getGame } from "./games/catalog.js";

const GAMES_PER_PAGE = 6;
const PAGE_COUNT = Math.ceil(GAMES.length / GAMES_PER_PAGE);

export const BOT_COMMANDS = [
  { command: "games", description: "Buka daftar 30 game" },
  { command: "play", description: "Mainkan game berdasarkan nama" },
  { command: "jawab", description: "Jawab atau lakukan aksi game" },
  { command: "hint", description: "Minta petunjuk" },
  { command: "skip", description: "Lewati game aktif" },
  { command: "profil", description: "Lihat statistik permainan" },
  { command: "leaderboard", description: "Peringkat pemain" },
  { command: "daily", description: "Ambil hadiah harian" },
  { command: "help", description: "Lihat bantuan" },
  { command: "ping", description: "Cek status bot" },
];

function chunk(items, size) {
  const rows = [];

  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }

  return rows;
}

export function buildGamePage(rawPage = 1) {
  const page = Math.min(PAGE_COUNT, Math.max(1, Number(rawPage) || 1));
  const start = (page - 1) * GAMES_PER_PAGE;
  const games = GAMES.slice(start, start + GAMES_PER_PAGE);
  const gameButtons = chunk(
    games.map((game, index) => ({
      text: `${start + index + 1}. ${game.emoji} ${game.name}`,
      callback_data: `play:${game.slug}`,
    })),
    2,
  );
  const navigation = [];

  if (page > 1) {
    navigation.push({
      text: "⬅️ Sebelumnya",
      callback_data: `games:page:${page - 1}`,
    });
  }

  navigation.push({
    text: `${page}/${PAGE_COUNT}`,
    callback_data: "games:noop",
  });

  if (page < PAGE_COUNT) {
    navigation.push({
      text: "Berikutnya ➡️",
      callback_data: `games:page:${page + 1}`,
    });
  }

  return {
    page,
    text: [
      "🎮 NEXUS GAME BOT",
      `30 game seru · Halaman ${page}/${PAGE_COUNT}`,
      "",
      ...games.map(
        (game, index) =>
          `${start + index + 1}. ${game.emoji} ${game.name} (+${game.reward} poin)`,
      ),
      "",
      "Pilih tombol atau gunakan /play <nama-game>.",
    ].join("\n"),
    replyMarkup: {
      inline_keyboard: [...gameButtons, navigation],
    },
  };
}

async function sendPage(bot, chatId, page, editOptions) {
  const view = buildGamePage(page);

  if (editOptions) {
    try {
      await bot.editMessageText(view.text, {
        chat_id: chatId,
        message_id: editOptions.messageId,
        reply_markup: view.replyMarkup,
      });
      return;
    } catch (error) {
      if (!error.message.includes("message is not modified")) {
        console.error(`Gagal memperbarui menu: ${error.message}`);
      }
    }
  }

  await bot.sendMessage(chatId, view.text, {
    reply_markup: view.replyMarkup,
  });
}

export function registerGameMenu(bot, onPlay) {
  const openMenu = async (message) => {
    await sendPage(bot, message.chat.id, 1);
  };

  bot.onText(/^\/start(?:@\w+)?$/, openMenu);
  bot.onText(/^\/menu(?:@\w+)?$/, openMenu);
  bot.onText(/^\/games(?:@\w+)?$/, openMenu);

  bot.on("callback_query", async (query) => {
    const data = query.data ?? "";

    if (data === "games:noop") {
      await bot.answerCallbackQuery(query.id, { text: "Pilih salah satu game." });
      return;
    }

    if (data.startsWith("games:page:")) {
      await bot.answerCallbackQuery(query.id);
      const page = Number.parseInt(data.split(":").at(-1), 10);

      if (query.message) {
        await sendPage(bot, query.message.chat.id, page, {
          messageId: query.message.message_id,
        });
      }
      return;
    }

    if (!data.startsWith("play:")) {
      return;
    }

    const slug = data.slice("play:".length);

    if (!getGame(slug) || !query.message) {
      await bot.answerCallbackQuery(query.id, { text: "Game tidak ditemukan." });
      return;
    }

    await bot.answerCallbackQuery(query.id, { text: "Game dimulai!" });
    await onPlay(
      {
        ...query.message,
        from: query.from,
      },
      slug,
    );
  });
}
