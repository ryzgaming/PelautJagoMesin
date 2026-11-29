# Alur · Studio Gelap (preview A)

**Arah produk terbaru:** pemilik menyetujui [perombakan Alur berbasis workflow seperti n8n, Artefak GitHub dan pilihan template](../perombakan/README.md). Halaman ini mencatat preview yang sudah diimplementasikan; konsolidasi panel Produksi belum berarti graf mengeksekusi node produksi atau Artefak baru sudah tersedia. Studio Gelap akan menjadi salah satu preset.

Pada 29 November 2026, pemilik kurang menyukai hasil versi terang dan meminta alternatif. Sesudah ditawarkan A Studio Gelap, B Minimal Monokrom dan C Kontrol Produksi, pemilik meminta mencoba rekomendasi A. Preview aktif memakai graphite gelap, aksen violet, rail ikon, kontrol utama di bilah atas, kanvas dominan dan inspector berbentuk kartu mengambang. Panel tetap mendapat ruang layout sendiri agar tidak menutup kanvas. HP memakai daftar Tahapan dan drawer yang dapat digulir.

[Konsep terang awal](design/konsep-disetujui.png) dipertahankan sebagai sejarah, bukan arahan desain aktif. [Screenshot terang sebelumnya](qa/terang-r01/desktop.png) dan [laporan sebelumnya](qa/terang-r01/browser.json) disimpan terpisah. Perubahan ini khusus UI Alur; model dan runtime mesin tidak berubah. Situs utama belum diganti.

## Sumber dan perilaku

- Shell/navigasi: `apps/alur-workflow/src/App.tsx`. Tema aktif: `src/redesign.css`, diimpor setelah CSS fitur melalui `src/main.tsx`.
- Editor/koneksi: `src/features/workflow/canvas.tsx`. Bagan besar pertama kali fokus pada langkah terpilih; tombol Fokus langkah, Paskan kanvas, zoom dan geser tetap tersedia.
- HP awalnya membuka Tahapan. `WorkflowStages.tsx` memakai `stage-order.ts` untuk urutan topologis yang stabil. Cabang ditampilkan dengan asal sambungan/kondisinya; daftar bukan klaim urutan serial atau bukti pelaksanaan.
- Tim Agen: `src/features/agents/TeamDirectory.tsx`; sumbernya registri organisasi dan peran khusus dari alur aktif. Profil bukan agen yang sedang berjalan.
- Tab Aktivitas/Hasil menunjukkan jejak uji sesi ini; Riwayat tetap memakai penyimpanan lokal/cloud yang sudah ada. Hasil produksi dan review berada di panel **Produksi** pada Alur.
- Draf lama tetap dimuat. Pengunjung baru mendapat template Produksi mesin 3D; alur ini mengikuti model bawaan pekerja. Pilihan GPT tetap tersedia pada Agen Produksi di template yang memuatnya, termasuk Tim produksi Claude.
- Tidak ada angka estimasi/status palsu dari mockup. Jumlah agen/langkah, pilihan model dan status penyimpanan berasal dari data aktif. Uji alur tidak otomatis mengantrekan produksi atau menerbitkan katalog.
- Model/data/runtime Yanmar, autentikasi admin, API produksi dan aturan katalog tidak diubah.

## Produksi dalam satu workspace

Halaman mandiri Proyek Mesin dan Proyek Lokal dihapus dari sidebar, navigasi HP, dan pilihan halaman pembuka. Tombol **Produksi** selalu terlihat di toolbar Alur, di luar tab yang dapat digulir pada HP. Panel tersebut menyediakan **Produksi & review** dan **Runner lokal**, memakai komponen/API yang sudah ada.

`workspace-route.ts` mengarahkan URL lama `?mode=agen` ke `?mode=editor&panel=production` dan `?mode=lokal` ke `?mode=editor&panel=local`. Preferensi halaman pembuka lama untuk Mesin dipetakan ke Alur. Kembali/maju browser dan menutup panel menyelaraskan URL. Beranda, hasil uji dan pengaturan meneruskan tautan produksi ke panel yang sama.

`features/workflow/ProductionPanel.tsx` mempertahankan instance formulir yang sudah dibuka saat berganti tab, menutup/membuka panel dan membuka login. Tujuannya menjaga isian yang belum dikirim. Panel login tetap menjadi dialog teratas dengan panel produksi inert di bawahnya. Menutup panel tidak membatalkan atau menghapus pekerjaan. Backend, katalog, model dan data pekerjaan tetap memakai kontrak sebelumnya.

Bukti konsolidasi: [editor HP](qa/produksi-terpadu/editor-hp.png), [panel produksi](qa/produksi-terpadu/produksi-hp.png), [runner](qa/produksi-terpadu/runner-hp.png), dan [laporan browser](qa/produksi-terpadu/browser.json). Pengujian mencakup handoff merk/model dari uji alur, formulir tetap terisi sesudah ganti tab/login/tutup-buka, URL lama, preferensi lama, serta tautan hasil review pekerjaan yang sudah ada melalui fixture bertanda signed-in. Tidak ada order nyata atau penghapusan pekerjaan dilakukan.

## Bukti pemeriksaan Studio Gelap sebelumnya

[Desktop](qa/gelap-a/desktop.png) · [HP](qa/gelap-a/hp.png) · [HP mendatar](qa/gelap-a/landscape.png) · [Pilihan GPT](qa/gelap-a/gpt.png) · [Beranda HP](qa/gelap-a/beranda.png) · [Hasil otomatis](qa/gelap-a/browser.json).

- 126 tes root dan 95 tes aplikasi lulus, termasuk 4 tes baru urutan tahapan/paralel/siklus/draf terputus.
- TypeScript, `npm run build`, `npm run check:repo` dan `git diff --check` lulus.
- Chromium headless melalui Playwright 1.62.1: 1440×1000, 1280×800, 390×844, 360×800 dan 844×390. Kelima kasus lulus tanpa error JavaScript.
- Pengujian browser memuat aset hasil build melalui fixture request terisolasi, menggunakan sesi tidak masuk. Memeriksa pemilihan/edit langkah, persistensi sesudah reload, Tahapan→Kanvas, zoom/paskan, eksekusi uji lokal, Aktivitas/Hasil, pencarian agen, pilihan GPT dan anggaran, navigasi empat mode lain, dan overflow horizontal.
- Pemeriksaan browser juga memeriksa tombol header tetap di viewport, inspector tidak menindih kanvas, serta toolbar dan kontrol zoom tidak bertumpuk. Screenshot versi gelap diperiksa setelah build.
- Ini emulasi viewport, bukan pengujian HP fisik. Login admin langsung, simpan cloud, dan order produksi nyata tidak dijalankan. Preview interaktif lingkungan gagal menyiapkan relay/browser; bukti screenshot berasal dari runner regresi aset, bukan sesi admin produksi.

Untuk mengulang (Playwright dan Chromium harus tersedia):

```sh
npm run build
node tests/browser/alur-workspace.cjs
```

`QA_PLAYWRIGHT_MODULE` dapat menunjuk instalasi Playwright yang sudah ada; `QA_OUTPUT` menentukan direktori screenshot/laporan. Runner tidak membutuhkan server preview atau kredensial. Keluaran sementara default `/tmp/alur-workspace-qa` tidak masuk folder model.
