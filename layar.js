// Layar penuh untuk game. Browser hanya mengizinkannya tepat setelah pemain mengetuk, jadi masuk() selalu dipanggil dari ketukan.
const Layar = {
  mau: true, // false setelah pemain mematikannya sendiri
  get penuh() { return !!document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches; },
  async masuk() {
    this.mau = true; const d = document.documentElement;
    if (this.penuh || !d.requestFullscreen) return;
    try { await d.requestFullscreen({ navigationUI: 'hide' }); } catch { return; }
    screen.orientation?.lock?.('landscape').catch(() => {});
    navigator.keyboard?.lock?.(['Escape']).catch(() => {}); // Esc dipakai menu game; tahan Esc untuk keluar dari layar penuh
  },
  async keluar() { try { if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* sudah keluar */ } },
  ganti() { if (document.fullscreenElement) { this.mau = false; return this.keluar(); } return this.masuk(); }
};
