// Menampilkan daftar dari game.js
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const tombol = (g, depan) => `<p class="aksi">${g.main ? `<a class="tombol utama" href="${esc(g.main)}">Main${depan ? ' ' + esc(g.nama) : ' di web'}</a>` : ''}${g.apk ? `<a class="tombol" href="${esc(g.apk)}" download>Unduh APK</a>` : ''}</p>`;
const gambar = (g, alt = '') => `<img src="${esc(g.sampul)}" alt="${esc(alt)}" width="1280" height="1200">`;

const satu = GAME[0];
if (satu) {
  document.getElementById('utama').innerHTML = tombol(satu, true);
  document.getElementById('sampul').innerHTML = gambar(satu, `Sampul game ${satu.nama}`);
}
document.getElementById('daftar').innerHTML = GAME.map(g => `<article>
  <div class="info">
    <p class="jenis">${esc(g.jenis)}</p>
    <h3>${esc(g.nama)}</h3>
    <p>${esc(g.isi)}</p>
    ${tombol(g)}
    ${g.apk ? `<p class="kecil">APK versi ${esc(g.versi)}, ${esc(g.ukuran)}, untuk Android ${esc(g.android)} ke atas.</p>` : ''}
  </div>
  ${g.foto?.length ? `<div class="foto" tabindex="0" role="group" aria-label="Tampilan game ${esc(g.nama)}">${g.foto.map((f, i) => `<img src="${esc(f)}" alt="${esc(g.nama)}, tampilan ${i + 1}" width="540" height="960" loading="lazy">`).join('')}</div>` : `<div class="kotak">${gambar(g, `Sampul game ${g.nama}`)}</div>`}
</article>`).join('');
