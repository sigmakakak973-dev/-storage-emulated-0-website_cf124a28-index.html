import assert from "node:assert/strict";
import test from "node:test";

import { buildGamePage } from "../src/menu.js";

test("menu membagi 30 game menjadi lima halaman", () => {
  const first = buildGamePage(1);
  const last = buildGamePage(5);
  const firstGameButtons = first.replyMarkup.inline_keyboard
    .flat()
    .filter((button) => button.callback_data.startsWith("play:"));

  assert.match(first.text, /Halaman 1\/5/);
  assert.match(first.text, /1\. 🧠 Kuis Umum/);
  assert.equal(firstGameButtons.length, 6);
  assert.match(last.text, /Halaman 5\/5/);
  assert.match(last.text, /30\. 👾 Arena Monster/);
});
