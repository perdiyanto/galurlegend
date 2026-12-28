// Katalog skuter: model, pilihan komponen, warna, statistik, harga, dan upgrade. Murni data + rumus.
// Model baru = satu entri di SCOOTERS. Bentuk komponen baru = satu fungsi di build.js + satu baris di OPTIONS.
export const COLORS = [
  ['merah', 'Merah', '#ff4a36'], ['oranye', 'Oranye', '#ff8420'], ['kuning', 'Kuning', '#ffc42e'], ['hijau', 'Hijau', '#58c838'], ['toska', 'Toska', '#17b8a4'], ['biru', 'Biru', '#2f8df5'],
  ['langit', 'Biru es', '#9fe2ff'], ['ungu', 'Ungu', '#7d48e0'], ['pink', 'Pink', '#ff6fae'], ['putih', 'Putih', '#f6f3ff'], ['batu', 'Abu batu', '#8c8796'], ['hitam', 'Hitam', '#2d2348'], ['perak', 'Perak', '#dfe6ee'],
];
export const hex = (id) => (COLORS.find((c) => c[0] === id) || COLORS[0])[2];
const color = COLORS.map(([id, name]) => [id, name]);

// Komponen yang bisa diganti. Tiap baris: [id, nama]
export const PARTS = [
  { tab: 'Bodi', rows: [
    { key: 'color', label: 'Warna bodi', color: true, options: color },
    { key: 'deck', label: 'Bentuk deck', options: [['klasik', 'Klasik'], ['gembul', 'Gembul'], ['lidah', 'Lidah api'], ['heksa', 'Kristal'], ['bongkah', 'Bongkah'], ['walet', 'Ekor walet']] },
    { key: 'pattern', label: 'Motif', options: [['polos', 'Polos'], ['garis', 'Garis'], ['totol', 'Totol'], ['petir', 'Petir'], ['api', 'Api'], ['catur', 'Catur']] },
    { key: 'ornament', label: 'Ornamen', options: [['tanpa', 'Tanpa'], ['sirip', 'Sirip'], ['api', 'Kobaran'], ['kristal', 'Kristal'], ['batu', 'Bebatuan'], ['duri', 'Duri']] }] },
  { tab: 'Roda', rows: [
    { key: 'wheel', label: 'Bentuk roda', options: [['klasik', 'Lima jari'], ['mata', 'Mata monster'], ['pusar', 'Pusaran'], ['bintang', 'Bintang es'], ['tapak', 'Tapak batu'], ['sabit', 'Sabit'], ['cakram', 'Cakram']] },
    { key: 'wheelColor', label: 'Warna roda', color: true, options: color },
    { key: 'wheelFx', label: 'Efek roda', options: [['tanpa', 'Tanpa'], ['cahaya', 'Cincin cahaya'], ['komet', 'Komet'], ['pelangi', 'Pelangi']] }] },
  { tab: 'Stang', rows: [
    { key: 'bar', label: 'Model stang', options: [['lurus', 'Lurus'], ['tanduk', 'Tanduk'], ['sayap', 'Sayap V'], ['kristal', 'Kristal'], ['batu', 'Batu'], ['sabit', 'Sabit']] },
    { key: 'barColor', label: 'Warna stang', color: true, options: color }] },
  { tab: 'Aksesori', rows: [
    { key: 'lamp', label: 'Lampu', options: [['tanpa', 'Tanpa'], ['bulat', 'Bulat'], ['ganda', 'Ganda'], ['kristal', 'Kristal']] },
    { key: 'wings', label: 'Sayap', options: [['tanpa', 'Tanpa'], ['burung', 'Burung'], ['kelelawar', 'Kelelawar'], ['api', 'Api']] },
    { key: 'sticker', label: 'Stiker', options: [['tanpa', 'Tanpa'], ['bintang', 'Bintang'], ['petir', 'Petir'], ['hati', 'Hati'], ['bulan', 'Bulan']] },
    { key: 'charm', label: 'Ornamen monster', options: [['tanpa', 'Tanpa'], ['mata', 'Mata'], ['tanduk', 'Tanduk'], ['taring', 'Taring']] },
    { key: 'trail', label: 'Jejak', options: [['tanpa', 'Tanpa'], ['bintang', 'Bintang'], ['api', 'Api'], ['salju', 'Salju'], ['lendir', 'Lendir'], ['bayangan', 'Bayangan']] }] },
];
export const ROWS = PARTS.flatMap((p) => p.rows);

const base = { color: 'merah', deck: 'klasik', pattern: 'garis', ornament: 'tanpa', wheel: 'klasik', wheelColor: 'kuning', wheelFx: 'tanpa', bar: 'lurus', barColor: 'perak', lamp: 'tanpa', wings: 'tanpa', sticker: 'tanpa', charm: 'tanpa', trail: 'tanpa' };
const define = (id, name, desc, price, stats, look) => ({ id, name, desc, price, stats, look: { ...base, ...look }, icon: `assets/icons/scooter-${id}.png` });
// stats 1..10, 5 = netral, total selalu 20 seperti monster. price 0 = milik pemain sejak awal
export const SCOOTERS = [
  define('classic', 'Classic Scooter', 'Sederhana dan seimbang, cocok untuk pemula', 0, { speed: 5, acceleration: 5, handling: 5, stability: 5 }, {}),
  define('monster', 'Monster Scooter', 'Bermata jenaka dan lincah saat berangkat', 250, { speed: 4, acceleration: 6, handling: 6, stability: 4 }, { color: 'hijau', deck: 'gembul', pattern: 'totol', wheel: 'mata', wheelColor: 'pink', bar: 'tanduk', barColor: 'hijau', charm: 'mata', ornament: 'duri' }),
  define('flame', 'Flame Scooter', 'Kobaran api untuk yang suka ngebut', 350, { speed: 6, acceleration: 6, handling: 4, stability: 4 }, { color: 'merah', deck: 'lidah', pattern: 'api', wheel: 'pusar', wheelColor: 'oranye', bar: 'sayap', barColor: 'oranye', ornament: 'api', wings: 'api' }),
  define('ice', 'Ice Scooter', 'Kristal es yang gesit di tikungan', 350, { speed: 5, acceleration: 4, handling: 7, stability: 4 }, { color: 'biru', deck: 'heksa', pattern: 'polos', wheel: 'bintang', wheelColor: 'langit', bar: 'kristal', barColor: 'putih', ornament: 'kristal', lamp: 'kristal' }),
  define('rock', 'Rock Scooter', 'Kokoh, sulit digeser lawan', 450, { speed: 5, acceleration: 4, handling: 4, stability: 7 }, { color: 'batu', deck: 'bongkah', pattern: 'polos', wheel: 'tapak', wheelColor: 'oranye', bar: 'batu', barColor: 'batu', ornament: 'batu', lamp: 'ganda' }),
  define('shadow', 'Shadow Scooter', 'Gelap, misterius, melaju tenang', 600, { speed: 6, acceleration: 5, handling: 5, stability: 4 }, { color: 'hitam', deck: 'walet', pattern: 'petir', wheel: 'sabit', wheelColor: 'ungu', wheelFx: 'cahaya', bar: 'sabit', barColor: 'ungu', ornament: 'duri', wings: 'kelelawar', trail: 'bayangan' }),
];
export const scooter = (id) => SCOOTERS.find((x) => x.id === id) || SCOOTERS[0];

// ---- upgrade: jenis, langkah, dan batasnya sama untuk semua skuter, jadi tidak ada yang jauh lebih kuat ----
export const UPGRADE = { max: 5, step: .4, cost: [40, 70, 110, 160, 220] };
export const nextCost = (level) => level >= UPGRADE.max ? null : UPGRADE.cost[level];
export const scooterStats = (id, levels = {}) => Object.fromEntries(Object.entries(scooter(id).stats).map(([k, v]) => [k, v + (levels[k] || 0) * UPGRADE.step]));
export { REWARD } from '../progress/config.js';
export const cleanLook = (id, look) => { const d = scooter(id).look; return Object.fromEntries(ROWS.map((r) => [r.key, r.options.some((o) => o[0] === look?.[r.key]) ? look[r.key] : d[r.key]])); };
// Komponen gratis: warna, "tanpa", "polos", bawaan Classic, dan bawaan skuter yang sudah dimiliki. Sisanya dibeli di Toko.
export const partFree = (key, id, owned) => ROWS.find((r) => r.key === key)?.color || id === 'tanpa' || id === 'polos' || base[key] === id || [...owned].some((s) => scooter(s).look[key] === id);
