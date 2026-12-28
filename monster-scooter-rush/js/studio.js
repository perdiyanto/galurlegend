// Studio: lantai datar, latar melengkung, lampu, bayangan lembut, area pajang.
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

import { BOUND } from './course.js';

const PAL = { floor: '#ffbf5f', floor2: '#ffcd7c', wallLo: '#ffbf5f', wallHi: '#fff0cf', cream: '#fff3d9', coral: '#ff6a4d', plum: '#5b3f8c', mint: '#7fe0c8' };
const mat = (c, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const flat = (g, c, y) => { const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), mat(c, .95)); m.position.y = y; m.receiveShadow = true; return m; };

export function buildStudio(renderer, scene, area = scene) { // area: grup objek studio; cahaya dipakai bersama
  const add = (...o) => area.add(...o);
  const reflect = () => { const pm = new THREE.PMREMGenerator(renderer), old = scene.environment; scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; old?.dispose(); pm.dispose(); }; reflect(); scene.environmentIntensity = .42;
  

  const floor = flat(new THREE.CircleGeometry(BOUND + 5, 80), PAL.floor, 0); add(floor);
  // latar cyclorama: menyatu dengan lantai, bergradasi ke atas (tanpa pencahayaan)
  const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pts.push(new THREE.Vector2(BOUND + 4.5 + 4 * Math.sin(a), 4 - 4 * Math.cos(a))); }
  pts.push(new THREE.Vector2(BOUND + 8.5, 22));
  const wall = new THREE.LatheGeometry(pts, 72), lo = new THREE.Color('#ffc565'), hi = new THREE.Color(PAL.wallHi), c = [];
  for (let i = 0; i < wall.attributes.position.count; i++) { const y = wall.attributes.position.getY(i), k = lo.clone().lerp(hi, Math.min(1, y / 9)); c.push(k.r, k.g, k.b); }
  wall.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  add(new THREE.Mesh(wall, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })));

  // area pajang karakter di tengah
  add(flat(new THREE.CircleGeometry(1.9, 64), PAL.cream, .004), flat(new THREE.RingGeometry(1.62, 1.72, 64), PAL.coral, .008), flat(new THREE.RingGeometry(1.9, 2.0, 64), PAL.coral, .006));
  const o = new THREE.Object3D(), dots = []; // titik lantai agar kecepatan terasa
  for (let x = -28; x <= 28; x += 2) for (let z = -28; z <= 28; z += 2) { const r = Math.hypot(x, z); if (r < BOUND - 1.5 && r > 2.4) dots.push([x, z]); }
  const im = new THREE.InstancedMesh(new THREE.CircleGeometry(.07, 14).rotateX(-Math.PI / 2), mat('#f39f3d', .95), dots.length);
  dots.forEach(([x, z], i) => { o.position.set(x, .003, z); o.rotation.set(0, 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.receiveShadow = true; add(im);

  // bantalan empuk pembatas
  const n = 86, seg = 2 * Math.PI * (BOUND + .3) / n, cu = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.24, seg - .5, 5, 14).rotateZ(Math.PI / 2), mat('#ffffff', .6), n), cc = [new THREE.Color(PAL.coral), new THREE.Color(PAL.cream)];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.position.set(Math.sin(a) * (BOUND + .3), .24, Math.cos(a) * (BOUND + .3)); o.rotation.set(0, a, 0); o.updateMatrix(); cu.setMatrixAt(i, o.matrix); cu.setColorAt(i, cc[i % 2]); } add(cu);

  // properti studio di tepi sebagai patokan arah
  const prop = (g, col, x, y, z, ry = 0) => { const m = new THREE.Mesh(g, mat(col, .7)); m.position.set(x, y, z); m.rotation.y = ry; add(m); return m; };
  const at = (a, d = BOUND + 3.6) => [Math.sin(a) * d, Math.cos(a) * d], put = (g, col, a, y, ry = 0, d) => { const [x, z] = at(a, d); return prop(g, col, x, y, z, a + ry); };
  put(new THREE.TorusGeometry(3.1, .75, 16, 40, Math.PI), PAL.coral, 0, 0); put(new THREE.TorusGeometry(1.7, .55, 16, 32, Math.PI), PAL.cream, 0, 0);
  put(new THREE.SphereGeometry(1.5, 32, 20), PAL.plum, -.24, 1.5); put(new THREE.CylinderGeometry(1.2, 1.2, 3.6, 36), PAL.mint, .24, 1.8);
  put(new THREE.ConeGeometry(1.6, 4, 36), PAL.mint, -.72, 2); put(new THREE.SphereGeometry(1.1, 28, 18), PAL.coral, -.85, 1.1);
  put(new THREE.TorusGeometry(2.4, .7, 16, 40, Math.PI), PAL.plum, -1.7, 0); put(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 36), PAL.plum, 1.45, 1.1); put(new THREE.SphereGeometry(1.3, 28, 18), PAL.cream, 1.45, 3.5);
  put(new THREE.ConeGeometry(1.4, 3.4, 36), PAL.coral, 1.9, 1.7); put(new THREE.TorusGeometry(1.6, .6, 16, 40), PAL.plum, 3.0, 2.2); put(new THREE.CylinderGeometry(1.1, 1.1, 1.5, 36), PAL.coral, 3.25, .75); put(new THREE.SphereGeometry(1.5, 32, 20), PAL.mint, -2.5, 1.5);
  for (const a of [.8, 2.4, 3.9, 5.4]) { // softbox
    const g = new THREE.Group(); g.position.set(Math.sin(a) * (BOUND + 2.6), 0, Math.cos(a) * (BOUND + 2.6)); g.rotation.y = a + Math.PI;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 4, 10), mat('#4a3b6b')); pole.position.y = 2;
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, .5), mat('#4a3b6b')); box.position.set(0, 4.3, 0); box.rotation.x = .35;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.55), new THREE.MeshBasicMaterial({ color: '#fffdf2', toneMapped: false })); face.position.z = .26; box.add(face); g.add(pole, box); add(g);
  }

  // cahaya utama + bayangan lembut yang mengikuti pembalap
  const hemi = new THREE.HemisphereLight('#fff6e6', '#ffb765', 1.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff2dc', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .012;
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 14 }); scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#dff3ff', .9); scene.add(fill, fill.target);
  const off = new THREE.Vector3(2.4, 6, -1.6);
  const base = { hemi: ['#fff6e6', '#ffb765', 1.0], sun: ['#fff2dc', 2.5], fill: ['#dff3ff', .9], env: .42, dir: [2.4, 6, -1.6] };
  const light = (t) => { const L = { ...base, ...t }; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun[0]); sun.intensity = L.sun[1]; fill.color.set(L.fill[0]); fill.intensity = L.fill[1]; scene.environmentIntensity = L.env; off.set(...L.dir); };
  return { sun, light, reflect, shadow(size) { sun.castShadow = size > 0; if (size && sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; } }, follow(p, cam) { sun.target.position.copy(p); sun.position.copy(p).add(off); fill.target.position.copy(p); fill.position.copy(cam.position); fill.position.y += 1; } };
}
