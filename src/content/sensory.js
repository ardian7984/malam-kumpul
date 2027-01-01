// [level, judul, sumber, bpm, notasi melodi]
// Semua melodi berasal dari lagu tradisional atau klasik yang bebas hak cipta.
const introRows = [
  [1, "Twinkle Twinkle Little Star", "Melodi tradisional", 100, "C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2"],
  [1, "Happy Birthday", "Melodi tradisional", 108, "G4:0.75 G4:0.25 A4:1 G4:1 C5:1 B4:2 G4:0.75 G4:0.25 A4:1 G4:1 D5:1 C5:2"],

  [2, "Jingle Bells", "James Lord Pierpont (1857)", 120, "E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.25 E4:4"],
  [2, "Ode to Joy", "Ludwig van Beethoven", 110, "E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:0.5 D4:2"],

  [3, "Frère Jacques", "Melodi tradisional", 112, "C4:1 D4:1 E4:1 C4:1 C4:1 D4:1 E4:1 C4:1 E4:1 F4:1 G4:2 E4:1 F4:1 G4:2"],
  [3, "Mary Had a Little Lamb", "Melodi tradisional", 112, "E4:1 D4:1 C4:1 D4:1 E4:1 E4:1 E4:2 D4:1 D4:1 D4:2 E4:1 G4:1 G4:2"],

  [4, "Row, Row, Row Your Boat", "Melodi tradisional", 108, "C4:1 C4:1 C4:0.5 D4:0.5 E4:1 E4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:2"],
  [4, "Old MacDonald Had a Farm", "Melodi tradisional", 116, "G4:1 G4:1 G4:1 D4:1 E4:1 E4:1 D4:2 B4:1 B4:1 A4:1 A4:1 G4:2"],

  [5, "Auld Lang Syne", "Melodi tradisional Skotlandia", 84, "C4:1 C4:1 C4:1 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 C4:1 E4:1 G4:1 G4:1 F4:1 E4:1 D4:2"],
  [5, "When the Saints Go Marching In", "Melodi tradisional", 112, "C4:1 E4:1 F4:1 G4:2 C4:1 E4:1 F4:1 G4:2 C4:1 E4:1 F4:1 G4:1 E4:1 C4:1 E4:1 D4:2"],

  [6, "Amazing Grace", "Melodi tradisional", 80, "C4:1 F4:1 A4:1 F4:1 A4:1 G4:1 F4:1 D4:1 C4:2"],
  [6, "Silent Night", "Franz Xaver Gruber (1818)", 76, "G4:1.5 A4:0.5 G4:1 E4:2 G4:1.5 A4:0.5 G4:1 E4:2 D5:1.5 D5:0.5 B4:1 C5:1.5 C5:0.5 G4:2"],

  [7, "We Wish You a Merry Christmas", "Melodi tradisional Inggris", 120, "G4:1 C5:1 C5:0.5 D5:0.5 C5:1 B4:1 A4:1 G4:1 G4:1 A4:1 G4:1 E4:1 C4:1 C4:1 E4:1 G4:1 F4:1 E4:1 D4:1 C4:2"],
  [7, "Oh! Susanna", "Stephen Foster (1848)", 108, "C4:0.5 C4:0.5 C4:1 D4:1 C4:1 E4:1 G4:2 G4:1 E4:1 E4:1 D4:1 C4:1 D4:1 E4:1 C4:2"],

  [8, "Korobeiniki (Tema Tetris)", "Lagu rakyat Rusia", 132, "E5:1 B4:0.5 C5:0.5 D5:1 C5:0.5 B4:0.5 A4:1 A4:0.5 C5:0.5 E5:1 D5:0.5 C5:0.5 B4:1.5 C5:0.5 D5:1 E5:1 C5:1 A4:1 A4:2"],
  [8, "Greensleeves", "Melodi tradisional Inggris", 92, "A4:1 C5:1 D5:1 E5:1 F5:1 E5:1 D5:1 B4:1 G4:1 A4:1 B4:1 C5:1 A4:2"],

  [9, "London Bridge Is Falling Down", "Melodi tradisional Inggris", 108, "G4:1 A4:1 G4:1 F4:1 E4:1 F4:1 G4:2 D4:1 E4:1 F4:2 E4:1 F4:1 G4:2"],
  [9, "Für Elise", "Ludwig van Beethoven", 120, "E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1 C4:0.5 E4:0.5 A4:0.5 B4:1"],

  [10, "Minuet in G", "Christian Petzold (atribusi J.S. Bach)", 116, "D5:1 G4:1 A4:1 B4:1 C5:1 D5:1 G4:2 E5:1 C5:1 D5:1 E5:1 F#5:1 G5:1 G4:2"],
  [10, "Bridal Chorus (Here Comes the Bride)", "Richard Wagner (1850)", 96, "G4:1 C5:1 C5:1 C5:1 D5:1 E5:2 C5:1 C5:1 C5:1 D5:1 E5:2 E5:1 E5:1 F5:1 G5:2 E5:1 D5:1 C5:1 D5:1 C5:2"],
];

export const INTRO_SONGS = introRows.map(([level, title, source, bpm, lead], index) => ({
  id: `il-${String(index + 1).padStart(3, "0")}`,
  level,
  title,
  source,
  bpm,
  lead,
}));

// [level, tema]
// Total 26 tema agar satu siklus A–Z (26 huruf) tidak mengulang huruf maupun tema.
const azRows = [
  [1, "Buah-buahan"],
  [1, "Hewan di rumah"],
  [1, "Warna"],
  [2, "Makanan ringan"],
  [2, "Kendaraan"],
  [2, "Pakaian"],
  [3, "Minuman"],
  [3, "Tempat di sekolah"],
  [3, "Benda di sekitar meja"],
  [4, "Sayuran"],
  [4, "Alat dapur"],
  [4, "Pekerjaan"],
  [5, "Olahraga"],
  [5, "Alat musik"],
  [5, "Tempat wisata"],
  [6, "Film atau kartun"],
  [6, "Benda di kamar"],
  [6, "Tumbuhan"],
  [7, "Kata sifat"],
  [7, "Tokoh cerita rakyat"],
  [8, "Istilah teknologi"],
  [8, "Makanan tradisional"],
  [9, "Kata kerja"],
  [9, "Profesi modern"],
  [10, "Bahasa asing yang umum"],
  [10, "Kata serapan"],
];

export const AZ_THEMES = azRows.map(([level, title], index) => ({
  id: `az-${String(index + 1).padStart(3, "0")}`,
  level,
  title,
}));

// [level, nama gaya, bpm, melodi utama, bass]
// Nada pengiring orisinal bebas hak cipta untuk Jangan Ketawa / Freeze Dance.
const grooveRows = [
  [1, "Langkah Santai", 84, "C4:1 E4:1 G4:1 E4:1 D4:1 E4:1 C4:2", "C3:2 G3:2"],
  [2, "Tepuk Ceria", 92, "D4:1 F#4:1 A4:1 F#4:1 E4:1 F#4:1 D4:2", "D3:2 A3:2"],
  [3, "Goyang Kucing", 100, "E4:1 G4:1 B4:1 G4:1 A4:1 G4:1 E4:2", "E3:2 B3:2"],
  [4, "Lompat Bintang", 108, "F4:1 A4:1 C5:1 A4:1 G4:1 A4:1 F4:2", "F3:2 C4:2"],
  [5, "Putaran Kembang Api", 116, "G4:1 B4:1 D5:1 B4:1 C5:1 B4:1 G4:2", "G3:2 D4:2"],
  [6, "Detak Konfeti", 124, "A4:0.5 C5:0.5 E5:0.5 C5:0.5 D5:0.5 C5:0.5 A4:1 G4:1", "A3:1 E4:1 A3:1 E4:1"],
  [7, "Pesta Pelangi", 132, "B4:0.5 D5:0.5 F#5:0.5 D5:0.5 E5:0.5 D5:0.5 B4:1 A4:1", "B3:1 F#4:1 B3:1 F#4:1"],
  [8, "Kilat Semarak", 140, "C5:0.5 E5:0.5 G5:0.5 E5:0.5 F5:0.5 E5:0.5 C5:1 D5:1", "C4:1 G4:1 C4:1 G4:1"],
  [9, "Dansi Malam", 148, "D5:0.5 F#5:0.5 A5:0.5 F#5:0.5 G5:0.5 F#5:0.5 D5:1 E5:1", "D4:1 A4:1 D4:1 A4:1"],
  [10, "Ledakan Pesta", 156, "E5:0.5 G5:0.5 B5:0.5 G5:0.5 A5:0.5 G5:0.5 E5:1 F#5:1", "E4:1 B4:1 E4:1 B4:1"],
];

export const PARTY_GROOVES = grooveRows.map(([level, name, bpm, lead, bass], index) => ({
  id: `pg-${String(index + 1).padStart(3, "0")}`,
  level,
  name,
  bpm,
  lead,
  bass,
}));
