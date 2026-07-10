import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { ensureUser, JsonStore } from "../src/storage.js";

test("profil game tersimpan atomik dan leaderboard terurut", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "nexus-game-bot-"));
  const filePath = path.join(directory, "data.json");
  const store = new JsonStore(filePath);

  await store.mutate((data) => {
    const first = ensureUser(data, 1, "Alpha");
    first.points = 20;
    first.wins = 1;

    const second = ensureUser(data, 2, "Bravo");
    second.points = 50;
    second.wins = 2;
  });

  const leaderboard = await store.getLeaderboard();
  assert.deepEqual(
    leaderboard.map((user) => user.displayName),
    ["Bravo", "Alpha"],
  );

  const saved = JSON.parse(await readFile(filePath, "utf8"));
  assert.equal(saved.users["2"].points, 50);
  assert.deepEqual(saved.users["1"].gameStats, {});
});
