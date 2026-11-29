# Tracker revisi Orang Mesin

Repo `/workspace/sites/hatlapa-v150-workspace`; branch `main`; mesin HATLAPA V150 splash lubrication. Model terkini: `7f344cb9455d444ee4b245254f76700e4ea1ee83`; baseline `4962af22d8a7a709c4fc572bc7a072154f616b43`. Tanggal 2026-11-21 UTC. Tidak ada deadline atau penanggung jawab yang ditetapkan pengguna.

Status pekerjaan berbeda dari hasil audit. NOT_AUDITED berarti pemeriksaan tersebut belum dijalankan; bukan PASS. Skill presisi telah dipasang dan dibaca; modul terkait dicatat pada laporan terbaru.

| ID | Part/scope | Status pekerjaan | Hasil audit | Bukti, dampak, dan tindakan berikutnya |
| --- | --- | --- | --- | --- |
| OM-001 | `housing`: kontur bodi samping, proporsi, sambungan silinder/motor | READY_FOR_REVIEW | UNVERIFIED untuk kecocokan detail unit; penolakan baseline tetap tercatat | Casing melengkung, rongga/port, tutup sejajar poros, kaki diperbaiki pada 7f344cb. Modul 01–03/07. [Perbandingan dan retest](evidence/presisi-body/REPORT.md). Perubahan ciri visual sudah dilihat, tetapi dimensi/kamera/serial belum lengkap; tidak dinyatakan identik atau diterima pengguna. |
| OM-002 | Workflow `orang-mesin-3d-presisi` | CLOSED | PASS | Lampiran asli 500 baris dipasang, isi identik dan dibaca langsung; [bukti](evidence/presisi-body/skill-installation.json). Modul 08/11. Hambatan lama diselesaikan oleh berkas pengguna. |
| OM-003 | Viewer target, sentuh, label, FPS/performa HP | OPEN | UNVERIFIED | Harness memock renderer dan orbit controls. Preview dicoba ulang pada revisi ini dan kembali gagal relay readiness; status stopped. Rules: interaksi/performa. Jalankan browser/GPU dan perangkat nyata yang tersedia, catat perangkat/kondisi; jangan menyimpulkan performa dari jsdom. |
| OM-004 | Ukuran absolut ekspor, toleransi, serial range dan part number | OPEN | UNVERIFIED | Unit global model belum terkalibrasi; bore berasal dari teks salinan manual; tidak ada toleransi atau mapping part number lengkap. Rules: sumber, syarat kelulusan akurasi. Verifikasi gambar tabel/manual dan ukur aset hasil ekspor; catat selisih nominal tanpa menciptakan ambang PASS. |

| OM-005 | `crank` pemercik oli dan `oil` terhadap casing baru | CLOSED | PASS pada sampel yang diuji | Draft pertama menembus casing dan volume oli keluar. Dimensi ilustratif pemercik dipendekkan; oli mengikuti segmen rongga. Modul 02/05. [FAIL historis](evidence/presisi-body/clearance-draft-failed.json), [175.680 sampel retest](evidence/presisi-body/clearance.json), render final pada laporan. Bukan bukti bebas benturan seluruh mesin atau kontinu. |

## Riwayat

- 2026-11-22 Asia/Jakarta — **OM-006**, workspace dibandingkan MAN: READY_FOR_REVIEW / UNVERIFIED keseluruhan. PASS untuk source shell/CSS dan navigasi BOM/tree; browser/pixel/sentuh/performa belum terverifikasi. Font dan struktur panel diperbaiki; source geometri tetap. Modul learning-interaction/accuracy-gates/session-memory. [Bukti, pengujian dan perbedaan tersisa](evidence/workspace-man/REPORT.md). Hanya private review; tidak menambah produk publik.

- 2026-11-21, 4962af2: dinding bodi diubah dan dipublikasikan; tes terbatas lulus. Pengguna kemudian menyatakan hasil tidak sesuai. OM-001 dibuka; pekerjaan bentuk belum selesai.
- 2026-11-21, model tetap 4962af2: semua rules lampiran ditambahkan tanpa menghapus aturan lama. Memori dan bukti historis dipindahkan ke repo; test terbatas diulang dan dicatat terpisah. Tidak ada revisi geometri baru pada tahap ini.
- 2026-11-21, 7f344cb: skill asli terpasang; audit bentuk dilanjutkan dan casing diganti. Perbandingan netral/presentasi tersimpan. OM-002 diselesaikan; OM-005 ditemukan lalu diperbaiki dan diuji ulang. OM-001 tetap READY_FOR_REVIEW; keterbatasan dimensi dan browser tetap terbuka.
