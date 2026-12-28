// Aturan campuran tiap suara. Kunci = lokasi berkas di web/audio/SFX tanpa .mp3.
// Mengganti suara cukup menimpa berkasnya; menambah suara: berkas baru + satu baris di sini bila perlu aturan khusus.
//
// bus  kategori volume: music | sfx | voice | env      | vol  keras relatif        | prio  makin besar makin penting
// max  jumlah bersamaan untuk suara yang sama          | gap  jeda minimum (dtk)   | vary  variasi nada acak
// n    jumlah varian (_1, _2, ...) dipilih acak         | ref  jarak acuan suara 3D (m)
const RULES = [ // aturan awalan paling panjang yang cocok menang
  ['Scooter/', { bus: 'sfx', vol: .5, prio: 3, max: 3, gap: .04, vary: .06, ref: 6 }],
  ['Scooter/push', { vol: .55, n: 3, prio: 3 }], ['Scooter/crash', { vol: .8, prio: 6 }], ['Scooter/bump', { vol: .5, gap: .25 }], ['Scooter/land', { vol: .6 }], ['Scooter/wobble', { vol: .5, prio: 5, gap: .8 }],
  ['UI/', { bus: 'sfx', vol: .5, prio: 8, max: 2, gap: .04, vary: 0 }], ['UI/press', { vol: .34 }], ['UI/coin', { vol: .3, gap: .07 }], ['UI/level_up', { vol: .6 }],
  ['Racing/', { bus: 'sfx', vol: .7, prio: 9, max: 2, gap: .1, vary: 0 }], ['Racing/hazard', { vol: .75, prio: 6, max: 2, gap: .12, vary: .05, ref: 8 }], ['Racing/boost_pad', { vol: .65, prio: 5, max: 2, gap: .12, vary: .03, ref: 8 }],
  ['Racing/overtake', { vol: .5, gap: 1.2, prio: 5 }], ['Racing/checkpoint', { vol: .45, prio: 6 }], ['Racing/fall', { vol: .7, prio: 6, ref: 8 }], ['Racing/respawn', { vol: .6, ref: 7 }],
  ['MonsterOrb/', { bus: 'sfx', vol: .6, prio: 5, max: 2, gap: .05, vary: .02, ref: 5 }], ['MonsterOrb/item_got', { vol: .7, prio: 8, vary: 0 }], ['MonsterOrb/roulette_tick', { vol: .4, max: 3, gap: .03 }],
  ['Items/', { bus: 'sfx', vol: .75, prio: 6, max: 2, gap: .06, vary: .03, ref: 9 }], ['Items/bomb_explode', { vol: 1, prio: 8, ref: 14 }], ['Items/item_hit', { vol: .5, prio: 8, vary: 0 }], ['Items/item_miss', { vol: .45, prio: 4, vary: 0 }],
  ['MonsterSkill/', { bus: 'sfx', vol: .7, prio: 6, max: 2, gap: .1, vary: .03, ref: 9 }], ['MonsterUltimate/', { bus: 'sfx', vol: .95, prio: 8, max: 2, gap: .1, vary: 0, ref: 14 }],
  ['Character/', { bus: 'voice', vol: .85, prio: 7, max: 1, gap: .6, vary: .04, ref: 8 }],
  ['Environment/', { bus: 'env', vol: .6, prio: 1, max: 1, gap: 1, vary: .06, ref: 12 }],
];
const cache = new Map();
export function rule(id) { let r = cache.get(id); if (!r) { r = {}; for (const [p, o] of RULES.filter(([p]) => id.startsWith(p)).sort((a, b) => a[0].length - b[0].length)) Object.assign(r, o); cache.set(id, r); } return r; }
export const LIMIT = { total: 24, voice: 2, sfx: 16 }; // batas suara sekali putar yang aktif bersamaan

// Musik: berkas di web/audio/Music
export const MUSIC = {
  menu: { file: 'MainMenu/main_menu', vol: .7 }, garage: { file: 'Garage/garage', vol: .75 },
  town: { file: 'MonsterTown/monster_town', vol: .6 }, volcano: { file: 'LavaVolcano/lava_volcano', vol: .4 }, candy: { file: 'CandyKingdom/candy_kingdom', vol: .6 },
  'town-final': { file: 'MonsterTown/monster_town_final_lap', vol: .62 }, 'volcano-final': { file: 'LavaVolcano/lava_volcano_final_lap', vol: .38 }, 'candy-final': { file: 'CandyKingdom/candy_kingdom_final_lap', vol: .62 },
  victory: { file: 'Victory/victory', vol: .8, once: true }, defeat: { file: 'Defeat/defeat', vol: .75, once: true },
};
// Lingkungan tiap map: alas berulang, bunyi di tempat tertentu, dan bunyi sesekali [berkas, jeda min, jeda maks]
const E = 'Environment/';
export const AMBIENCE = {
  town: { bed: E + 'MonsterTown/town_loop', spots: [{ id: E + 'MonsterTown/market_loop', near: [83, 19], r: 16, vol: .9 }], now: [[E + 'MonsterTown/birds_1', 5, 13], [E + 'MonsterTown/birds_2', 7, 16], [E + 'MonsterTown/car_far', 9, 20]] },
  volcano: { bed: E + 'LavaVolcano/volcano_loop', spots: [{ id: E + 'LavaVolcano/cave_loop', near: [30, -30], r: 18, vol: .9 }], now: [[E + 'LavaVolcano/rumble', 8, 18], [E + 'LavaVolcano/rockfall', 7, 16], [E + 'LavaVolcano/pop', 5, 13]] },
  candy: { bed: E + 'CandyKingdom/candy_loop', spots: [{ id: E + 'CandyKingdom/chocolate_loop', near: [-34, 30], r: 18, vol: .9 }], now: [[E + 'CandyKingdom/bounce', 6, 14], [E + 'CandyKingdom/sparkle', 5, 12], [E + 'CandyKingdom/roll', 8, 18]] },
};
export const VOLUMES = [['master', 'Volume utama', .85], ['music', 'Musik', .65], ['sfx', 'Efek suara', .85], ['voice', 'Suara monster', .8], ['env', 'Lingkungan', .65]];
