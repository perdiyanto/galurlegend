// Kapan AI memakai Skill dan Ultimate. Pintu yang dipakai sama dengan pemain: sys.use(entry, jenis).
import { LEVELS, STYLES } from './levels.js';
const { abs, min } = Math;
const open = (o) => !o.ab.status && o.ab.immune <= 0, bare = (o) => open(o) && !o.ab.shield && !o.ab.clones;

export function think(sys, e, dt) {
  const a = e.ab, lv = e.driver?.level.skill ?? LEVELS.normal.skill, st = e.driver?.style ?? STYLES.balanced, ripe = a.ripe ??= { skill: 0, ultimate: 0 };
  for (const k of ['skill', 'ultimate']) ripe[k] = sys.ready(e, k) ? ripe[k] + dt : 0;
  if ((a.wait -= dt) > 0) return; a.wait = .35;
  for (const kind of ['ultimate', 'skill']) {
    if (!ripe[kind] || (kind === 'skill' ? a.ultimate : a.skill)) continue; // satu kemampuan pada satu waktu
    if (!suits(sys, e, kind, a.def[kind], lv, ripe[kind] * st.skill)) continue;
    if (sys.use(e, kind)) { a.wait = lv.rest * (.7 + .6 * (e.driver?.rnd() ?? .5)) / st.skill; return; }
  }
}
// jalan cukup lurus dan tidak sedang menuju celah
function clear(sys, e) { const L = sys.race.line, m = e.motor, b = L.branchOf(m.track.i); return m.speed > 3 && m.grounded && ![6, 12, 18, 24].some((k) => { const i = L.idx(m.track.s + k, b); return abs(L.K[i]) > .055 || L.gone[i]; }); }
function suits(sys, e, kind, d, lv, ripe) {
  const race = sys.race, late = ripe > lv.hold, last = e.lap === race.R.laps && e.passed % race.N >= race.N - 3 && e.passed > 1; // jangan sampai tersisa di akhir balapan
  if (kind === 'ultimate' && last && clear(sys, e)) return true;
  if (d.use === 'ahead') { const t = sys.ahead(e, (d.shot || d.bolt).range * .75); return !!t && (lv.smart < .5 || late || (lv.smart < 1 ? open(t) : bare(t))); }
  if (d.use === 'straight') return clear(sys, e) && (late || lv.smart < .5 || !(e.pad > 0));
  if (d.shield || d.clones) { // bertahan: saat ada ancaman nyata
    if (sys.shots.some((q) => q.target === e) || a_threat(sys, e)) return true; return (late || lv.smart < .5) && sys.rivals(e, 9).length > 0;
  }
  const r = d.wave?.r ?? d.strike?.r ?? d.aura?.r ?? 9, near = sys.rivals(e, min(r, 14)).filter((o) => lv.smart < .5 || open(o)).length;
  return near >= (lv.smart >= 1 && !late ? 2 : 1) || (ripe > lv.hold + 6 && clear(sys, e));
}
const a_threat = (sys, e) => sys.rivals(e, 11).some((o) => o.ab.energy >= 100 || (o.ab.cd < 1 && (o.ab.def.skill.shot || o.ab.def.skill.bolt) && sys.race.line.diff(e.motor.track.s, o.motor.track.s) > 0) || (o.ab.ultimate && !o.ab.ultimate.d.scale));
