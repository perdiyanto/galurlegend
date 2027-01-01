/* Penghitung kunjungan dan permainan lewat GoatCounter, tanpa cookie. Aktif hanya kalau INFO.statistik di info.js terisi.
   Perangkat sendiri tidak ikut dihitung setelah membuka galurlegend.online/#jangan-hitung (buka #hitung-lagi untuk membatalkan). */
{
  const K = 'situs.jangan-hitung', ingat = () => { try { return localStorage.getItem(K) === '1'; } catch { return false; } };
  try {
    if (location.hash === '#jangan-hitung') { localStorage.setItem(K, '1'); alert('Perangkat ini tidak lagi dihitung di statistik.'); }
    if (location.hash === '#hitung-lagi') { localStorage.removeItem(K); alert('Perangkat ini dihitung lagi di statistik.'); }
  } catch { /* penyimpanan dimatikan */ }
  const kode = /^[a-z0-9-]+$/.test(INFO.statistik || '') ? INFO.statistik : '', asal = kode && `https://${kode}.goatcounter.com`;
  const nyala = kode && !ingat() && !navigator.webdriver && /(^|\.)galurlegend\.online$/.test(location.hostname);
  const kirim = (p, t, e) => {
    if (!nyala) return;
    const q = new URLSearchParams({ p, t, s: screen.width, rnd: Math.random().toString(36).slice(2, 7) });
    if (e) q.set('e', 'true');
    const r = document.referrer; if (r && !r.startsWith(location.origin)) q.set('r', r);
    try { const u = `${asal}/count?${q}`; if (!navigator.sendBeacon?.(u)) new Image().src = u; } catch { /* statistik tidak boleh mengganggu game */ }
  };
  let baru = false; try { baru = !Object.keys(localStorage).some(k => k.startsWith('psw.character')); } catch { /* abaikan */ }
  addEventListener('DOMContentLoaded', () => {
    kirim(document.querySelector('link[rel=canonical]') ? new URL(document.querySelector('link[rel=canonical]').href).pathname : location.pathname, document.title);
    document.addEventListener('click', e => { if (e.target.closest?.('a[download]')) kirim('unduh-apk', 'Mengunduh APK', true); });
    if (document.getElementById('stage')) {
      // Di dalam game: masuk dunia dihitung saat karakter benar-benar berada di pulau, bukan saat halaman dibuka.
      let detik = 0, masuk = false;
      const jam = setInterval(() => {
        if (document.hidden || document.body.dataset.screen !== 'play') return;
        if (!masuk) { masuk = true; kirim('main', 'Masuk ke dunia game', true); if (baru) kirim('pemain-baru', 'Pemain baru', true); }
        detik += 5; if (detik >= 600) { kirim('main-10-menit', 'Bermain 10 menit', true); clearInterval(jam); }
      }, 5000);
    }
    // Angka di papan Status. Barisnya baru muncul kalau angkanya memang ada.
    const b = document.querySelector('[data-dimainkan]');
    if (b && kode) fetch(`${asal}/counter/main.json?start=week`).then(r => r.ok ? r.json() : 0).then(d => { const n = Number(String(d?.count).replace(/\D/g, '')); if (n > 0) { b.hidden = false; b.querySelector('strong').textContent = `${n.toLocaleString('id-ID')} kali`; } }).catch(() => {});
  });
  addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-statistik]')) e.hidden = (e.dataset.statistik === 'ya') !== !!kode; });
}
