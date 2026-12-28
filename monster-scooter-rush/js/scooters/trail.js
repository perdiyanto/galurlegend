// Jejak hias di roda belakang + animasi cincin roda. Hanya visual: tidak menyentuh fisika atau lawan.
import * as THREE from '../../vendor/three.module.min.js';
const { sin, cos, min } = Math;
const KIND = { // [warna, jumlah per detik, pilihan sprite]
  bintang: [['#ffe14d', '#fff7c2', '#ff9fd0'], 22, { shape: 'star', r: .06, speed: .3, up: .8, g: 2.2, life: .8, spin: 6 }], api: [['#ff5a1f', '#ffb020', '#ffe97a'], 34, { shape: 'flame', r: .085, speed: .2, up: .9, life: .42, add: .3 }], salju: [['#ffffff', '#c9f0ff'], 22, { shape: 'flake', r: .06, speed: .35, up: .6, g: .8, life: 1, spin: 4 }],
  lendir: [['#5fe6a4', '#22c98a'], 22, { shape: ['drop', 'bubble'], r: .06, speed: .3, up: .9, g: 5, life: .7 }], bayangan: [['#4a22a0', '#9a63ff', '#2a1458'], 22, { shape: ['puff', 'swirl'], r: .08, speed: .25, up: .35, life: .65, grow: .8, spin: 5, a: .85 }],
};
export function createTrail(sprites) {
  const w = new THREE.Vector3(), born = []; let acc = 0, hue = 0, t = 0;
  return { get live() { return born.length; }, clear() { born.length = 0; acc = 0; },
    // still: skuter diam di garasi, jadi jejaknya yang mengalir ke belakang
    update(dt, racer, { on = true, still = false } = {}) {
      t += dt; while (born.length && born[0] < t) born.shift(); const k = KIND[racer?.look?.trail], v = still ? 3 : racer?.speed || 0;
      if (racer) { hue = (hue + dt * .35) % 1; for (const m of racer.rideMeshes) if (m.userData.fx === 'pelangi') m.material.color.setHSL(hue, .95, .62); }
      if (!(k && on && racer.root.visible && v > 2)) { acc = min(acc, 1); return; }
      acc += dt * k[1]; racer.n.WheelRear.getWorldPosition(w); const h = racer.root.rotation.y, b = still ? -2.2 : v * .25; for (; acc > 1; acc--) { sprites.emit(w.x, w.y, w.z, 1, k[0], { ...k[2], spread: .05, vx: sin(h) * b, vz: cos(h) * b }); born.push(t + k[2].life); }
    } };
}
