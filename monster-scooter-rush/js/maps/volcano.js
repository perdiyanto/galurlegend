// MAP 2: LAVA VOLCANO (MEDIUM). Mendaki lereng, menembus gua, lalu turun lewat jembatan yang runtuh berkala.
export const VOLCANO = {
  id: 'volcano', desc: 'Bola api, lava, dan jembatan yang bisa runtuh.', name: 'Lava Volcano', level: 'Sedang', theme: 'volcano', color: '#ff7a2c', width: 7.8, shoulder: 2.2, checkpoints: 12,
  points: [
    [-62, -62, 0], [-32, -63, 0], [0, -62, 0], [30, -60, 0], [58, -52, .6], [75, -34, 1.6], [66, -13, 2.8], [44, -10, 3.8], [22, -17, 4.6],   // lurus start, putar balik mendaki
    [2, -12, 5.4], [-4, 8, 6.4], [13, 23, 7.2], [40, 20, 7.6], [64, 26, 8], [79, 44, 7.6], [70, 65, 6.4], [46, 71, 5.6], [20, 62, 5.4],          // gua, puncak, jembatan batu
    [-6, 63, 5], [-28, 50, 4.2], [-34, 26, 3], [-52, 10, 2], [-78, 7, 1.2], [-93, -14, .6], [-91, -40, 0], [-80, -57, 0],                        // jembatan runtuh, kembali
  ],
  pits: [{ pts: [[-20, -8], [-43, 18], [-70, 48]], w: 13 }, { pts: [[24, 94], [33, 67], [38, 46], [52, 40]], w: 12 }, { x: -66, z: -22, rx: 10, rz: 9 }], depth: -5.5, water: -1.9, killY: -1.3,
  branches: [
    { name: 'Terowongan Rahasia', from: [36, -59], to: [-2, 0], width: 3.6, pts: [[50, -43, 1], [40, -31, 2.4], [20, -28, 4], [6, -22]] },
    { name: 'Lompatan Lava', from: [44, 20], to: [-4, 63], width: 4, pts: [[57, 34, 7.9], [40, 45, 7.8], [22, 51, 5.8]], gaps: [[.47, .53]] },
    { name: 'Ramp Batu', from: [-50, 11], to: [-74, -60], width: 4, pts: [[-63, -6, 1.6], [-67, -20, 1.6], [-71, -38, .2]], gaps: [[.45, .505]] },
  ],
  tunnels: [{ from: [-4, 4], to: [32, 21] }, { b: 0, f0: .3, f1: .72 }],
  ramps: [{ b: 1, f: .445, len: 2.8, wid: 3.6, H: .75, must: 1 }, { b: 2, f: .425, len: 2.6, wid: 3.6, H: .7, must: 1 }, { near: [-10, -62.5], lat: 1.8, len: 2.6, wid: 2.6, H: .6 }],
  pads: [{ near: [14, -61.5], lat: -1.4 }, { near: [8, 62], lat: 0 }, { near: [-88, -4], lat: 1 }, { b: 1, f: .3, wid: 2.4 }, { b: 2, f: .3, wid: 2.4 }],
  orbs: [{ near: [-28, -63], lats: [-2.2, 0, 2.2] }, { near: [69.9, -42.6], lats: [-2.4, -.8, .8, 2.4] }, { near: [0.8, -10.7], lats: [-2.2, 0, 2.2] }, { near: [69.6, 30.1], lats: [-2.4, -.8, .8, 2.4] }, { near: [18, 61.8], lats: [-2.2, 0, 2.2] }, { near: [-61.9, 8.7], lats: [-2.4, -.8, .8, 2.4] }, { b: 0, f: 0.5, lats: [0] }, { b: 1, f: 0.7, lats: [0] }, { b: 2, f: 0.67, lats: [0] }], // Monster Orb: satu baris melintang tiap titik
  hazards: [
    { kind: 'fall', skin: 'fireball', spots: [{ near: [44, -57], lat: 1.6 }, { near: [53, -54], lat: -1.6 }, { near: [62, -49], lat: .4 }], r: 1.35, T: 2.6, warn: 1.5, effect: 'lava' },
    { kind: 'fall', skin: 'fireball', spots: [{ near: [76, 38], lat: -1.6 }, { near: [79, 47], lat: 1.4 }, { near: [76, 57], lat: -.6 }], r: 1.35, T: 2.6, ph: 1.2, warn: 1.5, effect: 'lava' },
    { kind: 'jet', skin: 'geyser', near: [0, 15], lat: 1.9, r: 1.1, T: 3.4, on: 1.4, effect: 'lava' }, { kind: 'jet', skin: 'geyser', near: [22, 23], lat: -1.9, r: 1.1, T: 3.4, on: 1.4, ph: 1.7, effect: 'lava' }, { kind: 'jet', skin: 'geyser', near: [-92, -28], lat: 2, r: 1.1, T: 3.8, on: 1.4, effect: 'lava' },
    { kind: 'roll', skin: 'boulder', near: [50, -10], lat: -1, span: 26, D: 5.5, T: 7.5, sway: 1.8, r: .72, top: 1.4 }, { kind: 'roll', skin: 'boulder', b: 0, f: .8, lat: 0, span: 16, D: 5, T: 11, r: .55, top: 1 },
    { kind: 'collapse', skin: 'bridge', near: [-43, 18], len: 9, dir: 1, T: 9, down: 3.6 },
    { kind: 'hole', skin: 'lavahole', near: [-22, -63], lat: -1.8, r: .8, effect: 'lava' }, { kind: 'hole', skin: 'lavahole', near: [-86, -50], lat: -1.4, r: .8, effect: 'lava' }, { kind: 'hole', skin: 'lavahole', near: [54, 22.5], lat: -2, r: .8, effect: 'lava' },
  ],
  cones: [],
};
