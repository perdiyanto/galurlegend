// Daftar map. Map baru = satu berkas data + satu tema di themes.js, lalu daftarkan di sini.
import { TOWN } from './town.js'; import { VOLCANO } from './volcano.js'; import { CANDY } from './candy.js';
export const MAPS = [TOWN, VOLCANO, CANDY];
export const map = (id) => MAPS.find((m) => m.id === id) || MAPS[0];
