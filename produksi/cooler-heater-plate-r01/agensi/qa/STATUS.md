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
