# Gerbang R01

- Sumber bentuk: dua foto pemilik, referensi prinsip publik.
- Identitas OEM dan dimensi: UNVERIFIED.
- Baseline `58e23f6`: bake dan ekspor GLB berhasil; kedua matrix evidence lulus. Revisi seal/cutaway ini masih menunggu bake/CI baru.
- Jalur fluida terpisah dan termal: UNVERIFIED; jangan memakai rute fiktif.
- Render enam sudut, desktop/HP, cutaway/explode, QA independen: UNVERIFIED.
- Pelaksana subagen: belum tersedia; produksi penuh tidak disahkan.
- Preview Alur: PENDING; tidak menerbitkan katalog.

## Checkpoint 3 Desember 2026 — seal dan framing

Baseline evidence: [run 47051041947](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47051041947), [artefak shell](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47051041947/artifacts/15692243298). Perubahan: dua gasket water box, gap head-tube sheet, framing urai/potongan/sudut QA. Checker ditambah; hasil revisi belum ada. Tidak ada klaim kekedapan, hasil termal, model OEM, preview admin, atau QA independen.


### Framing adaptif — tindak lanjut bukti 58e23f6

Pertahankan perubahan seal dan cutaway paralel pada commit 93b6fea. Ganti framing lab khusus kedua definisi exchanger dengan fit berdasarkan bounds mesh/instance terlihat dan pose akhir urai. Sudut tetap mengikuti definisi foto, tetapi jarak kamera menyesuaikan aspek; abaikan instance yang disembunyikan dengan skala nol. Tambah regresi Three.js untuk desktop/HP/landscape dan metadata opt-in. Eksekusi langsung dua tes fixture menggunakan Three r128 repo lulus (9 kombinasi sudut/aspek, termasuk instance dan pose urai); bukan render bake revisi. Render ulang pada job matrix diperlukan untuk memeriksa perbaikan. Tidak mengubah runtime Alur, model lain, hak akses atau katalog; QA independen tetap UNVERIFIED.


### COOLER-HEATER-004 — Shell-and-Tube prioritas preview bersama

Pemilik memprioritaskan Shell-and-Tube. Baseline 22f71af: verify, kedua matrix bake/evidence dan Pages lulus (run 47054103002); Worker workflow-bysup tetap gagal. Integrasi draf memakai satu OwnerMachinePreview, viewer.html dan TempaReconstruction, bukan lab/website baru. Build menghasilkan full/lite di /alur/tempa/cooler-heater-shell-tube-r01/ dengan hash pack, definisi, sumber dan pustaka Three r128/OrbitControls; tidak meminta R04/Supabase model-review. Pemuatan same-origin admin dan iframe opaque CSP. Mode rakitan, urai 0–100%, potongan, X-ray shell/head, pemilihan komponen termasuk hardware dan fit bounds instance ditambahkan. Model statis tidak menampilkan MCC atau memutar poros; flow/tur belum dipetakan dan tidak ditampilkan palsu. Registry tetap incomplete/UNVERIFIED, tanpa versi siap katalog. Plate tidak diubah. Uji langsung sintaks JS, builder fixture Three r128 (urai dan tag hardware) dan tiga aspek framing lulus. Pengujian komposisi, bake/build dan iframe aktual ditambah; hasil CI revisi baru belum diketahui. QA independen, jalur fluida, label tur dan akurasi OEM belum terverifikasi. Tidak menambah layanan atau mengubah akses.


### COOLER-HEATER-005 — hotfix bukti iframe

Head 58b68fa: Pages, source checker, bake dan kedua matrix render lulus. Job verify gagal hanya pada pembukaan iframe Shell-and-Tube dalam tes browser; tiga skenario Shinko lulus. Harness Node menggunakan process.stdout.write lalu process.exit(0), yang dapat memotong stdout ketika pipe masih berisi data. Reproduksi lokal Node 22: keluaran 4.000.000 byte terpotong menjadi 65.536 byte, sedangkan writeFileSync ke FD 1 menghasilkan 4.000.000 byte utuh. Ganti keluaran komposisi Shell-and-Tube dengan penulisan sinkron, validasi akhir HTML, hentikan polling pada browser error dan simpan status/error saat gagal. Tidak mengurangi tes atau CSP, tidak mengklaim viewer aktual lulus sebelum rerun. Flow/tur/OEM/QA independen tetap terbuka. Worker workflow-bysup gagal terpisah seperti baseline.


### COOLER-HEATER-007 — bukti render dan koreksi preflight browser

Head 828bd5b, base 09adb203. Pages [preview 84849a20](https://84849a20.pelautjagomesin.pages.dev), dua matrix evidence dan source checker lulus. Sampel SDF aktual pada kedua jalur: shell 69.498 titik (jarak minimum ke solid 4,816 mm), tube 41.052 titik (2 mm), termasuk ring uji; ini sampel geometri estimasi, bukan CFD/kekedapan. [Run 47059665241](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47059665241). Verify gagal sebelum browser pada skenario Shinko pertama, line 70: preflight keliru mencari literal window.__omTempaReconstructionProbe sedangkan adapter IIFE menetapkan root.__omTempaReconstructionProbe (root adalah window). Koreksi marker assignment nyata, pastikan tepat satu adapter/payload dan suffix lengkap; output sinkron untuk kedua composer. Uji langsung fixture template+adapter aktual: lengkap diterima, versi terpotong/adapter hilang/ganda/payload hilang ditolak. Pertahankan pengujian global runtime, CSP, seluruh skenario dan kriteria yang lama; belum ada bukti rerun.

Bukti [shell 15695768271](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47059665241/artifacts/15695768271) diunduh, 16 PNG diperiksa SHA-256 terhadap qa.json (semua cocok), lembar 8 sudut/mode desktop dan HP dibuka langsung oleh pembuat. Desktop: shell, head, flange, nozzle, saddle, tube bundle, baffle dan gasket terlihat; framing rakitan/urai tidak terpotong. Temuan visual terbuka: lite HP menunjukkan distorsi/facet mencolok pada ujung head dan nozzle atas dibanding desktop; sisi bayangan gelap, detail internal kurang kontras, model panjang kecil dalam viewport portrait, sehingga perlu fokus/pembesaran tur dan perbaikan kualitas mesh lite. Ini bukan QA independen; foto pemilik belum dibandingkan sudut-sepadan. Lab render tidak menunjukkan aliran, tur atau bukti preview admin aktual. Desktop 126.148 tris, HP 78.844 tris, masing-masing 38 draw calls dan konsol kosong. Artefak Plate 15696972080 tersedia (belum dibuka, bukan prioritas). Status incomplete/UNVERIFIED, tidak merge; Worker workflow-bysup gagal terpisah. Tidak mengubah model, akses, katalog, PR lain atau menambah layanan.

### Review independen dan jalur Alur

Pada 3cdf13d, dua pemeriksa memeriksa 16 PNG dari artefak 15711910457 dan checksum. Framing rakitan dan urai masuk layar. FAIL visual pada flange dan nozzle, terutama lite. Sisi gelap dan detail potongan portrait masih perlu ditinjau. Revisi memisahkan normal bidang flange dan bidang potong dari tepi lubang. Periksa kembali render setelah bake. Geometri OEM belum diketahui.

Jalur sesudah deploy adalah /alur/?mode=mesin&machine=cooler-heater-shell-tube-r01 lalu Muat preview dengan akun pemilik. Enam tes rute, TypeScript dan 21 tes model-review-stream lulus lokal. Bukti aktual tur, akses pada deployment baru dan review pemilik tetap terbuka. Sumber mengikuti commit build.

### Pemeriksaan lanjutan cfd4628

Artefak 15712127161 lulus verifikasi 16 checksum PNG. QA independen melihat kedua nozzle atas kembali terbuka di HP setelah mempertahankan shell penuh. Desktop 141.148 segitiga, HP 98.168, masing-masing 38 draw call. Tepi flange masih agak bersegi dan sisi belakang gelap. Waktu frame tur dibatasi agar tidak mundur saat play. Revisi visual aliran berikutnya memakai dua lintasan yang sama, dengan warna relatif menurut jarak dan pulsa arah yang tampak menembus rakitan. Tetap ilustrasi, tanpa solver termal. Periksa kembali tur dan preview admin aktual.
