import assert from "node:assert/strict";
import test from "node:test";

import { startGame } from "../src/game-engine.js";
import { GAMES } from "../src/games/catalog.js";

test("semua 30 game dapat dimulai dan mengirim instruksi", async () => {
  const replies = [];
  const bot = {
    async sendMessage(chatId, text) {
      replies.push({ chatId, text });
      return { message_id: replies.length };
    },
    async deleteMessage() {
      return true;
    },
  };
  const unusedStore = {};

  for (const [index, game] of GAMES.entries()) {
    await startGame(
      bot,
      unusedStore,
      {
        chat: { id: 1000 + index },
        from: { id: 2000 + index, first_name: "Tester" },
      },
      game.slug,
    );
  }

  assert.equal(replies.length, 30);

  for (const reply of replies) {
    assert.ok(reply.text.length > 20);
  }
});
