# NEXUS Telegram Bot

Bot Telegram serbaguna berbasis Node.js untuk belajar, hiburan, moderasi grup,
dan otomasi formulir `unlockffbeta.com`.

Bot ini tidak mencoba melewati Cloudflare Turnstile atau perlindungan anti-bot.
Jika verifikasi Cloudflare muncul, proses dihentikan dan pengguna menerima pesan
yang jelas.

## Persyaratan

- Node.js 20 atau lebih baru
- Token bot dari [BotFather](https://t.me/BotFather)

## Instalasi

```bash
npm install
cp .env.example .env
```

Isi `TELEGRAM_TOKEN` di `.env`, lalu jalankan:

```bash
npm start
```

## Konfigurasi

| Variabel | Keterangan | Default |
| --- | --- | --- |
| `TELEGRAM_TOKEN` | Token bot Telegram | wajib |
| `AUTO_ID` | ID default untuk `/autostart` | kosong |
| `INTERVAL_MS` | Interval auto-unlock dalam milidetik | `3600000` |
| `HEADLESS` | Gunakan `false` untuk menampilkan browser lokal | `true` |
| `DATA_FILE` | Lokasi penyimpanan catatan, tugas, poin, dan pengaturan grup | `data/bot-data.json` |

Interval minimum adalah satu menit untuk mencegah proses browser berjalan terlalu
sering.

## Menu Pelajar

- `/catat <teks>`, `/catatan`, `/hapuscatatan <nomor>`
- `/tugas tambah <teks>`, `/tugas`, `/tugas selesai <nomor>`
- `/hitung <ekspresi>`
- `/pomodoro [menit]`, `/pomostop`

## Menu Hiburan

- `/quiz`, `/jawab <jawaban>`
- `/tebakmulai`, `/tebak <angka>`
- `/quote`, `/profil`

## Menu Grup

- `/welcome on|off`, `/antispam on|off`, `/groupstatus`
- `/kick`, `/ban`, `/mute`, dan `/unmute` dengan membalas pesan anggota
- `/unban <user_id>`

Bot harus menjadi admin grup agar dapat menghapus pesan atau memoderasi anggota.

## Menu Unlock

- `/unlock <ID>`
- `/autostart [ID]`, `/autostop`, `/autostatus`

Gunakan `/start`, `/menu`, atau `/help` untuk membuka menu interaktif.

## Pemeriksaan

```bash
npm run check
npm test
npm audit --omit=dev
```

## Batasan

Otomasi bergantung pada selector halaman yang diminta: `#btnGuest`,
`#acctInput`, `#btnStart`, `#btnNext`, dan `#resultCard`. Perubahan antarmuka
situs dapat memerlukan penyesuaian selector.
