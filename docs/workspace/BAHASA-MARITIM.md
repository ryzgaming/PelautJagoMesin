# Standar bahasa kamar mesin kapal niaga

Keputusan pemilik 2 Desember 2026. Berlaku untuk seluruh mesin, materi dan tur; dukungan runtime tidak sama dengan bukti migrasi. Profil `spesialis_bahasa_maritim` wajib ditugaskan untuk narasi. Pemilik sistem memeriksa kebenaran teknis, QA independen memeriksa hasil browser. Penjelasan utama satu kalimat, maksimal 12 kata dan 84 karakter; jangan tampilkan fase, rute, status atau paragraf berulang pada label. Nomor langkah dan penanda ilustrasi tetap kecil. Detail lengkap tersedia di Alur & detail. Jangan menggunakan istilah yang mengesankan pembacaan instrumen aktual atau prosedur aman universal.

## Istilah kerja (padanan penjelasan, bukan daftar istilah universal)

| Istilah | Makna bagi taruna |
|---|---|
| LO (lubricating oil) | Oli pelumas mesin/mekanisme; berbeda dari feed oil yang sedang diproses purifier. |
| FO (fuel oil) | Bahan bakar minyak. |
| Suction / discharge | Sisi isap / sisi tekan pompa atau kompresor. |
| Priming | Pengisian awal cairan pada pompa/jalur isap sesuai tipe dan prosedur kapal. |
| Impeller eye / volute | Bagian masuk impeller / rumah spiral pengarah aliran. |
| Sealing water / water seal | Air untuk membentuk perapat / perapat cair yang mencegah oli lolos lewat keluaran air. |
| Feed oil / clean oil | Minyak umpan / minyak hasil pemisahan. |
| Disc stack / bowl / sludge | Tumpukan cakram / bowl berputar / endapan. |
| LP / HP | Low pressure / high pressure (tingkat tekanan rendah / tinggi). |
| Unloader | Perangkat pelepas beban saat start atau kondisi tertentu sesuai desain. |
| Intercooler / aftercooler | Pendingin antartingkat / pendingin setelah kompresi akhir. |
| CW (cooling water) | Air pendingin; tentukan media sesuai instalasi, bukan menebak air laut atau tawar. |
| Check valve (NRV) | Katup satu arah yang mencegah aliran balik. |
| Air bottle / air receiver | Tabung penampung udara tekan. |

## Sumber dan batas bukti

- Alfa Laval MAB 206S-24, separator manual 9033314-02 Rev.2, hal.26: https://assets.alfalaval.com/documents/pc904f98d/alfa-laval-mab-206-881240-22-15-rev2.pdf — diagram perapat, feed, 206, 220, 221, disc stack dan gravity disc. Istilah dan fungsi dicocokkan; nomor sambungan lainnya serta jalur eksternal tetap berdasarkan data tur yang sudah terdaftar, bukan verifikasi baru.
- KSB, Centrifugal Pump Lexicon, Volute casing: https://www.ksb.com/en-global/centrifugal-pump-lexicon/article/volute-casing-1117650 — prinsip umum konversi energi dan discharge, bukan verifikasi varian Shinko.
- Data sumber versi kini: `apps/alur-workflow/src/features/publisher/review-runtime/tours.json` untuk seluruh 24 langkah. Tanabe H-74 dan Shinko memakai urutan dan batas bukti yang ada; belum ada audit OEM baru per langkah atau validasi langsung masinis kapal. Label ringkas tidak mengubah pernyataan teknis panjang, sumber, timer atau data fisik.

## Gerbang pengujian

Untuk tiap langkah: label ringkas menyebut fungsi/tujuan; node nyata terdaftar dan cocok dengan kalimat; panah label berbeda dari arah aliran, memiliki kepala panah kontras, ujung tepat ke target dan tidak melintasi area label; target tidak tertutup label. Pakai area kosong bila tersedia, jika tidak ada penempatan aman sembunyikan label, detail tetap dapat dibaca. Uji ketika pause, play, seek, putar kamera, zoom, X-ray, perubahan ukuran dan pergantian fase. Catat PASS/FAIL/UNVERIFIED per mesin; jangan klaim penilaian penutur/QA independen hanya dari pemeriksaan sintaks atau tes geometri. Tidak perlu layanan/model berbayar tambahan. Legacy/public yang belum memakai template ini tetap belum terintegrasi.
