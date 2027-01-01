// Dipakai semua halaman. Isi event dan maintenance diambil dari info.js.
const waktu = s => new Date(s.replace(' ', 'T') + ':00+07:00');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const tgl = d => d.toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
const hari = s => new Date(s + 'T12:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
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
// Lampu status di halaman depan dan halaman status
if (document.getElementById('c-web')) {
  const isi = (i, t, w) => { const e = document.getElementById(i); if (e) { e.textContent = t; e.style.setProperty('--w', w); } }, ket = t => { const e = document.getElementById('s-isi'); if (e) e.textContent = t; };
  const H = '#58c27d', M = '#ff6b45', A = '#8fa499';
  if (tutup) isi('c-web', 'Ditutup sementara', M);
  else fetch(akar + 'main/app.js', { method: 'HEAD', cache: 'no-store' }).then(r => { if (!r.ok) throw 0; ket('Game bisa dimainkan seperti biasa.'); isi('c-web', 'Bisa dimainkan', H); }).catch(() => { ket('Game tidak bisa dihubungi dari perangkatmu. Periksa internetmu, lalu muat ulang halaman ini.'); isi('c-web', 'Tidak bisa dihubungi', M); });
  if (!INFO.server) isi('c-net', 'Belum dibuka', A);
  else fetch(INFO.server.replace(/^ws/, 'http').replace(/\/ws$/, '/health'), { cache: 'no-store' }).then(r => r.json()).then(d => isi('c-net', `Online, ${Number(d.online) || 0} pemain`, H)).catch(() => isi('c-net', 'Tidak bisa dihubungi', M));
  isi('c-apk', INFO.apk ? '' : 'Masih diuji', INFO.apk ? H : A);
  const c = document.getElementById('c-apk');
  if (c && INFO.apk) { const a = document.createElement('a'); a.href = akar + INFO.apk; a.download = ''; a.textContent = `Unduh APK ${INFO.versi}`; c.replaceChildren(a); }
}
// Tombol Main membuka game di atas halaman ini, langsung layar penuh. Pindah halaman biasa akan membatalkan layar penuh.
const Main = {
  layar: Layar, bingkai: null,
  buka() {
    if (this.bingkai) return;
    const alamat = new URL(akar + 'main/', location.href).href, f = this.bingkai = document.createElement('iframe');
    this.y = scrollY; f.id = 'game'; f.title = 'Primitive Survival World'; f.allow = 'fullscreen; autoplay; gamepad; screen-wake-lock'; f.src = alamat;
    f.addEventListener('load', () => { this.tepi(); f.contentWindow.focus(); });
    this.vp = document.querySelector('meta[name=viewport]'); this.vpLama = this.vp.content; this.vp.content += ', viewport-fit=cover';
    for (const v of document.querySelectorAll('video')) v.pause();
    document.documentElement.classList.add('bermain'); document.body.append(f);
    Layar.masuk(); history.pushState({ main: 1 }, '', alamat);
  },
  /** Jarak aman dari lubang kamera diteruskan ke game, karena bingkai tidak selalu menerimanya. */
  tepi() {
    const r = this.bingkai?.contentDocument?.documentElement; if (!r) return;
    const p = document.createElement('div'); p.id = 'ukur'; p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(p);
    const c = getComputedStyle(p); for (const [k, v] of [['--st', c.paddingTop], ['--sr', c.paddingRight], ['--sb', c.paddingBottom], ['--sl', c.paddingLeft]]) r.style.setProperty(k, v); p.remove();
  },
  tutup() { if (this.bingkai) history.back(); },
  lepas() {
    const f = this.bingkai; if (!f) return; this.bingkai = null;
    try { f.contentWindow.__pswPause?.(); } catch { /* game belum siap */ }
    f.remove(); Layar.keluar(); this.vp.content = this.vpLama; document.documentElement.classList.remove('bermain'); scrollTo({ top: this.y, behavior: 'instant' });
    for (const b of document.querySelectorAll('[data-main=besar]')) if (!tutup && Object.keys(localStorage).some(k => k.startsWith('psw.character'))) b.textContent = 'Lanjutkan bermain';
  }
};
window.Main = Main;
addEventListener('popstate', () => { if (location.pathname.endsWith('/main/')) Main.buka(); else Main.lepas(); });
for (const e of ['resize', 'orientationchange']) addEventListener(e, () => setTimeout(() => Main.tepi(), 300));
if (!tutup) document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.href !== new URL(akar + 'main/', location.href).href) return; e.preventDefault(); Main.buka(); });
