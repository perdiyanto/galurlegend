// Audio Manager: satu-satunya pintu suara game. Memuat berkas, mencampur per kategori, membatasi jumlah suara,
// memudarkan musik, dan menempatkan suara di sekitar kamera (2D atau 3D).
import { rule, MUSIC, LIMIT, VOLUMES } from './catalog.js';
const BASE = new URL('../../audio/', import.meta.url), KEY = 'msr-audio', now = () => performance.now() / 1000, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
const curve = (v) => v * v; // telinga menangkap keras secara logaritmik

class AudioManager {
  ctx = null; bus = {}; buffers = new Map(); loading = new Map(); manifest = null; shots = []; loops = new Set(); last = new Map(); track = null; want = null; listener = { x: 0, z: 0, rx: 1, rz: 0 }; count = {}; played = 0; dropped = 0; hidden = false; ducked = 1; queue = []; busy = 0;
  constructor() { this.load(); }
  // ---- pengaturan ----
  load() { let d = {}; try { d = JSON.parse(store.get(KEY)) || {}; } catch {} this.volume = Object.fromEntries(VOLUMES.map(([k, , def]) => [k, Number.isFinite(d[k]) ? clamp(d[k], 0, 1) : def])); this.muted = typeof d.mute === 'boolean' ? d.mute : store.get('msr-senyap') === '1'; }
  save() { return store.set(KEY, JSON.stringify({ ...this.volume, mute: this.muted })); }
  setVolume(k, v) { this.volume[k] = clamp(v, 0, 1); this.mix(); return this.save(); }
  mute(on) { this.muted = on; this.mix(); this.wake(); return this.save(); }
  resetSettings() { for (const [k, , v] of VOLUMES) this.volume[k] = v; this.muted = false; this.mix(); this.wake(); return this.save(); }
  mix() { if (!this.ctx) return; const t = this.ctx.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, t, .03); set(this.bus.master, this.muted ? 0 : curve(this.volume.master)); for (const k of ['music', 'sfx', 'voice', 'env']) set(this.bus[k], curve(this.volume[k])); }
  // ---- mesin ----
  get ready() { return this.ctx?.state === 'running'; }
  boot() { // dipanggil sekali setelah game siap; suara baru terdengar sesudah sentuhan pertama (aturan peramban)
    if (this.ctx) return; const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { this.ctx = new A({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.ctx, comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; comp.connect(c.destination);
    const G = (to, v = 1) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }; this.bus.master = G(comp, 0); for (const k of ['music', 'sfx', 'voice', 'env']) this.bus[k] = G(this.bus.master); this.bus.duck = G(this.bus.music); this.bus.world = G(this.bus.env); this.mix();
    for (const t of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(t, () => this.wake(), { passive: true, capture: true });
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; this.wake(); });
    this.manifestReady = fetch(new URL('manifest.json', BASE)).then((r) => r.json()).then((m) => { this.manifest = m; this.preload((id) => /^SFX\/(UI|Scooter)\//.test(id)); this.preload((id) => id.startsWith('SFX/') && !id.includes('/Environment/')); if (this.want) this.music(this.want.name, { fade: this.want.fade, restart: true }); }).catch(() => { this.manifest = {}; });
  }
  wake() { const c = this.ctx; if (!c) return; if (this.hidden || this.muted) { if (c.state === 'running') c.suspend().catch(() => {}); } else if (c.state !== 'running') c.resume().catch(() => {}); }
  // ---- pemuatan: enam berkas sekaligus, yang mendesak didahulukan ----
  preload(test) { for (const id of Object.keys(this.manifest)) if (test(id)) this.fetch(id).catch(() => {}); }
  fetch(id, urgent = false) {
    if (this.buffers.has(id)) return Promise.resolve(this.buffers.get(id)); if (this.loading.has(id)) { const i = urgent ? this.queue.findIndex((q) => q.id === id) : -1; if (i > 0) this.queue.unshift(...this.queue.splice(i, 1)); return this.loading.get(id); }
    if (!this.manifest?.[id]) return Promise.reject(new Error('Audio tidak ada: ' + id)); const p = new Promise((ok, no) => this.queue[urgent ? 'unshift' : 'push']({ id, ok, no })); this.loading.set(id, p); p.catch(() => {}); this.pump(); return p;
  }
  pump() { while (this.busy < 6 && this.queue.length) { const { id, ok, no } = this.queue.shift(); this.busy++; fetch(new URL(id + '.mp3', BASE)).then((r) => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }).then((b) => this.ctx.decodeAudioData(b)).then((b) => { this.buffers.set(id, b); ok(b); }, no).finally(() => { this.loading.delete(id); this.busy--; this.pump(); }); } }
  // ---- posisi 3D sederhana: jarak -> keras, arah -> kiri/kanan ----
  listen(cam) { const e = cam.matrixWorld.elements; this.listener = { x: e[12], z: e[14], rx: e[0], rz: e[2] }; }
  place(at, ref = 9) { const L = this.listener, dx = at.x - L.x, dz = at.z - L.z, d = Math.max(0, Math.hypot(dx, dz) - 4); return { g: 1 / (1 + (d / ref) ** 2), pan: d < .5 ? 0 : clamp((dx * L.rx + dz * L.rz) / (d + 4), -1, 1) * .8 }; }
  // ---- efek sekali putar. o: { at: {x, z} = 3D, vol, rate, pan, delay }. null bila tidak diputar ----
  play(name, o = {}) {
    const R = rule(name); let id = 'SFX/' + name; if (R.n) id += '_' + (1 + Math.floor(Math.random() * R.n)); this.played++; this.count[name] = (this.count[name] || 0) + 1;
    if (this.muted || !this.ready || !this.manifest) return null; const t = now(), w = o.at ? this.place(o.at, R.ref) : { g: 1, pan: o.pan || 0 }, vol = R.vol * w.g * (o.vol ?? 1); if (vol < .02 || t - (this.last.get(name) ?? -9) < R.gap) return null;
    const b = this.buffers.get(id); if (!b) { this.fetch(id, true).catch(() => {}); return null; }
    this.shots = this.shots.filter((s) => s.end > t); const room = (list, cap) => { if (list.length < cap) return true; const v = list.reduce((a, s) => (s.prio < a.prio || (s.prio === a.prio && s.vol < a.vol) ? s : a)); if (v.prio > R.prio || (v.prio === R.prio && v.vol > vol)) return false; this.cut(v); return true; }; // yang paling tidak penting mengalah
    if (!room(this.shots.filter((s) => s.name === name), R.max) || !room(this.shots.filter((s) => s.bus === R.bus), LIMIT[R.bus] ?? LIMIT.total) || !room(this.shots, LIMIT.total)) { this.dropped++; return null; }
    this.last.set(name, t); const rate = (o.rate ?? 1) * (1 + (Math.random() * 2 - 1) * (R.vary || 0)), v = this.voice(b, this.bus[R.bus === 'env' ? 'world' : R.bus], vol, w.pan, rate); v.src.start(this.ctx.currentTime + (o.delay || 0)); const s = { ...v, name, bus: R.bus, prio: R.prio, vol, end: t + (o.delay || 0) + b.duration / rate }; this.shots.push(s); return s;
  }
  voice(b, out, vol, pan, rate) { const c = this.ctx, src = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); src.buffer = b; src.playbackRate.value = rate; g.gain.value = vol; src.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); src.onended = () => { g.disconnect(); p?.disconnect(); }; return { src, g, p }; }
  cut(s, fade = .04) { const t = this.ctx.currentTime; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, fade / 3); try { s.src.stop(t + fade * 1.5); } catch {} s.end = 0; this.shots = this.shots.filter((x) => x !== s); }
  stop(name) { for (const s of this.shots.filter((x) => x.name === name)) this.cut(s); }
  // ---- suara berulang: pegangan { set({vol, rate, at, pan}), stop(pudar) } ----
  loop(name, o = {}) {
    const R = rule(name), id = 'SFX/' + name, me = this, h = { name, node: null, dead: false, vol: o.vol ?? 0, rate: o.rate ?? 1, pan: 0, g: 1,
      set({ vol, rate, at, pan }) { if (vol !== undefined) h.vol = vol; if (rate !== undefined) h.rate = rate; if (at) { const w = me.place(at, R.ref); h.g = w.g; h.pan = w.pan; } else if (pan !== undefined) h.pan = pan; if (!h.node && h.vol * h.g > .01) h.start(); if (h.node && (!h.sent || Math.abs(h.sent[0] - h.vol * h.g) > .008 || Math.abs(h.sent[1] - h.rate) > .008 || Math.abs(h.sent[2] - h.pan) > .03 || (!(h.vol * h.g) && h.sent[0]))) { h.sent = [h.vol * h.g, h.rate, h.pan]; const t = me.ctx.currentTime; h.node.g.gain.setTargetAtTime(h.vol * h.g * R.vol, t, .05); h.node.src.playbackRate.setTargetAtTime(h.rate, t, .06); h.node.p?.pan.setTargetAtTime(h.pan, t, .06); } return h; },
      start() { if (h.dead || h.node || !me.ctx || !me.manifest) return; const b = me.buffers.get(id); if (!b) { me.fetch(id, true).catch(() => {}); return; } h.node = me.voice(b, me.bus[R.bus === 'env' ? 'world' : R.bus], 0, h.pan, h.rate); me.cycle(h.node.src, id); },
      stop(fade = .25) { h.dead = true; me.loops.delete(h); if (h.node) { const t = me.ctx.currentTime; h.node.g.gain.cancelScheduledValues(t); h.node.g.gain.setTargetAtTime(0, t, fade / 3); try { h.node.src.stop(t + fade * 1.5); } catch {} h.node = null; } } };
    this.loops.add(h); return h.set({ at: o.at });
  }
  cycle(src, id, from = null) { const L = this.manifest[id].loop; if (L) { src.loop = true; src.loopStart = L[0]; src.loopEnd = L[1]; src.start(0, from ?? L[0] + Math.random() * (L[1] - L[0])); } else src.start(0); }
  // ---- musik: selalu satu lagu, berpindah dengan pudar silang ----
  music(name, { fade = 1.2, restart = false } = {}) {
    if (this.want?.name === name && !restart && (this.track || !this.ready)) return; const my = this.want = { name, fade }; if (!name) { this.fadeOut(fade); return; } if (!this.ctx || !this.manifest) return;
    const M = MUSIC[name], id = 'Music/' + M.file; this.fetch(id, true).then((b) => {
      if (this.want !== my) return; this.fadeOut(fade); const v = this.voice(b, this.bus.duck, 0, 0, 1), t = this.ctx.currentTime; v.g.gain.setValueAtTime(.0001, t); v.g.gain.linearRampToValueAtTime(M.vol, t + Math.max(.03, M.once ? .03 : fade)); this.cycle(v.src, id, M.once ? null : this.manifest[id].loop[0]); this.track = { name, ...v };
      if (M.once) v.src.addEventListener('ended', () => { if (this.track?.src === v.src) this.track = null; }); for (const k of [...this.buffers.keys()].filter((k) => k.startsWith('Music/') && k !== id).slice(0, -1)) this.buffers.delete(k); // simpan lagu ini, satu sebelumnya, dan yang sedang disiapkan di memori
    }).catch(() => {});
  }
  fadeOut(fade) { const o = this.track; this.track = null; if (!o) return; const t = this.ctx.currentTime, g = o.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(.0001, t + fade); try { o.src.stop(t + fade + .05); } catch {} }
  prepare(name) { if (this.manifest) this.fetch('Music/' + MUSIC[name].file).catch(() => {}); }
  duck(v, sec = .3) { this.ducked = v; if (this.ctx) this.bus.duck.gain.setTargetAtTime(v, this.ctx.currentTime, sec / 3); } // turunkan musik (jeda)
  // jeda permainan: semua efek berhenti, musik mengecil
  hold(on) { this.duck(on ? .25 : 1); if (on) { for (const s of [...this.shots]) if (s.bus !== 'music') this.cut(s, .08); for (const h of this.loops) if (h.node) { h.sent = null; h.node.g.gain.setTargetAtTime(0, this.ctx.currentTime, .04); } } if (this.ctx) this.bus.world.gain.setTargetAtTime(on ? .3 : 1, this.ctx.currentTime, .1); }
  clearScene() { for (const s of [...this.shots]) if (rule(s.name).bus !== 'sfx' || !/^(UI|Racing)\//.test(s.name)) this.cut(s, .15); for (const h of [...this.loops]) h.stop(.3); } // ganti layar: tidak ada suara tertinggal
  get active() { const t = now(); return { shots: this.shots.filter((s) => s.end > t).length, loops: [...this.loops].filter((h) => h.node).length, music: this.track?.name ?? null }; }
}
export const audio = new AudioManager();
