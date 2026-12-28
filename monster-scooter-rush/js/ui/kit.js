// Perkakas UI bersama: pembuat elemen, dialog konfirmasi, tirai transisi, taburan, dan slider.
import { stage } from '../stage.js';
import { audio } from '../audio/manager.js';
export const $ = (s) => document.querySelector(s), fmtN = (n) => n.toLocaleString('id-ID');
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (v !== undefined) k === 'on' ? e.addEventListener('click', v) : k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kids.filter((x) => x != null && x !== false)); return e; };
export const btn = (text, on, cls = '', more = {}) => el('button', { textContent: text, on, className: cls, ...more });
export const wait = (ms) => new Promise((r) => setTimeout(r, ms)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const time = (t) => { if (t == null) return '--:--'; const c = Math.floor(t * 100 + 1e-6); return `${Math.floor(c / 6000)}:${String(Math.floor(c / 100) % 60).padStart(2, '0')},${String(c % 100).padStart(2, '0')}`; };

// dialog ya / tidak -> Promise<boolean>
let answer = null;
export function ask(title, text, yes = 'Ya', no = 'Batal') { answer?.(false); $('#ask h2').textContent = title; $('#ask p').textContent = text; $('#yes').textContent = yes; $('#no').textContent = no; $('#ask').hidden = false; $('#no').focus({ preventScroll: true }); audio.play('UI/open'); return new Promise((r) => { answer = (v) => { answer = null; $('#ask').hidden = true; r(v); }; }); }
export const asking = () => !!answer, reply = (v) => answer?.(v);
$('#yes').addEventListener('click', () => reply(true)); $('#no').addEventListener('click', () => reply(false));

// tirai menutup saat arena / mode diganti, supaya perakitan tidak terlihat. Panggilan berikutnya antre
let queue = Promise.resolve(), depth = 0;
export function curtain(job, text = '') { const run = async () => { const c = $('#curtain'); depth++; c.querySelector('b').textContent = text; c.classList.add('show'); await wait(calm ? 30 : 190); try { await job(); } finally { await wait(60); c.classList.remove('show'); depth--; } }; return queue = queue.then(run, run); }
export const covered = () => depth > 0;

// taburan bintang / koin dari sebuah elemen; murni CSS, hilang sendiri
export function burst(from, { n = 16, colors = ['#ffd34f', '#ff5a3c', '#7df0cf', '#fff6e2'], round = false, far = 120 } = {}) {
  if (calm || !from) return; const r = stage.rect(from), box = el('div', { className: 'burst', 'aria-hidden': 'true' }); box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top + r.height / 2) + 'px';
  for (let i = 0; i < n; i++) { const p = el('i'), a = i / n * 6.283 + Math.random() * .5, d = far * (.45 + Math.random() * .55); p.style.cssText = `--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d - 30).toFixed(0)}px;--r:${(Math.random() * 540 - 270).toFixed(0)}deg;background:${colors[i % colors.length]};${round ? 'border-radius:50%;' : ''}animation-delay:${(Math.random() * 60).toFixed(0)}ms`; box.append(p); }
  $('#stage').append(box); setTimeout(() => box.remove(), 1000);
}
// angka naik bertahap dengan bunyi koin
export function countTo(node, from, to, show = fmtN, sound = true) { const steps = calm || from === to ? 1 : 14; let i = 0; clearInterval(node._t); const tick = () => { i++; node.textContent = show(Math.round(from + (to - from) * i / steps)); if (sound && i % 3 === 1 && to > from) audio.play('UI/coin'); if (i >= steps) clearInterval(node._t); }; tick(); if (steps > 1) node._t = setInterval(tick, 55); }

// slider yang tetap mengikuti jari saat tampilan diputar mendatar (slider bawaan peramban tidak)
export function slider({ id, label, min = 0, max = 100, step = 1, get, set, show = (v) => v + '%', done = () => {}, data = {} }) {
  const i = el('input', { type: 'range', id }), n = el('b'), root = el('label', {}, el('span', { textContent: label }), i, n); i.min = min; i.max = max; i.step = step; Object.assign(i.dataset, data);
  const draw = () => { const v = get(); if (+i.value !== v) i.value = v; i.style.setProperty('--v', (v - min) / (max - min)); n.textContent = show(v); }, put = (v) => { set(Math.max(min, Math.min(max, Math.round(v / step) * step))); draw(); };
  i.addEventListener('input', () => put(+i.value)); i.addEventListener('change', done);
  let pid = null; const move = (e) => { const r = stage.rect(i); put(min + Math.max(0, Math.min(1, (stage.point(e).x - r.left - 15) / (r.width - 30))) * (max - min)); }, end = (e) => { if (e.pointerId !== pid) return; pid = null; done(); };
  i.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); i.addEventListener('pointerdown', (e) => { if (pid !== null || e.button) return; e.preventDefault(); pid = e.pointerId; try { i.setPointerCapture(pid); } catch {} i.focus({ preventScroll: true }); move(e); }); i.addEventListener('pointermove', (e) => { if (e.pointerId === pid) move(e); }); i.addEventListener('pointerup', end); i.addEventListener('pointercancel', end); draw();
  return { root, draw };
}
