# NEXUS Game Bot

Bot Telegram Node.js berisi 30 game chat tanpa uang asli, iklan, atau API
eksternal. Semua game memakai satu token bot dan berjalan dengan long polling.

## Fitur

- 30 game yang dapat dimainkan lewat tombol atau `/play`
- Menu interaktif lima halaman
- Poin, level, win rate, streak, dan game favorit
- Hadiah harian dan leaderboard
- Data JSON persisten dengan penulisan atomik
- Satu sesi game aktif per pengguna per chat

## Daftar 30 game

| # | Game | # | Game |
|---:|---|---:|---|
| 1 | Kuis Umum | 16 | Anagram |
| 2 | Kuis Sains | 17 | Sinonim |
| 3 | Kuis Geografi | 18 | Antonim |
| 4 | Kuis Sejarah | 19 | Kata Hilang |
| 5 | Kuis Olahraga | 20 | Hangman |
| 6 | Kuis Film | 21 | Tebak Angka |
| 7 | Kuis Musik | 22 | Math Rush |
| 8 | Kuis Gaming | 23 | Urutan Angka |
| 9 | Benar atau Salah | 24 | Angka Hilang |
| 10 | Teka-teki Logika | 25 | Kode Rahasia |
| 11 | Siapa Aku? | 26 | Sambung Kata |
| 12 | Tebak Hewan | 27 | Tes Memori |
| 13 | Tebak Kota | 28 | Batu Gunting Kertas |
| 14 | Tebak Emoji | 29 | Suit Jawa |
| 15 | Tebak Kata | 30 | Arena Monster |

## Perintah

| Perintah | Fungsi |
|---|---|
| `/start`, `/menu`, `/games` | Buka menu 30 game |
| `/play <nomor atau nama>` | Mulai game, contoh `/play 21` |
| `/jawab <jawaban>` | Jawab pertanyaan atau pilih aksi |
| `/hint` | Ambil petunjuk jika tersedia |
| `/skip` | Akhiri game aktif |
| `/profil` | Lihat poin dan statistik |
| `/leaderboard` | Lihat 10 pemain teratas |
| `/daily` | Ambil 25 poin sekali per hari |
| `/help` | Lihat bantuan |
| `/ping` | Cek status bot |

Memulai game baru otomatis menggantikan sesi game lama milik pengguna tersebut.

## Menjalankan

Persyaratan: Node.js 20 atau lebih baru.

```bash
npm install
cp .env.example .env
```

Isi `.env`:

```dotenv
TELEGRAM_TOKEN=token_dari_BotFather
DATA_FILE=data/game-data.json
```

Jalankan:

```bash
npm start
```

Telegram hanya mengizinkan satu proses long polling untuk satu token. Hentikan
proses bot lama sebelum menjalankan proses baru agar tidak terjadi error 409.

## Pemeriksaan

```bash
npm run check
npm test
npm audit --omit=dev
```

Data pemain disimpan di `data/game-data.json` dan tidak masuk Git.
