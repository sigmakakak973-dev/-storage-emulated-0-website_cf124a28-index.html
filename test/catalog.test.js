import assert from "node:assert/strict";
import test from "node:test";

import { GAMES, getGame } from "../src/games/catalog.js";

test("catalog memiliki tepat 30 game unik dan dapat dicari", () => {
  assert.equal(GAMES.length, 30);
  assert.equal(new Set(GAMES.map((game) => game.slug)).size, 30);

  for (const game of GAMES) {
    assert.ok(game.name);
    assert.ok(game.emoji);
    assert.ok(game.reward > 0);
    assert.equal(getGame(game.slug), game);
    assert.ok(`play:${game.slug}`.length <= 64);
  }
});

test("semua game kuis memiliki pertanyaan dan jawaban", () => {
  for (const game of GAMES.filter((candidate) => candidate.type === "quiz")) {
    assert.ok(game.prompts.length >= 3);

    for (const prompt of game.prompts) {
      assert.ok(prompt.question);
      assert.ok(prompt.answers.length >= 1);
    }
  }
});
