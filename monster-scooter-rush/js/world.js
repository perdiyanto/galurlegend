// Dunia untuk fisika: permukaan (tanjakan, ramp, polisi tidur, balok) + tabung padat + kerucut.
// Tidak bergantung pada Three.js, jadi bisa diuji di Node dan dipakai ulang di arena berikutnya.
//
// surface: { x, z, ang, len, wid, h(u) }  ang = arah hadap (0 = +Z), u = 0..len sepanjang arah itu
// post:    { x, z, r, top }               penghalang tegak
// cone:    { x, z, r }                    ringan, terpental saat ditabrak
export const STEP = .085; // beda tinggi yang masih bisa dilindas roda

export class World {
  constructor({ bound = Infinity, surfaces = [], posts = [], cones = [], terrain = null, fence = null }) {
    // terrain(x,z): tinggi dasar; fence(motor, kontak): pembatas lintasan (opsional)
    this.terrain = terrain; this.fence = fence; this.bound = bound; this.posts = posts; this.cones = cones.map((c) => ({ ...c, hit: false }));
    this.surfaces = surfaces.map((s) => ({ ...s, fx: Math.sin(s.ang), fz: Math.cos(s.ang) }));
  }
  static local(s, x, z) { // u: maju, v: ke kiri
    const dx = x - s.x, dz = z - s.z;
    return [dx * s.fx + dz * s.fz + s.len / 2, dx * s.fz - dz * s.fx];
  }
  // tinggi tanah di (x,z) yang bisa menopang roda setinggi y
  ground(x, z, y = Infinity) {
    const base = this.terrain ? this.terrain(x, z, y) : 0; let g = base;
    for (const s of this.surfaces) {
      const [u, v] = World.local(s, x, z);
      if (u < 0 || u > s.len || Math.abs(v) > s.wid / 2) continue;
      const h = base + s.h(u); if (h > g && h <= y + STEP) g = h;
    }
    return g;
  }
  // tabrakan sebuah titik (radius r, tinggi y) -> panggil hit(nx, nz, kedalaman)
  collide(x, z, y, r, isWheel, hit) {
    if (isWheel && this.surfaces.length && this.terrain) y -= this.terrain(x, z); // tinggi surface relatif terhadap medan
    if (isWheel) for (const s of this.surfaces) {
      const [u, v] = World.local(s, x, z);
      if (u < 0 || u > s.len || Math.abs(v) > s.wid / 2 || s.h(u) <= y + STEP) continue;
      let best = s.wid / 2 - Math.abs(v), nu = 0, nv = v >= 0 ? 1 : -1; // dorong keluar lewat sisi terdekat yang berdinding
      if (s.h(0) > y + STEP && u < best) { best = u; nu = -1; nv = 0; }
      if (s.h(s.len) > y + STEP && s.len - u < best) { best = s.len - u; nu = 1; nv = 0; }
      hit(nu * s.fx + nv * s.fz, nu * s.fz - nv * s.fx, best + .001);
    }
    if (this.posts.length) for (const p of this.posts) {
      if (y > p.top - .03) continue;
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1e-6;
      if (d < p.r + r) hit(dx / d, dz / d, p.r + r - d);
    }
  }
}
