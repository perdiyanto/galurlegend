/* Daftar game di halaman #/game dan beranda. Yang paling atas tampil paling dulu.
   Menambah game: taruh foldernya di situs ini (contoh: terkunci/), lalu tambah satu entri di bawah.
   main  = alamat untuk dimainkan di web (boleh dikosongkan kalau hanya ada APK)
   apk   = berkas .apk (boleh dikosongkan kalau hanya bisa dimainkan di web) */
const GAME = [
  {
    nama: 'Terkunci',
    jenis: 'Escape room',
    isi: 'Cari petunjuk, pecahkan teka-teki, lalu temukan jalan keluar dari 50 ruangan yang ceritanya saling bersambung.',
    gambar: 'terkunci/cover.jpg',
    main: 'terkunci/',
    apk: 'terkunci/Terkunci-1.1.apk',
    versi: '1.1',
    ukuran: '0,4 MB',
    android: '7'
  }
];
