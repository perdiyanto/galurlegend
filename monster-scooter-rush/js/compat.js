// Dijalankan sebelum game, ditulis dengan sintaks lama: peramban atau WebView usang mendapat penjelasan, bukan layar muat yang diam.
(function () {
  if (/MSRApp/.test(navigator.userAgent)) document.documentElement.className += ' app';
  var css = window.CSS && CSS.supports && CSS.supports('width', '1cqw') && CSS.supports('translate', '1px'), gl = false, c = document.createElement('canvas');
  try { gl = !!c.getContext('webgl2'); } catch (e) {} c.width = c.height = 1;
  if (css && gl) return;
  window.msrOld = true; document.addEventListener('DOMContentLoaded', function () { var p = document.querySelector('#load p'); if (p) p.textContent = css ? 'HP ini tidak mendukung WebGL 2, jadi game tidak bisa dijalankan.' : 'Perbarui Android System WebView dan Chrome di Play Store, lalu buka game lagi.'; });
})();
