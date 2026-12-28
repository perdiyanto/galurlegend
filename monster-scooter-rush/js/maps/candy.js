// MAP 3: CANDY KINGDOM (MEDIUM). Kelok mengalir di antara permen: jelly pemantul, lolipop berputar, cokelat lengket.
export const CANDY = {
  id: 'candy', desc: 'Kerajaan manis penuh jelly, donat, dan lolipop.', name: 'Candy Kingdom', level: 'Sedang', theme: 'candy', color: '#ff7ab8', width: 8.2, shoulder: 2.3, checkpoints: 12,
  points: [
    [62, -65, 0], [32, -67, 0], [2, -65, 0], [-28, -59, .4], [-52, -66, .8], [-77, -60, 1], [-89, -38, 1.2], [-78, -16, 1.6], [-54, -10, 2.2],   // lurus start, teluk barat
    [-31, -18, 3], [-11, -13, 4], [-6, 7, 5], [-20, 24, 5.8], [-46, 27, 6.4], [-67, 42, 6.4], [-63, 66, 5.6], [-38, 77, 4.6],                     // naik ke bukit es krim
    [-11, 71, 4], [10, 54, 3.6], [28, 40, 3.6], [52, 41, 3.8], [75, 52, 3.4], [93, 37, 2.6], [90, 13, 1.6], [70, -1, .8],                         // jembatan biskuit, teluk timur
    [54, -14, .4], [60, -32, 0], [83, -34, 0], [98, -48, 0], [88, -64, 0],                                                                          // S tajam, kembali
  ],
  pits: [{ pts: [[22, 92], [0, 63], [-12, 47]], w: 12 }, { pts: [[100, -12], [81, 7], [64, 24]], w: 12 }], depth: -5.5, water: -1.9, killY: -1.4,
  branches: [
    { name: 'Terowongan Permen', from: [-42, -64], to: [-34, -17], width: 3.8, pts: [[-62, -48, .9], [-65, -36, 1.3], [-56, -24, 2]] },
    { name: 'Jembatan Biskuit', from: [-24, 25], to: [-12, 71], width: 3.6, open: true, pts: [[-44, 38, 6.4], [-47, 50, 6], [-37, 62, 5]] },
    { name: 'Ramp Permen', from: [50, 41], to: [57, -20], width: 4, pts: [[66, 33, 3.7], [67, 20, 3.4], [61, 7, 1.2]], gaps: [[.45, .51]] },
  ],
  tunnels: [{ b: 0, f0: .32, f1: .7 }, { from: [-74, -13], to: [-58, -10] }],
  ramps: [{ b: 2, f: .425, len: 2.6, wid: 3.6, H: .7, must: 1 }, { near: [16, -66], lat: 1.9, len: 2.6, wid: 2.6, H: .6 }, { near: [38, 39.5], lat: -1.8, len: 2.4, wid: 2.4, H: .5 }],
  pads: [{ near: [44, -66], lat: 0 }, { near: [-86, -28], lat: 1.4 }, { near: [-24, 75], lat: -1.4 }, { near: [92, 24], lat: 0 }, { b: 2, f: .28, wid: 2.4 }],
  orbs: [{ near: [28.1, -67], lats: [-2.2, 0, 2.2] }, { near: [-83.5, -52.8], lats: [-2.4, -.8, .8, 2.4] }, { near: [-7.9, -8.2], lats: [-2.2, 0, 2.2] }, { near: [-61.9, 67.2], lats: [-2.4, -.8, .8, 2.4] }, { near: [51.4, 40.8], lats: [-2.2, 0, 2.2] }, { near: [63.7, -5.2], lats: [-2.4, -.8, .8, 2.4] }, { b: 0, f: 0.36, lats: [0] }, { b: 1, f: 0.5, lats: [0] }, { b: 2, f: 0.68, lats: [0] }], // Monster Orb: satu baris melintang tiap titik
  hazards: [
    { kind: 'roll', skin: 'gum', near: [-20, -60], lat: -1, span: 30, D: 6, T: 8, sway: 2, r: .8, top: 1.5 }, { kind: 'roll', skin: 'gum', near: [89, -42], lat: .5, span: 20, D: 5, T: 9, sway: 1.6, r: .8, top: 1.5 },
    { kind: 'spin', skin: 'lolly', near: [-20, -17], lat: 0, hl: 2.3, r: .32, T: 3.4, top: 1.2 }, { kind: 'spin', skin: 'lolly', near: [64, 47], lat: 0, hl: 2.3, r: .32, T: -3.8, top: 1.2 },
    { kind: 'post', skin: 'donut', near: [-64, -64.5], lat: 1.4, r: 1, hl: .35, top: 2 }, { kind: 'post', skin: 'donut', near: [-66, 57], lat: -1.6, r: 1, hl: .35, top: 2 }, { kind: 'shuttle', skin: 'donut', near: [57, -26], lat: 0, a: 3, T: 7, r: 1, top: 2 },
    { kind: 'patch', skin: 'choco', near: [-88, -44], lat: -1.8, len: 5, wid: 2.8, top: .58 }, { kind: 'patch', skin: 'choco', near: [-34, 26], lat: 1.6, len: 5, wid: 3, top: .58 }, { kind: 'patch', skin: 'choco', near: [84, 47], lat: -1.8, len: 5, wid: 2.8, top: .58 }, { kind: 'patch', skin: 'choco', b: 0, f: .78, lat: .9, len: 3, wid: 1.8, top: .6 },
    { kind: 'bounce', skin: 'jelly', near: [-9, 1], lat: 1.6, r: 1.05, up: 4.6 }, { kind: 'bounce', skin: 'jelly', near: [22, 44], lat: 1.4, r: 1.05, up: 4.6 }, { kind: 'bounce', skin: 'jelly', near: [74, -35], lat: -1.4, r: 1.05, up: 4.6 },
  ],
  cones: [],
};
