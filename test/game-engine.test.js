import assert from "node:assert/strict";
import test from "node:test";

import {
  choiceOutcome,
  createMathChallenge,
  evaluateCode,
  maskWord,
  normalizeAnswer,
  playerLevel,
  resolveGame,
} from "../src/game-engine.js";

test("normalisasi dan resolver menerima nomor, slug, dan nama", () => {
  assert.equal(normalizeAnswer("  Batu!  "), "batu");
  assert.equal(resolveGame("1").slug, "kuis-umum");
  assert.equal(resolveGame("tebak angka").slug, "tebak-angka");
  assert.equal(resolveGame("Arena Monster").slug, "arena-monster");
});

test("hangman hanya membuka huruf yang sudah ditebak", () => {
  assert.equal(maskWord("buku", new Set(["b", "u"])), "B U _ U");
});

test("kode rahasia menghitung posisi tepat dan salah", () => {
  assert.deepEqual(evaluateCode("507", "570"), { exact: 1, misplaced: 2 });
  assert.deepEqual(evaluateCode("507", "507"), { exact: 3, misplaced: 0 });
});

test("aturan pilihan menentukan menang, seri, dan kalah", () => {
  const beats = { batu: "gunting", gunting: "kertas", kertas: "batu" };
  assert.equal(choiceOutcome("batu", "gunting", beats), "win");
  assert.equal(choiceOutcome("batu", "batu", beats), "draw");
  assert.equal(choiceOutcome("batu", "kertas", beats), "lose");
});

test("tantangan matematika selalu menghasilkan jawaban valid", () => {
  for (let index = 0; index < 20; index += 1) {
    const challenge = createMathChallenge();
    assert.match(challenge.question, /^\d+ [+\-×] \d+ = \?$/);
    assert.ok(Number.isInteger(challenge.answer));
    assert.ok(challenge.answer >= 0);
  }
});

test("level bertambah berdasarkan poin", () => {
  assert.equal(playerLevel(0), 1);
  assert.equal(playerLevel(50), 2);
  assert.ok(playerLevel(500) > playerLevel(50));
});
