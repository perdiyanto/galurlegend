/* DAFTAR GAME. Game paling atas tampil besar di bagian depan.
   Menambah game: 1) taruh folder gamenya di situs ini, 2) salin satu entri { ... } di bawah dan ubah isinya.
   sampul  gambar sampul, kira-kira 16:15
   main    alamat untuk dimainkan di web (hapus barisnya kalau hanya ada APK)
   apk     berkas .apk (hapus barisnya kalau hanya bisa dimainkan di web)
   foto    gambar layar HP, boleh kosong: [] */
const GAME = [
  {
    nama: 'Terkunci',
    jenis: 'Escape room',
    isi: 'Kamu terbangun di kamar yang terkunci. Cari petunjuk, gabungkan barang, dan pecahkan teka-teki untuk keluar dari 50 ruangan yang ceritanya saling bersambung.',
    sampul: 'terkunci/sampul.jpg',
    main: 'terkunci/',
    apk: 'terkunci/Terkunci-1.1.apk',
    versi: '1.1',
    ukuran: '0,4 MB',
    android: '7',
    foto: ['terkunci/foto-1.jpg', 'terkunci/foto-2.jpg', 'terkunci/foto-3.jpg', 'terkunci/foto-4.jpg']
  },
  {
    nama: 'Ojol Kusut',
    jenis: 'Simulasi kehidupan 3D',
    isi: 'Jadi driver ojek online di kota kecil yang ramai. Antar penumpang, makanan, dan paket, lalu pakai penghasilannya untuk bensin, makan, serta modif motor. Bisa juga mancing atau main bareng teman. Sekali buka mengunduh sekitar 40 MB.',
    sampul: 'ojol-kusut/sampul.jpg',
    main: 'ojol-kusut/',
    versi: '1.6.0',
    foto: ['ojol-kusut/foto-1.jpg', 'ojol-kusut/foto-2.jpg', 'ojol-kusut/foto-3.jpg', 'ojol-kusut/foto-4.jpg']
  },
  {
    nama: 'Monster Scooter Rush',
    jenis: 'Balapan arcade 3D',
    isi: 'Kayuh skutermu dan balapan 3 lap melawan lima monster lain di tiga arena. Pakai item, Skill, dan Ultimate untuk menyalip, lalu kumpulkan koin untuk membuka monster serta skuter baru.',
    sampul: 'monster-scooter-rush/sampul.jpg',
    main: 'monster-scooter-rush/',
    versi: '0.12.1',
    foto: ['monster-scooter-rush/foto-1.jpg', 'monster-scooter-rush/foto-2.jpg', 'monster-scooter-rush/foto-3.jpg', 'monster-scooter-rush/foto-4.jpg']
  }
];
