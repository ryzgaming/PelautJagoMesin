# Perombakan OrangMesin dan Alur

Keputusan pemilik, 29 November 2026: website mempunyai dua bagian utama. **OrangMesin** melayani pengunjung, koleksi dan workspace mesin; **Alur** menyusun serta menjalankan workflow berbasis node seperti n8n. Produksi mesin adalah salah satu workflow, bukan aplikasi produksi terpisah. Artefak berada di dalam Alur. Pemilik menyetujui dimulainya pekerjaan dari audit repo dan branch.

**Status implementasi, 29 November 2026:** editor React Flow, Artefak GitHub, pilihan template Alur/mesin dan protokol eksekusi snapshot produksi sudah diimplementasikan dan diuji. Produksi website tetap mengikuti `cloudflare-store`; PR #41, #42 dan #43 sudah digabung ke produksi. Integrasi worker dan panduan penyiapan disediakan; pemilik belum menyediakan host worker. Tidak ada klaim bahwa worker selalu aktif atau produksi mesin baru telah berjalan otomatis di server.

## Pembaruan konsep penerbitan

Pemilik menyetujui OrangMesin seperti Linktree dan Alur sebagai admin untuk mengatur profil, kartu, urutan, tema, mesin gratis/berbayar, harga dan penjualan. Workflow dan Artefak tetap tersedia di Alur. [Panduan penerbitan](../alur/PENERBITAN.md) menjelaskan draf, publikasi, review kandidat dan batas akses; arahan ini memperluas fungsi Alur yang sebelumnya hanya berfokus pada workflow.

## Hasil konsolidasi

- [Audit awal](AUDIT.md) dan [snapshot awal](branch-snapshot.json) tetap sebagai bukti historis 49 branch pada commit `6aa1762`, bukan keadaan remote terkini.
- Sebanyak 46 branch pekerjaan selesai sudah dibersihkan setelah pengarsipan/integrasi; semua 49 head awal tetap mempunyai tag arsip; pemetaan branch → SHA → tag ada di [arsip branch](branch-archive.json). Riwayat unik tetap dapat diambil. Branch yang tersisa adalah `main`, `cloudflare-store`, dan branch Hatlapa yang belum lengkap.
- `cloudflare-store` adalah jalur deploy. `main` sudah diselaraskan dengan produksi; CI berikutnya menjaga mirror dengan fast-forward setelah verifikasi lulus. Pengaturan default branch belum dapat diubah melalui API (HTTP 403), sehingga nama default GitHub bukan petunjuk produksi yang dapat diandalkan.
- [Kontrak dan status implementasi](KONTRAK.md) membedakan API yang sudah ada dari target lanjutan. [Panduan Artefak](../../agensi/artefak/README.md) menjelaskan registri, commit sumber, preview, dan serah terima lintas AI.

```mermaid
flowchart LR
  G[GitHub: sumber dan versi bersama] --> A[Alur: kanvas workflow]
  A --> W[Worker atau AI sesuai tugas]
  W --> G
  G --> F[Artefak di Alur: preview, versi, QA]
  F --> R[Review pemilik]
  R -->|persetujuan revisi yang sama| O[OrangMesin: katalog dan workspace]
  T[Template UI berversi] --> A
  T --> F
  T --> O
```

GitHub adalah sumber kanonis bahan produksi dan perubahan. Database tetap boleh menyimpan antrean, lease, riwayat eksekusi dan keputusan akses. Checkout lokal adalah lingkungan kerja sementara; hasil yang diserahkan harus bisa diambil AI berikutnya melalui commit dan aset GitHub. Percakapan privat tidak menjadi satu-satunya tempat instruksi, master, atau hasil QA.

## Implementasi dan batas cakupan

| Bagian | Yang sudah tersedia | Batas bukti |
|---|---|---|
| Editor Alur | React Flow, drag node, koneksi native/keyboard, inspector, draf, viewport per graf dan tiga template antarmuka | Tes browser terisolasi; emulasi viewport bukan HP fisik |
| Artefak | Baseline Yanmar tetap, workspace terkini dengan geometri R06 sama, perbandingan versi, tautan GitHub commit penuh, copy/download handoff dan riwayat hasil sesi | Handoff ke aplikasi AI masih manual; Hatlapa ditandai belum lengkap; bukan persetujuan katalog |
| Produksi dari graf | Hasil uji dan formulir panel mesin baru/revisi mengirim brief v2 yang membekukan graf, instruksi, koneksi, input, run ID dan SHA-256; attempt node disimpan melalui lease dan protokol start/finish | Host/executor eksternal harus disiapkan; profil node bukan bukti AI sudah bekerja |
| Worker | Adapter dependensi, trigger/kondisi/gather, retry/resume dan build kandidat Yanmar; pembacaan snapshot terverifikasi | Bukan scheduler n8n lengkap atau executor semua provider/mesin; build belum berarti QA geometri PASS |
| Template mesin | Adapter template mempertahankan sesi/kanvas; preset gelap, terang dan teknis pada Yanmar serta integrasi viewer lama | Cakupan kompatibilitas per mesin mengikuti tes dan kemampuan runtime, bukan asumsi semua fitur identik |
| Akses/deploy | Preview Artefak tetap di bawah middleware Alur; sumber GitHub publik sesuai keputusan pemilik | Login produksi dan worker hidup tidak dibuktikan oleh fixture browser |

Panduan worker: [protokol dan adapter](../../apps/alur-workflow/worker/README.md) serta [penyiapan host/executor](../../apps/alur-workflow/worker/SETUP.md). Jangan mengantrekan pekerjaan dengan klaim akan berjalan otomatis sebelum executor dan host benar-benar siap.

## Alur review dan pembuktian lanjutan

1. Ambil baseline Yanmar R06 beserta model, master, generator, runtime, referensi, QA dan hash. Pastikan binary LFS benar-benar tersedia, bukan hanya pointer.
2. Buka artefak tersebut secara online dari Alur. `localhost` bukan alamat review bersama; tautan ChatGPT/Claude hanya boleh menjadi rujukan historis tambahan.
3. Buat tugas revisi spesifik, misalnya pemolesan efek oleh Gemini. Catat versi dasar, cakupan file, kriteria QA dan runtime/template yang dipakai. Jika AI belum memiliki konektor, tampilkan serah terima manual secara jujur, bukan status "berjalan" palsu.
4. Simpan kandidat pada commit/versi baru; bukti sebelum–sesudah memakai kamera, pose, waktu animasi dan viewport yang sama. Lulus pemeriksaan kode tidak menggantikan render dan QA independen.
5. Pemilik mereview kandidat yang hash-nya sama dengan preview. Persetujuan publikasi katalog adalah keputusan tersendiri.
6. Untuk membuktikan executor, jalankan sumber R06 ke output kandidat baru melalui node build, putus/lanjut worker, periksa hash salah, serta ubah graf saat run aktif. Run aktif harus tetap memakai snapshot awalnya.

## Tata letak dan template

Pertahankan lokasi kanonis yang sudah ada dahulu: `apps/alur-workflow`, `produksi/<mesin-revisi>/{model,runtime,ui-workspace,agensi}`, `agensi`, dan folder autodiscovery skill. `dist` saat ini juga merupakan sumber storefront; jangan dihapus dengan anggapan seluruhnya output build. Folder template bersama dapat ditambahkan sesudah adapter dan peta migrasinya ada. Pemisahan tanggung jawab lebih penting daripada mengganti semua nama folder sekaligus.

Arah desain disetujui: React Flow untuk editor Alur, pola inspector Spline untuk Artefak, dan viewer ringkas seperti Sketchfab untuk pengunjung; identitas graphite/hijau limau OrangMesin dengan pilihan terang. Spline/Sketchfab adalah referensi desain, bukan sumber aset/kode untuk disalin. Template React Flow Pro memerlukan lisensi yang sesuai sebelum kode template dipakai; pemilihan referensi bukan pembelian lisensi. Pustaka editor tidak otomatis menyediakan executor produksi seperti n8n.

Studio Gelap yang sudah ada menjadi preset kompatibilitas, bukan satu-satunya tampilan yang diwajibkan selamanya. Template graph/produksi berbeda dari template UI. Perubahan antarmuka tidak memodelkan ulang geometri R06, tidak mempublikasikannya ke katalog, dan tidak menghapus data pekerjaan.

## Verifikasi tahap 1 — historis

`npm run check:repo` dan `git diff --check` lulus setelah dokumen/instruksi diperbarui. Snapshot JSON konsisten: 49 nama branch unik beserta SHA masing-masing, cocok dengan remote saat audit, dan 36 kandidat dibedakan dari branch ber-PR terbuka/commit unik. Agen QA meninjau kembali dokumen terhadap temuannya dan tidak menemukan blocker. Perubahan tahap ini hanya dokumentasi/instruksi; tes UI/model tidak diulang dan tidak diklaim sebagai QA fitur baru.

## Verifikasi implementasi

Verifikasi integrasi lulus: 140 tes root, 105 tes aplikasi, 9 tes runner, 18 tes worker, dan 36 tes toolkit. Build, TypeScript dan pemeriksaan struktur repo lulus pada integrasi yang diperiksa. Migrasi eksekusi node serta perbaikan retryability telah diterapkan; ini bukan bukti worker telah menjalankan produksi baru.

[Bukti browser terkurasi](../alur/qa/refactor/README.md) memuat laporan dan screenshot editor, Artefak serta template. Browser memverifikasi snapshot v2/SHA-256 dan graf yang dikirim melalui API fixture, bukan order produksi nyata. Smoke viewer terpisah memuat kedua GLB Yanmar dari output build asli dan 1.184 komponen; lihat [panduan Artefak](../../agensi/artefak/README.md). QA kode/UI tidak menghapus status ketidakpastian geometri dan persetujuan katalog.

## Peluncuran

PR #43 telah digabung; CI aplikasi dan Cloudflare Pages lulus pada revisi integrasi. Branch aktif tinggal `cloudflare-store` (produksi), `main` (mirror/default), dan `feat/hatlapa-v150-r01` (pekerjaan model belum lengkap). SHA setelah integrasi disimpan dalam arsip branch; pembaruan dokumentasi dapat memajukan kedua branch utama sesudah snapshot tersebut.

Navigasi terbaru: Mesin menyatukan katalog, artefak, dan hasil sesi; Produksi, Tahapan dan Beranda produksi sudah dihapus dari UI. Pengaturan dikelompokkan menurut fungsi. Bukti QA di atas bersifat historis.

Review: [Kanvas Alur](https://pelautjagomesin.pages.dev/alur/?mode=editor), [Mesin](https://pelautjagomesin.pages.dev/alur/?mode=mesin). Alur membutuhkan akses pemilik. [Pemeriksaan HTTP live](live-http-check.json) tanpa login tetap menolak halaman/aset Artefak, sementara storefront dan Shinko tetap publik. Pengujian UI menggunakan browser fixture; tidak mengklaim login produksi atau perangkat HP fisik.

Integrasi lama `Workers Builds: workflow-bysup` terpisah dari Pages dan masih gagal karena tujuan Worker tidak tersedia. Ini tidak dihitung sebagai pemeriksaan lulus; deployment situs yang dipakai adalah Cloudflare Pages. Worker Blender/AI belum diaktifkan sesuai keputusan pemilik; integrasi dan panduan sudah tersedia. Yanmar tetap draf review, bukan model katalog baru.
