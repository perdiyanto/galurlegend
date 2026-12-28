// Rintangan & boost pad. Murni logika: gerak setiap rintangan ditentukan oleh waktu, jadi sama untuk
// pemain dan AI, bisa diramal AI, dan bisa diuji tanpa grafis. Tampilannya ada di hazardview.js.
//
// Letak: { near: [x, z], lat } atau { b, f, lat } (lihat TrackLine.place). skin = nama tampilan.
// shuttle  bolak-balik melintang (a: jauh, T: periode)      | roll   menggelinding melawan arah (span, D: lama, T)
// spin     lengan berputar (len, T)                          | post   benda padat diam, memantulkan
// fall     jatuh dari langit bergantian di `spots` (T)       | jet    semburan berkala (T, on)
// patch    genangan yang memperlambat (len, wid, top)         | hole   lubang: tersentak
// bounce   melontarkan ke atas (up)                          | break  pagar yang hancur ditabrak (wid)
// collapse separuh jembatan runtuh berkala (len, dir, T, down)
const { min, max, abs, hypot, sin, cos, sign, PI, floor } = Math, mod = (a, b) => ((a % b) + b) % b, ease = (x) => x * x * (3 - 2 * x);
export const PAD = { time: 1.05, top: 1.32, thrust: 9, kick: 1.6 };

export class Hazards {
  constructor(line, world, def) {
    this.line = line; this.world = world; this.t = 0;
    this.list = (def.hazards || []).map((h, i) => {
      const p = line.place(h.spots ? { ...h, ...h.spots[0] } : h), o = { ph: 0, r: .6, effect: 'bonk', ...h, i, s: p.s, s0: p.s, lat0: p.lat, b: p.b, lat: p.lat, x: p.x, y: p.y, z: p.z, heading: p.heading, x0: p.x, z0: p.z, y0: p.y, span_on: h.on, solid: ['shuttle', 'roll', 'spin', 'post'].includes(h.kind), on: true, st: 'idle', broken: -1, inside: new Set() };
      if (h.spots) o.P = h.spots.map((q) => line.place({ ...h, ...q })); if (h.kind === 'collapse') { const n = h.len; o.i0 = line.idx(p.s - n / 2); o.i1 = o.i0 + n; o.hole = { i0: o.i0, i1: o.i1, lat: 0, dir: h.dir, down: false }; line.holes.push(o.hole); }
      return o;
    });
    this.pads = (def.pads || []).map((q, i) => ({ len: 2.6, wid: 2, ...line.place(q), ...q, lat: q.lat || 0, i })); this.reset();
  }
  reset() { this.t = 0; for (const h of this.list) { h.broken = -1; h.inside.clear(); } this.update(0); }
  // keadaan rintangan h pada waktu t: posisi + aktif atau tidak
  state(h, t, o = {}) {
    const L = this.line, u = mod(t + h.ph, h.T || 1); o.on = true; o.x = h.x0; o.z = h.z0; o.y = h.y0; o.s = h.s0; o.lat = h.lat0; o.ax = 0; o.az = 0; o.u = u; o.k = 0;
    if (h.kind === 'shuttle') { const k = u / h.T * 2, w = (x) => ease(min(1, max(0, (x - .08) / .84))); o.k = k < 1 ? w(k) : 1 - w(k - 1); o.dir = k < 1 ? 1 : -1; o.lat = h.lat0 - h.a + 2 * h.a * o.k; const p = L.sample(h.s0, o.lat, h.b); o.x = p.x; o.z = p.z; o.ax = cos(p.heading); o.az = -sin(p.heading); }
    else if (h.kind === 'roll') { o.k = u / h.D; o.on = o.k < 1; const k = min(1, o.k); o.s = h.s0 - h.span * k; o.lat = h.lat0 + (h.sway || 0) * sin(k * PI * 2 + h.i); const p = L.sample(o.s, o.lat, h.b); o.x = p.x; o.z = p.z; o.y = p.y; o.ax = cos(p.heading); o.az = -sin(p.heading); o.heading = p.heading; }
    else if (h.kind === 'spin') { const a = (t + h.ph) / h.T * PI * 2; o.ax = sin(a); o.az = cos(a); o.a = a; }
    else if (h.kind === 'fall') { const n = floor((t + h.ph) / h.T), p = h.P[mod(n * 2 + (n >> 2), h.P.length)]; o.x = p.x; o.z = p.z; o.y = p.y; o.s = p.s; o.lat = p.lat; o.k = u / h.warn; o.on = u >= h.warn && u < h.warn + .35; }
    else if (h.kind === 'jet') { o.k = u; o.on = u < h.span_on; o.soon = u > h.T - .8; }
    else if (h.kind === 'collapse') { o.on = u < h.down; o.soon = u > h.T - 1.3; }
    return o;
  }
  update(dt) {
    this.t += dt; for (const h of this.list) { this.state(h, this.t, h); if (h.hole) h.hole.down = h.on; if (h.broken >= 0 && (h.broken += dt) > 9) h.broken = -1; }
  }
  // sebelum motor bergerak: laju boost & genangan
  before(e, dt) {
    const m = e.motor, fx = m.fx; if (e.pad > 0) { e.pad -= dt; fx.top = max(fx.top, PAD.top * (e.ab.status ? .8 : 1)); fx.thrust = max(fx.thrust, PAD.thrust); fx.safe = 1.7; } else if (e.pad > -.6) { e.pad -= dt; fx.safe = max(fx.safe, 1.7); }
    if (e.stick > 0) { e.stick -= dt; if (!e.ab.shield && !e.ab.ultimate) { fx.top *= e.stickTop; fx.grip *= .85; } }
  }
  local(h, m) { const dx = m.x - h.x, dz = m.z - h.z, s = sin(h.heading), c = cos(h.heading); return [dx * s + dz * c, dx * c - dz * s]; }
  // sesudah motor bergerak: sentuhan
  after(e, race) {
    const m = e.motor, A = race.abilities; if (e.finished || e.dnf || e.hold > 0) return;
    for (const p of this.pads) { if (!m.grounded || abs(m.x - p.x) > 4 || abs(m.z - p.z) > 4 || e.pad > PAD.time - .35) continue; const [u, v] = this.local(p, m); if (abs(u) < p.len / 2 && abs(v) < p.wid / 2 + .15 && m.speed > .5) { if (!(e.pad > 0)) m.speed = min(m.speed + PAD.kick, m.T.maxSpeed * 1.35); e.pad = PAD.time; race.events.push({ type: 'pad', e, pad: p }); } }
    if (e.ghost > 0) return;
    for (const h of this.list) {
      if (abs(m.x - h.x) > 7 || abs(m.z - h.z) > 7) { h.inside.delete(e); continue; } const dy = m.y - h.y, tell = (type = 'hazard') => race.events.push({ type, e, h, effect: h.effect });
      if (h.solid) { if (!h.on || dy > (h.top ?? h.r * 1.5) || dy < -1) continue; this.push(e, h, A, tell); continue; }
      const d = hypot(m.x - h.x, m.z - h.z);
      if (h.kind === 'fall' || h.kind === 'jet') { if (h.on && d < h.r + .2 && dy < 2.5 && A.hit(e, h.effect, null) === 'hit') tell(); }
      else if (h.kind === 'hole') { if (m.grounded && d < h.r + .1) { if (!h.inside.has(e)) { h.inside.add(e); if (A.hit(e, h.effect, null) === 'hit') tell(); } } else h.inside.delete(e); }
      else if (h.kind === 'patch') { const [u, v] = this.local(h, m); if (m.grounded && abs(m.y - this.line.height(m.x, m.z, m.track)) < .3 && hypot(u / (h.len / 2), v / (h.wid / 2)) < 1) { if (!(e.stick > 0) && m.speed > 2) tell('stick'); e.stick = .25; e.stickTop = h.top ?? .55; } }
      else if (h.kind === 'bounce') { if (m.grounded && d < h.r && m.crashT < 0) { for (const w of m.wheels) { w.v = h.up; w.on = false; w.y += .002; } m.grounded = false; m.airT = 0; m.pushT = m.revT = -1; m.speed = max(m.speed, 3); tell('bounce'); } }
      else if (h.kind === 'break' && h.broken < 0) { const [u, v] = this.local(h, m); if (abs(u) < .55 && abs(v) < h.wid / 2 + .2 && dy < 1) { h.broken = 0; m.speed *= .84; tell('smash'); } }
    }
  }
  push(e, h, A, tell) { // kapsul bergerak lawan pembalap: dorong keluar, pantulkan, lalu gangguan singkat
    const m = e.motor, hl = h.hl || 0; let best = 0, nx = 0, nz = 0; const rr = .26 * m.fx.size;
    for (const o of [.34, 0, -.34]) { const px = m.x + sin(m.heading) * o, pz = m.z + cos(m.heading) * o, t = max(h.kind === 'spin' ? 0 : -hl, min(hl, (px - h.x) * h.ax + (pz - h.z) * h.az)), dx = px - h.x - h.ax * t, dz = pz - h.z - h.az * t, d = hypot(dx, dz) || 1e-4, over = h.r + rr - d; if (over > best) { best = over; nx = dx / d; nz = dz / d; } }
    if (!best) return; m.x += nx * best; m.z += nz * best; const into = -(sin(m.heading) * nx + cos(m.heading) * nz) * sign(m.speed || 1), res = m.crashT >= 0 ? 'none' : A.hit(e, h.effect, null);
    if (into > .3 && m.crashT < 0) m.speed *= res === 'hit' ? -.35 : e.ab.shield || e.ab.ultimate ? .9 : -.1; else m.speed *= .985; if (res !== 'none') tell();
  }
  // mata AI: boost pad yang terjangkau, dan rentang samping yang akan terhalang saat pembalap tiba di sana
  pad(q, b, sight = 1) { const L = this.line; let best = null; for (const p of this.pads) { const d = L.diff(p.s, q.s); if (p.b === b && d > 1 && d < 20 * sight && abs(p.lat - q.lat) < 1 + d * .22) best = p; } return best; }
  // { h, a, c: tepi, d: jarak, s, r: panjang/2, jump: cukup rendah untuk dilompati, wait: akan lewat sendiri }
  blocks(m, q, b, sight = 1) {
    const L = this.line, v = max(3, m.speed) * (b >= 0 ? L.branches[b].len / L.branches[b].length : 1), B = [], T = this.probe ??= {}, add = (h, a, c, d, more) => B.push({ h, a, c, d, s: h.s, r: h.r, ...more });
    for (const h of this.list) {
      if (h.kind === 'break' || h.kind === 'bounce' || h.broken >= 0) continue;
      if (h.b !== b) { // rintangan jalur utama di mulut jalan pintas: hitung letaknya terhadap jalur pintas
        if (b < 0 || h.b >= 0 || !['hole', 'patch', 'post', 'jet'].includes(h.kind)) continue; const d = L.diff(h.s, q.s); if (d < -1 || d > 18 * sight) continue; const p = L.sample(h.s, 0, b), l = (h.x - p.x) * cos(p.heading) - (h.z - p.z) * sin(p.heading), w = h.kind === 'patch' ? h.wid / 2 : h.r + (h.hl || 0); if (abs(l) < 2.6 + w) add(h, l - w - .4, l + w + .4, d, { jump: h.kind === 'hole' || h.kind === 'patch' }); continue;
      } const d0 = L.diff(h.s, q.s); if (d0 < -8 || d0 > (h.kind === 'collapse' ? 30 : (h.kind === 'roll' ? 45 : 24) * sight)) continue;
      if (h.kind === 'collapse') { if (d0 > -h.len / 2 - 1 && d0 < h.len / 2 + 19) h.dir > 0 ? add(h, -.35, 9, d0) : add(h, -9, .35, d0); continue; }
      let t = 0; if (h.kind === 'roll') { const w = h.span / h.D; t = max(0, L.diff(h.on ? h.s : h.s0, q.s)) / (v + w); } else t = max(0, d0) / v; this.state(h, this.t + t, T);
      if (h.kind === 'fall') { for (const p of h.P) { const d = L.diff(p.s, q.s); if (d > -1 && d < 16 * sight && T.k < 1.4 && p.s === T.s) add(h, p.lat - h.r - .5, p.lat + h.r + .5, d, { wait: true }); } continue; }
      const d = L.diff(T.s, q.s + v * t); if (h.kind === 'roll' && (!T.on || abs(d) > 5)) continue; if (h.kind === 'jet' && !T.on) { this.state(h, this.t + t + .3, T); if (!T.on) continue; } if (d0 < -1.5 && h.kind !== 'roll') continue;
      const w = h.kind === 'patch' ? h.wid / 2 : h.kind === 'spin' ? h.hl + h.r - .1 : h.r + (h.hl || 0), flat = h.kind === 'hole' || h.kind === 'patch'; const g = h.kind === 'roll' ? .72 : .5; add(h, T.lat - w - g, T.lat + w + g, d0, { jump: flat, wait: !flat && h.kind !== 'post', r: h.kind === 'patch' ? h.len / 2 : h.r });
    } return B;
  }
}
