// Resep partikel kemampuan. Tiap baris: [jumlah, warna, pilihan sprite, geser tinggi]. '+' = Ultimate.
// START saat diaktifkan | LOOP selama aktif [per detik, warna, pilihan, tinggi, 1 = di badan, bukan di belakang] | END saat berakhir | HITFX saat lawan terkena (kunci = EFFECTS).
const SL = ['#5fe6a4', '#22c98a', '#c9ffe0'], FI = ['#ff5a1f', '#ffa42c', '#ffe97a'], IC = ['#ffffff', '#a9e6ff', '#5cc4f5'], RO = ['#a49fb5', '#b59a74', '#7d7890'], DU = ['#e9d8b8', '#c9b28c'], EL = ['#fff27a', '#ffd21f', '#ffffff'], CY = ['#7df3ff', '#ffffff'], SH = ['#5b2fb8', '#9a63ff', '#2a1458'], LI = ['#d9b8ff', '#9a63ff'], ST = ['#ffe14d', '#ffffff', '#ffb23c'];
const drop = (r, speed, up) => ({ shape: 'drop', r, speed, up, g: 8, life: .8, spin: 4 }), puff = (r, speed = 1.4, up = .6, life = .6) => ({ shape: 'puff', r, speed, up, life, grow: 1.2, a: .85 }), flame = (r, speed, up, life = .5) => ({ shape: 'flame', r, speed, up, life, add: .3 }), spark = (r, speed, up) => ({ shape: 'spark', r, speed, up, g: 3, life: .5, add: .6, spin: 6 }), star = (r = .11, speed = 2.6) => ({ shape: 'star', r, speed, up: 2.4, g: 7, life: .75, spin: 9 }), shard = (r, speed, up) => ({ shape: 'shard', r, speed, up, g: 9, life: .8, spin: 8 }), flake = (r, speed, up) => ({ shape: 'flake', r, speed, up, g: 1.5, life: .9, spin: 4 }), swirl = (r, speed = 1) => ({ shape: 'swirl', r, speed, up: .8, life: .7, spin: 9, a: .9 });

export const START = {
  blobby: [[12, SL, drop(.15, 3, 2.6)], [5, SL, { shape: 'bubble', r: .13, speed: 1.4, up: 1.6, life: .9 }]], 'blobby+': [[22, SL, drop(.22, 4.5, 4)], [10, SL, { shape: 'bubble', r: .22, speed: 2.2, up: 2, life: 1.1 }]],
  flamo: [[12, FI, flame(.20, 2, 2)], [8, FI, spark(.08, 4, 2)]], 'flamo+': [[22, FI, flame(.25, 3.4, 4, .6)], [16, FI, spark(.12, 6, 3.5)]],
  frosty: [[10, IC, flake(.13, 2.8, 1.8)], [7, IC, shard(.10, 3, 2.4)]], 'frosty+': [[22, IC, flake(.18, 5, 2.4)], [12, IC, shard(.16, 5, 3)]],
  rocky: [[11, RO, shard(.13, 2.8, 2.6)], [6, DU, puff(.16)]], 'rocky+': [[20, RO, shard(.20, 5, 4.4)], [14, DU, puff(.30, 3.4, .8, .8), -.6]],
  zappy: [[8, EL, { shape: 'bolt', r: .13, speed: 2.6, up: 1.4, life: .4 }], [8, CY, spark(.09, 4, 2)]], 'zappy+': [[12, EL, { shape: 'bolt', r: .16, speed: 4.6, up: 2.6, life: .55 }], [16, CY, spark(.10, 6, 3)]],
  shadow: [[10, SH, puff(.18, 1.8, .8, .7)], [4, LI, swirl(.16)]], 'shadow+': [[18, SH, puff(.23, 3.8, 1.2, .75)], [8, LI, swirl(.20, 2.6)]],
};
export const LOOP = {
  blobby: [[24, SL, drop(.10, .9, 1.4), .2], [8, SL, { shape: 'bubble', r: .08, speed: .6, up: 1, life: .7 }, .3]], 'blobby+': [[16, SL, drop(.15, 1.2, 1.8), .3], [9, SL, { shape: 'bubble', r: .15, speed: .9, up: 1.3, life: .8 }, .8, 1]],
  flamo: [[34, FI, flame(.16, .5, 1.1, .4), .24], [14, FI, spark(.05, 1.4, 1.4), .3]], 'flamo+': [[38, FI, flame(.24, .7, 1.8, .5), .3], [18, FI, spark(.07, 2, 2.4), .8, 1], [6, ['#5a4650', '#7a6068'], puff(.16, .5, 1.6, .8), 1.4]],
  frosty: [[14, IC, flake(.08, 1, .7), .7, 1]], 'frosty+': [[22, IC, { ...flake(.10, 1.6, .6), spread: 1.2 }, .8, 1], [8, IC, { ...spark(.09, .6, .5), spread: 1 }, .6, 1]],
  rocky: [[5, DU, puff(.08, .5, .4, .5), .1]], 'rocky+': [[16, RO, shard(.10, 1.4, 2.2), .1], [14, DU, puff(.17, .8, .6, .6), .1]],
  zappy: [[16, CY, { ...spark(.07, 1.8, 1.2), spread: .4 }, .7, 1], [5, EL, { shape: 'bolt', r: .09, speed: 1, up: .8, life: .25, spread: .4 }, .8, 1]], 'zappy+': [[22, CY, { ...spark(.09, 2.4, 1.6), spread: .6 }, .8, 1], [8, EL, { shape: 'bolt', r: .13, speed: 1.5, up: 1, life: .3, spread: .6 }, 1, 1]],
  shadow: [[16, SH, puff(.13, .4, .5, .6), .4], [3, LI, swirl(.09, .5), .7]], 'shadow+': [[24, SH, puff(.165, .6, .7, .65), .5], [6, LI, swirl(.14, .8), .9], [6, LI, spark(.07, 1.2, 1), .9, 1]],
};
export const END = {
  blobby: [[9, SL, drop(.12, 2.2, 1.6)], [4, SL, { shape: 'bubble', r: .12, speed: 1, up: 1, life: .7 }]], flamo: [[7, ['#8a7078', '#5f4a54'], puff(.16, 1.2, 1.2, .8)], [6, FI, spark(.06, 2, 1.4)]], frosty: [[9, IC, shard(.09, 2.4, 1.6)], [6, IC, flake(.08, 1.6, .8)]],
  rocky: [[9, RO, shard(.12, 2.4, 1.8)], [5, DU, puff(.16)]], zappy: [[9, CY, spark(.08, 3, 1.4)], [3, ['#cfc9e6'], puff(.12)]], shadow: [[8, SH, puff(.18, 1.4, .8, .7)], [4, LI, swirl(.12, 1.2)]],
};
const slime = [[9, SL, drop(.13, 2.6, 2.2)], [4, SL, { shape: 'bubble', r: .10, speed: 1.2, up: 1.4, life: .8 }]], burn = [[9, FI, flame(.17, 1.8, 1.6)], [6, FI, spark(.07, 3, 2)]], ice = [[8, IC, shard(.11, 2.8, 2.2)], [6, IC, flake(.10, 2, 1.2)]], shock = [[7, EL, { shape: 'bolt', r: .13, speed: 2.4, up: 1.4, life: .4 }], [7, CY, spark(.08, 3.4, 1.8)]], bonk = [[8, ST, star()], [5, DU, puff(.13)]], dark = [[6, SH, puff(.16, 1.4, .7)], [4, LI, swirl(.13)]];
export const HITFX = {
  slime, goo: slime, burn, lava: burn, chill: ice, freeze: ice, ice, shock, zap: shock, bonk, dark, quake: [[7, RO, shard(.12, 2.6, 2.6)], [6, DU, puff(.18, 1.8)], [4, ST, star(.10)]], hole: [[8, DU, puff(.14)], [4, RO, shard(.08, 2, 2)]],
  wet: [[11, ['#a6ecff', '#ffffff', '#6fd0f0'], drop(.11, 2.6, 2.6)], [4, ['#ffffff'], { shape: 'bubble', r: .1, speed: 1, up: 1.2, life: .8 }]], fooled: [[5, LI, swirl(.15, 1.4)], [4, ST, star(.09)]], boom: [[10, ST, star(.14, 3.6)], [7, ['#5a4a78', '#8f80a8'], puff(.22, 2)]],
  bug: [[5, ['#b06bff', '#ffd53d'], swirl(.13, 1.6)], [6, ST, star(.09)]], slip: [[8, ['#ffd53d', '#fff3b0'], star(.12, 3)], [4, ['#ffffff'], { shape: 'arc', r: .2, speed: 1.4, up: .8, life: .4, spin: 8 }]], mist: [[8, ['#dfe4ff', '#a9b4e8'], puff(.2, 1, .5, .8)]],
  block: [[9, ['#ffffff', '#ffe9a8'], spark(.12, 3.6, 2)], [5, RO, shard(.09, 2.6, 2)]], decoy: [[8, SH, puff(.18, 2)], [5, LI, swirl(.14, 1.6)]],
};
