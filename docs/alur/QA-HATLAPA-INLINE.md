# Hatlapa langsung di panel Mesin — 29 November 2026

Pemilik menolak kartu yang hanya membuka workspace eksternal. Perubahan ini mengimpor model sebenarnya dari Site Hatlapa versi 5 (`afd950e00b0cb16c1e802148e02860bb53372bf6`) ke paket repo dan mendaftarkan preview lokal di Alur. Pengaturan berbagi Site asal, katalog, harga, dan publikasi pemilik tidak diubah.

## Hasil yang diperiksa

- Build menghasilkan empat preview versi: tiga Yanmar dan satu Hatlapa. Model Hatlapa dimuat melalui `ui-workspace/index.html` lokal; shell katalog/login Site lama tidak dipakai.
- Pemeriksa independen `publisher_public` membandingkan Three.js sumber asli dengan hasil impor: 24 rakitan, 67 subbagian bernama, 464 mesh; buffer geometri, transform dan material tetap sama. Tes paket membandingkan 24 kondisi termasuk terpasang, urai, potongan/X-ray, 20 frame gerak dan reset.
- Tujuh mode, BOM/tree, pemilihan, bongkar/pasang, tekanan, emergency stop, lima siklus urai/reset, raycast dan 720 sampel mekanisme lulus. Renderer dan OrbitControls ditiru pada harness; ini bukan bukti kualitas render GPU.
- Pemeriksaan output build menemukan 19 berkas sesuai checksum/ukuran dan 21 referensi HTML/modul/model yang terselesaikan. Pustaka 3D dan data model disajikan lokal. Fallback tanpa Three.js memakai gambar lokal dan menonaktifkan kontrol.
- Tes DOM React memeriksa Hatlapa di panel Mesin yang sama, perpindahan mesin/versi, jumlah dalam satuan rakitan, serta tidak adanya publikasi otomatis. Model yang hanya mempunyai tautan luar tetap berstatus belum tersedia untuk preview.
- Middleware tetap membatasi halaman dan aset `/alur/` kepada admin. Pengujian akses, 209 tes utama, tes workflow dan regresi DOM penerbitan/navigasi/perpustakaan lulus. `check:repo` juga memverifikasi aset Yanmar tetap sama.

## Batas pemeriksaan

Preview browser gagal dimulai: `relay could not open browser port 4173: timed out waiting for relay readiness`. Alat browser interaktif juga gagal saat inisialisasi: `the gaas-browser node_repl sandbox cannot be disabled`. Karena itu tidak ada screenshot desktop/HP baru, klaim render WebGL, performa, atau uji HP fisik dari sesi ini. Screenshot pada arsip paket adalah bukti historis dan diberi label demikian.

Ketelitian OEM dan kelayakan katalog tetap belum diverifikasi. Ini integrasi model sumber yang sama, bukan revisi bentuk atau QA teknik baru.

## Pengulangan

Jalankan `npm run test:hatlapa-import`, `npm run test:machine-library-dom`, `npm test`, `npm run check:repo`, dan `npm run build`. Pemeriksaan byte lengkap paket tersedia di `produksi/hatlapa-v150-r01/agensi/qa/import-v1/integrity.cjs`; ambil PNG Git LFS terlebih dahulu. Versi sumber model dipatok melalui registry setelah commit paket, sehingga AI lain dapat mengambil baseline yang sama.
