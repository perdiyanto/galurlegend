// Pencarian panduan, buka topik dari alamat, daftar resep, kartu dinosaurus, dan kabar di halaman depan.
{
  const $ = i => document.getElementById(i);
  const ikon = n => n < 0 ? '<i class="ikon polos"></i>' : `<i class="ikon" style="--x:${n % 16};--y:${Math.floor(n / 16)}"></i>`;
  const bahan = b => b.map(x => `${x[1]} ${x[0]}`).join(', ');
  const kecil = s => s.toLowerCase();

  // Pencarian
  const q = $('telusur'), h = $('temuan');
  q?.addEventListener('input', () => {
    const s = kecil(q.value.trim()); h.hidden = s.length < 2; if (h.hidden) return;
    const nilai = t => kecil(t[2]).includes(s) ? 3 : kecil(t[3]).includes(s) ? 2 : t[5].includes(s) ? 1 : 0;
    const a = TOPIK.map(t => [nilai(t), t]).filter(x => x[0]).sort((x, y) => y[0] - x[0]).slice(0, 6).map(([, t]) => `<li><a href="${akar}panduan/${t[0]}/#${t[1]}"><b>${esc(t[2])}</b><small>${esc(t[4])}</small></a></li>`);
    const r = RESEP.filter(r => kecil(r[0]).includes(s)).slice(0, 4).map(r => `<li><a href="${akar}panduan/alat/?cari=${encodeURIComponent(r[0])}#resep"><b>${esc(r[0])}</b><small>Resep</small></a></li>`);
    const m = MASAK.filter(r => kecil(r[0]).includes(s)).slice(0, 3).map(r => `<li><a href="${akar}panduan/makanan/#masak"><b>${esc(r[0])}</b><small>Masakan</small></a></li>`);
    h.innerHTML = [...a, ...r, ...m].join('') || '<li class="nihil">Tidak ditemukan. Coba kata lain, misalnya kayu, axe, atau simpan.</li>';
  });

  // Topik: #id membuka topiknya, dan topik yang dibuka bisa dibagikan alamatnya
  const buka = () => { const d = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d?.matches('details')) { d.open = true; d.scrollIntoView(); } };
  for (const d of document.querySelectorAll('.topik details')) d.querySelector('summary').addEventListener('click', () => { if (!d.open) history.replaceState(history.state, '', '#' + d.id); });
  addEventListener('hashchange', buka);

  // Resep dan masakan
  if ($('r-daftar')) {
    for (const j of [...new Set(RESEP.map(r => r[5]))].sort()) $('r-jenis').add(new Option(j, j));
    $('r-cari').value = new URLSearchParams(location.search).get('cari') || '';
    const gambar = () => {
      const s = kecil($('r-cari').value.trim()), j = $('r-jenis').value, a = RESEP.filter(r => (!j || r[5] === j) && (!s || kecil(r[0] + ' ' + bahan(r[3])).includes(s)));
      $('r-jumlah').textContent = a.length ? `${a.length} resep` : 'Tidak ada resep yang cocok. Coba kata lain, misalnya wood atau axe.';
      $('r-daftar').innerHTML = a.map(r => `<li>${ikon(r[1])}<div><b>${esc(r[0])}${r[2] > 1 ? ' ×' + r[2] : ''}</b><span>${esc(bahan(r[3]))}</span><small>${r[4] === 'Tangan' ? 'Tanpa meja kerja' : 'Di Workbench'}${r[6] ? '. ' + esc(r[6]) : ''}</small></div></li>`).join('');
    };
    $('r-cari').addEventListener('input', gambar); $('r-jenis').addEventListener('change', gambar); gambar();
  }
  if ($('m-daftar')) $('m-daftar').innerHTML = MASAK.map(r => `<li>${ikon(r[1])}<div><b>${esc(r[0])}</b><span>${esc(bahan(r[2]))}</span><small>${esc(r[3])}. Hunger +${r[4]}${r[5] ? `, Thirst +${r[5]}` : ''}</small></div></li>`).join('');

  // Dinosaurus tunggangan
  const P = document.querySelector('.pilih');
  if (P) {
    const D = [
      ['Triceratops', 6.5, 120, 'Charge', 'Menerjang lurus, melempar musuh, dan merobohkan pohon kecil.'],
      ['Gallimimus', 9.8, 150, 'Burst', 'Lajunya melonjak 35% selama 4,5 detik. Tunggangan tercepat.'],
      ['Parasaurolophus', 7.9, 125, 'Alert Call', 'Menandai hewan berbahaya sampai 40 meter.'],
      ['Stegosaurus', 4.4, 140, 'Defend', 'Bertahan sehingga luka tinggal seperempatnya.'],
      ['Iguanodon', 7.2, 130, 'Kick', 'Menendang musuh di belakang dan samping.']
    ], koma = n => String(n).replace('.', ',');
    P.innerHTML = D.map((d, i) => `<button type="button" data-i="${i}">${d[0]}</button>`).join('');
    const tampil = i => {
      const d = D[i], g = $('d-gambar'); g.src = `${akar}gambar/${kecil(d[0])}.webp`; g.alt = d[0]; $('d-nama').textContent = d[0];
      $('d-bar').innerHTML = `<dt>Sprint</dt><dd class="bar"><i style="width:${d[1] * 10}%"></i></dd><dd>${koma(d[1])} m/dtk</dd><dt>Stamina</dt><dd class="bar"><i style="width:${d[2] / 1.5}%"></i></dd><dd>${d[2]}</dd>`;
      $('d-isi').innerHTML = `<b>${d[3]}.</b> ${d[4]}`;
      for (const b of P.children) b.setAttribute('aria-pressed', b.dataset.i == i);
    };
    P.addEventListener('click', e => { const b = e.target.closest('button'); if (b) tampil(b.dataset.i); }); tampil(0);
  }

  // Kabar terbaru di halaman depan
  if ($('k-versi')) {
    const e = INFO.event.filter(x => tahap(x) !== 'lewat').sort(urut)[0], m = INFO.maintenance.filter(x => tahap(x) !== 'lewat').sort(urut)[0], v = INFO.riwayat[0];
    $('k-event').textContent = e ? `${e.judul}, ${tahap(e) === 'kini' ? 'sampai ' + tgl(waktu(e.selesai)) : 'mulai ' + tgl(waktu(e.mulai))}` : 'Belum ada event yang dijadwalkan.';
    if (v) $('k-versi').textContent = `${v.versi}, ${hari(v.tanggal)}. ${v.isi[0]}.`;
    $('k-rawat').textContent = m ? `${m.judul}, ${tgl(waktu(m.mulai))}` : 'Tidak ada maintenance yang dijadwalkan.';
  }
  buka();
}
