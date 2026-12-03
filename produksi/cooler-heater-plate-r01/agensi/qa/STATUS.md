# Status kandidat Plate Heat Exchanger R01

Checkpoint: 4 Desember 2026, Asia/Jakarta. Basis geometri repo `82281e1e85718c4f8d0d6f8c5731dfce9936b367`. Identitas: generic gasketed plate-and-frame, single-pass teaching arrangement. Merek/model/serial OEM **UNKNOWN**. Koordinator menggabungkan preview pada runtime Alur yang sama; dokumen ini hanya mencatat lingkup paket Plate.

## Pekerjaan dan keputusan

| Sumbu | Status pada checkpoint |
|---|---|
| Data rute/tur | Implemented; dua lintasan pada channel 01/02, sembilan langkah |
| Source geometry | Definisi bentuk SDF/JS dipertahankan; metadata normals frame/pressure/ports diperbaiki terarah |
| Pemeriksaan numerik | PASS terikat hash untuk sampel source SDF dan mesh full/lite; bukan bukti volume kontinu |
| Preview interaktif Alur | Loader dan runtime Tempa nyata diuji desktop/full serta emulasi HP/lite; dua bug tur diperbaiki dan diuji ulang terarah |
| QA independen | Perbaikan shading lokal, dua frame aliran/tur dan gasket9 portrait dikonfirmasi; cakupan frame terbatas, OEM/kualitas permukaan keseluruhan UNVERIFIED |
| Ketelitian OEM / rating / kekedapan | UNVERIFIED; sumber exact-unit tidak tersedia |
| Keputusan pemilik | PENDING |
| Penggantian/publikasi katalog | PENDING; tidak diubah |

## Lingkup pemeriksaan yang sudah dijalankan

`check_cooler_heater.py` lulus untuk source datum, lubang, jarak plate, gasket bergantian dan ring terminal yang ada. Ini pemeriksaan source numerik, bukan audit OEM atau render.

`check_plate_flow.py` membaca byte rute yang dipakai integrator. Pada 41.646 sampel sirkuit A dan 42.966 sampel sirkuit B, tidak ada sampel yang masuk solid SDF. Sampel meliputi centerline, cincin setengah radius dan cincin radius pita 2 mm + margin pemeriksaan 0,8 mm, dengan jarak stasiun maksimal 1 mm. Minimum nilai SDF sumber pada cloud sampel sekitar 1,5 mm. Margin tersebut adalah pilihan pemeriksaan numerik terhadap geometri ilustratif, **bukan clearance atau toleransi OEM**. Dua kontrol negatif yang dipindahkan ke plate padat ditolak. Endpoint, kesinambungan span, carrier, channel terpilih, identitas media dan target sembilan langkah diperiksa.

Laporan rinci beserta hash sumber/rute/tur: [flow-source-20261204.json](flow-source-20261204.json). Pemeriksa adalah pembuat data `/root/audit_status_repo`; hasil ini tidak dinyatakan QA independen.

Bake Tempa lokal selesai dalam 73,1 detik. Pack full 4.510.368 byte dan lite 2.928.823 byte; masing-masing memuat 60 mesh SDF untuk dua pose. Pose terpasang memiliki 332.380 segitiga full atau 247.326 lite, belum termasuk hardware yang dibentuk JS. Versi alat serta SHA keluaran dicatat dalam [bake-source-20261204.json](bake-source-20261204.json). Angka mesh tidak sama dengan jumlah part OEM. CI memakai versi alat terpaku yang dapat menghasilkan hash berbeda dan harus mengikat buktinya sendiri.

## Batas dan langkah verifikasi tersisa

1. Sampel sumber dan mesh tidak membuktikan clearance seluruh volume kontinu, seal rapat atau distribusi debit. Lingkup pemeriksaan mesh dan visual yang sudah dijalankan dicatat di bawah.
2. FW panas dan SW dingin adalah skenario pilihan edukatif. Identitas servis, arah aktual pada kapal, suhu, tekanan dan kapasitas tidak diketahui. Gradasi hanya relatif; tidak ada solver termal.
3. Geometri plane cut lama menjaga Z positif; port A di Z negatif hilang pada potongan. Start dua sirkuit menggunakan rakitan dengan X-ray, sedangkan potongan merupakan inspeksi opsional.
4. Bukti runtime di bawah mencakup pemuatan, dua aliran saat Start, pause/resume/stop, tour seek/keluar, X-ray, potongan, urai, seleksi dan isolasi pada desktop serta emulasi HP. Review visual independen seluruh langkah, uji resize kontinu dan perangkat fisik tetap belum lengkap.
5. QA independen dan uji akun pemilik pada preview yang terdeploy harus dicatat pada revisi gabungan. Emulasi viewport tidak membuktikan performa HP fisik.

Seluruh hasil di atas terikat hash pada laporan. Perubahan source atau rute membuat pemeriksaan terdampak STALE. Status review agregat tetap UNVERIFIED selama pemeriksaan wajib belum selesai; data review dan katalog tidak diangkat otomatis karena build berhasil.

## Retest normals dan mesh — 4 Desember 2026

Metadata `MACHINED_PLANES` memakai hook bake Tempa yang ada, terbatas pada frame, pressure dan ports. Nama hook bukan klaim finishing/manufaktur OEM. Partial rebake mempertahankan posisi semua segitiga terkuantisasi (60 mesh per pack), dibuktikan hash stream posisi segitiga sebelum/sesudah. Pack terbaru full 4.550.236 byte dan lite 2.949.512 byte; bukti [normals-source-20261204.json](normals-source-20261204.json). GLB dari bake awal **STALE** untuk normals revisi ini. Build integrasi/CI harus mengikat hash keluarannya sendiri.

Pemeriksa independen `/root/penjaga_konteks_orangmesin` membuka closeup netral sebelum/sesudah dan mengonfirmasi perbaikan sebagian pada bidang muka frame/flange. Crease pada flange kiri, faceting bore/lubang baut/leher flange dan garis plate pack masih temuan terbuka. Dua lembar desktop/HP sebelumnya meliputi 16 frame; pemeriksa melihat enam arah, urai/potongan terbingkai tanpa cropping pada lembar tersebut. Frame sebelum patch tidak dianggap bukti visual lengkap revisi baru. Seluruh lab capture merekam `ERR_EMPTY_RESPONSE` pada stylesheet Google Fonts; neutral capture juga merekam fetch pack `ERR_ABORTED` saat penutupan. Ini bukan bukti browser Alur bebas error atau pengujian HP fisik.

`check_plate_mesh.py` membaca posisi/indeks pack aktual, lalu memeriksa centerline dan cincin radius pita 2 mm pada jarak stasiun maksimal 2 mm. Per pack: A 10.948 sampel, B 11.356 sampel. Minimum jarak permukaan sampel sekitar 2,70 mm. Kontrol negatif di plate 02 terdeteksi. Hasil [flow-mesh-20261204.json](flow-mesh-20261204.json) PASS hanya untuk sampel dan pose terpasang yang diperiksa; hardware JS dan swept volume kontinu tidak dicakup.

Riwayat koreksi pemeriksa dipertahankan: metode tanda nearest-normal pada gabungan solid cekung tidak valid sebagai uji inside/outside ([diagnostik](flow-mesh-nearest-normal-diagnostic-20261204.json)). Metode ray-parity BVH Float32 selanjutnya menghasilkan 13 sampel ambigu, bukan tabrakan terkonfirmasi ([diagnostik](flow-mesh-ray-parity-diagnostic-20261204.json)). Retest memecahkan sampel ambigu dengan solid-angle winding Float64 per solid: seluruhnya di luar dengan residual absolut di bawah 7,1e-17; kontrol di dalam menghasilkan winding satu. Nilai winding tidak integral tetap gagal tertutup. Bukti diagnostik awal tidak dihapus; tidak ada geometri/rute yang dipindah agar pemeriksa lulus.

Source flow checker dan checker Tempa lama juga dijalankan ulang setelah metadata normals berubah. Pada checkpoint normals, interaksi runtime masih UNVERIFIED; hasil yang lebih baru dicatat pada bagian berikut. Status agregat review tetap UNVERIFIED karena seluruh mutu visual, OEM dan HP fisik belum lengkap. Keputusan pemilik dan publikasi tetap PENDING.

## Loader Alur dan interaksi Tempa — 4 Desember 2026

Harness `tools/gpt-production/qa_loaded_review.mjs` membundel `load.ts` yang dipakai aplikasi, memanggil `loadReview('/alur/', id, signal, 'tempa')`, memuat byte pack/library hasil build terpaku, lalu memasang HTML hasilnya ke iframe sandbox. Renderer WebGL Chromium 143/SwiftShader berjalan pada desktop 1280×800 dan viewport sentuh 390×844 / 844×390. Desktop mengambil pack full `ca48c082839e60b6ae4b8b2fa84e404c274f43a37c0536e09101e735747a7e71`; kedua viewport HP mengambil lite `6cf7544294df81c89c96e9c6ecda74cad01888028a4065155ce680d8b11d2e9b`. Perubahan satu byte pada respons pack sengaja ditolak loader dengan pesan checksum; file sumber tidak diubah.

Matriks Plate awal berisi **57 PASS dan 3 FAIL**, satu kegagalan pada langkah gasket kesembilan di setiap viewport. Cek lain meliputi Start tanpa memilih layer (kedua sirkuit terlihat/bergerak, mesin statis tidak berputar), pause/resume dengan fase bersama, stop, X-ray, urai yang menyembunyikan aliran, potongan, seleksi/caption, seluruh sembilan langkah melalui scrub, detail/isolasi, satu transisi otomatis antar-langkah, serta keluar tur yang mengembalikan clock. Tidak ada JS error, console error, permintaan fixture yang hilang, atau overflow horizontal pada tiga kasus tersebut. Ini tidak menguji tur otomatis penuh tanpa jeda, akun pemilik yang terdeploy, maupun performa perangkat HP fisik.

Dua koreksi runtime oleh koordinator mempunyai bukti pembeda:

- **Fade aliran pada tur awal:** sebelum koreksi, tur yang dibuka sebelum Start memiliki `flowVisible=true` tetapi kedua probe route tidak terlihat. API kanonis `setXray(..., {immediate:true})` kini dapat menyetel fade tanpa memajukan fase/fill/clock; mode tur memakainya. Fresh tour pada tiga viewport, paused seek dan pemulihan clock lulus. Mode playback biasa tetap menggunakan fade yang ada.
- **Anchor gasket langkah 9:** sampling bbox jatuh pada rongga `gasket_02`, sehingga 16 kandidat kamera tidak menemukan permukaan dan label hilang. Koordinator mengaktifkan opsi sampling face segitiga yang sudah ada untuk perencanaan kamera serta label Plate. Target, geometri, rute dan bake tidak berubah. Fresh-load retest langkah 1/4/9—seluruh langkah Plate yang memakai anchor permukaan, sedangkan enam langkah lain memakai route—menghasilkan **19/19 PASS** pada desktop/full serta kedua viewport HP/lite. Gasket mempunyai 16/16 kandidat `anchorClear` dan kualitas `candidate-clear` di setiap viewport; kedua media terlihat pada paused seek dan exit memulihkan clock.

[loaded-runtime-20261204.json](loaded-runtime-20261204.json) menyimpan hash modul/bundle/pack/HTML, hasil per viewport, label/target, hash screenshot, FAIL awal dan retest. Hasil matriks awal serta retest tidak digabung menjadi klaim satu snapshot yang sama. PNG tetap privat di direktori QA sesi. Diagnostik tur pertama juga memuat kesalahan harness yang sudah dipisahkan (nilai slider 0,05 yang tidak memenuhi step 0,1 serta asumsi waktu tunggu tetap); tujuh nama PNG diagnostik awal pernah dipakai ulang, sehingga file itu tidak boleh diklaim sebagai piksel revisi awal.

Cek tambahan desktop dari clock nonnol menghasilkan **7/7 PASS**: Start, tunggu kedua fase melewati 0,05 m, Pause, masuk tur, scrub langkah 1 dan 4, lalu keluar. Kedua fase 0,0660000000000001 m dipulihkan persis, bersama mode, X-ray, visibilitas aliran dan status Pause; spin Plate tetap nol. Ini melengkapi matriks awal yang memeriksa pemulihan dari keadaan setelah Stop. Angka fase adalah jarak animasi ilustratif, bukan pengukuran aliran mesin nyata.

Pemeriksa independen `/root/penjaga_konteks_orangmesin` membuka frame runtime `desktop-start-paused-evidence` dan `desktop-tour-4`: FW oranye/kuning dan SW biru/cyan dapat dibedakan, legend ilustratif terbaca, serta label/leader port B bawah pada langkah 5 tidak menutup port. `/root` juga membuka PNG retest gasket9 portrait: leader melekat pada sisi gasket yang terlihat; kartu, legend dan transport terbaca tanpa menutup anchor. PASS visual ini hanya untuk frame yang disebut. Garis aliran pada overview tipis, plate pack gelap, dan faceting flange masih temuan terbuka. Hasilnya tidak membuktikan arah/kanal fisik, solver termal, atau ketelitian OEM. Review agregat **UNVERIFIED**; kandidat tersedia untuk ditinjau, keputusan pemilik dan publikasi **PENDING**.

## Riwayat checkpoint sebelum pekerjaan 4 Desember

Catatan berikut dipertahankan sebagai bukti historis. Statusnya terikat checkpoint yang disebut, bukan kelulusan revisi sekarang.

# Gerbang R01

- Sumber bentuk: dua foto pemilik, referensi prinsip publik.
- Identitas OEM dan dimensi: UNVERIFIED.
- Baseline `58e23f6`: bake dan ekspor GLB berhasil; kedua matrix evidence lulus. Revisi seal/cutaway ini masih menunggu bake/CI baru.
- Jalur fluida terpisah dan termal: UNVERIFIED; jangan memakai rute fiktif.
- Render enam sudut, desktop/HP, cutaway/explode, QA independen: UNVERIFIED.
- Pelaksana subagen: belum tersedia; produksi penuh tidak disahkan.
- Preview Alur: PENDING; tidak menerbitkan katalog.

## Checkpoint 3 Desember 2026 — seal dan framing

Baseline evidence: [run 47051041947](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47051041947), [artefak plate](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47051041947/artifacts/15691624324). Perubahan: gasket channel A/B, ring terminal, cut frame/pressure, hardware sisi depan disembunyikan saat cut, urutan urai. Checker ditambah; hasil revisi belum ada. Tidak ada klaim kekedapan, hasil termal, model OEM, preview admin, atau QA independen.


### Framing adaptif — tindak lanjut bukti 58e23f6

Pertahankan perubahan seal dan cutaway paralel pada commit 93b6fea. Ganti framing lab khusus kedua definisi exchanger dengan fit berdasarkan bounds mesh/instance terlihat dan pose akhir urai. Sudut tetap mengikuti definisi foto, tetapi jarak kamera menyesuaikan aspek; abaikan instance yang disembunyikan dengan skala nol. Tambah regresi Three.js untuk desktop/HP/landscape dan metadata opt-in. Eksekusi langsung dua tes fixture menggunakan Three r128 repo lulus (9 kombinasi sudut/aspek, termasuk instance dan pose urai); bukan render bake revisi. Render ulang pada job matrix diperlukan untuk memeriksa perbaikan. Tidak mengubah runtime Alur, model lain, hak akses atau katalog; QA independen tetap UNVERIFIED.
