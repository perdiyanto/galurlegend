// Garis tengah lintasan: progres sepanjang jalan, posisi lateral, tinggi medan, pagar. Tanpa render.
// Jalur pintas (def.branches) disimpan di larik yang sama mulai indeks n. Setiap titiknya punya S = jarak
// setara di jalur utama, jadi checkpoint, lap, dan posisi tetap sah di jalur mana pun.
const { hypot, floor, round, min, max, abs, sin, cos, atan2, PI, sign } = Math;
export const ss = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

export class TrackLine {
  constructor(def) {
    this.def = def; this.W = def.width; const P = def.points, dense = [];
    const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), at = (i) => P[(i + P.length) % P.length];
    for (let i = 0; i < P.length; i++) for (let k = 0; k < 40; k++) dense.push([0, 1, 2].map((q) => cr(at(i - 1)[q], at(i)[q], at(i + 1)[q], at(i + 2)[q], k / 40)));
    const cum = [0]; for (let i = 1; i <= dense.length; i++) { const a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + hypot(b[0] - a[0], b[1] - a[1])); }
    const L = this.length = cum.at(-1), n = this.n = round(L); this.ds = L / n;
    this.X = new Float64Array(n); this.Z = new Float64Array(n); this.Y = new Float64Array(n);
    for (let i = 0, j = 0; i < n; i++) { const s = i * this.ds; while (cum[j + 1] <= s) j++; const t = (s - cum[j]) / (cum[j + 1] - cum[j]), a = dense[j], b = dense[(j + 1) % dense.length]; this.X[i] = mix(a[0], b[0], t); this.Z[i] = mix(a[1], b[1], t); this.Y[i] = mix(a[2], b[2], t); }
    const w = (i) => ((i % n) + n) % n; this.w = w;
    for (let k = 0; k < 30; k++) { const o = this.Y.slice(); for (let i = 0; i < n; i++) this.Y[i] = (o[w(i - 1)] + 2 * o[i] + o[w(i + 1)]) / 4; }
    this.H = new Float64Array(n); this.K = new Float64Array(n); // arah hadap & kelengkungan (+ = belok kiri)
    for (let i = 0; i < n; i++) this.H[i] = atan2(this.X[w(i + 1)] - this.X[w(i - 1)], this.Z[w(i + 1)] - this.Z[w(i - 1)]);
    for (let i = 0; i < n; i++) { let s = 0; for (let k = -3; k <= 3; k++) { const d = this.H[w(i + k + 1)] - this.H[w(i + k)]; s += atan2(sin(d), cos(d)); } this.K[i] = s / 7 / this.ds; }
    this.half = new Float64Array(n).fill(this.W / 2); this.S = Float64Array.from({ length: n }, (_, i) => i * this.ds); this.gone = new Uint8Array(n); this.branches = []; this.holes = [];
    // jalan yang melintasi jurang = jembatan tanpa pagar
    const open = [...Array(n)].map((_, i) => this.pit(this.X[i], this.Z[i]) > .5 ? 1 : 0);
    this.open = open; this.E = open.map((_, i) => { let near = 9; for (let k = -4; k <= 4; k++) if (open[w(i + k)]) near = min(near, abs(k)); return this.W / 2 + mix(.35, def.shoulder + .5, min(1, near / 4)); });
    // kisi pencarian titik terdekat
    const C = this.cell = 4, x0 = this.x0 = min(...this.X) - 60, z0 = this.z0 = min(...this.Z) - 60; this.gx = floor((max(...this.X) + 60 - x0) / C) + 1; this.gz = floor((max(...this.Z) + 60 - z0) / C) + 1;
    this.grid = new Uint16Array(this.gx * this.gz); this.gridB = new Int16Array(this.gx * this.gz).fill(-1);
    for (let b = 0; b < this.gz; b++) for (let a = 0; a < this.gx; a++) { const x = x0 + (a + .5) * C, z = z0 + (b + .5) * C; let bd = 1e9, bi = 0; for (let i = 0; i < n; i += 2) { const d = (this.X[i] - x) ** 2 + (this.Z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } } this.grid[a + b * this.gx] = bi; }
    (def.branches || []).forEach((b, k) => this.addBranch(b, k));
    this.cps = [...Array(def.checkpoints)].map((_, i) => i / def.checkpoints * L); this.gap = L / def.checkpoints;
  }
  // def.pits: elips { x, z, rx, rz } atau sungai { pts: [[x, z], ...], w }
  pit(x, z) {
    let k = 0; for (const p of this.def.pits || (this.def.pit ? [this.def.pit] : [])) {
      if (!p.pts) { k = max(k, 1 - ss((hypot((x - p.x) / p.rx, (z - p.z) / p.rz) - .72) / .28)); continue; }
      let d = 1e9; for (let i = 0; i + 1 < p.pts.length; i++) { const [ax, az] = p.pts[i], ex = p.pts[i + 1][0] - ax, ez = p.pts[i + 1][1] - az, t = min(1, max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); d = min(d, hypot(x - ax - ex * t, z - az - ez * t)); }
      k = max(k, 1 - ss((d / (p.w / 2) - .72) / .5));
    } return k;
  }
  // b: { from: [x, z], to: [x, z], side, pts: [[x, z, tinggi?], ...], width, gaps: [[f0, f1], ...] (jalan terputus, pecahan panjang) }
  addBranch(b, k) {
    const { X, Z, Y, H, K, E, half, S, open, gone, n } = this, a = this.project(...b.from).s, z = this.project(...b.to).s, len = ((z - a) + this.length) % this.length, sideOf = (q, at) => sign(q[0] * cos(at.heading) - q[1] * sin(at.heading) - at.x * cos(at.heading) + at.z * sin(at.heading)) || 1, sd = b.side ?? sideOf(b.pts[0], this.sample(a)), so = b.sideOut ?? sideOf(b.pts.at(-1), this.sample(z)), W = b.width ?? 3.6, lead = b.lead ?? 11;
    const P0 = this.sample(a - 4), A = this.sample(a), A2 = this.sample(a + lead, sd * this.W * .3), Z2 = this.sample(z - lead, so * this.W * .3), B = this.sample(z), P9 = this.sample(z + 4), P = [P0, A, A2, ...b.pts.map(([x, z, y]) => ({ x, z, y })), Z2, B, P9];
    const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), D = []; for (let i = 1; i + 2 < P.length; i++) for (let q = 0; q < 40; q++) D.push([cr(P[i - 1].x, P[i].x, P[i + 1].x, P[i + 2].x, q / 40), cr(P[i - 1].z, P[i].z, P[i + 1].z, P[i + 2].z, q / 40)]); D.push([B.x, B.z]);
    const cum = [0]; for (let i = 1; i < D.length; i++) cum.push(cum[i - 1] + hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1])); const L = cum.at(-1), m = round(L), x = [], zz = [], y = [], s = [], near = [];
    for (let i = 0, j = 0; i <= m; i++) { const d = min(L - 1e-6, i / m * L); while (cum[j + 1] <= d) j++; const t = (d - cum[j]) / (cum[j + 1] - cum[j]); x.push(mix(D[j][0], D[j + 1][0], t)); zz.push(mix(D[j][1], D[j + 1][1], t)); }
    const rel = (i) => { const q = this.project(x[i], zz[i]), d = this.diff(q.s, a); return { q, d, out: hypot(x[i] - X[q.i], zz[i] - Z[q.i]) }; }, R = x.map((_, i) => rel(i)), far = this.W / 2 + W / 2 + 2.5;
    let i0 = 0, i1 = m; while (i0 < m && R[i0].out < far) i0++; while (i1 > 0 && R[i1].out < far) i1--; i0 = max(0, i0 - 1); i1 = min(m, i1 + 1); if (i1 <= i0) throw new Error('jalur pintas terlalu dekat dengan jalur utama'); const d0 = R[i0].d, d1 = R[i1].d;
    for (let i = 0; i <= m; i++) { const d = i <= i0 ? R[i].d : i >= i1 ? R[i].d : mix(d0, d1, (i - i0) / (i1 - i0)); s.push(i ? max(s[i - 1] + 1e-4, d) : d); near.push(i <= i0 || i >= i1); }
    // tinggi: ujungnya menyatu dengan jalur utama, tengahnya mengikuti titik kendali
    const yA = R[i0].q, yB = R[i1].q, hA = mix(Y[yA.i], Y[this.w(yA.i + 1)], yA.t), hB = mix(Y[yB.i], Y[this.w(yB.i + 1)], yB.t), keys = [[i0, hA], ...b.pts.filter((p) => p[2] !== undefined).map(([px, pz, py]) => { let bi = 0, bd = 1e9; x.forEach((v, i) => { const d = hypot(v - px, zz[i] - pz); if (d < bd) { bd = d; bi = i; } }); return [bi, py]; }).filter((q) => q[0] > i0 + 2 && q[0] < i1 - 2), [i1, hB]];
    for (let i = 0; i <= m; i++) { if (near[i]) { const q = R[i].q; y.push(mix(Y[q.i], Y[this.w(q.i + 1)], q.t)); continue; } let j = 0; while (j + 2 < keys.length && keys[j + 1][0] < i) j++; y.push(mix(keys[j][1], keys[j + 1][1], ss((i - keys[j][0]) / (keys[j + 1][0] - keys[j][0])))); }
    const base = X.length, N = m + 1, cat = (T, v) => { const o = new T.constructor(T.length + N); o.set(T); o.set(v, T.length); return o; }, h = x.map((_, i) => atan2(x[min(m, i + 1)] - x[max(0, i - 1)], zz[min(m, i + 1)] - zz[max(0, i - 1)])), kk = h.map((_, i) => { let q = 0, c = 0; for (let t = max(0, i - 3); t < min(m, i + 4); t++) { const d = h[t + 1] - h[t]; q += atan2(sin(d), cos(d)); c++; } return q / max(1, c) / (L / m); });
    const op = x.map((v, i) => (!near[i] && (b.open || this.pit(v, zz[i]) > .5) ? 1 : 0)), gn = x.map((_, i) => ((b.gaps || []).some(([u, w]) => i / m >= u && i / m <= w) ? 1 : 0)), e = x.map((_, i) => { let d = 9; for (let q = -3; q <= 3; q++) if (op[i + q]) d = min(d, abs(q)); return W / 2 + mix(.3, b.shoulder ?? .9, min(1, d / 3)); });
    this.X = cat(X, x); this.Z = cat(Z, zz); this.Y = cat(Y, y); this.H = cat(H, h); this.K = cat(K, kk); this.half = cat(half, x.map(() => W / 2)); this.S = cat(S, s.map((d) => ((a + d) % this.length + this.length) % this.length)); this.gone = cat(gone, gn); this.E = [...E, ...e]; this.open = [...open, ...op.map((v, i) => v || gn[i])];
    const R0 = { k, def: b, i0: base, i1: base + m, n: N, s0: a, len, ds: L / m, d: s, length: L, width: W }; this.branches.push(R0);
    for (let q = 0; q < this.gz; q++) for (let p = 0; p < this.gx; p++) { const cx = this.x0 + (p + .5) * this.cell, cz = this.z0 + (q + .5) * this.cell; let bd = 28 ** 2, bi = -1; for (let i = 0; i <= m; i++) { const d = (x[i] - cx) ** 2 + (zz[i] - cz) ** 2; if (d < bd) { bd = d; bi = base + i; } } const g = p + q * this.gx, o = this.gridB[g]; if (bi >= 0 && (o < 0 || (this.X[o] - cx) ** 2 + (this.Z[o] - cz) ** 2 > bd)) this.gridB[g] = bi; }
  }
  branchOf(i) { return i < this.n ? -1 : this.branches.findIndex((b) => i <= b.i1); }
  // indeks titik pada jarak s; b = nomor jalur pintas yang dipilih (-1 = jalur utama)
  idx(s, b = -1) {
    if (b >= 0) { const B = this.branches[b], d = ((s - B.s0) % this.length + this.length) % this.length; if (d > 0 && d < B.len) { let lo = 0, hi = B.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B.d[m] <= d) lo = m; else hi = m; } return B.i0 + lo; } }
    return this.w(floor(s / this.ds + 1e-9));
  }
  // proyeksi ke jalan: s = jarak dari start, lat = geser ke kiri
  // tempat yang termasuk dua jalur sekaligus (persimpangan) memakai jalur yang paling memuatnya
  project(x, z, hint = -1) {
    const g = min(this.gx - 1, max(0, floor((x - this.x0) / this.cell))) + min(this.gz - 1, max(0, floor((z - this.z0) / this.cell))) * this.gx, near = this.gridB[g], main = this.projectMain(x, z, hint >= 0 && hint < this.n ? hint : this.grid[g]); if (near < 0) return main;
    const side = this.projectBranch(x, z, near), a = hypot(x - main.x, z - main.z) - this.E[main.i], c = hypot(x - side.x, z - side.z) - this.E[side.i]; return c + (hint >= this.n ? -.25 : .25) < a ? side : main;
  }
  projectBranch(x, z, i0) {
    const { X, Z } = this, B = this.branches[this.branchOf(i0)]; let bd = 1e9, bi = i0; for (let i = max(B.i0, i0 - 6); i <= min(B.i1, i0 + 6); i++) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    let i = min(bi, B.i1 - 1), ex = X[i + 1] - X[i], ez = Z[i + 1] - Z[i], t = ((x - X[i]) * ex + (z - Z[i]) * ez) / (ex * ex + ez * ez); if (t < 0 && i > B.i0) { i--; ex = X[i + 1] - X[i]; ez = Z[i + 1] - Z[i]; t = ((x - X[i]) * ex + (z - Z[i]) * ez) / (ex * ex + ez * ez); }
    t = min(1, max(0, t)); const l = hypot(ex, ez), j = i - B.i0; return { i, t, s: (B.s0 + mix(B.d[j], B.d[j + 1], t) + this.length) % this.length, lat: ((x - X[i]) * ez - (z - Z[i]) * ex) / l, nx: ez / l, nz: -ex / l, x: X[i] + ex * t, z: Z[i] + ez * t };
  }
  projectMain(x, z, i0) {
    const { X, Z, n, w } = this;
    let bd = 1e9, bi = 0; for (let k = -7; k <= 7; k++) { const i = w(i0 + k), d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    let i = bi, j = w(bi + 1), ex = X[j] - X[i], ez = Z[j] - Z[i], t = ((x - X[i]) * ex + (z - Z[i]) * ez) / (ex * ex + ez * ez);
    if (t < 0) { j = bi; i = w(bi - 1); ex = X[j] - X[i]; ez = Z[j] - Z[i]; t = ((x - X[i]) * ex + (z - Z[i]) * ez) / (ex * ex + ez * ez); }
    t = min(1, max(0, t)); const l = hypot(ex, ez);
    return { i, t, s: ((i + t) * this.ds) % this.length, lat: ((x - X[i]) * ez - (z - Z[i]) * ex) / l, nx: ez / l, nz: -ex / l, x: X[i] + ex * t, z: Z[i] + ez * t };
  }
  sample(s, lat = 0, b = -1) { // titik di jalan; b = jalur pintas
    if (b >= 0) { const i = this.idx(s, b); if (i >= this.n) { const B = this.branches[b], j = i - B.i0, d = ((s - B.s0) % this.length + this.length) % this.length, t = min(1, max(0, (d - B.d[j]) / (B.d[j + 1] - B.d[j]))), h = this.H[i] + atan2(sin(this.H[i + 1] - this.H[i]), cos(this.H[i + 1] - this.H[i])) * t; return { x: mix(this.X[i], this.X[i + 1], t) + cos(h) * lat, z: mix(this.Z[i], this.Z[i + 1], t) - sin(h) * lat, y: mix(this.Y[i], this.Y[i + 1], t), heading: h, i }; } }
    const f = (((s / this.ds) % this.n) + this.n) % this.n, i = floor(f) % this.n, j = this.w(i + 1), t = f - floor(f), h = this.H[i] + atan2(sin(this.H[j] - this.H[i]), cos(this.H[j] - this.H[i])) * t;
    return { x: mix(this.X[i], this.X[j], t) + cos(h) * lat, z: mix(this.Z[i], this.Z[j], t) - sin(h) * lat, y: mix(this.Y[i], this.Y[j], t), heading: h, i };
  }
  base(x, z) { // bentang alam di luar lintasan
    const pits = this.def.pits || this.def.pit, h = 1.6 + 1.7 * sin(x * .045 + 1.3) * cos(z * .052) + 1.1 * sin(x * .09 - z * .07); return pits ? mix(h, this.def.depth ?? this.def.pit.depth, this.pit(x, z)) : h;
  }
  // y: tinggi roda. Yang sudah jatuh di bawah badan jembatan tidak terangkat kembali ke atasnya
  height(x, z, q = this.project(x, z), yw = Infinity) {
    const j = q.i < this.n ? this.w(q.i + 1) : q.i + 1, e = mix(this.E[q.i], this.E[j], q.t), a = abs(q.lat), y = mix(this.Y[q.i], this.Y[j], q.t);
    if (a <= e) { if (this.gone[q.i] || this.holes.some((h) => h.down && q.i >= h.i0 && q.i <= h.i1 && (q.lat - h.lat) * h.dir > 0) || (yw < y - 1 && this.base(x, z) < y - 2)) return min(this.base(x, z), y - 3); return y; } const b = this.base(x, z); return mix(y, b, this.open[q.i] ? 1 : ss((a - e) / 15));
  }
  diff(a, b) { const L = this.length; return ((a - b + L * 1.5) % L) - L / 2; } // a - b, terpendek di lintasan tertutup
  // pagar + bahu jalan kasar, dipanggil oleh ScooterMotor
  fence = (m, contact) => {
    const q = this.project(m.x, m.z, m.track ? m.track.i : -1), a = abs(q.lat); m.track = q; m.rough = !this.open[q.i] && a > this.half[q.i] + .15 ? 1 : 0;
    const lim = this.E[q.i] - .45; if (this.open[q.i] || m.y < this.Y[q.i] - 1 || a <= lim) return; const d = q.lat > 0 ? -1 : 1; contact(q.nx * d, q.nz * d, min(a - lim, .5));
  };
  // letak objek: { near: [x, z] } di jalur utama atau { b, f } = pecahan panjang jalur pintas b; lat: geser ke kiri (+)
  place(o) { const b = o.b ?? -1, s = b >= 0 ? (() => { const B = this.branches[b]; return (B.s0 + B.d[round(o.f * (B.n - 1))]) % this.length; })() : o.s ?? this.project(...o.near).s, lat = o.lat || 0, p = this.sample(s, lat, b); return { ...p, s, lat, b, y: this.height(p.x, p.z) }; }
  surfaces() {
    return (this.def.ramps || []).map((r) => { const p = this.place(r); return { kind: 'ramp', must: r.must, s: p.s, b: p.b, lat: p.lat, x: p.x, z: p.z, y: p.y, ang: p.heading, len: r.len, wid: r.wid, h: (u) => r.H * (max(0, u) / r.len) ** 1.55 }; });
  }
  cones() { return (this.def.cones || []).map((c) => { const p = this.place(c); return { x: p.x, z: p.z, y: p.y, r: .16 }; }); }
}
