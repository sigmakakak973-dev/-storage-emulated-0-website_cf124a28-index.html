import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const EMPTY_DATA = {
  users: {},
  groups: {},
};

function createUser() {
  return {
    notes: [],
    tasks: [],
    points: 0,
    createdAt: new Date().toISOString(),
  };
}

function createGroup() {
  return {
    welcome: true,
    antiSpam: true,
  };
}

export function ensureUser(data, userId) {
  const key = String(userId);
  data.users[key] ??= createUser();
  data.users[key].notes ??= [];
  data.users[key].tasks ??= [];
  data.users[key].points ??= 0;
  data.users[key].createdAt ??= new Date().toISOString();
  return data.users[key];
}

export function ensureGroup(data, chatId) {
  const key = String(chatId);
  data.groups[key] ??= createGroup();
  data.groups[key].welcome ??= true;
  data.groups[key].antiSpam ??= true;
  return data.groups[key];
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
      this.data.groups ??= {};
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }

      this.data = structuredClone(EMPTY_DATA);
    }

    return this.data;
  }

  async getUser(userId) {
    const data = await this.load();
    return ensureUser(data, userId);
  }

  async getGroup(chatId) {
    const data = await this.load();
    return ensureGroup(data, chatId);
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
