// Dipakai halaman game: memberi tahu alamat server, dan mengalihkan ke halaman status selama maintenance yang menutup game.
{
  const t = s => new Date(s.replace(' ', 'T') + ':00+07:00').getTime(), now = Date.now();
  if (INFO.maintenance.some(m => m.tutup && t(m.mulai) <= now && now < t(m.selesai))) location.replace('../status/');
  window.PSW_APP = { server: INFO.server };
}
