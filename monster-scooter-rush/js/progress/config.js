// Semua angka ekonomi & progres di satu tempat: ubah di sini untuk menyeimbangkan hadiah dan harga.
export const REWARD = {
  start: 300, places: [100, 75, 50, 35, 20, 10], dnf: 5, // koin per posisi finis
  trial: 15,          // menyelesaikan Lawan Waktu
  firstWin: 75,       // kemenangan pertama di tiap arena (sekali saja)
  best: 25,           // memecahkan rekor waktu sendiri (rekor pertama belum dihitung)
  champ: [200, 100, 50], // juara umum kejuaraan 1-3
  level: 25,          // naik level
};
export const CHAMP_POINTS = [10, 8, 6, 4, 2, 1];
export const XP = { places: [60, 50, 42, 36, 30, 25], dnf: 10, trial: 25, next: (level) => 80 + level * 40, max: 50 };
export const MONSTER_PRICE = { blobby: 0, zappy: 200, frosty: 200, flamo: 300, rocky: 300, shadow: 450 };
// Harga komponen skuter per baris; warna, pilihan "tanpa", dan bawaan skuter yang dimiliki selalu gratis
export const PART_PRICE = { deck: 90, pattern: 60, ornament: 80, wheel: 90, wheelFx: 120, bar: 80, lamp: 60, wings: 140, sticker: 50, charm: 70, trail: 130 };
export const levelOfXp = (xp) => { let level = 1, left = xp; while (level < XP.max && left >= XP.next(level)) left -= XP.next(level++); return { level, have: left, need: XP.next(level), max: level >= XP.max }; };
