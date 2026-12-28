// Layar hasil: ringkasan, hadiah, waktu tiap lap, peringkat, dan klasemen kejuaraan.
import { map } from '../maps/index.js';
import { character } from '../characters/roster.js';
import { scooter } from '../scooters/catalog.js';
import { champDone, champRound, standings } from '../progress/champ.js';
import { audio } from '../audio/manager.js';
import { $, el, time, burst, countTo } from './kit.js';
export function createResult({ profile, flow, menu, monsters }) {
  let data = null, pay = null, tab = 'ringkas';
  const pick = (t) => { tab = t; for (const b of document.querySelectorAll('[data-rtab]')) { b.setAttribute('aria-pressed', b.dataset.rtab === t); $('#r-' + b.dataset.rtab).hidden = b.dataset.rtab !== t; } };
  for (const b of document.querySelectorAll('[data-rtab]')) b.addEventListener('click', () => pick(b.dataset.rtab));
  const champ = () => { const c = profile.champ; if (flow.kind !== 'champ' || !c) return; $('#r-poin').replaceChildren(el('p', { textContent: `Setelah ${champRound(c)} dari ${c.maps.length} balapan` }), menu.table(standings(c, monsters), c.hero)); };
  return {
    pick, champ, set(d, p) { data = d; pay = p; },
    show() { // dipanggil sekali ketika panel hasil muncul
      if (!data) return; const d = data, k = flow.kind, cells = [['Waktu total', d.dnf ? 'Tidak selesai' : time(d.time)], ['Lap terbaik', d.laps.length ? time(Math.min(...d.laps)) : '-'], k === 'trial' ? ['Rekor', time(profile.record[d.map].trial)] : ['Item dipakai', String(d.items)], ['Total menang', String(profile.total.wins)]];
      $('#rwho').textContent = `${character(d.id).name} + ${scooter(profile.scooter).name}, ${map(d.map).name}`;
      $('#rgrid').replaceChildren(...cells.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))); $('#rlaps').replaceChildren(...d.laps.map((t, i) => el('li', { textContent: `Lap ${i + 1}  ${time(t)}`, className: t === Math.min(...d.laps) ? 'best' : '' })));
      $('#rpay').replaceChildren(...pay.rows.map((r) => el('li', {}, el('span', { textContent: r.label }), el('b', { textContent: `+${r.coins}` })))); document.querySelector('[data-rtab=poin]').hidden = k !== 'champ'; document.querySelector('[data-rtab=urut]').hidden = k === 'trial'; champ(); pick('ringkas');
      const again = $('#result [data-start]'), next = $('#rnext'), c = profile.champ; again.hidden = k === 'champ'; next.classList.toggle('go', k === 'champ'); next.textContent = k !== 'champ' ? 'Arena berikutnya' : champDone(c) ? 'Lihat juara umum' : 'Balapan berikutnya';
      audio.play('UI/race_result'); countTo($('#rcoin'), 0, pay.total, (n) => `+${n} koin`); setTimeout(() => { if ($('#result').hidden) return; burst($('#rcoin'), { round: true, n: 12, colors: ['#ffd34f', '#ffe9a0'], far: 80 }); if (pay.up) audio.play('UI/level_up'); else audio.play('UI/reward'); }, 760);
      if (!d.dnf && (d.place === 1 || k === 'trial')) for (let i = 0; i < 3; i++) setTimeout(() => { if (!$('#result').hidden) burst($('#rtitle'), { n: 22, far: 260 }); }, 200 + i * 520);
    },
  };
}
