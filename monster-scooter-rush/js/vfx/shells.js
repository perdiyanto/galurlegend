// Selubung tembus pandang dengan tepi menyala (perisai, lendir raksasa, kobaran, kubah gelap). Satu shader kecil, tanpa lampu.
import * as THREE from '../../vendor/three.module.min.js';
export const clock = { value: 0 }; // dipakai bersama semua material hidup; diisi sekali per frame
export function shell(color, edge, { core = .16, rim = .85, power = 2.2, wob = 0, freq = 6, speed = 4, band = 0, rise = 0, back = false } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: back ? THREE.BackSide : THREE.FrontSide, toneMapped: false,
    uniforms: { uT: clock, cA: { value: new THREE.Color(color) }, cB: { value: new THREE.Color(edge) }, k: { value: new THREE.Vector4(core, rim, power, band) }, w: { value: new THREE.Vector4(wob, freq, speed, rise) }, opacity: { value: 1 } },
    vertexShader: 'uniform float uT; uniform vec4 w; varying vec3 vN, vV, vP; void main(){ vec3 p = position; p += normal * w.x * sin(p.y * w.y - uT * w.z) * cos(p.x * w.y + uT * w.z * .7); vP = position; vec4 c = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-c.xyz); gl_Position = projectionMatrix * c; }',
    fragmentShader: 'uniform float uT, opacity; uniform vec3 cA, cB; uniform vec4 k, w; varying vec3 vN, vV, vP; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), k.z); float b = k.w * smoothstep(.55, .95, sin(vP.y * 9.0 - uT * w.z * 1.6 + sin(atan(vP.x, vP.z) * 5.0) * 1.2)); float a = k.x + f * k.y + b; a *= 1.0 - w.w * smoothstep(.35, 1.9, vP.y); gl_FragColor = vec4(mix(cA, cB, clamp(f + b, 0.0, 1.0)), clamp(a, 0.0, .96) * opacity);\n#include <colorspace_fragment>\n}' });
}
