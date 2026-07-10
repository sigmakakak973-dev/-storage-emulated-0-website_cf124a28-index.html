import process from "node:process";
import { pathToFileURL } from "node:url";

import dotenv from "dotenv";
import TelegramBot from "node-telegram-bot-api";
import puppeteer from "puppeteer";

import { registerEntertainmentCommands } from "./src/entertainment.js";
import { registerGroupCommands } from "./src/group.js";
import { BOT_COMMANDS, mainMenuText, registerMenu } from "./src/menu.js";
import { JsonStore } from "./src/storage.js";
import { registerStudentCommands } from "./src/student.js";

dotenv.config({ quiet: true });

const TARGET_URL = "https://unlockffbeta.com/";
const TARGET_HOST = "unlockffbeta.com";
const DEFAULT_INTERVAL_MS = 60 * 60 * 1000;
const MIN_INTERVAL_MS = 60 * 1000;
const STEP_TIMEOUT_MS = 2 * 60 * 1000;
const RESULT_TIMEOUT_MS = 60 * 1000;
const TELEGRAM_MESSAGE_LIMIT = 4000;

const CLOSE_SELECTORS = [
  ".close",
  ".dismiss",
  ".modal-close",
  ".popup-close",
  "[aria-label='Close']",
  "[aria-label='Tutup']",
  "[data-dismiss='modal']",
];

const activeUnlocks = new Set();
const autoJobs = new Map();

export class CloudflareChallengeError extends Error {
  constructor() {
    super(
      "Cloudflare meminta verifikasi manual. Bot tidak mencoba melewati proteksi tersebut.",
    );
    this.name = "CloudflareChallengeError";
  }
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function isAllowedHost(hostname) {
  return hostname === TARGET_HOST || hostname.endsWith(`.${TARGET_HOST}`);
}

function normalizeAccountId(value) {
  const accountId = String(value ?? "").trim();

  if (!/^\d{5,20}$/.test(accountId)) {
    throw new Error("ID harus berupa 5-20 digit angka.");
  }

  return accountId;
}

function readInterval() {
  const parsedInterval = Number.parseInt(process.env.INTERVAL_MS ?? "", 10);

  if (!Number.isFinite(parsedInterval)) {
    return DEFAULT_INTERVAL_MS;
  }

  return Math.max(parsedInterval, MIN_INTERVAL_MS);
}

function useHeadlessBrowser() {
  return process.env.HEADLESS?.toLowerCase() !== "false";
}

async function hasCloudflareChallenge(page) {
  return page.evaluate(() => {
    const title = document.title ?? "";
    const bodyText = document.body?.innerText ?? "";
    const challengeFrame = document.querySelector(
      "iframe[src*='challenges.cloudflare.com']",
    );
    const visibleTurnstile = [...document.querySelectorAll(".cf-turnstile")].some(
      (element) => {
        const bounds = element.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0;
      },
    );

    return (
      Boolean(challengeFrame) ||
      visibleTurnstile ||
      /just a moment|checking your browser|verify you are human/i.test(title) ||
      /performing security verification|verify you are human/i.test(bodyText)
    );
  });
}

async function assertNoCloudflareChallenge(page) {
  if (await hasCloudflareChallenge(page)) {
    throw new CloudflareChallengeError();
  }
}

/**
 * Mencoba menutup iklan atau modal tanpa menggagalkan alur utama.
 */
export async function closeAds(page) {
  for (const selector of CLOSE_SELECTORS) {
    try {
      const elements = await page.$$(selector);

      for (const element of elements) {
        const visible = await element.evaluate((node) => {
          const bounds = node.getBoundingClientRect();
          return bounds.width > 0 && bounds.height > 0;
        });

        if (visible) {
          await element.click();
        }
      }
    } catch {
      // Iklan bersifat opsional dan dapat berubah sewaktu-waktu.
    }
  }
}

async function waitForClickable(page, selector, timeoutMs) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    await assertNoCloudflareChallenge(page);
    await closeAds(page);

    const clickable = await page
      .$eval(selector, (element) => {
        const bounds = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        const disabled =
          element.disabled ||
          element.getAttribute("aria-disabled") === "true" ||
          element.hasAttribute("disabled");

        return (
          bounds.width > 0 &&
          bounds.height > 0 &&
          style.visibility !== "hidden" &&
          style.display !== "none" &&
          !disabled
        );
      })
      .catch(() => false);

    if (clickable) {
      return;
    }

    await delay(500);
  }

  throw new Error(`Tombol ${selector} tidak siap sebelum batas waktu.`);
}

/**
 * Menunggu countdown selesai lalu menekan tombol langkah berikutnya.
 */
export async function waitAndClickNext(page, stepNumber) {
  await waitForClickable(page, "#btnNext", STEP_TIMEOUT_MS);

  const previousState = await page.$eval("#btnNext", (button) => ({
    text: button.textContent?.trim() ?? "",
    disabled: button.disabled,
  }));

  await page.click("#btnNext");

  await page
    .waitForFunction(
      ({ text, disabled }) => {
        const button = document.querySelector("#btnNext");

        if (!button) {
          return true;
        }

        return (
          button.textContent?.trim() !== text || button.disabled !== disabled
        );
      },
      { timeout: 10_000 },
      previousState,
    )
    .catch(() => undefined);

  await delay(500);
  console.log(`Step ${stepNumber}/4 selesai.`);
}

async function configurePage(page) {
  page.setDefaultTimeout(45_000);
  page.setDefaultNavigationTimeout(60_000);

  await page.setViewport({ width: 1366, height: 768 });
  await page.setExtraHTTPHeaders({ "Accept-Language": "id-ID,id;q=0.9" });
  await page.setRequestInterception(true);

  page.on("request", (request) => {
    if (!request.isNavigationRequest() || request.frame() !== page.mainFrame()) {
      request.continue().catch(() => undefined);
      return;
    }

    try {
      const requestedUrl = new URL(request.url());

      if (isAllowedHost(requestedUrl.hostname)) {
        request.continue().catch(() => undefined);
      } else {
        request.abort("blockedbyclient").catch(() => undefined);
      }
    } catch {
      request.abort("blockedbyclient").catch(() => undefined);
    }
  });

  page.on("popup", (popup) => {
    popup.close().catch(() => undefined);
  });
}

/**
 * Menjalankan satu proses unlock dan selalu menutup Chromium setelah selesai.
 */
export async function unlockFFBeta(rawAccountId) {
  const accountId = normalizeAccountId(rawAccountId);
  let browser;

  try {
    browser = await puppeteer.launch({
      headless: useHeadlessBrowser(),
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
      ],
    });

    const page = await browser.newPage();
    await configurePage(page);

    browser.on("targetcreated", async (target) => {
      try {
        if (target.type() !== "page") {
          return;
        }

        const popup = await target.page();

        if (popup && popup !== page) {
          await popup.close().catch(() => undefined);
        }
      } catch {
        // Target dapat hilang jika pop-up menutup dirinya sendiri.
      }
    });

    await page.goto(TARGET_URL, { waitUntil: "domcontentloaded" });
    await assertNoCloudflareChallenge(page);
    await closeAds(page);

    await page.waitForSelector("#btnGuest", { visible: true });
    await page.click("#btnGuest");

    await page.waitForSelector("#acctInput", { visible: true });
    await page.click("#acctInput");
    await page.type("#acctInput", accountId);
    await page.click("#btnStart");

    for (let step = 1; step <= 4; step += 1) {
      await waitAndClickNext(page, step);
    }

    await page.waitForFunction(
      () => {
        const result = document.querySelector("#resultCard");
        return Boolean(result?.textContent?.trim());
      },
      { timeout: RESULT_TIMEOUT_MS },
    );

    return page.$eval("#resultCard", (element) => element.textContent.trim());
  } finally {
    await browser?.close().catch(() => undefined);
  }
}

function friendlyError(error) {
  if (error instanceof CloudflareChallengeError) {
    return error.message;
  }

  if (error?.name === "TimeoutError") {
    return "Website tidak merespons sebelum batas waktu. Silakan coba lagi.";
  }

  return `Proses unlock gagal: ${error?.message ?? "kesalahan tidak dikenal"}`;
}

async function sendLongMessage(bot, chatId, text) {
  const normalizedText = String(text).trim() || "Website tidak mengembalikan hasil.";

  for (let offset = 0; offset < normalizedText.length; offset += TELEGRAM_MESSAGE_LIMIT) {
    await bot.sendMessage(
      chatId,
      normalizedText.slice(offset, offset + TELEGRAM_MESSAGE_LIMIT),
    );
  }
}

async function runUnlockForChat(bot, chatId, accountId, { automatic = false } = {}) {
  if (activeUnlocks.has(chatId)) {
    if (!automatic) {
      await bot.sendMessage(chatId, "Masih ada proses unlock yang berjalan.");
    }
    return;
  }

  activeUnlocks.add(chatId);

  try {
    if (!automatic) {
      await bot.sendMessage(chatId, `Memproses ID ${accountId}...`);
    }

    const result = await unlockFFBeta(accountId);
    await sendLongMessage(bot, chatId, `Hasil untuk ID ${accountId}:\n\n${result}`);
  } catch (error) {
    console.error(error);
    await bot.sendMessage(chatId, friendlyError(error));
  } finally {
    activeUnlocks.delete(chatId);
  }
}

function stopAutoJob(chatId) {
  const job = autoJobs.get(chatId);

  if (!job) {
    return false;
  }

  clearInterval(job.timer);
  autoJobs.delete(chatId);
  return true;
}

function startAutoJob(bot, chatId, accountId) {
  stopAutoJob(chatId);

  const intervalMs = readInterval();
  const run = () => {
    const job = autoJobs.get(chatId);

    if (job) {
      job.lastRunAt = new Date();
      job.nextRunAt = new Date(Date.now() + intervalMs);
    }

    void runUnlockForChat(bot, chatId, accountId, { automatic: true });
  };
  const timer = setInterval(run, intervalMs);

  timer.unref();
  autoJobs.set(chatId, {
    accountId,
    intervalMs,
    timer,
    lastRunAt: null,
    nextRunAt: new Date(),
  });

  run();
  return intervalMs;
}

export function createBot(
  token,
  { dataFile = process.env.DATA_FILE || "data/bot-data.json" } = {},
) {
  if (!token) {
    throw new Error("TELEGRAM_TOKEN belum diisi di file .env.");
  }

  const bot = new TelegramBot(token, { polling: true });
  const store = new JsonStore(dataFile);

  registerMenu(bot);
  registerStudentCommands(bot, store);
  registerEntertainmentCommands(bot, store);
  registerGroupCommands(bot, store);
  void bot.setMyCommands(BOT_COMMANDS).catch((error) => {
    console.error(`Gagal mengatur daftar perintah: ${error.message}`);
  });

  bot.onText(/^\/ping(?:@\w+)?$/, async (message) => {
    await bot.sendMessage(message.chat.id, "Pong. Bot aktif.");
  });

  bot.onText(/^\/help(?:@\w+)?$/, async (message) => {
    await bot.sendMessage(message.chat.id, mainMenuText(), {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "📚 Pelajar", callback_data: "menu:student" },
            { text: "🎮 Hiburan", callback_data: "menu:fun" },
          ],
          [
            { text: "🛡️ Grup", callback_data: "menu:group" },
            { text: "🔓 Unlock", callback_data: "menu:unlock" },
          ],
        ],
      },
    });
  });

  bot.onText(/^\/unlock(?:@\w+)?(?:\s+(\S+))?$/, async (message, match) => {
    const chatId = message.chat.id;

    try {
      const accountId = normalizeAccountId(match?.[1]);
      await runUnlockForChat(bot, chatId, accountId);
    } catch (error) {
      await bot.sendMessage(chatId, error.message);
    }
  });

  bot.onText(/^\/autostart(?:@\w+)?(?:\s+(\S+))?$/, async (message, match) => {
    const chatId = message.chat.id;

    try {
      const accountId = normalizeAccountId(match?.[1] || process.env.AUTO_ID);
      const intervalMs = startAutoJob(bot, chatId, accountId);
      await bot.sendMessage(
        chatId,
        `Auto-unlock aktif untuk ID ${accountId} setiap ${Math.round(
          intervalMs / 60_000,
        )} menit.`,
      );
    } catch (error) {
      await bot.sendMessage(chatId, error.message);
    }
  });

  bot.onText(/^\/autostop(?:@\w+)?$/, async (message) => {
    const stopped = stopAutoJob(message.chat.id);
    await bot.sendMessage(
      message.chat.id,
      stopped ? "Auto-unlock dihentikan." : "Auto-unlock tidak sedang aktif.",
    );
  });

  bot.onText(/^\/autostatus(?:@\w+)?$/, async (message) => {
    const job = autoJobs.get(message.chat.id);

    if (!job) {
      await bot.sendMessage(message.chat.id, "Auto-unlock tidak aktif.");
      return;
    }

    await bot.sendMessage(
      message.chat.id,
      [
        "Auto-unlock aktif.",
        `ID: ${job.accountId}`,
        `Interval: ${Math.round(job.intervalMs / 60_000)} menit`,
        `Terakhir: ${job.lastRunAt?.toISOString() ?? "belum pernah"}`,
        `Berikutnya: ${job.nextRunAt.toISOString()}`,
      ].join("\n"),
    );
  });

  bot.on("polling_error", (error) => {
    console.error(`Telegram polling error: ${error.message}`);
  });

  return bot;
}

async function shutdown(bot, signal) {
  console.log(`Menerima ${signal}, menghentikan bot...`);

  for (const chatId of autoJobs.keys()) {
    stopAutoJob(chatId);
  }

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

  console.log("Bot Telegram aktif dengan long polling.");
}

const isMainModule =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMainModule) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
