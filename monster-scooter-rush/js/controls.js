// Input: joystick kiri + tombol kanan (multi-touch), dan keyboard. read() dipanggil sekali per frame.
import { stage } from './stage.js';
import { settings } from './settings.js';
export function makeInput() {
  const src = {}, hits = {}; let stick = 0, stickId = null;
  const held = (a) => !!src[a]?.size;
  const set = (a, id, on) => { const s = src[a] ??= new Set(); if (on && !s.size) hits[a] = true; s[on ? 'add' : 'delete'](id); document.querySelector(`[data-hold="${a}"]`)?.classList.toggle('on', s.size > 0); };
  for (const b of document.querySelectorAll('[data-hold]')) {
    const a = b.dataset.hold;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} set(a, e.pointerId, true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, (e) => set(a, e.pointerId, false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // joystick mengambang: pusatnya pindah ke tempat jempol menyentuh
  const zone = document.querySelector('#stickzone'), base = document.querySelector('#stick'), knob = document.querySelector('#knob'); let cx = 0;
  const R = () => base.offsetWidth * .36;
  const move = (e) => { const r = R(), dx = Math.max(-r, Math.min(r, stage.point(e).x - cx)), v = dx / r, a = Math.abs(v); stick = a < .1 ? 0 : -Math.sign(v) * ((a - .1) / .9) ** 1.25; knob.style.transform = `translateX(${dx}px)`; };
  const end = (e) => { if (e && e.pointerId !== stickId) return; stickId = null; stick = 0; knob.style.transform = ''; base.style.transform = ''; base.classList.remove('on'); };
  zone.addEventListener('pointerdown', (e) => {
    if (stickId !== null) return; e.preventDefault(); stickId = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch {}
    const c = stage.point(e), b = stage.rect(base), z = stage.rect(zone), h = b.width / 2, x = Math.max(z.left + h + 8, Math.min(z.right - h, c.x)), y = Math.max(z.top + h, Math.min(z.bottom - h - 8, c.y));
    // sentuhan di dalam lingkaran memakai pusat lama supaya langsung berbelok
    const inside = Math.hypot(c.x - b.left - h, c.y - b.top - h) < h; cx = inside ? b.left + h : x;
    if (!inside) base.style.transform = `translate(${x - b.left - h}px,${y - b.top - h}px)`; base.classList.add('on'); move(e);
  });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) move(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, end);
  zone.addEventListener('contextmenu', (e) => e.preventDefault());

  const keys = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'push', KeyW: 'push', ArrowDown: 'brake', KeyS: 'brake', Space: 'jump', KeyE: 'skill', KeyQ: 'ultimate', KeyF: 'item' };
  addEventListener('keydown', (e) => { const a = keys[e.code]; if (!a || (e.code === 'Space' && document.body.dataset.mode !== 'drive')) return; e.preventDefault(); if (!e.repeat) set(a, e.code, true); });
  addEventListener('keyup', (e) => { if (keys[e.code]) set(keys[e.code], e.code, false); });
  const clear = () => { for (const a in src) { src[a].clear(); set(a, 0, false); } for (const a in hits) hits[a] = false; end(); };
  addEventListener('blur', clear); document.addEventListener('visibilitychange', clear);
  return { clear, read() { const raw = stick || (held('left') ? 1 : 0) - (held('right') ? 1 : 0), r = { steer: Math.max(-1, Math.min(1, raw * settings.steer)), push: held('push'), brake: held('brake'), jump: held('jump'), pushHit: !!hits.push, jumpHit: !!hits.jump, skillHit: !!hits.skill, ultimateHit: !!hits.ultimate, itemHit: !!hits.item }; hits.push = hits.jump = hits.skill = hits.ultimate = hits.item = false; return r; } };
}
