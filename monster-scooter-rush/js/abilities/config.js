// Data kemampuan tiap monster. Semua perilaku dirakit dari bahan umum di bawah, jadi menyetel atau
// menambah kemampuan cukup dengan mengubah angka / bahan di sini (sistemnya ada di system.js).
//
// Bahan:  dur lama aktif (dtk) | top pengali kecepatan maks | thrust tenaga dorong (m/dtk2) | grip kendali
//         mass berat saat berbenturan | surge tambahan kecepatan sekali | resist pengali lama gangguan lawan
//         scale besar tubuh | shield jumlah tahanan | clones jumlah bayangan
//         trail jejak di lintasan | aura gangguan jarak dekat | wave gelombang sekali | strike sambaran berulang
//         shot tembakan mengikuti jalan | bolt petir seketika ke depan
// use:    kapan AI memakainya: 'straight' (jalan lurus) | 'ahead' (ada lawan di depan) | 'near' (ada lawan dekat)
export const EFFECTS = { // gangguan ke lawan. Singkat, dan tidak pernah menjatuhkan.
  slime: { label: 'Terpeleset lendir', color: '#7ff0b8', t: 1.1, top: .74, grip: .8 },
  burn: { label: 'Terbakar', color: '#ff7a2c', t: 1.3, top: .78 },
  chill: { label: 'Kedinginan', color: '#a9e6ff', t: 1.8, top: .64, hit: .82 },
  freeze: { label: 'Membeku', color: '#a9e6ff', t: 2.1, top: .62, grip: .7, hit: .8 },
  quake: { label: 'Terguncang', color: '#e0c39a', t: 1.4, top: .66, hit: .62, hop: 2.1 },
  shock: { label: 'Tersetrum', color: '#ffe14d', t: 1.0, top: .7, push: 0, grip: .7, hit: .74 },
  zap: { label: 'Tersetrum', color: '#ffe14d', t: 1.0, top: .68, push: 0, grip: .7, hit: .72 },
  fooled: { label: 'Terkecoh', color: '#b78cff', t: 1.2, top: .8, wobble: .35 },
  // gangguan dari rintangan lintasan
  bonk: { label: 'Terpental!', color: '#ffe9b8', t: .8, top: .7, hit: .45, hop: 1.7 },
  hole: { label: 'Terperosok!', color: '#c9b3a0', t: .5, top: .8, hit: .72, hop: 1.5 },
  wet: { label: 'Basah kuyup!', color: '#8fe0ff', t: 1, top: .78, grip: .72 },
  lava: { label: 'Kepanasan!', color: '#ff7a2c', t: 1.1, top: .72, hit: .5, hop: 2.6 },
  // gangguan dari item Monster Orb. spin: putaran badan (tampilan), sway: setir goyang untuk siapa pun
  boom: { label: 'Kena bom!', color: '#ff8a3c', t: 1.2, top: .66, hit: .42, hop: 2.4, spin: 1 },
  goo: { label: 'Licin!', color: '#5fe6a4', t: 1.2, top: .7, hit: .8, grip: .4, sway: .5 },
  bug: { label: 'Diserbu serangga!', color: '#b06bff', t: 1.1, top: .66, hit: .5, sway: .25 },
  ice: { label: 'Beku!', color: '#a9e6ff', t: 1.7, top: .62, hit: .78 },
  slip: { label: 'Terpeleset!', color: '#ffd53d', t: 1.1, top: .6, hit: .55, grip: .3, sway: .4, spin: 2 },
  mist: { label: 'Berkabut!', color: '#c5cdf5', t: 1.5, top: .86, wobble: .35, blind: true },
  dark: { label: 'Gelap!', color: '#7a4be0', t: 2.2, top: .74, wobble: .45, blind: true },
};
const trail = (kind, effect, every, r, life) => ({ kind, effect, every, r, life });

export const ABILITIES = {
  blobby: {
    skill: { name: 'Slime Burst', desc: 'Melesat, meninggalkan jejak lendir licin', cd: 11, use: 'straight', dur: 1.7, top: 1.26, thrust: 6, trail: trail('slime', 'slime', 2.3, .95, 5) },
    ultimate: { name: 'Giant Slime', desc: 'Jadi raksasa lendir: kencang dan sulit dihentikan', use: 'straight', dur: 6, top: 1.24, thrust: 4.5, scale: 1.75, mass: 3.2, resist: .3 },
  },
  flamo: {
    skill: { name: 'Fire Dash', desc: 'Akselerasi api yang membakar lawan terdekat', cd: 12, use: 'straight', dur: 1.4, top: 1.27, thrust: 9, aura: { r: 2.8, effect: 'burn' } },
    ultimate: { name: 'Inferno Rush', desc: 'Kecepatan tertinggi dan jalur api di lintasan', use: 'straight', dur: 4.8, top: 1.33, thrust: 6.5, aura: { r: 2.4, effect: 'burn' }, trail: trail('fire', 'burn', 2.6, 1, 4) },
  },
  frosty: {
    skill: { name: 'Ice Shot', desc: 'Bola es yang memperlambat lawan di depan', cd: 9, use: 'ahead', dur: 1.5, top: 1.24, thrust: 7, shot: { speed: 13, range: 30, effect: 'chill' } },
    ultimate: { name: 'Frozen World', desc: 'Gelombang es; lintasan di sekitar membeku', use: 'near', dur: 5.4, top: 1.29, thrust: 4.5, wave: { r: 15, effect: 'freeze' }, trail: trail('ice', 'freeze', 3.4, 2.1, 5) },
  },
  rocky: {
    skill: { name: 'Rock Shield', desc: 'Perisai batu menahan dua serangan', cd: 12, use: 'near', dur: 5, top: 1.16, thrust: 4, shield: 2, mass: 2.2 },
    ultimate: { name: 'Earthquake', desc: 'Hantam tanah, guncang semua pembalap di sekitar', use: 'near', dur: 4.2, top: 1.3, thrust: 6, surge: 1.5, mass: 2.2, wave: { r: 17, effect: 'quake' } },
  },
  zappy: {
    skill: { name: 'Thunder Bolt', desc: 'Petir ke depan yang menyetrum satu lawan', cd: 9.5, use: 'ahead', dur: 1.8, top: 1.28, thrust: 9, bolt: { range: 24, effect: 'shock' } },
    ultimate: { name: 'Thunder Storm', desc: 'Badai menyambar beberapa lawan di sekitar', use: 'near', dur: 5.6, top: 1.34, thrust: 6.5, strike: { r: 18, every: .85, effect: 'zap' } },
  },
  shadow: {
    skill: { name: 'Shadow Clone', desc: 'Dua bayangan palsu mengecoh serangan lawan', cd: 12, use: 'near', dur: 4.5, top: 1.08, thrust: 3, clones: 2, wave: { r: 7, effect: 'fooled' } },
    ultimate: { name: 'Dark Dimension', desc: 'Kegelapan menutup pandangan lawan, Shadow melesat', use: 'near', dur: 5, top: 1.26, thrust: 5, aura: { r: 14, effect: 'dark' } },
  },
};
export const ENERGY = { max: 100, perSecond: 1.25, checkpoint: 2.2, hit: 7, block: 8, trailing: .07 }; // trailing: bonus isi per posisi di belakang juara 1
export const GUARD = { immune: 1.8, cast: .55, castUltimate: 1.0 }; // immune: kebal sejenak setelah terkena gangguan
