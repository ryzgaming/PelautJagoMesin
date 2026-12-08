# Status kandidat CAT 3512C HD marine

Checkpoint 4 Desember 2026, Asia/Jakarta. Kandidat geometri `toolkit-6728153b76d3-a9b74c90a609`; SHA scene `a9b74c90a609b480292790e2072eee7e7078bac0ca3ccff191bdb29acc32da11`.

| Sumbu | Status |
|---|---|
| Pemulihan source | Dua generator arsip asli dijalankan ulang, 143 exterior + 457 internal |
| Representasi | 600 node, 25 kelompok rakitan, 386.740 segitiga; seluruh payload privat |
| Ekspor/impor geometri | PASS pada seluruh nilai Float32 posisi/normal, indeks, dan matriks terpasang |
| Runtime shared lokal | 20 cek awal PASS pada desktop/portrait/landscape; bukan audit seluruh kontrol |
| Potongan shared setelah patch | 10 assertion terarah PASS, termasuk reset global visible dan isolate piston/crank |
| Review visual independen | Enam sudut/urai terbingkai; internal 3/4 terlihat melalui Xray/cut; closeup piston/crank terbaca dan berbingkai (scope visual terbatas) |
| Gerak | UNSUPPORTED_IN_SHARED_ADAPTER; pose source statis, Start tidak aktif |
| OEM / applicability unit / clash siklus | UNVERIFIED |
| Performa HP fisik / sesi pemilik terdeploy | UNVERIFIED |
| Keputusan pemilik / publikasi katalog | PENDING |

## Bukti pelaksanaan dan batas klaim

[source-build.json](source-build.json) mengikat hash arsip/generator serta exit code Blender 4.3.2. Definisi model tidak diedit; runner hanya mengganti root keluaran lama dan memakai `FIX=1` yang disediakan sumber. Tidak ada berkas .blend/.glb historis pada attachment, sehingga kesetaraan biner dengan hasil historis tidak dibuktikan.

[recovery-integrity.json](recovery-integrity.json) mengikat hash scene, ukuran blob, jumlah mesh, serta hasil ObjectLoader reimport. JSON 30.675.063 byte/gzip 4.263.305 byte memakai encoding desimal yang menjaga nilai Float32 sumber. Tidak ada remesh, decimation atau pengganti geometry. Material warna mengikuti integer RGB serialisasi native Three r128; model ini bukan pengesahan material teknik.

[shared-runtime-20261204.json](shared-runtime-20261204.json) memuat 20 assertion dan 14 screenshot aktual dari composer, renderer dan payload yang sama pada Chromium WebGL/SwiftShader. Tampilan desktop 1280×800, portrait 390×844, landscape 844×390 adalah emulasi viewport. Loading/framing, lima arah tambahan desktop, pilih/isolasi, Xray/cut/urai, Start nonaktif, serta uncaught JavaScript errors diperiksa. Assertion awal hanya menguji sebagian kontrol potongan; tidak boleh dipakai untuk menutup gap yang baru ditemukan.

Pemeriksa independen `/root/penjaga_konteks_orangmesin` membuka contact sheet delapan frame awal. Susunan V-engine/dua sisi, turbo/duct, frame dan aksesori terbaca sebagai kandidat struktur; assembled dan lima axis view terbingkai. Urai memisahkan rakitan secara konseptual dan tidak diverifikasi sebagai urutan servis. Frame cut awal masih tertutup kontrol dan memakai pandangan atas, sehingga tidak membuktikan internal bermakna.

## Riwayat temuan dan retest

Adapter generic awal belum mengikat cut-hide/off/reverse dan membaca opsi `all` dari kontrol yang salah. Integrator memperbaikinya. Retest terarah dengan probe clip aktual memeriksa rumah saja=143 mesh, seluruh mesh=600, perubahan tanda bidang saat reverse, panel benar-benar tersembunyi, reset potongan menghapus clipping, dan scope rakitan PISTON=60 node.

Run terarah pertama berhenti pada global `#reset` karena tombol berada di panel Pengoperasian yang tidak dapat dibuka pada kandidat generic. Laporan asli dipertahankan di [focused-runtime-inaccessible-reset-20261204.json](focused-runtime-inaccessible-reset-20261204.json); kegagalan ini tidak menunjukkan kerusakan geometri. Reset potongan yang terlihat sudah lulus. Integrator menerima temuan akses reset global; temuan akses ini ditutup oleh retest berikut pada adapter terbaru.

## Batas sumber dan langkah lanjut

Data toolkit mengandung ESTIMATED, INFERRED dan ILLUSTRATIVE. Referensi PDF/foto hanya dilaporkan lewat register, tidak disertakan sebagai bukti yang diverifikasi ulang pada pekerjaan ini. Jumlah mesh bukan BOM atau kelengkapan OEM. QA historis pada 87 mesh exterior tidak diwarisi kandidat 143+457 sekarang.

Source kinematics disimpan di payload privat. Toolkit tidak memiliki keyframe/driver lengkap; pose checker sumber hanya memetakan subset crank/piston/rod/valve/cam. Valve train, gear train, follower/pushrod, rocker/bridge/retainer/spring dan injector belum seluruhnya dipetakan ke runtime. Jangan memutar crank sendiri dan menyebutnya operasi mesin lengkap.

Retest akhir [focused-runtime-20261204.json](focused-runtime-20261204.json) lulus 10 assertion: enam kontrol cut di atas, Reset global yang sekarang terlihat dan mengembalikan machine/housing/z/50 serta status diam, isolasi INT-PISTON-01 dan INT-CRANK-01, serta tanpa uncaught JavaScript errors. Empat frame aktual terbaru tersimpan privat. Pemeriksa independen membuka frame internal 3/4 dan mengonfirmasi keterlihatan deret internal kedua bank serta pembukaan cut; ini tidak menghitung semua part, interferensi atau dimensi. Renderer pada pose lengkap mencatat 2.618 draw calls dan 386.740 segitiga; performa HP fisik belum diukur.

Pemeriksa independen juga membuka frame isolate piston dan crank: objek berbingkai penuh, caption tidak menutupi objek, bowl/ring grooves serta susunan crank terbaca, ID dan ESTIMATED/UNKNOWN tampil. PASS hanya keterbacaan isolasi pada scene yang dicatat; jumlah, proporsi dan ukuran OEM tidak diuji dari frame.

Pemeriksaan berikutnya: integrasi payload privat dan uji sesi pemilik pada deployment; layout yang berubah setelah hash runtime pada laporan membutuhkan retest terarah. Setelah itu keputusan pemilik tetap terpisah dari QA, dan tidak otomatis memublikasikan katalog. Status review agregat tetap UNVERIFIED selama pemeriksaan wajib yang berlaku belum selesai.
