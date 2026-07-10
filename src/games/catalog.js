const quiz = (slug, name, emoji, reward, prompts) => ({
  slug,
  name,
  emoji,
  reward,
  type: "quiz",
  prompts,
});

const custom = (slug, name, emoji, reward, type) => ({
  slug,
  name,
  emoji,
  reward,
  type,
});

export const GAMES = [
  quiz("kuis-umum", "Kuis Umum", "🧠", 10, [
    {
      question: "Planet terbesar di tata surya?",
      answers: ["jupiter"],
      hint: "Dia adalah planet kelima dari Matahari.",
    },
    {
      question: "Benua terluas di dunia?",
      answers: ["asia"],
      hint: "Indonesia berada di benua ini.",
    },
    {
      question: "Berapa jumlah hari dalam tahun kabisat?",
      answers: ["366", "tiga ratus enam puluh enam"],
      hint: "Satu hari lebih banyak dari tahun biasa.",
    },
  ]),
  quiz("sains", "Kuis Sains", "🔬", 12, [
    {
      question: "Unsur kimia dengan simbol O?",
      answers: ["oksigen", "oxygen"],
      hint: "Gas yang kita hirup.",
    },
    {
      question: "Organ tubuh yang memompa darah?",
      answers: ["jantung"],
      hint: "Berdetak sepanjang hidup.",
    },
    {
      question: "Proses tumbuhan membuat makanan disebut?",
      answers: ["fotosintesis"],
      hint: "Memerlukan cahaya Matahari.",
    },
  ]),
  quiz("geografi", "Kuis Geografi", "🌍", 12, [
    {
      question: "Gunung tertinggi di dunia?",
      answers: ["everest", "gunung everest"],
      hint: "Berada di Himalaya.",
    },
    {
      question: "Samudra terluas di dunia?",
      answers: ["pasifik", "samudra pasifik"],
      hint: "Membentang antara Asia dan Amerika.",
    },
    {
      question: "Negara yang terkenal dengan Menara Eiffel?",
      answers: ["prancis", "france"],
      hint: "Ibu kotanya Paris.",
    },
  ]),
  quiz("sejarah", "Kuis Sejarah", "🏛️", 12, [
    {
      question: "Indonesia merdeka pada tahun?",
      answers: ["1945"],
      hint: "Dua digit terakhirnya 45.",
    },
    {
      question: "Siapa proklamator Indonesia bersama Mohammad Hatta?",
      answers: ["soekarno", "sukarno", "ir soekarno"],
      hint: "Presiden pertama Indonesia.",
    },
    {
      question: "Candi Buddha terbesar di Indonesia?",
      answers: ["borobudur", "candi borobudur"],
      hint: "Terletak di Magelang.",
    },
  ]),
  quiz("olahraga", "Kuis Olahraga", "⚽", 10, [
    {
      question: "Berapa pemain sepak bola tiap tim di lapangan?",
      answers: ["11", "sebelas"],
      hint: "Lebih dari sepuluh.",
    },
    {
      question: "Olahraga yang memakai raket dan kok?",
      answers: ["badminton", "bulu tangkis", "bulutangkis"],
      hint: "Sangat populer di Indonesia.",
    },
    {
      question: "Berapa poin lemparan bebas dalam basket?",
      answers: ["1", "satu"],
      hint: "Nilai paling kecil dalam basket.",
    },
  ]),
  quiz("film", "Kuis Film", "🎬", 10, [
    {
      question: "Siapa sahabat koboi Woody di Toy Story?",
      answers: ["buzz lightyear", "buzz"],
      hint: "Penjaga luar angkasa.",
    },
    {
      question: "Sekolah sihir Harry Potter?",
      answers: ["hogwarts"],
      hint: "Namanya berawalan H.",
    },
    {
      question: "Pahlawan super yang memakai palu Mjolnir?",
      answers: ["thor"],
      hint: "Dewa petir.",
    },
  ]),
  quiz("musik", "Kuis Musik", "🎵", 10, [
    {
      question: "Alat musik yang memiliki 88 tuts?",
      answers: ["piano"],
      hint: "Dimainkan dengan dua tangan.",
    },
    {
      question: "Alat musik tradisional Jawa Barat dari bambu?",
      answers: ["angklung"],
      hint: "Dimainkan dengan digoyangkan.",
    },
    {
      question: "Orang yang memimpin orkestra disebut?",
      answers: ["konduktor", "dirigen"],
      hint: "Mengatur tempo para pemain.",
    },
  ]),
  quiz("gaming", "Kuis Gaming", "🎮", 10, [
    {
      question: "Karakter tukang ledeng berkumis dari Nintendo?",
      answers: ["mario", "super mario"],
      hint: "Saudaranya bernama Luigi.",
    },
    {
      question: "Blok hijau yang meledak di Minecraft?",
      answers: ["creeper"],
      hint: "Mendesis sebelum meledak.",
    },
    {
      question: "Singkatan HP dalam game biasanya berarti?",
      answers: ["health points", "hit points", "health point", "hit point"],
      hint: "Menunjukkan sisa nyawa.",
    },
  ]),
  quiz("benar-salah", "Benar atau Salah", "✅", 8, [
    {
      question: "Matahari adalah sebuah bintang. Benar atau salah?",
      answers: ["benar"],
      hint: "Matahari menghasilkan cahaya sendiri.",
    },
    {
      question: "Kelelawar adalah burung. Benar atau salah?",
      answers: ["salah"],
      hint: "Kelelawar menyusui anaknya.",
    },
    {
      question: "Air membeku pada 0°C. Benar atau salah?",
      answers: ["benar"],
      hint: "Ini titik beku standar air.",
    },
  ]),
  quiz("logika", "Teka-teki Logika", "🧩", 15, [
    {
      question: "Semakin banyak diambil, semakin besar. Apakah itu?",
      answers: ["lubang"],
      hint: "Biasanya ada di tanah.",
    },
    {
      question: "Punya banyak gigi tetapi tidak bisa menggigit. Apakah itu?",
      answers: ["sisir"],
      hint: "Dipakai untuk rambut.",
    },
    {
      question: "Selalu naik tetapi tidak pernah turun. Apakah itu?",
      answers: ["umur", "usia"],
      hint: "Bertambah setiap ulang tahun.",
    },
  ]),
  quiz("siapa-aku", "Siapa Aku?", "🕵️", 12, [
    {
      question: "Aku merah, punya biji di luar, dan rasanya manis. Siapa aku?",
      answers: ["stroberi", "strawberry"],
      hint: "Buah kecil berbentuk hati.",
    },
    {
      question: "Aku punya jarum tetapi tidak menjahit. Siapa aku?",
      answers: ["jam", "jam dinding", "jam tangan"],
      hint: "Aku menunjukkan waktu.",
    },
    {
      question: "Aku memiliki halaman tetapi bukan rumah. Siapa aku?",
      answers: ["buku"],
      hint: "Aku bisa dibaca.",
    },
  ]),
  quiz("hewan", "Tebak Hewan", "🐾", 10, [
    {
      question: "Hewan tercepat di darat?",
      answers: ["cheetah", "citah"],
      hint: "Kucing besar berbintik.",
    },
    {
      question: "Mamalia terbesar di dunia?",
      answers: ["paus biru", "blue whale"],
      hint: "Hidup di laut.",
    },
    {
      question: "Hewan yang dapat mengubah warna kulit untuk berkamuflase?",
      answers: ["bunglon", "chameleon"],
      hint: "Reptil bermata unik.",
    },
  ]),
  quiz("kota", "Tebak Kota", "🏙️", 10, [
    {
      question: "Kota Indonesia yang dijuluki Kota Pahlawan?",
      answers: ["surabaya"],
      hint: "Kota terbesar di Jawa Timur.",
    },
    {
      question: "Kota dengan ikon Monas?",
      answers: ["jakarta"],
      hint: "Monas berada di kota ini.",
    },
    {
      question: "Kota yang terkenal dengan Malioboro?",
      answers: ["yogyakarta", "jogja", "jogjakarta"],
      hint: "Daerah istimewa di Pulau Jawa.",
    },
  ]),
  quiz("emoji", "Tebak Emoji", "😎", 10, [
    {
      question: "Tebak kata: 🌧️ + 🌈",
      answers: ["pelangi setelah hujan", "hujan pelangi", "pelangi"],
      hint: "Fenomena berwarna di langit.",
    },
    {
      question: "Tebak judul: 🦁 + 👑",
      answers: ["the lion king", "lion king", "raja singa"],
      hint: "Film animasi tentang Simba.",
    },
    {
      question: "Tebak benda: 📱 + 🔋",
      answers: ["charger", "pengisi daya", "cas hp"],
      hint: "Dipakai saat baterai habis.",
    },
  ]),
  quiz("tebak-kata", "Tebak Kata", "💡", 10, [
    {
      question: "Tempat meminjam dan membaca banyak buku?",
      answers: ["perpustakaan"],
      hint: "Biasanya ada di sekolah.",
    },
    {
      question: "Alat untuk melihat benda sangat kecil?",
      answers: ["mikroskop"],
      hint: "Sering dipakai di laboratorium.",
    },
    {
      question: "Kendaraan yang berjalan di atas rel?",
      answers: ["kereta", "kereta api"],
      hint: "Berhenti di stasiun.",
    },
  ]),
  quiz("anagram", "Anagram", "🔀", 12, [
    {
      question: "Susun huruf ini menjadi kata: TAKERE",
      answers: ["kereta"],
      hint: "Kendaraan di atas rel.",
    },
    {
      question: "Susun huruf ini menjadi kata: UKUB",
      answers: ["buku"],
      hint: "Punya banyak halaman.",
    },
    {
      question: "Susun huruf ini menjadi kata: NAGUB",
      answers: ["bunga"],
      hint: "Tumbuh dan sering harum.",
    },
  ]),
  quiz("sinonim", "Sinonim", "🔁", 10, [
    {
      question: "Sinonim kata 'cerdas'?",
      answers: ["pintar", "pandai"],
      hint: "Lawan katanya bodoh.",
    },
    {
      question: "Sinonim kata 'gembira'?",
      answers: ["senang", "bahagia"],
      hint: "Perasaan saat mendapat kabar baik.",
    },
    {
      question: "Sinonim kata 'indah'?",
      answers: ["cantik", "elok", "bagus"],
      hint: "Enak dipandang.",
    },
  ]),
  quiz("antonim", "Antonim", "↔️", 10, [
    {
      question: "Antonim kata 'tinggi'?",
      answers: ["rendah"],
      hint: "Dekat dengan permukaan tanah.",
    },
    {
      question: "Antonim kata 'cepat'?",
      answers: ["lambat", "pelan"],
      hint: "Tidak buru-buru.",
    },
    {
      question: "Antonim kata 'ramai'?",
      answers: ["sepi", "sunyi"],
      hint: "Sedikit orang.",
    },
  ]),
  quiz("kata-hilang", "Kata Hilang", "📝", 12, [
    {
      question: "Lengkapi: Rajin pangkal ___",
      answers: ["pandai"],
      hint: "Peribahasa tentang belajar.",
    },
    {
      question: "Lengkapi: Bersatu kita teguh, bercerai kita ___",
      answers: ["runtuh"],
      hint: "Lawan dari teguh.",
    },
    {
      question: "Lengkapi: Sedikit demi sedikit, lama-lama menjadi ___",
      answers: ["bukit"],
      hint: "Permukaan tanah yang tinggi.",
    },
  ]),
  custom("hangman", "Hangman", "🪢", 15, "hangman"),
  custom("tebak-angka", "Tebak Angka", "🔢", 15, "number"),
  custom("matematika", "Math Rush", "➗", 12, "math"),
  quiz("urutan-angka", "Urutan Angka", "📈", 15, [
    {
      question: "Angka berikutnya: 2, 4, 8, 16, ...?",
      answers: ["32"],
      hint: "Setiap angka dikali dua.",
    },
    {
      question: "Angka berikutnya: 1, 4, 9, 16, ...?",
      answers: ["25"],
      hint: "Ini urutan bilangan kuadrat.",
    },
    {
      question: "Angka berikutnya: 3, 6, 11, 18, ...?",
      answers: ["27"],
      hint: "Tambah 3, lalu 5, lalu 7.",
    },
  ]),
  quiz("angka-hilang", "Angka Hilang", "❓", 12, [
    {
      question: "Isi angka hilang: 5, 10, __, 20, 25",
      answers: ["15"],
      hint: "Kelipatan lima.",
    },
    {
      question: "Isi angka hilang: 2, 3, 5, __, 11",
      answers: ["7"],
      hint: "Deret bilangan prima.",
    },
    {
      question: "Isi angka hilang: 100, 90, __, 70",
      answers: ["80"],
      hint: "Berkurang sepuluh.",
    },
  ]),
  custom("kode-rahasia", "Kode Rahasia", "🔐", 20, "code"),
  custom("sambung-kata", "Sambung Kata", "🔗", 15, "word-chain"),
  custom("memori", "Tes Memori", "🧠", 18, "memory"),
  custom(
    "batu-gunting-kertas",
    "Batu Gunting Kertas",
    "✊",
    10,
    "rps",
  ),
  custom("suit-jawa", "Suit Jawa", "🐘", 10, "suit"),
  custom("arena-monster", "Arena Monster", "👾", 25, "battle"),
];

export function getGame(slug) {
  return GAMES.find((game) => game.slug === slug);
}
