// Monster Orb + item. Murni logika: pemain dan AI memakai pintu yang sama, use(entry).
// Gangguan ke lawan diteruskan ke AbilitySystem.hit, jadi perisai, kebal sejenak, dan Ultimate tetap berlaku.
import { ITEMS, ORB, RULE, draw } from './config.js';
import { random } from '../ai/levels.js';
import { think } from './ai.js';
const { min, max, abs, hypot, sign, atan2, sin, cos } = Math;
const BLANK = () => ({ held: null, roll: 0, next: null, last: null, nitro: 0, fog: 0, shield: 0, age: 0, wait: 0, got: 0, used: 0 });

export class ItemSystem {
  constructor(race) {
    const L = race.line; this.race = race; this.id = 0; this.shots = []; this.traps = []; this.booms = [];
    this.orbs = (L.def.orbs || []).flatMap((o) => (o.lats || [0]).map((lat) => { const p = L.place({ ...o, lat }); return { x: p.x, y: p.y, z: p.z, s: p.s, lat, b: p.b, on: true, t: 0 }; }));
  }
  reset() { this.rnd = random(this.race.seed * 13 + 3); this.shots.length = this.traps.length = 0; const solo = this.race.entries.length === 1; for (const o of this.orbs) { o.on = !solo; o.t = solo ? -1e9 : 9; } for (const e of this.race.entries) e.item = BLANK(); }
  emit(type, e, more) { this.race.events.push({ type, e, ...more }); }
  give(e, id) { Object.assign(e.item, { held: id, roll: 0, next: null, last: id, age: 0 }); this.emit('itemGot', e, { id }); }
  ready(e) { const q = e.item; return !!q.held && this.race.phase === 'race' && !e.finished && !e.dnf && e.hold <= 0 && e.motor.crashT < 0; }
  clear(e) { const q = e.item; q.nitro = q.fog = q.shield = 0; e.ab.bubble = 0; } // saat respawn: item di tangan tidak hilang

  use(e) {
    if (!this.ready(e)) return false; const q = e.item, d = ITEMS[q.held], m = e.motor, L = this.race.line, b = L.branchOf(m.track.i), v = max(0, m.speed), s = m.track.s, lat = m.track.lat;
    q.held = null; q.used++; this.emit('itemUse', e, { id: d.id });
    if (d.kind === 'throw') this.shots.push({ id: ++this.id, k: d.id, d, e, s: s + .8, lat, b, v: v + d.speed, h: .7, vh: d.up || 0, t: 0, left: d.range || 99, x: m.x, y: m.y + .7, z: m.z });
    if (d.kind === 'seek') { const to = this.race.abilities.ahead(e, d.range); this.shots.push({ id: ++this.id, k: d.id, d, e, to, s: s + .8, lat, b, v: v + d.speed, h: .8, vh: 0, t: 0, left: 999, x: m.x, y: m.y + .8, z: m.z }); }
    if (d.kind === 'drop') { const p = L.sample(s - (d.r + .55), lat, b); this.traps.push({ id: ++this.id, k: d.id, d, e, r: d.r, x: p.x, z: p.z, y: this.race.world.ground(p.x, p.z, m.y + .4), s: p.s ?? s - 1, heading: p.heading, t: 0, life: d.life }); if (this.traps.length > RULE.traps) this.traps.shift(); }
    if (d.id === 'shield') { q.shield = d.dur; e.ab.bubble = d.hits; } if (d.id === 'nitro') q.nitro = d.dur; if (d.id === 'fog') q.fog = d.dur;
    return true;
  }
  // dipanggil setelah AbilitySystem.update, sebelum motor bergerak
  update(dt) {
    const R = this.race, A = R.abilities;
    for (const e of R.entries) {
      const q = e.item, m = e.motor, fx = m.fx; if (e.finished || e.dnf) { q.nitro = q.fog = q.shield = q.roll = 0; q.held = q.next = null; e.ab.bubble = 0; continue; }
      if (q.roll > 0 && (q.roll -= dt) <= 0) this.give(e, q.next); if (q.held) q.age += dt;
      if (q.shield > 0) { q.shield -= dt; if (!(e.ab.bubble > 0)) q.shield = 0; if (q.shield <= 0) { this.emit('itemEnd', e, { id: 'shield', broken: !(e.ab.bubble > 0) }); e.ab.bubble = 0; q.shield = 0; } }
      if (q.nitro > 0) { q.nitro -= dt; if (e.hold <= 0 && m.crashT < 0) { fx.top = max(fx.top, ITEMS.nitro.top * (e.ab.status ? .8 : 1)); fx.thrust = max(fx.thrust, ITEMS.nitro.thrust); fx.safe = 1.7; e.ab.guard = max(e.ab.guard, .6); } if (q.nitro <= 0) q.nitro = 0, this.emit('itemEnd', e, { id: 'nitro' }); }
      if (q.fog > 0) { q.fog -= dt; for (const o of A.rivals(e, ITEMS.fog.r)) A.hit(o, 'mist', e); if (q.fog <= 0) q.fog = 0, this.emit('itemEnd', e, { id: 'fog' }); }
      // ambil Orb: selalu pecah, tetapi item baru hanya didapat bila tangan kosong
      if (R.phase === 'race' && e.hold <= 0) for (const o of this.orbs) if (o.on && abs(m.x - o.x) < ORB.radius && abs(m.z - o.z) < ORB.radius && hypot(m.x - o.x, m.z - o.z) < ORB.radius && abs(m.y - o.y) < 1.7) {
        o.on = false; o.t = 0; const fresh = !q.held && !(q.roll > 0); this.emit('orb', e, { orb: o, fresh }); if (fresh) { q.roll = ORB.roll; q.next = draw(e.place, q.last, this.rnd()); q.got++; }
      }
    }
    for (const o of this.orbs) if ((o.t += dt) >= ORB.respawn && !o.on) { o.on = true; o.t = 0; this.emit('orbBack', null, { orb: o }); }
    this.move(dt); this.tripwire(dt);
  }
  move(dt) {
    const R = this.race, L = R.line, A = R.abilities;
    for (const q of this.shots) {
      q.t += dt; const d = q.d; let boom = false;
      if (q.k === 'bug') {
        const tg = q.to && A.free(q.to) ? q.to : null; if (tg) { // pindah jalur hanya di luar bentang jalan pintas supaya tidak melompat antar jalan
          const tb = L.branchOf(tg.motor.track.i), B = L.branches[q.b >= 0 ? q.b : tb]; if (tb !== q.b && (!B || (() => { const u = L.diff(q.s, B.s0); return u <= .5 || u >= B.len - .5; })())) q.b = tb;
          const want = min(d.top, max(tg.motor.speed + d.speed, 7)); q.v += (want - q.v) * min(1, 3 * dt); const l = tg.motor.track.lat - q.lat; if (L.diff(tg.motor.track.s, q.s) < 14) q.lat += sign(l) * min(abs(l), 6 * dt);
          if (L.diff(q.s, tg.motor.track.s) > 2.5) q.left = 0;
        } if (q.t > d.life) q.left = 0;
      } else { // bidikan ringan ke lawan yang tepat di depan benda
        const tg = A.ahead({ motor: { track: { s: q.s - .6 } } }, 9); if (tg && tg !== q.e) { const l = tg.motor.track.lat - q.lat; q.lat += sign(l) * min(abs(l), d.aim * dt); }
      }
      if (q.k === 'bomb') { q.vh -= 11 * dt; q.h += q.vh * dt; if (q.h < .3) { q.h = .3; q.vh = q.vh < -1.5 ? -q.vh * .42 : 0; q.v *= .8; } if (q.t > d.fuse) boom = true; }
      const sp = q.b >= 0 ? L.branches[q.b].len / L.branches[q.b].length : 1, st = q.v * dt; q.s = (q.s + st * sp + L.length) % L.length; q.left -= st; const i = L.idx(q.s, q.b), hw = L.half[i] - .3; q.lat = min(hw, max(-hw, q.lat));
      const p = L.sample(q.s, q.lat, q.b); q.x = p.x; q.z = p.z; q.heading = p.heading; q.y = max(p.y, R.world.ground(p.x, p.z, p.y + 1)) + (q.k === 'bomb' ? q.h : q.k === 'bug' ? .75 + sin(q.t * 9) * .1 : .55);
      for (const o of R.entries) if (o !== q.e && A.free(o) && hypot(o.motor.x - q.x, o.motor.z - q.z) < (q.k === 'bug' ? .8 : .85) + st && abs(o.motor.y + .5 - q.y) < 1.5) {
        if (q.k === 'bomb') boom = true; else { const r = A.hit(o, d.effect, q.e); this.emit('itemBurst', q.e, { id: q.k, x: q.x, y: q.y, z: q.z, to: o, res: r }); q.done = true; } break;
      }
      if (boom) { let n = 0; for (const o of R.entries) if (o !== q.e && A.free(o) && hypot(o.motor.x - q.x, o.motor.z - q.z) < d.blast && abs(o.motor.y - q.y) < 2.5 && A.hit(o, d.effect, q.e) !== 'none') n++; this.emit('itemBurst', q.e, { id: 'bomb', x: q.x, y: q.y, z: q.z, n }); if (!n) this.emit('itemMiss', q.e, { id: 'bomb', x: q.x, y: q.y, z: q.z }); q.done = true; }
      else if (!q.done && q.left <= 0) { this.emit('itemMiss', q.e, { id: q.k, x: q.x, y: q.y, z: q.z }); q.done = true; }
    } this.shots = this.shots.filter((q) => !q.done);
  }
  tripwire(dt) {
    const R = this.race, A = R.abilities;
    for (const z of this.traps) { z.t += dt; if (z.t > z.life) { this.emit('itemMiss', z.e, { id: z.k, x: z.x, y: z.y, z: z.z, quiet: true }); continue; }
      for (const o of R.entries) if (o !== z.e && A.free(o) && o.motor.grounded && abs(o.motor.y - z.y) < 1 && hypot(o.motor.x - z.x, o.motor.z - z.z) < z.r + .18) { const r = A.hit(o, z.d.effect, z.e); if (r === 'none') continue; this.emit('itemBurst', z.e, { id: z.k, x: z.x, y: z.y, z: z.z, to: o, res: r }); if (z.k === 'banana') z.t = 1e3; else z.life = min(z.life, z.t + 3.5); break; }
    } this.traps = this.traps.filter((z) => z.t <= z.life);
  }
  // mata AI: Orb terdekat yang masih terjangkau di depan
  orb(q, b, ql, sight = 1) { const L = this.race.line; let best = null, bc = 99; for (const o of this.orbs) { if (!o.on || o.b !== b) continue; const d = L.diff(o.s, q.s); if (d < 1 || d > 22 * sight || abs(o.lat - ql) > 1 + d * .24) continue; const c = d * .25 + abs(o.lat - ql); if (c < bc) { bc = c; best = o; } } return best; }
  chased(e) { return this.shots.some((q) => (q.k === 'bug' && q.to === e) || (q.e !== e && hypot(q.x - e.motor.x, q.z - e.motor.z) < 9 && this.race.line.diff(e.motor.track.s, q.s) > 0)); }
  think(e, dt) { think(this, e, dt); }
}
