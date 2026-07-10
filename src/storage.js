import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const EMPTY_DATA = {
  users: {},
};

function createUser(displayName) {
  return {
    displayName: displayName || "Pemain",
    points: 0,
    plays: 0,
    wins: 0,
    streak: 0,
    bestStreak: 0,
    lastDaily: null,
    gameStats: {},
    createdAt: new Date().toISOString(),
  };
}

export function ensureUser(data, userId, displayName) {
  const key = String(userId);
  data.users[key] ??= createUser(displayName);
  data.users[key].displayName ??= "Pemain";

  if (displayName) {
    data.users[key].displayName = displayName;
  }
  data.users[key].points ??= 0;
  data.users[key].plays ??= 0;
  data.users[key].wins ??= 0;
  data.users[key].streak ??= 0;
  data.users[key].bestStreak ??= 0;
  data.users[key].lastDaily ??= null;
  data.users[key].gameStats ??= {};
  data.users[key].createdAt ??= new Date().toISOString();
  return data.users[key];
}

export class JsonStore {
  constructor(filePath) {
    this.filePath = path.resolve(filePath);
    this.data = null;
    this.operationQueue = Promise.resolve();
  }

  async load() {
    if (this.data) {
      return this.data;
    }

    try {
      this.data = JSON.parse(await readFile(this.filePath, "utf8"));
      this.data.users ??= {};
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }

      this.data = structuredClone(EMPTY_DATA);
    }

    return this.data;
  }

  async getUser(userId, displayName) {
    const data = await this.load();
    return ensureUser(data, userId, displayName);
  }

  async getLeaderboard(limit = 10) {
    const data = await this.load();
    return Object.entries(data.users)
      .map(([userId, user]) => ({
        userId,
        ...ensureUser(data, userId, user.displayName),
      }))
      .sort((left, right) => right.points - left.points || right.wins - left.wins)
      .slice(0, limit);
  }

  async mutate(mutator) {
    const operation = this.operationQueue.then(async () => {
      const data = await this.load();
      const result = await mutator(data);
      await this.save();
      return result;
    });

    this.operationQueue = operation.catch(() => undefined);
    return operation;
  }

  async save() {
    const directory = path.dirname(this.filePath);
    const temporaryPath = `${this.filePath}.${process.pid}.tmp`;

    await mkdir(directory, { recursive: true });
    await writeFile(temporaryPath, `${JSON.stringify(this.data, null, 2)}\n`);
    await rename(temporaryPath, this.filePath);
  }
}
