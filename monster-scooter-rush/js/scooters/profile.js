// Data pemain yang disimpan di perangkat: koin, kepemilikan, pilihan, tampilan, upgrade, rekor, level, dan kejuaraan.
import { SCOOTERS, scooter, ROWS, UPGRADE, nextCost, scooterStats, cleanLook, partFree } from './catalog.js';
import { REWARD, XP, MONSTER_PRICE, PART_PRICE, levelOfXp } from '../progress/config.js';
import { cleanChamp, champDone, champRecord, newChamp, standings } from '../progress/champ.js';
const KEY = 'msr-garasi', SPARE = 'msr-garasi-cadangan', STATS = ['speed', 'acceleration', 'handling', 'stability'], MAPS = ['town', 'volcano', 'candy'];
const local = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const whole = (v, or = 0) => Number.isFinite(v) && v >= 0 ? Math.floor(v) : or, secs = (v) => Number.isFinite(v) && v > 0 && v < 36000 ? v : null;

export class Profile {
  constructor(monsters, store = local(), maps = MAPS) { this.monsters = monsters; this.maps = maps; this.store = store; this.saved = true; this.keep(); this.load(); }
  keep() { try { const q = this.store?.getItem(KEY); if (q && !this.store.getItem(KEY + '-0.13')) this.store.setItem(KEY + '-0.13', q); } catch {} } // salinan simpanan versi 0.13 (monster, skuter, dan map tambahan), supaya bisa dipulihkan
  load() { // data rusak atau dari versi lama tidak boleh menggagalkan game: tiap bagian diperiksa sendiri
    const read = (k) => { try { const d = JSON.parse(this.store.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) && Number.isFinite(d.v) ? d : null; } catch { return null; } }; let d = read(KEY); this.restored = false; if (!d) { d = read(SPARE); this.restored = !!d; d ||= {}; } // simpanan utama rusak: pakai cadangan
    const has = (id) => SCOOTERS.some((s) => s.id === id), owned = Array.isArray(d.owned) ? d.owned.filter(has) : [], old = d.v === 1;
    this.coins = whole(d.coins, REWARD.start);
    this.owned = new Set([...SCOOTERS.filter((s) => !s.price).map((s) => s.id), ...owned]);
    this.chars = new Set([...this.monsters.filter((m) => !MONSTER_PRICE[m]), ...(Array.isArray(d.chars) ? d.chars.filter((m) => this.monsters.includes(m)) : []), ...(old && this.monsters.includes(d.monster) ? [d.monster] : [])]); // simpanan lama: monster yang sedang dipakai tetap milik pemain
    this.parts = new Set(Array.isArray(d.parts) ? d.parts.filter((p) => { const [k, o] = String(p).split(':'); return ROWS.some((r) => r.key === k && r.options.some((x) => x[0] === o)); }) : []);
    this.monster = this.chars.has(d.monster) ? d.monster : this.monsters[0]; this.scooter = this.owned.has(d.scooter) ? d.scooter : SCOOTERS[0].id;
    this.map = this.maps.includes(d.map) ? d.map : this.maps[0]; this.level = ['easy', 'normal', 'hard'].includes(d.level) ? d.level : 'normal';
    this.looks = {}; this.levels = {}; for (const s of SCOOTERS) {
      const look = cleanLook(s.id, d.looks?.[s.id]); for (const r of ROWS) if (!this.hasPart(r.key, look[r.key]) && this.owned.has(s.id)) { if (old) this.parts.add(r.key + ':' + look[r.key]); else look[r.key] = s.look[r.key]; } // komponen yang sudah terpasang di simpanan lama ikut jadi milik pemain
      this.looks[s.id] = look; this.levels[s.id] = Object.fromEntries(STATS.map((k) => { const v = d.levels?.[s.id]?.[k]; return [k, Number.isInteger(v) ? Math.min(UPGRADE.max, Math.max(0, v)) : 0]; })); }
    const t = d.total || {}, races = whole(t.races), podiums = Math.min(races, whole(t.podiums)); this.total = { races, podiums, wins: Math.min(podiums, whole(t.wins)), trials: whole(t.trials), champs: whole(t.champs), items: whole(t.items) };
    this.record = Object.fromEntries(this.maps.map((m) => { const r = d.record?.[m] || {}; return [m, { races: whole(r.races), wins: whole(r.wins), best: secs(r.best), lap: secs(r.lap), trial: secs(r.trial), trialLap: secs(r.trialLap) }]; }));
    this.xp = whole(d.xp); this.champ = cleanChamp(d.champ, this.monsters, this.maps);
  }
  save() { try { const t = JSON.stringify({ v: 2, coins: this.coins, owned: [...this.owned], chars: [...this.chars], parts: [...this.parts], monster: this.monster, scooter: this.scooter, map: this.map, level: this.level, looks: this.looks, levels: this.levels, total: this.total, record: this.record, xp: this.xp, champ: this.champ }); this.store.setItem(KEY, t); this.saved = true; try { this.store.setItem(SPARE, t); } catch {} } catch { this.saved = false; } return this.saved; }
  pay(price) { if (this.coins < price) return false; this.coins -= price; return true; }
  // ---- kepemilikan ----
  owns(id) { return this.owned.has(id); }
  hasChar(id) { return this.chars.has(id); }
  hasPart(key, id) { return !!partFree(key, id, this.owned) || this.parts.has(key + ':' + id); }
  earn(n) { this.coins += n; this.save(); return n; }
  buy(id) { if (this.owns(id) || !this.pay(scooter(id).price)) return false; this.owned.add(id); this.save(); return true; }
  buyChar(id) { if (!this.monsters.includes(id) || this.hasChar(id) || !this.pay(MONSTER_PRICE[id] ?? 0)) return false; this.chars.add(id); this.save(); return true; }
  buyPart(key, id) { if (!ROWS.some((r) => r.key === key && r.options.some((o) => o[0] === id)) || this.hasPart(key, id) || !this.pay(PART_PRICE[key] ?? 0)) return false; this.parts.add(key + ':' + id); this.save(); return true; }
  customize(id, key, value) { const look = cleanLook(id, { ...this.looks[id], [key]: value }); if (!this.owns(id) || !this.hasPart(key, look[key])) return false; this.looks[id] = look; this.save(); return true; }
  restore(id) { this.looks[id] = cleanLook(id, null); this.save(); }
  upgrade(id, stat) { const lv = this.levels[id]?.[stat], c = lv === undefined ? null : nextCost(lv); if (c === null || !this.owns(id) || !this.pay(c)) return false; this.levels[id][stat]++; this.save(); return true; }
  select(monster, id) { if (!this.owns(id) || !this.hasChar(monster)) return false; this.monster = monster; this.scooter = id; this.save(); return true; }
  look(id = this.scooter) { return this.looks[id]; }
  stats(id = this.scooter) { return scooterStats(id, this.levels[id]); }
  get rank() { return levelOfXp(this.xp); }
  // ---- hasil balapan: hadiah + rekor + level, dipanggil sekali saat pemain selesai ----
  finish({ kind = 'quick', map, place, dnf = false, time = null, laps = [], items = 0 }) {
    const solo = kind === 'trial', rec = this.record[map], rows = [], add = (label, coins) => { rows.push({ label, coins }); this.coins += coins; }, was = this.rank.level; let record = false;
    const done = !dnf && time > 0; if (done || !solo) add(solo ? 'Selesai' : dnf ? 'Ikut balapan' : `Finis ke-${place}`, solo ? REWARD.trial : dnf ? REWARD.dnf : REWARD.places[place - 1]);
    if (solo) { if (done) this.total.trials++; } else { this.total.races++; this.total.items += items; if (rec) rec.races++; if (!dnf && place <= 3) this.total.podiums++; if (!dnf && place === 1) { this.total.wins++; if (rec && ++rec.wins === 1) add('Kemenangan pertama di sini', REWARD.firstWin); } }
    if (done && rec) { const [b, l] = solo ? ['trial', 'trialLap'] : ['best', 'lap'], fast = Math.min(...laps); if (rec[b] === null || time < rec[b]) { if (rec[b] !== null) add('Rekor waktu baru', REWARD.best); rec[b] = time; record = true; } if (laps.length && (rec[l] === null || fast < rec[l])) rec[l] = fast; }
    this.xp += solo ? (done ? XP.trial : 0) : dnf ? XP.dnf : XP.places[place - 1]; const now = this.rank.level; for (let l = was + 1; l <= now; l++) add(`Naik ke level ${l}`, REWARD.level);
    this.save(); return { rows, total: rows.reduce((a, r) => a + r.coins, 0), record, level: now, up: now > was };
  }
  // ---- kejuaraan ----
  startChamp(level = this.level) { this.champ = newChamp(this.monster, level, this.maps); this.save(); return this.champ; }
  dropChamp() { this.champ = null; this.save(); }
  recordChamp(round, order) { const ok = !!this.champ && champRecord(this.champ, round, order); if (ok) this.save(); return ok; }
  claimChamp() { const c = this.champ; if (!c || !champDone(c) || c.paid) return null; c.paid = true; const place = standings(c, this.monsters).find((r) => r.id === c.hero).place, coins = REWARD.champ[place - 1] || 0; this.coins += coins; if (place === 1) this.total.champs++; this.save(); return { place, coins }; }
}
