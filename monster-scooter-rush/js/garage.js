// Ruang pamer 3D bersama untuk Garasi, Monster, Skuter, Toko, dan Koleksi: satu panel, isi berbeda tiap tab.
import { CHARACTERS, character } from './characters/roster.js';
import { STATS } from './characters/stats.js';
import { ABILITIES } from './abilities/config.js';
import { dress } from './characters/library.js';
import { SCOOTERS, scooter, PARTS, ROWS, hex, UPGRADE, nextCost, scooterStats } from './scooters/catalog.js';
import { MONSTER_PRICE, PART_PRICE } from './progress/config.js';
import { MAPS } from './maps/index.js';
import { audio } from './audio/manager.js';
import { $, el, btn, fmtN as fmt, ask, burst, countTo, time } from './ui/kit.js';
const ACC = ['lamp', 'wings', 'sticker', 'charm', 'trail'], KUSTOM = ['deck', 'pattern', 'ornament', 'wheel', 'wheelFx', 'bar'], row = (k) => ROWS.find((r) => r.key === k), nameOf = (k, id) => row(k).options.find((o) => o[0] === id)[1];
// halaman -> judul, tab, dan apakah tombol Konfirmasi tampil. Halaman baru cukup menambah entri
const PAGES = {
  garage: { title: 'Garasi', start: 'skuter', confirm: true, tabs: [['monster', 'Monster'], ['skuter', 'Skuter'], ['tampilan', 'Tampilan'], ['upgrade', 'Upgrade']] },
  character: { title: 'Monster', start: 'monster', tabs: [] }, scooter: { title: 'Skuter', start: 'skuter', tabs: [['skuter', 'Model'], ['tampilan', 'Tampilan'], ['upgrade', 'Upgrade']] },
  shop: { title: 'Toko', start: 'c-monster', shop: true, tabs: [['c-monster', 'Monster'], ['c-skuter', 'Skuter'], ['c-aksesori', 'Aksesori'], ['c-kustom', 'Kustom']] },
  collection: { title: 'Koleksi', start: 'c-monster', tabs: [['c-monster', 'Monster'], ['c-skuter', 'Skuter'], ['c-aksesori', 'Aksesori'], ['c-kustom', 'Kustom'], ['rekor', 'Rekor']] },
};

// hero(id) -> Racer detail; onConfirm dipanggil setelah pilihan tersimpan; go(halaman) dari menu
export function createGarage({ profile, hero, rig, trail, toast, onConfirm, go: open_ }) {
  let page = 'garage', tab = 'skuter', part = 0, monster = profile.monster, view = profile.scooter, solo = { tampilan: true, 'c-skuter': true, 'c-aksesori': true, 'c-kustom': true }, look = null, item = null, racer = null, open = false, asked = 0, cheer = 0; const body = $('#gbody');
  const warn = () => { if (!profile.saved) toast('Penyimpanan perangkat diblokir di sini, jadi perubahan hilang saat game ditutup.'); }, shownCoins = () => { $('#coins b').textContent = fmt(profile.coins); };
  // look = komponen yang sedang dicoba: { key, id }, tampil di model tetapi belum dipasang
  const wear = () => look ? { ...profile.look(view), [look.key]: look.id } : profile.look(view);

  async function show() {
    const my = ++asked, id = monster; let r; try { r = await hero(id); } catch { toast('Monster gagal dimuat, coba lagi'); return; } if (my !== asked || !open) return;
    if (racer && racer !== r) hide(); if (racer !== r) { racer = r; r.play('Ride'); } r.root.visible = true; refresh();
  }
  function refresh() { if (!racer) return; dress(racer, wear()); const s = !!solo[tab]; racer.root.traverse((o) => { if (o.isMesh && !o.userData.scooter && !racer.stars.children.includes(o)) o.visible = !s; }); rig.garage(s); $('#peek').setAttribute('aria-pressed', s); $('#peek').textContent = s ? 'Tampilkan monster' : 'Skuter saja'; }
  function hide() { if (!racer) return; clearTimeout(cheer); racer.root.traverse((o) => { if (o.isMesh) o.visible = true; }); racer.play(null); racer.root.visible = false; racer = null; trail.clear(); }
  function celebrate() { if (!racer) return; clearTimeout(cheer); const r = racer; r.play('Victory'); cheer = setTimeout(() => { if (racer === r) r.play('Ride'); }, 1900); }

  // satu pintu untuk semua pembelian: konfirmasi -> bayar -> efek
  async function purchase(name, price, pay, after) {
    if (profile.coins < price) { audio.play('UI/deny'); toast(`Koin belum cukup, kurang ${fmt(price - profile.coins)}`); return false; }
    if (!await ask(`Beli ${name}?`, `Harga ${fmt(price)} koin. Sisa koinmu nanti ${fmt(profile.coins - price)}.`, 'Beli')) return false;
    const c = profile.coins; if (!pay()) { audio.play('UI/deny'); toast('Pembelian gagal, koin tidak berkurang'); return false; }
    audio.play('UI/purchase'); after?.(); draw(); refresh(); countTo($('#coins b'), c, profile.coins, fmt, false); burst($('#coins'), { round: true, n: 10, colors: ['#ffd34f'], far: 60 }); burst($('#garage'), { n: 24, far: 220 }); if (!solo[tab]) celebrate(); toast(`${name} jadi milikmu!`); warn(); return true;
  }
  const buyMonster = (id) => purchase(character(id).name, MONSTER_PRICE[id], () => profile.buyChar(id)), buyScooter = (id) => purchase(scooter(id).name, scooter(id).price, () => profile.buy(id)), buyPart = (k, id) => purchase(`${row(k).label} ${nameOf(k, id)}`, PART_PRICE[k], () => profile.buyPart(k, id));
  const need = (price) => profile.coins < price ? `Koin kurang ${fmt(price - profile.coins)}. Ikut balapan untuk menambah.` : null;

  const bars = (value, base) => el('div', { className: 'gstats' }, ...STATS.map(([k, label]) => { const i = el('i'); i.style.setProperty('--v', value[k] / 10); i.style.setProperty('--b', base[k] / 10); return el('div', { 'aria-label': `${label} ${(+value[k]).toFixed(1)} dari 10` }, el('span', { textContent: label }), i); })), statBars = (id) => bars(scooterStats(id, profile.levels[id]), scooter(id).stats);
  const tag = (own, used, price) => el('span', { className: 'tag' + (own ? ' own' : ''), textContent: used ? 'Dipakai' : own ? 'Milikmu' : `${fmt(price)} koin` }), head = (name, t) => el('div', { className: 'ghead' }, el('h2', { textContent: name }), t);
  const setMonster = (id) => { monster = id; draw(); show(); }, setView = (id) => { view = id; look = null; draw(); refresh(); };
  const monsterInfo = (id) => { const d = character(id), a = ABILITIES[id], line = (t, s) => el('div', {}, el('b', { textContent: t }), el('span', { textContent: `${s.name}. ${s.desc}` })); return [bars(d.stats, d.stats), el('div', { className: 'abil-info' }, line('Skill', a.skill), line('Ultimate', a.ultimate))]; };
  const DRAW = {
    monster() {
      const d = character(monster), own = profile.hasChar(monster), used = own && profile.monster === monster, price = MONSTER_PRICE[monster], poor = !own && profile.coins < price;
      return [el('div', { className: 'grid6' }, ...CHARACTERS.map((c) => el('button', { 'aria-pressed': c.id === monster, 'data-monster': c.id, className: profile.hasChar(c.id) ? '' : 'lock', on: () => setMonster(c.id) }, el('img', { src: c.icon, alt: c.name })))), head(d.name, tag(own, used, price)), el('p', { textContent: poor ? need(price) : `Karakter ${d.trait.toLowerCase()}` }),
        el('div', { className: 'acts' }, own ? btn(used ? 'Terpilih' : 'Pilih', () => { profile.select(monster, profile.scooter); audio.play('UI/confirm'); draw(); celebrate(); warn(); }, 'main', { id: 'mselect', disabled: used }) : btn('Beli', () => buyMonster(monster), 'main', { id: 'mbuy', disabled: poor })), ...monsterInfo(monster)];
    },
    skuter() {
      const d = scooter(view), own = profile.owns(view), used = own && profile.scooter === view, poor = !own && profile.coins < d.price;
      return [el('div', { className: 'strip' }, ...SCOOTERS.map((s) => el('button', { 'aria-pressed': s.id === view, 'data-scooter': s.id, className: profile.owns(s.id) ? '' : 'lock', on: () => setView(s.id) }, el('img', { src: s.icon, alt: s.name })))),
        head(d.name, tag(own, used, d.price)), el('p', { textContent: poor ? need(d.price) : d.desc }), statBars(view),
        el('div', { className: 'acts' }, own ? btn(used ? 'Terpilih' : 'Pilih', () => { profile.select(profile.monster, view); audio.play('UI/confirm'); draw(); celebrate(); warn(); }, 'main', { id: 'gselect', disabled: used }) : btn('Beli', () => buyScooter(view), 'main', { id: 'gbuy', disabled: poor }), btn('Ubah', () => go('tampilan'), '', { id: 'gcustom' }), btn('Upgrade', () => go('upgrade'), '', { id: 'gupgrade' }))];
    },
    tampilan() {
      const now = wear(); if (!profile.owns(view)) return locked('mengubah tampilannya');
      return [el('div', { className: 'sub', role: 'group', 'aria-label': 'Bagian' }, ...PARTS.map((p, i) => btn(p.tab, () => { part = i; look = null; draw(); refresh(); }, '', { 'aria-pressed': i === part }))),
        ...PARTS[part].rows.flatMap((r) => [el('div', { className: 'row' }, el('span', { textContent: `${r.label}: ${nameOf(r.key, now[r.key])}` }), el('div', { className: 'strip', 'data-row': r.key }, ...r.options.map(([id, name]) => { const own = profile.hasPart(r.key, id), b = el('button', { 'data-opt': id, 'aria-pressed': now[r.key] === id, className: (r.color ? 'sw' : '') + (own ? '' : ' lock'), on: () => { if (own) { look = null; profile.customize(view, r.key, id); warn(); } else look = { key: r.key, id }; draw(); refresh(); } }, r.color ? null : name); if (r.color) { b.style.setProperty('--c', hex(id)); b.setAttribute('aria-label', name); } else if (!own) b.setAttribute('aria-label', `${name}, terkunci`); return b; }))),
          look?.key === r.key ? el('div', { className: 'trybar' }, el('span', { textContent: `Mencoba ${nameOf(look.key, look.id)}` }), btn(`Beli ${PART_PRICE[r.key]}`, async () => { const q = look; if (await buyPart(q.key, q.id)) { look = null; profile.customize(view, q.key, q.id); draw(); refresh(); } }, 'main', { id: 'pbuy' })) : null]),
        btn('Pulihkan tampilan bawaan', () => { look = null; profile.restore(view); draw(); refresh(); }, 'mini', { id: 'grestore' })];
    },
    upgrade() {
      if (!profile.owns(view)) return locked('meng-upgrade'); const lv = profile.levels[view];
      return [el('h2', { textContent: scooter(view).name }), ...STATS.map(([k, label]) => { const c = nextCost(lv[k]); return el('div', { className: 'up' }, el('div', {}, el('span', { textContent: `${label}, level ${lv[k]}/${UPGRADE.max}` }), el('div', { className: 'pips', 'aria-hidden': 'true' }, ...[...Array(UPGRADE.max)].map((_, i) => el('i', { className: i < lv[k] ? 'on' : '' })))), btn(c === null ? 'Maks' : `${c} koin`, () => { if (profile.upgrade(view, k)) { audio.play('UI/upgrade'); draw(); burst(body.querySelector(`[data-up=${k}]`), { n: 12, far: 70 }); warn(); } else { audio.play('UI/deny'); toast('Koin belum cukup'); } }, 'main', { 'data-up': k, disabled: c === null || c > profile.coins, 'aria-label': c === null ? `${label} sudah maksimal` : `Naikkan ${label}, ${c} koin` })); })];
    },
    // ---- Toko & Koleksi: kartu yang sama; Toko menjual, Koleksi memperlihatkan yang terbuka dan terkunci ----
    'c-monster'() { const shop = PAGES[page].shop, own = profile.hasChar(monster), price = MONSTER_PRICE[monster]; return [top(head(character(monster).name, tag(own, profile.monster === monster, price)), offer(own, price, 'mbuy', () => buyMonster(monster), shop, shop ? null : btn('Lihat animasi', () => open_('studio', { monster }), '', { id: 'cstudio' }))), ...(shop ? [] : [count(CHARACTERS.filter((c) => profile.hasChar(c.id)).length, CHARACTERS.length, 'monster')]), cards(CHARACTERS.map((c) => ({ key: c.id, attr: 'data-monster', icon: c.icon, name: c.name, own: profile.hasChar(c.id), price: MONSTER_PRICE[c.id], on: monster === c.id, tap: () => setMonster(c.id) }))), ...monsterInfo(monster)]; },
    'c-skuter'() { const shop = PAGES[page].shop, own = profile.owns(view), d = scooter(view); return [top(head(d.name, tag(own, profile.scooter === view, d.price)), offer(own, d.price, 'gbuy', () => buyScooter(view), shop)), ...(shop ? [] : [count(profile.owned.size, SCOOTERS.length, 'skuter')]), cards(SCOOTERS.map((s) => ({ key: s.id, attr: 'data-scooter', icon: s.icon, name: s.name.replace(' Scooter', ''), own: profile.owns(s.id), price: s.price, on: view === s.id, tap: () => setView(s.id) }))), statBars(view)]; },
    'c-aksesori': () => parts(ACC, 'aksesori'), 'c-kustom': () => parts(KUSTOM, 'komponen'),
    rekor() { const t = profile.total, r = profile.rank, D = (rows) => el('dl', { className: 'rekor' }, ...rows.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))); return [el('h2', { textContent: `Level ${r.level}` }), el('p', { textContent: r.max ? 'Level tertinggi tercapai.' : `${r.have} dari ${r.need} pengalaman menuju level ${r.level + 1}.` }), D([['Balapan', t.races], ['Menang', t.wins], ['Podium', t.podiums], ['Juara umum', t.champs], ['Koin', fmt(profile.coins)], ['Item dipakai', t.items], ['Monster', `${profile.chars.size}/${CHARACTERS.length}`], ['Skuter', `${profile.owned.size}/${SCOOTERS.length}`]]), ...MAPS.map((m) => { const q = profile.record[m.id]; return el('div', { className: 'row' }, el('span', { textContent: m.name }), D([['Waktu terbaik', time(q.best)], ['Lawan Waktu', time(q.trial)], ['Lap terbaik', time([q.lap, q.trialLap].filter(Boolean).sort((a, b) => a - b)[0])]])); })]; },
  };
  const count = (a, b, what) => el('p', { textContent: `${a} dari ${b} ${what} terbuka` });
  const offer = (own, price, id, buy, shop, extra = null) => shop ? el('div', { className: 'acts' }, btn(own ? 'Sudah dimiliki' : profile.coins < price ? `Kurang ${fmt(price - profile.coins)} koin` : 'Beli', buy, 'main', { id, disabled: own || profile.coins < price })) : own ? extra && el('div', { className: 'acts' }, extra) : el('div', { className: 'acts' }, btn('Buka di Toko', () => open_('shop', { tab, monster, view, item }), 'main', { id: 'toshop' }), extra);
  const top = (...n) => el('div', { className: PAGES[page].shop ? 'gtop shop' : 'gtop' }, ...n.filter(Boolean)); // di layar pendek nama dan tombol Beli sebaris
  const cards = (list) => el('div', { className: PAGES[page].shop ? 'cards line' : 'cards' }, ...list.map((c) => el('button', { 'aria-pressed': c.on, [c.attr]: c.key, className: c.own ? '' : 'lock', on: c.tap }, c.icon ? el('img', { src: c.icon, alt: '' }) : null, el('b', { textContent: c.name }), el('small', { textContent: c.own ? 'Terbuka' : PAGES[page].shop ? `${c.price} koin` : 'Terkunci' }))));
  function parts(keys, what) { // dicoba langsung pada skuter yang sedang dipakai
    const shop = PAGES[page].shop; if (!item || !keys.includes(item.key)) { const all = keys.flatMap((k) => row(k).options.filter((o) => o[0] !== 'tanpa').map((o) => ({ key: k, id: o[0] }))); item = all.find((q) => !profile.hasPart(q.key, q.id)) || all[0]; }
    look = item; const { key, id } = item, own = profile.hasPart(key, id), on = profile.look(view)[key] === id, all = keys.flatMap((k) => row(k).options.filter((o) => o[0] !== 'tanpa').map((o) => [k, o[0]]));
    return [head(`${row(key).label} ${nameOf(key, id)}`, tag(own, on, PART_PRICE[key])), own ? el('div', { className: 'acts' }, btn(on ? 'Terpasang' : `Pasang di ${scooter(view).name}`, () => { profile.customize(view, key, id); audio.play('UI/confirm'); draw(); refresh(); warn(); }, 'main', { id: 'pwear', disabled: on })) : offer(false, PART_PRICE[key], 'pbuy', () => buyPart(key, id), shop), ...(shop ? [] : [count(all.filter(([k, o]) => profile.hasPart(k, o)).length, all.length, what)]),
      ...keys.map((k) => el('div', { className: 'row' }, el('span', { textContent: row(k).label }), el('div', { className: 'chips' }, ...row(k).options.filter((o) => o[0] !== 'tanpa').map(([o, name]) => { const have = profile.hasPart(k, o); return el('button', { 'data-part': `${k}:${o}`, 'aria-pressed': k === key && o === id, className: have ? '' : 'lock', on: () => { item = { key: k, id: o }; draw(); refresh(); } }, el('b', { textContent: name }), el('small', { textContent: have ? 'Terbuka' : shop ? `${PART_PRICE[k]} koin` : 'Terkunci' })); }))))];
  }
  const locked = (what) => [el('h2', { textContent: scooter(view).name }), el('p', { textContent: `Skuter ini belum kamu miliki. Beli dulu untuk ${what}.` }), btn('Lihat skuter', () => go('skuter'), 'main')];
  function draw() { // pertahankan posisi gulir tiap baris pilihan
    const top = body.scrollTop, key = (s, i) => s.dataset.row || 'k' + i, keep = new Map([...body.querySelectorAll('.strip,.line')].map((s, i) => [key(s, i), s.scrollLeft])), sig = page + tab + part, same = body.dataset.tab === sig; body.replaceChildren(...DRAW[tab]().filter(Boolean)); body.dataset.tab = sig; body.scrollTop = same ? top : 0;
    [...body.querySelectorAll('.strip,.line')].forEach((s, i) => { const on = s.querySelector('[aria-pressed=true]'); s.scrollLeft = same ? keep.get(key(s, i)) ?? 0 : on ? on.offsetLeft - s.offsetLeft - (s.clientWidth - on.offsetWidth) / 2 : 0; });
    for (const b of document.querySelectorAll('[data-gtab]')) b.setAttribute('aria-pressed', b.dataset.gtab === tab); shownCoins(); const ok = profile.owns(view) && profile.hasChar(monster); $('#confirm').hidden = !PAGES[page].confirm; $('#confirm').disabled = !ok; $('#confirm').textContent = ok ? 'Konfirmasi' : 'Belum dimiliki';
  }
  function go(t) { tab = t; if (!t.startsWith('c-a') && !t.startsWith('c-k')) look = null; else view = profile.scooter; draw(); refresh(); }
  $('#peek').addEventListener('click', () => { solo[tab] = !solo[tab]; refresh(); });
  $('#confirm').addEventListener('click', () => { if (profile.select(monster, view)) { audio.play('UI/confirm'); warn(); onConfirm(); } });
  return { get racer() { return racer; }, get state() { return { page, tab, monster, view, solo: !!solo[tab], trying: look }; }, has: (p) => p in PAGES,
    enter(p = 'garage', o = {}) { const P = PAGES[p]; open = true; page = p; monster = o.monster || profile.monster; view = o.view || profile.scooter; item = o.item || null; look = null; part = 0; $('#htitle').textContent = P.title; $('.gtabs').hidden = !P.tabs.length; $('.gtabs').replaceChildren(...P.tabs.map(([id, name]) => btn(name, () => go(id), '', { 'data-gtab': id }))); go(o.tab || P.start); show(); }, leave() { open = false; asked++; hide(); } };
}
