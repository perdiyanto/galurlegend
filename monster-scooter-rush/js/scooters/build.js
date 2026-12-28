// Perakit kick scooter dari komponen. Ukuran penting (grip, deck, poros roda) selalu dari rig.js,
// jadi tampilan apa pun cocok untuk semua monster dan tidak memengaruhi fisika maupun tabrakan.
import * as THREE from '../../vendor/three.module.min.js';
import { SCOOTER as S, RAKE } from '../rig.js';
import { hex } from './catalog.js';
const { sin, cos, PI, max, min, abs, round } = Math, TAU = PI * 2;
const v = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h);
const INK = C('#2a2148'), TAPE = C('#372d5c'), STEEL = C(hex('perak')), CREAM = C('#fff1d0'), WHITE = C('#ffffff'), GLOW = C('#fff3a8');
// cat mobil mainan: kilap tepi + pantulan lembut, dihitung di shader (tanpa tekstur)
const gloss = (m, k) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat fr = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.6); float sk = smoothstep(.35, .95, normal.y);\ntotalEmissiveRadiance += (vec3(.75, .88, 1.) * .30 + diffuseColor.rgb * .55) * fr * ${k} + diffuseColor.rgb * sk * .10;`); }; m.customProgramCacheKey = () => 'scoot' + k; return m; };
export const MATERIALS = {
  paint: gloss(new THREE.MeshStandardMaterial({ name: 'ScooterPaint', vertexColors: true, roughness: .30, metalness: 0 }), '1.0'),
  metal: gloss(new THREE.MeshStandardMaterial({ name: 'ScooterMetal', vertexColors: true, roughness: .22, metalness: .8 }), '1.3'),
  glow: new THREE.MeshBasicMaterial({ name: 'ScooterGlow', vertexColors: true, toneMapped: false }),
};
let Q = 1; const q = (n, m = 6) => max(m, round(n * Q));

// ---- alat bentuk ----
const rod = (a, b, r, r2 = r, n = 18) => new THREE.CylinderGeometry(r2, r, a.distanceTo(b), q(n)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
const tube = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), q(n, 5), r, q(14, 5));
const ball = (c, r) => new THREE.SphereGeometry(r, q(18), q(12, 4)).translate(c.x, c.y, c.z);
const gem = (c, r, h, tilt = [0, 0, 0]) => new THREE.OctahedronGeometry(1, 0).scale(r, h, r).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...tilt))).translate(c.x, c.y, c.z);
const stone = (c, r, k = 1) => new THREE.DodecahedronGeometry(r, 0).scale(1, .85, 1.1).rotateY(k * 2.1).rotateZ(k * 1.3).translate(c.x, c.y, c.z);
const horn = (pts, r) => { const c = new THREE.CatmullRomCurve3(pts), n = q(7, 4), out = []; for (let i = 0; i < n; i++) out.push(rod(c.getPoint(i / n), c.getPoint((i + 1) / n), r * (1 - i / n) + .0008, r * (1 - (i + 1) / n) + .0008, 12)); return out; };
const poly = (p) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
const SH = { // gambar 2D ukuran 1, berpusat di 0 kecuali disebut lain
  star: () => poly([...Array(10)].map((_, i) => { const a = i / 10 * TAU, r = i % 2 ? .23 : .5; return [sin(a) * r, cos(a) * r]; })),
  bolt: () => poly([[.1, .5], [-.3, -.06], [-.03, -.06], [-.12, -.5], [.3, .1], [.03, .1]].reverse()),
  heart: () => { const s = new THREE.Shape(); s.moveTo(0, -.45); s.bezierCurveTo(-.65, 0, -.5, .48, -.2, .45); s.bezierCurveTo(-.08, .44, 0, .34, 0, .26); s.bezierCurveTo(0, .34, .08, .44, .2, .45); s.bezierCurveTo(.5, .48, .65, 0, 0, -.45); return s; },
  moon: () => { const s = new THREE.Shape(); s.absarc(0, 0, .5, .7, TAU - .7, false); s.quadraticCurveTo(-.12, 0, .5 * cos(.7), .5 * sin(.7)); return s; },
  dot: () => { const s = new THREE.Shape(); s.absarc(0, 0, .5, 0, TAU, false); return s; },
  // berikut ini: alas di v = 0 sepanjang u 0..1, meruncing ke atas & belakang (u besar)
  flame: () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.06, .42, .42, .62); s.quadraticCurveTo(.36, .4, .5, .34); s.quadraticCurveTo(.66, .78, 1.06, 1); s.quadraticCurveTo(.9, .62, 1.0, .42); s.quadraticCurveTo(1.1, .2, 1, 0); s.lineTo(0, 0); return s; },
  fin: () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.45, .15, 1.05, 1); s.quadraticCurveTo(.92, .4, 1, 0); s.lineTo(0, 0); return s; },
  bat: () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.3, .5, 1, .62); s.quadraticCurveTo(.86, .34, .92, .1); s.quadraticCurveTo(.76, .22, .62, -.02); s.quadraticCurveTo(.48, .1, .34, -.14); s.quadraticCurveTo(.2, .02, 0, -.12); s.lineTo(0, 0); return s; },
  feather: () => { const s = new THREE.Shape(); s.moveTo(0, .06); s.quadraticCurveTo(.4, .52, 1, .5); s.quadraticCurveTo(.98, .34, .8, .28); s.quadraticCurveTo(.88, .14, .64, .08); s.quadraticCurveTo(.68, -.06, .42, -.08); s.quadraticCurveTo(.2, -.16, 0, -.1); s.lineTo(0, .06); return s; },
};
const flat = (shape, size, th) => new THREE.ExtrudeGeometry(shape, { depth: th, bevelEnabled: false, curveSegments: q(8, 2) }).translate(0, 0, -th / 2).scale(size, size, 1);
const onDeck = (shape, size, x, z, y, turn = 0) => flat(shape, size, .0014).rotateZ(turn).rotateX(-PI / 2).rotateY(PI).translate(x, y, z); // rebah di atas deck, puncak ke depan
const side = (shape, su, sv, th, x, y, z) => flat(shape, 1, th).scale(su, sv, 1).rotateY(PI / 2).translate(x, y, z); // berdiri di samping, u ke belakang

// ---- penggabung: satu mesh per simpul & material ----
class Bag {
  constructor() { this.paint = []; this.metal = []; this.glow = []; }
  add(mat, c, ...g) { for (const x of g.flat()) this[mat].push([x, c]); return this; }
  tone(id, ...g) { return this.add(id === 'perak' ? 'metal' : 'paint', C(hex(id)), ...g); } // perak = logam
  into(o) {
    if (Q < .5 && this.metal.length) { for (const [g, c] of this.metal) this.paint.push([g, c.clone().lerp(WHITE, .12)]); this.metal = []; } // lawan: logam digabung ke cat, menghemat satu gambar per simpul
    for (const k of ['paint', 'metal', 'glow']) {
      const L = this[k]; if (!L.length) continue; let nv = 0, ni = 0; for (const [g] of L) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Uint8Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
      for (const [g, c] of L) { const n = g.attributes.position.count; P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3); const r = [c.r, c.g, c.b].map((x) => round(min(1, x) * 255)); for (let i = 0; i < n; i++) K.set(r, (a + i) * 3); if (g.index) for (let i = 0; i < g.index.count; i++) I[b++] = g.index.getX(i) + a; else for (let i = 0; i < n; i++) I[b++] = i + a; a += n; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3, true)); g.setIndex(new THREE.BufferAttribute(I, 1));
      const m = new THREE.Mesh(g, MATERIALS[k]); m.name = `${o.name}_${k}`; m.userData.scooter = true; m.castShadow = m.receiveShadow = k !== 'glow'; m.frustumCulled = false; o.add(m);
    } return o;
  }
}
const node = (name, p) => { const o = new THREE.Object3D(); o.name = name; if (p) o.position.set(...p); return o; };

// ---- deck: paruh kanan garis luar [x, z] dari belakang ke depan ----
const DECKS = {
  gembul: { round: true, h: .040, half: [[0, -.325], [.05, -.318], [.082, -.27], [.074, -.2], [.090, -.13], [.080, -.05], [.090, .03], [.078, .11], [.074, .18], [.045, .235], [0, .245]] },
  lidah: { round: true, h: .034, half: [[0, -.325], [.05, -.33], [.058, -.27], [.088, -.24], [.070, -.17], [.088, -.11], [.074, -.03], [.086, .05], [.066, .13], [.05, .2], [0, .27]] },
  heksa: { h: .036, half: [[0, -.33], [.045, -.33], [.086, -.24], [.078, -.03], [.086, .12], [.04, .235], [0, .255]] },
  bongkah: { h: .044, half: [[0, -.32], [.055, -.325], [.080, -.285], [.088, -.19], [.079, -.13], [.090, -.06], [.081, .03], [.088, .1], [.070, .19], [.036, .235], [0, .23]] },
  walet: { h: .030, half: [[0, -.285], [.03, -.31], [.070, -.345], [.074, -.24], [.066, -.1], [.082, .03], [.074, .14], [.028, .235], [0, .28]] },
};
function deckGeo(kind, k, h, bevel, y) { // k: skala lebar & panjang (untuk alas grip)
  let s; const ex = { depth: h - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: q(3, 1), curveSegments: q(12, 3) };
  if (kind === 'klasik') { const [w, z0, z1] = k === 1 ? [.165, -.315, .225] : [.138, -.295, .175], r = w * .42, x = w / 2; s = new THREE.Shape(); s.moveTo(-x + r, z0); s.lineTo(x - r, z0); s.quadraticCurveTo(x, z0, x, z0 + r); s.lineTo(x, z1 - r * 1.3); s.quadraticCurveTo(x, z1, x - r, z1); s.lineTo(-x + r, z1); s.quadraticCurveTo(-x, z1, -x, z1 - r * 1.3); s.lineTo(-x, z0 + r); s.quadraticCurveTo(-x, z0, -x + r, z0); }
  else { const D = DECKS[kind], H = D.half.map(([x, z]) => [x * (k === 1 ? 1 : .80), (z + .04) * (k === 1 ? 1 : .86) - .04]), P = [...H, ...H.slice(1, -1).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => new THREE.Vector2(x, z)); if (D.round) { const c = new THREE.SplineCurve([...P, P[0]]); s = new THREE.Shape(c.getPoints(q(64, 24)).slice(0, -1)); } else s = new THREE.Shape(P); if (!D.round) { ex.bevelSegments = 1; } }
  return new THREE.ExtrudeGeometry(s, ex).translate(0, 0, bevel).rotateX(PI / 2).translate(0, y, 0);
}
const PATTERN = {
  polos() {}, garis(b, y, c, w) { for (const x of [-.05, 0, .05]) b.tone(x ? c : w, new THREE.BoxGeometry(.007, .002, .25).translate(x, y - .0002, -.05)); },
  totol(b, y, c) { [[.03, .12, .03], [-.035, .06, .024], [.04, .0, .02], [-.01, -.05, .032], [.035, -.12, .026], [-.04, -.15, .024], [.01, -.21, .024]].forEach(([x, z, r]) => b.tone(c, onDeck(SH.dot(), r, x, z, y))); },
  petir(b, y, c, w) { b.tone(w, onDeck(SH.bolt(), .12, 0, .07, y)); b.tone(c, onDeck(SH.bolt(), .10, 0, -.07, y, .3), onDeck(SH.bolt(), .08, 0, -.19, y, -.3)); },
  api(b, y, c, w) { for (const [x, z, s, k] of [[-.042, .02, .085, w], [.0, .06, .085, c], [-.030, -.12, .06, c], [.004, -.1, .055, w]]) b.tone(k, onDeck(SH.flame(), s, x + s * .45, z, y)); },
  catur(b, y, c, w) { for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) b.tone(j % 2 ? c : w, new THREE.BoxGeometry(.024, .0014, .024).translate(-.036 + j * .024, y, -.2 + i * .036)); },
};
// hiasan leher depan: di muka tiang, jauh dari kaki & lutut, di atas roda depan
const NECK = {
  tanpa() {},
  sirip(b, L) { for (const s of [-1, 1]) b.tone(L.wheelColor, side(SH.fin(), .15, .15, .009, s * .030, .165, .43)); },
  api(b, L) { for (const s of [-1, 1]) { b.tone(L.color === 'merah' ? 'oranye' : L.color, side(SH.flame(), .19, .20, .008, s * .033, .165, .455)); b.tone(L.wheelColor === 'oranye' ? 'kuning' : L.wheelColor, side(SH.flame(), .12, .125, .011, s * .033, .168, .45)); } },
  kristal(b, L) { for (const [x, y, z, r, h, t, w] of [[0, .245, .425, .022, .085, .15, 0], [.034, .225, .405, .018, .068, .1, -.35], [-.034, .225, .405, .018, .068, .1, .35], [.055, .195, .385, .013, .045, 0, -.75], [-.055, .195, .385, .013, .045, 0, .75]]) b.tone(x ? L.wheelColor : 'putih', gem(v(x, y, z), r, h, [t, 0, w])); },
  batu(b, L) { [[0, .20, .425, .034], [.038, .225, .395, .030], [-.036, .230, .395, .032], [.030, .18, .39, .026], [-.034, .182, .39, .026], [0, .255, .405, .024]].forEach(([x, y, z, r], i) => b.tone(i === 5 ? L.wheelColor : L.color, stone(v(x, y, z), r, i + 1))); },
  duri(b, L) { for (const [y, h] of [[.185, .05], [.225, .062], [.265, .05]]) b.tone(L.wheelColor, new THREE.ConeGeometry(.014, h, q(10, 4)).translate(0, h / 2, 0).rotateX(PI / 2 - .45).translate(0, y, .4 - (y - .185) * .25 + .012)); },
};
const ORNAMENT = { // samping roda belakang (tipis, tidak menghalangi kaki dorong) & bahu depan deck
  tanpa() {},
  sirip(b, L) { for (const s of [-1, 1]) { b.tone(L.color, side(SH.fin(), .17, .085, .008, s * .054, .085, -.33)); b.tone(L.wheelColor, side(SH.fin(), .09, .05, .0095, s * .054, .088, -.36)); } },
  api(b, L) { for (const s of [-1, 1]) { b.tone(L.color, side(SH.flame(), .17, .085, .007, s * .053, .082, -.33)); b.tone(L.wheelColor, side(SH.flame(), .11, .055, .0095, s * .053, .084, -.35)); b.tone(L.wheelColor, side(SH.flame(), .085, .07, .007, s * .040, .083, .28)); } },
  kristal(b, L) { for (const s of [-1, 1]) for (const [z, r, h, t] of [[-.36, .013, .045, -.35], [-.40, .015, .058, -.6], [-.445, .012, .042, -.95]]) b.tone(L.wheelColor, gem(v(s * .053, .115, z), r, h, [t, 0, 0])); for (const s of [-1, 1]) b.tone(L.wheelColor, gem(v(s * .045, .1, .225), .013, .036, [.4, 0, -s * .3])); },
  batu(b, L) { for (const s of [-1, 1]) { [[-.35, .017], [-.392, .021], [-.44, .016]].forEach(([z, r], i) => b.tone(i % 2 ? L.wheelColor : L.color, stone(v(s * .052, .105, z), r, i + s))); b.tone(L.color, stone(v(s * .045, .095, .215), .020, s)); } },
  duri(b, L) { for (const s of [-1, 1]) for (const [z, h, t] of [[-.35, .05, .5], [-.40, .062, .85], [-.445, .05, 1.25]]) b.tone(L.wheelColor, new THREE.ConeGeometry(.011, h, q(10, 4)).translate(0, h / 2, 0).rotateX(-t).translate(s * .052, .105, z)); },
};
const SPOKES = {
  klasik(b, c, R) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, d = v(0, cos(a), sin(a)); b.tone(c, rod(d.clone().multiplyScalar(.016), d.clone().multiplyScalar(R - .028), .0085, .0065, 10)); } },
  cakram(b, c, R) { b.tone(c, new THREE.CylinderGeometry(R - .026, R - .026, .012, q(32, 12)).rotateZ(PI / 2)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add('paint', INK, new THREE.CylinderGeometry(.008, .008, .0136, q(12)).rotateZ(PI / 2).translate(0, cos(a) * .040, sin(a) * .040)); } },
  mata(b, c, R) { SPOKES.cakram.call(null, { tone: (k, g) => b.tone(k, g), add() {} }, c, R); for (const s of [-1, 1]) { b.add('paint', WHITE, new THREE.SphereGeometry(.036, q(20), q(12, 5)).scale(.36, 1, 1).translate(s * .0065, 0, 0)); b.add('paint', INK, new THREE.SphereGeometry(.018, q(14), q(8, 4)).scale(.3, 1, 1).translate(s * .0166, .008, 0)); } },
  pusar(b, c, R) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, P = [0, .33, .66, 1].map((t) => { const r = .014 + (R - .044) * t, g = a + t * 1.1; return v(0, cos(g) * r, sin(g) * r); }); b.tone(c, tube(P, .0062, 9)); } },
  bintang(b, c, R) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, m = .037; b.tone(c, new THREE.OctahedronGeometry(1, 0).scale(.010, .026, .012).rotateX(a).translate(0, cos(a) * m, sin(a) * m)); } },
  tapak(b, c, R) { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; b.tone(c, new THREE.BoxGeometry(.02, R - .03, .018).translate(0, (R - .03) / 2, 0).rotateX(a)); } for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = R - .0062; b.add('paint', TAPE, new THREE.BoxGeometry(.041, .010, .016).rotateX(a).translate(0, cos(a) * r, sin(a) * r)); } },
  sabit(b, c, R) { for (let i = 0; i < 3; i++) b.tone(c, flat(SH.moon(), .050, .013).translate(.031, 0, 0).rotateZ(i / 3 * TAU).rotateY(PI / 2)); },
};
function wheel(name, L) {
  const o = node(name), b = new Bag(), R = S.wheelR, c = L.wheelColor, lathe = (p, n = 40) => new THREE.LatheGeometry(p.map(([r, x]) => new THREE.Vector2(r, x)), q(n, 14)).rotateZ(-PI / 2), n = q(12, 4);
  const arc = [...Array(n + 1)].map((_, i) => { const a = -1.45 + i / n * 2.9; return [R - .02 + .02 * cos(a), .018 * sin(a)]; });
  b.add('paint', INK, lathe([[R - .024, -.0165], ...arc, [R - .024, .0165]])); b.tone(c, lathe([[R - .034, -.011], [R - .022, -.0145], [R - .022, .0145], [R - .034, .011], [R - .034, -.011]]), lathe([[.001, -.019], [.017, -.019], [.021, -.012], [.021, .012], [.017, .019], [.001, .019]], 24));
  SPOKES[L.wheel](b, c, R);
  if (Q >= 1) { for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = R - .0012; b.add('paint', TAPE, new THREE.BoxGeometry(.026, .0022, .0052).rotateX(a).translate(0, cos(a) * r, sin(a) * r)); } for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * TAU; b.add('metal', STEEL, ball(v(s * .0185, cos(a) * .0125, sin(a) * .0125), .0032)); } b.add('paint', WHITE, new THREE.RingGeometry(R - .0125, R - .0095, q(40), 1, .3, 1.2).rotateY(s * PI / 2).translate(s * .0175, 0, 0), new THREE.RingGeometry(R - .0125, R - .0095, q(40), 1, 3.44, 1.2).rotateY(s * PI / 2).translate(s * .0175, 0, 0)); } } // alur ban, baut, dan garis putih supaya putarannya terbaca
  b.into(o);
  if (L.wheelFx !== 'tanpa') { // efek: cincin menyala di sisi ban
    const g = [], arcLen = L.wheelFx === 'komet' ? PI * .95 : TAU; for (const s of [-1, 1]) for (let i = 0; i < (L.wheelFx === 'komet' ? 2 : 1); i++) g.push(new THREE.RingGeometry(R - .021, R - .009, q(40, 16), 1, i * PI, arcLen).rotateY(s * PI / 2).translate(s * .0186, 0, 0));
    const e = new Bag(), glow = C(hex(c)).lerp(WHITE, .35); e.add('glow', L.wheelFx === 'pelangi' ? WHITE : glow, g); e.into(o); const m = o.children.at(-1); m.material = m.material.clone(); m.userData.own = true; m.userData.fx = L.wheelFx;
  } return o;
}
const BARS = { // titik genggam x = 0,205 selalu setinggi S.bar; hiasan hanya di luar tangan, di bawah, atau di depan
  lurus(b, c, H) { b.tone(c, rod(v(-.20, H, 0), v(.20, H, 0), .0125)); },
  tanduk(b, c, H, a) { for (const s of [-1, 1]) { b.tone(c, tube([v(0, H - .05, .006), v(s * .07, H - .054, .008), v(s * .125, H - .012, .003), v(s * .155, H, 0), v(s * .20, H, 0)], .0125, 16)); b.add('paint', CREAM, horn([v(s * .274, H, 0), v(s * .312, H + .008, .012), v(s * .334, H + .045, .02), v(s * .330, H + .085, .018)], .018)); } },
  sayap(b, c, H, a) { for (const s of [-1, 1]) { b.tone(c, tube([v(0, H - .085, .012), v(s * .08, H - .035, .012), v(s * .14, H, 0), v(s * .20, H, 0)], .0125, 16)); b.tone(a, flat(SH.fin(), 1, .010).scale(s * .075, .055, 1).translate(s * .272, H - .012, 0)); } },
  kristal(b, c, H, a) { b.tone(c, rod(v(-.20, H, 0), v(.20, H, 0), .0125)); for (const s of [-1, 1]) b.tone(a, gem(v(s * .300, H, 0), .017, .036, [0, 0, s * PI / 2]), gem(v(s * .292, H + .022, 0), .010, .026, [0, 0, -s * .6]), gem(v(s * .10, H - .032, .012), .011, .026)); },
  batu(b, c, H, a) { b.tone(c, rod(v(-.14, H - .010, .008), v(.14, H - .010, .008), .0165, .0165, 7), rod(v(-.20, H, 0), v(.20, H, 0), .0125)); for (const s of [-1, 1]) { b.tone(c, stone(v(s * .296, H, 0), .029, s)); b.tone(a, stone(v(s * .085, H - .028, .024), .015, s * 2)); } },
  sabit(b, c, H, a) { b.tone(c, rod(v(-.20, H, 0), v(.20, H, 0), .0125)); for (const s of [-1, 1]) b.tone(a, flat(SH.moon(), .11, .012).rotateZ(s > 0 ? PI * .5 : PI * .5).scale(1, -1, -1).translate(s * .300, H + .01, 0)); },
};
const LAMP = {
  tanpa() {}, bulat(b, H) { b.add('metal', STEEL, new THREE.CylinderGeometry(.034, .022, .045, q(24, 8)).rotateX(PI / 2).translate(0, H - .19, .045)); b.add('glow', GLOW, new THREE.SphereGeometry(.029, q(18), q(10, 4)).scale(1, 1, .4).translate(0, H - .19, .068)); },
  ganda(b, H) { for (const s of [-1, 1]) { b.add('metal', STEEL, new THREE.CylinderGeometry(.023, .015, .038, q(20, 8)).rotateX(PI / 2).translate(s * .034, H - .19, .042)); b.add('glow', GLOW, new THREE.SphereGeometry(.019, q(14), q(8, 4)).scale(1, 1, .4).translate(s * .034, H - .19, .061)); } b.add('metal', STEEL, rod(v(-.034, H - .19, .024), v(.034, H - .19, .024), .007)); },
  kristal(b, H) { b.add('glow', C('#bdf3ff'), gem(v(0, H - .19, .052), .022, .044)); b.add('metal', STEEL, new THREE.TorusGeometry(.024, .005, q(8, 4), q(20, 8)).rotateX(PI / 2).translate(0, H - .19, .052), rod(v(0, H - .19, .012), v(0, H - .19, .032), .007)); },
};
const WINGS = (shape) => (b, L) => { for (const s of [-1, 1]) for (const [k, c, x] of [[1, L.wheelColor, 0], [.62, L.color, .004]]) b.tone(c, flat(SH[shape](), 1, .008).scale(.15 * k, .15 * k, 1).rotateY(s > 0 ? .5 : PI - .5).translate(s * (.030 + x * 2), .20 + x, .012 + x)); };
const WING = { tanpa() {}, burung: WINGS('feather'), kelelawar: WINGS('bat'), api: WINGS('flame') };
const CHARM = { // di pelat depan, menghadap ke depan
  tanpa() {},
  mata(b, L, H) { for (const s of [-1, 1]) { b.tone(L.color, rod(v(s * .022, H - .06, .03), v(s * .036, H - .028, .046), .008)); b.add('paint', WHITE, ball(v(s * .040, H - .022, .052), .025)); b.add('paint', INK, ball(v(s * .040, H - .020, .069), .0115)); } },
  tanduk(b, L, H) { for (const s of [-1, 1]) b.add('paint', CREAM, horn([v(s * .036, H - .075, .03), v(s * .064, H - .068, .045), v(s * .078, H - .045, .062), v(s * .074, H - .018, .074)], .013)); },
  taring(b, L, H) { b.add('paint', INK, new THREE.SphereGeometry(.034, q(20), q(10, 5)).scale(1, .55, .4).translate(0, H - .135, .028)); for (const s of [-1, 1]) b.add('paint', WHITE, new THREE.ConeGeometry(.0075, .02, q(8, 4)).rotateX(PI).translate(s * .015, H - .133, .042)); b.tone('pink', new THREE.SphereGeometry(.014, q(12), q(8, 4)).scale(1, .5, .5).translate(0, H - .147, .038)); },
};
const STICK = { bintang: 'star', petir: 'bolt', hati: 'heart', bulan: 'moon' };

// look: lihat PARTS di catalog.js. detail: 1 = pemain/garasi, <1 = AI
export function buildScooter(look, detail = 1) {
  Q = detail; const L = look, T = S.deckTop, [, ry, rz] = S.rear, [, fy, fz] = S.front, H = S.bar, axis = (s) => v(0, fy + cos(RAKE) * s, fz + sin(RAKE) * s), root = node('Scooter'); let b = new Bag();
  // rangka, deck, motif, ornamen
  const dark = C(hex(L.color)).lerp(C('#5a1030'), .28), h = L.deck === 'klasik' ? .034 : DECKS[L.deck].h;
  b.tone(L.color, deckGeo(L.deck, 1, h, L.deck === 'klasik' ? .008 : .007, T - .002), tube([v(0, T - .02, .17), v(0, T + .005, .245), v(0, .165, .300), axis(.165)], .021), rod(axis(.125), axis(.215), .027));
  b.add('paint', TAPE, deckGeo(L.deck, .8, .004, .0015, T + .0005)); b.add('paint', dark, rod(v(0, T - .028, -.25), v(0, T - .028, .2), .012)); PATTERN[L.pattern](b, T + .0012, L.color === 'hitam' ? L.barColor : L.color, L.wheelColor);
  b.add('metal', STEEL, rod(v(-.044, ry, rz), v(.044, ry, rz), .007), rod(axis(.118), axis(.127), .029), rod(axis(.213), axis(.222), .029));
  for (const s of [-1, 1]) { b.add('paint', dark, tube([v(s * .045, T - .02, -.27), v(s * .036, ry - .004, -.33), v(s * .034, ry, rz)], .0095, 12)); b.add('metal', STEEL, ball(v(s * .042, ry, rz), .012)); }
  if (Q >= 1) { for (const s of [-1, 1]) { for (const z of [-.22, -.05, .12]) b.add('metal', STEEL, ball(v(s * .066, T - .001, z), .0042)); b.add('glow', C('#ff5a4a'), new THREE.SphereGeometry(.0085, 12, 8).scale(1, 1, .5).translate(s * .034, ry + .012, rz - .012)); } b.add('metal', STEEL, new THREE.TorusGeometry(.0275, .0028, 6, 24).rotateX(PI / 2 + RAKE).translate(...axis(.170).toArray())); }
  ORNAMENT[L.ornament](b, L); NECK[L.ornament](b, L); if (L.sticker !== 'tanpa') b.tone(L.wheelColor === L.color ? 'putih' : L.wheelColor, onDeck(SH[STICK[L.sticker]](), .05, 0, .195, T + .0004));
  root.add(b.into(node('Frame')));
  // rem belakang: pelat yang diinjak
  const br = node('Brake', [0, T + .008, -.312]); b = new Bag();
  { const pos = [], idx = [], n = 14, w = .026, R = S.wheelR + .014, th = .006; for (let i = 0; i <= n; i++) { const a = .62 - i / n * 1.75, c = cos(a), s = sin(a); for (const [x, r] of [[-w, R], [w, R], [w, R + th], [-w, R + th]]) pos.push(x, ry + c * r - br.position.y, rz + s * r - br.position.z); if (i < n) for (let k = 0; k < 4; k++) { const p = i * 4 + k, e = i * 4 + (k + 1) % 4; idx.push(p, e, p + 4, e, e + 4, p + 4); } } idx.push(0, 2, 1, 0, 3, 2, n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3);
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); b.add('metal', STEEL, g, rod(v(-.034, 0, 0), v(.034, 0, 0), .008)); for (let i = 0; i < 4; i++) { const a = .12 - i * .16, r = R + th + .001; b.tone(L.color, new THREE.BoxGeometry(.04, .005, .008).rotateX(a).translate(0, ry + cos(a) * r - br.position.y, rz + sin(a) * r - br.position.z)); } }
  root.add(b.into(br));
  // kemudi: garpu, tiang, stang T, pelat depan, aksesori
  const mount = node('SteerMount', [0, fy, fz]), st = node('Steer'); mount.rotation.x = RAKE; mount.add(st); b = new Bag(); const bc = L.barColor;
  for (const s of [-1, 1]) { b.add('metal', STEEL, tube([v(s * .031, 0, 0), v(s * .031, .07, 0), v(s * .026, .102, 0), v(0, .112, 0)], .009, 14), ball(v(s * .036, 0, 0), .012)); b.add('paint', INK, new THREE.CapsuleGeometry(.0185, .105, q(6, 2), q(18)).rotateZ(PI / 2).translate(s * S.gripX, H, 0)); for (const x of [.142, .268]) b.tone(L.wheelColor, new THREE.CylinderGeometry(.025, .025, .008, q(20, 8)).rotateZ(PI / 2).translate(s * x, H, 0)); }
  b.add('metal', STEEL, rod(v(-.040, 0, 0), v(.040, 0, 0), .006)); b.tone(bc, rod(v(0, .105, 0), v(0, .44, 0), .0165), rod(v(0, .42, 0), v(0, H, 0), .0135)); BARS[L.bar](b, bc, H, L.wheelColor);
  b.tone(L.color, rod(v(0, .40, 0), v(0, .445, 0), .023), rod(v(0, H - .035, 0), v(0, H + .002, 0), .021), ball(v(0, H + .002, 0), .0205), new THREE.CylinderGeometry(.043, .043, .012, q(32, 12)).rotateX(PI / 2).translate(0, H - .085, .022)); b.tone(L.wheelColor, ball(v(.026, .423, 0), .011)); b.add('paint', CREAM, new THREE.CylinderGeometry(.033, .033, .014, q(32, 12)).rotateX(PI / 2).translate(0, H - .085, .023));
  if (L.sticker !== 'tanpa') b.tone(L.color === 'putih' ? 'merah' : L.color, flat(SH[STICK[L.sticker]](), .052, .003).translate(0, H - .085, .031));
  if (Q >= 1) for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) b.add('paint', TAPE, new THREE.TorusGeometry(.0187, .0016, 5, 20).rotateY(PI / 2).translate(s * (.163 + i * .0168), H, 0)); b.add('metal', STEEL, ball(v(s * .2745, H, 0), .010)); }
  LAMP[L.lamp](b, H); WING[L.wings](b, L); CHARM[L.charm](b, L, H); b.into(st);
  st.add(wheel('WheelFront', L)); root.add(mount); const wr = wheel('WheelRear', L); wr.position.set(...S.rear); root.add(wr);
  return root;
}
export function disposeScooter(meshes) { for (const m of meshes) { m.geometry.dispose(); if (m.userData.own) m.material.dispose(); } }
