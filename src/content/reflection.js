// [level, pernyataan "paling mungkin"]
const likelyRows = [
  [1, "Paling mungkin jadi orang pertama yang bangun saat acara keluarga."],
  [1, "Paling mungkin membuat semua orang tertawa di meja makan."],
  [1, "Paling mungkin menghabiskan makanan paling cepat."],
  [1, "Paling mungkin tersesat saat mencari alamat rumah saudara."],

  [2, "Paling mungkin membawa oleh-oleh untuk semua orang."],
  [2, "Paling mungkin jadi pemandu saat keluarga jalan-jalan."],
  [2, "Paling mungkin lupa membawa payung saat musim hujan."],
  [2, "Paling mungkin menyiapkan playlist untuk perjalanan."],

  [3, "Paling mungkin mengajak semua orang ikut bermain."],
  [3, "Paling mungkin punya koleksi foto keluarga terbanyak."],
  [3, "Paling mungkin menang lomba karaoke."],
  [3, "Paling mungkin tidur lebih lambat saat malam tahun baru."],

  [4, "Paling mungkin memasak hidangan andalan untuk acara kumpul."],
  [4, "Paling mungkin menjadi juru foto di setiap acara."],
  [4, "Paling mungkin mengingat tanggal ulang tahun semua orang."],
  [4, "Paling mungkin menceritakan lelucon lawas sampai semua hafal."],

  [5, "Paling mungkin jadi tempat curhat paling nyaman di keluarga."],
  [5, "Paling mungkin menyimpan barang kenangan paling lama."],
  [5, "Paling mungkin berani mencoba makanan baru."],
  [5, "Paling mungkin menyelesaikan permainan papan paling serius."],

  [6, "Paling mungkin membuat kejutan kecil untuk orang tersayang."],
  [6, "Paling mungkin telat datang karena terlalu lama bersiap."],
  [6, "Paling mungkin membantu tanpa diminta saat acara keluarga."],
  [6, "Paling mungkin punya bakat tersembunyi yang belum diketahui."],

  [7, "Paling mungkin menjadi penyemangat saat ada yang sedang sedih."],
  [7, "Paling mungkin mengajak keluarga berfoto bersama."],
  [7, "Paling mungkin punya cerita paling seru tentang masa kecil."],
  [7, "Paling mungkin mengubah acara biasa menjadi pesta kecil."],

  [8, "Paling mungkin melakukan hal kecil yang selalu diingat orang lain."],
  [8, "Paling mungkin sabar menghadapi antrean panjang."],
  [8, "Paling mungkin menangani masalah dengan tenang."],
  [8, "Paling mungkin memberi hadiah buatan sendiri."],

  [9, "Paling mungkin menjadi orang yang dicari saat butuh nasihat."],
  [9, "Paling mungkin menjaga tradisi keluarga tetap hidup."],
  [9, "Paling mungkin berani tampil di depan banyak orang."],
  [9, "Paling mungkin mengingat detail kecil dari cerita orang lain."],

  [10, "Paling mungkin membuat orang lain merasa diterima apa adanya."],
  [10, "Paling mungkin melakukan kebaikan tanpa ingin diketahui."],
  [10, "Paling mungkin menjadi alasan seseorang tersenyum hari ini."],
  [10, "Paling mungkin membawa perubahan baik untuk keluarga besar."],
];

export const MOST_LIKELY_PROMPTS = likelyRows.map(([level, text], index) => ({
  id: `ml-${String(index + 1).padStart(3, "0")}`,
  level,
  text,
}));

// [level, tema, petunjuk]
const hoaksRows = [
  [1, "Makanan Favorit di Rumah", "Tulis tentang makanan yang sering ada di rumah: dua fakta nyata, satu cerita karangan."],
  [1, "Kebiasaan Pagi", "Tulis kebiasaan pagi anggota keluarga atau tetangga; satu pernyataan harus dikarang."],
  [1, "Hewan Peliharaan", "Tulis tentang hewan yang dikenal di rumah; sisipkan satu karangan lucu."],

  [2, "Barang di Dalam Tas", "Tulis tentang barang yang biasa dibawa seseorang; buat satu isi tas fiktif."],
  [2, "Acara Televisi", "Tulis tentang tayangan atau film yang pernah ditonton; satu pernyataan harus rekaan."],
  [2, "Permainan Masa Kecil", "Tulis permainan yang pernah dimainkan; satu cerita boleh dilebih-lebihkan."],

  [3, "Tradisi Keluarga", "Tulis kebiasaan khas saat kumpul keluarga; satu pernyataan harus karangan."],
  [3, "Liburan Terakhir", "Tulis cerita perjalanan atau liburan; selipkan satu kejadian yang tidak terjadi."],
  [3, "Isi Lemari Dapur", "Tulis tentang isi dapur atau bumbu rahasia; satu pernyataan harus hoaks."],

  [4, "Makanan Khas Daerah", "Tulis tentang makanan daerah yang kamu tahu; dua fakta, satu karangan."],
  [4, "Kegiatan Akhir Pekan", "Tulis tentang rencana atau kebiasaan akhir pekan; satu harus dibuat-buat."],
  [4, "Alat Elektronik di Rumah", "Tulis tentang barang elektronik dan kegunaannya; satu pernyataan harus salah."],

  [5, "Cerita Sekolah", "Tulis tentang pengalaman sekolah atau guru; dua nyata, satu rekaan."],
  [5, "Olahraga Pilihan", "Tulis tentang olahraga atau kegiatan fisik; satu pernyataan harus dikarang."],
  [5, "Tetangga Kita", "Tulis tentang hal yang akrab di lingkungan rumah; satu cerita harus hoaks."],

  [6, "Pekerjaan Impian", "Tulis tentang cita-cita atau pekerjaan; selipkan satu pernyataan yang tidak benar."],
  [6, "Musik dan Lagu", "Tulis tentang lagu atau penyanyi favorit; dua fakta, satu karangan."],
  [6, "Tempat yang Pernah Dikunjungi", "Tulis tentang tempat yang pernah atau ingin dikunjungi; satu harus fiktif."],

  [7, "Kebiasaan Unik", "Tulis tentang kebiasaan kecil yang khas; satu pernyataan harus dibuat-buat."],
  [7, "Koleksi Pribadi", "Tulis tentang barang yang dikoleksi; satu pernyataan harus karangan."],
  [7, "Bahasa dan Kata Andalan", "Tulis tentang kata atau ungkapan khas keluarga; satu harus rekaan."],

  [8, "Sejarah Keluarga", "Tulis tentang cerita keluarga dari masa lalu; dua fakta, satu karangan."],
  [8, "Teknologi Sehari-hari", "Tulis fakta atau mitos tentang teknologi; satu pernyataan harus hoaks."],
  [8, "Rencana Sepuluh Tahun Lagi", "Tulis tentang rencana atau impian; satu pernyataan harus bercanda."],

  [9, "Mitos dan Kepercayaan", "Tulis tentang kebiasaan atau mitos yang pernah didengar; satu harus rekaan."],
  [9, "Perjalanan Paling Berkesan", "Tulis tentang perjalanan yang dikenang; satu detail harus dikarang."],
  [9, "Keahlian Tersembunyi", "Tulis tentang keahlian atau bakat; satu pernyataan harus hoaks."],

  [10, "Masa Depan Keluarga", "Tulis tentang impian atau acara keluarga di masa depan; satu harus rekaan."],
  [10, "Cerita di Balik Sebuah Foto", "Tulis tentang latar sebuah foto atau kenangan; dua nyata, satu karangan."],
  [10, "Dunia yang Tidak Mungkin", "Tulis aturan atau penemuan aneh; satu pernyataan harus benar-benar karangan."],
];

export const HOAKS_THEMES = hoaksRows.map(([level, title, hint], index) => ({
  id: `bh-${String(index + 1).padStart(3, "0")}`,
  level,
  title,
  hint,
}));

// [level, jenis, kalimat]
const sentenceRows = [
  [1, "Apresiasi", "Hal kecil yang membuatku senang hari ini adalah ___."],
  [1, "Apresiasi", "Seseorang yang membuat hariku lebih ringan adalah ___."],
  [1, "Refleksi", "Satu hal yang aku pelajari minggu ini adalah ___."],
  [1, "Apresiasi", "Aku berterima kasih untuk makanan favoritku, yaitu ___."],
  [1, "Refleksi", "Tempat paling nyaman untuk bersantai di rumah adalah ___."],

  [2, "Apresiasi", "Aku ingin berterima kasih kepada ___ karena ___."],
  [2, "Apresiasi", "Sesuatu yang sering dianggap biasa tetapi sangat kubutuhkan adalah ___."],
  [2, "Refleksi", "Saat aku merasa lelah, hal yang membantuku bangkit adalah ___."],
  [2, "Apresiasi", "Kenangan masa kecil yang selalu membuatku tersenyum adalah ___."],
  [2, "Refleksi", "Satu kebiasaan kecil yang ingin aku perbaiki adalah ___."],

  [3, "Apresiasi", "Kejutan menyenangkan yang pernah kuterima adalah ___."],
  [3, "Apresiasi", "Aku bersyukur pernah mengenal ___ karena ___."],
  [3, "Refleksi", "Hal yang membuatku bangga pada diriku tahun ini adalah ___."],
  [3, "Refleksi", "Pelajaran berharga yang kudapat dari kesalahan adalah ___."],
  [3, "Apresiasi", "Suara atau bau yang langsung mengingatkanku pada rumah adalah ___."],

  [4, "Apresiasi", "Orang yang selalu bisa membuatku tertawa saat sedih adalah ___."],
  [4, "Apresiasi", "Bantuan kecil yang pernah sangat berarti untukku adalah ___."],
  [4, "Refleksi", "Satu hal yang ingin aku syukuri tetapi jarang kusadari adalah ___."],
  [4, "Refleksi", "Aku ingin belajar lebih baik dalam hal ___."],
  [4, "Apresiasi", "Momen sederhana yang paling ingin kuulang bersama keluarga adalah ___."],

  [5, "Refleksi", "Nilai yang paling ingin kuwariskan kepada orang lain adalah ___."],
  [5, "Apresiasi", "Seseorang yang berjasa besar dalam hidupku adalah ___ karena ___."],
  [5, "Refleksi", "Hal yang ingin aku lepaskan agar hidup lebih ringan adalah ___."],
  [5, "Apresiasi", "Kebaikan yang pernah kulakukan tanpa disangka mendapat apresiasi adalah ___."],
  [5, "Refleksi", "Jika aku bisa mengirim pesan singkat ke diriku lima tahun lalu, isinya adalah ___."],

  [6, "Refleksi", "Hal yang dulu kutakuti, tetapi sekarang berhasil kuhadapi adalah ___."],
  [6, "Apresiasi", "Kenangan bersama keluarga yang paling ingin kujaga adalah ___."],
  [6, "Apresiasi", "Hal sederhana yang membuatku merasa dicintai adalah ___."],
  [6, "Refleksi", "Aku ingin menjadi pribadi yang lebih ___ untuk orang-orang di sekitarku."],
  [6, "Apresiasi", "Seseorang yang jarang kudengar ceritanya tetapi ingin kukenal lebih dekat adalah ___."],

  [7, "Refleksi", "Satu keputusan yang mengubah caraku memandang hidup adalah ___."],
  [7, "Apresiasi", "Maaf yang ingin kusampaikan kepada seseorang adalah ___."],
  [7, "Refleksi", "Hal yang membuatku bersemangat menjalani hari adalah ___."],
  [7, "Apresiasi", "Warisan terbaik yang kuterima dari keluargaku adalah ___."],
  [7, "Refleksi", "Aku ingin meluangkan lebih banyak waktu untuk ___ tahun ini."],

  [8, "Refleksi", "Saat aku merasa ragu, hal yang mengingatkanku untuk tetap melangkah adalah ___."],
  [8, "Apresiasi", "Orang yang selalu percaya padaku bahkan saat aku meragukan diri sendiri adalah ___."],
  [8, "Refleksi", "Batasan sehat yang sedang aku pelajari adalah ___."],
  [8, "Apresiasi", "Hal yang ingin kuucapkan terima kasih hari ini adalah ___."],
  [8, "Refleksi", "Aku ingin dikenal sebagai orang yang ___ oleh orang-orang terdekatku."],

  [9, "Refleksi", "Pengalaman yang membuatku tumbuh paling banyak adalah ___."],
  [9, "Apresiasi", "Hal yang paling kuhargai dari keluargaku adalah ___."],
  [9, "Refleksi", "Janji kepada diri sendiri yang ingin aku tepati adalah ___."],
  [9, "Apresiasi", "Keberanian yang pernah kutunjukkan adalah ___."],
  [9, "Refleksi", "Hal yang ingin kumaafkan pada diriku adalah ___."],

  [10, "Refleksi", "Makna rumah bagiku sekarang adalah ___."],
  [10, "Apresiasi", "Hal terbaik yang pernah kupelajari dari orang yang kucintai adalah ___."],
  [10, "Refleksi", "Satu hal yang ingin kulakukan agar hidupku lebih bermakna adalah ___."],
  [10, "Apresiasi", "Aku bersyukur pernah melalui ___ karena ___."],
  [10, "Refleksi", "Pesan yang ingin kutinggalkan untuk keluargaku adalah ___."],
];

export const SENTENCE_STARTERS = sentenceRows.map(([level, type, text], index) => ({
  id: `lk-${String(index + 1).padStart(3, "0")}`,
  level,
  type,
  text,
}));
