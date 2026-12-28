// Tingkat kesulitan dan kepribadian pembalap AI. Semua angka penyetel AI ada di sini.
//
// top      kecepatan jelajah (pengali)          | corner  keberanian di tikungan (pengali laju belok)
// react    jeda berpikir (dtk)                  | sight   jauh pandangan (pengali)
// notice   peluang melihat suatu rintangan      | jump    boleh melompati lubang & genangan
// pass     minat menyalip                       | cut     dasar peluang memakai jalan pintas
// slip     rata-rata jeda antar kesalahan (dtk) | catchUp batas tenaga ekstra [saat memimpin, saat tertinggal]
// item     { wait: jeda sebelum memakai, hold: sabar menunggu saat terbaik, smart: pilih sasaran, orb: minat mengejar Orb }
// skill    { smart: pilih sasaran, rest: jeda antar kemampuan, hold: sabar menunggu saat terbaik (dtk) }
export const LEVELS = {
  easy: { id: 'easy', name: 'Mudah', top: .935, corner: .95, react: .4, sight: .6, notice: .62, jump: false, pass: .5, cut: .16, slip: 9, catchUp: [-.07, .02], skill: { smart: 0, rest: 12, hold: 0 }, item: { wait: 3.2, hold: 5, smart: 0, orb: .4 } },
  normal: { id: 'normal', name: 'Normal', top: .96, corner: 1, react: .22, sight: .9, notice: .9, jump: true, pass: 1, cut: .42, slip: 24, catchUp: [-.05, .04], skill: { smart: .6, rest: 4, hold: 4 }, item: { wait: 1.3, hold: 8, smart: .6, orb: .8 } },
  hard: { id: 'hard', name: 'Sulit', top: 1.02, corner: 1.08, react: .1, sight: 1.15, notice: 1, jump: true, pass: 1.4, cut: .72, slip: 80, catchUp: [-.02, .05], skill: { smart: 1, rest: 2.5, hold: 7 }, item: { wait: .6, hold: 11, smart: 1, orb: 1 } },
};
export const LEVEL_IDS = Object.keys(LEVELS);

// gap jarak samping yang disisakan (m) | pass minat menyalip | risk minat jalan pintas | block menutup jalur di belakang
// pace irama jelajah: gaya yang memotong jalan sedikit lebih pelan di jalur utama, gaya rapi sedikit lebih cepat
// chase tenaga ekstra saat pemain di depan | bold keberanian di tikungan | skill kecenderungan memakai kemampuan lebih awal
export const STYLES = {
  aggressive: { id: 'aggressive', name: 'Agresif', gap: .84, pass: 1.5, pace: .995, risk: 1, block: .2, chase: .01, bold: 1.03, skill: 1.4 },
  defensive: { id: 'defensive', name: 'Bertahan', gap: 1.25, pass: .7, pace: 1.045, risk: .6, block: 1, chase: 0, bold: .98, skill: .9 },
  balanced: { id: 'balanced', name: 'Seimbang', gap: 1.02, pass: 1, pace: 1.01, risk: 1, block: .4, chase: .005, bold: 1, skill: 1 },
  risktaker: { id: 'risktaker', name: 'Nekat', gap: .95, pass: 1.1, pace: .965, risk: 1.6, block: .2, chase: .005, bold: 1.05, skill: 1.1 },
  competitive: { id: 'competitive', name: 'Kompetitif', gap: .98, pass: 1.25, pace: .99, risk: 1.1, block: .5, chase: .035, bold: 1.01, skill: 1.2 },
};
const BY_MONSTER = { blobby: 'balanced', flamo: 'aggressive', frosty: 'defensive', rocky: 'balanced', zappy: 'competitive', shadow: 'risktaker' };
export const styleOf = (id) => STYLES[BY_MONSTER[id] || 'balanced'];
export const levelOf = (id) => LEVELS[id] || LEVELS.normal;
export const random = (seed) => { let s = (seed * 48271 + 11) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
