// Halaman menu di atas panggung 3D: beranda, mode, arena, dan kejuaraan. Halaman baru = satu <section class="page"> + satu entri di PAGES.
import { MAPS, map } from '../maps/index.js';
import { LEVELS } from '../ai/levels.js';
import { character, CHARACTERS } from '../characters/roster.js';
import { scooter } from '../scooters/catalog.js';
import { champDone, champRound, standings } from '../progress/champ.js';
import { CHAMP_POINTS, REWARD } from '../progress/config.js';
import { $, el, btn, time, fmtN, ask } from './kit.js';
const PAGES = { home: '', modes: 'Pilih mode', track: 'Pilih arena', champ: 'Kejuaraan' };

export function createMenu({ profile, flow, launch, go, toast }) {
  let page = 'home';
  const dl = (rows) => el('dl', {}, ...rows.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))));
  const DRAW = {
    home() { const r = profile.rank; $('#lvl b').textContent = r.level; $('#lvl i').style.setProperty('--v', r.max ? 1 : r.have / r.need); $('#lvl').setAttribute('aria-label', `Level ${r.level}, ${r.have} dari ${r.need} pengalaman`); },
    modes() { const c = profile.champ, best = MAPS.filter((m) => profile.record[m.id].trial !== null).length, S = { quick: `${profile.total.wins} kemenangan`, champ: !c ? 'Belum dimulai' : champDone(c) ? 'Selesai, lihat hasilnya' : `Balapan ${champRound(c) + 1} dari ${c.maps.length}`, trial: `Rekor ${best} dari ${MAPS.length} arena` }; for (const k in S) $(`[data-mode-pick=${k}] em`).textContent = S[k]; },
    track() {
      const trial = flow.kind === 'trial'; $('#htitle').textContent = trial ? 'Lawan Waktu' : 'Pilih arena'; $('#foe').hidden = trial;
      $('#maps').replaceChildren(...MAPS.map((m) => { const r = profile.record[m.id], on = m.id === profile.map; return el('button', { 'data-map': m.id, 'aria-pressed': on, on: () => { profile.map = m.id; profile.save(); draw(); } }, el('img', { src: `assets/maps/${m.id}.jpg`, alt: '' }), el('span', { className: 'mt' }, el('b', { textContent: m.name }), el('small', { textContent: m.level, className: m.level === 'Mudah' ? 'easy' : 'mid' })), el('p', { textContent: m.desc }), el('span', { className: 'mr' }, el('i', { textContent: `Terbaik ${time(trial ? r.trial : r.best)}` }), el('i', { textContent: trial ? `Lap ${time(r.trialLap)}` : `Menang ${r.wins}x` })), el('u', { textContent: on ? 'Dipilih' : 'Pilih' }), el('em', { textContent: r.wins ? 'Ditaklukkan' : r.races || r.trial ? 'Pernah dicoba' : 'Baru' })); }));
      for (const b of $('#foe').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.level === profile.level); rider($('#rider'), profile.monster);
    },
    champ() {
      const box = $('#cbody'), c = profile.champ, start = $('#cstart'), fresh = $('#cnew'), M = CHARACTERS.map((x) => x.id); $('#champ').classList.toggle('new', !c); $('#cfoe').hidden = !!c; fresh.hidden = !c;
      const bonus = profile.claimChamp(); if (bonus) flow.champBonus = bonus;
      if (!c) { rider($('#crider'), profile.monster); $('#crider').hidden = false; for (const b of $('#cfoe').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.level === profile.level); start.textContent = 'Mulai kejuaraan'; start.hidden = false; box.replaceChildren(el('div', { className: 'crules' }, el('p', { textContent: `${MAPS.length} balapan, satu di tiap arena. Poin dijumlah, yang tertinggi jadi juara umum.` }), dl([['Poin finis 1-6', CHAMP_POINTS.join(', ')], ['Hadiah juara 1-3', REWARD.champ.join(', ') + ' koin']]), el('p', { textContent: 'Monster dan tingkat lawan terkunci sampai kejuaraan selesai. Skuter boleh diganti.' }))); return; }
      const done = champDone(c), T = standings(c, M), me = T.find((r) => r.id === c.hero), k = champRound(c); $('#crider').hidden = true; start.hidden = done; if (!done) start.textContent = `Balapan ${k + 1}: ${map(c.maps[k]).name}`;
      box.replaceChildren(el('div', { className: 'crounds' }, done ? el('h2', { textContent: me.place === 1 ? 'Kamu juara umum!' : `Kamu peringkat ${me.place}` }) : null, done && flow.champBonus?.coins ? el('p', { className: 'cbonus', textContent: `Hadiah juara umum +${flow.champBonus.coins} koin` }) : null, ...c.maps.map((m, i) => { const r = c.results[i], p = r ? r.indexOf(c.hero) + 1 : 0; return el('div', { className: 'cr' + (i === k ? ' next' : '') }, el('img', { src: `assets/maps/${m}.jpg`, alt: '' }), el('b', { textContent: map(m).name }), el('span', { textContent: r ? `Ke-${p}, +${CHAMP_POINTS[p - 1]}` : i === k ? 'Berikutnya' : 'Menunggu' })); }), done ? null : el('p', { textContent: `Lawan ${LEVELS[c.level].name}, memakai ${character(c.hero).name}` })), table(T, c.hero));
    },
  };
  const table = (T, hero) => el('table', { className: 'ctable' }, el('tbody', {}, ...T.map((r) => el('tr', { className: r.id === hero ? 'me' : '' }, el('td', { textContent: r.place }), el('td', {}, Object.assign(el('img', { src: character(r.id).icon, alt: '' }), { style: `background:${character(r.id).materials.accent}` }), character(r.id).name), el('td', { textContent: `${r.points} poin` })))));
  const rider = (b, id) => b.replaceChildren(el('img', { src: character(id).icon, alt: '' }), el('img', { src: scooter(profile.scooter).icon, alt: '' }), el('span', { textContent: `${character(id).name} + ${scooter(profile.scooter).name.replace(' Scooter', '')}` }), el('small', { textContent: 'Ganti' }));
  function draw() { for (const s of document.querySelectorAll('.page')) s.hidden = s.id !== page; document.body.dataset.page = page; $('#htitle').textContent = PAGES[page]; DRAW[page](); $('#coins b').textContent = fmtN(profile.coins); }
  for (const box of [$('#foe'), $('#cfoe')]) for (const l of Object.values(LEVELS)) box.append(btn(l.name, () => { profile.level = l.id; profile.save(); draw(); }, '', { 'data-level': l.id }));
  for (const b of document.querySelectorAll('[data-mode-pick]')) b.addEventListener('click', () => { const k = b.dataset.modePick; if (k === 'champ') go('champ'); else { flow.kind = k; go('track'); } });
  $('#cstart').addEventListener('click', () => { if (!profile.champ) { profile.startChamp(); flow.champBonus = null; } launch('champ'); });
  $('#cnew').addEventListener('click', async () => { const c = profile.champ; if (!champDone(c) && !await ask('Mulai ulang kejuaraan?', `Hasil ${champRound(c)} balapan yang sudah dijalani akan dihapus.`, 'Mulai ulang')) return; profile.dropChamp(); flow.champBonus = null; draw(); });
  return { draw, table, show(p) { const changed = p !== page; page = p; draw(); if (changed) { const s = $('#' + p); s.classList.remove('in'); void s.offsetWidth; s.classList.add('in'); } }, has: (p) => p in PAGES, get page() { return page; } };
}
