# Alur · Studio Produksi

Pemilik menyetujui [konsep desktop dan HP](design/konsep-disetujui.png) pada 29 November 2026. Alur memakai sidebar navy, permukaan terang, aksen teal, kanvas bertitik dan pengaturan di kanan. Standar ini khusus aplikasi Alur; workspace model tetap memakai Studio Gelap.

## Sumber dan perilaku

- Shell/navigasi: `apps/alur-workflow/src/App.tsx`. Tema aktif: `src/redesign.css`, diimpor setelah CSS fitur melalui `src/main.tsx`.
- Editor/koneksi: `src/features/workflow/canvas.tsx`. Bagan besar pertama kali fokus pada langkah terpilih; tombol Fokus langkah, Paskan kanvas, zoom dan geser tetap tersedia.
- HP awalnya membuka Tahapan. `WorkflowStages.tsx` memakai `stage-order.ts` untuk urutan topologis yang stabil. Cabang ditampilkan dengan asal sambungan/kondisinya; daftar bukan klaim urutan serial atau bukti pelaksanaan.
- Tim Agen: `src/features/agents/TeamDirectory.tsx`; sumbernya registri organisasi dan peran khusus dari alur aktif. Profil bukan agen yang sedang berjalan.
- Tab Aktivitas/Hasil menunjukkan jejak uji sesi ini; Riwayat tetap memakai penyimpanan lokal/cloud yang sudah ada. Hasil produksi dan review berada di Proyek Mesin.
- Draf lama tetap dimuat. Pengunjung baru mendapat template Produksi mesin 3D; alur ini mengikuti model bawaan pekerja. Pilihan GPT tetap tersedia pada Agen Produksi di template yang memuatnya, termasuk Tim produksi Claude.
- Tidak ada angka estimasi/status palsu dari mockup. Jumlah agen/langkah, pilihan model dan status penyimpanan berasal dari data aktif. Uji alur tidak otomatis mengantrekan produksi atau menerbitkan katalog.
- Model/data/runtime Yanmar, autentikasi admin, API produksi dan aturan katalog tidak diubah.

## Bukti pemeriksaan

[Desktop](qa/desktop.png) · [HP](qa/hp.png) · [HP mendatar](qa/landscape.png) · [Pilihan GPT](qa/gpt.png) · [Beranda HP](qa/beranda.png) · [Hasil otomatis](qa/browser.json).

- 126 tes root dan 95 tes aplikasi lulus, termasuk 4 tes baru urutan tahapan/paralel/siklus/draf terputus.
- TypeScript, `npm run build`, `npm run check:repo` dan `git diff --check` lulus.
- Chromium headless melalui Playwright 1.62.1: 1440×1000, 1280×800, 390×844, 360×800 dan 844×390. Kelima kasus lulus tanpa error JavaScript.
- Pengujian browser memuat aset hasil build melalui fixture request terisolasi, menggunakan sesi tidak masuk. Memeriksa pemilihan/edit langkah, persistensi sesudah reload, Tahapan→Kanvas, zoom/paskan, eksekusi uji lokal, Aktivitas/Hasil, pencarian agen, pilihan GPT dan anggaran, navigasi empat mode lain, dan overflow horizontal.
- Pemeriksa visual terpisah menilai screenshot dan meminta perbaikan Beranda HP serta lebar tombol. Keduanya diperbaiki dan screenshot akhir diperiksa lagi.
- Ini emulasi viewport, bukan pengujian HP fisik. Login admin langsung, simpan cloud, dan order produksi nyata tidak dijalankan. Preview interaktif lingkungan gagal menyiapkan relay/browser; bukti screenshot berasal dari runner regresi aset, bukan sesi admin produksi.

Untuk mengulang (Playwright dan Chromium harus tersedia):

```sh
npm run build
node tests/browser/alur-workspace.cjs
```

`QA_PLAYWRIGHT_MODULE` dapat menunjuk instalasi Playwright yang sudah ada; `QA_OUTPUT` menentukan direktori screenshot/laporan. Runner tidak membutuhkan server preview atau kredensial. Keluaran sementara default `/tmp/alur-workspace-qa` tidak masuk folder model.
