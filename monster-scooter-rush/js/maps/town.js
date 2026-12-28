// MAP 1: MONSTER TOWN (EASY). Kota monster: jalan lebar, tikungan ramah, tiga jalan pintas.
export const TOWN = {
  id: 'town', desc: 'Kota ceria dengan jalan lebar dan tiga gang pintas.', name: 'Monster Town', level: 'Mudah', theme: 'town', color: '#4fc9ad', width: 8.4, shoulder: 2.4, checkpoints: 12,
  points: [
    [-74, -34, 0], [-74, -12, 0], [-74, 12, 0], [-71, 36, .4], [-56, 54, 1], [-34, 58, 1.4], [-13, 48, 1.6], [-2, 30, 2], [6, 10, 2.6], [18, -6, 2.4],   // jalan utama, bundaran, jembatan kanal
    [38, -10, 2.8], [54, 3, 3.6], [60, 25, 4.6], [74, 43, 5], [95, 44, 4.6], [109, 28, 3.6], [110, 5, 2], [106, -19, .6],                           // bukit pasar
    [92, -42, 0], [69, -53, 0], [45, -48, 0], [24, -43, 0], [9, -58, 0], [-8, -76, 0], [-33, -87, 0], [-59, -85, 0], [-74, -71, 0], [-75, -52, 0],                // terowongan, taman, kembali
  ],
  pits: [{ pts: [[-34, 6], [-14, 12], [4, 17], [22, 20], [36, 24]], w: 11 }, { x: -24, z: -45, rx: 11, rz: 11 }], depth: -5.5, water: -1.9, killY: -1.4,
  branches: [
    { name: 'Gang Sempit', from: [-74, 2], to: [-6, 38], width: 3.4, pts: [[-60, 24, .4], [-44, 34, .9], [-28, 38, 1.3]] },
    { name: 'Lorong Pasar', from: [57, 11], to: [109, -8], width: 4, pts: [[71, 22, 4.2], [83, 19, 3.6], [96, 10, 2.7]] },
    { name: 'Lompatan Taman', from: [24, -43], to: [-74, -38], width: 4, pts: [[4, -42, .5], [-14, -43.5, 1.5], [-34, -46, .8], [-54, -50, .1]], gaps: [[.42, .457]] },
  ],
  tunnels: [{ from: [38, -47], to: [16, -45] }, { b: 0, f0: .66, f1: .8 }],
  ramps: [{ near: [110, 12], lat: 0, len: 2.8, wid: 3, H: .55 }, { near: [-46, 57], lat: 1.8, len: 2.4, wid: 2.4, H: .5 }, { b: 2, f: .385, len: 2.8, wid: 3.6, H: .75, must: 1 }],
  pads: [{ near: [-74, -4], lat: 0 }, { near: [48, -4], lat: 1.6 }, { near: [100, -31], lat: 0 }, { near: [57, -51], lat: -1.8 }, { b: 2, f: .26, wid: 2.4 }, { b: 0, f: .5, wid: 2.2 }],
  orbs: [{ near: [-74.2, 5], lats: [-2.2, 0, 2.2] }, { near: [-18.1, 51.8], lats: [-2.4, -.8, .8, 2.4] }, { near: [39.8, -9.4], lats: [-2.2, 0, 2.2] }, { near: [108.8, 28.5], lats: [-2.4, -.8, .8, 2.4] }, { near: [70.1, -52.8], lats: [-2.2, 0, 2.2] }, { near: [-13.1, -79.2], lats: [-2.4, -.8, .8, 2.4] }, { b: 0, f: 0.34, lats: [0] }, { b: 1, f: 0.5, lats: [-.9, .9] }, { b: 2, f: 0.64, lats: [0] }], // Monster Orb: satu baris melintang tiap titik
  hazards: [
    { kind: 'shuttle', skin: 'cart', near: [-28, 56.5], lat: 0, a: 4, T: 7.5, r: .75, hl: .75, top: 1.5 },            // mobil roti melintas
    { kind: 'shuttle', skin: 'cart', near: [83, 46], lat: 0, a: 4, T: 8.5, ph: 3, r: .75, hl: .75, top: 1.5 },
    { kind: 'roll', skin: 'bin', near: [34, -45], lat: 1.2, span: 26, D: 7, T: 9, sway: 1.6, r: .45, hl: .35, top: .85 },   // tempat sampah menggelinding
    { kind: 'hole', skin: 'pothole', near: [-74, 24], lat: -1.8, r: .7, effect: 'hole' }, { kind: 'hole', skin: 'pothole', near: [30, -10], lat: 1.6, r: .7, effect: 'hole' }, { kind: 'hole', skin: 'pothole', near: [-42, -88], lat: -1.4, r: .7, effect: 'hole' }, { kind: 'hole', skin: 'pothole', b: 1, f: .6, lat: .8, r: .6, effect: 'hole' },
    { kind: 'jet', skin: 'pipe', near: [80, -50], lat: 2.2, r: 1.1, T: 3.6, on: 1.6, effect: 'wet' }, { kind: 'jet', skin: 'pipe', near: [-68, -79], lat: -2.4, r: 1.1, T: 4.2, on: 1.6, ph: 1, effect: 'wet' },
    { kind: 'break', skin: 'fence', b: 0, f: .6, wid: 3.4 }, { kind: 'break', skin: 'fence', b: 1, f: .42, wid: 4 }, { kind: 'break', skin: 'fence', near: [108, -10], lat: 2.4, wid: 3 },
  ],
  cones: [{ near: [-60, 50], lat: 3 }, { near: [-58, 52], lat: 3 }, { near: [66, 36], lat: -3 }, { near: [68, 38], lat: -3 }, { b: 0, f: .3, lat: 1 }, { b: 0, f: .4, lat: -1 }],
};
