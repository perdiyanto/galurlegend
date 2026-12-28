// Area uji Phase 2 (data): jalan lurus, tikungan kiri & kanan, tanjakan, turunan, ramp, rintangan.
export const BOUND = 30;
const { PI, sin } = Math, ss = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// garis tengah jalan (tertutup). Searah jalan: utara di barat, tikungan S di utara, bukit di timur, ramp di selatan.
export const ROAD = [[-20, -12], [-20, -6], [-20, 0], [-20, 6], [-20, 11], [-17, 17.5], [-11, 20], [-5.5, 17.5], [-3.2, 12], [1.5, 8.6], [6.8, 11.5], [9.2, 17], [14, 19.4], [19, 16.5], [21, 11], [21, 5], [21, 0], [21, -5], [21, -11], [17.5, -18.5], [11, -21], [5, -21], [0, -21], [-5, -21], [-11, -20.6], [-17, -18]];
export const ROAD_W = 3.4;
export const SPAWN = { x: -20, z: -11, heading: 0 };

const HILL = { up: 5.2, top: 3, H: 1.25 };
const bump = (z) => ({ kind: 'bump', x: -20, z, ang: 0, len: .55, wid: 3.4, h: (u) => .055 * sin(u / .55 * PI) ** 2 });
export const SURFACES = [
  { kind: 'hill', x: 21, z: 0, ang: PI, len: HILL.up * 2 + HILL.top, wid: 3.6, h: (u) => HILL.H * (ss(u / HILL.up) - ss((u - HILL.up - HILL.top) / HILL.up)) },
  { kind: 'ramp', x: 7, z: -21, ang: -PI / 2, len: 2.3, wid: 2.2, h: (u) => .6 * (Math.max(0, u) / 2.3) ** 1.55 },
  bump(-3), bump(-1.7), bump(-.4),
  { kind: 'block', x: -20, z: 5, ang: 0, len: .34, wid: 1.7, h: () => .17 },
  { kind: 'block', x: -20, z: 10, ang: 0, len: .34, wid: 1.7, h: () => .22 },
  { kind: 'block', x: 6, z: -4, ang: .6, len: 2.6, wid: 2.6, h: () => .30 }, // panggung rendah untuk latihan lompat
];
export const POSTS = [[-9, -3, .38], [-7.6, 4.4, .38], [9, 3.2, .38], [-10.5, 9, .38], [1, -9.5, .38]].map(([x, z, r]) => ({ x, z, r, top: .82 }));
export const CONES = [-3, -5.6, -8.2, -10.8].map((x, i) => ({ x, z: -21 + (i % 2 ? .55 : -.55), r: .16 }))
  .concat([[-4.4, 14.9], [7.4, 14.2], [3.6, 9.9]].map(([x, z]) => ({ x, z, r: .16 })));
