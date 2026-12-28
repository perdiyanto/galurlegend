// Monster Orb dan delapan item. Semua angka penyeimbang ada di sini; sistemnya di system.js.
export const ORB = {
  respawn: 6,          // dtk sampai Orb muncul lagi
  roll: 1.5,           // lama roulette (dtk)
  radius: .8, height: .75,
};
// kind: throw (dilempar ke depan) | drop (ditaruh di belakang) | seek (mengejar) | self (untuk diri sendiri)
export const ITEMS = {
  bomb: { id: 'bomb', name: 'Monster Bomb', desc: 'Lempar ke depan, meledak saat kena atau habis waktu', kind: 'throw', color: '#ff5a4d', speed: 9, up: 4, fuse: 1.7, aim: 2.2, blast: 3.1, effect: 'boom' },
  slime: { id: 'slime', name: 'Slime Trap', desc: 'Genangan licin di belakangmu', kind: 'drop', color: '#35d391', r: 1.15, life: 11, effect: 'goo' },
  bug: { id: 'bug', name: 'Homing Bug', desc: 'Mengejar lawan terdekat di depan', kind: 'seek', color: '#b06bff', speed: 4.6, top: 13.5, life: 6.5, range: 75, effect: 'bug' },
  ice: { id: 'ice', name: 'Ice Ball', desc: 'Bola es lurus ke depan', kind: 'throw', color: '#63cfff', speed: 13, range: 34, aim: 2.6, effect: 'ice' },
  shield: { id: 'shield', name: 'Monster Shield', desc: 'Menahan dua serangan', kind: 'self', color: '#4fd8ff', dur: 6.5, hits: 2 },
  nitro: { id: 'nitro', name: 'Nitro Candy', desc: 'Melesat sebentar', kind: 'self', color: '#ff62b0', dur: 2.1, top: 1.33, thrust: 9 },
  banana: { id: 'banana', name: 'Banana Monster', desc: 'Kulit pisang yang membuat lawan terpeleset', kind: 'drop', color: '#ffd53d', r: .62, life: 26, effect: 'slip' },
  fog: { id: 'fog', name: 'Ghost Fog', desc: 'Kabut yang menutup pandangan lawan di sekitarmu', kind: 'self', color: '#a9b4e8', dur: 4.5, r: 7.5, effect: 'mist' },
};
export const ITEM_IDS = Object.keys(ITEMS);
// Bobot peluang per posisi: [juara 1, tengah, posisi 6]; posisi di antaranya dihitung otomatis.
export const ODDS = {
  banana: [30, 14, 3], slime: [27, 14, 3], shield: [22, 13, 7], fog: [11, 12, 9],
  ice: [8, 17, 13], bomb: [2, 14, 18], bug: [0, 8, 21], nitro: [0, 8, 26],
};
export const RULE = { repeat: .35, traps: 16, own: 1.2 }; // repeat: pengali peluang item yang sama dua kali berturut-turut
export function odds(place, last = null, total = 6) {
  const u = (place - 1) / Math.max(1, total - 1) * 2, i = Math.min(1, Math.floor(u)), t = u - i, out = {}; let sum = 0;
  for (const k of ITEM_IDS) sum += out[k] = (ODDS[k][i] + (ODDS[k][i + 1] - ODDS[k][i]) * t) * (k === last ? RULE.repeat : 1); for (const k in out) out[k] /= sum; return out;
}
export function draw(place, last, r) { const p = odds(place, last); for (const k in p) if ((r -= p[k]) <= 0) return k; return 'banana'; }
