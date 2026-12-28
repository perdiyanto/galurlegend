// Aturan balapan: start, checkpoint berurutan, lap, peringkat, finish, respawn, benturan antar pembalap.
// Murni logika sehingga bisa dipakai di semua map dan diuji tanpa grafis.
import { ScooterMotor, TUNE } from '../motor.js';
import { AIDriver } from '../ai/driver.js';
import { levelOf, styleOf } from '../ai/levels.js';
import { character } from '../characters/roster.js';
import { AbilitySystem } from '../abilities/system.js';
import { ItemSystem } from '../items/system.js';
import { applyStats, factor } from '../characters/stats.js';
const { min, max, abs, hypot, sin, cos } = Math;

export const RULES = { laps: 3, intro: 4.2, countdown: 3, finishLimit: 60, respawnHold: 1.3, ghost: 2.2, stuckTime: 7 };

export class Race {
  // racers: [{ id, name, stats, ai: null | { top, lane } }], urutan = posisi grid start
  constructor({ line, world, racers, tune, hazards = null, rules = {}, level = 'normal', seed = 1 }) {
    this.hazards = hazards; this.level = levelOf(level); this.seed = seed; this.line = line; this.world = world; this.R = { ...RULES, ...rules }; this.N = line.cps.length; this.tune = tune; this.abilities = new AbilitySystem(this); this.items = new ItemSystem(this); this.setRacers(racers);
  }
  setRacers(racers) {
    const { line, world, tune } = this; this.entries = racers.map((r, i) => ({ ...r, motor: new ScooterMotor(world, applyStats(applyStats({ ...TUNE, ...tune }, r.ride), r.stats)), driver: new AIDriver(line, world.surfaces, { ...(r.ai || {}), top: (r.ai?.top ?? 8.4) * factor(r.stats, 'speed'), seed: i + 1, ...(r.ai ? { level: this.level, style: styleOf(r.id) } : {}) }) }));
    this.player = this.entries.find((e) => !e.ai) || this.entries[0]; this.reset();
  }
  setLevel(id) { this.level = levelOf(id); for (const e of this.entries) if (e.ai) e.driver.level = this.level; }
  reset() {
    this.phase = 'wait'; this.t = 0; this.time = 0; this.firstFinish = null; this.events = []; this.count = null;
    this.entries.forEach((e, i) => {
      const p = this.line.sample(-2.6 - i * 1.55, (i % 2 ? -1 : 1) * 1.5); e.motor.reset(p.x, p.z, p.heading); this.world.fence(e.motor, () => {});
      Object.assign(e, { passed: 0, lap: 1, s: e.motor.track.s, progress: 0, finished: false, time: null, dnf: false, place: i + 1, hold: 0, ghost: 0, stuck: 0, wrong: 0, bestS: 0, laps: [], lapStart: 0, pad: -1, stick: 0, cuts: 0, onCut: -1, spawnT: 1 });
      e.driver.lane = e.motor.track.lat; e.driver.reset(this.seed * 7 + i + 1); this.measure(e);
    }); this.rank(); this.abilities.reset(); this.items.reset(); this.hazards?.reset();
  }
  start() { this.reset(); this.phase = 'intro'; }
  get remaining() { return this.firstFinish === null ? null : max(0, this.R.finishLimit - (this.time - this.firstFinish)); }

  update(dt, input) {
    this.t += dt;
    if (this.phase === 'wait') return;
    if (this.phase === 'intro') { if (this.t >= this.R.intro) { this.phase = 'countdown'; this.t = 0; } return; }
    if (this.phase === 'countdown') {
      const n = Math.ceil(this.R.countdown - this.t); if (n > 0 && n !== this.count) { this.count = n; this.events.push({ type: 'count', n }); }
      if (this.t < this.R.countdown) return;
      this.phase = 'race'; this.count = null; this.events.push({ type: 'go' });
    }
    if (this.phase !== 'over') this.time += dt;
    const motors = this.entries.map((e) => e.motor), lead = this.player.progress, A = this.abilities, Z = this.hazards, I = this.items; A.update(dt); I.update(dt); Z?.update(dt);
    if (input.skillHit) A.use(this.player, 'skill'); if (input.ultimateHit) A.use(this.player, 'ultimate'); if (input.itemHit) I.use(this.player);
    for (const e of this.entries) {
      const m = e.motor; e.ghost = max(0, e.ghost - dt);
      if (e.hold > 0) { e.hold -= dt; continue; }
      let inp;
      if (e.finished || e.dnf) inp = e.driver.drive(m, [], dt, { park: { s: 30 - e.place * 2.6, lat: (e.place % 2 ? -1 : 1) * 2.2 } }); // kontrol dihentikan, menepi sendiri
      else if (e.ai) inp = e.driver.drive(m, motors, dt, { boost: min(this.level.catchUp[1], max(this.level.catchUp[0], (lead - e.progress) / 700)) + e.motor.fx.top - 1, hazards: Z, race: this, me: e });
      else inp = input;
      if (e.ai && !e.finished && !e.dnf) { A.think(e, dt); I.think(e, dt); }
      Z?.before(e, dt); m.update(dt, A.steer(e, inp)); A.protect(e); Z?.after(e, this); if (e.ai && this.events.length) for (const v of this.events) if (v.e === e && v.h && v.type !== 'smash') e.driver.learn(v.h); this.progress(e, dt); this.safety(e, dt);
    }
    this.bumpRacers();
    if (this.phase === 'race') {
      this.rank();
      if (this.entries.every((e) => e.finished) || this.remaining === 0) { for (const e of this.entries) if (!e.finished) e.dnf = true; this.rank(); this.phase = 'over'; this.events.push({ type: 'over' }); }
    }
  }
  measure(e) { // jarak tempuh total: checkpoint yang sudah sah + jarak dari checkpoint terakhir
    const gap = this.line.gap, last = e.passed ? this.line.cps[(e.passed - 1) % this.N] : 0, d = this.line.diff(e.s, last);
    e.progress = e.passed ? (e.passed - 1) * gap + min(d, gap) : min(0, d);
  }
  progress(e, dt) {
    const L = this.line, m = e.motor, s = m.track.s, d = L.diff(s, e.s), from = e.s; e.s = s;
    if (e.finished || e.dnf) return;
    if (abs(d) < 6) { // checkpoint hanya sah bila dilewati maju dan berurutan
      const cp = L.cps[e.passed % this.N], a = L.diff(cp, from), b = L.diff(s, cp);
      if (d > 0 && a >= -1e-4 && a <= d + 1e-4 && b >= -1e-4 && b < 6) {
        e.passed++; e.stuck = 0; this.abilities.checkpoint(e); const k = (e.passed - 1) % this.N, t = this.time - dt * max(0, b / max(d, 1e-6));
        if (k === 0 && e.passed > 1) {
          e.laps.push(t - e.lapStart); e.lapStart = t;
          if (e.laps.length >= this.R.laps) { e.finished = true; e.time = t; this.firstFinish ??= t; this.rank(); this.events.push({ type: 'finish', e }); }
          else { e.lap = e.laps.length + 1; this.events.push({ type: 'lap', e, lap: e.lap }); }
        } else this.events.push({ type: 'cp', e, k });
      }
    }
    const fw = cos(m.heading - L.H[m.track.i]) * m.speed; e.wrong = fw < -.8 && m.crashT < 0 && m.revT < 0 ? e.wrong + dt : 0;
    const b = L.branchOf(m.track.i); if (b !== e.onCut && (b < 0 || abs(m.track.lat) < L.half[m.track.i])) { if (b >= 0 && abs(L.projectMain(m.x, m.z, L.w(Math.round(s / L.ds))).lat) > L.W / 2 + 1) { e.onCut = b; e.cuts++; this.events.push({ type: 'cut', e, b }); } else if (b < 0) e.onCut = -1; }
    this.measure(e);
  }
  safety(e, dt) { // jatuh ke jurang, memotong lintasan, atau tersangkut
    const L = this.line, m = e.motor, out = m.y < L.def.killY || abs(m.track.lat) > L.E[m.track.i] + 5;
    if (e.finished || e.dnf) { if (out) { const p = L.sample(12); m.reset(p.x, p.z, p.heading); this.world.fence(m, () => {}); e.s = m.track.s; } return; }
    const past = e.passed ? L.diff(e.s, L.cps[(e.passed - 1) % this.N]) : 0, cut = past > L.gap + 8;
    if (e.ai) { if (e.progress > e.bestS + .6) { e.bestS = e.progress; e.stuck = 0; } else e.stuck += dt; }
    if (out || cut || (e.ai && e.stuck > this.R.stuckTime)) this.respawn(e, out ? 'fall' : cut ? 'cut' : 'stuck');
  }
  respawn(e, why = 'manual') {
    if (this.phase !== 'race' || e.finished || e.hold > 0) return;
    const L = this.line, m = e.motor, from = { x: m.x, y: m.y, z: m.z }, s = (e.passed ? L.cps[(e.passed - 1) % this.N] : -3) + .4;
    let lat = 0, best = -1; for (const c of [0, 1.8, -1.8]) { const p = L.sample(s, c), d = min(9, ...this.entries.filter((o) => o !== e).map((o) => hypot(o.motor.x - p.x, o.motor.z - p.z))); if (d > best + .5) { best = d; lat = c; } }
    const p = L.sample(s, lat); m.reset(p.x, p.z, p.heading); this.world.fence(m, () => {}); this.abilities.clear(e); this.items.clear(e);
    Object.assign(e, { s: m.track.s, hold: this.R.respawnHold, ghost: this.R.respawnHold + this.R.ghost, stuck: 0, wrong: 0, pad: -1, stick: 0, onCut: -1, spawnT: 0 }); e.driver.respawned(); e.driver.lane = e.driver.goal = lat; this.measure(e); e.bestS = e.progress; this.events.push({ type: 'respawn', e, why, from });
  }
  rank() {
    const o = [...this.entries].sort((a, b) => (a.finished && b.finished ? a.time - b.time : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress)); o.forEach((e, i) => { e.place = i + 1; }); this.order = o;
  }
  bumpRacers() { // dorongan lembut antar skuter, tidak pernah menjatuhkan
    const E = this.entries.filter((e) => !e.ghost && !e.finished && !e.dnf && e.motor.crashT < 0);
    for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) {
      const A = E[a].motor, B = E[b].motor, wa = A.T.mass * A.fx.mass, wb = B.T.mass * B.fx.mass, mb = 2 * wb / (wa + wb), ma = 2 - mb; // yang lebih stabil lebih sulit digeser
      if (abs(A.x - B.x) > 1.6 || abs(A.z - B.z) > 1.6 || abs(A.y - B.y) > .8) continue;
      for (const i of [.26, -.26]) for (const j of [.26, -.26]) {
        const dx = B.x + sin(B.heading) * j - A.x - sin(A.heading) * i, dz = B.z + cos(B.heading) * j - A.z - cos(A.heading) * i, d = hypot(dx, dz) || 1e-4, over = .28 * (A.fx.size + B.fx.size) - d; if (over <= 0) continue;
        const nx = dx / d, nz = dz / d; A.x -= nx * over * .3 * mb; A.z -= nz * over * .3 * mb; B.x += nx * over * .3 * ma; B.z += nz * over * .3 * ma;
        const va = A.speed * (sin(A.heading) * nx + cos(A.heading) * nz), vb = B.speed * (sin(B.heading) * nx + cos(B.heading) * nz), rel = va - vb; if (rel <= 0) continue;
        A.speed -= rel * .12 * mb * Math.sign(va || 1) * abs(sin(A.heading) * nx + cos(A.heading) * nz); B.speed += rel * .12 * ma * (sin(B.heading) * nx + cos(B.heading) * nz);
        if (rel > 1.5) this.events.push({ type: 'bump', a: E[a], b: E[b] });
      }
    }
  }
}
export const fmt = (t) => { if (t == null) return '-'; const c = Math.floor(t * 100 + 1e-6); return `${Math.floor(c / 6000)}:${String(Math.floor(c / 100) % 60).padStart(2, '0')},${String(c % 100).padStart(2, '0')}`; };
// Susunan grid: [monster, skuter, kemampuan AI | null = pemain]. Skuter AI hanya tampilan; statistiknya netral.
const GRID = [
  ['flamo', 'flame', { top: 9.1, lane: 1.2 }], ['shadow', 'shadow', { top: 9.05, lane: -1.4 }], ['zappy', 'monster', { top: 9.05, lane: .2 }],
  ['frosty', 'ice', { top: 9, lane: 2 }], ['rocky', 'rock', { top: 9, lane: -2.2 }], ['blobby', 'classic', null],
];
// roster(id, ride): monster pemain bertukar tempat grid dengan Blobby; ride = statistik skuter pemain (termasuk upgrade)
export const roster = (hero = 'blobby', ride = null) => GRID.map(([id, sc, ai]) => { const c = character(ai === null ? hero : id === hero ? 'blobby' : id); return { id: c.id, name: c.name, color: c.materials.accent, icon: c.icon, stats: c.stats, scooter: sc, ride: ai === null ? ride : null, ai }; });
export const ROSTER = roster();
