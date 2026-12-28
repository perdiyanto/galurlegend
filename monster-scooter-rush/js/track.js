// Menggambar area uji dari data course.js: jalan, bukit, ramp, balok, drum, kerucut.
import * as THREE from '../vendor/three.module.min.js';
import { ROAD, ROAD_W, SURFACES, POSTS, CONES } from './course.js';

const COL = { road: '#7d63b3', edge: '#fff3d9', side: '#5b3f8c', ramp: '#ff6a4d', rampSide: '#d94a30', bump: '#ffd34f', block: '#ff6a4d', drum: '#37b9a4' };
const mat = (color, roughness = .9, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const { sin, cos, PI } = Math;

function ribbon(pts, w0, w1, y) { // pita datar di antara offset w0..w1 dari garis tengah
  const pos = [], idx = [], n = pts.length;
  pts.forEach((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), sx = dz / l, sz = -dx / l; pos.push(p.x + sx * w0, y, p.z + sz * w0, p.x + sx * w1, y, p.z + sz * w1); const j = i * 2, k = (i + 1) % n * 2; idx.push(j, k, j + 1, j + 1, k, k + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function surfaceMesh(s, n, topMat, sideMat) { // penampang h(u) diekstrusi selebar wid
  const g = new THREE.Group(), W = s.wid / 2, eps = .0008, H = [...Array(n + 1)].map((_, i) => [i / n * s.len - s.len / 2, s.h(Math.min(s.len, Math.max(0, i / n * s.len))) + eps]);
  const top = [], ti = [], side = [];
  H.forEach(([z, y], i) => { top.push(-W, y, z, W, y, z); if (i) { const a = (i - 1) * 2, b = i * 2; ti.push(a, b, a + 1, a + 1, b, b + 1); const [z0, y0] = H[i - 1]; for (const x of [-W, W]) { const q = [[x, 0, z0], [x, y0, z0], [x, y, z], [x, 0, z]]; const o = x > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const k of o) side.push(...q[k]); } } });
  for (const [i, f] of [[0, 1], [n, 0]]) { const [z, y] = H[i]; if (y > .02) { const q = [[-W, 0, z], [W, 0, z], [W, y, z], [-W, y, z]]; for (const k of f ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) side.push(...q[k]); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(top, 3)); tg.setIndex(ti); tg.computeVertexNormals();
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(side, 3)); sg.computeVertexNormals();
  g.add(new THREE.Mesh(tg, topMat), new THREE.Mesh(sg, sideMat)); g.position.set(s.x, 0, s.z); g.rotation.y = s.ang; g.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; m.castShadow = true; } }); return g;
}
// tanda di atas permukaan miring
function decal(s, u0, u1, x0, x1, m, n = 10) {
  const pos = [], idx = []; for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, y = s.h(u) + .008; const a = typeof x0 === 'function' ? x0(i / n) : [x0, x1]; pos.push(a[0], y, u - s.len / 2, a[1], y, u - s.len / 2); if (i) { const p = (i - 1) * 2; idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}

export function buildTrack(scene, world) {
  const curve = new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'), pts = curve.getSpacedPoints(420).slice(0, -1);
  const road = new THREE.Mesh(ribbon(pts, -ROAD_W / 2, ROAD_W / 2, .009), mat(COL.road)); road.receiveShadow = true; scene.add(road);
  const edge = mat(COL.edge); for (const s of [-1, 1]) { const a = s * (ROAD_W / 2 - .16), b = s * (ROAD_W / 2 - .06), m = new THREE.Mesh(ribbon(pts, Math.min(a, b), Math.max(a, b), .013), edge); m.receiveShadow = true; scene.add(m); }
  // garis putus + panah arah
  const o = new THREE.Object3D(), len = curve.getLength(), n = Math.floor(len / 1.6), dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(.1, .7).rotateX(-PI / 2), edge, n), shape = new THREE.Shape([[-.5, -.35], [0, .1], [.5, -.35], [.5, 0], [0, .45], [-.5, 0]].map((p) => new THREE.Vector2(...p)));
  for (let i = 0; i < n; i++) { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); o.position.set(p.x, .013, p.z); o.rotation.set(0, Math.atan2(t.x, t.z), 0); o.updateMatrix(); dash.setMatrixAt(i, o.matrix); } dash.receiveShadow = true; scene.add(dash);
  const ag = new THREE.ShapeGeometry(shape).rotateX(-PI / 2).rotateY(PI); const am = mat(COL.bump);
  for (const u of [.02, .20, .31, .37, .47, .72, .985]) { const p = curve.getPointAt(u), t = curve.getTangentAt(u), m = new THREE.Mesh(ag, am); m.position.set(p.x, .017, p.z); m.rotation.y = Math.atan2(t.x, t.z); m.receiveShadow = true; scene.add(m); }

  const roadM = mat(COL.road), sideM = mat(COL.side, .85), rampM = mat(COL.ramp, .75), rampS = mat(COL.rampSide, .8), bumpM = mat(COL.bump, .7), blockM = mat(COL.block, .7);
  for (const s of SURFACES) {
    if (s.kind === 'hill') { const g = surfaceMesh(s, 64, roadM, sideM), W = s.wid / 2; for (const x of [-1, 1]) g.add(decal(s, 0, s.len, x * (W - .10) - .05, x * (W - .10) + .05, edge, 64)); for (const u of [.7, 1.7, 2.7, 3.7, 9, 10, 11, 12]) for (const x of [-1, 1]) g.add(decal(s, u, u + .5, (k) => { const c = x * (.6 - .6 * k); return [Math.min(c, c + x * .26), Math.max(c, c + x * .26)]; }, 0, u < 6 ? bumpM : edge, 5)); scene.add(g); }
    if (s.kind === 'ramp') { const g = surfaceMesh(s, 18, rampM, rampS); for (const u of [.5, 1.05, 1.6]) for (const x of [-1, 1]) g.add(decal(s, u, u + .36, (k) => { const c = x * (.42 - .42 * k); return [Math.min(c, c + x * .22), Math.max(c, c + x * .22)]; }, 0, edge, 6)); scene.add(g); }
    if (s.kind === 'bump') scene.add(surfaceMesh(s, 12, bumpM, bumpM));
    if (s.kind === 'block') { const g = surfaceMesh(s, 1, blockM, s.len > 1 ? sideM : rampS); if (s.len > 1) g.add(decal(s, .15, .27, -s.wid / 2 + .15, s.wid / 2 - .15, edge, 1), decal(s, s.len - .27, s.len - .15, -s.wid / 2 + .15, s.wid / 2 - .15, edge, 1)); else for (let x = -s.wid / 2 + .12; x < s.wid / 2 - .1; x += .42) g.add(decal(s, .05, s.len - .05, x, x + .2, edge, 1)); scene.add(g); }
  }
  for (const p of POSTS) { // drum empuk
    const g = new THREE.Group(), b = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [p.r * .92, 0], [p.r, .06], [p.r * 1.0, p.top - .06], [p.r * .92, p.top], [0, p.top]].map((q) => new THREE.Vector2(...q)), 32), mat(COL.drum, .55)); g.add(b);
    for (const y of [.2, .56]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(p.r + .012, p.r + .012, .1, 32, 1, true), mat(COL.edge, .6)); r.position.y = y; g.add(r); } g.position.set(p.x, 0, p.z); g.traverse((m) => { m.castShadow = m.receiveShadow = true; }); scene.add(g);
  }
  // kerucut ringan: terpental saat ditabrak lalu kembali berdiri
  const cg = new THREE.LatheGeometry([[0, 0], [.19, 0], [.19, .035], [.12, .04], [.028, .44], [0, .45]].map((q) => new THREE.Vector2(...q)), 24), cm = mat('#ff7a2f', .6), bg = new THREE.CylinderGeometry(.064, .093, .12, 24, 1, true), bm = mat(COL.edge, .6);
  const cones = CONES.map((c) => { const g = new THREE.Group(), a = new THREE.Mesh(cg, cm), b = new THREE.Mesh(bg, bm); b.position.y = .22; g.add(a, b); g.position.set(c.x, 0, c.z); g.traverse((m) => { m.castShadow = m.receiveShadow = true; }); scene.add(g); return { g, t: -1, v: new THREE.Vector3(), ax: new THREE.Vector3(1, 0, 0), spin: 0 }; });
  return {
    hitCone(e) { const c = cones[e.i]; c.t = 0; c.v.set(e.vx * .75 + (Math.random() - .5) * 1.2, 2.4 + Math.abs(e.vx + e.vz) * .15, e.vz * .75 + (Math.random() - .5) * 1.2); c.ax.set(c.v.z, 0, -c.v.x).normalize(); c.spin = 7; },
    reset() { cones.forEach((c, i) => { c.t = -1; c.g.position.set(CONES[i].x, 0, CONES[i].z); c.g.quaternion.identity(); c.g.scale.setScalar(1); world.cones[i].hit = false; }); },
    update(dt, m) {
      cones.forEach((c, i) => {
        if (c.t < 0) return; c.t += dt; const g = c.g;
        if (c.t < 1.6) { c.v.y -= 11 * dt; g.position.addScaledVector(c.v, dt); g.rotateOnWorldAxis(c.ax, c.spin * dt); if (g.position.y < .1) { g.position.y = .1; c.v.y = Math.abs(c.v.y) * .35; c.v.x *= .6; c.v.z *= .6; c.spin *= .5; if (c.t > .7) c.spin = 0; } }
        else if (c.t < 5) g.scale.setScalar(Math.max(.001, 1 - (c.t - 1.6) * 4 * (c.t < 2 ? 1 : 0) - (c.t >= 1.85 ? 1 : 0)));
        else if (Math.hypot(m.x - CONES[i].x, m.z - CONES[i].z) > 2) { c.t = -1; g.position.set(CONES[i].x, 0, CONES[i].z); g.quaternion.identity(); g.scale.setScalar(1); world.cones[i].hit = false; }
      });
    },
  };
}
