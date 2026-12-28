// Perpustakaan karakter: memuat model sekali, lalu merakit monster + skuter mana pun menjadi satu Racer.
// Dipakai balapan & studio sekarang; pemilihan karakter / garasi nanti cukup memanggil create().
import * as THREE from '../../vendor/three.module.min.js';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { clone as cloneRig } from '../../vendor/SkeletonUtils.js';
import { character } from './roster.js';
import { SCOOTERS } from '../scooters/catalog.js';
import { buildScooter, disposeScooter } from '../scooters/build.js';
import { Racer } from '../racer.js';

export class CharacterLibrary {
  constructor(base = '') { this.base = base; this.cache = new Map(); this.loader = new GLTFLoader(); this.bytes = new Map(); this.onBytes = null; }
  load(path) { if (!this.cache.has(path)) { const p = this.loader.loadAsync(this.base + path, (e) => { this.bytes.set(path, e.loaded); this.onBytes?.([...this.bytes.values()].reduce((a, b) => a + b, 0)); }); p.catch(() => this.cache.delete(path)); this.cache.set(path, p); } return this.cache.get(path); }
  // detail: 'hd' (pemain, studio, garasi) | 'lite' (AI). look: tampilan skuter dari scooters/catalog.js
  async create({ id, look = SCOOTERS[0].look, detail = 'lite' }, motor) {
    const data = character(id), [mesh, anim] = await Promise.all([this.load(data.model[detail]), this.load(data.model[data.animation.source])]), scene = cloneRig(mesh.scene);
    const r = new Racer({ scene, animations: anim.animations.filter((c) => data.animation.clips.includes(c.name)) }, motor, data, { rim: detail === 'hd' }); r.detail = detail; dress(r, look); return r;
  }
}
// Pasang / ganti skuter pada pembalap mana pun: mesh komponen masuk ke simpul bernama sama di rig monster.
const SLOTS = ['Scooter', 'SteerMount', 'Steer', 'Brake', 'WheelFront', 'WheelRear'];
export function dress(racer, look) {
  const key = JSON.stringify(look); if (racer.lookKey === key) return; racer.lookKey = key; racer.look = look;
  const old = racer.rideMeshes || [], src = {}, ride = buildScooter(look, racer.detail === 'hd' ? 1 : .4); for (const m of old) m.removeFromParent(); disposeScooter(old); racer.rideMeshes = [];
  ride.traverse((o) => { src[o.name] = o; }); for (const k of [...SLOTS, 'Frame']) for (const c of [...src[k].children]) if (c.isMesh) { racer.n[k === 'Frame' ? 'Scooter' : k].add(c); racer.rideMeshes.push(c); } racer.sh = undefined;
}
