// Sopir AI. Menghasilkan masukan yang sama dengan pemain (belok, dorong, rem, lompat), jadi tunduk pada
// fisika yang sama: tidak ada kecepatan curian atau teleportasi.
//   plan()   berkala tiap `react` detik: memilih jalur di lebar jalan (rintangan, lawan, boost pad, ramp)
//   choose() sekali tiap persimpangan: jalan pintas atau jalur utama
//   drive()  tiap frame: mengikuti waypoint di jalur pilihan, mengatur laju, melompat, melepaskan diri
import { waypoints } from './waypoints.js';
import { LEVELS, STYLES, random } from './levels.js';
const { min, max, abs, sin, cos, atan2, sqrt, sign, hypot } = Math, clamp = (x, a, b) => min(b, max(a, x));

export class AIDriver {
  // tanpa level: sopir uji yang rapi (tanpa kesalahan). risk: peluang tetap memakai jalan pintas (0..1)
  constructor(line, surfaces, { top = 8.5, lane = 0, seed = 1, risk, level = null, style = STYLES.balanced } = {}) {
    Object.assign(this, { line, ramps: surfaces, top, risk, home: lane, lane, seed, level: level || { ...LEVELS.hard, slip: Infinity, top: 1 }, style, way: waypoints(line) }); this.reset(seed);
  }
  reset(seed = this.seed) { this.seed = seed; this.rnd = random(seed); this.t = this.rnd() * 20; this.wait = 0; this.goal = this.lane; this.pick = null; this.failed = new Set(); this.seen = new Map(); this.slip = null; this.slipT = this.nextSlip() * .6; this.follow = null; this.brakeFor = null; this.jumpAt = null; this.idle = 0; this.back = 0; this.glide = false; this.passing = null; this.wp = 0; this.path = -1; this.dodge = false; this.alert = 0; this.known = new Set(); this.lock = null; }
  nextSlip() { return this.level.slip * (.5 + this.rnd()); }
  learn(h) { this.known.add(h); this.alert = this.t + 4; this.wait = 0; if (h.kind === 'post' || h.kind === 'spin') { this.back = 2.3; this.lock = { h, t: this.t + 7, side: 0 }; } } // rintangan yang pernah dikenai tidak luput lagi
  respawned() { this.alert = this.t + 12; if (this.path >= 0) this.failed.add(this.path); this.pick = null; this.path = -1; this.slip = null; this.back = this.idle = this.wait = 0; this.follow = this.brakeFor = this.jumpAt = null; } // gagal di jalan pintas: berikutnya lewat jalur utama

  // race & me hanya diisi saat balapan (untuk mengenali pemain dan jejak kemampuan lawan)
  drive(m, others, dt, { boost = 0, park = null, hazards = null, race = null, me = null } = {}) {
    const L = this.line, q = m.track || L.project(m.x, m.z), v = max(0, m.speed), on = L.branchOf(q.i), lv = this.level, st = this.style; this.t += dt; const b = this.path = on >= 0 ? on : this.choose(q, me); this.wp = this.way.next(q.s, b);
    if (park) { this.lane += clamp(park.lat - this.lane, -2.6 * dt, 2.6 * dt); this.jumpAt = null; } else {
      this.err(dt, b, q); if ((this.wait -= dt) <= 0) { this.wait = lv.react * (.8 + .4 * this.rnd()); this.plan(m, q, v, b, others, hazards, race, me); }
      const goal = this.goal + (this.slip?.kind === 'drift' ? this.slip.side * 1.5 : 0), hw = L.half[L.idx(q.s + 4, b)] - (b >= 0 ? .35 : .6); this.lane += clamp(clamp(goal, -hw, hw) - this.lane, -2.7 * dt, 2.7 * dt);
    }
    // arah: titik di depan pada jalur pilihan
    const p = L.sample(q.s + (this.dodge ? 2.2 + v * .3 : 2.6 + v * .42), this.lane, b), e = atan2(p.x - m.x, p.z - m.z) - m.heading, err = atan2(sin(e), cos(e));
    if (park) { const left = L.diff(park.s, q.s), goal = left > 0 ? min(this.top, this.way.at(q.s + v * .5, b).v, sqrt(3 * left) + .3) : 0; return { steer: clamp(err * 2.6, -1, 1), push: v < goal, brake: goal === 0 ? v > .1 : v > goal + 1.1, jump: false }; }
    // laju: jelajah, tikungan di depan, mengikuti pembalap yang belum bisa disalip, rintangan yang belum lewat
    const cruise = this.top * lv.top * st.pace * (1 + boost + this.effort(q, v, race, me)), turn = this.slip?.kind === 'late' ? 99 : min(this.way.at(q.s + 1 + v * .3, b).v, this.way.at(q.s + 3 + v * .75, b).v + .6) * lv.corner * st.bold; let goal = min(cruise, max(3.2, turn));
    if (this.follow) goal = min(goal, max(1.5, this.follow)); if (this.brakeFor !== null) goal = min(goal, this.brakeFor); if (abs(err) > .7) goal = min(goal, 3.5);
    // dorong lalu meluncur: kaki baru mendorong lagi setelah laju turun sedikit
    if (v > goal) this.glide = true; else if (v < goal - .45) this.glide = false;
    const out = { steer: clamp(err * 2.6 + (this.dodge ? (q.i >= L.n || b < 0 ? clamp(this.lane - q.lat, -1, 1) : 0) * .3 : 0), -1, 1), push: !this.glide && this.slip?.kind !== 'rest', brake: v > goal + 1, jump: false };
    if (this.jumpAt) { const d = L.diff(this.jumpAt.s, q.s); if (d < this.jumpAt.r + .35 + v * .1 && d > 0 && m.grounded) { out.jump = true; this.jumpAt = null; } else if (d <= 0) this.jumpAt = null; }
    // tersangkut: mundur sebentar sambil memutar arah, seperti pemain
    if (this.back > 0) { this.back -= dt; const h = atan2(sin(m.heading - L.H[q.i]), cos(m.heading - L.H[q.i])); return { steer: clamp(h * 2, -1, 1), push: false, brake: true, jump: false }; }
    if (m.crashT < 0 && m.grounded && abs(m.speed) < .5 && goal > 1) { if ((this.idle += dt) > 1.1) { this.idle = 0; this.back = 2.2; this.alert = this.t + 6; } } else this.idle = max(0, this.idle - dt * 2);
    return out;
  }
  // kesalahan manusiawi: telat mengerem, melebar, atau lupa mendorong. Tidak di jembatan & jalan pintas
  err(dt, b, q) {
    if (this.slip) { if ((this.slip.t -= dt) <= 0) this.slip = null; return; } if (b >= 0 || this.line.open[this.line.idx(q.s + 8)] || this.line.open[q.i] || (this.slipT -= dt) > 0) return;
    this.slipT = this.nextSlip(); const r = this.rnd(); this.slip = r < .35 ? { kind: 'late', t: .9 } : r < .7 ? { kind: 'drift', t: 1.1, side: this.rnd() < .5 ? -1 : 1 } : { kind: 'rest', t: 1.3 };
  }
  // tenaga ekstra saat mengejar: kecil dan tetap di bawah batas fisika skuter
  effort(q, v, race, me) {
    if (!race || !me) return 0; const st = this.style, P = race.player; let k = 0; if (this.passing) k += .018 * st.pass * this.level.pass;
    if (P !== me && !P.finished) { const d = P.progress - me.progress; if (d > 0 && d < 60) { k += st.chase; if (P.motor.crashT >= 0 || P.ab.status || P.hold > 0) k += .02 * this.level.pass; } } return k;
  }

  plan(m, q, v, b, others, hazards, race, me) {
    const L = this.line, lv = this.level, st = this.style, at = (d) => L.idx(q.s + d, b), hw = min(L.half[at(3)], L.half[at(9)]), open = L.open[at(10)] || L.open[at(4)] || L.open[q.i], lim = max(.2, hw - (open ? 1.25 : b >= 0 ? .35 : .7)), side = at(8) >= L.n ? b : -1, latOf = (o, t) => { if (side < 0 || t.i >= L.n) return t.lat; const c = L.sample(t.s, 0, side); return (o.x - c.x) * cos(c.heading) - (o.z - c.z) * sin(c.heading); }, ql = latOf(m, q); // di persimpangan, posisi samping diukur terhadap jalur tujuan
    let want = this.way.at(q.s + 4 + v * .5, b).lat + (side < 0 ? this.home * .3 + .45 * sin(this.t * .35 + this.seed) : 0), force = null; this.follow = null; this.brakeFor = null; this.jumpAt = null; this.passing = null; this.dodge = false;
    const B = [], key = side; // rentang samping yang harus dihindari: [kiri, kanan, bobot, jarak]
    for (const r of this.ramps) { if (r.b !== key) continue; const d = L.diff(r.s, q.s); if (d < -r.len || d > 16) continue; if (r.must) { force = r.lat; continue; } for (const k of [-1, 1]) B.push([r.lat + k * r.wid / 2 - .5, r.lat + k * r.wid / 2 + .5, 9]); }
    if (hazards && force === null) {
      const p = hazards.pad(q, side, lv.sight); if (p) want = p.lat; else if (race?.items && me && !me.item.held && !(me.item.roll > 0)) { const o = race.items.orb(q, side, ql, lv.sight); if (o) { if (this.orbAt !== o) { this.orbAt = o; this.orbGo = this.rnd() < (lv.item?.orb ?? 1); } if (this.orbGo) want = o.lat; } }
      for (const h of hazards.blocks(m, q, side, lv.sight)) { let see = this.seen.get(h.h); if (!see || this.t - see.t > 4) this.seen.set(h.h, see = { on: this.alert > this.t || this.known.has(h.h) || this.rnd() < (h.h.kind === 'collapse' ? max(.85, lv.notice) : lv.notice), t: this.t }); see.t = this.t; if (see.on || this.known.has(h.h)) { B.push([h.a, h.c, 14, h]); if (h.d < 9) this.dodge = true; } }
    }
    if (race && lv.jump) for (const z of race.abilities.zones) { if (z.e === me) continue; const dx = z.x - m.x, dz = z.z - m.z, H = L.H[q.i], d = dx * sin(H) + dz * cos(H); if (d < .5 || d > 11 * lv.sight || abs(z.y - m.y) > 1.5) continue; const l = ql + dx * cos(H) - dz * sin(H); B.push([l - z.r - .4, l + z.r + .4, 7, { d, r: z.r, s: q.s + d, jump: true }]); }
    if (race?.items && lv.jump) for (const z of race.items.traps) { if (z.e === me) continue; const dx = z.x - m.x, dz = z.z - m.z, H = L.H[q.i], d = dx * sin(H) + dz * cos(H); if (d < .3 || d > 13 * lv.sight || abs(z.y - m.y) > 1.5) continue; const l = ql + dx * cos(H) - dz * sin(H); B.push([l - z.r - .4, l + z.r + .4, 9, { d, r: z.r, s: q.s + d, jump: true }]); }
    if (this.lock && this.t > this.lock.t) this.lock = null; const K = this.lock && B.find((o) => o[3]?.h === this.lock.h); // sesudah terpental: pilih satu sisi dan jangan bimbang
    if (K) { const [a, z] = K, okA = a > -lim, okZ = z < lim; this.lock.side ||= okA && (!okZ || ql - a < z - ql) ? -1 : 1; }
    // pembalap lain: yang di depan dihindari/disalip, yang di samping tidak dipepet, yang di belakang bisa ditutup jalurnya
    const R = [], reach = (4 + 3 * lv.pass * st.pass) * lv.sight;
    for (const o of others) {
      if (o === m || !o.track || hypot(o.x - m.x, o.z - m.z) > 14 || abs(o.y - m.y) > 1.5) continue; const d = L.diff(o.track.s, q.s), os = max(0, o.speed), close = v - os, l = latOf(o, o.track);
      if (d > 0 && d < reach + max(0, close) * 1.6 && (close > -.6 || d < 2.5)) { const t = clamp(d / max(close, .8), 0, 1), drift = clamp(sin(o.heading - L.H[o.track.i]) * os * t, -1, 1); R.push({ d, l: l + drift, front: true, os, close, w: 5 * (1 - d / 22) }); }
      else if (abs(d) <= 1.5) R.push({ d, l, front: false }); else if (d < 0 && d > -6 && close < -.2 && lv.pass >= 1 && !open) want += clamp(l - want, -1.1, 1.1) * st.block * .7;
    }
    want = clamp(want, -lim, lim); const cost = (x) => {
      let c = (K && (x - (K[0] + K[1]) / 2) * this.lock.side < 0 ? 9 : 0) + abs(x - want) * .8 + abs(x - ql) * .45 + abs(x - this.goal) * .25; for (const [a, z, w, h] of B) if (x > a && x < z) c += w + min(x - a, z - x); else if (h && h.d > 0 && ((ql <= a && x >= z) || (ql >= z && x <= a))) c += 4 + 60 / (h.d + 5); else if (h && h.d > 0 && ql > a && ql < z) c += 5 * clamp(abs(x - ql) / max(.3, h.d / max(v, 1.5) * 2.4) - 1, 0, 1.6) + ((this.goal - (a + z) / 2) * (x - (a + z) / 2) < 0 ? 2.5 : 0); // sisi yang tidak sempat dicapai
      for (const o of R) { const g = abs(x - o.l); if (o.front) { if (g < st.gap) c += o.w * (1.25 - g / st.gap * .5); } else if (g < .95 || (ql - o.l) * (x - o.l) < 0) c += 6; } return c;
    };
    let best = clamp(ql, -lim, lim), bc = cost(best) - .05; for (let x = -lim; x <= lim + 1e-6; x += min(.3, lim / 2)) { const c = cost(x); if (c < bc) { bc = c; best = x; } } { const c = cost(want); if (c < bc) best = want; }
    if (force !== null) { this.goal = force; return; } this.goal = best;
    for (const o of R) if (o.front) { const g = abs(best - o.l); if (g < st.gap * .9) { if (o.d < 1.6 + o.close * .7) this.follow = min(this.follow ?? 99, o.os + (o.d > 1.3 ? .3 : -.3)); } else if (o.close > .1) this.passing = o; }
    for (const [a, z, , h] of B) if (h && !h.jump && h.d > 0 && ql > a && ql < z && !(best > a && best < z)) this.brakeFor = min(this.brakeFor ?? 99, max(1.8, 2.6 * h.d / abs(best - ql))); // beri waktu untuk bergeser
    for (const [a, z, , h] of B) if (h && best > a && best < z) { // tidak ada celah: lompati bila rendah, tunggu bila bergerak
      if (h.jump && lv.jump && v > 4.5 && !open) { if (!this.jumpAt || L.diff(h.s, this.jumpAt.s) < 0) this.jumpAt = { s: h.s, r: h.r }; } else if (h.wait && h.d < 3 + v * 1.1) this.brakeFor = min(this.brakeFor ?? 99, max(h.d < 2.5 ? 1 : 2.4, v * .55));
    }
  }

  // jalan pintas: untung waktu dibanding risikonya, menurut tingkat, kepribadian, dan posisi
  choose(q, me = null) {
    const L = this.line;
    for (const B of L.branches) {
      const d = L.diff(B.s0, q.s); if (d > 22 || d < -26) { if (this.pick?.k === B.k) this.pick = null; continue; }
      if (this.pick?.k !== B.k) this.pick = { k: B.k, go: d > 5 && this.rnd() < this.odds(B.k, me) }; return this.pick.go ? B.k : -1;
    } return -1;
  }
  odds(k, me = null) {
    if (this.risk !== undefined) return this.risk; const c = this.way.cuts[k], st = this.style, lv = this.level; if (c.gain < .2) return 0;
    const back = me ? (me.place - 3) * .05 : 0, fear = c.risk * (1.1 - .5 * min(1.6, st.risk)) * (1.2 - lv.cut); return clamp((lv.cut * st.risk * (.55 + .12 * c.gain) + back * lv.cut - fear * .5) * (this.failed.has(k) ? .25 : 1), 0, .95);
  }
}
