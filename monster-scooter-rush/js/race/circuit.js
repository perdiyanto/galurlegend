// Data sirkuit "Ngarai Toska" (lintasan uji Phase 3). Map lain cukup membuat berkas data seperti ini.
// points: [x, z, tinggi], searah balapan; titik pertama = garis start/finish.
export const CIRCUIT = {
  name: 'Ngarai Toska', width: 7.4, shoulder: 2.6, checkpoints: 12,
  points: [
    [-58, -8, 0], [-58, 12, 0], [-57, 30, .6], [-47, 45, 2], [-29, 50, 4], [-11, 44, 6], [1, 29, 7.2], [6, 12, 7.2],   // lurus start, kiri, menanjak, kanan
    [18, 1, 6.6], [34, 4, 5.8], [45, 17, 5.2], [51, 34, 5], [63, 46, 5], [78, 42, 4.8], [85, 26, 4],                  // S di atas bukit
    [85, 6, 1.6], [82, -15, 0], [69, -33, 0], [48, -40, 0], [28, -35, 0], [12, -27, 0], [-4, -29, 0],                  // turunan, jembatan
    [-17, -42, 0], [-34, -53, 0], [-51, -46, 0], [-58, -28, 0],
  ],
  pit: { x: 12, z: -30, rx: 17, rz: 25, depth: -5.5 }, water: -1.9, killY: -1.5,
  // near: titik terdekat di jalan, lat: geser ke kiri (+)
  ramps: [{ near: [85, 1], lat: 0, len: 2.6, wid: 2.6, H: .55 }, { near: [52, -39.5], lat: -1.7, len: 2.4, wid: 2.4, H: .6 }, { near: [-58, 20], lat: 1.9, len: 2.2, wid: 2.2, H: .45 }],
  cones: [{ near: [-20, -45], lat: 2.6 }, { near: [-22, -46.5], lat: 2.6 }, { near: [40, 10], lat: -2.8 }, { near: [42, 12.5], lat: -2.8 }, { near: [71, 45.5], lat: 2.7 }, { near: [73.5, 44.8], lat: 2.7 }],
};
// setelan motor saat balapan: lebih kencang & lebih pemaaf daripada mode latihan
export const RACE_TUNE = { maxSpeed: 11, pushGain: 2.15, drag: .26, airDrag: .009, turn: 1.95, highSpeedTurn: .34, brake: 6.5, crashSpeed: 6.6, crashRate: 1.45 };
