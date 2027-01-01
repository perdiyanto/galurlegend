# galurlegend.online

Situs resmi Primitive Survival World. Situs statis tanpa proses build, dilayani GitHub Pages dari cabang `main`. Coba di komputer: `python3 -m http.server`.

## Mengatur event, maintenance, dan kabar

Semuanya ada di **`info.js`**, lengkap dengan contoh yang bisa disalin. Di GitHub: buka berkasnya, klik ikon pensil, ubah, lalu Commit changes. Perubahan tampil dalam beberapa menit.

| Yang diatur | Bagian di `info.js` |
|---|---|
| Event | `event` |
| Maintenance, termasuk menutup game sementara | `maintenance` |
| Riwayat versi dan masalah yang diketahui | `riwayat`, `masalah` |
| Server multiplayer, kontak, dan berkas APK | `server`, `kontak`, `apk` |

## Isi folder

- `main/` game siap pakai. Jangan diubah langsung; berkas ini hasil build dari proyek game.
- `panduan/`, `event/`, `status/`, `privasi/` halaman situs. `gaya.css` dan `situs.js` dipakai bersama.
- `panduan/data.js` resep yang diambil dari data game.
- `panduan/<kategori>/` topik per kategori. `panduan/topik.js` dipakai pencarian, `panduan/forum.js` menjalankan pencarian dan daftar resep.

Situs lama (library game) tersimpan di cabang `arsip-situs-lama`.
