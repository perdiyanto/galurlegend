// Dipakai halaman game: alamat server, pengalihan saat maintenance, dan layar penuh.
{
  const t = s => new Date(s.replace(' ', 'T') + ':00+07:00').getTime(), now = Date.now();
  let induk = null; try { if (parent !== window && parent.Main) induk = parent; } catch { /* dibingkai situs lain */ }
  if (INFO.maintenance.some(m => m.tutup && t(m.mulai) <= now && now < t(m.selesai))) (induk || window).location.replace(new URL('../status/', location.href).href);
  const L = induk ? induk.Main.layar : Layar;
  window.PSW_APP = { server: INFO.server, layar: L, keluar: () => induk ? induk.Main.tutup() : L.keluar().then(() => { location.href = '../'; }) };
  // Dibuka langsung: ketukan pertama membuat layar penuh. Di layar sentuh, ketukan berikutnya mengembalikannya bila tertutup tombol Kembali.
  let pertama = !induk;
  addEventListener('pointerup', e => { if (L.mau && (pertama || e.pointerType !== 'mouse')) { pertama = false; L.masuk(); } }, true);
}
