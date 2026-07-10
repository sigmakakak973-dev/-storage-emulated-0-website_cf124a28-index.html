import assert from "node:assert/strict";
import test from "node:test";

import { normalizeAnswer } from "../src/entertainment.js";

test("normalisasi jawaban mengabaikan kapital, spasi, dan tanda baca", () => {
  assert.equal(normalizeAnswer("  Paus   Biru! "), "paus biru");
  assert.equal(normalizeAnswer("Java-Script"), "javascript");
});
