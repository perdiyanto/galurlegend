// Kejuaraan: beberapa balapan berurutan, poin dijumlah. Murni data supaya mudah disimpan dan diuji.
import { CHAMP_POINTS } from './config.js';
export const newChamp = (hero, level, maps) => ({ hero, level, maps: [...maps], results: [], paid: false });
export const champRound = (c) => c.results.length;
export const champDone = (c) => c.results.length >= c.maps.length;
// catat hasil satu balapan (urutan id finis). Mencatat ulang babak yang sama menimpa, bukan menambah
export function champRecord(c, round, order) { if (round > c.results.length || round >= c.maps.length || c.paid) return false; c.results[round] = [...order]; return true; }
export function standings(c, monsters) { // poin tertinggi dulu; bila seri, hasil balapan terakhir yang menentukan
  const last = c.results.at(-1) || []; return monsters.map((id) => ({ id, points: c.results.reduce((a, r) => a + (CHAMP_POINTS[r.indexOf(id)] ?? 0), 0), wins: c.results.filter((r) => r[0] === id).length })).sort((a, b) => b.points - a.points || last.indexOf(a.id) - last.indexOf(b.id)).map((r, i) => ({ ...r, place: i + 1 }));
}
export function cleanChamp(c, monsters, maps) { // data simpanan yang rusak -> null (mulai dari awal), bukan crash
  if (!c || typeof c !== 'object' || !monsters.includes(c.hero) || !['easy', 'normal', 'hard'].includes(c.level) || !Array.isArray(c.maps) || !c.maps.length || !c.maps.every((m) => maps.includes(m)) || !Array.isArray(c.results) || c.results.length > c.maps.length) return null;
  if (!c.results.every((r) => Array.isArray(r) && r.length === monsters.length && monsters.every((m) => r.includes(m)))) return null;
  return { hero: c.hero, level: c.level, maps: [...c.maps], results: c.results.map((r) => [...r]), paid: c.paid === true && c.results.length === c.maps.length };
}
