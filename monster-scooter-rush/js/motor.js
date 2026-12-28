// ScooterMotor: seluruh gerak kick scooter (PUSH + GLIDE). Murni logika, tanpa render,
// sehingga setiap monster/skuter cukup memakai konfigurasi TUNE yang berbeda.
const { min, max, abs, sin, cos, atan2, hypot, sign } = Math;
const clamp = (x, a, b) => min(b, max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export const TUNE = {
  // dorong & luncur
  maxSpeed: 7, pushGain: 1.5, pushTime: .8, contact: [.30, .68], drag: .28, airDrag: .010,
  // rem & mundur
  brake: 5.4, brakeRamp: 7, reverseDelay: .28, reverseMax: 1.5, reverseAccel: 2.6, reverseTime: .9, reverseContact: [.12, .62],
  // belok
  steerResponse: 7, turn: 1.8, highSpeedTurn: .30, airTurn: .3,
  // udara
  gravity: 11, jump: 3.5, jumpBuffer: .14, coyote: .10, slopePull: .35, levelInAir: 3.2,
  // badan
  axle: .40, maxPitch: .55, crashSpeed: 3.6, crashTime: 3.6, crashRate: 1, roughDrag: 2.2, landTime: .40,
};
const SUB = 1 / 120;

export class ScooterMotor {
  constructor(world, tune = {}) { this.world = world; this.T = { ...TUNE, ...tune }; this.events = []; this.fx = { top: 1, thrust: 0, grip: 1, push: 1, mass: 1, size: 1, safe: 1 }; /* pengali sementara dari sistem kemampuan */ this.reset(); }
  reset(x = 0, z = 0, heading = 0) {
    const y = this.world.ground(x, z), at = (s) => ({ y: this.world.ground(x + sin(heading) * s, z + cos(heading) * s, y + .3), v: 0, on: true });
    Object.assign(this, { x, z, y, heading, speed: 0, steer: 0, pitch: 0, wheels: [at(this.T.axle), at(-this.T.axle)],
      grounded: true, airT: 0, airH: 0, landT: -1, impact: 0, pushT: -1, pushBuf: 0, jumpBuf: 0, jumped: false, brakeW: 0, stopT: 0, revT: -1, crashT: -1, knock: 0, turnTo: null, state: 'idle', prev: {}, rest: 0 });
    this.rough = 0; this.track = null; this.events.length = 0;
  }
  crash(knock = 0, turnTo = null) {
    if (this.crashT >= 0) return;
    Object.assign(this, { crashT: 0, knock, turnTo, pushT: -1, revT: -1, landT: -1, speed: this.speed * .35 }); this.events.push({ type: 'crash' });
  }
  // input: { steer: -1..1 (kiri +), push, brake, jump, pushHit?, jumpHit? }
  update(dt, inp) {
    if (inp.pushHit || (inp.push && !this.prev.push)) this.pushBuf = .25;
    if (inp.jumpHit || (inp.jump && !this.prev.jump)) this.jumpBuf = this.T.jumpBuffer;
    this.prev = { push: inp.push, jump: inp.jump };
    this.rest = min(this.rest + dt, .25);
    while (this.rest >= SUB - 1e-9) { this.step(SUB, inp); this.rest -= SUB; }
  }
  step(dt, inp) {
    const T = this.T, crashed = this.crashT >= 0;
    this.pushBuf = max(0, this.pushBuf - dt); this.jumpBuf = max(0, this.jumpBuf - dt);
    if (this.landT >= 0 && (this.landT += dt) > T.landTime) this.landT = -1;
    if (crashed) this.stepCrash(dt); else { this.steer = damp(this.steer, clamp(inp.steer, -1, 1), T.steerResponse * this.fx.grip, dt); this.stepDrive(dt, inp); }
    this.stepMove(dt); this.stepWheels(dt); this.stepCollide(dt);
    this.state = this.crashT >= 0 ? 'crash' : !this.grounded && this.airT > .05 ? (this.wheels[0].v + this.wheels[1].v > 0 ? 'jump' : 'falling')
      : this.revT >= 0 || this.speed < -.12 ? 'reverse' : this.brakeW > .3 && this.speed > .1 ? 'brake' : this.pushT >= 0 ? 'push' : this.speed > .2 ? 'glide' : 'idle';
  }
  stepCrash(dt) {
    this.crashT += dt * this.T.crashRate; this.speed = damp(this.speed, 0, 6, dt); this.steer = damp(this.steer, 0, 8, dt); this.knock = damp(this.knock, 0, 3.2, dt); this.brakeW = 0;
    if (this.turnTo !== null && this.crashT > 2.45) this.heading += atan2(sin(this.turnTo - this.heading), cos(this.turnTo - this.heading)) * (1 - Math.exp(-7 * dt));
    if (this.crashT > this.T.crashTime) { this.crashT = -1; this.turnTo = null; this.knock = 0; this.speed = 0; this.jumpBuf = this.pushBuf = 0; }
  }
  stepDrive(dt, inp) {
    const T = this.T, ground = this.grounded;
    // --- lompat ---
    if (this.jumpBuf > 0 && !this.jumped && (ground || this.airT < T.coyote)) {
      for (const w of this.wheels) { w.v = max(w.v, 0) * .6 + T.jump; w.on = false; w.y += .002; }
      this.jumped = true; this.grounded = false; this.airT = 0; this.jumpBuf = 0; this.pushT = this.revT = this.landT = -1; this.events.push({ type: 'jump' });
    }
    if (!this.grounded) { this.pushT = this.revT = -1; this.stopT = 0; this.brakeW = damp(this.brakeW, 0, 12, dt); this.heading += this.steer * T.turn * T.airTurn * dt; return; }

    // --- rem, lalu mundur bila tetap ditahan setelah berhenti ---
    const braking = inp.brake && this.speed > .05;
    this.brakeW = damp(this.brakeW, braking ? 1 : 0, T.brakeRamp, dt);
    if (inp.brake) {
      this.pushT = -1;
      if (this.speed <= .05) this.stopT += dt; else this.stopT = 0;
      if (this.stopT > T.reverseDelay || this.speed < -.12) {
        if (this.revT < 0) this.revT = 0;
        this.revT = (this.revT + dt) % T.reverseTime; const u = this.revT / T.reverseTime;
        if (u > T.reverseContact[0] && u < T.reverseContact[1]) this.speed = max(-T.reverseMax, this.speed - T.reverseAccel * dt);
      }
    } else { this.stopT = 0; this.revT = -1; }

    // --- dorong: tenaga hanya masuk selama kaki menapak ---
    const want = !inp.brake && (inp.push || this.pushBuf > 0);
    if (want && this.pushT < 0) { this.pushT = 0; this.pushBuf = 0; this.landT = -1; this.events.push({ type: 'push' }); }
    this.pushRate = 1 + .55 * clamp(this.speed / T.maxSpeed, 0, 1);
    if (this.pushT >= 0) {
      const D = T.pushTime, [a, b] = T.contact, u0 = this.pushT / D; this.pushT += dt * this.pushRate; const u = this.pushT / D;
      if (u0 < a && u >= a) this.events.push({ type: 'step' });
      if (u > a && u < b) this.speed += T.pushGain * this.fx.push * max(0, 1 - max(0, this.speed / (T.maxSpeed * this.fx.top)) ** 2) * dt * this.pushRate / ((b - a) * D);
      if (u >= 1) { if (want) { this.pushT -= D; this.pushBuf = 0; } else this.pushT = -1; }
    }

    if (this.fx.thrust && !inp.brake) this.speed += this.fx.thrust * max(0, 1 - max(0, this.speed / (T.maxSpeed * this.fx.top)) ** 2) * dt;
    // --- gesekan, rem, tarikan lereng ---
    const v = this.speed, slow = (T.drag + T.airDrag * v * v + (braking ? T.brake * this.brakeW : 0) + (v > 3 ? T.roughDrag * this.rough : 0) + (this.fx.top < 1 ? 2.2 * max(0, v - T.maxSpeed * this.fx.top * .85) : 0)) * dt;
    this.speed = abs(v) <= slow ? 0 : v - sign(v) * slow;
    if (abs(this.speed) > .15) this.speed -= T.gravity * T.slopePull * sin(this.pitch) * dt;
    else if (this.pushT < 0 && this.revT < 0) this.speed = 0; // kaki menapak menahan skuter, juga di tanjakan
    if (this.pushT >= 0 && v >= 0) this.speed = max(0, this.speed);

    const grip = max(clamp(abs(this.speed) / 1.6, 0, 1), this.pushT >= 0 ? .35 : 0), dir = this.speed < -.05 ? -1 : 1;
    this.heading += dir * this.steer * T.turn * this.fx.grip * grip * (1 - T.highSpeedTurn * clamp(this.speed / T.maxSpeed, 0, 1)) * dt;
  }
  stepMove(dt) {
    const v = (this.speed - this.knock) * (this.grounded ? cos(this.pitch) : 1);
    this.x += sin(this.heading) * v * dt; this.z += cos(this.heading) * v * dt;
  }
  // Tiap roda adalah massa jatuh bebas yang ditopang tanah; pitch muncul dari beda tingginya.
  stepWheels(dt) {
    const T = this.T, [F, R] = this.wheels, was = this.grounded, wasV = (F.v + R.v) / 2; let any = false, hitV = 0;
    [F, R].forEach((w, i) => {
      const s = i ? -T.axle : T.axle, g = this.world.ground(this.x + sin(this.heading) * s, this.z + cos(this.heading) * s, w.y);
      const vy = w.v - T.gravity * dt, y = w.y + vy * dt;
      if (y <= g || (w.on && y - g < .01)) { // menapak (atau tetap lengket di puncak landai)
        if (!w.on) hitV = max(hitV, -vy);
        w.v = clamp((g - w.y) / dt, -6, 3.2); if (!w.on) w.v = 0; w.y = g; w.on = true; any = true;
      } else { w.v = vy; w.y = y; w.on = false; }
    });
    // badan kaku: batasi pitch, dan ratakan perlahan saat di udara agar tidak terbalik
    const lim = 2 * T.axle * sin(T.maxPitch), d = F.y - R.y;
    if (abs(d) > lim) { const lo = d > 0 ? R : F, hi = d > 0 ? F : R; lo.y = hi.y - lim; lo.v = max(lo.v, hi.v); lo.on = false; }
    if (!any) { const m = (F.y + R.y) / 2, mv = (F.v + R.v) / 2, k = Math.exp(-T.levelInAir * dt); F.y = m + (F.y - m) * k; R.y = m + (R.y - m) * k; F.v = mv + (F.v - mv) * k; R.v = mv + (R.v - mv) * k; }
    this.y = (F.y + R.y) / 2; this.pitch = Math.asin(clamp((F.y - R.y) / (2 * T.axle), -1, 1)); this.grounded = any;
    if (any) {
      if (!was && this.airT > .09) { this.impact = max(hitV, -wasV); this.landT = this.crashT < 0 ? 0 : -1; this.events.push({ type: 'land', impact: this.impact }); }
      if (!was || this.airT > 0) this.jumped = false;
      this.airT = 0; this.airH = 0;
    } else { this.airT += dt; this.airH = max(0, this.y - this.world.ground(this.x, this.z, this.y)); }
  }
  stepCollide(dt) {
    const T = this.T, W = this.world, crashed = this.crashT >= 0;
    const contact = (nx, nz, depth) => {
      this.x += nx * depth; this.z += nz * depth;
      const net = this.speed - this.knock, dir = sign(net), fn = (sin(this.heading) * nx + cos(this.heading) * nz) * dir, into = -fn; // >0: bergerak ke dalam
      if (into <= 0) return;
      if (crashed || this.crashT >= 0) { this.knock *= .5; this.speed *= .5; return; }
      if (this.speed > 0 && this.speed * into > T.crashSpeed * this.fx.safe) { this.events.push({ type: 'bump' }); this.crash(3.2); return; }
      if (into > .75) { if (abs(this.speed) > .8) this.events.push({ type: 'bump' }); this.speed *= -.22; this.pushT = -1; }
      else { this.speed *= 1 - min(1, 7 * into * dt); this.heading += (sign(cos(this.heading) * nx - sin(this.heading) * nz) || 1) * dir * into * 5 * dt; }
    };
    for (const [s, r, wheel] of [[T.axle + .03, .07, true], [0, .20, false], [-T.axle, .07, true]]) {
      const y = wheel ? this.wheels[s > 0 ? 0 : 1].y : this.y;
      W.collide(this.x + sin(this.heading) * s, this.z + cos(this.heading) * s, y, r, wheel, contact);
    }
    for (const [i, c] of W.cones.entries()) {
      if (c.hit || this.y > .42) continue;
      for (const s of [T.axle, 0, -T.axle]) if (hypot(this.x + sin(this.heading) * s - c.x, this.z + cos(this.heading) * s - c.z) < c.r + .12) {
        c.hit = true; this.speed *= .94; this.events.push({ type: 'cone', i, vx: sin(this.heading) * this.speed, vz: cos(this.heading) * this.speed }); break;
      }
    }
    if (W.fence) W.fence(this, contact);
    if (W.bound === Infinity) return;
    // batas studio
    const r = hypot(this.x, this.z), lim = W.bound - .55;
    if (r > lim) {
      const nx = -this.x / r, nz = -this.z / r, into = -(sin(this.heading) * nx + cos(this.heading) * nz);
      if (!crashed && this.speed * into > T.crashSpeed * this.fx.safe) { this.x = -nx * lim; this.z = -nz * lim; this.events.push({ type: 'bump' }); this.crash(3.6, atan2(nx, nz)); } else contact(nx, nz, r - lim);
    }
  }
}
