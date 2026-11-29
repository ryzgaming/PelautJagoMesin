# Alur — workflow, Artefak dan template

Pengelolaan halaman publik, harga, template dan publikasi kini berada di Alur: baca [panduan penerbitan](PENERBITAN.md). Workflow di bawah tetap tersedia sebagai bagian admin.

Alur adalah workspace berbasis node untuk menyusun workflow, memeriksa hasil uji, mengirim snapshot ke produksi dan mereview artefak GitHub. OrangMesin tetap bagian pengunjung/katalog/workspace. Arah dan batas implementasi dijelaskan di [status perombakan](../perombakan/README.md).

## Editor dan tampilan

- Editor menggunakan React Flow di `src/features/workflow/canvas.tsx`: drag node, sambungan native, sambungan keyboard, pilihan node dan inspector. Kanvas menjadi tampilan awal **desktop maupun HP**; pemilihan langkah tersedia di Tambah langkah.
- Tiga template antarmuka Alur — Studio gelap, Studio terang, Teknis — dipilih di Atur. `WorkspaceAppearance.tsx` menyimpan preferensi terpisah; `canvas-viewport.ts` menyimpan pan/zoom per graf. Pergantian template menjaga graf/draf, kanvas yang sama dan viewport.
- Inspector desktop mendapat ruang sendiri; HP memakai drawer. Menu Workflow hanya memuat Kanvas, Aktivitas, Hasil dan Riwayat. Desain graphite/hijau limau menggantikan preview violet sebelumnya.
- `TeamDirectory.tsx` memuat profil organisasi/peran dari alur aktif. Profil dan nama model bukan bukti agen telah menjalankan pekerjaan.
- Draf lama tetap dimuat. Pengunjung baru membuka template Produksi mesin 3D; pilihan GPT dan anggaran tersedia melalui Agen Produksi pada template yang memuat node tersebut.

## Uji alur dan produksi

Uji alur menjalankan logika graf dan menghasilkan jejak/pembagian tugas. Itu belum sama dengan AI yang benar-benar memproduksi model. `FlowProduce.tsx` pada Uji alur mengirim brief v2: snapshot graf lengkap, instruksi, koneksi, input, run ID dan hash SHA-256. Perubahan graf sesudah kirim tidak mengubah snapshot pekerjaan.

Protokol worker menyimpan attempt beserta input/output/error dan memeriksa dependensi, cabang, lease, retry serta resume. Adapter deterministik dan build kandidat Yanmar tersedia; node agen/konektor tetap memerlukan executor yang sesuai. Pemilik belum menyediakan host worker, sehingga integrasi ini tidak diklaim sebagai produksi otomatis yang sudah hidup. Baca [panduan worker](../../apps/alur-workflow/worker/README.md) dan [setup host/executor](../../apps/alur-workflow/worker/SETUP.md) sebelum mengoperasikannya.

Halaman Produksi/panel runner, Tahapan, dan Beranda produksi telah dihapus sesuai arahan pemilik. Data, API dan pekerjaan yang tersimpan tetap ada. URL `mode=agen`, `mode=lokal`, `mode=preview`, `mode=artefak` serta editor dengan `view=artifacts`/panel lama diarahkan ke `mode=mesin`; `view=stages` membuka kanvas; `mode=beranda` membuka Halaman.

## Mesin dan pengaturan

Menu **Mesin** (`?mode=mesin`) menyatukan katalog, kandidat artefak GitHub, dan hasil pekerjaan tersimpan. Model tetap mempunyai status review/publikasi masing-masing; berada di daftar Mesin tidak otomatis berarti masuk katalog. Detail memuat harga/akses/template, preview, versi, sumber commit, serah terima AI, serta hasil sesi sesuai data yang tersedia. Halaman publik tetap memakai desain Engineering. Reimagined.

Pengaturan dikelompokkan menjadi Umum, Tampilan, Halaman & akses, AI & pekerja, Integrasi, dan Akun. Pilihan tampilan/halaman awal disimpan di perangkat; aturan pekerja disimpan di server lewat tombol Simpan. Pengaturan publik memakai draf penerbitan dan perlu ditayangkan secara eksplisit. Integrasi yang membutuhkan host/secrets tetap menunjuk panduan konfigurasi, bukan berpura-pura sudah aktif.

Baseline Yanmar dan workspace terkini memakai geometri R06 yang sama; perbedaan UI/runtime tidak boleh dilabeli model baru. Dua versi yang sama tidak ditampilkan sebagai perubahan. Hatlapa ditandai belum lengkap tanpa preview rekaan. Build lokal kotor tidak mengaktifkan handoff versi tersebut; baseline yang terikat commit tetap tersedia. [Panduan Artefak](../../agensi/artefak/README.md) menjelaskan penambahan kandidat dan pemeriksaan hash. Preview mengikuti middleware Alur; sumber GitHub publik sesuai keputusan pemilik.

## Pemeriksaan navigasi terbaru

[Laporan Mesin dan Pengaturan](qa/navigation-settings/README.md) mencatat pengujian fungsi, persistensi draf, URL lama, dan batas verifikasi visual perubahan terbaru.

## Bukti pemeriksaan implementasi sebelumnya

Bukti berikut merekam versi sebelum penyederhanaan navigasi; bukan bukti visual untuk menu Mesin/Pengaturan terbaru.

[Bukti terkurasi](qa/refactor/README.md): editor desktop, HP/mendatar, Artefak dan template terang/teknis, dengan laporan browser. Suite umum lulus lima viewport 1440×1000, 1280×800, 390×844, 360×800 dan 844×390. Sesudah perbaikan tumpang tindih header Artefak, 1280/390/844 diuji ulang. Formulir produksi langsung dan revisi katalog kemudian diuji ulang pada 1280/390 dengan snapshot v2. Tidak ada galat JavaScript pada laporan tersebut.

Pengujian mencakup edit/reload draf, toolbar/inspector, panel produksi/local/login, GPT/anggaran, artefak/versi/tautan/handoff, hasil sesi, serta POST snapshot v2 dengan graf/input/hash yang cocok. Suite React Flow terpisah memeriksa drag/koneksi native, Enter ke inspector, tiga template, kanvas dan viewport yang tetap sama. Suite fixture tidak memakai akun produksi; screenshot frame bertuliskan fixture bukan bukti GLB. Smoke artefak terpisah memuat kedua GLB asli dan 1.184 komponen, sebagaimana dicatat pada [panduan Artefak](../../agensi/artefak/README.md). Ini Chromium headless dan emulasi viewport, bukan HP fisik.

Pada verifikasi integrasi, 140 tes root, 105 tes aplikasi, 9 tes runner, 18 tes worker dan 36 tes toolkit lulus pada revisi yang diperiksa. Perubahan lanjutan wajib menjalankan ulang tes terkait. Build dan pemeriksaan repo juga lulus. Angka tersebut tidak menjadi klaim QA geometri OEM atau worker produksi aktif.

## Riwayat desain dan QA

[Konsep terang awal](design/konsep-disetujui.png), [screenshot terang](qa/terang-r01/desktop.png) dan [laporannya](qa/terang-r01/browser.json) adalah sejarah. Konsolidasi panel sebelum React Flow tercatat pada [editor HP](qa/produksi-terpadu/editor-hp.png), [panel produksi](qa/produksi-terpadu/produksi-hp.png), [runner](qa/produksi-terpadu/runner-hp.png) dan [laporan](qa/produksi-terpadu/browser.json). Perilaku awal HP Tahapan pada bukti lama telah diganti kanvas.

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
node tests/browser/alur-canvas.cjs
node tests/browser/artifact-viewers.cjs
```

`QA_PLAYWRIGHT_MODULE` dapat menunjuk instalasi Playwright yang sudah ada; `QA_OUTPUT` menentukan folder bukti. Runner fixture tidak membutuhkan server preview atau kredensial. Output sementara tidak disimpan di folder model.
