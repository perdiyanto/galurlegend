/* INFO SITUS. Cukup ubah berkas ini untuk mengatur event, maintenance, dan kabar versi.
   Di GitHub: buka info.js, klik ikon pensil, ubah isinya, lalu Commit changes. Situs ikut berubah dalam beberapa menit.
   Semua waktu ditulis dalam WIB dengan bentuk 'TAHUN-BULAN-TANGGAL JAM:MENIT', contoh '2027-01-31 20:00'. */
const INFO = {
  versi: '1.0.7',

  /* Alamat server multiplayer, contoh 'wss://main.galurlegend.online/ws'. Kosong = multiplayer online belum dibuka. */
  server: '',

  /* Kontak untuk pemain: tautan WhatsApp, Discord, atau 'mailto:alamat@email'. Kosong = tidak ditampilkan. */
  kontak: '',

  /* Kode statistik GoatCounter, yaitu bagian depan alamatnya: 'contoh' untuk contoh.goatcounter.com. Kosong = tidak menghitung apa pun. */
  statistik: 'erdiyan',

  /* Berkas APK, contoh 'unduh/PrimitiveSurvivalWorld-1.0.0.apk'. Kosong = tombol unduh disembunyikan. */
  apk: 'unduh/PrimitiveSurvivalWorld-1.0.7.apk',

  /* EVENT. Yang berlangsung, akan datang, dan selesai dipilah sendiri menurut waktunya. Salin contoh ini ke dalam [ ]:
     { judul: 'Lomba rumah pohon', mulai: '2027-02-01 08:00', selesai: '2027-02-07 22:00', gambar: 'gambar/panjat.webp',
       isi: 'Bangun rumah pohon terbaikmu.', cara: ['Bangun rumahnya', 'Ambil tangkapan layar', 'Kirim ke kami'], hadiah: 'Ditampilkan di halaman depan' }, */
  event: [
  ],

  /* MAINTENANCE. Pengumuman tampil di semua halaman mulai 3 hari sebelumnya.
     tutup: true  = game tidak bisa dibuka selama waktu itu. tutup: false = hanya pengumuman. Salin contoh ini ke dalam [ ]:
     { judul: 'Pembaruan versi 1.1', mulai: '2027-02-10 22:00', selesai: '2027-02-11 01:00', tutup: true, isi: 'Simpananmu tetap aman.' }, */
  maintenance: [
  ],

  /* Masalah yang sudah diketahui. */
  masalah: [
    'Saat menunggang di semak lebat, daun bisa menutupi kamera sebentar.',
    'Hewan kadang berdiri terlalu rapat dengan karaktermu.'
  ],

  /* Riwayat versi, yang terbaru di atas. */
  riwayat: [
    { versi: '1.0.7', tanggal: '2027-01-01', isi: ['Kotak tutorial lebih kecil dan pindah ke sisi kiri, jadi karakter dan objek di depannya tidak tertutup', 'Suara langkah di pasir pantai lebih lembut dan lebih pelan'] },
    { versi: '1.0.6', tanggal: '2027-01-01', isi: ['Pulau baru: Pulau Rimba Tua, hutan lebat dengan kayu besi, jamur cahaya, Rusa Purba, dan Babi Taring Tua', 'Perahu layar di dermaga Pantai Timur untuk menyeberang pulang pergi', 'Tujuh tempat baru dengan peti tersembunyi, dan lima quest baru', 'Peta, navigasi, bangunan, dan peliharaan berfungsi di kedua pulau'] },
    { versi: '1.0.5', tanggal: '2027-01-01', isi: ['Tutorial pemain baru dalam tujuh bagian: bergerak, mengumpulkan bahan, tas, membuat kapak, kondisi tubuh, dan membangun', 'Kemajuan tutorial tersimpan, bisa dilewati kapan saja, dan bisa dilanjutkan nanti', 'Survival Guide di Pengaturan untuk membaca ulang atau memainkan satu bagian'] },
    { versi: '1.0.4', tanggal: '2027-01-01', isi: ['Jumlah bahan di Crafting dan Memasak tidak lagi tertutup di tepi kanan', 'Di HP, daftar bahan tampil di atas deskripsi', 'Tulisan tab yang dipilih terbaca jelas di layar sentuh'] },
    { versi: '1.0.3', tanggal: '2027-01-01', isi: ['Navigasi quest: lacak satu quest dan ikuti rutenya di tanah, minimap, kompas, dan peta', 'Pasang tanda sendiri di peta, atau pilih tempat yang sudah ditemukan sebagai tujuan', 'Berhenti melacak quest sekarang tidak menyala lagi sendiri'] },
    { versi: '1.0.2', tanggal: '2027-01-01', isi: ['Panduan untuk pemain baru: delapan langkah dari berjalan sampai membuat barang pertama', 'Petunjuk singkat saat pertama kali haus, lapar, kehujanan, atau menemukan tempat memancing', 'Tombol Main di situs langsung membuka layar penuh'] },
    { versi: '1.0.1', tanggal: '2027-01-01', isi: ['Lutut karakter tidak lagi menekuk ke samping saat mendaki bukit', 'Lubang di akar Pohon Raksasa sudah ditutup'] },
    { versi: '1.0.0', tanggal: '2027-01-01', isi: ['Primitive Survival World bisa dimainkan di galurlegend.online', 'Waktu muat lebih singkat', 'Cadangan simpanan otomatis, serta simpan dan muat dari berkas di Pengaturan', 'Mode grafis Rendah, Sedang, dan Tinggi, ditambah pilihan batas FPS'] }
  ]
};

/* Jangan diubah. Halaman yang masih tersimpan di browser pengunjung tetap memakai tampilan terbaru. */
{
  const gaya = '8a888fdd', l = document.querySelector('link[href*="gaya.css"]');
  if (l && !l.href.endsWith(gaya)) l.href = l.href.split('?')[0] + '?' + gaya;
}
