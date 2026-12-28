// Kapan AI memakai item. Setiap item punya alasan sendiri; kalau belum menguntungkan, item disimpan dulu.
import { LEVELS, STYLES } from '../ai/levels.js';
const { abs } = Math;
const open = (o) => !o.ab.status && o.ab.immune <= 0 && !(o.ab.bubble > 0) && !o.ab.shield && !o.ab.clones;

export function think(sys, e, dt) {
  const q = e.item, lv = (e.driver?.level ?? LEVELS.normal).item ?? LEVELS.normal.item, st = e.driver?.style ?? STYLES.balanced; if (!q.held) { q.wait = lv.wait * (.6 + .8 * (e.driver?.rnd?.() ?? .5)) / st.skill; return; }
  if ((q.wait -= dt) > 0 || !sys.ready(e) || e.ab.status) return; q.wait = .25; if (suits(sys, e, q.held, lv, q.age)) sys.use(e);
}
function clear(sys, e) { const L = sys.race.line, m = e.motor, b = L.branchOf(m.track.i); return m.speed > 2.5 && m.grounded && ![5, 10, 15, 20].some((k) => { const i = L.idx(m.track.s + k, b); return abs(L.K[i]) > .06 || L.gone[i]; }); }
export function suits(sys, e, id, lv, age) {
  const race = sys.race, L = race.line, m = e.motor, s = m.track.s, smart = lv.smart, late = age > lv.hold, gap = (o) => L.diff(o.motor.track.s, s), live = race.entries.filter((o) => o !== e && sys.race.abilities.free(o)), same = (o) => L.branchOf(o.motor.track.i) === L.branchOf(m.track.i);
  const front = live.filter((o) => gap(o) > 1.5 && same(o)).sort((a, b) => gap(a) - gap(b)), back = live.filter((o) => gap(o) < -1.2 && same(o)).sort((a, b) => gap(b) - gap(a)), f = front[0], ok = (o) => smart < .5 || open(o);
  if (id === 'bomb') return !!f && gap(f) > 4 && gap(f) < 17 && ok(f);
  if (id === 'ice') return !!f && gap(f) < (late ? 26 : 18) && ok(f) && (smart < .5 || abs(f.motor.track.lat - m.track.lat) < (late ? 3 : 1.7));
  if (id === 'bug') { const t = race.abilities.ahead(e, 60); return !!t && (late || ok(t)); }
  if (id === 'slime' || id === 'banana') return !!back[0] && gap(back[0]) > (late ? -16 : -8) && (smart < .5 || late || abs(back[0].motor.track.lat - m.track.lat) < 2.2);
  if (id === 'shield') return sys.chased(e) || (smart < .5 && late) || live.some((o) => abs(gap(o)) < 10 && (o.ab.energy >= 100 || (gap(o) < 0 && ['bomb', 'ice', 'bug'].includes(o.item.held)))) || (age > lv.hold + 8 && live.some((o) => abs(gap(o)) < 6));
  if (id === 'nitro') return clear(sys, e) && !(e.pad > 0) && !e.ab.ultimate && (late || !!race.abilities.ahead(e, 26));
  return race.abilities.rivals(e, 7).filter(ok).length >= (smart >= 1 && !late ? 2 : 1); // fog
}
