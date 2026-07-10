import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { registerGameCommands } from "../src/game-engine.js";
import { JsonStore } from "../src/storage.js";

class FakeBot {
  constructor() {
    this.textHandlers = [];
    this.replies = [];
  }

  onText(pattern, callback) {
    this.textHandlers.push({ pattern, callback });
  }

  async sendMessage(chatId, text) {
    this.replies.push({ chatId, text });
    return { message_id: this.replies.length };
  }

  async dispatch(text) {
    const message = {
      chat: { id: 10 },
      from: { id: 20, first_name: "Nexus", last_name: "Tester" },
      text,
    };

    for (const handler of this.textHandlers) {
      const match = text.match(handler.pattern);

      if (match) {
        await handler.callback(message, match);
      }
    }
  }
}

test("command flow memberi daily, kemenangan, dan profil persisten", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "nexus-commands-"));
  const store = new JsonStore(path.join(directory, "data.json"));
  const bot = new FakeBot();
  registerGameCommands(bot, store);

  await bot.dispatch("/daily");
  await bot.dispatch("/daily");
  assert.match(bot.replies[0].text, /Hadiah harian \+25 poin/);
  assert.match(bot.replies[1].text, /sudah diambil/);

  await bot.dispatch("/play kuis-umum");
  const question = bot.replies.at(-1).text;
  const answer = question.includes("Planet terbesar")
    ? "jupiter"
    : question.includes("Benua terluas")
      ? "asia"
      : "366";
  await bot.dispatch(`/jawab ${answer}`);
  assert.match(bot.replies.at(-1).text, /Menang di Kuis Umum/);

  await bot.dispatch("/profil");
  assert.match(bot.replies.at(-1).text, /Poin: 35/);
  assert.match(bot.replies.at(-1).text, /Main: 1 · Menang: 1 \(100%\)/);
});
