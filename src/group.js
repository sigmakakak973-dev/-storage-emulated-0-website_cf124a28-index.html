import { ensureGroup } from "./storage.js";

const spamWindows = new Map();
const SPAM_WINDOW_MS = 8_000;
const SPAM_MESSAGE_LIMIT = 6;

export function isGroupChat(message) {
  return ["group", "supergroup"].includes(message.chat.type);
}

async function isAdministrator(bot, chatId, userId) {
  const member = await bot.getChatMember(chatId, userId);
  return ["administrator", "creator"].includes(member.status);
}

async function requireAdministrator(bot, message) {
  if (!isGroupChat(message)) {
    await bot.sendMessage(message.chat.id, "Perintah ini hanya untuk grup.");
    return false;
  }

  try {
    if (!(await isAdministrator(bot, message.chat.id, message.from.id))) {
      await bot.sendMessage(message.chat.id, "Perintah ini hanya untuk admin grup.");
      return false;
    }
  } catch (error) {
    console.error(`Pemeriksaan admin gagal: ${error.message}`);
    await bot.sendMessage(
      message.chat.id,
      "Tidak dapat memeriksa status admin. Pastikan bot sudah masuk ke grup.",
    );
    return false;
  }

  return true;
}

function targetFromReply(message) {
  return message.reply_to_message?.from;
}

function groupMenu() {
  return [
    "🛡️ Alat Grup",
    "/groupstatus",
    "/welcome on|off",
    "/antispam on|off",
    "/kick — balas pesan anggota",
    "/ban — balas pesan anggota",
    "/unban <user_id>",
    "/mute [menit] — balas pesan anggota",
    "/unmute — balas pesan anggota",
    "",
    "Bot harus menjadi admin agar moderasi berfungsi.",
  ].join("\n");
}

async function updateGroupSetting(store, chatId, property, enabled) {
  return store.mutate((data) => {
    const group = ensureGroup(data, chatId);
    group[property] = enabled;
    return group;
  });
}

async function handleModerationError(bot, chatId, error) {
  console.error(error);
  await bot.sendMessage(
    chatId,
    "Aksi gagal. Pastikan bot adalah admin dan target bukan admin/pemilik grup.",
  );
}

export function registerGroupCommands(bot, store) {
  bot.onText(/^\/grup(?:@\w+)?$/, async (message) => {
    await bot.sendMessage(message.chat.id, groupMenu());
  });

  bot.onText(/^\/groupstatus(?:@\w+)?$/, async (message) => {
    if (!isGroupChat(message)) {
      await bot.sendMessage(message.chat.id, "Perintah ini hanya untuk grup.");
      return;
    }

    const group = await store.getGroup(message.chat.id);
    await bot.sendMessage(
      message.chat.id,
      [
        "🛡️ Status grup",
        `Welcome: ${group.welcome ? "aktif" : "nonaktif"}`,
        `Anti-spam: ${group.antiSpam ? "aktif" : "nonaktif"}`,
      ].join("\n"),
    );
  });

  bot.onText(
    /^\/welcome(?:@\w+)?(?:\s+(on|off))?$/i,
    async (message, match) => {
      if (!(await requireAdministrator(bot, message))) {
        return;
      }

      if (!match?.[1]) {
        await bot.sendMessage(message.chat.id, "Gunakan /welcome on atau off.");
        return;
      }

      const enabled = match[1].toLowerCase() === "on";
      await updateGroupSetting(store, message.chat.id, "welcome", enabled);
      await bot.sendMessage(
        message.chat.id,
        `Pesan welcome ${enabled ? "diaktifkan" : "dinonaktifkan"}.`,
      );
    },
  );

  bot.onText(
    /^\/antispam(?:@\w+)?(?:\s+(on|off))?$/i,
    async (message, match) => {
      if (!(await requireAdministrator(bot, message))) {
        return;
      }

      if (!match?.[1]) {
        await bot.sendMessage(message.chat.id, "Gunakan /antispam on atau off.");
        return;
      }

      const enabled = match[1].toLowerCase() === "on";
      await updateGroupSetting(store, message.chat.id, "antiSpam", enabled);
      await bot.sendMessage(
        message.chat.id,
        `Anti-spam ${enabled ? "diaktifkan" : "dinonaktifkan"}.`,
      );
    },
  );

  bot.onText(/^\/kick(?:@\w+)?$/, async (message) => {
    if (!(await requireAdministrator(bot, message))) {
      return;
    }

    const target = targetFromReply(message);

    if (!target) {
      await bot.sendMessage(message.chat.id, "Balas pesan anggota yang akan dikick.");
      return;
    }

    try {
      await bot.banChatMember(message.chat.id, target.id);
      await bot.unbanChatMember(message.chat.id, target.id, {
        only_if_banned: true,
      });
      await bot.sendMessage(message.chat.id, `${target.first_name} dikeluarkan.`);
    } catch (error) {
      await handleModerationError(bot, message.chat.id, error);
    }
  });

  bot.onText(/^\/ban(?:@\w+)?$/, async (message) => {
    if (!(await requireAdministrator(bot, message))) {
      return;
    }

    const target = targetFromReply(message);

    if (!target) {
      await bot.sendMessage(message.chat.id, "Balas pesan anggota yang akan diban.");
      return;
    }

    try {
      await bot.banChatMember(message.chat.id, target.id);
      await bot.sendMessage(message.chat.id, `${target.first_name} diban.`);
    } catch (error) {
      await handleModerationError(bot, message.chat.id, error);
    }
  });

  bot.onText(/^\/unban(?:@\w+)?(?:\s+(\d+))?$/, async (message, match) => {
    if (!(await requireAdministrator(bot, message))) {
      return;
    }

    const userId = Number.parseInt(match?.[1] ?? "", 10);

    if (!Number.isInteger(userId)) {
      await bot.sendMessage(message.chat.id, "Gunakan /unban <user_id>.");
      return;
    }

    try {
      await bot.unbanChatMember(message.chat.id, userId, {
        only_if_banned: true,
      });
      await bot.sendMessage(message.chat.id, `User ${userId} tidak diban lagi.`);
    } catch (error) {
      await handleModerationError(bot, message.chat.id, error);
    }
  });

  bot.onText(/^\/mute(?:@\w+)?(?:\s+(\d+))?$/, async (message, match) => {
    if (!(await requireAdministrator(bot, message))) {
      return;
    }

    const target = targetFromReply(message);

    if (!target) {
      await bot.sendMessage(message.chat.id, "Balas pesan anggota yang akan dimute.");
      return;
    }

    const minutes = Number.parseInt(match?.[1] ?? "10", 10);

    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10_080) {
      await bot.sendMessage(message.chat.id, "Durasi mute harus 1-10080 menit.");
      return;
    }

    try {
      await bot.restrictChatMember(
        message.chat.id,
        target.id,
        {
          can_send_messages: false,
          can_send_audios: false,
          can_send_documents: false,
          can_send_photos: false,
          can_send_videos: false,
          can_send_video_notes: false,
          can_send_voice_notes: false,
          can_send_polls: false,
          can_send_other_messages: false,
          can_add_web_page_previews: false,
          can_change_info: false,
          can_invite_users: false,
          can_pin_messages: false,
          can_manage_topics: false,
        },
        {
          until_date: Math.floor(Date.now() / 1000) + minutes * 60,
        },
      );
      await bot.sendMessage(
        message.chat.id,
        `${target.first_name} dimute selama ${minutes} menit.`,
      );
    } catch (error) {
      await handleModerationError(bot, message.chat.id, error);
    }
  });

  bot.onText(/^\/unmute(?:@\w+)?$/, async (message) => {
    if (!(await requireAdministrator(bot, message))) {
      return;
    }

    const target = targetFromReply(message);

    if (!target) {
      await bot.sendMessage(message.chat.id, "Balas pesan anggota yang akan di-unmute.");
      return;
    }

    try {
      const chat = await bot.getChat(message.chat.id);
      await bot.restrictChatMember(
        message.chat.id,
        target.id,
        chat.permissions ?? { can_send_messages: true },
      );
      await bot.sendMessage(message.chat.id, `${target.first_name} tidak dimute lagi.`);
    } catch (error) {
      await handleModerationError(bot, message.chat.id, error);
    }
  });

  bot.on("new_chat_members", async (message) => {
    const group = await store.getGroup(message.chat.id);

    if (!group.welcome) {
      return;
    }

    for (const member of message.new_chat_members) {
      if (!member.is_bot) {
        await bot.sendMessage(
          message.chat.id,
          `👋 Selamat datang, ${member.first_name}! Ketik /menu untuk melihat fitur.`,
        );
      }
    }
  });

  bot.on("message", async (message) => {
    if (
      !isGroupChat(message) ||
      !message.text ||
      !message.from ||
      message.from.is_bot
    ) {
      return;
    }

    const group = await store.getGroup(message.chat.id);

    if (!group.antiSpam) {
      return;
    }

    const key = `${message.chat.id}:${message.from.id}`;
    const now = Date.now();
    const recentMessages = (spamWindows.get(key) ?? []).filter(
      (timestamp) => now - timestamp < SPAM_WINDOW_MS,
    );

    recentMessages.push(now);
    spamWindows.set(key, recentMessages);

    if (recentMessages.length <= SPAM_MESSAGE_LIMIT) {
      return;
    }

    spamWindows.delete(key);

    try {
      if (await isAdministrator(bot, message.chat.id, message.from.id)) {
        return;
      }

      await bot.deleteMessage(message.chat.id, message.message_id);
      await bot.sendMessage(
        message.chat.id,
        `⚠️ ${message.from.first_name}, jangan spam ya.`,
      );
    } catch (error) {
      console.error(`Anti-spam gagal: ${error.message}`);
    }
  });
}
