// [level, indra, judul, bahan/stasiun, catatan]
const tasteRows = [
  [1, "Rasa", "Tiga Rasa Dasar", ["Cangkir A: air matang + sedikit gula", "Cangkir B: air matang + sedikit garam", "Cangkir C: air matang + perasan jeruk nipis"], "Aduk sampai larut; beri label A–C di bawah cangkir."],
  [1, "Aroma", "Aroma Dapur Pertama", ["Wadah A: irisan jeruk nipis", "Wadah B: kopi bubuk", "Wadah C: kayu manis"], "Tutup wadah sebelum peserta mencium agar aroma tidak tercampur."],
  [1, "Rasa", "Buah Manis", ["Potongan kecil pisang", "Potongan kecil melon", "Potongan kecil semangka"], "Kupas dan potong kecil; pastikan buah segar."],
  [1, "Aroma", "Rempah Hangat", ["Wadah A: kayu manis", "Wadah B: cengkeh", "Wadah C: sedikit jahe iris"], "Gunakan wadah terpisah dan tangan bersih."],

  [2, "Rasa", "Manis dan Asam", ["Cangkir A: air madu", "Cangkir B: air jeruk nipis", "Cangkir C: air gula aren"], "Gunakan porsi kecil dan beri label A–C."],
  [2, "Aroma", "Daun Segar", ["Wadah A: daun kemangi", "Wadah B: daun jeruk", "Wadah C: daun pandan"], "Robek sedikit daun sebelum didiamkan."],
  [2, "Rasa", "Buah Asam-Manis", ["Potongan nanas", "Potongan jambu biji", "Potongan jeruk manis"], "Pastikan buah sudah dicuci dan matang."],
  [2, "Aroma", "Bawang di Dapur", ["Wadah A: irisan bawang merah", "Wadah B: irisan bawang putih", "Wadah C: daun bawang iris"], "Tidak perlu dimakan; cukup untuk aroma."],

  [3, "Rasa", "Tiga Minuman", ["Cangkir A: teh tawar", "Cangkir B: kopi tanpa gula", "Cangkir C: air jahe hangat"], "Sajikan dingin atau hangat dalam porsi kecil; beri label."],
  [3, "Aroma", "Teh dan Rempah", ["Wadah A: teh celup kering", "Wadah B: kayu manis", "Wadah C: kapulaga"], "Gunakan wadah tertutup agar aroma tetap kuat."],
  [3, "Rasa", "Sayur Mentah Aman", ["Potongan mentimun", "Potongan wortel", "Potongan tomat"], "Cuci bersih sayur sebelum dipotong."],
  [3, "Aroma", "Jeruk dan Daun", ["Wadah A: kulit jeruk", "Wadah B: daun jeruk", "Wadah C: serai iris"], "Pisahkan setiap bahan dalam wadah kecil."],

  [4, "Rasa", "Asam Segar", ["Cangkir A: air asam jawa", "Cangkir B: air jeruk nipis", "Cangkir C: air tomat"], "Gunakan sedikit saja; jangan tambah gula."],
  [4, "Aroma", "Rempah Utuh", ["Wadah A: merica utuh", "Wadah B: ketumbar", "Wadah C: kemiri"], "Jangan dimakan; hanya untuk aroma."],
  [4, "Rasa", "Manis Alami", ["Potongan kurma", "Potongan gula merah", "Potongan apel"], "Buang biji kurma dan potong kecil."],
  [4, "Aroma", "Wangi Daun", ["Wadah A: daun salam", "Wadah B: daun pandan", "Wadah C: daun mint"], "Remas pelan daun sebelum peserta mencium."],

  [5, "Rasa", "Kaldu Ringan", ["Cangkir A: air rebusan wortel", "Cangkir B: air rebusan jamur", "Cangkir C: kaldu ayam tawar"], "Saring kuah dan dinginkan sebelum dicoba."],
  [5, "Aroma", "Roti dan Kopi", ["Wadah A: roti tawar panggang", "Wadah B: kopi bubuk", "Wadah C: vanili"], "Potong roti kecil dan gunakan wadah terpisah."],
  [5, "Rasa", "Buah Tropis", ["Potongan mangga", "Potongan pepaya", "Potongan nanas"], "Gunakan buah matang dan potongan kecil."],
  [5, "Aroma", "Rempah Kering", ["Wadah A: ketumbar bubuk", "Wadah B: merica bubuk", "Wadah C: kayu manis bubuk"], "Letakkan sedikit bubuk di atas sendok atau wadah kecil."],

  [6, "Rasa", "Gurih Alami", ["Cangkir A: air rebusan jamur", "Cangkir B: air rebusan jagung", "Cangkir C: kaldu ayam tawar"], "Saring kuah dan sajikan hangat dalam jumlah kecil."],
  [6, "Aroma", "Kulit Jeruk Wangi", ["Wadah A: kulit jeruk lemon", "Wadah B: kulit jeruk nipis", "Wadah C: kulit jeruk manis"], "Gosok pelan kulit jeruk sebelum diletakkan di wadah."],
  [6, "Rasa", "Manis dan Asam Kembali", ["Cangkir A: air madu", "Cangkir B: air asam jawa", "Cangkir C: air lemon"], "Beri label; jangan beri tahu isi cangkir kepada peserta."],
  [6, "Aroma", "Rempah Manis", ["Wadah A: pala bubuk", "Wadah B: kayu manis bubuk", "Wadah C: cengkeh bubuk"], "Gunakan takaran sangat sedikit untuk aroma."],

  [7, "Rasa", "Rempah Hangat Diseduh", ["Cangkir A: air jahe", "Cangkir B: air kayu manis", "Cangkir C: air cengkeh"], "Seduh dengan air matang, saring, lalu sajikan hangat."],
  [7, "Aroma", "Herbal Segar", ["Wadah A: daun mint", "Wadah B: daun kemangi", "Wadah C: daun salam"], "Gunakan daun yang sudah dicuci dan dikeringkan."],
  [7, "Rasa", "Garam, Gula, Kaldu", ["Cangkir A: air garam", "Cangkir B: air gula", "Cangkir C: kaldu ayam tawar"], "Aduk rata dan beri label A–C."],
  [7, "Aroma", "Aroma Buah Potong", ["Wadah A: potongan apel", "Wadah B: potongan pir", "Wadah C: potongan jeruk"], "Tutup wadah agar aroma buah tidak hilang."],

  [8, "Rasa", "Bunga dan Buah", ["Cangkir A: air rendaman pandan", "Cangkir B: air rendaman kayu manis", "Cangkir C: air lemon"], "Saring rendaman sebelum diberikan."],
  [8, "Aroma", "Bumbu Dapur Utuh", ["Wadah A: jahe iris", "Wadah B: lengkuas iris", "Wadah C: bawang putih geprek"], "Gunakan wadah berbeda untuk tiap bahan."],
  [8, "Rasa", "Bumbu Halus Aman", ["Cangkir A: air rebusan kunyit", "Cangkir B: air rebusan jahe", "Cangkir C: air rebusan serai"], "Saring air rebusan dan dinginkan."],
  [8, "Aroma", "Rempah Manis Utuh", ["Wadah A: kayu manis", "Wadah B: cengkeh", "Wadah C: pala"], "Cukup letakkan bahan utuh di wadah kecil."],

  [9, "Rasa", "Kuah Bening", ["Cangkir A: kuah sayur bening", "Cangkir B: kuah sop tawar", "Cangkir C: kuah bakso tanpa bakso"], "Saring dan sajikan hangat dalam porsi kecil."],
  [9, "Aroma", "Aroma Masakan", ["Wadah A: nasi hangat", "Wadah B: jagung rebus", "Wadah C: kentang rebus"], "Biarkan sedikit hangat agar aroma keluar."],
  [9, "Rasa", "Rasa Berempah", ["Cangkir A: air rebusan daun jeruk", "Cangkir B: air rebusan kunyit", "Cangkir C: air rebusan serai"], "Gunakan air matang dan saring sebelum dicoba."],
  [9, "Aroma", "Aroma Pasar", ["Wadah A: lengkuas", "Wadah B: serai", "Wadah C: daun pandan"], "Geprek ringan bahan sebelum diletakkan di wadah."],

  [10, "Rasa", "Rasa Tersembunyi", ["Cangkir A: air madu + sedikit garam", "Cangkir B: air jeruk + madu", "Cangkir C: teh tawar + jahe"], "Beri label A–C; aduk rata dan gunakan porsi kecil."],
  [10, "Aroma", "Aroma Campuran", ["Wadah A: kopi + kayu manis", "Wadah B: teh + daun mint", "Wadah C: jeruk + cengkeh"], "Siapkan dalam wadah tertutup agar aroma tidak bercampur."],
  [10, "Rasa", "Kaldu Dapur Lengkap", ["Cangkir A: kaldu jamur tawar", "Cangkir B: kaldu ayam tawar", "Cangkir C: kaldu sayur tawar"], "Saring kuah dan sajikan dalam porsi kecil."],
  [10, "Aroma", "Aroma Akhir", ["Wadah A: cokelat bubuk", "Wadah B: kopi bubuk", "Wadah C: vanili"], "Letakkan sedikit bubuk di wadah terpisah."],
];

export const TASTE_AROMA_ITEMS = tasteRows.map(([level, sense, title, items, note], index) => ({
  id: `ta-${String(index + 1).padStart(3, "0")}`,
  level,
  sense,
  title,
  items,
  note,
}));

// [level, judul, aturan]
const towerRows = [
  [1, "Piramida Enam Gelas", "Susun 3 gelas di dasar, 2 di tengah, dan 1 di puncak."],
  [1, "Menara Balok Pertama", "Susun 6 balok atau buku kecil menjadi satu menara tegak."],
  [1, "Empat Gelas Dua Warna", "Susun 4 gelas menjadi dua lapis; warna sama berdampingan."],

  [2, "Piramida Sepuluh Gelas", "Susun 4 gelas di dasar, lalu 3, 2, dan 1 di puncak."],
  [2, "Balok Satu Tangan", "Susun 6 balok atau buku kecil hanya dengan satu tangan."],
  [2, "Enam Buku Urut Ukuran", "Susun 6 buku dari yang terbesar di bawah ke terkecil di atas."],

  [3, "Piramida Sepuluh Satu Tangan", "Susun piramida 4-3-2-1 hanya dengan satu tangan."],
  [3, "Warna Bergantian", "Susun 8 gelas dua warna dengan pola berselang-seling."],
  [3, "Tujuh Buku Zig-Zag", "Susun 7 buku kecil dengan posisi bergantian miring ke kiri dan kanan."],

  [4, "Piramida Tanpa Suara", "Susun piramida 6 gelas tanpa bicara; gunakan gestur kepada tim."],
  [4, "Delapan Balok Bergantian", "Dua anggota tim bergantian meletakkan balok; total 8 balok."],
  [4, "Warna Bergantian Satu Tangan", "Susun 8 gelas dua warna berselang-seling dengan satu tangan."],

  [5, "Piramida Sepuluh Tanpa Suara", "Susun piramida 10 gelas tanpa ada yang berbicara."],
  [5, "Enam Gelas dengan Pemandu", "Penyusun menutup mata; teman memberi panduan suara untuk 6 gelas."],
  [5, "Delapan Gelas Tangan Nondominan", "Susun 8 gelas dua warna dengan tangan nondominan."],

  [6, "Piramida Sepuluh Nondominan", "Susun piramida 4-3-2-1 dengan tangan nondominan."],
  [6, "Delapan Balok Tanpa Suara", "Susun 8 balok tanpa bicara, hanya dengan gestur."],
  [6, "Piramida Dua Pembangun", "Dua anggota tim bergantian meletakkan gelas untuk piramida 6 gelas."],

  [7, "Piramida Sepuluh dengan Pemandu", "Penyusun menutup mata dan menyusun piramida 10 gelas dengan panduan suara teman."],
  [7, "Delapan Gelas Tanpa Suara", "Susun 8 gelas dua warna berselang-seling tanpa bicara."],
  [7, "Delapan Balok Satu Tangan", "Susun 8 balok atau buku kecil hanya dengan satu tangan."],

  [8, "Piramida Nondominan Tanpa Suara", "Susun piramida 10 gelas dengan tangan nondominan tanpa bicara."],
  [8, "Delapan Balok dengan Pemandu", "Penyusun menutup mata; teman memandu penyusunan 8 balok dengan suara."],
  [8, "Delapan Gelas Bergantian Tanpa Suara", "Dua anggota bergantian menyusun 8 gelas dua warna tanpa bicara."],

  [9, "Piramida Sepuluh Pemandu Suara", "Penyusun menutup mata dan menyusun piramida 4-3-2-1 dengan panduan teman."],
  [9, "Delapan Balok Nondominan Tanpa Suara", "Susun 8 balok dengan tangan nondominan tanpa bicara."],
  [9, "Delapan Gelas Bergantian Satu Tangan", "Dua anggota bergantian menyusun 8 gelas; setiap orang hanya memakai satu tangan."],

  [10, "Piramida Dua Tangan", "Susun piramida 10 gelas; setiap gelas diangkat dengan kedua tangan sekaligus."],
  [10, "Delapan Balok Pemandu", "Penyusun menutup mata; teman memandu 8 balok hanya dengan kode tepukan."],
  [10, "Menara Campuran", "Susun 5 gelas dan 3 buku kecil menjadi satu menara; buku di bagian puncak."],
];

export const TOWER_TASKS = towerRows.map(([level, title, detail], index) => ({
  id: `tw-${String(index + 1).padStart(3, "0")}`,
  level,
  title,
  detail,
}));

// [level, judul, aturan]
const relayRows = [
  [1, "Garis Dua Langkah", "Bawa 3 kelereng satu per satu dengan sendok ke mangkuk dua langkah dari garis start."],
  [1, "Keliling Satu Kursi", "Bawa 2 kelereng dengan sendok, berkeliling satu kursi, lalu masukkan ke mangkuk."],
  [1, "Bola Kertas Sendok", "Pindahkan 3 bola kertas kecil dengan sendok ke mangkuk dua langkah jauhnya."],

  [2, "Garis Tiga Langkah", "Pindahkan 4 kelereng dengan sendok ke mangkuk tiga langkah dari start."],
  [2, "Pergi dan Kembali", "Bawa kelereng ke garis tiga langkah, berbalik, lalu masukkan ke mangkuk dekat start. Ulangi untuk 3 kelereng."],
  [2, "Sendok Bergiliran", "Setiap anggota membawa 1 kelereng dengan sendok ke mangkuk; selesaikan 3 kelereng."],

  [3, "Slalom Dua Kursi", "Bawa 3 kelereng dengan sendok melewati dua kursi yang berjajar."],
  [3, "Tangan Nondominan", "Pindahkan 3 kelereng dengan sendok di tangan nondominan sejauh tiga langkah."],
  [3, "Jinjit Terakhir", "Dua kelereng pertama dibawa biasa; kelereng ketiga dibawa sambil berjalan jinjit."],

  [4, "Slalom Tiga Kursi", "Bawa 3 kelereng dengan sendok melewati tiga kursi."],
  [4, "Estafet Berpasangan", "Dua anggota berjalan berdampingan, masing-masing membawa 1 kelereng di sendok ke mangkuk sejauh tiga langkah. Ulangi sekali."],
  [4, "Balik Arah Empat", "Bawa 4 kelereng ke garis tiga langkah, berbalik, lalu masukkan ke mangkuk dekat start."],

  [5, "Slalom Tiga Kursi Nondominan", "Bawa 3 kelereng dengan sendok di tangan nondominan melewati tiga kursi."],
  [5, "Kelereng di Buku", "Bawa 2 kelereng satu per satu di atas buku datar sejauh tiga langkah."],
  [5, "Empat Bola Kertas", "Pindahkan 4 bola kertas dengan sendok melewati dua kursi."],

  [6, "Slalom Empat Kursi", "Bawa 3 kelereng dengan sendok melewati empat kursi."],
  [6, "Empat Kelereng Bergiliran", "Setiap anggota membawa 1 kelereng dengan sendok sejauh tiga langkah; selesaikan 4 kelereng."],
  [6, "Buku Satu Tangan", "Bawa 3 kelereng satu per satu di atas buku datar dengan satu tangan sejauh tiga langkah."],

  [7, "Slalom Empat Kursi Nondominan", "Bawa 3 kelereng dengan sendok di tangan nondominan melewati empat kursi."],
  [7, "Sendok Empat Langkah", "Pindahkan 4 kelereng dengan sendok sejauh empat langkah."],
  [7, "Bola Kertas Slalom", "Pindahkan 4 bola kertas dengan sendok melewati tiga kursi."],

  [8, "Slalom Lima Kursi", "Bawa 3 kelereng dengan sendok melewati lima kursi."],
  [8, "Kelereng dan Buku Bergantian", "Dua kelereng dibawa dengan sendok, dua kelereng berikutnya di atas buku datar. Jarak tiga langkah."],
  [8, "Empat Langkah Nondominan", "Pindahkan 4 kelereng dengan sendok di tangan nondominan sejauh empat langkah."],

  [9, "Slalom Lima Kursi Nondominan", "Bawa 3 kelereng dengan sendok di tangan nondominan melewati lima kursi."],
  [9, "Buku Satu Tangan Empat Kelereng", "Bawa 4 kelereng satu per satu di atas buku datar dengan satu tangan sejauh empat langkah."],
  [9, "Bola Kertas Empat Kursi", "Pindahkan 4 bola kertas dengan sendok melewati empat kursi."],

  [10, "Slalom Enam Kursi", "Bawa 4 kelereng dengan sendok melewati enam kursi."],
  [10, "Estafet Buku dan Sendok", "Dua kelereng dibawa di atas buku, dua berikutnya di sendok. Jarak empat langkah."],
  [10, "Slalom Nondominan Juara", "Bawa 5 kelereng dengan sendok di tangan nondominan melewati tiga kursi."],
];

export const RELAY_TASKS = relayRows.map(([level, title, detail], index) => ({
  id: `rl-${String(index + 1).padStart(3, "0")}`,
  level,
  title,
  detail,
}));

// [level, mode, barang, catatan]
const priceRows = [
  [1, "Harga", "1 bungkus mi instan", "Harga di warung terdekat"],
  [1, "Berat", "1 buah jeruk", "Timbang tanpa kulit jika memungkinkan"],
  [1, "Harga", "1 botol air mineral 600 ml", "Harga di toko kelontong"],

  [2, "Harga", "1 kg beras", "Harga kemasan 1 kg atau hasil timbangan"],
  [2, "Berat", "1 buah apel", "Timbang satu buah utuh"],
  [2, "Harga", "1 gelas es teh di warung", "Harga menu warung setempat"],

  [3, "Harga", "1 botol minyak goreng 1 liter", "Harga kemasan 1 liter"],
  [3, "Berat", "1 butir telur ayam", "Timbang satu butir utuh"],

  [3, "Harga", "1 porsi nasi goreng", "Harga porsi di warung atau kaki lima"],

  [4, "Harga", "1 kaleng susu kental manis", "Harga kaleng di toko"],
  [4, "Berat", "1 genggam kacang hijau", "Timbang satu genggam orang dewasa"],
  [4, "Harga", "1 ikat kangkung", "Harga satu ikat di pasar"],

  [5, "Harga", "1 kg gula pasir", "Harga kemasan 1 kg"],
  [5, "Berat", "1 buah bawang bombai", "Timbang satu umbi utuh"],
  [5, "Harga", "1 bungkus kopi sachet isi 10", "Harga satu bungkus di toko"],

  [6, "Harga", "1 botol kecap manis 520 ml", "Harga botol ukuran 520 ml"],
  [6, "Berat", "1 buah kentang besar", "Timbang satu umbi utuh"],
  [6, "Harga", "1 kg telur ayam", "Harga timbangan 1 kg di pasar"],

  [7, "Harga", "1 kaleng kornet", "Harga kaleng di toko atau minimarket"],
  [7, "Berat", "1 buah tomat besar", "Timbang satu buah utuh"],
  [7, "Harga", "1 bungkus mentega 200 gram", "Harga kemasan 200 gram"],

  [8, "Harga", "1 kg daging ayam", "Harga timbangan 1 kg di pasar"],
  [8, "Berat", "1 buah nanas", "Timbang satu buah utuh"],
  [8, "Harga", "1 botol saus sambal 335 ml", "Harga botol ukuran 335 ml"],

  [9, "Harga", "1 kg kopi bubuk", "Harga kemasan atau timbangan 1 kg"],
  [9, "Berat", "1 buah semangka", "Timbang satu buah utuh"],
  [9, "Harga", "1 lusin telur ayam", "Harga paket isi 12 butir"],

  [10, "Harga", "1 kg udang segar", "Harga timbangan 1 kg di pasar"],
  [10, "Berat", "1 buah durian", "Timbang satu buah utuh"],
  [10, "Harga", "1 kue ulang tahun ukuran 20 cm", "Harga kue pada toko langganan keluarga"],
];

export const PRICE_WEIGHT_ITEMS = priceRows.map(([level, mode, item, note], index) => ({
  id: `ph-${String(index + 1).padStart(3, "0")}`,
  level,
  mode,
  item,
  note,
  unit: mode === "Harga" ? "Rp" : "gram",
}));

// [level, judul, jumlah lemparan, aturan]
const ballRows = [
  [1, "Pemanasan Tiga Lemparan", 3, "Lempar bebas dari jarak mana pun."],
  [1, "Lima Lemparan Santai", 5, "Lempar bebas; tidak ada batas waktu per lemparan."],
  [1, "Satu Meter Dulu", 4, "Dua lemparan pertama wajib dari garis 1 meter."],

  [2, "Empat Lemparan Berdiri", 4, "Lempar sambil berdiri tanpa melangkah melewati garis."],
  [2, "Lima Lemparan Bebas", 5, "Pilih jarak sendiri untuk setiap lemparan."],
  [2, "Dua Meter Wajib", 4, "Minimal satu lemparan harus dari garis 2 meter."],

  [3, "Lima Lemparan Tiga Jarak", 5, "Gunakan ketiga garis minimal satu kali."],
  [3, "Tangan Nondominan", 4, "Semua lemparan memakai tangan nondominan."],
  [3, "Tanpa Melangkah", 5, "Kedua kaki tetap di belakang garis saat melempar."],

  [4, "Enam Lemparan Kilat", 6, "Jeda antarlemparan maksimal 3 detik."],
  [4, "Tiga Meter Dua Kali", 4, "Dua lemparan wajib dari garis 3 meter."],
  [4, "Duduk Saat Melempar", 4, "Semua lemparan dilakukan sambil duduk di kursi."],

  [5, "Enam Lemparan Nondominan", 6, "Semua lemparan memakai tangan nondominan."],
  [5, "Dua Meter Dulu", 5, "Dua lemparan pertama wajib dari garis 2 meter."],
  [5, "Tiga Jarak Berurutan", 6, "Urutan wajib: 1 meter, 2 meter, 3 meter, lalu bebas."],

  [6, "Tiga Meter Tiga Kali", 5, "Minimal tiga lemparan dari garis 3 meter."],
  [6, "Lima Lemparan Satu Tangan", 5, "Semua lemparan dengan tangan nondominan."],
  [6, "Duduk Enam Lemparan", 6, "Semua lemparan dilakukan sambil duduk."],

  [7, "Enam Lemparan Berurutan", 6, "Urutan wajib: 1, 2, 3, 1, 2, 3 meter."],
  [7, "Nondominan dari Dua Meter", 5, "Semua lemparan minimal dari 2 meter dengan tangan nondominan."],
  [7, "Kilat Lima Lemparan", 5, "Jeda antarlemparan maksimal 2 detik."],

  [8, "Tujuh Lemparan Berpindah", 7, "Pindah garis setiap lemparan: 1, 2, 3, 1, 2, 3, lalu bebas."],
  [8, "Lima Lemparan Nondominan", 5, "Minimal dua lemparan dari 3 meter dengan tangan nondominan."],
  [8, "Duduk Tangan Nondominan", 4, "Lempar sambil duduk dengan tangan nondominan."],

  [9, "Delapan Lemparan Tiga Jarak", 8, "Setiap garis minimal digunakan dua kali."],
  [9, "Enam Lemparan Nondominan", 6, "Minimal dua lemparan dari 3 meter dengan tangan nondominan."],
  [9, "Tiga Meter Tanpa Jeda", 5, "Setelah mulai, jarak antarlemparan maksimal 2 detik."],

  [10, "Sembilan Lemparan Juara", 9, "Setiap garis minimal digunakan dua kali."],
  [10, "Nondominan dari Dua Meter", 6, "Semua lemparan minimal 2 meter dengan tangan nondominan; minimal dua dari 3 meter."],
  [10, "Tujuh Lemparan Berurutan Nondominan", 7, "Urutan 1, 2, 3, 1, 2, 3, lalu bebas; semua dengan tangan nondominan."],
];

export const PAPER_BALL_TASKS = ballRows.map(([level, title, throws, rule], index) => ({
  id: `pb-${String(index + 1).padStart(3, "0")}`,
  level,
  title,
  throws,
  rule,
}));
