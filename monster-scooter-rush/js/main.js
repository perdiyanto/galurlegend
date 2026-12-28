import * as THREE from '../vendor/three.module.min.js';
import { buildStudio } from './studio.js';
import { CharacterLibrary } from './characters/library.js';
import { CHARACTERS, character } from './characters/roster.js';
import { STATS } from './characters/stats.js';
import { ABILITIES } from './abilities/config.js';
import { audio } from './audio/manager.js';
import { initUiSound } from './audio/ui.js';
import { initSettings } from './ui/settings.js';
import { createMenu } from './ui/menu.js';
import { createResult } from './ui/result.js';
import { curtain, covered, ask as confirmDialog, asking, reply, time } from './ui/kit.js';
import { settings, QUALITY } from './settings.js';
import { champDone, champRound } from './progress/champ.js';
import { createWheels, scooterEvents, speak } from './audio/race.js';
import { initStage } from './stage.js';
import { dress } from './characters/library.js';
import { Profile } from './scooters/profile.js';
import { createTrail } from './scooters/trail.js';
import { createSprites } from './vfx/sprites.js';
import { createRideFx } from './vfx/ride.js';
import { clock } from './vfx/shells.js';
import { env } from './race/shade.js';
import { createGarage } from './garage.js';
import { TUNE } from './motor.js';
import { applyStats } from './characters/stats.js';
import { createRaceMode } from './race/racemode.js';
import { MAPS, map } from './maps/index.js';
import { CameraRig } from './camera.js';
import { makeInput } from './controls.js';
import { World } from './world.js';
import { ScooterMotor } from './motor.js';
import { buildTrack } from './track.js';
import { BOUND, SURFACES, POSTS, CONES, SPAWN } from './course.js';

const $ = (s) => document.querySelector(s), canvas = $('#view');
const LABEL = { idle: 'Diam', push: 'Dorong', glide: 'Meluncur', brake: 'Rem', reverse: 'Mundur', jump: 'Melompat', falling: 'Turun', crash: 'Jatuh' };
const FIRST_BYTES = 4_300_000; // unduhan awal: 6 monster ringan + satu detail (skuter dirakit di perangkat)

const HOME = 'town'; // arena yang jadi latar menu utama
async function start(saved = {}) {
  const flow = { kind: 'quick', round: 0, champBonus: null }; let result = null, ratio = 1, slow = 0, good = 0, lifts = 2, tier = 'high', hinted = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .86;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), area = new THREE.Group(), studio = buildStudio(renderer, scene, area); scene.add(area);
  const fog = new THREE.Fog('#ffe0ac', 70, 240), cream = new THREE.Color('#fff0cf'), haze = new THREE.Color('#ffe0ac');
  const world = new World({ bound: BOUND, surfaces: SURFACES, posts: POSTS, cones: CONES }), track = buildTrack(area, world), motor = new ScooterMotor(world), rig = new CameraRig(canvas, world);
  const profile = new Profile(CHARACTERS.map((c) => c.id)), library = new CharacterLibrary(); library.onBytes = (n) => { const b = $('#bar'); if (b) b.style.width = Math.min(100, n / FIRST_BYTES * 100) + '%'; };
  const [racer] = await Promise.all([library.create({ id: 'blobby', detail: 'hd', look: profile.look() }, motor), ...CHARACTERS.map((c) => library.load(c.model.lite)), document.fonts.load('400 40px Lilita').catch(() => {})]);
  scene.add(racer.root);
  let bones = new THREE.SkeletonHelper(racer.n.Hips); bones.visible = false; bones.material.linewidth = 2; scene.add(bones);
  const sprites = createSprites(scene, rig.cam), ride = createRideFx(sprites), input = makeInput(), blob = makeBlobShadow(scene), trail = createTrail(sprites);
  const cast = new Map([['blobby', racer]]); let mode = '', theme = null;
  const applyTheme = () => { const on = mode === 'race' && theme; if (theme) { fog.color.set(theme.fog[0]); fog.near = theme.fog[1]; fog.far = theme.fog[2]; haze.set(theme.fog[0]); } studio.light(on ? theme.light : null); };
  async function hd(id) { if (!cast.has(id)) { const r = await library.create({ id, detail: 'hd', look: profile.look() }, new ScooterMotor(world)); if (!cast.has(id)) { r.root.visible = false; scene.add(r.root); cast.set(id, r); } } return cast.get(id); }
  const race = await createRaceMode({ scene, player: racer, heroFor: hd, library, rig, sprites, ride, trail, blob: makeBlobShadow, mapId: HOME, level: profile.level, onTheme: (t) => { theme = t; applyTheme(); }, onFinish: (d) => finished(d), onResult: () => result.show(), onOrder: (order, last) => { if (flow.kind === 'champ') { profile.recordChamp(flow.round, order); if (last) settle(); result?.champ(); } } });
  const equip = async (id = profile.monster) => { await race.equip({ id, look: profile.look(), stats: profile.stats() }); racer.motor = race.me.motor; };
  const spawn = () => { track.reset(); motor.reset(SPAWN.x, SPAWN.z, SPAWN.heading); rig.snap(motor); };

  // ---- mode ----
  let wheels = null;
  function setMode(m, at, o = {}) {
    wheels?.stop(); wheels = null; audio.clearScene(); if (mode === 'race') { settle(); race.leave(); } if (mode === 'studio') hideCast(); if (mode === 'garage') { garage.leave(); rig.studio(false); } mode = m; trail.clear(); sprites.clear(); if (m !== 'race') ride.theme = 'studio'; document.body.dataset.mode = m; document.body.dataset.phase = ''; input.clear();
    const out = m === 'race'; if (!out) audio.music(m === 'garage' ? 'garage' : 'menu'); if (m === 'drive') wheels = createWheels(); applyTheme(); area.visible = !out; scene.fog = out ? fog : null; scene.background = out ? haze : cream; rig.world = world; racer.motor = out ? race.me.motor : motor;
    bones.visible = false; $('#bones').setAttribute('aria-pressed', false); rig.studio(m === 'studio' || m === 'garage');
    if (out) { racer.root.visible = false; race.enter(); menu.show('home'); equip().then(() => { if (mode !== 'race') hideHero(); }).catch(() => screen_.toast('Monster gagal dimuat, coba lagi')); } else if (m === 'garage') { racer.root.visible = false; garage.enter(at, o); } else if (m === 'studio') { $('#htitle').textContent = 'Studio'; clip = 'Idle'; showMonster(o.monster || 'blobby'); } else { $('#htitle').textContent = 'Latihan'; dress(racer, profile.look()); Object.assign(motor.T, TUNE, applyStats(TUNE, profile.stats())); racer.root.visible = true; racer.play(null); spawn(); }
  }
  const hideHero = () => { if (race.hero !== racer && race.hero !== shown && race.hero !== garage.racer) race.hero.root.visible = false; };
  // ---- studio: lihat keenam monster (hanya penampil, bukan pemilihan karakter balapan) ----
  let shown = racer, clip = 'Idle', ask = 0; const castBtn = {};
  for (const c of CHARACTERS) { const b = castBtn[c.id] = document.createElement('button'), i = document.createElement('img'); i.src = c.icon; i.alt = c.name; b.append(i); b.addEventListener('click', () => showMonster(c.id, true)); $('#cast').append(b); }
  $('#stats').replaceChildren(...STATS.map(([k, label]) => { const d = document.createElement('div'), t = document.createElement('span'), m = document.createElement('i'); t.textContent = label; m.dataset.k = k; d.append(t, m); return d; }));
  async function showMonster(id, talk = false) {
    const my = ++ask, d = character(id); if (!cast.has(id)) { castBtn[id].setAttribute('aria-busy', true); try { await hd(id); } catch { $('#mtrait').textContent = 'Gagal dimuat, coba lagi'; return; } finally { castBtn[id].removeAttribute('aria-busy'); } }
    if (my !== ask || mode !== 'studio') return; const on = bones.visible; for (const r of cast.values()) r.root.visible = false; shown = cast.get(id); dress(shown, profile.look()); shown.root.visible = true;
    scene.remove(bones); bones.dispose(); bones = new THREE.SkeletonHelper(shown.n.Hips); bones.visible = on; scene.add(bones); selectClip(clip); if (talk) speak(id, 'idle', { force: true, delay: .1 });
    $('#mname').textContent = d.name; $('#mtrait').textContent = d.trait; $('#mkit').textContent = `Skill: ${ABILITIES[id].skill.name}. Ultimate: ${ABILITIES[id].ultimate.name}.`; for (const m of document.querySelectorAll('#stats i')) { m.style.setProperty('--v', d.stats[m.dataset.k] / 10); m.parentNode.setAttribute('aria-label', `${m.previousSibling.textContent} ${d.stats[m.dataset.k]} dari 10`); }
    for (const k in castBtn) castBtn[k].setAttribute('aria-pressed', k === id);
  }
  // ---- alur menu: halaman bertumpuk, tombol kembali membuka halaman sebelumnya ----
  const here = () => mode === 'race' ? menu.page : mode === 'garage' ? garage.state.page : mode, trail_ = [];
  async function open(to, o = {}) { // to: halaman menu, halaman garasi, 'drive', atau 'studio'
    const same = mode === 'race' && menu.has(to) && race.race.phase === 'wait'; if (to === 'track' && here() === 'home') flow.kind = 'quick';
    if (same) { menu.show(to); return; }
    await curtain(async () => { if (menu.has(to)) { if (mode !== 'race') setMode('race'); await stageHome(); menu.show(to); } else if (garage.has(to)) setMode('garage', to, o); else setMode(to, null, o); });
  }
  const go = (to, o) => { if (covered()) return; if (to !== here()) trail_.push(here()); if (trail_.length > 12) trail_.shift(); return open(to, o); };
  const back = () => { if (covered()) return; const to = trail_.pop() || 'home'; return open(to); };
  // panggung menu selalu Monster Town dengan enam monster, apa pun arena terakhir
  async function stageHome() { settle(); if (race.race.phase !== 'wait') race.idle(); await race.setSolo(false); await race.setMap(HOME); await equip(); race.setLevel(profile.level); }
  const toHome = () => { trail_.length = 0; return curtain(async () => { await stageHome(); menu.show('home'); }); };
  async function launch(kind = flow.kind) { // mulai balapan sesuai mode; dipakai Mulai, Ulangi, dan Berikutnya
    if (covered()) return; const c = profile.champ; if (kind === 'champ' && (!c || champDone(c))) return go('champ'); const id = kind === 'champ' ? c.maps[champRound(c)] : profile.map; input.clear(); screen_.auto();
    await curtain(async () => { try { if (mode !== 'race') setMode('race'); if (race.race.phase !== 'wait') race.idle(); flow.kind = kind; flow.round = c ? champRound(c) : 0; await race.setSolo(kind === 'trial'); await race.setMap(id); await equip(kind === 'champ' ? c.hero : profile.monster); race.setLevel(kind === 'champ' ? c.level : profile.level); $('#pb').textContent = time(profile.record[id].trial); race.begin(); } catch (e) { console.error(e); screen_.toast('Balapan gagal disiapkan, coba lagi'); await stageHome().catch(() => {}); menu.show('home'); } }, map(id).name);
  }
  function finished(d) { if (flow.kind === 'champ') profile.recordChamp(flow.round, d.order); result.set(d, profile.finish({ ...d, kind: flow.kind })); if (!profile.saved) screen_.toast('Penyimpanan perangkat diblokir di sini, jadi progres hilang saat game ditutup.'); }
  function settle() { if (flow.kind !== 'champ' || race.race.phase === 'wait') return; const b = profile.claimChamp(); if (b) flow.champBonus = b; } // hadiah juara umum setelah urutan akhir pasti
  const nextMap = (id) => MAPS[(MAPS.findIndex((m) => m.id === id) + 1) % MAPS.length].id;
  const menu = createMenu({ profile, flow, launch, go, toast: (t) => screen_.toast(t) }); result = createResult({ profile, flow, menu, monsters: CHARACTERS.map((c) => c.id) });
  audio.boot(); initUiSound(); const sound_ = initSettings({ onToggle: (on) => { input.clear(); if (on && mode === 'race') race.pause(true); } });
  $('#hback').addEventListener('click', back); $('#hset').addEventListener('click', () => sound_.show(true, 'audio'));
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-go]'); if (b && !b.closest('#gbody')) go(b.dataset.go); });
  $('#quit').addEventListener('click', async () => { if (!await confirmDialog('Keluar dari game?', 'Progresmu tersimpan di perangkat ini.', 'Keluar')) return; profile.save(); running = false; audio.hidden = true; audio.wake(); $('#bye').hidden = false; try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {} if (window.MSRApp) window.MSRApp.exit(); else window.close(); }); // peramban sering menolak menutup tab, jadi layar pamit tetap tampil
  $('#again').addEventListener('click', () => { $('#bye').hidden = true; audio.hidden = false; audio.wake(); if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } });
  function hideCast() { ask++; for (const [k, r] of cast) if (k !== 'blobby') { r.play(null); r.root.visible = false; } shown = racer; racer.root.visible = true; }
  function selectClip(c) { clip = c; shown.play(c); for (const b of document.querySelectorAll('[data-clip]')) b.setAttribute('aria-pressed', b.dataset.clip === c); }
  document.querySelectorAll('[data-clip]').forEach((b) => b.addEventListener('click', () => selectClip(b.dataset.clip)));
  for (const b of document.querySelectorAll('[data-start]')) b.addEventListener('click', () => launch());
  $('#menu').addEventListener('click', toHome); $('#restart').addEventListener('click', () => launch()); $('#rnext').addEventListener('click', () => { if (flow.kind === 'champ') { if (champDone(profile.champ)) { trail_.length = 0; trail_.push('home'); open('champ'); } else launch(); } else { profile.map = nextMap(race.map); profile.save(); launch(); } }); $('#pause').addEventListener('click', () => { input.clear(); race.pause(true); audio.play('UI/open'); }); $('#resume').addEventListener('click', () => { input.clear(); race.pause(false); audio.play('UI/confirm'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'race') race.pause(true); });
  $('#rmenu').addEventListener('click', toHome); $('#back').addEventListener('click', () => race.respawn());
  $('#fall').addEventListener('click', () => motor.crash());
  $('#reset').addEventListener('click', spawn);
  $('#bones').addEventListener('click', (e) => { bones.visible = !bones.visible; e.currentTarget.setAttribute('aria-pressed', bones.visible); });
  addEventListener('keydown', (e) => { if (e.repeat || covered()) return; if (asking()) { if (e.code === 'Escape') reply(false); return; } if (sound_.open) { if (e.code === 'Escape') sound_.show(false); return; } const menuing = mode !== 'race' || race.race.phase === 'wait'; if (e.code === 'Escape' && menuing && here() !== 'home') { back(); return; } if ((e.code === 'KeyP' || e.code === 'Escape') && !menuing) race.pause(!race.paused); if (race.paused) return; if (e.code === 'KeyF' && mode === 'drive') motor.crash(); if (e.code === 'KeyR' && mode === 'drive') $('#reset').click(); if (e.code === 'KeyR' && mode === 'race') race.respawn(); if (e.code === 'Enter' && mode === 'race' && race.race.phase === 'wait' && e.target === document.body) $('#' + menu.page + ' .go')?.click(); });

  // ---- ukuran & resolusi adaptif ----
  const TIERS = ['low', 'medium', 'high'], tierNow = () => TIERS[Math.min(TIERS.indexOf(tier), TIERS.indexOf(settings.quality))]; // tier: batas otomatis bila HP kewalahan
  const quality = () => { const q = QUALITY[tierNow()]; ratio = Math.min(devicePixelRatio || 1, q.ratio); studio.shadow(q.shadow); race.lod = q.lod; sprites.quality = q; env.uQ.value = q.detail; };
  const resize = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); rig.resize(w, h); };
  const screen_ = initStage(resize); new ResizeObserver(resize).observe(canvas); settings.watch((k) => { if (k === null || k === 'quality') { tier = 'high'; lifts = 2; good = 0; quality(); if (k) { slow = 0; resize(); } } }); resize();

  const garage = createGarage({ profile, hero: hd, rig, trail, toast: screen_.toast, go, onConfirm: () => back() });

  // GPU bisa direbut sistem saat aplikasi di latar belakang: jeda, lalu bangun ulang pantulan yang hilang
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); input.clear(); if (mode === 'race') race.pause(true); });
  canvas.addEventListener('webglcontextrestored', () => { studio.reflect(); resize(); render(); });
  // tombol Kembali Android (dipanggil aplikasi)
  window.msrBack = () => { if (!$('#bye').hidden) return window.MSRApp?.exit(); if (covered()) return; if (asking()) return reply(false); if (sound_.open) return sound_.show(false); if (mode === 'race' && race.race.phase !== 'wait') { if (!$('#result').hidden) return toHome(); input.clear(); return race.pause(!race.paused); } if (here() !== 'home') return back(); $('#quit').click(); };

  // ---- loop ----
  let last = performance.now(), acc = 0, frames = 0;
  const speedEl = $('#speed'), stateEl = $('#state'), arc = $('#arc'), levelEl = $('#level'), air = $('#air'), airH = $('#airh'), brakeBtn = $('[data-hold=brake]'), fpsEl = $('#fps');
  function step(dt, inp) {
    clock.value += dt; if (!(mode === 'race' && race.paused)) sprites.update(dt);
    if (mode === 'race') { if (!race.paused) race.step(dt, inp); return; }
    if (mode === 'garage') { garage.racer?.update(dt); trail.update(dt, garage.racer, { still: true }); return; }
    if (mode === 'drive') { motor.update(dt, inp); trail.update(dt, racer, { on: motor.grounded }); wheels?.update(motor); }
    const ev = motor.events.splice(0); if (shown !== racer) shown.update(dt); else racer.update(dt, ev);
    if (mode === 'drive') { scooterEvents(ev, motor); ride.events(ev, motor, racer, true); ride.update(dt, motor, racer, true, rig.cam); for (const e of ev) if (e.type === 'cone') track.hitCone(e); }
    track.update(dt, motor);
  }
  function hud(m = mode === 'race' ? race.me.motor : motor) {
    if (mode === 'race') race.hud();
    const top = mode === 'race' ? 36 : 26, v = Math.abs(m.speed) * 3.6, t = Math.round(v), lv = v < 1 ? 'Berhenti' : v < top * .3 ? 'Pelan' : v < top * .62 ? 'Sedang' : 'Kencang', st = LABEL[m.state];
    if (speedEl.textContent !== String(t)) speedEl.textContent = t;
    if (levelEl.textContent !== lv) { levelEl.textContent = lv; arc.dataset.lv = lv; }
    arc.style.strokeDashoffset = 100 - Math.min(100, v / top * 100);
    if (stateEl.textContent !== st) stateEl.textContent = st;
    const up = !m.grounded && m.airT > .08 && m.crashT < 0; air.classList.toggle('show', up); if (up) airH.textContent = m.airH.toFixed(1).replace('.', ',') + ' m';
    const rev = m.speed <= .05 ? 'Mundur' : 'Rem'; if (brakeBtn.textContent !== rev && !brakeBtn.classList.contains('on')) brakeBtn.textContent = rev;
  }
  function render() { const r = mode === 'race' ? race.hero : mode === 'garage' ? garage.racer || racer : shown; studio.follow(r.pos, rig.cam); blob.update(r.pos, (mode === 'race' ? race.world : world).ground(r.pos.x, r.pos.z, r.pos.y), r.crashT >= 0, r.root.rotation.y); renderer.render(scene, rig.cam); }
  function frame(now) {
    if (running) requestAnimationFrame(frame); if (now - last < (settings.fps === 30 ? 28 : 10.5)) return; // jarak antar-frame rata: 60 di layar 60/120 Hz, 30 di semua layar
    const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .1);
    const inp = input.read(); for (let left = dt; left > 1e-5; left -= 1 / 30) step(Math.min(left, 1 / 30), inp);
    if (mode === 'race') { if (!race.paused) race.camera(dt); } else rig.update(dt, motor); render();
    acc += raw; frames++;
    if (acc >= 1) {
      const fps = frames / acc; fpsEl.textContent = Math.round(fps) + ' fps'; acc = frames = 0;
      if (document.hidden || covered()) slow = good = 0; else { slow = fps < settings.fps * .7 ? slow + 1 : 0; good = fps > settings.fps * .93 ? good + 1 : 0; } // kewalahan: turunkan resolusi, lalu efek; lega: naikkan lagi paling banyak dua kali
      const cap = Math.min(devicePixelRatio || 1, QUALITY[tierNow()].ratio);
      if (slow >= 2 && ratio > .8) { ratio = Math.max(.8, ratio * .8); slow = 0; resize(); }
      else if (slow >= 3 && tierNow() !== 'low') { const r = ratio; tier = TIERS[TIERS.indexOf(tierNow()) - 1]; quality(); ratio = Math.min(ratio, r); slow = 0; resize(); }
      else if (slow >= 5 && !hinted && settings.fps === 60) { hinted = true; screen_.toast('Gerakan tersendat? Coba 30 fps di Pengaturan, Grafik.'); }
      else if (good >= 8 && lifts > 0 && ratio < cap - .01) { lifts--; good = 0; ratio = Math.min(cap, ratio * 1.2); resize(); }
    }
    if (mode === 'drive' || mode === 'race' && race.race.phase !== 'wait') hud();
  }
  let running = true;
  window.game = { sprites, ride, equip, studio, menu, flow, result, settings, launch, go, back, toHome, get busy() { return covered(); }, audio, soundUi: sound_, profile, garage, trail, equip, racer, library, showMonster, get shown() { return shown; }, race, motor, world, track, spawn, hud, rig, input, setMode, selectClip, renderer, scene, step, render, stop() { running = false; }, get mode() { return mode; } };
  setMode(['studio', 'drive', 'garage'].includes(saved.mode) ? saved.mode : 'race'); if (saved.page && mode === 'race') menu.show(saved.page);
  window.claude?.hot?.snapshot(() => ({ mode, page: menu.page }));
  $('#load').remove(); document.body.classList.add('ready');
  requestAnimationFrame((t) => { last = t; frame(t); });
}

function makeBlobShadow(scene, always) { // bayangan bulat di bawah skuter: penanda titik mendarat
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(70,25,40,.55)'); g.addColorStop(1, 'rgba(70,25,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); scene.add(m);
  return { update(p, g, hide, yaw) { const h = Math.max(0, p.y - g); m.visible = !hide && (always || h > .05); m.position.set(p.x, g + .02, p.z); m.rotation.y = yaw; m.material.opacity = (always ? .8 : Math.min(1, h * 4)) * Math.max(.35, 1 - h * .4); } };
}

const boot = (d) => start(d).catch((e) => { console.error(e); const l = $('#load'); if (l) { l.classList.add('err'); l.querySelector('p').textContent = 'Tampilan 3D gagal dimuat. Perbarui Android System WebView atau Chrome, lalu buka lagi.'; } });
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot();
