# Riwayat OrangMesin Engine Studio

## 1.1.6

- MAN R03 edukasi sebagai pilihan review admin yang terpisah. R02 dan katalog tetap.

## 1.1.5 — 4 Desember 2026

- Memperketat klasifikasi QA kamera tur Tempa: kandidat dengan label yang diprediksi menimpa proyeksi target tidak lagi mendapat `candidate-clear`, melainkan `needs-visual-review`. Anchor/leader tetap berasal dari komponen atau rute asli; sudut kamera, geometri, mekanisme dan aliran tidak diubah. Toleransi `1e-6` hanya menghindari derau numerik pada perhitungan luas overlap.
- Bukti GitHub Actions #224: 21 frame tur Shell & Tube (7 langkah × desktop/HP portrait/HP landscape) diperiksa. Tiga overlap prediksi masih terbuka: `hx-lo-in` desktop 0,02508, `hx-seal` portrait 0,06550, `hx-baffle` landscape 0,00548. Ini fraksi area kartu terhadap proyeksi target, bukan persentase bagian mesin tertutup secara piksel. Tambah regresi dengan mesh nyata yang menjaga anchor dan mewajibkan status review.
- Status seluruh mesin, validasi OEM, HP fisik dan QA independen tetap `UNVERIFIED`; commit rilis bukan kelulusan visual atau izin merge/publikasi. CI untuk commit ini perlu diverifikasi terpisah.

## 1.1.4 — 4 Desember 2026

- Patch kamera inspeksi lokal MAN: preferensi sudut tidak lagi memaksa caption menutupi target jika kandidat tanpa overlap prediksi mempertahankan anchor, konteks, dan rute. Viewer mengukur tinggi kartu aktual sebelum perencanaan, hanya untuk recipe yang memilih arah tervalidasi.
- Dua tes regresi baru menjaga pemilihan kamera aman dan ukuran kartu 88px. Run CI #222 pada commit `384e9b9` mencatat 272 unit test PASS; tujuh tes Engine Studio berhenti pada drift lock yang terdeteksi sebagaimana dirancang. Validator tidak diubah.
- Manifest 1.1.4 dan lock baru disusun dari byte source terbaru serta dicatat rantai release 1.1.3. Belum ada render ulang MAN, QA visual independen, tes HP fisik, validasi OEM, perubahan GLB/motion/flow, merge atau persetujuan katalog.

## 1.1.3 — 4 Desember 2026

- Menambahkan kandidat geometri DESMI, Taiko, purifier berlabel Mitsubishi, CAT dan JWP melalui satu adapter Object3D di viewer Alur kanonis. Model, inventaris dan gerak terikat checksum; geometri tidak dimasukkan ke bundle publik.
- Memisahkan penyimpanan kandidat privat dari tabel produk: izin admin diperiksa pada endpoint dan RPC. Tidak menambah produk, mengubah harga, akses pembeli atau persetujuan pemilik.
- Mengadopsi sumber Kamar Mesin PR #76 dengan provenance. Mode native berjalan di iframe yang sama, sebelum renderer mesin individual dibuat; satu renderer aktif. Data dan status representatif tetap terlihat.
- Memperbaiki aliran saat tur jeda, penunjuk permukaan gasket Plate, X-ray tur R12 dari posisi nol, semua media Yanmar R07 pada satu Start, serta kontrol air/label/landscape HATLAPA. Yanmar R06 acuan tidak berubah.
- Memperjelas tiga kamera tur MAN dengan data recipe; 43 dari 45 blob termasuk seluruh geometri, gerak dan aliran identik. Kedua blob baru disimpan privat, versi lama tetap dalam riwayat.
- Merekam resource lock setelah rekonsiliasi dengan baseline 1.1.2 `82281e1e`. QA berlaku per snapshot dan cakupan; preview lokal, akses pemilik di situs, pemeriksaan OEM dan persetujuan tayang dipisahkan dalam laporan review.

## 1.1.2 — 3 Desember 2026

- Mempertahankan kamera yang disimpan ketika keluar tur MAN meskipun perubahan footer memicu ResizeObserver berulang; resize/orientasi viewport nyata tetap menyesuaikan framing.
- Merekonsiliasi perubahan ini dengan rilis produksi 1.1.1 `29518d7`; mempertahankan integrasi Shinko dan bukti sesi lain. Nomor patch kandidat lokal diperbarui agar tidak menimpa rilis tersebut.
- Pada checkpoint kamera `1842d55d`, geometri/payload belum berubah: uji fokus menunjukkan delta posisi/target kamera nol dan pemulihan fase aliran nonnol; kasus filled-sentinel bukan pengujian partial-fill.
- Menambahkan adapter MAN untuk node material dan stage dari Tempa kanonis, dengan pengelolaan bayangan desktop/HP serta disposal. Preset mesin lain dan pustaka bersama tetap dipertahankan. Revisi geometri MAN dicatat pada paket dan QA-nya sendiri, bukan dijadikan kelulusan perangkat generik.
- Memperbaiki kontras teks MAN pada permukaan chrome gelap yang masih dipakai template terang; perbaikan dibatasi adapter MAN.
- Memasukkan tes pemulihan kamera dan batas/lifecycle look ke resource lock. Hak akses dan persetujuan katalog tidak berubah.
- Lock sebelumnya tetap di riwayat Git; order lama tidak diubah otomatis. Kelulusan perangkat/runtime bukan kelulusan seluruh model atau katalog.

## 1.1.1 — 3 Desember 2026

- Meninjau dan merekonsiliasi sumber kanonis setelah integrasi PR #74 dan #78 pada `1a970cea9a6720bf4b7ab5e211952f6223cd223c`: flow clock, binding/tur Tempa, layout landscape khusus rekonstruksi, catatan proyek serta lima audit Shinko.
- Lock 1.1.0 tertinggal dari lima berkas yang berubah dan lima audit baru; pemeriksaan integritas tetap menolak drift. Rilis patch memperbarui versi, provenance dan lock melalui perintah resmi, tanpa mengubah validator atau melonggarkan gerbang.
- Validasi: `studio.py verify`, tujuh tes Engine Studio (termasuk penolakan source drift), dan pemeriksaan struktur/diff. Kelulusan ini hanya untuk identitas perangkat; status geometri, QA visual dan persetujuan katalog tetap terpisah.
- Tidak mengubah sumber/aset model MAN atau Yanmar, order lama, katalog, akses, runtime tambahan atau layanan. Lock 1.1.0 tetap dapat diambil dari commit `d7b5926cd4c8c37ae27f45e9c12fffc3b172b1ec`.

## 1.1.0 — 3 Desember 2026

- Menjadikan Engine Studio wrapper rilis/perintah atas `agensi/KEAHLIAN.md` dan `agensi/registri.json`; enumerasi profil/skill hanya mengikuti entri aktif, bukan kandidat arsip atau salinan registri.
- Memperbarui lock terhadap kebijakan produksi `8b782d823e584bdc9cfdd5e90e8f73b4767e04fe`; sumber 1.0.0 tetap di Git dan order yang telah dibuat tidak ditimpa otomatis.
- Order mematok identitas registry, kontrak satu website/runtime, free tier, deduplikasi aset privat serta gerbang material Tempa, kamera tur, anotasi dan bahasa maritim dengan spesialis nyata.
- Review siap penggantian memerlukan bukti inline pada website asli, semua langkah tur di desktop/HP/landscape, akses privat dan regresi Worker. Antrean historis tunduk pada mandat dan kepemilikan sesi terbaru.
- Tidak menjalankan worker/agen, memigrasi model lama, mengubah katalog, atau menyatakan kualitas model hanya karena perintah verifikasi lulus.
- Validator menerima pemeriksaan mutu tambahan sebagai gerbang wajib ketika dideklarasikan: kegagalan tur/material tidak boleh terabaikan. Status tak dikenal atau bukti kosong menolak kelulusan. Diagnosis role hilang dibedakan dari aktor/role duplikat; 47 tes toolkit lulus.

## 1.0.0 — 30 November 2026

- Mengelompokkan perangkat produksi Yanmar yang tersedia melalui manifest dan hash sumber kanonis, tanpa memindahkan autodiscovery atau menduplikasi arsip model.
- Menyiapkan perintah verifikasi dan order privat dengan snapshot resource lock serta brief AI yang dapat dilanjutkan.
- Menetapkan urutan upgrade MAN, Tanabe, Alfa Laval dan Shinko; Yanmar tetap acuan yang dilindungi.
- Mewajibkan model inline di Alur, QA independen dan persetujuan revisi/hash pemilik sebelum penggantian dan penghapusan penyajian lama.
- Mempertahankan batas yang diketahui: worker belum disediakan, kontrak non-diesel perlu adaptasi, sumber arsip tidak sama dengan transkrip lengkap, dan QA Yanmar tidak menjadi kelulusan mesin lain.
