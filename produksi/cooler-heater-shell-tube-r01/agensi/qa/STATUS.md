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
