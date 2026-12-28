// Lembar Pengaturan: Audio, Grafik, Kontrol, Permainan. Dibuka dari menu utama, bilah atas, dan menu jeda.
import { audio } from '../audio/manager.js';
import { VOLUMES } from '../audio/catalog.js';
import { speak } from '../audio/race.js';
import { settings, buzz } from '../settings.js';
import { $, el, btn, slider } from './kit.js';
const pct = (key, id, label) => ({ id, label, key, min: Math.round({ size: .8, lift: 0, inset: 0, steer: .6, camSense: .5, camDist: .8 }[key] * 100), max: Math.round({ size: 1.2, lift: 1, inset: 1, steer: 1.4, camSense: 1.5, camDist: 1.4 }[key] * 100), step: 5, get: () => Math.round(settings[key] * 100), set: (v) => settings.set(key, v / 100) });
export function initSettings({ onToggle = () => {} } = {}) {
  const box = $('#audio'), panes = { audio: $('#p-audio'), grafik: $('#p-grafik'), kontrol: $('#p-kontrol'), main: $('#p-main') }, redraw = []; let tab = 'audio';
  const add = (list, o) => { const s = slider(o); list.append(s.root); redraw.push(s.draw); };
  const sample = (k) => { if (k === 'voice') speak('blobby', 'idle', { force: true }); else if (k === 'env') audio.play('Environment/MonsterTown/birds_1'); else if (k !== 'music') audio.play('MonsterOrb/pickup'); }; // contoh langsung saat slider dilepas
  for (const [k, name] of VOLUMES) add($('#sliders'), { id: 'vol-' + k, label: name, data: { vol: k }, get: () => Math.round(audio.volume[k] * 100), set: (v) => audio.setVolume(k, v / 100), done: () => sample(k) });
  const choice = (into, key, items, note) => { const row = el('div', { className: 'pickrow', role: 'group', 'data-set': key }); for (const [v, label] of items) row.append(btn(label, () => { settings.set(key, v); if (key === 'vibrate') buzz(60); draw(); }, '', { 'data-v': String(v) })); into.append(row); redraw.push(() => { for (const b of row.children) b.setAttribute('aria-pressed', b.dataset.v === String(settings[key])); if (note) note.textContent = NOTE[settings.quality]; }); return row; };
  const NOTE = { low: 'Ringan: gambar lebih kasar, tanpa bayangan. Untuk HP yang tersendat.', medium: 'Seimbang: gambar cukup tajam dengan bayangan sederhana.', high: 'Paling tajam, bayangan halus. Otomatis turun bila fps rendah.' }, note = el('p');
  choice(panes.grafik, 'quality', [['low', 'Rendah'], ['medium', 'Sedang'], ['high', 'Tinggi']], note); panes.grafik.append(note);
  choice(panes.grafik, 'fps', [[60, '60 fps'], [30, '30 fps, hemat baterai']]);
  const cs = el('div', { className: 'sl' }); for (const o of [pct('size', 'set-size', 'Ukuran tombol'), pct('lift', 'set-lift', 'Naikkan tombol'), pct('inset', 'set-inset', 'Geser ke tengah'), pct('steer', 'set-steer', 'Kepekaan belok')]) add(cs, o);
  // pratinjau: tombol asli yang diperkecil, jadi selalu sama dengan yang tampil saat balapan
  const mini = el('div', { className: 'mini-stage', 'aria-hidden': 'true' }), preview = (on) => { if (!on) { mini.replaceChildren(); return; } if (mini.firstChild) return; const pad = $('.pad').cloneNode(true); for (const b of pad.children) b.tabIndex = -1; pad.classList.remove('play'); mini.append(el('div', {}, el('span', { className: 'stickp' }), pad)); };
  const swap = btn('Tukar kiri dan kanan', () => { settings.set('swap', !settings.swap); draw(); }, '', { id: 'set-swap' }); redraw.push(() => swap.setAttribute('aria-pressed', settings.swap)); panes.kontrol.append(cs, el('div', { className: 'pv' }, mini, swap));
  const ms = el('div', { className: 'sl' }); for (const o of [pct('camDist', 'set-camdist', 'Jarak kamera'), pct('camSense', 'set-camsense', 'Kepekaan kamera')]) add(ms, o); panes.main.append(ms, el('span', { textContent: 'Getar' })); choice(panes.main, 'vibrate', [[true, 'Nyala'], [false, 'Mati']]);
  const KEYS = { grafik: ['quality', 'fps'], kontrol: ['size', 'lift', 'inset', 'steer', 'swap'], main: ['camDist', 'camSense', 'vibrate'] };
  function draw() { preview(!box.hidden && tab === 'kontrol'); for (const f of redraw) f(); for (const k in panes) panes[k].hidden = k !== tab; for (const b of box.querySelectorAll('[data-stab]')) b.setAttribute('aria-pressed', b.dataset.stab === tab); $('#mute').hidden = tab !== 'audio'; $('#mute').setAttribute('aria-pressed', audio.muted); $('#mute').textContent = audio.muted ? 'Nyalakan suara' : 'Bisukan semua'; box.classList.toggle('muted', audio.muted); }
  const show = (on, at) => { if (at) tab = at; if (box.hidden === !on) { draw(); return; } box.hidden = !on; draw(); audio.play(on ? 'UI/open' : 'UI/close'); onToggle(on); if (on) $('#aback').focus({ preventScroll: true }); };
  for (const b of box.querySelectorAll('[data-stab]')) b.addEventListener('click', () => { tab = b.dataset.stab; draw(); });
  $('#snd').addEventListener('click', () => show(true)); $('#paudio').addEventListener('click', () => show(true)); $('#aback').addEventListener('click', () => show(false)); $('#mute').addEventListener('click', () => { audio.mute(!audio.muted); draw(); audio.play('UI/confirm'); });
  $('#areset').addEventListener('click', () => { if (tab === 'audio') audio.resetSettings(); else settings.reset(KEYS[tab]); draw(); audio.play('UI/notify'); });
  settings.watch(() => { const s = $('#stage'); s.style.setProperty('--bs', settings.size); s.style.setProperty('--lift', settings.lift); s.style.setProperty('--in', settings.inset); s.classList.toggle('swap', settings.swap); }); draw();
  return { show, draw, get open() { return !box.hidden; }, get tab() { return tab; } };
}
