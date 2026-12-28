// Menerjemahkan kejadian balapan menjadi suara. Tidak mengubah permainan.
import { audio } from './manager.js';
import { AMBIENCE } from './catalog.js';
import { ITEMS } from '../items/config.js';
const cap = (id) => id[0].toUpperCase() + id.slice(1), HAZARD = { bonk: 'bonk', hole: 'hole', wet: 'splash', lava: 'burn', smash: 'smash', stick: 'stick', bounce: 'bounce' }, ITEMFX = { boom: 1, goo: 'slime_hit', bug: 'bug_hit', ice: 'ice_hit', slip: 'banana_slip', mist: 'fog_hit' };
const START = { bomb: 'bomb_throw', slime: 'slime_drop', bug: 'bug_release', ice: 'ice_throw', shield: 'shield_on', nitro: 'nitro_on', banana: 'banana_drop', fog: 'fog_on' };

// suara mulut monster: dijarangkan supaya tidak mengganggu. force: ucapan penting (Ultimate, menang, kalah)
const spoke = new Map(); let lastSay = -9;
export function speak(id, line, { at = null, force = false, delay = 0, vol } = {}) { const t = performance.now() / 1000; if (!force && (t - (spoke.get(id) ?? -9) < 3.5 || t - lastSay < 1)) return null; spoke.set(id, t); lastSay = t; return audio.play(`Character/${cap(id)}/${id}_${line}`, { at, delay, vol }); }

// skuter: dorong, lompat, mendarat, jatuh (dipakai juga di Latihan)
export function scooterEvents(ev, m, mine = true) { const o = mine ? {} : { at: m, vol: .7 }; for (const q of ev) { if (q.type === 'step') audio.play('Scooter/push', { ...o, vol: mine ? 1 : .5 }); else if (q.type === 'jump') audio.play('Scooter/jump', o); else if (q.type === 'land') audio.play('Scooter/land', { ...o, vol: (mine ? 1 : .6) * Math.min(1, .4 + q.impact * .2) }); else if (q.type === 'crash') audio.play('Scooter/crash', o); else if (q.type === 'bump' || q.type === 'cone') audio.play('Scooter/bump', o); } }
// roda, gesekan, rem: berulang, mengikuti laju
export function createWheels() {
  const L = ['roll', 'rough', 'brake'].map((k) => audio.loop(`Scooter/${k}_loop`)); return { update(m) { const v = Math.abs(m.speed), g = m.grounded && m.crashT < 0 ? 1 : 0, k = Math.min(1, v / 9); L[0].set({ vol: g * Math.min(1, v / 1.2) * (.25 + .75 * k), rate: .6 + .75 * k }); L[1].set({ vol: g * (m.rough > 0 && v > 1 ? .4 + .6 * k : 0), rate: .7 + .5 * k }); L[2].set({ vol: g * (m.brakeW > .3 && v > .5 && m.speed > 0 ? m.brakeW * (.4 + .6 * k) : 0), rate: .75 + .4 * k }); }, stop() { for (const h of L) h.stop(.15); } };
}
export function createAmbience(id, line, level = 1) {
  const A = AMBIENCE[id]; if (!A) return { update() {}, stop() {} }; audio.manifestReady?.then(() => audio.preload((k) => k.startsWith('SFX/' + A.bed.split('/').slice(0, 2).join('/')))); const bed = audio.loop(A.bed), spots = A.spots.map((s) => ({ s, h: audio.loop(s.id), at: { x: s.near[0], z: s.near[1] } })), next = A.now.map(([, a, b]) => a * .5 + Math.random() * b);
  return { update(dt) { bed.set({ vol: level }); for (const { s, h, at } of spots) h.set({ at, vol: s.vol * level }); A.now.forEach(([k, a, b], i) => { if ((next[i] -= dt) <= 0) { next[i] = a + Math.random() * (b - a); audio.play(k, { pan: Math.random() * 1.6 - .8, vol: (.5 + Math.random() * .5) * level }); } }); }, stop() { bed.stop(.6); for (const q of spots) q.h.stop(.6); } };
}

export function createRaceAudio() {
  let pre = null, wheels = null, amb = null, hum = null, bug = null, nitro = null, place = 0, placeT = 0, idleT = 9, tick = 0, map = null;
  const stop = () => { wheels?.stop(); amb?.stop(); hum?.stop(); bug?.stop(); nitro?.stop(); wheels = amb = hum = bug = nitro = pre = null; };
  return {
    stop,
    preview(id, line) { audio.music('menu'); if (pre === line) return; stop(); pre = line; map = id; amb = createAmbience(id, line, .55); },
    begin(id, line) { stop(); map = id; audio.clearScene(); wheels = createWheels(); amb = createAmbience(id, line); hum = audio.loop('MonsterOrb/hum_loop'); bug = audio.loop('Items/bug_loop'); nitro = audio.loop('Items/nitro_loop'); place = 0; placeT = 0; idleT = 12 + Math.random() * 12; audio.music(id, { fade: 1.6 }); audio.prepare(id + '-final'); audio.prepare('victory'); },
    event(v, me, race) {
      const e = v.e, mine = e === me, at = mine || !e ? null : e.motor, P = (n, o) => audio.play(n, { at, ...o });
      switch (v.type) {
        case 'count': audio.play('Racing/count_' + v.n); break; case 'go': audio.play('Racing/go'); break;
        case 'cp': if (mine) audio.play('Racing/checkpoint'); break;
        case 'lap': if (mine) { if (v.lap === race.R.laps) { audio.play('Racing/final_lap'); audio.music(map + '-final', { fade: .8 }); } else audio.play('Racing/lap'); } break;
        case 'respawn': P(v.why === 'fall' ? 'Racing/fall' : 'Racing/respawn'); if (v.why === 'fall') P('Racing/respawn', { delay: .5 }); break;
        case 'finish': if (mine) { const win = me.place <= 3; audio.play('Racing/finish'); audio.play(me.place === 1 ? 'Racing/first' : win ? 'Racing/lap' : 'Racing/lose', { delay: .7 }); speak(me.id, win ? 'victory' : 'defeat', { force: true, delay: 1.1 }); audio.music(win ? 'victory' : 'defeat', { fade: .5 }); } else if (e.place <= 3) speak(e.id, 'victory', { at }); break;
        case 'over': if (me.dnf) { audio.play('Racing/lose'); speak(me.id, 'defeat', { force: true, delay: .8 }); audio.music('defeat', { fade: .5 }); } break;
        case 'pad': P('Racing/boost_pad'); break; case 'hazard': case 'smash': case 'stick': case 'bounce': P('Racing/hazard_' + (HAZARD[v.type === 'hazard' ? v.effect : v.type] || 'bonk')); if (v.type === 'hazard') { if (e.id === 'rocky') speak('rocky', 'grind', { at }); else speak(e.id, 'hurt', { at }); } break;
        case 'bump': { const q = v.a === me || v.b === me; audio.play('Scooter/bump', q ? {} : { at: v.a.motor }); const r = [v.a, v.b].find((x) => x.id === 'rocky'); if (r) speak('rocky', 'grind', { at: r === me ? null : r.motor }); break; }
        case 'ability': { const u = v.kind === 'ultimate'; P(u ? `MonsterUltimate/${e.id}_ultimate` : `MonsterSkill/${e.id}_skill`); speak(e.id, e.id === 'shadow' && !u ? 'vanish' : v.kind, { at, force: mine || u, delay: .1 }); break; }
        case 'abilityEnd': P(v.kind === 'ultimate' ? `MonsterUltimate/${e.id}_ultimate_end` : `MonsterSkill/${e.id}_end`, { vol: mine ? .8 : .5 }); if (e.id === 'shadow') speak('shadow', 'appear', { at }); break;
        case 'abilityMiss': if (mine) P(`MonsterSkill/${e.id}_miss`); break; case 'burst': P('MonsterSkill/frosty_hit'); break; case 'strike': P('MonsterSkill/zappy_skill', { vol: .6 }); break;
        case 'hit': { const fx = ITEMFX[v.effect]; if (!v.by) break; if (!fx) P(`MonsterSkill/${v.by.id}_hit`); else if (fx !== 1) P('Items/' + fx); if (mine && ['slip', 'boom', 'goo'].includes(v.effect)) audio.play('Scooter/wobble', { delay: .12 }); if (mine && fx === 1) speak(me.id, me.id === 'blobby' ? 'surprise' : 'hurt', { force: true, delay: .1 }); else speak(e.id, 'hurt', { at, delay: .08 }); if (v.by === me) { if (fx) audio.play('Items/item_hit', { delay: .05 }); if (me.id === 'blobby' || me.id === 'flamo') speak(me.id, me.id === 'blobby' ? 'laugh' : 'attack', { delay: .5 }); } break; }
        case 'block': P(v.bubble ? 'Items/shield_block' : 'MonsterSkill/rocky_hit'); break; case 'decoy': P('MonsterSkill/shadow_miss'); break;
        case 'orb': P('MonsterOrb/pickup'); if (mine && !v.fresh) audio.play('MonsterOrb/empty', { delay: .06 }); break; case 'itemGot': if (mine) audio.play('MonsterOrb/item_got'); break;
        case 'itemUse': P('Items/' + START[v.id]); if (mine && e.id === 'flamo' && ITEMS[v.id].effect) speak('flamo', 'angry'); else if (mine && Math.random() < .35 && ITEMS[v.id].effect) speak(e.id, 'skill', { delay: .1 }); break;
        case 'itemBurst': if (v.id === 'bomb') audio.play('Items/bomb_explode', { at: v }); break;
        case 'itemMiss': if (v.id === 'bug') audio.play('Items/bug_lost', { at: v }); else if (v.id === 'ice') audio.play('Items/ice_shatter', { at: v }); if (mine && !v.quiet) audio.play('Items/item_miss', { delay: .1 }); break;
        case 'itemEnd': if (v.id === 'shield') P(v.broken ? 'Items/shield_break' : 'UI/close'); else if (v.id === 'fog') P('Items/fog_end'); break;
      }
    },
    update(dt, race, me, cam) {
      audio.listen(cam); amb?.update(dt); if (race.phase === 'wait' || !wheels) return; if (!me.finished && !me.dnf) wheels.update(me.motor); else wheels.update({ ...me.motor, speed: me.motor.speed * .4 });
      let o = null, d = 1e9; for (const q of race.items.orbs) if (q.on) { const k = Math.hypot(q.x - me.motor.x, q.z - me.motor.z); if (k < d) { d = k; o = q; } } hum.set(o && d < 16 ? { at: o, vol: 1 } : { vol: 0 });
      const b = race.items.shots.filter((q) => q.k === 'bug').sort((p, q) => Math.hypot(p.x - me.motor.x, p.z - me.motor.z) - Math.hypot(q.x - me.motor.x, q.z - me.motor.z))[0]; bug.set(b ? { at: b, vol: 1 } : { vol: 0 }); nitro.set({ vol: me.item.nitro > 0 ? 1 : 0 });
      if (me.item.roll > 0 && (tick -= dt) <= 0) { audio.play('MonsterOrb/roulette_tick', { rate: 1 + (1 - me.item.roll / 1.5) * .5 }); tick = .07 + (1 - me.item.roll / 1.5) * .13; }
      if (race.phase !== 'race' || me.finished) return; placeT -= dt; if (place && me.place !== place && race.time > 5 && me.hold <= 0) { if (placeT <= 0) { audio.play(me.place < place ? 'Racing/overtake' : 'Racing/overtaken'); placeT = 1.4; } } place = me.place;
      if ((idleT -= dt) <= 0) { idleT = 14 + Math.random() * 16; const near = race.entries.filter((e) => e === me || Math.hypot(e.motor.x - me.motor.x, e.motor.z - me.motor.z) < 12), e = near[Math.floor(Math.random() * near.length)]; speak(e.id, e.id === 'frosty' && Math.random() < .4 ? 'crystal' : e.id === 'zappy' && Math.random() < .4 ? 'shock' : 'idle', { at: e === me ? null : e.motor, vol: .7 }); }
    },
  };
}
