# Review workspace HATLAPA terhadap MAN

Tanggal: 22 November 2026, Asia/Jakarta. Baseline HATLAPA `8c37426c0799714f0ce114869874b4f1d7e67021`. Revisi ini mengubah presentasi/navigasi; source konstruksi geometri tidak berubah. Skill `orang-mesin-3d-presisi`, modul learning-interaction, accuracy-gates, session-memory dipakai. Bukan persetujuan kelayakan produk.

## Acuan repo yang diperiksa

Repo `/workspace/pelaut-site`, commit `9bd495853d90992b9912014a20a2882beb48d4c6`: `AGENTS.md`, `premium-source/man-l2330h.html`, `dist/workspace.html`, `dist/assets/workspace.js`, `dist/assets/site.css`, `dist/assets/simulator-theme.css`, dan screenshot tersimpan `dist/foto/man-l2330h-desktop.png`. Screenshot historis memakai aksen oranye; tema workspace situs yang tersedia di repo memakai hijau. Implementasi mengikuti stylesheet situs, bukan mengubahnya berdasarkan screenshot lama. Screenshot itu bukan bukti hasil HATLAPA saat ini.

## Temuan dan tindakan

| Area | Temuan sebelum | Perubahan / status |
| --- | --- | --- |
| Kerangka utama | Shell berasal dari keluarga simulator yang sama | DOM shell dasar (identitas mesin dinormalisasi) sama dengan MAN. Sidebar, header/status, toolbar, stage, panel, resize handle tetap memakai struktur bersama. PASS pada struktur kode. |
| Tipografi | HATLAPA tidak memuat font MAN; override memperbesar teks/tombol | Font Inter, Space Grotesk, JetBrains Mono mengikuti link MAN; override tipografi umum dihapus. UNVERIFIED untuk rendering/font jaringan aktual. |
| Learn | Daftar datar; kontrol aliran mendahului komponen | Susunan pengantar → BOM lipat → detail → component tree → kuis → referensi/status data. Aliran ditampilkan di System, Operation, Troubleshoot. |
| Component tree | Tidak ada kelompok, nomor, subbagian | Lima kelompok, 24 assembly, seluruh subbagian; ID posisi model stabil. Klik/keyboard membuka detail dan hanya assembly terpilih yang terbuka. PASS pada harness DOM. |
| BOM | Tidak ada inventaris model lengkap | Tabel lengkap memakai class MAN `bomd2/tw/bomw/mt/bom/rw`; klik, Enter dan Spasi memilih subbagian. Nomor OEM, jumlah fisik dan material tidak dikarang. |
| Operation / Disassembly | Kartu status dan tombol lepas dari pola MAN | Memakai `gauge`, `row`, `levels` dari stylesheet bersama. Isi tetap tekanan/operasi kompresor V150. |
| Dashboard/wrapper | Sudah memakai CSS situs | `site.css` dan `simulator-theme.css` identik byte; CSS viewer bersama sama dengan bagian utama MAN (fallback katalog MAN terpisah). Catatan wrapper mengidentifikasi review HATLAPA. |
| Publikasi produk | Pengguna belum mengizinkan penambahan produk | Hanya Site review owner-private diperbarui. Repo katalog publik, harga, pembayaran dan autentikasi toko tidak diubah. |

## Pengujian

- `NODE_PATH=/tmp/hatlapa-qa/node_modules node scripts/qa/check.cjs`: PASS. 24 assembly, kelengkapan BOM/tree terhadap subbagian model aktual, pilihan keyboard, ekspansi tree, perpindahan panel, tujuh mode, kontrol model, workshop bongkar/pasang, checklist, fault, receiver/emergency stop, reset berulang, raycast casing, 720 sampel linkage. Renderer dan OrbitControls dimock; bukan pengujian browser/GPU.
- `catalog.cjs`: PASS dashboard, ID/EN, dialog akun, akses workspace, filter, pesan hero, iframe dan aset lokal.
- `fallback.cjs`: PASS pustaka hilang, aset casting hilang, WebGL gagal.
- `node --check dist/assets/hatlapa.js`, `git diff --check`: PASS.
- Perbandingan sumber dan hash: [source-comparison.json](source-comparison.json). Source geometri dari `const T = THREE` hingga sebelum `let selected=null` sama dengan baseline.
- `sites-preview start /workspace/sites/hatlapa-v150-workspace`: gagal `relay could not open browser port 4173: timed out waiting for relay readiness`; status stopped. Tidak ada screenshot HATLAPA baru atau browser QA yang diklaim.

## Batas review

Kesamaan pixel, layout di viewport nyata, sentuh, GPU dan performa HP **UNVERIFIED**. Kesamaan shell/CSS tidak membuktikan kesamaan visual seluruh layar. Isi khusus mesin tetap berbeda: HATLAPA memiliki System/Troubleshoot, receiver/drain/pelumasan percik, latihan workshop terpandu dan checklist; fitur workshop mandiri/kasus maintenance MAN tidak dipindahkan sebagai klaim tersedia pada HATLAPA. Geometri dan batas ketelitian pada OM-001/OM-004 tetap terbuka. Pengguna perlu menilai hasil private review; belum dinyatakan layak dijual atau ditambahkan sebagai produk.
