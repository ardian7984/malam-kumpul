// [level, kunci audio, nama suara, petunjuk]
const rows = [
  [1, "notif", "Notifikasi", "Dua nada pendek dari ponsel"],
  [1, "knock", "Ketukan Pintu", "Tiga ketukan di pintu kayu"],
  [1, "faucet", "Keran Air", "Air mengalir dari keran"],

  [2, "spoon_glass", "Sendok di Gelas", "Logam beradu dengan kaca"],
  [2, "cat", "Kucing", "Suara meong"],
  [2, "paper_tear", "Kertas Sobek", "Kertas disobek pelan"],

  [3, "dog", "Anjing", "Dua gonggongan pendek"],
  [3, "rooster", "Ayam Berkokok", "Suara ayam jantan"],
  [3, "microwave", "Microwave Berbunyi", "Tiga bunyi ding"],

  [4, "duck", "Bebek", "Dua suara kwek"],
  [4, "bird", "Burung Berkicau", "Cicit pendek berulang"],
  [4, "broom", "Sapu Menyapu", "Sapuan di lantai"],

  [5, "rain", "Hujan", "Rintik air terus-menerus"],
  [5, "door_creak", "Pintu Berderit", "Engsel pintu lama"],
  [5, "horn", "Klakson", "Dua klakson pendek"],

  [6, "thunder", "Petir", "Guntur menggelegar"],
  [6, "blender", "Blender", "Motor berputar cepat"],
  [6, "phone_ring", "Telepon Berdering", "Telepon rumah berdering"],

  [7, "frog", "Katak", "Suara katak bersahutan"],
  [7, "goat", "Kambing", "Embik bergetar"],
  [7, "stove", "Kompor Dinyalakan", "Klik lalu desis gas"],

  [8, "cow", "Sapi", "Moo panjang"],
  [8, "fan", "Kipas Angin", "Angin berputar stabil"],
  [8, "bottle_pop", "Botol Dibuka", "Tutup botol terlepas"],

  [9, "washing_machine", "Mesin Cuci", "Mesin berputar dan berdebar"],
  [9, "alarm", "Alarm", "Bunyi berulang cepat"],
  [9, "scissors", "Gunting", "Dua potongan gunting"],

  [10, "kettle", "Ketel Mendidih", "Air mendidih dan peluit"],
  [10, "clock_tick", "Jam Berdetak", "Tik-tak teratur"],
  [10, "vacuum", "Vacuum Cleaner", "Hisapan motor"],
];

export const SOUND_ITEMS = rows.map(([level, key, label, hint], index) => ({
  id: `sfx-${String(index + 1).padStart(3, "0")}`,
  level,
  key,
  label,
  hint,
}));
