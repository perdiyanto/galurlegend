// Efek berkendara: debu roda, kayuhan, angin, garis kecepatan, rem, mendarat, dan benturan. Hanya membaca keadaan motor.
import { settings } from '../settings.js';
const { sin, cos, max, min, abs, random, PI, hypot } = Math, TAU = PI * 2;
// warna debu tiap map: [debu, percikan]
export const DUST = { town: ['#fff1d2', '#f1dcae'], volcano: ['#c98f86', '#8d6472', '#ffab5c'], candy: ['#ffffff', '#ffd6ea', '#c9f7ea'], studio: ['#fff4dd', '#ffe3ad'] };
const STAR = ['#ffe14d', '#ffffff', '#ffb23c'];

export function createRideFx(sp) {
  let dust = DUST.studio, theme = 'studio', calm = matchMedia('(prefers-reduced-motion: reduce)').matches, flip = 0; const rate = (dt, n) => { const x = n * dt; return (x | 0) + (random() < x % 1 ? 1 : 0); };
  const back = (m, d, side = 0) => [m.x + sin(m.heading) * d + cos(m.heading) * side, m.z + cos(m.heading) * d - sin(m.heading) * side], flow = (m, k) => ({ vx: sin(m.heading) * m.speed * k, vz: cos(m.heading) * m.speed * k });
  return {
    set theme(id) { theme = id; dust = DUST[id] || DUST.studio; },
    stars(x, y, z, n = 7, k = 1) { sp.emit(x, y, z, n, STAR, { shape: 'star', r: .1 * k, speed: 2.4 * k, up: 2.4, g: 6, life: .75, spin: 9 }); },
    puff(x, y, z, n = 5, k = 1) { sp.emit(x, y + .08, z, n, dust, { shape: 'puff', r: .11 * k, speed: .9 * k, up: .5, life: .6, grow: 1.1, a: .8, spread: .15 }); },
    sparks(x, y, z, n = 8) { sp.emit(x, y, z, n, ['#fff6c2', '#ffb52c'], { shape: 'line', streak: 3, r: .055, speed: 4, up: 2, g: 9, life: .32, add: .7, spread: .08 }); },
    // satu kali: events dari motor pada frame ini. main = pembalap yang diikuti kamera
    events(ev, m, r, main) {
      for (const e of ev) {
        if (e.type === 'step') { const [x, z] = back(m, -.05, -.16); this.puff(x, m.y, z, main ? 3 : 2, .8); if (main) { sp.emit(x, m.y + .12, z, 3, ['#ffffff'], { shape: 'line', streak: 5, r: .05, speed: .3, up: .3, life: .24, a: .7, ...flow(m, -.4) }); } }
        if (e.type === 'jump') { this.puff(m.x, m.y, m.z, 4); sp.wave(m.x, m.y, m.z, .5, dust[0], .3, .6); }
        if (e.type === 'land') { const k = min(1.5, .6 + e.impact * .16); this.puff(m.x, m.y, m.z, 3 + 4 * k | 0, k); sp.wave(m.x, m.y, m.z, .9 * k, dust[0], .4, .7); if (e.impact > 3.2 && main) this.stars(m.x, m.y + .2, m.z, 4, .7); }
        if (e.type === 'bump') { const [x, z] = back(m, .5); this.stars(x, m.y + .45, z, 6); this.puff(x, m.y, z, 4); if (main) this.sparks(x, m.y + .3, z, 6); }
        if (e.type === 'crash') { this.puff(m.x, m.y, m.z, 7, 1.5); this.stars(m.x, m.y + .5, m.z, 8, 1.1); }
        if (e.type === 'cone') { const [x, z] = back(m, .5); this.stars(x, m.y + .3, z, 3, .7); }
      }
    },
    update(dt, m, r, main, cam) {
      const v = abs(m.speed), top = m.T.maxSpeed || 9, f = min(1.3, v / top), on = m.grounded && m.crashT < 0; if (v < .6) return;
      const [x, z] = back(m, -.48);
      if (on && v > top * .45) sp.emit(x, m.y + .05, z, rate(dt, (main ? 9 : 4) * f), dust, { shape: 'puff', r: .055 + .035 * f, speed: .35, up: .35, life: .5, grow: 1.5, a: .5, spread: .06, ...flow(m, .18) });
      if (on && abs(m.steer) > .6 && v > top * .5) { const s = m.steer > 0 ? -1 : 1; sp.emit(x, m.y + .05, z, rate(dt, main ? 16 : 7), dust, { shape: 'puff', r: .08, speed: .4, up: .5, life: .5, grow: 1.2, a: .65, spread: .05, vx: cos(m.heading) * s * 1.2, vz: -sin(m.heading) * s * 1.2 }); } // debu menyamping saat menikung tajam
      if (on && m.brakeW > .4 && m.speed > 1.2) { sp.emit(x, m.y + .1, z, rate(dt, main ? 34 : 14), ['#fff3b0', '#ffb52c'], { shape: 'line', streak: 2.6, r: .04, speed: .8, up: 1.4, g: 7, life: .28, add: .7, spread: .04, ...flow(m, .35) }); sp.emit(x, m.y + .06, z, rate(dt, 9), ['#ffffff', ...dust], { shape: 'puff', r: .08, speed: .3, up: .5, life: .5, grow: 1.4, a: .55 }); }
      if (!main || calm) return;
      // angin tipis di samping badan, lalu garis kecepatan di tepi layar ketika benar-benar kencang
      if (f > .72) sp.emit(...(() => { const s = random() < .5 ? 1 : -1, [a, b] = back(m, .9, s * (.5 + random() * .6)); return [a, m.y + .25 + random() * 1.1, b]; })(), rate(dt, 14 * (f - .5)), ['#ffffff'], { shape: 'line', streak: 9, r: .035, speed: 0, up: 0, life: .22, a: .5, spread: 0, ...flow(m, -.55) });
      const k = max(0, f - .93) / .3; if (k > 0) { const n = rate(dt, 70 * k); for (let i = 0; i < n; i++) { const a = (flip = (flip + 2.4) % TAU), R = 2.1 + random() * .9, h = cos(a) * R * cam.aspect * .62, y = sin(a) * R * .72, fx = sin(m.heading), fz = cos(m.heading), d = 6 + random() * 4; if (y < -.55) continue; sp.emit(cam.position.x + fx * d + fz * h, cam.position.y + y, cam.position.z + fz * d - fx * h, 1, ['#ffffff'], { shape: 'line', streak: 16, r: .045, speed: 0, up: 0, spread: 0, life: .26, a: .42, drag: 0, ...flow(m, -1.1) }); } }
    },
    // partikel udara khas map di sekitar kamera: serbuk bunga, abu & bara, gula
    air(dt, cam, look) {
      const n = rate(dt, theme === 'volcano' ? 9 : 6); for (let i = 0; i < n; i++) { const d = 5 + random() * 11, s = (random() - .5) * 13, x = cam.position.x + look.x * d - look.z * s, z = cam.position.z + look.z * d + look.x * s, y = cam.position.y + (random() - .35) * 4;
        if (theme === 'volcano') random() < .55 ? sp.emit(x, y - 1.2, z, 1, ['#ff9a2c', '#ffd34f'], { shape: 'glow', r: .05, speed: .35, up: 1.1, life: 1.8, add: 1, drag: .2 }) : sp.emit(x, y + 1.4, z, 1, ['#6b5563', '#8f7480'], { shape: 'dot', r: .03, speed: .5, up: -.5, life: 2.2, a: .75, drag: .2 });
        else if (theme === 'candy') sp.emit(x, y + 1, z, 1, ['#ff8ac2', '#5fd6c0', '#ffd34f', '#b98af0', '#ffffff'], { shape: ['candy', 'dot', 'star'], r: .035, speed: .4, up: -.45, life: 2.2, spin: 3, drag: .2 });
        else if (theme === 'town') sp.emit(x, y + .8, z, 1, ['#ffffff', '#ffe08a', '#ffb3d1'], { shape: ['dot', 'drop'], r: .03, speed: .6, up: -.3, life: 2.4, spin: 4, drag: .2, a: .9 }); }
    },
  };
}
