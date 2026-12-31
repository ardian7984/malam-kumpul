const themeRows = [
  [1, "Kucing yang tersesat di pasar"],
  [1, "Pesta ulang tahun di rumah"],
  [1, "Petualangan sepeda pagi"],
  [1, "Hujan tiba-tiba"],

  [2, "Warung ajaib di ujung gang"],
  [2, "Keluarga pergi piknik"],
  [2, "Kue yang menghilang"],
  [2, "Delman menuju pasar malam"],

  [3, "Peta harta karun di gudang"],
  [3, "Lentera di pos ronda"],
  [3, "Kereta malam menuju kota"],
  [3, "Rahasia di balik gerbang"],

  [4, "Surat dari pulau seberang"],
  [4, "Mercusuar dan badai"],
  [4, "Pertunjukan di balik layar"],
  [4, "Telepon dari masa lalu"],

  [5, "Komidi putar yang berhenti"],
  [5, "Layangan terbang jauh"],
  [5, "Topeng di balik tenda"],
  [5, "Kembang api di bukit"],

  [6, "Grup keluarga yang ramai"],
  [6, "Paket misterius tanpa nama"],
  [6, "Video call ke rumah lama"],
  [6, "Hari tanpa sinyal"],

  [7, "Kereta malam dan buku harian"],
  [7, "Peta bintang di loteng"],
  [7, "Resep rahasia nenek"],
  [7, "Telepon umum di ujung desa"],

  [8, "Gua di balik air terjun"],
  [8, "Sinyal aneh dari teleskop"],
  [8, "Perkemahan di kaki gunung"],
  [8, "Peta harta karun yang basah"],

  [9, "Mahkota di perpustakaan tua"],
  [9, "Kapal layar menembus badai"],
  [9, "Surat wasiat di balik lukisan"],
  [9, "Pulau yang tidak ada di peta"],

  [10, "Gerbang waktu di jam berhenti"],
  [10, "Kota di atas awan"],
  [10, "Suara dari masa depan"],
  [10, "Permadani terbang terakhir"],
];

const wordRows = [
  [1, "kucing"], [1, "payung"], [1, "bakso"], [1, "hujan"], [1, "sepeda"],
  [1, "kue"], [1, "pintu"], [1, "bola"], [1, "es teh"], [1, "sandal"],

  [2, "pasar"], [2, "angkot"], [2, "warung"], [2, "hujan deras"], [2, "kembang api"],
  [2, "hadiah"], [2, "tiket"], [2, "pesta"], [2, "lilin"], [2, "bantal"],

  [3, "gerbang"], [3, "rahasia"], [3, "peta"], [3, "lentera"], [3, "jembatan"],
  [3, "warung kopi"], [3, "koper"], [3, "tiket kereta"], [3, "jam dinding"], [3, "pos ronda"],

  [4, "telepon"], [4, "surat"], [4, "potret"], [4, "mercusuar"], [4, "panggung"],
  [4, "bisikan"], [4, "cermin"], [4, "radio"], [4, "kompas"], [4, "kunci"],

  [5, "komidi putar"], [5, "layangan"], [5, "bianglala"], [5, "topeng"], [5, "tenda"],
  [5, "petasan"], [5, "tamborin"], [5, "tiket masuk"], [5, "balon"], [5, "lampu warna"],

  [6, "grup keluarga"], [6, "video call"], [6, "sinyal"], [6, "baterai"], [6, "paket"],
  [6, "kata sandi"], [6, "layar"], [6, "pengingat"], [6, "pesan suara"], [6, "kamera depan"],

  [7, "resep rahasia"], [7, "dapur"], [7, "stasiun"], [7, "peta bintang"], [7, "buku harian"],
  [7, "telepon umum"], [7, "loteng"], [7, "kereta malam"], [7, "teleskop"], [7, "lampu minyak"],

  [8, "laboratorium"], [8, "robot"], [8, "mesin waktu"], [8, "planet"], [8, "observatorium"],
  [8, "kode rahasia"], [8, "perkemahan"], [8, "gua"], [8, "jembatan gantung"], [8, "badai"],

  [9, "mahkota"], [9, "naskah kuno"], [9, "perpustakaan"], [9, "kapal layar"], [9, "pulau terpencil"],
  [9, "gua kristal"], [9, "istana"], [9, "ramalan"], [9, "surat wasiat"], [9, "lukisan"],

  [10, "gerbang waktu"], [10, "kota di atas awan"], [10, "simpang tujuh"], [10, "jam berhenti"], [10, "kilat"],
  [10, "suara masa depan"], [10, "bayangan"], [10, "bintang jatuh"], [10, "pintu tak terlihat"], [10, "permadani terbang"],
];

export const STORY_THEMES = themeRows.map(([level, text], index) => ({
  id: `st-theme-${String(index + 1).padStart(3, "0")}`,
  level,
  text,
}));

export const STORY_WORDS = wordRows.map(([level, text], index) => ({
  id: `st-word-${String(index + 1).padStart(3, "0")}`,
  level,
  text,
}));
