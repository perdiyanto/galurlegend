// Kamera orang ketiga: halus, menjauh saat cepat, ikut melompat, tidak menembus tanah/objek.
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';

import { stage } from './stage.js';
import { settings } from './settings.js';

const { sin, cos, exp, atan2, max, min, hypot, abs } = Math;
const clamp01 = (x) => min(1, max(0, x));
export class CameraRig {
  constructor(el, world) {
    this.world = world; this.cam = new THREE.PerspectiveCamera(46, 1, .1, 100); this.look = new THREE.Vector3(); this.yaw = 0; this.dist = 2.8; this.y = 0; this.lift = 0; this.portrait = 1; this.turn = 0; this.turnTo = 0; this.free = false;
    this.big = 1; this.kick = 0; this.shake = 0; this.roll = 0; this.jolt = 0; this.pull = 0; this.pitch = 0; this.done = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const o = this.orbit = new OrbitControls(this.cam, null), wrap = (f) => (e) => { const p = stage.point(e); f({ pageX: p.x, pageY: p.y, clientX: p.x, clientY: p.y, pointerId: e.pointerId, pointerType: e.pointerType, button: e.button, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, preventDefault() { e.preventDefault(); } }); };
    for (const k of ['_onPointerDown', '_onPointerMove', '_onPointerUp']) o[k] = wrap(o[k]); o.domElement = el; o.connect(); // sentuhan mengikuti panggung yang diputar
    Object.assign(this.orbit, { enablePan: false, enableDamping: true, minDistance: 1.7, maxDistance: 8, minPolarAngle: .35, maxPolarAngle: 1.53, autoRotate: true, autoRotateSpeed: 1.6, enabled: false });
    this.orbit.addEventListener('start', () => { this.orbit.autoRotate = false; });
  }
  // efek ringan: kena serangan, Ultimate, dan finis. Goyangan selalu kecil dan cepat reda
  hurt() { if (this.calm) return; this.shake = max(this.shake, .06); this.jolt = .05 * (Math.random() < .5 ? 1 : -1); this.kick -= 4; }
  punch(k) { if (!this.calm) this.pull = max(this.pull, .55 * k); }
  finish() { this.done = 1; this.kick -= 5; }
  resize(w, h) { this.cam.aspect = w / h; this.portrait = max(1, .95 / this.cam.aspect); this.cam.updateProjectionMatrix(); this.size = [w, h]; if (this.orbit.enabled) this.shift(); }
  shift() { const [w, h] = this.size; if (this.room) { this.cam.setViewOffset(w, h, w > h ? Math.min(380, Math.max(276, w * .44)) / 2 : 0, w > h ? h * .02 : h * .205, w, h); return; } this.cam.setViewOffset(w, h, 0, h * (w > h ? .11 : .004), w, h); } // naikkan model agar tidak tertutup tombol studio
  // garasi: model digeser ke ruang kosong di samping / di atas panel; solo = skuter saja, lebih dekat
  garage(solo) { const tall = this.cam.aspect < 1; this.room = true; this.orbit.target.set(0, solo ? .40 : .74, .02); const d = (solo ? 3.0 : 4.6) * (tall ? 1.7 : 1), p = this.cam.position.sub(this.orbit.target); if (p.lengthSq() < .1) p.set(.6, .25, .8); p.setLength(d); this.cam.position.copy(p).add(this.orbit.target); this.shift(); this.orbit.update(); }
  studio(on) {
    this.room = false; this.orbit.enabled = on; if (!on) this.cam.clearViewOffset(); else if (this.size) this.shift();
    if (on) { this.cam.fov = 38; this.cam.updateProjectionMatrix(); this.orbit.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; this.orbit.target.set(0, .74, .02); const d = min(7.5, this.cam.aspect > 1 ? 4.7 : 4.2 * this.portrait); this.cam.position.set(d * .52, .74 + d * .2, d * .83); this.orbit.update(); }
  }
  snap(m) { this.done = this.roll = this.jolt = this.pull = this.pitch = 0; this.turn = this.turnTo = 0; this.free = false; this.yaw = m.heading; this.lift = 0; this.update(1, m, true); }
  update(dt, m, snap) {
    if (this.free) return; if (this.orbit.enabled) { this.orbit.update(dt); return; }
    const k = (x) => snap ? 1 : 1 - exp(-x * dt), crash = m.crashT >= 0, cam = this.cam;
    this.yaw += atan2(sin(m.heading - this.yaw), cos(m.heading - this.yaw)) * k(crash ? 1.6 : 3.8 * settings.camSense);
    this.dist += (((crash ? 3.7 : 2.85) + min(11, max(0, m.speed)) * .17) * this.portrait * settings.camDist * (1 + (this.big - 1) * .55) - this.dist) * k(3);
    this.y += (m.y - this.y) * k(m.y < this.y ? 16 : m.grounded ? 9 : 6); // ikut naik saat melompat, sedikit tertinggal; turun lebih sigap
    this.turn += (this.turnTo - this.turn) * k(1.6); this.pull *= exp(-1.7 * dt); this.jolt *= exp(-7 * dt); if (m.pushT >= 0 && !(this.pp >= 0) && !snap && !this.calm) this.kick += 1.1; this.pp = m.pushT; const s = sin(this.yaw + this.turn), c = cos(this.yaw + this.turn); let d = this.dist + this.pull - this.done * .5, x, z;
    // jangan melewati dinding studio atau masuk ke drum
    for (; d > 1.4; d -= .1) { x = m.x - s * d; z = m.z - c * d; if (hypot(x, z) < this.world.bound + 1 && !this.world.posts.some((p) => hypot(x - p.x, z - p.z) < p.r + .3 && this.y + 1 < p.top + .4)) break; }
    let y = this.y + 1.12 + d * .26, need = 0;
    for (const f of [1, .75, .5]) need = max(need, this.world.ground(m.x - s * d * f, m.z - c * d * f) + .55 + (1 - f) * .4 - (y * f + (this.y + .9) * (1 - f)));
    this.lift += (max(0, need) - this.lift) * (need > this.lift ? k(14) : k(3)); y = max(y + this.lift, this.world.ground(x, z) + .4);
    cam.position.set(x, y, z); this.look.set(m.x + s * .45, this.y + .84 + (this.big - 1) * .5, m.z + c * .45);
    this.shake *= exp(-5 * dt); this.kick *= exp(-2.6 * dt); if (this.shake > .004 && !this.calm) { const q = performance.now() * .05; cam.position.x += sin(q * 1.3) * this.shake; cam.position.y += abs(sin(q * 1.9)) * this.shake; }
    const fov = 46 + min(9, max(0, m.speed)) * 1.6 + (this.calm ? 0 : this.kick); if (abs(fov - cam.fov) > .02) { cam.fov += (fov - cam.fov) * k(4); cam.updateProjectionMatrix(); }
    const v = clamp01(m.speed / 9), air = m.grounded ? 0 : clamp01(m.airT * 4) * (m.wheels[0].v > 0 ? .10 : -.06); this.pitch += ((this.calm ? 0 : air) - this.pitch) * k(5); this.look.y += this.pitch; // mengangguk halus saat melompat
    this.roll += ((this.calm || crash ? 0 : -m.steer * v * .035) - this.roll) * k(4); cam.lookAt(this.look); cam.rotateZ(this.roll + this.jolt);
  }
}
