export const BOT_COMMANDS = [
  { command: "menu", description: "Buka menu utama" },
  { command: "pelajar", description: "Catatan, tugas, hitung, pomodoro" },
  { command: "hiburan", description: "Kuis, tebak angka, quote, profil" },
  { command: "grup", description: "Welcome, anti-spam, moderasi" },
  { command: "unlock", description: "Jalankan unlock dengan ID" },
  { command: "ping", description: "Cek apakah bot aktif" },
];

const CATEGORY_TEXT = {
  "menu:student": [
    "📚 ALAT PELAJAR",
    "/catat <teks> · /catatan · /hapuscatatan <nomor>",
    "/tugas tambah <teks> · /tugas · /tugas selesai <nomor>",
    "/hitung <ekspresi> · /pomodoro [menit] · /pomostop",
  ].join("\n"),
  "menu:fun": [
    "🎮 HIBURAN",
    "/quiz · /jawab <jawaban>",
    "/tebakmulai · /tebak <angka>",
    "/quote · /profil",
  ].join("\n"),
  "menu:group": [
    "🛡️ ALAT GRUP",
    "/groupstatus · /welcome on|off · /antispam on|off",
    "/kick · /ban · /unban <id> · /mute [menit] · /unmute",
    "Perintah moderasi memerlukan status admin.",
  ].join("\n"),
  "menu:unlock": [
    "🔓 UNLOCK",
    "/unlock <ID> — jalankan satu kali",
    "/autostart [ID] · /autostop · /autostatus",
    "Bot tidak melewati challenge Cloudflare.",
  ].join("\n"),
};

export function mainMenuText() {
  return [
    "⚡ NEXUS BOT",
    "Asisten serbaguna untuk belajar, hiburan, grup, dan utilitas.",
    "",
    "Pilih kategori lewat tombol di bawah atau ketik perintah.",
  ].join("\n");
}

function menuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "📚 Pelajar", callback_data: "menu:student" },
        { text: "🎮 Hiburan", callback_data: "menu:fun" },
      ],
      [
        { text: "🛡️ Grup", callback_data: "menu:group" },
        { text: "🔓 Unlock", callback_data: "menu:unlock" },
      ],
    ],
  };
}

export function registerMenu(bot) {
  const sendMenu = async (message) => {
    await bot.sendMessage(message.chat.id, mainMenuText(), {
      reply_markup: menuKeyboard(),
    });
  };

  bot.onText(/^\/start(?:@\w+)?$/, sendMenu);
  bot.onText(/^\/menu(?:@\w+)?$/, sendMenu);

  bot.on("callback_query", async (query) => {
    const text = CATEGORY_TEXT[query.data];

    if (!text) {
      return;
    }

    await bot.answerCallbackQuery(query.id);

    if (query.message) {
      await bot.sendMessage(query.message.chat.id, text);
    }
  });
}
