// Racer = visual pembalap: menerjemahkan keadaan ScooterMotor menjadi animasi + IK kontak.
// Semua gerak ada di motor.js; monster/skuter lain cukup memakai GLB dengan nama tulang & klip yang sama.
import * as THREE from '../vendor/three.module.min.js';
import { makeIK, STANCE, SCOOTER, ANKLE } from './rig.js';

import { CLIP_NAMES } from './characters/roster.js';
import { makeActing, EXTRA, ULT } from './characters/acting.js';
import { skinFx } from './characters/skin.js';
const ONCE = ['Jump', 'Landing', 'Fall'], ON_DECK = ['Ride', 'TurnLeft', 'TurnRight', 'Jump', 'Falling', 'Landing'];
const { min, max, abs, sin, cos, PI } = Math;
const clamp = (x, a, b) => min(b, max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export class Racer {
  constructor(gltf, motor, data, { rim = true } = {}) { // data: entri roster.js
    this.lod = 0; this.data = data; this.mood = null; // mood: 'Victory' | 'Defeat' setelah finis
    this.motor = motor; this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.root.add(gltf.scene);
    const n = this.n = {}; gltf.scene.traverse((o) => {
      if (o.name) n[o.name] = o;
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
      if (o.material?.name === data.name + 'Skin') skinFx(o.material, data, rim);
    });
    this.mixer = new THREE.AnimationMixer(gltf.scene); this.act = {}; this.w = {};
    for (const name of CLIP_NAMES) {
      const a = this.mixer.clipAction(gltf.animations.find((c) => c.name === name)); a.play(); a.setEffectiveWeight(0); this.act[name] = a; this.w[name] = 0;
      if (ONCE.includes(name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    }
    this.w.Idle = 1; this.ik = makeIK(THREE, data.body); this.pos = this.root.position;
    this.stars = makeStars(); this.root.add(this.stars);
    this.spring = { x: 0, z: 0, vx: 0, vz: 0 }; this.preview = null; this.previewT = 0; this.brakeFoot = 0; this.pitch = 0;
    this.cast = null; this.castW = 0; this.size = 1; this.sizeTo = 1; this.body = data.body; this.acting = makeActing(this); this.extra = null; // cast: { kind, t, dur } dari sistem kemampuan; size: besar tubuh
  }
  // mode studio: putar satu klip di tempat; null = kembali ke kendali motor
  play(name) { this.extra = EXTRA.includes(name) ? name : null; if (this.extra) { name = 'Ride'; this.extraT = .35; } else this.cast = null; this.preview = name; this.previewT = 0; if (name) { this.motor.reset(); this.act[name].reset().play(); } }
  replay(name) { this.act[name].reset().play(); }

  // pose diam untuk ikon & lembar pemeriksaan
  pose(name, t) { this.preview = name; this.speed = this.steer = 0; this.crashT = name === 'Fall' ? t : -1; for (const c of CLIP_NAMES) { this.w[c] = c === name ? 1 : 0; this.act[c].setEffectiveWeight(this.w[c]); } this.act[name].reset().play(); this.act[name].time = t; this.applyRig(0); }
  // panggil setelah motor.update(); events = motor.events pada frame ini
  shadow(on) { if (this.sh !== on) { this.sh = on; this.stale = !on; this.root.traverse((o) => { if (o.isMesh) o.castShadow = on; }); } }
  // three.js memakai pose bayangan terakhir selama satu gambar setelah bayangan dimatikan; segarkan tulangnya sebelum digambar
  fresh() { if (!this.stale) return; this.stale = false; this.root.updateMatrixWorld(true); this.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.update(); }); }
  update(dt, events = []) {
    for (const e of events) { if (e.type === 'push') this.act.Push.time = 0; if (e.type === 'jump') this.replay('Jump'); if (e.type === 'land') this.replay('Landing'); if (e.type === 'crash') this.replay('Fall'); this.acting.event(e); }
    this.preview ? this.updatePreview(dt) : this.updateFromMotor(dt);
    this.applyRig(dt);
  }
  updatePreview(dt) {
    const p = this.preview, a = this.act[p]; this.previewT += dt;
    if (this.extra) { const ult = this.extra === 'Ultimate', dur = ult ? 1.1 : this.extra === 'Skill' ? .55 : .7; if ((this.extraT -= dt) <= 0) { this.extraT = dur + 1.1; if (this.extra === 'Hit') this.acting.react(1); else this.cast = { kind: ult ? 'ultimate' : 'skill', t: 0, dur }; } if (this.cast && (this.cast.t += dt) > dur) this.cast = null; }
    this.steer = 0; this.speed = { Push: 2.4, Ride: 3, TurnLeft: 3, TurnRight: 3, Brake: 1.5, Jump: 3, Falling: 3, Landing: 3, Reverse: -1.2 }[p] || 0;
    if (ONCE.includes(p) && a.time >= a.getClip().duration - .001 && (this.hold = (this.hold || 0) + dt) > (p === 'Fall' ? 0 : .5)) { a.reset().play(); this.hold = 0; }
    this.crashT = p === 'Fall' ? a.time : -1; this.pitch = 0;
    this.pos.set(0, p === 'Falling' ? .32 + .03 * sin(this.previewT * 5) : p === 'Jump' ? .30 * sin(min(1, a.time / .36) * PI / 2) : 0, 0); this.root.rotation.set(0, 0, 0);
    this.blend(Object.fromEntries(CLIP_NAMES.map((n) => [n, n === p ? 1 : 0])), dt, 14);
  }
  updateFromMotor(dt) {
    const m = this.motor, W = Object.fromEntries(CLIP_NAMES.map((n) => [n, 0]));
    this.speed = m.speed; this.steer = m.steer; this.crashT = m.crashT;
    this.pitch = damp(this.pitch, m.pitch, 28, dt); this.pos.set(m.x, m.y, m.z); this.root.rotation.set(-this.pitch, m.heading, 0);
    let k = 11;
    if (m.crashT >= 0) { W.Fall = 1; k = 30; }
    else if (!m.grounded && m.airT > .04) { const up = clamp((m.wheels[0].v + m.wheels[1].v) / 2 / 1.6 + .5, 0, 1); W[m.jumped ? 'Jump' : 'Falling'] += up; W.Falling += 1 - up; k = 18; }
    else {
      const land = m.landT >= 0 ? clamp(m.impact / 3, .3, 1) * (1 - clamp((m.landT - .22) / .18, 0, 1)) : 0, rest = 1 - land; W.Landing = land; if (land > .1) k = 24;
      const rev = m.revT >= 0 || m.speed < -.12, moving = clamp(abs(m.speed) / .5, 0, 1), turn = m.steer * moving;
      if (rev) W.Reverse = rest;
      else if (m.pushT >= 0) W.Push = rest;
      else if (this.mood && abs(m.speed) < .5) { W[this.mood] = rest; k = 7; }
      else {
        const b = m.brakeW * moving, r = rest * (1 - b); W.Brake = rest * b;
        W.TurnLeft = r * max(0, turn); W.TurnRight = r * max(0, -turn); W.Ride = r * moving * (1 - min(1, abs(turn))); W.Idle = r * (1 - moving);
      }
    }
    this.act.Push.timeScale = m.pushRate || 1; this.act.Fall.timeScale = m.T.crashRate;
    this.act.Reverse.timeScale = m.revT >= 0 ? 1 : .0001;
    this.blend(W, dt, k);
  }
  blend(W, dt, k) {
    let sum = 0; for (const n of CLIP_NAMES) { this.w[n] = damp(this.w[n], W[n], k, dt); sum += this.w[n]; }
    for (const n of CLIP_NAMES) { this.w[n] /= sum; this.act[n].setEffectiveWeight(this.w[n] < .001 ? 0 : this.w[n]); }
  }

  applyRig(dt) {
    const n = this.n, W = this.w, fw = W.Fall; this.root.scale.setScalar(1); this.acting.before(); this.mixer.update(dt); this.acting.after();
    this.size += (this.sizeTo - this.size) * (1 - Math.exp(-7 * dt)); if (abs(this.size - this.sizeTo) < .002) this.size = this.sizeTo;
    const c = this.cast, u = c ? min(1, c.t / c.dur) : 1, want = c && fw < .1 ? clamp(min(u * 7, (1 - u) * 3.5), 0, 1) : 0; this.castW = damp(this.castW, want, 22, dt); if (c) this.castU = u, this.castBig = c.kind === 'ultimate'; const cw = this.castW < .004 ? 0 : this.castW;
    const grow = () => { const s = this.size, b = this.castBig ? sin(clamp(this.castU, 0, 1) * PI * 2) * .12 * cw : 0; this.root.scale.set(s * (1 + b * .5), s * (1 - b), s * (1 + b * .5)); };
    if (!this.lod && dt > 0) this.acting.apply(dt, cw, this.castBig, this.castU || 0);
    if (!this.preview) { // roda depan & kemiringan badan mengikuti kemudi secara langsung
      const k = 1 - fw, lean = -this.steer * .27 * clamp(this.speed / 3, 0, 1);
      n.Steer.rotation.y = n.Steer.rotation.y * (fw + (W.Idle + W.Victory + W.Defeat) * k * .5) + this.steer * .26 * k;
      n.Lean.rotation.z = n.Lean.rotation.z * (fw + W.Push * k * .5) + lean * k;
    }
    const roll = this.speed * dt / SCOOTER.wheelR; n.WheelFront.rotation.x += roll; n.WheelRear.rotation.x += roll;
    this.root.updateMatrixWorld(true);
    // IK: selama pencampuran klip, tangan tetap di grip & kaki tetap menapak pada deck / rem
    if (this.lod) { grow(); return; } // jauh dari kamera: lewati IK & gerak ikutan
    const g = 1 - fw, sq = new THREE.Quaternion(), q = new THREE.Quaternion(), e = new THREE.Euler(), t = new THREE.Vector3();
    if (g > .001) {
      const gR = g * (1 - W.Victory) * (1 - cw); this.ik.reachGrips(n, n.Steer, g, gR); n.Scooter.getWorldQuaternion(sq);
      const foot = (S, side, p, pitch, yaw, w) => { if (w > .01) this.ik.placeFoot(n, S, side, t.set(...p).applyMatrix4(n.Scooter.matrixWorld), q.copy(sq).multiply(new THREE.Quaternion().setFromEuler(e.set(pitch, yaw, 0, 'YXZ'))), w); };
      foot('L', 1, STANCE, 0, .14, g);
      const deck = ON_DECK.reduce((s, c) => s + W[c], 0);
      foot('R', -1, [-.018, SCOOTER.deckTop + ANKLE, -.185], 0, -.45, g * clamp((deck - .5) * 2, 0, 1));
      foot('R', -1, [-.005, .182 + ANKLE, -.385], .10, -.18, g * clamp((W.Brake - .5) * 2, 0, 1));
      this.ik.gripHand(n, 'L', 1, n.Steer, g); this.ik.gripHand(n, 'R', -1, n.Steer, gR);
      if (cw) { // tangan kanan: Skill = lempar ke depan, Ultimate = kepalan ke langit
        const A = this.body.arm, L = A.upper + A.lower, k = this.castBig ? 1 : clamp((this.castU - .18) * 5, 0, 1), bones = [n.UpperArmR, n.LowerArmR, n.HandR], old = bones.map((b) => b.quaternion.clone());
        const d = this.castBig ? ULT[this.data.id].arm : [-.55 + .3 * k, .75 - .55 * k, -.35 + 1.15 * k]; t.setFromMatrixPosition(n.UpperArmR.matrixWorld).addScaledVector(new THREE.Vector3(...d).normalize().transformDirection(this.root.matrixWorld), L * .96);
        this.ik.twoBone(n.UpperArmR, n.LowerArmR, A.upper, A.lower, t, new THREE.Vector3(-1, -.3, -.4).transformDirection(this.root.matrixWorld)); n.HandR.quaternion.identity(); bones.forEach((b, i) => b.quaternion.slerpQuaternions(old[i], b.quaternion.clone(), cw)); n.UpperArmR.updateWorldMatrix(false, true);
      }
    }
    // gerak ikutan: jambul, telinga, ekor
    const s = this.spring, ax = clamp((this.speed - (this.ps ?? 0)) / max(dt, .001), -9, 9) * .035, az = this.steer * this.speed * .05; this.ps = this.speed;
    s.vx += ((-ax - s.x) * 140 - s.vx * 9) * dt; s.vz += ((az - s.z) * 140 - s.vz * 9) * dt; s.x = clamp(s.x + s.vx * dt, -.7, .7); s.z = clamp(s.z + s.vz * dt, -.7, .7);
    n.Drip1.rotation.x += s.x * .6; n.Drip2.rotation.x += s.x; n.Drip1.rotation.z += s.z * .6; n.Drip2.rotation.z += s.z; n.EarL.rotation.z += s.x * .5 + s.z * .4; n.EarR.rotation.z += -s.x * .5 + s.z * .4; n.Tail.rotation.y -= s.z;
    // bintang pusing
    const ft = this.crashT, on = ft > .85 && ft < 2.15; this.stars.visible = on;
    if (on) { n.Head.getWorldPosition(t); this.root.worldToLocal(t); this.stars.position.set(t.x, t.y + .62, t.z); this.stars.rotation.y += dt * 4.5; const k = min(1, (ft - .85) * 6, (2.15 - ft) * 6); this.stars.scale.setScalar(max(.01, k)); this.stars.children.forEach((c) => { c.rotation.y += dt * 3; }); }
    grow();
  }
}

function makeStars() {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, r = i % 2 ? .028 : .062; s[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }), m = new THREE.MeshStandardMaterial({ color: '#ff4a36', emissive: '#ff2a10', emissiveIntensity: .35, roughness: .4 }), o = new THREE.Group();
  for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(g, m), a = i / 4 * PI * 2; k.position.set(sin(a) * .4, i % 2 * .05, cos(a) * .4); o.add(k); } o.visible = false; return o;
}
