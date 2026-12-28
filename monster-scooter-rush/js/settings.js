// Setelan grafis, kontrol, dan permainan (audio diurus AudioManager). Disimpan di perangkat, divalidasi saat dimuat.
const KEY = 'msr-setelan', num = (def, lo, hi) => ({ def, ok: (v) => Number.isFinite(v) && v >= lo && v <= hi, lo, hi }), one = (def, ...of) => ({ def, ok: (v) => of.includes(v), of });
const RAM = globalThis.navigator?.deviceMemory || 8; // HP kecil mulai dari grafik ringan; pemain tetap bisa mengubahnya
export const FIELDS = { quality: one(RAM <= 3 ? 'low' : RAM <= 4 ? 'medium' : 'high', 'low', 'medium', 'high'), fps: one(60, 60, 30), size: num(1, .8, 1.2), lift: num(0, 0, 1), inset: num(0, 0, 1), swap: one(false, true, false), steer: num(1, .6, 1.4), camSense: num(1, .5, 1.5), camDist: num(1, .8, 1.4), vibrate: one(true, true, false) };
// dens/max: kepadatan & batas partikel; detail: 0 tanpa hiasan bergerak tambahan, 1 sebagian, 2 lengkap
export const QUALITY = { low: { ratio: 1, shadow: 0, lod: 7, dens: .4, max: 150, detail: 0 }, medium: { ratio: 1.5, shadow: 1024, lod: 12, dens: .7, max: 280, detail: 1 }, high: { ratio: 2, shadow: 1536, lod: 16, dens: 1, max: 460, detail: 2 } };
const store = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
class Settings {
  constructor(st = store()) { this.st = st; this.subs = []; let d = null; try { d = JSON.parse(st.getItem(KEY)); } catch {} for (const k in FIELDS) this[k] = d && typeof d === 'object' && FIELDS[k].ok(d[k]) ? d[k] : FIELDS[k].def; }
  set(k, v) { if (!FIELDS[k]?.ok(v) || this[k] === v) return; this[k] = v; this.save(); for (const f of this.subs) f(k); }
  reset(keys) { for (const k of keys) this.set(k, FIELDS[k].def); }
  save() { try { this.st.setItem(KEY, JSON.stringify(Object.fromEntries(Object.keys(FIELDS).map((k) => [k, this[k]])))); return true; } catch { return false; } }
  watch(f) { this.subs.push(f); f(null); }
}
export { Settings };
export const settings = new Settings();
export const buzz = (ms) => { if (settings.vibrate) try { navigator.vibrate?.(ms); } catch {} };
