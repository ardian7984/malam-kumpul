export const AGE_OPTIONS = [
  { id: "anak", label: "Anak 5–8", maxAge: 8 },
  { id: "remaja", label: "Remaja 9–14", maxAge: 14 },
  { id: "semua", label: "Semua usia", maxAge: 99 },
  { id: "dewasa", label: "Dewasa 15+", maxAge: 99 },
];

export const TIME_OPTIONS = [5, 10, 15, 30, 45, 60, 90];

export const GAME_CATEGORIES = [
  { id: "kata", title: "Kata & Aksi" },
  { id: "cerita", title: "Tanya & Cerita" },
  { id: "refleksi", title: "Refleksi & Kenangan" },
  { id: "audio", title: "Audio, Visual & A–Z" },
  { id: "rumah", title: "Barang Rumah Tangga" },
  { id: "papan", title: "Papan & Pengamatan" },
];

export const GAME_DEFS = [
  {
    id: "heads-up",
    title: "HP di Dahi",
    category: "kata",
    icon: "phone",
    tone: "",
    tagline: "Tebak kata besar dengan sentuhan atau gerakan HP.",
    description:
      "Satu pemain memegang HP menghadap ke luar. Pemain lain memberi petunjuk tanpa menyebut katanya. Miringkan HP atau ketuk sisi layar untuk menjawab.",
    steps: [
      "Pegang HP di dahi atau di depan dada, layar menghadap pemain lain.",
      "Miringkan ke bawah atau ketuk kanan untuk BENAR, miringkan ke atas atau ketuk kiri untuk LEWAT.",
      "Kumpulkan poin sebanyak mungkin sebelum waktu habis.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 8,
    duration: 5,
    durationLabel: "±5 menit",
    maxLevel: 10,
  },
  {
    id: "tebak-kata",
    title: "Tebak Kata",
    category: "kata",
    icon: "message",
    tone: "blue",
    tagline: "Peragakan atau jelaskan frasa sebelum waktu habis.",
    description:
      "Pemain yang memegang HP melihat frasa lalu memperagakan atau menjelaskannya tanpa menyebut kata yang tertera. Tim menebak dan menekan jawaban.",
    steps: [
      "Satu pemain melihat layar dan tidak menunjukkan isinya kepada tim.",
      "Peragakan, jelaskan, atau gambarkan frasa di layar tanpa menyebut katanya.",
      "Tekan BENAR bila tim berhasil menebak, atau LEWAT untuk lanjut.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 6,
    duration: 5,
    durationLabel: "±5 menit",
    maxLevel: 10,
  },
  {
    id: "twenty-questions",
    title: "20 Pertanyaan",
    category: "cerita",
    icon: "help",
    tone: "violet",
    tagline: "Tebak rahasia dengan paling banyak 20 pertanyaan ya–tidak.",
    description:
      "Aplikasi memilih benda, tokoh, atau tempat secara rahasia. Satu pemain menjadi penjaga rahasia; pemain lain bergiliran bertanya dan hanya boleh mendapat jawaban ya atau tidak.",
    steps: [
      "Tunjuk satu penjaga rahasia yang memegang HP.",
      "Penjaga melihat rahasia sambil pemain lain bertanya ya–tidak.",
      "Catat jawaban Ya atau Tidak. Sisa pertanyaan habis berarti penebak kalah.",
    ],
    minPlayers: 2,
    maxPlayers: 10,
    minAge: 6,
    duration: 8,
    durationLabel: "±8 menit",
    maxLevel: 10,
  },
  {
    id: "story-chain",
    title: "Sambung Cerita",
    category: "cerita",
    icon: "story",
    tone: "coral",
    tagline: "Lanjutkan cerita dengan satu kata tantangan setiap giliran.",
    description:
      "Aplikasi memberi satu tema cerita dan satu kata tantangan untuk setiap pemain. Lanjutkan cerita dalam batas waktu, lalu giliran berpindah.",
    steps: [
      "Baca tema cerita bersama sebelum giliran pertama.",
      "Pemain aktif melanjutkan cerita dan memasukkan kata tantangan sebelum waktu habis.",
      "Tekan giliran berikutnya dan oper HP ke pemain di sebelahnya.",
    ],
    minPlayers: 2,
    maxPlayers: 10,
    minAge: 5,
    duration: 8,
    durationLabel: "±8 menit",
    maxLevel: 10,
  },
  {
    id: "bingo",
    title: "Bingo Malam Tahun Baru",
    category: "papan",
    icon: "bingo",
    tone: "green",
    tagline: "Centang kejadian seru sampai membentuk satu garis Bingo.",
    description:
      "Setiap kartu berisi kejadian khas kumpul keluarga. Centang kotak saat kejadian itu benar-benar terjadi, lalu aplikasi mendeteksi garis Bingo secara otomatis.",
    steps: [
      "Pilih level: 3×3 untuk suasana santai, 4×4 untuk tantangan lebih panjang.",
      "Centang kotak setiap kali kejadian di dalamnya terlihat di sekitar meja.",
      "Tiga kotak penuh (3×3) atau empat kotak penuh (4×4) dalam satu baris, kolom, atau diagonal berarti BINGO!",
    ],
    minPlayers: 2,
    maxPlayers: 20,
    minAge: 5,
    duration: 12,
    durationLabel: "±12 menit",
    maxLevel: 10,
  },
  {
    id: "tebak-suara",
    title: "Tebak Suara",
    category: "rumah",
    icon: "speaker",
    tone: "blue",
    tagline: "Dengarkan efek suara bawaan, lalu tebak sumbernya.",
    description:
      "Pustaka efek suara rumah tangga diputar langsung dari perangkat. Mainkan mode acak atau pilih suara sendiri; host dapat melihat jawaban rahasia saat pemain lain menebak.",
    steps: [
      "Pilih level, durasi, lalu mode acak atau pilih sendiri dari pustaka.",
      "Putar suara untuk pemain yang tidak melihat layar. Host boleh membuka jawaban rahasia.",
      "Tekan Benar atau Lewat, lalu lanjut ke suara berikutnya sampai waktu habis.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 5,
    duration: 8,
    durationLabel: "±8 menit",
    maxLevel: 10,
  },
  {
    id: "tebak-rasa-aroma",
    title: "Tebak Rasa & Aroma",
    category: "rumah",
    icon: "aroma",
    tone: "coral",
    tagline: "Checklist bahan aman, giliran peserta diacak, lalu tebak rasa atau aroma.",
    description:
      "Aplikasi memberi kartu rasa atau aroma beserta checklist persiapan yang aman. Urutan peserta diacak dan setiap giliran memiliki timer serta papan skor.",
    steps: [
      "Siapkan bahan sesuai checklist; cek alergi, gunakan porsi kecil, dan sediakan air putih.",
      "Acak urutan peserta, lalu peserta mencicipi atau mencium dengan mata tertutup.",
      "Catat Benar atau Belum tepat sebelum waktu giliran habis; skor tertinggi menang.",
    ],
    minPlayers: 2,
    maxPlayers: 10,
    minAge: 6,
    duration: 12,
    durationLabel: "±12 menit",
    maxLevel: 10,
  },
  {
    id: "susun-menara",
    title: "Susun Menara",
    category: "rumah",
    icon: "tower",
    tone: "",
    tagline: "Balapan menyusun gelas atau balok dalam hitung mundur 30 detik.",
    description:
      "Setiap tim mendapat kartu tantangan menara dan satu kesempatan 30 detik. Stopwatch mencatat waktu selesai; bunyi peringatan berbunyi pada lima detik terakhir.",
    steps: [
      "Siapkan gelas plastik atau balok ringan. Jangan gunakan gelas kaca.",
      "Setiap tim menyusun sesuai kartu tantangan dalam hitung mundur 30 detik.",
      "Tekan Menara selesai saat selesai; tim tercepat menjadi pemenang.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 5,
    duration: 10,
    durationLabel: "±10 menit",
    maxLevel: 10,
  },
  {
    id: "estafet-sendok",
    title: "Estafet Sendok",
    category: "rumah",
    icon: "spoon",
    tone: "violet",
    tagline: "Pindahkan kelereng dengan sendok; catat waktu tercepat setiap tim.",
    description:
      "Setiap tim menjalankan lintasan dari kartu tantangan sambil membawa kelereng atau bola kertas di atas sendok. Stopwatch mencatat waktu dan rekor tercepat tersimpan di perangkat.",
    steps: [
      "Siapkan sendok, kelereng atau bola kertas, mangkuk, dan kursi sesuai tantangan.",
      "Setiap tim mendapat satu kesempatan; timer berjalan saat tombol Mulai ditekan.",
      "Tekan Selesai setelah kelereng masuk; waktu tercepat tercatat sebagai rekor.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 5,
    duration: 10,
    durationLabel: "±10 menit",
    maxLevel: 10,
  },
  {
    id: "tebak-harga-berat",
    title: "Tebak Harga & Berat",
    category: "rumah",
    icon: "price",
    tone: "green",
    tagline: "Host menyimpan nilai rahasia, peserta menebak, aplikasi mencari yang terdekat.",
    description:
      "Host memasukkan harga atau berat asli tanpa diperlihatkan. Setiap peserta mengirim tebakan dalam 30 detik; aplikasi membuka rahasia dan mengurutkan pemenang dari selisih terkecil.",
    steps: [
      "Host memilih kartu barang lalu memasukkan harga atau berat asli secara rahasia.",
      "Setiap peserta memasukkan tebakannya sebelum timer 30 detik habis.",
      "Aplikasi membuka nilai asli dan menentukan pemenang dengan selisih terdekat.",
    ],
    minPlayers: 2,
    maxPlayers: 10,
    minAge: 8,
    duration: 10,
    durationLabel: "±10 menit",
    maxLevel: 10,
  },
  {
    id: "bola-kertas",
    title: "Bola Kertas ke Keranjang",
    category: "rumah",
    icon: "basket",
    tone: "coral",
    tagline: "Lempar dari garis 1, 2, atau 3 meter dan kumpulkan poin.",
    description:
      "Pemain bergiliran melempar bola kertas ke keranjang dari tiga garis jarak. Papan skor memberi 1 poin dari 1 meter, 2 poin dari 2 meter, dan 3 poin dari 3 meter.",
    steps: [
      "Siapkan bola kertas, keranjang, dan tiga garis jarak 1 meter, 2 meter, serta 3 meter.",
      "Setiap pemain mendapat giliran 30 detik dan jumlah lemparan sesuai kartu tantangan.",
      "Catat setiap lemparan: 1 m = 1 poin, 2 m = 2 poin, 3 m = 3 poin; meleset = 0 poin.",
    ],
    minPlayers: 2,
    maxPlayers: 10,
    minAge: 5,
    duration: 10,
    durationLabel: "±10 menit",
    maxLevel: 10,
  },
  {
    id: "siapa-paling",
    title: "Kuis Siapa yang Paling",
    category: "refleksi",
    icon: "crown",
    tone: "violet",
    tagline: "Voting cepat atau mode pass-the-phone untuk memilih yang paling mungkin.",
    description:
      "Aplikasi membacakan satu pernyataan “paling mungkin” untuk setiap putaran. Keluarga memilih lewat voting cepat dengan angkat tangan atau mode pass-the-phone dengan mengoper HP secara rahasia, lalu melihat siapa yang paling banyak dipilih.",
    steps: [
      "Pilih level dan masukkan nama peserta; pilih mode voting cepat atau pass-the-phone (oper HP).",
      "Bacakan pernyataan. Pada mode cepat, ketuk nama untuk setiap suara yang terangkat; pada mode pass-the-phone, pemain memilih bergiliran.",
      "Lihat hasil voting, lalu lanjut ke pernyataan berikutnya yang belum pernah muncul.",
    ],
    minPlayers: 2,
    maxPlayers: 10,
    minAge: 6,
    duration: 8,
    durationLabel: "±8 menit",
    maxLevel: 10,
  },
  {
    id: "tebak-foto-jadul",
    title: "Tebak Foto Jadul",
    category: "refleksi",
    icon: "photo",
    tone: "coral",
    tagline: "Pilih foto dari galeri, buka blur bertahap, lalu tebak tahunnya.",
    description:
      "Pilih foto kenangan dari galeri perangkat dan simpan tahun aslinya sebagai rahasia. Foto tampil buram lalu terbuka bertahap; penebak memasukkan tahun, dan aplikasi mencari yang paling dekat. Foto tidak pernah diunggah.",
    steps: [
      "Pilih foto dari galeri, isi tahun asli secara rahasia, dan tentukan jumlah penebak.",
      "Buka foto sedikit demi sedikit sesuai level, lalu mulai menebak; setiap pemain memasukkan satu tahun.",
      "Lihat tahun asli, foto yang sudah jelas, dan penebak dengan selisih terdekat.",
    ],
    minPlayers: 2,
    maxPlayers: 10,
    minAge: 6,
    duration: 12,
    durationLabel: "±12 menit",
    maxLevel: 10,
  },
  {
    id: "benar-hoaks",
    title: "Benar atau Hoaks",
    category: "refleksi",
    icon: "scale",
    tone: "green",
    tagline: "Tulis dua fakta dan satu karangan, lalu acak urutannya.",
    description:
      "Setiap putaran memberi satu tema. Seorang pemain menulis dua fakta dan satu karangan, aplikasi mengacak urutan ketiganya, lalu pemain lain menebak pernyataan mana yang hoaks.",
    steps: [
      "Pilih level, lalu satu pemain mengisi formulir dua fakta benar dan satu karangan tanpa memperlihatkan layar.",
      "Aplikasi mengacak urutan ketiga pernyataan menjadi A, B, dan C.",
      "Pemain lain berdiskusi dan mengetuk pernyataan yang dianggap hoaks; aplikasi membuka jawabannya.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 7,
    duration: 10,
    durationLabel: "±10 menit",
    maxLevel: 10,
  },
  {
    id: "lengkapi-kalimat",
    title: "Lengkapi Kalimat",
    category: "refleksi",
    icon: "quote",
    tone: "",
    tagline: "Lengkapi kalimat apresiasi dan refleksi untuk dibacakan bergiliran.",
    description:
      "Bank kalimat berisi pembuka apresiasi dan refleksi yang berbeda setiap putaran. Bacakan kalimat, lalu lengkapi dengan jawaban jujur, hangat, atau lucu.",
    steps: [
      "Pilih level untuk menentukan kedalaman kalimat yang muncul.",
      "Bacakan kalimat pembuka, lalu lengkapi dengan jawabanmu sendiri tanpa terburu-buru.",
      "Tekan Kalimat berikutnya untuk mengambil kalimat baru yang belum pernah muncul.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 6,
    duration: 8,
    durationLabel: "±8 menit",
    maxLevel: 10,
  },
  {
    id: "tebak-intro-lagu",
    title: "Tebak Intro Lagu",
    category: "audio",
    icon: "music",
    tone: "blue",
    tagline: "Dengarkan klip intro pendek dari nada bawaan atau audio lokal, lalu tebak judulnya.",
    description:
      "Putar potongan intro pendek dari melodi tradisional dan klasik bebas hak cipta atau dari berkas audio lokal di perangkat. Volume dapat diatur dan status klip selalu terlihat.",
    steps: [
      "Pilih level, volume, dan sumber klip: nada bawaan bebas hak cipta atau audio lokal.",
      "Tekan Putar klip untuk memperdengarkan potongan intro pendek; pemain menebak judul lagunya.",
      "Tekan Tampilkan jawaban setelah ada tebakan, lalu lanjut ke lagu berikutnya.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 6,
    duration: 8,
    durationLabel: "±8 menit",
    maxLevel: 10,
  },
  {
    id: "zoom-foto",
    title: "Zoom-In Foto",
    category: "audio",
    icon: "zoom",
    tone: "coral",
    tagline: "Foto dimulai dari potongan 10 persen, lalu terbuka lewat slider atau timer.",
    description:
      "Pilih foto dari galeri perangkat. Aplikasi menampilkan potongan awal 10% dari foto, lalu membukanya bertahap dengan slider atau timer otomatis. Level mengatur kecepatan timer; foto tetap di perangkat.",
    steps: [
      "Pilih level dan foto dari galeri perangkat.",
      "Gunakan slider untuk membuka foto sendiri atau tekan tombol timer agar foto terbuka otomatis.",
      "Tebak isi foto saat gambarnya mulai terlihat; pilih foto lain untuk bermain lagi.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 5,
    duration: 8,
    durationLabel: "±8 menit",
    maxLevel: 10,
  },
  {
    id: "a-z-kategori",
    title: "A–Z Kategori",
    category: "audio",
    icon: "alphabet",
    tone: "green",
    tagline: "Huruf dan tema tidak berulang; sebutkan jawaban yang diawali huruf itu.",
    description:
      "Aplikasi menarik satu huruf A–Z dan satu tema. Dalam satu siklus 26 putaran, huruf maupun tema tidak berulang. Level memprioritaskan tema yang sesuai; pemain menyebutkan jawaban yang diawali huruf tersebut.",
    steps: [
      "Pilih level, lalu tekan Mulai A–Z Kategori.",
      "Sebutkan satu jawaban yang diawali huruf yang tampil dan sesuai tema.",
      "Tekan Sudah dijawab atau Lewati, lalu lanjut ke tantangan berikutnya.",
    ],
    minPlayers: 2,
    maxPlayers: 12,
    minAge: 6,
    duration: 8,
    durationLabel: "±8 menit",
    maxLevel: 10,
  },
  {
    id: "freeze-dance",
    title: "Jangan Ketawa / Freeze Dance",
    category: "audio",
    icon: "dance",
    tone: "violet",
    tagline: "Musik pendek berhenti acak 5–20 detik; menari lalu membeku atau tahan ketawa.",
    description:
      "Pilih Freeze Dance atau Jangan Ketawa. Musik pendek bawaan bebas hak cipta berputar lalu berhenti mendadak pada waktu acak 5–20 detik. Level memilih gaya musik, volume dapat diatur, dan status permainan selalu terlihat.",
    steps: [
      "Pilih level, mode Freeze Dance atau Jangan Ketawa, dan volume musik.",
      "Tekan Putar musik; semua menari atau berusaha tidak tertawa selama musik berputar.",
      "Saat musik berhenti acak, semua membeku atau menahan ketawa; tekan Ronde berikutnya untuk lanjut.",
    ],
    minPlayers: 2,
    maxPlayers: 20,
    minAge: 5,
    duration: 8,
    durationLabel: "±8 menit",
    maxLevel: 10,
  },
];

export function getGame(id) {
  return GAME_DEFS.find((game) => game.id === id) || null;
}

export function recommendGames({ players, ageId, minutes }) {
  const age = AGE_OPTIONS.find((item) => item.id === ageId) || AGE_OPTIONS[2];
  const count = Math.max(2, Math.min(20, Number(players) || 2));
  const time = Math.max(5, Number(minutes) || 15);
  const targetLength = Math.min(time, 15);

  return GAME_DEFS.map((game) => {
    const playersFit = count >= game.minPlayers && count <= game.maxPlayers;
    const ageFit = game.minAge <= age.maxAge;
    const timeFit = game.duration <= time;

    let score = 0;
    if (playersFit) score += 42;
    else score -= Math.min(28, Math.abs(count - Math.min(Math.max(count, game.minPlayers), game.maxPlayers)) * 4);

    if (ageFit) score += 28;
    else score -= 35;

    if (timeFit) score += 24 - Math.abs(game.duration - targetLength) * 1.2;
    else score -= 24 + (game.duration - time) * 2.5;

    return {
      game,
      score,
      playersFit,
      ageFit,
      timeFit,
      reason: `${count} pemain · ${age.label} · ${game.durationLabel}`,
    };
  })
    .filter((entry) => entry.playersFit && entry.ageFit && entry.timeFit)
    .sort((a, b) => b.score - a.score || a.game.title.localeCompare(b.game.title, "id-ID"));
}

export function availableGameCountText() {
  return `${GAME_DEFS.length} permainan siap dimainkan offline`;
}
