// Sistem kemampuan: cooldown, energi, efek pada fisika, jejak, tembakan, dan perlindungan.
// Murni logika. Pemain dan AI memakai pintu yang sama: use(entry, 'skill' | 'ultimate').
import { think } from '../ai/tactics.js';
import { ABILITIES, EFFECTS, ENERGY, GUARD } from './config.js';
const { min, max, abs, hypot, sin, sign, floor } = Math;
const NEUTRAL = { top: 1, thrust: 0, grip: 1, push: 1, mass: 1, size: 1, safe: 1 };

export class AbilitySystem {
  constructor(race, config = ABILITIES) { this.race = race; this.config = config; this.zones = []; this.shots = []; this.waves = []; this.id = 0; }
  reset() {
    this.zones.length = this.shots.length = this.waves.length = 0; this.t = 0;
    this.race.entries.forEach((e, i) => { e.ab = { def: this.config[e.id], cd: 3 + i * .4, cdMax: this.config[e.id].skill.cd, energy: 0, skill: null, ultimate: null, status: null, immune: 0, shield: 0, clones: 0, bubble: 0, landed: 0, cast: null, wait: 2 + i * .9, guard: 0, last: null }; e.motor.fx = { ...NEUTRAL }; });
  }
  ready(e, kind) { const a = e.ab, m = e.motor; return this.race.phase === 'race' && !e.finished && !e.dnf && e.hold <= 0 && m.crashT < 0 && !a[kind] && (kind === 'skill' ? a.cd <= 0 : a.energy >= ENERGY.max); }
  emit(type, e, more) { this.race.events.push({ type, e, ...more }); }
  gain(e, n) { if (!e.ab.ultimate) e.ab.energy = min(ENERGY.max, e.ab.energy + n); }

  use(e, kind) {
    if (!this.ready(e, kind)) return false;
    const a = e.ab, d = a.def[kind], m = e.motor, R = this.race.line;
    a[kind] = { t: 0, d, next: 0, trail: null, from: a.landed }; if (kind === 'skill') a.cd = a.cdMax; else a.energy = 0;
    a.cast = { kind, t: 0, dur: kind === 'skill' ? GUARD.cast : GUARD.castUltimate };
    if (d.shield) a.shield = d.shield; if (d.clones) a.clones = d.clones; if (d.surge) m.speed = max(m.speed, 0) + d.surge;
    if (kind === 'ultimate' && a.status) { a.status = null; a.immune = GUARD.immune; }
    this.emit('ability', e, { kind, name: d.name });
    if (d.wave) this.waves.push({ e, r: 0, max: d.wave.r, effect: d.wave.effect, hit: new Set([e]), x: m.x, y: m.y, z: m.z, id: ++this.id });
    if (d.shot) { const tg = this.ahead(e, d.shot.range); this.shots.push({ id: ++this.id, e, target: tg, s: m.track.s + 1, lat: m.track.lat, b: R.branchOf(m.track.i), v: max(0, m.speed) + d.shot.speed, left: d.shot.range + 14, effect: d.shot.effect, x: m.x, y: m.y + .7, z: m.z }); }
    if (d.bolt) { const tg = this.ahead(e, d.bolt.range); this.emit('bolt', e, { to: tg }); if (tg) this.hit(tg, d.bolt.effect, e); }
    return true;
  }
  free(o) { return !o.finished && !o.dnf && o.hold <= 0 && o.ghost <= 0; }
  dist(a, b) { return hypot(a.motor.x - b.motor.x, a.motor.z - b.motor.z); }
  rivals(e, r) { return this.race.entries.filter((o) => o !== e && this.free(o) && this.dist(e, o) < r).sort((a, b) => this.dist(e, a) - this.dist(e, b)); }
  ahead(e, range) { let best = null, bd = range; for (const o of this.race.entries) { if (o === e || !this.free(o)) continue; const d = this.race.line.diff(o.motor.track.s, e.motor.track.s); if (d > .5 && d < bd) { bd = d; best = o; } } return best; }

  // Terapkan gangguan. Satu gangguan pada satu waktu, lalu kebal sejenak, supaya kendali tidak hilang lama.
  hit(o, name, src) {
    const a = o.ab, ef = EFFECTS[name], m = o.motor; if (!this.free(o) || a.status || a.immune > 0) return 'none';
    if (src?.ab) src.ab.landed++;
    if (a.bubble > 0) { a.bubble--; a.immune = .7; this.gain(o, ENERGY.block); this.emit('block', o, { by: src, bubble: true }); return 'block'; } // Monster Shield (item)
    if (a.shield > 0) { a.shield--; a.immune = .7; this.gain(o, ENERGY.block); this.emit('block', o, { by: src }); if (!a.shield && a.skill?.d.shield) this.end(o, 'skill'); return 'block'; }
    if (a.clones > 0) { a.clones--; a.immune = .7; this.emit('decoy', o, { by: src }); if (!a.clones && a.skill?.d.clones) this.end(o, 'skill'); return 'decoy'; }
    const k = a.ultimate?.d.resist ?? 1; a.status = { name, ef, t: ef.t * k, dur: ef.t * k };
    if (ef.hit && m.speed > 0) m.speed *= 1 - (1 - ef.hit) * k;
    if (ef.hop && k === 1 && m.grounded && m.crashT < 0) { for (const w of m.wheels) { w.v = ef.hop; w.on = false; w.y += .002; } m.grounded = false; m.airT = 0; m.pushT = m.revT = -1; }
    if (src) this.gain(src, ENERGY.hit); this.emit('hit', o, { by: src, effect: name }); return 'hit';
  }
  end(e, kind) { const a = e.ab, d = a[kind]?.d, from = a[kind]?.from; if (!d) return; a[kind] = null; if (d.shield) a.shield = 0; if (d.clones) a.clones = 0; a.guard = 1.2; this.emit('abilityEnd', e, { kind }); if ((d.wave || d.aura || d.strike || d.bolt) && a.landed === from) this.emit('abilityMiss', e, { kind }); }
  clear(e) { this.end(e, 'skill'); e.ab.status = null; e.ab.immune = 0; } // saat respawn
  checkpoint(e) { this.gain(e, ENERGY.checkpoint); }

  // dipanggil sebelum motor bergerak
  update(dt) {
    this.t += dt; const R = this.race, L = R.line;
    for (const e of R.entries) {
      const a = e.ab, m = e.motor, fx = Object.assign(m.fx, NEUTRAL);
      if (e.finished || e.dnf) { this.end(e, 'skill'); this.end(e, 'ultimate'); a.status = a.cast = null; continue; }
      a.immune = max(0, a.immune - dt); a.guard = max(0, a.guard - dt); if (!a.skill) a.cd = max(0, a.cd - dt);
      if (e.hold <= 0) this.gain(e, ENERGY.perSecond * dt * (1 + ENERGY.trailing * (e.place - 1)));
      if (a.cast && (a.cast.t += dt) >= a.cast.dur) a.cast = null;
      if (a.status && (a.status.t -= dt) <= 0) { a.status = null; a.immune = GUARD.immune; }
      for (const kind of ['skill', 'ultimate']) {
        const u = a[kind]; if (!u) continue; const d = u.d; u.t += dt; if (u.t >= d.dur) { this.end(e, kind); continue; }
        if (e.hold > 0 || m.crashT >= 0) continue;
        fx.top = max(fx.top, d.top || 1); fx.thrust = max(fx.thrust, d.thrust || 0); fx.mass = max(fx.mass, d.mass || 1); fx.size = max(fx.size, d.scale ? 1.45 : 1); if (d.thrust) { fx.grip = 1.16; fx.safe = 1.7; }
        if (d.trail && m.grounded && (!u.trail || hypot(m.x - u.trail.x, m.z - u.trail.z) > d.trail.every)) { u.trail = { x: m.x, z: m.z }; const p = L.sample(m.track.s - .7, m.track.lat, L.branchOf(m.track.i)); this.zones.push({ id: ++this.id, e, kind: d.trail.kind, effect: d.trail.effect, r: d.trail.r, x: p.x, y: R.world.ground(p.x, p.z), z: p.z, heading: p.heading, t: 0, life: d.trail.life }); if (this.zones.length > 80) this.zones.shift(); }
        if (d.aura) for (const o of this.rivals(e, d.aura.r)) this.hit(o, d.aura.effect, e);
        if (d.strike && u.t >= u.next) { u.next += d.strike.every; const o = this.rivals(e, d.strike.r).find((o) => !o.ab.status && o.ab.immune <= 0); this.emit('strike', e, { to: o || null }); if (o) this.hit(o, d.strike.effect, e); }
      }
      if (a.guard > 0 || a.status || a.immune > 0) fx.safe = 1.7; // sisa laju atau gangguan tidak membuat pembalap terjungkal di pagar
      if (a.status) { const s = a.status.ef; fx.top *= s.top ?? 1; fx.push *= s.push ?? 1; fx.grip *= s.grip ?? 1; }
    }
    for (const w of this.waves) { w.r += 24 * dt; for (const o of R.entries) if (!w.hit.has(o) && hypot(o.motor.x - w.x, o.motor.z - w.z) < min(w.r, w.max)) { w.hit.add(o); this.hit(o, w.effect, w.e); } } this.waves = this.waves.filter((w) => w.r < w.max);
    for (const z of this.zones) { z.t += dt; for (const o of R.entries) if (o !== z.e && o.motor.grounded && abs(o.motor.y - z.y) < 1 && hypot(o.motor.x - z.x, o.motor.z - z.z) < z.r + .15) this.hit(o, z.effect, z.e); } this.zones = this.zones.filter((z) => z.t < z.life);
    for (const q of this.shots) { // mengikuti jalan sehingga tidak menabrak dinding tikungan
      const st = q.v * dt; q.s += st; q.left -= st; const tg = q.target && this.free(q.target) ? q.target : null;
      if (tg) { const l = tg.motor.track.lat - q.lat; q.lat += sign(l) * min(abs(l), 7 * dt); }
      const p = L.sample(q.s, q.lat, q.b); q.x = p.x; q.z = p.z; q.y = R.world.ground(p.x, p.z) + .7;
      for (const o of R.entries) if (o !== q.e && this.free(o) && abs(L.diff(o.motor.track.s, q.s)) < .5 + st && hypot(o.motor.x - q.x, o.motor.z - q.z) < 1.1 + st && o.motor.y - q.y < 1.2) { this.hit(o, q.effect, q.e); this.emit('burst', q.e, { x: q.x, y: q.y, z: q.z }); q.left = 0; q.hit = true; break; }
      if (q.left <= 0 && !q.hit) this.emit('abilityMiss', q.e, { kind: 'skill' });
    } this.shots = this.shots.filter((q) => q.left > 0);
  }
  steer(e, inp) { const ef = e.ab.status?.ef, w = (e.ai ? ef?.wobble || 0 : 0) + (ef?.sway || 0); return w ? { ...inp, steer: max(-1, min(1, inp.steer + sin(this.t * 6 + e.motor.x) * w)) } : inp; }
  // setelah bergerak: kemampuan & gangguan tidak boleh melempar pembalap dari jembatan
  protect(e) {
    const a = e.ab, m = e.motor, q = m.track, L = this.race.line; if (!q || !L.open[q.i] || !(a.skill || a.ultimate || a.status || a.guard > 0 || a.immune > 0)) return;
    const over = abs(q.lat) - (L.E[q.i] - .35); if (over <= 0 || m.y < L.Y[q.i] - .6) return; const d = sign(q.lat);
    m.x -= q.nx * d * over; m.z -= q.nz * d * over; q.lat -= d * over; const t = Math.atan2(sin(L.H[q.i] - m.heading), Math.cos(L.H[q.i] - m.heading)); if (abs(t) < 1.5) m.heading += t * .12;
  }
  think(e, dt) { think(this, e, dt); } // keputusan AI ada di ai/tactics.js
}
