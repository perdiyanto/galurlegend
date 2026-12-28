// Tampilan rintangan & boost pad. Logika ada di hazards.js; di sini hanya mengikuti keadaannya.
import * as THREE from '../../vendor/three.module.min.js';
import { paint, vmat, mat, glow, tex, box, ball, tube, inst } from './kit.js';
import { SKINS } from '../maps/skins.js';
const { sin, cos, PI, min, max, hypot, asin } = Math;

export function createHazardView({ G, line, hazards, theme }) {
  const C = theme.C, cache = {}, M = vmat({ roughness: .7 }), out = [], pitch = (s, b) => -asin(max(-.5, min(.5, (line.sample(s + 1, 0, b).y - line.sample(s - 1, 0, b).y) / 2)));
  // ---- boost pad: satu tekstur panah yang mengalir, menyala tanpa lampu ----
  const t = tex(128, 128, (x) => { x.fillStyle = '#0f2f6b'; x.fillRect(0, 0, 128, 128); for (const [y, c] of [[0, '#45f0ff'], [64, '#b9fbff']]) { x.fillStyle = c; x.beginPath(); x.moveTo(8, y + 44); x.lineTo(64, y + 4); x.lineTo(120, y + 44); x.lineTo(120, y + 64); x.lineTo(64, y + 24); x.lineTo(8, y + 64); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const padM = glow('#fff', { map: t }), rim = glow('#ffd34f'), tilt = (o, p) => { const q = p[6]; o.rotation.set(pitch(q.s, q.b), q.heading, 0, 'YXZ'); }, pads = hazards.pads.map((p) => [p.x, p.y + .05, p.z, p.heading, 1, null, p]);
  if (pads.length) { inst(G, new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), padM, pads, (o, p) => { tilt(o, p); o.scale.set(p[6].wid, 1, p[6].len); }); inst(G, new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), rim, pads.map((p) => [p[0], p[1] - .015, ...p.slice(2)]), (o, p) => { tilt(o, p); o.scale.set(p[6].wid + .22, 1, p[6].len + .22); }); }
  // ---- rintangan ----
  for (const h of hazards.list) {
    const S = SKINS[h.skin], g = new THREE.Group(), v = { h, g, S, parts: {} }; const make = cache[h.skin] ??= S.build(C, h); for (const [k, q] of Object.entries(make)) { const m = new THREE.Mesh(q.geo || q, q.mat || M); m.name = k; g.add(m); v.parts[k] = m; }
    g.position.set(h.x, h.y, h.z); g.rotation.set(S.flat ? pitch(h.s, h.b) : 0, h.heading, 0, 'YXZ'); if (S.flat) g.position.y += .035; if (S.stretch) g.scale.copy(new THREE.Vector3(...S.stretch(h)));
    if (h.kind === 'collapse') { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); v.planks = []; for (let i = h.i0; i < h.i1; i++) { const a = i < line.n ? line.w(i) : i, m = new THREE.Mesh(cache.plank ??= paint([[box(1, .3, .96), C.wood], [box(1.01, .1, .5), C.wood2, [0, .12, 0]]]), M), hw = line.half[a] / 2, c = h.dir * hw; m.scale.x = line.half[a] - .05; m.position.set(line.X[a] + cos(line.H[a]) * c, line.Y[a] - .15, line.Z[a] - sin(line.H[a]) * c); m.rotation.y = line.H[a]; g.add(m); v.planks.push({ m, y: m.position.y, k: (i * 7 % 5) / 5 }); } }
    G.add(g); out.push(v);
  }
  return {
    views: out, reset() { for (const v of out) v.fall = 0; },
    update(dt, time, cam) {
      t.offset.y = -(time * 1.7) % 1; rim.color.setHSL(.13, 1, .58 + .14 * sin(time * 7));
      for (const v of out) { const { h, g } = v, far = hypot(h.x - cam.position.x, h.z - cam.position.z) > 75; g.visible = !far; if (far) continue;
        if (h.kind === 'collapse') { for (const p of v.planks) { p.d = h.on ? min(9, (p.d || 0) + dt * (3 + (p.d || 0) * 5)) : max(0, (p.d || 0) - dt * 14); const w = h.soon && !h.on ? sin(time * 40 + p.k * 9) * .05 : 0; p.m.position.y = p.y - max(0, p.d - p.k * .8) + w; p.m.rotation.z = h.on ? p.d * .1 * (p.k - .4) : w; } continue; }
        if (h.solid) { g.position.set(h.x, h.y, h.z); g.visible = h.on; }
        v.S.live?.(v, h, time, dt);
      }
    },
  };
}
