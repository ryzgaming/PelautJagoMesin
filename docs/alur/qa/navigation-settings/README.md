# Mesin terpadu dan pengaturan Alur

Perubahan atas arahan pemilik: kumpulkan katalog, artefak dan pekerjaan dalam Mesin; hapus Produksi, Tahapan dan Beranda produksi dari UI; perluas pengaturan menurut kategori.

## Batas perubahan

- `mode=mesin` adalah tujuan katalog, sumber versi, dan hasil pekerjaan. Model yang belum disetujui tetap belum masuk katalog.
- Halaman tetap mengatur urutan konten publik; tombol edit kartu mesin menuju detail Mesin. Draf penerbitan dipertahankan antarhalaman.
- Workflow tetap memakai kanvas, Tambah langkah, Aktivitas, Hasil, Riwayat, dan pengiriman snapshot melalui Uji alur.
- Pengaturan: Umum, Tampilan, Halaman & akses, AI & pekerja, Integrasi, Akun. Sebagian pengaturan layanan membuka editor terkait atau panduan host/secrets; tidak mengklaim worker/pembayaran sudah terkonfigurasi.
- URL lama dialihkan tanpa menghapus data/API. Pengelompokan model menggunakan identitas eksplisit; nama tampilan yang sama tidak cukup untuk menggabungkan sumber yang berbeda.
- Tidak ada migrasi database atau publikasi draf pemilik dalam perubahan ini. Tidak ada perubahan model/runtime/workspace mesin.

## Pemeriksaan

- `npm test`: 191 lulus.
- `npm run test --workspace alur-workflow`: 106 lulus.
- `npm run test:publisher-dom`: interaksi draf, simpan, konflik, tayangkan, registrasi tersembunyi, pencarian/penggabungan Mesin, halaman publik dan batas akses.
- `npm run test:alur-navigation-dom`: App React yang sebenarnya, sembilan URL lama, navigasi, Tambah langkah, persistensi draf, tautan pengaturan, sesi pekerjaan, pemuatan ulang dan pemulihan kegagalan; respons pengaturan tertunda tidak menimpa sesi akun baru.
- `npm run check:repo` dan `npm run build`: lulus; build memverifikasi dua artefak dan tiga preview versi.
- `python produksi/yanmar-6aym-wet-r06/tools/verify.py --all`: 4.496 berkas utuh, tidak berubah/hilang.

Pengujian interaksi memakai JSDOM dan API fixture, bukan layanan produksi atau renderer browser. Tidak ada klaim screenshot desktop/HP, WebGL, atau login pemilik pada sesi ini. Infrastruktur preview terkelola belum dapat dipakai untuk pemeriksaan visual. Bukti browser versi terdahulu tidak dipakai sebagai bukti tampilan baru.
