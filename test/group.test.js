import assert from "node:assert/strict";
import test from "node:test";

import { isGroupChat } from "../src/group.js";

test("membedakan chat privat dan grup", () => {
  assert.equal(isGroupChat({ chat: { type: "private" } }), false);
  assert.equal(isGroupChat({ chat: { type: "group" } }), true);
  assert.equal(isGroupChat({ chat: { type: "supergroup" } }), true);
});
