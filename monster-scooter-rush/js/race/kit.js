// Bahan bersama untuk menggambar map: geometri gabungan berwarna, instance, dan tekstur kanvas.
import * as THREE from '../../vendor/three.module.min.js';
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const mat = (color, roughness = .9, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
export const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o });
export const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
export const geo = (pos, idx, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (idx) g.setIndex(idx); g.computeVertexNormals(); return g; };
export const lathe = (p, k = 10) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), k);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), ball = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b), tube = (a, b, h, k = 8) => new THREE.CylinderGeometry(a, b, h, k), ring = (r, t, a = 6, b = 14, arc) => new THREE.TorusGeometry(r, t, a, b, arc), cone = (r, h, k = 8) => new THREE.ConeGeometry(r, h, k), rock = (r, d = 0) => new THREE.DodecahedronGeometry(r, d);
// bagian: [geometri, warna, [x, y, z], [rx, ry, rz], skala] -> satu geometri (satu draw call)
export function paint(parts) {
  const P = [], N = [], C = []; for (const [g0, color, p = [0, 0, 0], r = [0, 0, 0], s = 1] of parts) { const g = (g0.index ? g0.toNonIndexed() : g0.clone()), k = typeof s === 'number' ? [s, s, s] : s; g.applyMatrix4(_m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...k))); _c.set(color); const n = g.attributes.position.count; for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.normal.array) N.push(v); for (let i = 0; i < n; i++) C.push(_c.r, _c.g, _c.b); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
// daftar: [x, y, z, putar, skala, warna]
export function inst(G, g, m, list, f) { if (!list.length) return null; const o = new THREE.Object3D(), k = new THREE.InstancedMesh(g, m, list.length); list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(0, p[3] || 0, 0); o.scale.setScalar(p[4] || 1); f?.(o, p, i); o.updateMatrix(); k.setMatrixAt(i, o.matrix); if (p[5]) k.setColorAt(i, _c.set(p[5])); }); k.receiveShadow = true; k.computeBoundingSphere(); G.add(k); return k; }
export const tex = (wd, ht, f) => { const c = document.createElement('canvas'); c.width = wd; c.height = ht; f(c.getContext('2d'), wd, ht); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export function dispose(root) { root.traverse((o) => { if (!o.isMesh) return; o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); } }); }
