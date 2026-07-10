# Telegram UnlockFFBeta Bot

Bot Telegram berbasis Node.js dan Puppeteer untuk menjalankan alur formulir
`unlockffbeta.com`.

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

Interval minimum adalah satu menit untuk mencegah proses browser berjalan terlalu
sering.

## Perintah

- `/unlock <ID>`
- `/ping`
- `/help`
- `/autostart [ID]`
- `/autostop`
- `/autostatus`

## Batasan

Otomasi bergantung pada selector halaman yang diminta: `#btnGuest`,
`#acctInput`, `#btnStart`, `#btnNext`, dan `#resultCard`. Perubahan antarmuka
situs dapat memerlukan penyesuaian selector.
