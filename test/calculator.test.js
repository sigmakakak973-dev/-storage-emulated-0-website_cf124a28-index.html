import assert from "node:assert/strict";
import test from "node:test";

import { calculateExpression } from "../src/calculator.js";

test("menghormati prioritas operator dan tanda kurung", () => {
  assert.equal(calculateExpression("2 + 3 * 4"), 14);
  assert.equal(calculateExpression("(2 + 3) * 4"), 20);
});

test("mendukung pangkat, modulo, dan bilangan negatif", () => {
  assert.equal(calculateExpression("2 ^ 3 ^ 2"), 512);
  assert.equal(calculateExpression("10 % 4"), 2);
  assert.equal(calculateExpression("-5 + 2"), -3);
});

test("menolak sintaks berbahaya dan pembagian nol", () => {
  assert.throws(() => calculateExpression("process.exit()"), /hanya boleh/);
  assert.throws(() => calculateExpression("10 / 0"), /membagi dengan nol/);
});
