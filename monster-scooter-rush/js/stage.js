// Panggung layar: layar penuh, dan memutar tampilan ke mendatar bila HP masih tegak (mis. rotasi terkunci).
import { audio } from './audio/manager.js';
const $ = (s) => document.querySelector(s), KEY = 'msr-tegak', coarse = matchMedia('(pointer: coarse)');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
export const stage = { turned: false, tall: store.get(KEY) === '1',
  // titik sentuh & kotak elemen dalam koordinat panggung (bukan layar), supaya kontrol benar saat diputar
  point(e) { return stage.turned ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; },
  rect(el) { const r = el.getBoundingClientRect(); return stage.turned ? { left: r.top, right: r.bottom, top: innerWidth - r.right, bottom: innerWidth - r.left, width: r.height, height: r.width } : r; },
};
export function initStage(onChange) {
  const fsBtn = $('#fs'), turnBtn = $('#turn'), full = () => !!document.fullscreenElement; let left = false, toastT;
  const toast = (t) => { audio.play('UI/notify'); const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 4200); };
  function apply() {
    const portrait = innerHeight > innerWidth, t = portrait && coarse.matches && !stage.tall; turnBtn.hidden = !(portrait && coarse.matches); turnBtn.setAttribute('aria-label', t ? 'Tampilkan tegak' : 'Tampilkan mendatar'); turnBtn.title = turnBtn.ariaLabel;
    stage.turned = t; document.documentElement.classList.toggle('turned', t); onChange();
  }
  const lock = async () => { try { await screen.orientation.lock(stage.tall ? 'portrait' : 'landscape'); } catch {} }; // tidak semua peramban mengizinkan; tampilan diputar lewat CSS
  async function enter(quiet) { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); left = false; if (coarse.matches) await lock(); } catch { if (!quiet) toast('Layar penuh diblokir di sini. Buka tautan game langsung di Chrome, lalu tekan tombol ini lagi.'); } }
  fsBtn.addEventListener('click', () => { if (full()) { left = true; document.exitFullscreen(); } else enter(false); });
  turnBtn.addEventListener('click', () => { stage.tall = !stage.tall; store.set(KEY, stage.tall ? '1' : '0'); if (full()) lock(); apply(); });
  document.addEventListener('fullscreenchange', () => { const on = full(); if (!on) left = true; fsBtn.classList.toggle('in', on); fsBtn.setAttribute('aria-label', on ? 'Keluar dari layar penuh' : 'Layar penuh'); fsBtn.title = fsBtn.ariaLabel; setTimeout(apply, 60); });
  addEventListener('resize', apply); apply();
  dragScroll();
  return { toast, auto() { if (coarse.matches && !full() && !left && document.fullscreenEnabled) enter(true); } }; // dipanggil saat menekan Mulai; tidak memaksa bila pemain pernah keluar
}

// Peramban tidak menggeser daftar dengan jari bila panggung diputar lewat CSS, jadi di mode itu geserannya dihitung sendiri.
function dragScroll() {
  let d = null, raf = 0, dropClick = 0;
  const room = (n, ax) => { const c = getComputedStyle(n), o = ax === 'x' ? c.overflowX : c.overflowY; return (o === 'auto' || o === 'scroll') && (ax === 'x' ? n.scrollWidth - n.clientWidth : n.scrollHeight - n.clientHeight) > 1; };
  const find = (n, ax) => { for (; n && n !== document.body; n = n.parentElement) if (room(n, ax)) return n; return null; }, move = (el, ax, v) => { if (ax === 'x') el.scrollLeft += v; else el.scrollTop += v; };
  addEventListener('pointerdown', (e) => { cancelAnimationFrame(raf); if (d) return; dropClick = 0; if (!stage.turned || e.pointerType !== 'touch' || e.target.closest?.('input,.pad,#stickzone,canvas')) return; const p = stage.point(e); d = { id: e.pointerId, t: e.target, x: p.x, y: p.y, el: null, ax: '', v: 0, at: e.timeStamp }; }, true);
  addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return; const p = stage.point(e), dx = d.x - p.x, dy = d.y - p.y;
    if (!d.ax) { if (Math.hypot(dx, dy) < 8) return; d.ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; d.el = find(d.t, d.ax); }
    const v = d.ax === 'x' ? dx : dy, dt = Math.max(1, e.timeStamp - d.at); if (d.el) { move(d.el, d.ax, v); d.v = d.v * .4 + v / dt * .6; } d.x = p.x; d.y = p.y; d.at = e.timeStamp;
  }, true);
  const end = (e) => {
    if (!d || e.pointerId !== d.id) return; const { el, ax } = d; let v = e.timeStamp - d.at > 80 ? 0 : Math.max(-3, Math.min(3, d.v)), t = performance.now(); d = null; if (!ax) return; dropClick = t + 350; if (!el) return;
    const glide = (n) => { const dt = Math.min(40, Math.max(0, n - t)); t = n; move(el, ax, v * dt); v *= Math.exp(-dt / 220); if (Math.abs(v) > .03 && el.isConnected) raf = requestAnimationFrame(glide); }; raf = requestAnimationFrame(glide);
  };
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  addEventListener('click', (e) => { if (performance.now() < dropClick) { dropClick = 0; e.preventDefault(); e.stopPropagation(); } }, true); // menggeser bukan menekan kartu
}
