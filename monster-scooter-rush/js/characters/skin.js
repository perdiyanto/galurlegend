// Kulit hidup tiap monster: tepi terang khas kartun + satu ciri bahan (lendir basah, bara, salju berkilau, batu, listrik, bayangan).
// Semua dihitung di shader material yang sudah ada, jadi tidak menambah draw call atau tekstur.
import { clock } from '../vfx/shells.js';
const N3 = 'float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\nfloat n31(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }\n';
// vB = posisi pose dasar (tidak ikut bergerak), jadi pola menempel di kulit
const KIND = {
  blobby: ['float w = n31(vB * 9.0 + vec3(0., -uT * .35, 0.)); diffuseColor.rgb *= .95 + .12 * w; rough = mix(.30, .16, w);', 'vec3 hv = normalize(vec3(.35, .8, .5)); float sp = pow(saturate(dot(reflect(-normalize(vViewPosition), normal), hv)), 26.0); glowC += vec3(.62, 1., .88) * smoothstep(.35, .6, sp) * .42;'],
  flamo: ['float w = n31(vec3(vB.x * 11., vB.y * 9. - uT * 2.6, vB.z * 11.)); float up = smoothstep(1.02, 1.42, vB.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .72, .16), up * w * .5);', 'glowC += vec3(1., .36, .04) * (up * (.22 + .5 * w) + .05 * (1. - up));'],
  frosty: ['float w = n31(vB * 26.0); diffuseColor.rgb *= .94 + .10 * w;', 'float g = h31(floor(vB * 95.0)); float tw = smoothstep(.978, 1., g) * smoothstep(.2, 1., sin(uT * 2.2 + g * 900.) * .5 + .5); glowC += vec3(.9, .97, 1.) * tw * .75;'],
  rocky: ['float w = n31(vB * 15.0) * .6 + n31(vB * 41.0) * .4; diffuseColor.rgb *= .76 + .44 * w; float ck = smoothstep(.035, .0, abs(n31(vB * 7.0 + 4.) - .5)); diffuseColor.rgb *= 1. - .38 * ck; rough = .98;', 'glowC += vec3(0.);'],
  zappy: ['float w = n31(vec3(vB.xy * 13., vB.z * 13. + uT * 3.)); diffuseColor.rgb *= .97 + .06 * w;', 'float arc = smoothstep(.030, .0, abs(n31(vB * 8.5 + vec3(0., uT * 1.7, uT * .6)) - .5)) * smoothstep(.55, .9, sin(uT * 3.1) * .5 + .5); glowC += vec3(1., .95, .55) * arc * .55 + vec3(1., .8, .1) * smoothstep(1.25, 1.5, vB.y) * (.25 + .25 * sin(uT * 9.));'],
  shadow: ['float w = n31(vec3(vB.x * 8., vB.y * 7. + uT * .55, vB.z * 8.)); diffuseColor.rgb *= .80 + .45 * w;', 'glowC += vec3(.36, .16, .85) * smoothstep(.58, .82, w) * .32;'],
};
export function skinFx(m, data, rim) {
  if (m.userData.skin === data.id) return; m.userData.skin = data.id; const { rim: C, rimPower } = data.materials, [base, live] = rim ? KIND[data.id] : ['float w = 0.; float up = smoothstep(1.02, 1.42, vB.y);', data.id === 'flamo' ? 'glowC += vec3(1., .36, .04) * up * (.35 + .12 * sin(uT * 9. + vB.x * 20.));' : ''];
  m.customProgramCacheKey = () => 'skin-' + data.id + (rim ? 1 : 0);
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vB;\n' + (rim ? N3 : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat rough = roughness; ${base}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = rough;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nvec3 glowC = vec3(0.); float ndv = saturate(dot(normalize(vViewPosition), normal)); ${live}\nfloat rimK = pow(1.0 - ndv, 3.0) + .55 * smoothstep(.62, .78, 1.0 - ndv) * saturate(normal.y * .7 + .5);\ntotalEmissiveRadiance += glowC + vec3(${C.map((x) => x.toFixed(3))}) * rimK * ${(rimPower * (rim ? 1 : .8)).toFixed(3)};`);
  };
}
