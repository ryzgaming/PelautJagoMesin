# Hatlapa V150 — impor viewer Site v5

Model prosedural yang sudah ada di Site pemilik kini tersedia sebagai paket lokal repo untuk **Alur → Mesin → Preview**. Ini bukan pembuatan ulang bentuk mesin. Sumber berasal dari commit `afd950e00b0cb16c1e802148e02860bb53372bf6`; pengaturan berbagi dan isi Site asal tidak diubah.

## Batas folder

- `model/`: casting numerik, inventaris hasil pengukuran runtime, gambar fallback dan manifest/hash. Tidak ada kode UI di sini. Tidak tersedia GLB atau master Blender.
- `runtime/`: generator geometri prosedural, mekanisme/animasi/frame loop dan vendor Three.js. Nilai geometri serta perhitungan gerak sumber dipertahankan; callback menyerahkan pembuatan kontrol/readout ke UI.
- `ui-workspace/`: halaman viewer, shell, panel, kontrol, gaya dan pemuat data. `index.html` adalah viewer langsung, bukan halaman katalog Site. `minimal.html` merupakan entry kompatibilitas untuk viewer yang sama, bukan versi model lain.
- `agensi/produksi/`: provenance sumber/perubahan dan arsip kode serta skill asli. `original/` bersifat historis, bukan layout aktif yang dianjurkan.
- `agensi/referensi/viewer/`: halaman sumber teknis asli dengan tautan lokal yang disesuaikan. Klaim/dimensi di halaman itu merupakan atribusi sumber lama, bukan audit OEM baru pada impor ini.
- `agensi/qa/history-sites-v5/`: bukti pemeriksaan lama, termasuk penolakan bentuk dan temuan terbuka. Tidak diperlakukan sebagai kelulusan impor sekarang.
- `agensi/qa/import-v1/`: pemeriksaan fungsi dan kesetaraan numerik sumber/impor.

## Inventaris dan ketelitian

Runtime sumber dan impor sama-sama menghasilkan **24 rakitan yang dapat dipilih, 67 subbagian bernama dan 464 mesh komponen**. `componentCount` dihitung dalam rakitan, bukan 24 komponen total. ID inventaris adalah posisi/identitas model, bukan nomor suku cadang OEM. Catatan lama menyebut 473 mesh; angka historis itu tidak dipakai untuk manifest sekarang.

Koordinat tetap dalam satuan tampilan sumber (`scene-units`); tidak ditambahkan konversi metre atau klaim skala terkalibrasi. Detail internal, material dan simulasi aliran/tekanan tetap memiliki keterbatasan estimasi sumber. Model belum disetujui masuk katalog.

## Verifikasi impor

Jalankan dari akar repo setelah dependensi tersedia:

```sh
node produksi/hatlapa-v150-r01/agensi/qa/import-v1/check.cjs
node produksi/hatlapa-v150-r01/agensi/qa/import-v1/geometry-equivalence.cjs
node produksi/hatlapa-v150-r01/agensi/qa/import-v1/integrity.cjs
```

Tes pertama memeriksa tujuh mode, BOM/tree, pemilihan, bongkar/pasang, cutaway/X-ray, flow, emergency stop dan 720 sampel mekanisme. Tes kedua membandingkan posisi/index/normal geometri, transform dan material numerik asli/impor pada pose terpasang, urai, potongan/X-ray, 20 frame gerak dan reset. Keduanya menggunakan Three.js asli dengan renderer/OrbitControls tiruan: **bukan pengujian visual browser/GPU atau HP fisik**. Status visual tetap UNVERIFIED sampai pengujian yang sesuai tersedia.

`provenance.json` mencatat hash source asli dan transformasi jalur/pemisahan. PNG memakai Git LFS; ambil binary dengan `git lfs pull` sebelum membuka preview atau memeriksa hash. Builder publikasi juga memverifikasi aset sebelum menyajikannya pada rute admin. Arsip QA lama tidak disalin ke Pages sebagai hasil audit baru.

Pada checkout CI tanpa binary LFS historis, `integrity.cjs --allow-lfs-pointers` membandingkan OID SHA-256 pada pointer PNG terhadap provenance dan menyebut jumlah file yang **belum diperiksa sebagai binary**. Opsi ini tidak menerima pointer untuk JSON atau kode. Tanpa opsi, binary yang belum diambil menyebabkan kegagalan. Build viewer tetap wajib mengambil dan memverifikasi byte PNG aktif; pemeriksaan pointer bukan pengganti verifikasi aset viewer.
