import { pathToFileURL } from "node:url";

import dotenv from "dotenv";
import TelegramBot from "node-telegram-bot-api";

import { registerGameCommands } from "./src/game-engine.js";
import { BOT_COMMANDS, registerGameMenu } from "./src/menu.js";
import { JsonStore } from "./src/storage.js";

dotenv.config({ quiet: true });

export function createBot(
  token,
  { dataFile = process.env.DATA_FILE || "data/game-data.json" } = {},
) {
  if (!token) {
    throw new Error("TELEGRAM_TOKEN belum diisi di file .env.");
  }

  const bot = new TelegramBot(token, { polling: true });
  const store = new JsonStore(dataFile);
  const gameCommands = registerGameCommands(bot, store);

  registerGameMenu(bot, gameCommands.play);
  void bot.setMyCommands(BOT_COMMANDS).catch((error) => {
    console.error(`Gagal mengatur daftar perintah: ${error.message}`);
  });

  bot.on("polling_error", (error) => {
    console.error(`Telegram polling error: ${error.message}`);
  });

  return bot;
}

async function shutdown(bot, signal) {
  console.log(`Menerima ${signal}, menghentikan game bot...`);
  await bot.stopPolling();
}

async function main() {
  const bot = createBot(process.env.TELEGRAM_TOKEN);

  process.once("SIGINT", () => {
    void shutdown(bot, "SIGINT").finally(() => process.exit(0));
  });
  process.once("SIGTERM", () => {
    void shutdown(bot, "SIGTERM").finally(() => process.exit(0));
  });

  console.log("NEXUS Game Bot aktif dengan 30 game.");
}

const isMainModule =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMainModule) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
