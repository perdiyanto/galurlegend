// Dipakai semua halaman. Isi event dan maintenance diambil dari info.js.
const waktu = s => new Date(s.replace(' ', 'T') + ':00+07:00');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const tgl = d => d.toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
const akar = document.documentElement.dataset.akar || './';
const kini = Date.now();
const tahap = x => kini < waktu(x.mulai) ? 'nanti' : kini < waktu(x.selesai) ? 'kini' : 'lewat';
const urut = (a, b) => waktu(a.mulai) - waktu(b.mulai);
const tutup = INFO.maintenance.find(m => m.tutup && tahap(m) === 'kini');
{
  // Pengumuman maintenance di atas semua halaman
  const m = INFO.maintenance.find(m => tahap(m) === 'kini') || [...INFO.maintenance].sort(urut).find(m => tahap(m) === 'nanti' && waktu(m.mulai) - kini < 3 * 864e5);
  if (m) {
    const a = document.createElement('a');
    a.className = 'umum'; a.href = akar + 'status/';
    a.textContent = tahap(m) === 'kini' ? `${m.judul}: sedang berlangsung, selesai ${tgl(waktu(m.selesai))}` : `${m.judul}: mulai ${tgl(waktu(m.mulai))}`;
    document.body.prepend(a);
  }
  let lanjut = false;
  try { lanjut = Object.keys(localStorage).some(k => k.startsWith('psw.character')); } catch { /* penyimpanan dimatikan */ }
  for (const b of document.querySelectorAll('[data-main]')) {
    if (tutup) { b.textContent = 'Sedang maintenance'; b.href = akar + 'status/'; }
    else if (lanjut && b.dataset.main === 'besar') b.textContent = 'Lanjutkan bermain';
  }
  for (const b of document.querySelectorAll('[data-kontak]')) if (INFO.kontak) { b.hidden = false; b.querySelector('a').href = INFO.kontak; }
  for (const b of document.querySelectorAll('[data-apk]')) { b.hidden = !INFO.apk; if (INFO.apk) for (const l of b.matches('a') ? [b] : b.querySelectorAll('a[download]')) l.href = akar + INFO.apk; }
  for (const b of document.querySelectorAll('[data-apk-tombol]')) b.hidden = !INFO.apk;
  for (const b of document.querySelectorAll('[data-versi]')) b.textContent = INFO.versi;
}
