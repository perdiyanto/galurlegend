# Galur Legend

Situs belajar Mobile Legends berbahasa Indonesia: statistik, counter, build, draft, dan papan simulasi.

- Situs statis tanpa proses build. Buka `index.html` lewat server lokal: `python3 -m http.server`.
- Statistik diperbarui otomatis setiap Selasa lewat `.github/workflows/perbarui-statistik-ml.yml`.
- Cerita dan tips hero ditulis manual di `alat/catatan-hero.txt`.
- Library game (`#/game`) dibaca dari `game.js`. Untuk menambah game, taruh folder gamenya (dan berkas .apk-nya) di sini, lalu tambah satu entri di `game.js`.
- Data diolah dari [MLBBDex](https://github.com/achedon12/mlbb) (lisensi MIT, lihat `data/LISENSI-mlbbdex.txt`).

Situs penggemar, tidak berafiliasi dengan Moonton. Nama, gambar hero, dan item adalah milik Moonton.
