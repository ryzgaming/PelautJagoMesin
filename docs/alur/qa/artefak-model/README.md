# QA artefak model yang dipublikasikan

[Baseline desktop](r06-baseline-1280.png), [workspace baru desktop](r06-workspace-1280.png), [workspace baru HP](r06-workspace-390.png), dan [laporan](report.json).

Pengujian melayani berkas hasil build asli melalui URL bertingkat `/alur/artifacts/...`, termasuk kedua GLB dan inventaris 1.184 komponen; bukan iframe model palsu. Satu canvas tetap dipakai saat berpindah Studio Terang. Tidak ada aset 404 atau galat JavaScript. Screenshot dibuka dan dinilai; HP diulang setelah layout panel selesai agar kamera yang dibandingkan bukan keadaan transisi.

Bukti berasal dari working tree implementasi sebelum commit final, Chromium headless dengan SwiftShader, bukan akun admin produksi atau HP fisik. Hash geometri dicatat dalam laporan dan tetap R06. Ini smoke pemuatan dan template, bukan audit ulang ketelitian OEM atau persetujuan katalog.

Ulangi sesudah build: `node tests/browser/artifact-viewers.cjs`.
