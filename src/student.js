import { calculateExpression } from "./calculator.js";
import { ensureUser } from "./storage.js";

const pomodoroTimers = new Map();

function commandKey(message) {
  return `${message.chat.id}:${message.from.id}`;
}

function commandArgument(match) {
  return match?.[1]?.trim() ?? "";
}

function numbered(items, formatter) {
  return items.map((item, index) => `${index + 1}. ${formatter(item)}`).join("\n");
}

function studentMenu() {
  return [
    "📚 Alat Pelajar",
    "/catat <teks> — simpan catatan",
    "/catatan — lihat catatan",
    "/hapuscatatan <nomor>",
    "/tugas tambah <teks>",
    "/tugas — lihat daftar tugas",
    "/tugas selesai <nomor>",
    "/tugas hapus <nomor>",
    "/hitung <ekspresi>",
    "/pomodoro [menit]",
    "/pomostop",
  ].join("\n");
}

export function registerStudentCommands(bot, store) {
  bot.onText(/^\/pelajar(?:@\w+)?$/, async (message) => {
    await bot.sendMessage(message.chat.id, studentMenu());
  });

  bot.onText(/^\/catat(?:@\w+)?(?:\s+([\s\S]+))?$/, async (message, match) => {
    const note = commandArgument(match);

    if (!note || note.length > 500) {
      await bot.sendMessage(
        message.chat.id,
        "Gunakan /catat <teks> dengan maksimal 500 karakter.",
      );
      return;
    }

    const count = await store.mutate((data) => {
      const user = ensureUser(data, message.from.id);
      user.notes.push({ text: note, createdAt: new Date().toISOString() });
      return user.notes.length;
    });

    await bot.sendMessage(message.chat.id, `📝 Catatan #${count} tersimpan.`);
  });

  bot.onText(/^\/catatan(?:@\w+)?$/, async (message) => {
    const user = await store.getUser(message.from.id);

    if (user.notes.length === 0) {
      await bot.sendMessage(message.chat.id, "Belum ada catatan.");
      return;
    }

    await bot.sendMessage(
      message.chat.id,
      `📝 Catatanmu:\n${numbered(user.notes, (note) => note.text)}`,
    );
  });

  bot.onText(/^\/hapuscatatan(?:@\w+)?(?:\s+(\d+))?$/, async (message, match) => {
    const index = Number.parseInt(match?.[1] ?? "", 10) - 1;
    const deleted = await store.mutate((data) => {
      const user = ensureUser(data, message.from.id);

      if (index < 0 || index >= user.notes.length) {
        return false;
      }

      user.notes.splice(index, 1);
      return true;
    });

    await bot.sendMessage(
      message.chat.id,
      deleted ? "Catatan dihapus." : "Nomor catatan tidak ditemukan.",
    );
  });

  bot.onText(/^\/tugas(?:@\w+)?(?:\s+([\s\S]+))?$/, async (message, match) => {
    const argument = commandArgument(match);

    if (!argument) {
      const user = await store.getUser(message.from.id);

      if (user.tasks.length === 0) {
        await bot.sendMessage(message.chat.id, "Belum ada tugas.");
        return;
      }

      await bot.sendMessage(
        message.chat.id,
        `✅ Daftar tugas:\n${numbered(
          user.tasks,
          (task) => `${task.done ? "☑️" : "⬜"} ${task.text}`,
        )}`,
      );
      return;
    }

    const [action, ...rest] = argument.split(/\s+/);
    const value = rest.join(" ").trim();

    if (action.toLowerCase() === "tambah") {
      if (!value || value.length > 300) {
        await bot.sendMessage(
          message.chat.id,
          "Gunakan /tugas tambah <teks> maksimal 300 karakter.",
        );
        return;
      }

      const count = await store.mutate((data) => {
        const user = ensureUser(data, message.from.id);
        user.tasks.push({
          text: value,
          done: false,
          createdAt: new Date().toISOString(),
        });
        return user.tasks.length;
      });

      await bot.sendMessage(message.chat.id, `Tugas #${count} ditambahkan.`);
      return;
    }

    if (["selesai", "hapus"].includes(action.toLowerCase())) {
      const index = Number.parseInt(value, 10) - 1;
      const result = await store.mutate((data) => {
        const user = ensureUser(data, message.from.id);

        if (index < 0 || index >= user.tasks.length) {
          return false;
        }

        if (action.toLowerCase() === "selesai") {
          user.tasks[index].done = true;
        } else {
          user.tasks.splice(index, 1);
        }

        return true;
      });

      await bot.sendMessage(
        message.chat.id,
        result ? "Daftar tugas diperbarui." : "Nomor tugas tidak ditemukan.",
      );
      return;
    }

    await bot.sendMessage(message.chat.id, studentMenu());
  });

  bot.onText(/^\/hitung(?:@\w+)?(?:\s+([\s\S]+))?$/, async (message, match) => {
    try {
      const expression = commandArgument(match);
      const result = calculateExpression(expression);
      await bot.sendMessage(message.chat.id, `🧮 ${expression} = ${result}`);
    } catch (error) {
      await bot.sendMessage(message.chat.id, error.message);
    }
  });

  bot.onText(/^\/pomodoro(?:@\w+)?(?:\s+(\d+))?$/, async (message, match) => {
    const minutes = Number.parseInt(match?.[1] ?? "25", 10);

    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) {
      await bot.sendMessage(message.chat.id, "Durasi harus antara 1-120 menit.");
      return;
    }

    const key = commandKey(message);
    const existingTimer = pomodoroTimers.get(key);

    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
      pomodoroTimers.delete(key);
      void bot.sendMessage(
        message.chat.id,
        `⏰ Pomodoro ${minutes} menit selesai. Waktunya istirahat!`,
      );
    }, minutes * 60_000);

    timer.unref();
    pomodoroTimers.set(key, timer);
    await bot.sendMessage(
      message.chat.id,
      `🍅 Pomodoro ${minutes} menit dimulai. Fokus ya!`,
    );
  });

  bot.onText(/^\/pomostop(?:@\w+)?$/, async (message) => {
    const key = commandKey(message);
    const timer = pomodoroTimers.get(key);

    if (!timer) {
      await bot.sendMessage(message.chat.id, "Tidak ada pomodoro yang aktif.");
      return;
    }

    clearTimeout(timer);
    pomodoroTimers.delete(key);
    await bot.sendMessage(message.chat.id, "Pomodoro dihentikan.");
  });
}
