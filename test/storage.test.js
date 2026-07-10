import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { ensureUser, JsonStore } from "../src/storage.js";

test("menyimpan perubahan pengguna secara atomik", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "nexus-bot-"));
  const filePath = path.join(directory, "data.json");
  const store = new JsonStore(filePath);

  await store.mutate((data) => {
    const user = ensureUser(data, 123);
    user.notes.push({ text: "Belajar matematika" });
  });

  const saved = JSON.parse(await readFile(filePath, "utf8"));
  assert.equal(saved.users["123"].notes[0].text, "Belajar matematika");
  assert.equal(saved.users["123"].points, 0);
});
