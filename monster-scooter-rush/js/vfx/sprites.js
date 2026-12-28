// Semua partikel game dalam SATU draw call: papan menghadap kamera, bentuknya dari satu atlas kecil yang digambar di perangkat.
// emit() dipakai kemampuan, item, debu roda, benturan, cuaca map, dan trail skuter. Partikel mati tidak ikut digambar.
import * as THREE from '../../vendor/three.module.min.js';
const { sin, cos, min, max, random, PI, hypot } = Math, TAU = PI * 2, CELL = 96, COLS = 4;
export const SHAPES = ['puff', 'star', 'spark', 'ring', 'flame', 'flake', 'bubble', 'drop', 'shard', 'bolt', 'glow', 'candy', 'swirl', 'line', 'arc', 'dot'];
const ID = Object.fromEntries(SHAPES.map((s, i) => [s, i]));

// gambar abu-abu: putih = warna penuh, gelap = garis tepi / bayangan khas kartun
function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = CELL * COLS; const x = c.getContext('2d'), R = CELL * .42;
  const grad = (r, stops) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); for (const [a, k] of stops) g.addColorStop(a, k); return g; };
  const path = (p, close = true) => { x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * R, b * R)); if (close) x.closePath(); };
  const solid = (edge = '#6b6b6b', w = 7) => { x.lineJoin = 'round'; x.lineWidth = w; x.strokeStyle = edge; x.stroke(); x.fillStyle = '#fff'; x.fill(); };
  const draw = {
    puff() { for (const [a, b, r] of [[-.42, .16, .5], [.4, .2, .5], [0, -.3, .58], [0, .28, .52]]) { x.fillStyle = '#c4c4c4'; x.beginPath(); x.arc(a * R, b * R, r * R, 0, TAU); x.fill(); } for (const [a, b, r] of [[-.40, .06, .42], [.36, .08, .42], [-.03, -.36, .48], [0, .12, .46]]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(a * R, b * R, r * R, 0, TAU); x.fill(); } },
    star() { path([...Array(10)].map((_, i) => { const a = i / 10 * TAU, r = i % 2 ? .46 : 1; return [sin(a) * r, -cos(a) * r]; })); solid('#8a5a20', 9); },
    spark() { path([[0, -1.1], [.16, -.16], [1.1, 0], [.16, .16], [0, 1.1], [-.16, .16], [-1.1, 0], [-.16, -.16]]); x.fillStyle = '#fff'; x.fill(); },
    ring() { x.strokeStyle = '#fff'; x.lineWidth = R * .20; x.beginPath(); x.arc(0, 0, R * .95, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = R * .22; x.beginPath(); x.arc(0, 0, R * .74, 0, TAU); x.stroke(); },
    flame() { const f = (k, c, dy) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, (-1.1 * k + dy) * R); x.bezierCurveTo(.25 * k * R, (-.6 * k + dy) * R, .85 * k * R, (-.05 * k + dy) * R, .62 * k * R, (.55 * k + dy) * R); x.bezierCurveTo(.4 * k * R, (1.05 * k + dy) * R, -.4 * k * R, (1.05 * k + dy) * R, -.62 * k * R, (.55 * k + dy) * R); x.bezierCurveTo(-.8 * k * R, (.1 * k + dy) * R, -.2 * k * R, (-.3 * k + dy) * R, 0, (-1.1 * k + dy) * R); x.fill(); }; f(1, '#bdbdbd', 0); f(.62, '#fff', .28); },
    flake() { x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i / 6 * TAU); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -R); x.moveTo(0, -R * .55); x.lineTo(R * .26, -R * .82); x.moveTo(0, -R * .55); x.lineTo(-R * .26, -R * .82); x.stroke(); x.restore(); } },
    bubble() { x.fillStyle = grad(R, [[0, 'rgba(255,255,255,.12)'], [.72, 'rgba(255,255,255,.35)'], [.9, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-R * .34, -R * .4, R * .2, R * .12, -.7, 0, TAU); x.fill(); },
    drop() { x.fillStyle = '#b2b2b2'; x.beginPath(); x.arc(0, R * .22, R * .72, 0, TAU); x.moveTo(-R * .6, -R * .12); x.quadraticCurveTo(-R * .12, -R * .5, 0, -R * 1.08); x.quadraticCurveTo(R * .12, -R * .5, R * .6, -R * .12); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-R * .08, R * .12, R * .56, 0, TAU); x.fill(); },
    shard() { path([[-.1, -1], [.62, -.35], [.5, .62], [-.25, 1], [-.72, .15]]); solid('#8a8a8a', 5); x.fillStyle = 'rgba(0,0,0,.24)'; path([[.62, -.35], [.5, .62], [-.25, 1], [.02, .08]]); x.fill(); },
    bolt() { path([[.25, -1.1], [-.55, .12], [-.06, .12], [-.28, 1.1], [.58, -.22], [.08, -.22]]); solid('#8a6a10', 7); },
    glow() { x.fillStyle = grad(CELL * .49, [[0, '#fff'], [.25, 'rgba(255,255,255,.62)'], [.6, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(-CELL / 2, -CELL / 2, CELL, CELL); },
    candy() { x.fillStyle = '#fff'; path([[-.45, 0], [-1.05, -.46], [-1.05, .46]]); x.fill(); path([[.45, 0], [1.05, -.46], [1.05, .46]]); x.fill(); x.beginPath(); x.arc(0, 0, R * .56, 0, TAU); x.fill(); x.strokeStyle = '#a8a8a8'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, R * .28, .4, 4.8); x.stroke(); },
    swirl() { x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 50; i++) { const a = i / 50 * TAU * 1.8, r = R * (.06 + .92 * i / 50); x[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } x.stroke(); },
    line() { const g = x.createLinearGradient(0, -CELL * .48, 0, CELL * .48); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.7, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, R * .22, CELL * .48, 0, 0, TAU); x.fill(); },
    arc() { x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 14; i++) { const a = -2.3 + i / 14 * 1.7; x.lineWidth = R * .26 * sin((i + .7) / 14.5 * PI); x.beginPath(); x.arc(0, R * .35, R * 1.1, a, a + .16); x.stroke(); } },
    dot() { x.fillStyle = '#c8c8c8'; x.beginPath(); x.arc(0, 0, R * .8, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-R * .1, -R * .12, R * .62, 0, TAU); x.fill(); },
  };
  SHAPES.forEach((s, i) => { x.save(); x.beginPath(); x.rect(i % COLS * CELL, (i / COLS | 0) * CELL, CELL, CELL); x.clip(); x.translate((i % COLS + .5) * CELL, ((i / COLS | 0) + .5) * CELL); draw[s](); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.premultiplyAlpha = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

const VERT = `
attribute vec4 a0; attribute vec4 a1; attribute vec4 a2; attribute vec4 a3; varying vec2 vUv; varying vec4 vC; varying float vAdd;
void main() { // a0 posisi+ukuran, a1 arah+mode(0 papan,1 searah gerak,2 rebah), a2 warna+alpha, a3 bentuk,putar,aditif,panjang
  vec4 c = viewMatrix * vec4(a0.xyz, 1.0); vec2 q = position.xy * a0.w; float s = sin(a3.y), k = cos(a3.y);
  if (a1.w > 1.5) { c = viewMatrix * vec4(a0.xyz + vec3(q.x * k - q.y * s, 0.0, q.x * s + q.y * k), 1.0); }
  else if (a1.w > .5) { vec3 d = (viewMatrix * vec4(a1.xyz, 0.0)).xyz; vec2 u = normalize(d.xy + vec2(1e-4, 0.0)); float f = a3.w * max(.25, length(d.xy) / max(length(d), 1e-4)); c.xyz += vec3(vec2(-u.y, u.x) * q.x - u * q.y * f, -d.z / max(length(d), 1e-4) * q.y * a3.w * .6); }
  else c.xy += vec2(q.x * k - q.y * s, q.x * s + q.y * k);
  float near = a1.w > .5 && a1.w < 1.5 ? 1.0 : clamp((-(viewMatrix * vec4(a0.xyz, 1.0)).z - 1.3) / 1.2, 0.0, 1.0); // jangan menutupi kamera
  vC = vec4(a2.rgb, a2.a * near); vAdd = a3.z; float col = mod(a3.x, 4.0), row = floor(a3.x / 4.0 + .001); vUv = (vec2(col, row) + position.xy * vec2(.5, -.5) + .5) / 4.0; gl_Position = projectionMatrix * c;
}`, FRAG = `
uniform sampler2D map; varying vec2 vUv; varying vec4 vC; varying float vAdd;
void main() { vec4 t = texture2D(map, vUv); float a = t.a * vC.a; if (a < .01) discard; gl_FragColor = vec4(vC.rgb * t.r, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd)); }`;

const BASE = { r: .1, speed: 1, up: 1, g: 0, life: .6, vx: 0, vz: 0, vy: 0, spread: .2, shape: 'dot', add: 0, grow: 0, spin: 0, drag: 1.6, a: 1, flat: false, streak: 0, rot: null, keep: false };
export function createSprites(scene, cam, MAX = 460) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = [0, 1, 2, 3].map((i) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a' + i, a); return a; }), [B0, B1, B2, B3] = A.map((a) => a.array);
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: atlas() } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'sprites'; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false; scene.add(mesh);
  const P = [...Array(MAX)].map(() => ({ on: false })), col = new THREE.Color(), cache = new Map(), rgb = (h) => { let c = cache.get(h); if (!c) { col.set(h); cache.set(h, c = [col.r, col.g, col.b]); } return c; }; let next = 0, live = 0, cap = MAX, dens = 1;
  // jumlah pecahan dibulatkan acak supaya kepadatan rendah tetap merata
  const count = (n) => { const x = n * dens; return (x | 0) + (random() < x % 1 ? 1 : 0); };
  function emit(x, y, z, n, colors, o = {}) {
    if (hypot(x - cam.position.x, z - cam.position.z) > 48) return; const q = { ...BASE, ...o }; n = o.keep ? n : n <= 1 ? count(n) : max(1, count(n));
    for (let k = 0; k < n; k++) { const p = P[next = (next + 1) % cap], a = random() * TAU, s = q.speed * (.4 + random() * .8), u = q.flat || q.keep ? 1 : .6 + random() * .8;
      p.on = true; p.t = 0; p.life = q.life * (q.keep ? 1 : .7 + random() * .6); p.x = x + (random() - .5) * q.spread * 2; p.y = y + (random() - .5) * q.spread; p.z = z + (random() - .5) * q.spread * 2; p.vx = cos(a) * s + q.vx; p.vz = sin(a) * s + q.vz; p.vy = q.up * (.5 + random()) + q.vy;
      p.r = q.r * u * 1.45; p.g = q.g; p.drag = q.drag; p.grow = q.grow; p.rot = q.rot ?? (q.shape === 'flame' || q.shape === 'arc' ? (random() - .5) * .5 : random() * TAU); p.spin = q.spin * (random() - .5) * 2; p.s = ID[Array.isArray(q.shape) ? q.shape[random() * q.shape.length | 0] : q.shape] ?? 15; p.add = q.add; p.a = q.a; p.mode = q.flat ? 2 : q.streak ? 1 : 0; p.len = q.streak || 1; p.c = rgb(colors[random() * colors.length | 0]); }
  }
  return {
    mesh, emit, get live() { return live; }, get cap() { return cap; }, clear() { for (const p of P) p.on = false; live = 0; mesh.visible = false; },
    set quality(q) { dens = q.dens; cap = min(MAX, q.max); for (let i = cap; i < MAX; i++) P[i].on = false; next = 0; }, get density() { return dens; },
    // gelombang rebah di tanah, dipakai saat mendarat & kemampuan
    wave(x, y, z, r, color, life = .45, a = .8) { emit(x, y + .06, z, 1, [color], { shape: 'ring', flat: true, keep: true, r: r * .42, grow: 2.2, speed: 0, up: 0, spread: 0, life, a, rot: 0 }); },
    update(dt) {
      let n = 0; for (let i = 0; i < cap; i++) { const p = P[i]; if (!p.on) continue; if ((p.t += dt / p.life) >= 1) { p.on = false; continue; } p.vy -= p.g * dt; const d = max(0, 1 - p.drag * dt); p.vx *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
        const t = p.t, k = p.grow ? 1 + p.grow * (1 - (1 - t) ** 2) : min(1, .35 + t * 7) * min(1, (1 - t) * 2.2), a = p.a * (p.grow ? 1 - t * t : min(1, (1 - t) * 4)), j = n++ * 4;
        B0[j] = p.x; B0[j + 1] = p.y; B0[j + 2] = p.z; B0[j + 3] = p.r * k; B1[j] = p.vx; B1[j + 1] = p.vy; B1[j + 2] = p.vz; B1[j + 3] = p.mode; B2[j] = p.c[0]; B2[j + 1] = p.c[1]; B2[j + 2] = p.c[2]; B2[j + 3] = a; B3[j] = p.s; B3[j + 1] = p.rot; B3[j + 2] = p.add; B3[j + 3] = p.len; }
      live = n; g.instanceCount = n; mesh.visible = n > 0; if (n) for (const a of A) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
    },
  };
}
