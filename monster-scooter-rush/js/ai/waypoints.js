// Waypoint tiap map: dibuat sekali dari TrackLine, jadi map baru otomatis punya waypoint.
// Tiap titik: s jarak, lat garis balap (kiri +), v laju aman (m/dtk, sudah memperhitungkan jarak rem),
// k kelengkungan (kiri +), jump = tepi celah yang harus dilompati. routes[0] jalur utama, routes[b + 1] jalan pintas b.
const { min, max, abs, sqrt, hypot, round, sin, cos } = Math, clamp = (x, a, b) => min(b, max(a, x));
export const YAW = 1.06, BRAKE = 3.2, VMAX = 30; // laju putar nyaman (rad/dtk) dan perlambatan rem

export class Waypoints {
  constructor(line, step = 3) {
    this.line = line; const n = round(line.length / step); this.step = line.length / n;
    this.routes = [this.build([...Array(n)].map((_, i) => line.sample(i * this.step)).map((p, i) => ({ ...p, s: i * this.step, b: -1 })), true)];
    line.branches.forEach((B, b) => { const m = round(B.length / step), W = []; for (let i = 0; i <= m; i++) { const j = min(B.n - 1, round(i / m * (B.n - 1))), s = (B.s0 + B.d[j]) % line.length; W.push({ x: line.X[B.i0 + j], z: line.Z[B.i0 + j], y: line.Y[B.i0 + j], heading: line.H[B.i0 + j], i: B.i0 + j, s, d: B.d[j], b }); } const R = this.build(W, false); R.len = B.length; this.routes.push(R); });
    this.cuts = line.branches.map((B, b) => this.value(B, b));
  }
  // jalan pintas sempit: laju tikungannya lebih hati-hati (.86)
  build(W, loop) { // garis balap: meluruskan jalan sejauh lebar aspal mengizinkan (memotong sisi dalam tikungan)
    const L = this.line, n = W.length, at = (i) => (loop ? (i + n) % n : clamp(i, 0, n - 1)), lat = new Float64Array(n), lim = W.map((p) => (loop ? L.half[p.i] - (L.open[p.i] ? 2 : 1.35) : 0));
    if (loop) for (let k = 0; k < 160; k++) for (let i = 0; i < n; i++) { const a = at(i - 1), c = at(i + 1), nx = cos(W[i].heading), nz = -sin(W[i].heading), mx = (W[a].x + cos(W[a].heading) * lat[a] + W[c].x + cos(W[c].heading) * lat[c]) / 2 - W[i].x, mz = (W[a].z - sin(W[a].heading) * lat[a] + W[c].z - sin(W[c].heading) * lat[c]) / 2 - W[i].z; lat[i] = clamp(lat[i] + (mx * nx + mz * nz - lat[i]) * .6, -lim[i], lim[i]); }
    const P = W.map((p, i) => ({ ...p, lat: lat[i], px: p.x + cos(p.heading) * lat[i], pz: p.z - sin(p.heading) * lat[i], jump: !!L.gone[p.i] }));
    P.forEach((p, i) => { const a = P[at(i - 1)], c = P[at(i + 1)], h1 = Math.atan2(p.px - a.px, p.pz - a.pz), h2 = Math.atan2(c.px - p.px, c.pz - p.pz), d = max(.5, (hypot(p.px - a.px, p.pz - a.pz) + hypot(c.px - p.px, c.pz - p.pz)) / 2); p.k = (loop || (i && i < n - 1)) ? Math.atan2(sin(h2 - h1), cos(h2 - h1)) / d : 0; });
    P.forEach((p, i) => { const k = (abs(P[at(i - 1)].k) + 2 * abs(p.k) + abs(P[at(i + 1)].k)) / 4; p.v = min(VMAX, YAW * (loop ? 1 : .86) / max(k, .02)); });
    for (let r = 0; r < (loop ? 2 : 1); r++) for (let i = n - 1; i >= 0; i--) { const c = P[at(i + 1)]; if (c !== P[i]) P[i].v = min(P[i].v, sqrt(c.v * c.v + 2 * BRAKE * this.step)); }
    return P;
  }
  // indeks waypoint berikutnya sesudah jarak s pada rute b
  next(s, b = -1) {
    const R = this.routes[b + 1]; if (b < 0) return (Math.floor(s / this.step + 1e-9) + 1) % R.length;
    const L = this.line, B = L.branches[b], d = L.diff(s, B.s0); let i = 0; while (i < R.length - 1 && R[i].d <= d) i++; return i;
  }
  // garis balap & laju aman di antara dua waypoint
  at(s, b = -1) {
    const L = this.line; if (b >= 0) { const d = L.diff(s, L.branches[b].s0), R = this.routes[b + 1]; if (d <= R[0].d || d >= R.at(-1).d) b = -1; }
    const R = this.routes[b + 1], i = this.next(s, b), c = R[i], a = R[i ? i - 1 : b < 0 ? R.length - 1 : 0], len = b < 0 ? this.step : max(1e-3, c.d - a.d), t = clamp(1 - L.diff(c.s, s) / len, 0, 1);
    return { lat: a.lat + (c.lat - a.lat) * t, v: min(a.v, c.v), k: a.k + (c.k - a.k) * t };
  }
  // untung-rugi jalan pintas: taksiran waktu kedua jalur dan tingkat risikonya (0..1)
  value(B, b) {
    const L = this.line, top = 8.8, D = L.def, side = this.routes[b + 1]; let tm = 0, tb = 0, lat = 0;
    for (const p of this.routes[0]) { const d = L.diff(p.s, B.s0); if (d >= 0 && d < B.len) tm += this.step / min(top, p.v); } for (const p of side) tb += side.len / side.length / min(top, p.v);
    const near = (h) => h.b === undefined || h.b < 0 ? null : h.b, inside = (D.hazards || []).filter((h) => near(h) === b).length, gap = side.some((p) => p.jump), open = side.filter((p) => L.open[p.i]).length / side.length;
    return { b, gain: tm - tb - inside * .25, risk: min(1, (gap ? .4 : 0) + open * .4 + inside * .12 + max(0, 4 - B.width) * .25), lat };
  }
}
const cache = new WeakMap(); // satu map dihitung sekali, dipakai bersama semua AI
export const waypoints = (line) => { if (!cache.has(line)) cache.set(line, new Waypoints(line)); return cache.get(line); };
