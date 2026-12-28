// Bahan hidup untuk map: detail jalan & tanah, cairan mengalir, langit berawan, dan hiasan yang bergerak di GPU.
// Semua menempel pada material three.js biasa (cahaya, kabut, bayangan tetap jalan) dan tidak menambah draw call.
import * as THREE from '../../vendor/three.module.min.js';
import { clock } from '../vfx/shells.js';
export const env = { uT: clock, uMe: { value: new THREE.Vector3(0, -99, 0) }, uQ: { value: 1 } }; // uMe: posisi pemain, uQ: 0 = grafik Rendah
const NOISE = 'float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\nfloat n21(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }\n';
const lin = (h) => new THREE.Color(h);
function patch(m, key, { vert = '', head = '', color = '', emis = '', uni = {} }) {
  m.customProgramCacheKey = () => key; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env, uni); const decl = 'uniform float uT, uQ; uniform vec3 uMe; varying vec3 vW; varying vec3 vL;\n';
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + decl).replace('#include <begin_vertex>', `#include <begin_vertex>\nvL = position;\nvec3 iP = vec3(0.);\n#ifdef USE_INSTANCING\niP = instanceMatrix[3].xyz;\n#endif\n${vert}\nvec4 wq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvW = (modelMatrix * wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + decl + NOISE + head).replace('#include <color_fragment>', `#include <color_fragment>\nvec3 glowW = vec3(0.); float farK = 1. - smoothstep(22., 60., distance(cameraPosition, vW)); ${color}`);
    s.fragmentShader = s.fragmentShader.includes('#include <emissivemap_fragment>') ? s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += glowW; ${emis}`) : s.fragmentShader;
  }; return m;
}
// ---- jalan: hanya warna jalan utama yang diberi motif; garis, papan, dan bahu tetap bersih ----
const ROAD = {
  town: 'float a = n21(vW.xz * 7.), b = n21(vW.xz * .55); diffuseColor.rgb *= 1. + ((a - .5) * .16 * farK + (b - .5) * .16) * onRoad; vec2 sc = vW.xz * 9., sf = fract(sc) - .5; float sr = h21(floor(sc)); float sp = step(.80, sr) * smoothstep(.16, .08, length(sf - (vec2(fract(sr * 31.), fract(sr * 57.)) - .5) * .6)); diffuseColor.rgb *= 1. + (sr > .9 ? .22 : -.16) * sp * farK * onRoad;',
  volcano: 'float a = n21(vW.xz * 1.1), b = n21(vW.xz * 5.); diffuseColor.rgb *= 1. + ((b - .5) * .30 * farK + (a - .5) * .30) * onRoad; float ck = abs(n21(vW.xz * .85 + n21(vW.xz * 2.1) * .7) - .5); float seam = smoothstep(.012, .003, ck) * smoothstep(.55, .75, n21(vW.xz * .16 + 3.)) * onRoad * farK; diffuseColor.rgb *= 1. - .5 * smoothstep(.030, .008, ck) * onRoad * step(.55, n21(vW.xz * .16 + 3.)); glowW += vec3(1., .30, .03) * seam * (.42 + .16 * sin(uT * 2.2 + vW.x * .5));',
  candy: 'float b = n21(vW.xz * .8); diffuseColor.rgb *= 1. + (b - .5) * .10 * onRoad; vec2 q = vW.xz * 2.3, ic = floor(q); float r = h21(ic); if (r > .72) { float an = r * 47.; vec2 f = fract(q) - .5 - (vec2(h21(ic + 7.), h21(ic + 13.)) - .5) * .5; f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f; float d = length(vec2(max(abs(f.x) - .13, 0.), f.y)); vec3 pc = .55 + .45 * cos(vec3(0., 2.1, 4.2) + r * 60.); diffuseColor.rgb = mix(diffuseColor.rgb, pc, smoothstep(.065, .040, d) * farK * onRoad); }',
};
export function roadSkin(m, theme, C, road = [C.road]) { const cs = [...new Set(road)].map((h) => lin(h)), near = cs.map((c) => `1. - smoothstep(.0, .012, distance(vColor.rgb, vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})))`); return patch(m, 'road-' + theme, { color: `float onRoad = max(${near[0]}, ${near[1] ? `max(${near[1]}, ${near[2] || '0.'})` : '0.'}); if (uQ > .5) { ${ROAD[theme]} }` }); }
// ---- tanah ----
const GROUND = {
  town: 'float a = n21(vW.xz * .32), b = n21(vW.xz * 2.4); float st = smoothstep(.50, .56, a * .7 + b * .3); diffuseColor.rgb *= mix(vec3(.90, .95, .86), vec3(1.05, 1.06, .96), st); float tf = step(.86, h21(floor(vW.xz * 3.2))) * smoothstep(.34, .1, abs(fract(vW.x * 3.2) - .5)) * step(.35, fract(vW.z * 3.2)); diffuseColor.rgb *= 1. - .16 * tf * farK;',
  volcano: 'float a = n21(vW.xz * .4), b = n21(vW.xz * 2.8); diffuseColor.rgb *= .80 + .34 * a + .16 * (b - .5) * farK; float ck = abs(n21(vW.xz * .30 + a * .6) - .5); glowW += vec3(1., .26, .02) * smoothstep(.022, .004, ck) * smoothstep(.45, .7, n21(vW.xz * .07)) * (.65 + .3 * sin(uT * 1.6 + vW.z * .3)); glowW += vec3(.9, .20, .02) * smoothstep(.8, -2.2, vW.y) * .55;',
  candy: 'float a = n21(vW.xz * .28); float st = smoothstep(.45, .55, fract(a * 4.)) * smoothstep(1., .9, fract(a * 4.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.98, .84, .93), st * .30); float sp = step(.955, h21(floor(vW.xz * 6.))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), sp * .55 * farK);',
};
export const groundSkin = (m, theme) => patch(m, 'ground-' + theme, { color: `if (uQ > .5) { ${GROUND[theme]} }` });
// ---- cairan: dua lapis arus dengan tepi bergaya kartun ----
const LIQUID = {
  town: ['#1f9fce', '#4cc6e6', '#e4fbff', 'float f = n21(p * .55 + vec2(uT * .18, uT * .45) + n21(p * .3 - uT * .1) * 1.6); float r = abs(f - .5); vec3 c = mix(cA, cB, smoothstep(.30, .72, f)); c = mix(c, cC, smoothstep(.045, .020, r) * .75); c = mix(c, vec3(1.), step(.985, h21(floor(p * 2.5) + floor(uT * 1.5))) * .6);'],
  volcano: ['#b81f05', '#ff7a12', '#ffe45a', 'float w = n21(p * .22 + vec2(uT * .10, uT * .16)); float f = n21(p * .42 + w * 2.4 + vec2(-uT * .10, uT * .22)); vec3 c = mix(cB, cC, smoothstep(.52, .74, f + .08 * sin(uT * 1.3 + p.x * .3))); c = mix(c, cA, smoothstep(.40, .30, f)); c = mix(c, vec3(.28, .05, .06), smoothstep(.24, .16, f));'],
  candy: ['#5f3018', '#8a4d2a', '#d9a06c', 'float w = n21(p * .20 + uT * .06); float f = sin(p.y * 1.1 + w * 7. - uT * 1.1) * .5 + .5; vec3 c = mix(cA, cB, smoothstep(.25, .75, f)); c = mix(c, cC, smoothstep(.90, .985, f) * (.35 + .5 * n21(p * .7)));'],
};
export function liquidSkin(theme) { const [a, b, c, body] = LIQUID[theme]; const m = new THREE.MeshBasicMaterial({ toneMapped: false }); return patch(m, 'liq-' + theme, { uni: { cA: { value: lin(a) }, cB: { value: lin(b) }, cC: { value: lin(c) } }, head: 'uniform vec3 cA, cB, cC;\n', color: `vec2 p = vW.xz; ${body} diffuseColor.rgb = c;` }); }
// ---- langit: awan kartun bertumpuk (town, candy) atau asap kemerahan (volcano) ----
export function skySkin(m, theme) {
  const K = { town: ['vec3(1.)', 'vec3(.80, .90, .98)', .50, .012, 1], volcano: ['vec3(.42, .19, .27)', 'vec3(.95, .38, .20)', .44, .020, 0], candy: ['vec3(1., .97, .99)', 'vec3(1., .74, .88)', .47, .010, 1] }[theme];
  m.customProgramCacheKey = () => 'sky-' + theme; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, env);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT, uQ; varying vec3 vD;\n' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      if (uQ > .5) { vec3 d = normalize(vD); float y = d.y; if (y > .02) { vec2 p = d.xz / (y + .22) * 2.1 + vec2(uT * ${K[3].toFixed(3)}, 0.); float n = n21(p * 1.1) * .62 + n21(p * 2.7 + 5.) * .27 + n21(p * 6.) * .11; float k = smoothstep(${K[2].toFixed(2)}, ${(K[2] + (K[4] ? .07 : .30)).toFixed(2)}, n) * smoothstep(.02, .14, y) * smoothstep(1., .45, y); float n2 = n21((p + vec2(.10, .16)) * 1.1) * .62 + n21((p + vec2(.10, .16)) * 2.7 + 5.) * .38; diffuseColor.rgb = mix(diffuseColor.rgb, mix(${K[1]}, ${K[0]}, smoothstep(-.05, .10, n - n2 + .03)), k * ${K[4] ? '.92' : '.62'}); }
        ${theme === 'volcano' ? 'diffuseColor.rgb += vec3(.55, .16, .02) * exp(-abs(y) * 14.) * (.55 + .25 * sin(atan(d.x, d.z) * 24. + uT * 1.4));' : ''} }`); };
  return m;
}
// ---- hiasan hidup. h = tinggi titik di atas tanah; ph = fase unik tiap objek; nr = 1 saat pemain dekat ----
const MOVE = {
  still: '', sway: 'float k = max(transformed.y, 0.) * .03; vec2 aw = (iP.xz - uMe.xz) / max(ds, .5) * nr * .06 * max(transformed.y, 0.); transformed.x += sin(uT * 1.5 + ph) * k + aw.x; transformed.z += cos(uT * 1.2 + ph) * k * .6 + aw.y;',
  bob: 'transformed.y += sin(uT * 1.8 + ph) * .12 * step(1.4, transformed.y);',
  jelly: 'float q = sin(uT * (3. + nr * 9.) + ph) * (.05 + .13 * nr); transformed.y *= 1. + q; transformed.xz *= 1. - q * .6;',
  hop: 'float q = abs(sin(uT * (2.2 + nr * 5.) + ph)); transformed.y += q * (.10 + .42 * nr); transformed.xz *= 1. + (1. - q) * .06 * nr;',
  spinZ: 'float an = uT * 1.1 + ph; vec2 v = transformed.xy - vec2(0., 3.5); if (transformed.y > 2.2 && length(v) < 1.6) { v = mat2(cos(an), sin(an), -sin(an), cos(an)) * v; transformed.xy = v + vec2(0., 3.5); }',
  flame: 'transformed.xz *= 1. + .16 * sin(uT * 13. + ph + position.y * 6.); transformed.y += (position.y - 2.4) * .22 * sin(uT * 17. + ph);',
};
const TINT = { flicker: 'if (vL.y > 2.65 && vL.z > .5) glowW += vec3(1., .82, .38) * (.55 + .35 * step(.12, fract(sin(floor(uT * 7.) + floor(vW.x)) * 43758.5)));', chase: 'glowW += vec3(1., .78, .25) * smoothstep(-.2, 1., sin(uT * 6. - vL.x * 2.2 + vL.y * 2.2)) * 1.1;', crystal: 'glowW += vec3(1., .42, .08) * (.25 + .25 * sin(uT * 2. + vW.x + vW.z));', none: '' };
export function alive(m, mode = 'still', tint = 'none') { if (m.userData.alive) return m; m.userData.alive = 1; return patch(m, `alive-${mode}-${tint}-${m.type}`, { vert: `float ph = dot(iP.xz, vec2(1.7, 2.3)), ds = distance(iP.xz, uMe.xz), nr = 1. - smoothstep(4., 11., ds); ${MOVE[mode]}`, color: `diffuseColor.rgb *= mix(.66, 1., smoothstep(-.1, 1.5, vL.y)); ${TINT[tint]}` }); }
