// Menyatukan aturan balapan (race.js) dengan model, kamera, efek, dan HUD.
import * as THREE from '../../vendor/three.module.min.js';
import { World } from '../world.js';
import { TrackLine } from './trackline.js';
import { RACE_TUNE } from './circuit.js';
import { Hazards } from './hazards.js';
import { dispose, glow } from './kit.js';
import { map } from '../maps/index.js';
import { Race, ROSTER, roster, fmt } from './race.js';
import { createAbilityFx } from '../abilities/fx.js';
import { EFFECTS, ENERGY } from '../abilities/config.js';
import { GLYPH } from '../abilities/icons.js';
import { audio } from '../audio/manager.js';
import { createRaceAudio, scooterEvents } from '../audio/race.js';
import { ITEMS, ITEM_IDS, ORB } from '../items/config.js';
import { ICONS } from '../items/icons.js';
import { createItemFx } from '../items/fx.js';
import { buildScenery } from './scenery.js';
import { dress } from '../characters/library.js';
import { scooter } from '../scooters/catalog.js';
import { settings, buzz } from '../settings.js';

const $ = (s) => document.querySelector(s), set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
// heroFor(id): model detail untuk monster yang dipakai pemain
export async function createRaceMode({ scene, player, heroFor, library, rig, sprites, ride, trail, blob, onFinish = () => {}, onResult = () => {}, onOrder = () => {}, mapId, level = 'normal', onTheme = () => {} }) {
  const sound = createRaceAudio(); let paused = false, solo = false, line, world, race, scenery, blobs, fx, ifx, me, def, hero = player, views = []; const lite = new Map();
  // rakit satu map: lintasan, dunia fisika, rintangan, aturan balapan, pemandangan. Yang lama dibuang dari GPU
  function construct(d, racers) {
    if (scenery) { for (const r of lite.values()) scenery.group.remove(r.root); for (const q of fx.decoys) q.r.root.removeFromParent(); scene.remove(scenery.group); dispose(scenery.group); }
    def = d; line = new TrackLine(d); world = new World({ terrain: (x, z, y) => line.height(x, z, undefined, y), fence: line.fence, surfaces: line.surfaces(), cones: line.cones() }); const hazards = new Hazards(line, world, d);
    race = new Race({ line, world, racers, tune: RACE_TUNE, hazards, level }); scenery = buildScenery(line, world, { roster: ROSTER, hazards }); scene.add(scenery.group); me = race.player; blobs = race.entries.map(() => blob(scenery.group, true)); fx = createAbilityFx({ group: scenery.group, library, line, world, rig, sprites }); ifx = createItemFx({ group: scenery.group, items: race.items, fx, rig, world }); beam.removeFromParent(); scene.add(beam); ride.theme = d.id; onTheme(scenery.theme);
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.75, .95, 7, 18, 1, true), glow('#fff2a8', { transparent: true, opacity: 0, side: 2, depthWrite: false })); beam.visible = false;
  async function buildViews() {
    const out = await Promise.all(race.entries.map(async (e, i) => { if (!e.ai) return { e, r: hero, b: null }; const key = e.id + e.scooter; if (!lite.has(key)) { const r = await library.create({ id: e.id, look: scooter(e.scooter).look }, e.motor); r.root.visible = false; lite.set(key, r); } if (lite.get(key).root.parent !== scenery.group) scenery.group.add(lite.get(key).root); return { e, r: lite.get(key), b: blobs[i] }; }));
    for (const r of lite.values()) r.root.visible = false; blobs.forEach((b, i) => { if (!race.entries[i]?.ai) b.update(scenery.group.position, 0, true, 0); }); views = out; for (const v of views) { v.r.motor = v.e.motor; v.r.root.visible = true; } views.forEach((v, i) => { v.r.act.Idle.time = i * .61; });
  }
  construct(map(mapId), ROSTER); await buildViews(); await fx.load();
  const cam = rig.cam, tmp = new THREE.Vector3(); let hud = makeHud(line, race), t = 0, active = false, msgT = 0, splash = 0;

  const HIT = { bonk: ['#ffe27a', '#ffffff'], hole: ['#a59bbd', '#6b5a86'], wet: ['#a6ecff', '#ffffff'], lava: ['#ff7a2c', '#ffd34f'], smash: ['#ff6a4d', '#fff3d9', '#ffd34f'], stick: ['#7a4326', '#a8643c'], bounce: ['#ffb3d1', '#ffffff'] };
  const HSHAPE = { bonk: 'star', hole: 'puff', wet: 'drop', lava: 'flame', smash: 'shard', stick: 'drop', bounce: 'bubble' };
  // reaksi tubuh & wajah: siapa terkena, siapa yang senang
  const actor = (e) => views.find((v) => v.e === e)?.r.acting, act = (e) => { if (e.type === 'hit' || (e.type === 'hazard' && e.effect !== 'wet') || e.type === 'smash') actor(e.e)?.react(e.type === 'smash' ? .5 : 1); if (e.type === 'hit') actor(e.by || e.from)?.cheer(1.2); if (['pad', 'bounce', 'itemGot', 'lap', 'finish'].includes(e.type)) actor(e.e)?.cheer(1.1); if (e.type === 'itemUse' && e.id === 'nitro') actor(e.e)?.cheer(2); if (e.type === 'bump') { actor(e.a)?.react(.4); actor(e.b)?.react(.4); } };
  const say = (txt, sec, cls = '') => { const m = $('#msg'); m.textContent = txt; m.className = 'race ' + cls; void m.offsetWidth; m.classList.add('show'); msgT = sec; };
  const cast = (id, ride) => { const all = roster(id, ride); return solo ? all.filter((r) => !r.ai) : all; };
  // Lawan Waktu: hanya pemain di lintasan, tanpa Monster Orb
  async function setSolo(on) { if (busy) await busy; if (on === solo || race.phase !== 'wait') return; solo = on; ask++; race.setRacers(cast(me.id, me.ride)); me = race.player; await buildViews(); hud = makeHud(line, race); if (active) idle(); hero.root.visible = active; }
  // pasang monster + skuter pemain (dari Garasi atau kartu mulai); Blobby menempati kursi AI monster itu
  let ask = 0;
  async function equip({ id, look, stats }) {
    if (race.phase !== 'wait') return; const my = ++ask, r = await heroFor(id); if (my !== ask || race.phase !== 'wait') return; dress(r, look);
    if (r === hero && JSON.stringify(stats) === JSON.stringify(me.ride)) return;
    hero.root.visible = false; hero.mood = null; hero.sizeTo = hero.size = 1; hero.cast = null; hero = r; race.setRacers(cast(id, stats)); me = race.player; await buildViews(); hero.play(null); hud = makeHud(line, race); if (active) idle(); hero.root.visible = active;
  }
  // ganti map: hanya saat menunggu, monster & skuter pemain tetap
  let busy = null; async function setMap(id) {
    if (busy) await busy; if (id === def.id || race.phase !== 'wait') return; ask++;
    busy = (async () => { const ride = me.ride, hid = me.id; construct(map(id), ROSTER); race.setRacers(cast(hid, ride)); me = race.player; scenery.group.visible = active; await buildViews(); await fx.load(); hud = makeHud(line, race); if (active) idle(); hero.root.visible = active; })(); try { await busy; } finally { busy = null; }
  }
  let paid = 0; const pay = () => { if (!paid) { paid = 1; onFinish({ solo, map: def.id, place: me.place, dnf: me.dnf, time: me.finished ? me.time : null, laps: [...me.laps], items: me.item.used, id: me.id, order: race.order.map((e) => e.id) }); } };
  function begin() { if (busy) return; ask++; paid = 0; trail.clear(); race.seed = 1 + Math.floor(Math.random() * 1e6); race.start(); lined = false; fx.clear(); ifx.clear(); pause(false); sound.begin(def.id, line); scenery.reset(); for (const v of views) { v.r.motor = v.e.motor; v.r.pitch = 0; } hud.result(false); $('#msg').className = 'race'; document.body.dataset.phase = 'intro'; document.body.classList.toggle('solo', solo); rig.free = true; splash = 0; beam.visible = false; }
  function pause(on) { on = on && race.phase !== 'wait' && race.phase !== 'over' && !me.finished; if (on === paused) return; paused = on; $('#pausebox').hidden = !on; document.body.classList.toggle('paused', on); audio.hold(on); if (on) $('#resume').focus({ preventScroll: true }); }
  function idle() { pause(false); sound.preview(def.id, line); beam.visible = false; race.reset(); fx.clear(); ifx.clear(); $('#blind').classList.remove('show'); rig.big = 1; race.phase = 'wait'; hud.result(false); $('#msg').className = 'race'; document.body.dataset.phase = 'wait'; rig.free = true; lineup(); }
  // panggung menu: keenam monster berjajar di depan garis start, pemain di tengah depan
  let lined = false; const SPOTS = [[-1.3, -1.45], [-1.3, 1.45], [-2.7, -2.6], [-2.9, .05], [-2.7, 2.6]];
  function lineup() { let k = 0; lined = true; for (const e of race.entries) { const [ds, lat] = e.ai ? SPOTS[k++] : [0, 0], p = line.sample(ds - 1, lat); e.motor.reset(p.x, p.z, p.heading - lat * .1); world.fence(e.motor, () => {}); } for (const v of views) v.r.motor = v.e.motor; }

  function step(dt, inp) {
    t += dt; race.update(dt, inp);
    for (const e of race.events.splice(0)) {
      fx.event(e, me); ifx.event(e, me); sound.event(e, me, race);
      if (e.e === me && ['hit', 'hazard', 'bounce', 'pad'].includes(e.type)) buzz(e.type === 'pad' ? 20 : 45);
      act(e); if (e.type === 'itemGot' && e.e === me) say(ITEMS[e.id].name + '!', .9, 'small');
      if (e.type === 'ability' && e.kind === 'ultimate' && e.e === me) say(e.name + '!', 1.1, 'ult');
      else if (e.type === 'hit' && e.e === me) say(EFFECTS[e.effect].label, .8, 'small');
      else if (e.type === 'block' && e.e === me) say('Tertahan!', .7, 'small'); else if (e.type === 'decoy' && e.e === me) say('Lawan terkecoh!', .7, 'small');
      if (e.type === 'count') { if (e.n === 3) { document.body.dataset.phase = 'race'; rig.world = world; rig.snap(me.motor); } say(String(e.n), .95, 'count'); }
      else if (e.type === 'go') say('GO!', 1, 'count go');
      else if (e.type === 'lap' && e.e === me) say(e.lap === race.R.laps ? 'Lap terakhir!' : `Lap ${e.lap}`, 1.6);
      else if (e.type === 'respawn') { if (e.why === 'fall') { const lava = def.id === 'volcano', C = lava ? ['#ff7a2c', '#ffd34f', '#fff0a0'] : def.id === 'candy' ? ['#7a4326', '#b9804f'] : ['#a6ecff', '#ffffff', '#5cc4e8']; sprites.emit(e.from.x, def.water + .2, e.from.z, 16, C, { shape: lava ? 'flame' : 'drop', r: .2, speed: 2.6, up: 5, g: 10, life: 1 }); sprites.wave(e.from.x, def.water + .1, e.from.z, 2, C[1], .7); } if (e.e === me) { say(e.why === 'cut' ? 'Jalur terpotong, kembali ke checkpoint' : 'Kembali ke checkpoint', 1.4, 'small'); rig.world = world; rig.snap(me.motor); } }
      else if (e.type === 'pad') { const m = e.e.motor; if (e.e === me) rig.kick += 9; fx.emit(m.x, m.y + .2, m.z, 10, ['#45f0ff', '#ffffff', '#ffd34f'], { shape: ['spark', 'star'], r: .12, speed: 2.4, up: 1.8, g: 4, spin: 6 }); fx.emit(m.x, m.y + .3, m.z, 8, ['#9ff8ff'], { shape: 'line', streak: 7, r: .06, speed: .8, up: .3, life: .35, add: .5, vx: -Math.sin(m.heading) * 4, vz: -Math.cos(m.heading) * 4 }); fx.wave(m.x, m.y, m.z, 1.4, '#45f0ff', .4); }
      else if (e.type === 'bump') { const a = e.a.motor, b = e.b.motor, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; ride.stars(x, a.y + .7, z, 5, .85); ride.puff(x, a.y, z, 3); if (e.a === me || e.b === me) rig.shake = Math.max(rig.shake, .035); }
      else if (e.type === 'cut' && e.e === me) say(line.branches[e.b].def.name + '!', 1, 'small');
      else if (['hazard', 'smash', 'stick', 'bounce'].includes(e.type)) { const m = e.e.motor, col = HIT[e.type === 'hazard' ? e.effect : e.type] || HIT.bonk; fx.emit(e.h.kind === 'break' ? e.h.x : m.x, m.y + .4, e.h.kind === 'break' ? e.h.z : m.z, 10, col, { shape: HSHAPE[e.type === 'hazard' ? e.effect : e.type] || 'star', r: .14, speed: 3, up: 2.6, g: 8, spin: 8, life: .8 }); if (e.type !== 'stick') ride.stars(m.x, m.y + .7, m.z, 4); if (e.e === me && e.type === 'stick') say(e.h.label || 'Lengket!', .7, 'small'); if (e.e === me && e.type !== 'stick') rig.shake = .08; }
      else if (e.type === 'finish' && e.e === me) { pay(); buzz(120); say(solo ? 'Selesai!' : me.place === 1 ? 'Juara 1!' : `Finis ke-${me.place}`, 2.2); rig.finish?.(); { const m = me.motor; for (const h of [.6, 1.5]) fx.emit(m.x, m.y + h, m.z, 16, ['#ffd34f', '#ff5a3c', '#7df0cf', '#b98af0', '#ffffff'], { shape: ['star', 'candy', 'dot'], r: .11, speed: 3.4, up: 4.4, g: 4.5, life: 1.8, spin: 9, spread: .5, drag: .8 }); } rig.turnTo = 2.5; setTimeout(() => { if (active && me.finished) { hud.result(true); onResult(); } }, 1700); }
      else if (e.type === 'over') { onOrder(race.order.map((q) => q.id), true); if (me.dnf) { pay(); say('Waktu habis', 1.6); } setTimeout(() => { if (active && race.phase === 'over' && me.dnf) { hud.result(true); onResult(); } }, 1200); }
    }
    if (msgT > 0 && (msgT -= dt) <= 0) $('#msg').classList.remove('show');
    if (msgT <= 0 && me.wrong > 1.2 && !me.finished) say('Salah arah!', .8, 'small');
    for (const { e, r, b } of views) {
      const m = e.motor, ev = m.events.splice(0), d = Math.hypot(m.x - cam.position.x, m.z - cam.position.z), ahead = (m.x - cam.position.x) * camF.x + (m.z - cam.position.z) * camF.z;
      const vis = !e.ai || (d < 95 && ahead > -3) || d < 5; r.lod = e.ai && d > lodAt ? 1 : 0; r.shadow(!e.ai || (d < 14 && Math.hypot(m.x - me.motor.x, m.z - me.motor.z) < 2.5));
      r.mood = e.finished ? (e.place <= 3 ? 'Victory' : 'Defeat') : e.dnf ? 'Defeat' : null;
      r.motor = m; if (vis || ev.length) r.update(dt, ev); else r.pos.set(m.x, m.y, m.z);
      if (e.ab.status?.ef.spin) { const s = e.ab.status, k = 1 - s.t / s.dur, q = 1 - (1 - k) ** 2; r.root.rotation.y += Math.PI * 2 * s.ef.spin * q; r.root.rotation.z += Math.sin(k * Math.PI * 3) * .16 * (1 - k); } // berputar kocak saat terpeleset / kena bom
      if (e.hold > 0 && e.spawnT < 1) { e.spawnT = Math.min(1, e.spawnT + dt / .75); const k = 1 - e.spawnT, y = k * k * 3.2; r.root.position.y += y; r.root.rotation.y += k * k * 6; if (!e.ai) { beam.visible = true; beam.position.set(m.x, m.y + 3.2, m.z); beam.material.opacity = .55 * Math.sin(Math.PI * Math.min(1, e.spawnT * 1.02)); } if (e.spawnT >= 1) { if (!e.ai) beam.visible = false; ride.puff(m.x, m.y, m.z, 7, 1.2); sprites.wave(m.x, m.y, m.z, 1.3, '#fff2a8', .4); } }
      r.root.visible = vis && !(e.ghost > 0 && !e.finished && Math.floor(t * 9) % 2 === 0);
      if (b) b.update(r.pos, world.ground(m.x, m.z, m.y), !vis || m.crashT >= 0, m.heading);
      if (!e.ai || d < 20) scooterEvents(ev, m, !e.ai);
      for (const q of ev) {
        if (q.type === 'cone') scenery.hitCone(q);
        if (!e.ai && q.type === 'crash') buzz(80);
        if (e.ai && d > 25) continue;
      }
      if (d < 25) { ride.events(ev, m, r, !e.ai); if (vis && !paused) ride.update(dt, m, r, !e.ai, cam); }
    }
    fx.update(dt, race.abilities, views, me); ifx.update(dt, views, me); sound.update(dt, race, me, cam); trail.update(dt, hero, { on: me.motor.grounded }); $('#blind').classList.toggle('show', !!me.ab.status?.ef.blind); if (me.ab.status?.ef.blind) $('#blind').classList.toggle('mist', me.ab.status.name === 'mist'); rig.big = hero.size;
    scenery.next(race.phase === 'race' && !me.finished ? me.passed % race.N : -1); scenery.update(dt, t, cam, me.motor); if (race.phase !== 'wait') ride.air(dt, cam, camF);
  }
  let lodAt = 16; const camF = new THREE.Vector3(0, 0, 1), look = new THREE.Vector3();
  function camera(dt) { for (const v of views) v.r.fresh();
    if (race.phase === 'intro') { // sapuan di depan garis start: keenam pembalap terlihat
      const k = Math.min(1, race.t / race.R.intro), e = k * k * (3 - 2 * k), f = Math.max(1, .95 / cam.aspect), a = line.sample(-1.6 + 2.6 * f + .8 * e, (5.4 - 10.4 * e) * (cam.aspect < 1 ? .35 : 1)), b = line.sample(-5.9, 0); cam.position.set(a.x, a.y + 2.7 + f * .5, a.z); look.set(b.x, b.y + .75, b.z); fov(cam.aspect < 1 ? 74 : 50); cam.lookAt(look);
    } else if (race.phase === 'wait' && lined) { // panggung menu: kamera berayun pelan di depan barisan monster
      const tall = cam.aspect < 1, q = Math.sin(t * .22), a = line.sample(3.7 + (tall ? 3.4 : 0), .5 + q * 1.1), b = line.sample(-1.9, 0); cam.position.set(a.x, a.y + 1.62 + Math.sin(t * .31) * .1, a.z); look.set(b.x, b.y + .98, b.z); fov(44); cam.lookAt(look);
    } else if (race.phase === 'wait') { // terbang pelan menyusuri sirkuit di balik kartu mulai
      const s = t * 7 + 6, a = line.sample(s, 4), b = line.sample(s + 26); cam.position.set(a.x, Math.max(a.y, world.ground(a.x, a.z)) + 6.5, a.z); look.set(b.x, b.y + 1, b.z); fov(58); cam.lookAt(look);
    } else rig.update(dt, me.motor);
    const c = document.querySelector('#view'), w = c.clientWidth, h = c.clientHeight, side = !$('#result').hidden && w > h; // beri ruang untuk tabel hasil
    if (race.phase === 'wait' && lined) cam.setViewOffset(w, h, w > h ? -w * .235 : 0, w > h ? 0 : h * .2, w, h); else if (side) cam.setViewOffset(w, h, w * .22, 0, w, h); else if (cam.view?.enabled) cam.clearViewOffset();
    cam.getWorldDirection(camF);
  }
  const fov = (v) => { if (cam.fov !== v) { cam.fov = v; cam.updateProjectionMatrix(); } };
  return { get race() { return race; }, get line() { return line; }, get world() { return world; }, get scenery() { return scenery; }, get fx() { return fx; }, get ifx() { return ifx; }, sound, pause, get paused() { return paused; }, get map() { return def.id; }, setMap, setSolo, get solo() { return solo; }, set lod(v) { lodAt = v; }, setLevel(id) { level = id; race.setLevel(id); }, get level() { return race.level.id; }, equip, get views() { return views; }, get me() { return me; }, get hero() { return hero; }, step, camera, begin, idle, hud: () => hud.update(), respawn: () => race.respawn(me),
    enter() { active = true; ride.theme = def.id; onTheme(scenery.theme); scenery.group.visible = true; rig.world = world; player.root.visible = hero === player; hero.root.visible = true; hero.play(null); idle(); }, leave() { pause(false); sound.stop(); active = false; ask++; hero.mood = null; hero.cast = null; hero.sizeTo = hero.size = 1; hero.root.visible = false; rig.big = 1; trail.clear(); $('#blind').classList.remove('show'); hud.result(false); rig.cam.clearViewOffset(); scenery.group.visible = false; rig.free = false; } };
}

function makeHud(line, race) {
  const me = race.player, NS = 'http://www.w3.org/2000/svg', el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
  // peta kecil: jalur, checkpoint, dan posisi semua pembalap (kiri dunia = kanan layar dibalik)
  const map = $('#map'); map.replaceChildren(); const xs = [...line.X], zs = [...line.Z], x1 = Math.max(...xs), x0 = Math.min(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), px = (x) => (x1 - x).toFixed(1), pz = (z) => (z1 - z).toFixed(1);
  map.setAttribute('viewBox', `-9 -9 ${x1 - x0 + 18} ${z1 - z0 + 18}`); const d = 'M' + xs.slice(0, line.n).map((x, i) => i % 3 ? null : `${px(x)} ${pz(zs[i])}`).filter(Boolean).join('L') + 'Z'; const side = line.branches.map((B) => 'M' + xs.slice(B.i0, B.i1 + 1).map((x, i) => i % 3 ? null : `${px(x)} ${pz(zs[B.i0 + i])}`).filter(Boolean).join('L')); for (const q of side) el('path', { d: q, class: 'm0 cut' }, map); el('path', { d, class: 'm0' }, map); for (const q of side) el('path', { d: q, class: 'm1 cut' }, map); el('path', { d, class: 'm1' }, map);
  const cps = line.cps.map((s, i) => { const a = line.sample(s, 6), b = line.sample(s, -6); return el('path', { d: `M${px(a.x)} ${pz(a.z)}L${px(b.x)} ${pz(b.z)}`, class: i ? 'cp' : 'cp st' }, map); });
  const dots = [...race.entries].map((e) => [e, el('circle', { r: e.ai ? 4.6 : 6.6, fill: e.color, class: e.ai ? '' : 'me' }, map)]);
  const place = $('#place'), lap = $('#lap'), cp = $('#cp'), clock = $('#clock'), body = $('#rows'), limit = $('#limit'), solo = race.entries.length === 1; let shown = false, sig = '';
  const btn = ['skill', 'ultimate'].map((k) => { const b = $(`[data-hold=${k}]`), d = me.ab.def[k]; b.style.setProperty('--c', me.color); b.querySelector('path').setAttribute('d', GLYPH[me.id]); b.setAttribute('aria-label', `${k === 'skill' ? 'Skill' : 'Ultimate'}: ${d.name}`); return { k, b, d, num: b.querySelector('b'), st: '' }; });
  function abilities() { // cincin isi ulang, angka, dan status siap
    const a = me.ab; for (const q of btn) { const on = a[q.k], sk = q.k === 'skill', f = on ? 1 - on.t / on.d.dur : sk ? 1 - a.cd / a.cdMax : a.energy / ENERGY.max, st = on ? 'active' : f >= 1 ? 'ready' : 'wait'; if (st !== q.st) { if (st === 'ready' && q.st === 'wait' && !sk) audio.play('Racing/ultimate_ready'); if (st === 'active') flash(q.b, 'used'); q.st = st; q.b.dataset.st = st; } q.b.style.setProperty('--k', Math.max(0, Math.min(1, f)).toFixed(3)); set(q.num, st === 'wait' ? sk ? String(Math.ceil(a.cd)) : Math.floor(f * 100) + '%' : ''); }
  }
  // tombol Item: kosong -> roulette -> siap -> cincin sisa durasi
  const ib = $('[data-hold=item]'), ii = ib.querySelector('i'), it = ib.querySelector('span'); let shownItem = null, ist = '', spin = 0;
  const flash = (el, c, ms = 460) => { el.classList.remove('up', 'down', c); void el.offsetWidth; el.classList.add(c); clearTimeout(el.flashT); el.flashT = setTimeout(() => el.classList.remove(c), ms); }; let was = 0, lapWas = 0;
  const icon = (id) => { if (id === shownItem) return; shownItem = id; flash(ii.querySelector('.ic'), 'tick', 90); ii.querySelector('.ic').innerHTML = id ? ICONS[id] : '?'; ib.style.setProperty('--c', id ? ITEMS[id].color : '#b7a287'); };
  function item() {
    const q = me.item, on = ['nitro', 'shield', 'fog'].find((k) => q[k] > 0), st = q.roll > 0 ? 'roll' : q.held ? 'ready' : on ? 'active' : 'empty'; if (st === 'roll') { const u = 1 - q.roll / ORB.roll, n = Math.floor((u - u * u * .42) * 24); if (n !== spin || ist !== 'roll') { spin = n; icon(ITEM_IDS[n * 3 % 8]); } } else icon(q.held || on || null);
    ib.style.setProperty('--k', on ? (q[on] / ITEMS[on].dur).toFixed(3) : st === 'ready' ? 1 : 0); if (st === ist) return; if (ist === 'ready') flash(ib, 'used'); ist = st; ib.dataset.st = st; set(it, 'Item'); ib.setAttribute('aria-label', q.held ? `Pakai ${ITEMS[q.held].name}` : st === 'roll' ? 'Mengacak item' : 'Item kosong, ambil Monster Orb');
  } icon(null);
  function rows() {
    const s = race.order.map((e) => e.id + (e.finished || e.dnf)).join(); if (s === sig) return; sig = s;
    body.replaceChildren(...race.order.map((e) => { const r = document.createElement('tr'); if (e === me) r.className = 'me'; const dot = document.createElement('img'); dot.src = e.icon; dot.alt = ''; dot.style.background = e.color; const cells = [String(e.place), e.name, e.finished ? fmt(e.time) : e.dnf ? 'Tidak selesai' : 'Masih balapan', `${e.laps.length}/${race.R.laps}`].map((t) => { const c = document.createElement('td'); c.textContent = t; return c; }); cells[1].prepend(dot); r.append(...cells); return r; }));
  }
  return {
    result(on) { shown = on; sig = ''; $('#result').hidden = !on; document.body.classList.toggle('done', on); if (on) { set($('#rtitle'), me.dnf ? 'Waktu habis' : solo ? 'Lawan Waktu selesai' : me.place === 1 ? 'Kamu juara 1!' : `Kamu finis ke-${me.place}`); rows(); } },
    update() {
      abilities(); item(); if (me.place !== was) { if (was && race.time > 1) flash(place.parentNode, me.place < was ? 'up' : 'down'); was = me.place; } if (me.lap !== lapWas) { if (lapWas) flash(lap, 'hit'); lapWas = me.lap; } set(place, String(me.place)); set(lap, `${Math.min(me.lap, race.R.laps)}/${race.R.laps}`); set(clock, fmt(me.finished ? me.time : race.time)); const k = me.passed ? (me.passed - 1) % race.N + 1 : 0; set(cp, `${me.finished ? race.N : k}/${race.N}`);
      cps.forEach((c, i) => { c.classList.toggle('on', me.finished || i < k); c.classList.toggle('nx', !me.finished && i === me.passed % race.N); });
      for (const [e, c] of dots) { c.setAttribute('cx', px(e.motor.x)); c.setAttribute('cy', pz(e.motor.z)); }
      const left = race.phase === 'race' ? race.remaining : null, on = left !== null && !me.finished; limit.classList.toggle('show', on); if (on) set(limit, `Sisa waktu ${Math.ceil(left)} dtk`);
      if (shown) { rows(); set($('#rnote'), race.phase === 'over' ? solo ? 'Tanpa lawan, hanya kamu dan waktu' : 'Hasil akhir' : `Menunggu pembalap lain, sisa ${Math.ceil(race.remaining ?? 0)} dtk`); }
    },
  };
}
