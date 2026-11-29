# Artefak bersama GitHub

`registry.json` adalah daftar paket/versi yang diterbitkan pada **Alur → Mesin → detail versi**. Daftar ini terpisah dari katalog penjualan dan dari manifest geometri. Pembuat lintas GPT/Claude/Gemini menggunakan commit yang sama dan menyerahkan kandidat melalui GitHub.

## Versi Yanmar

- `r06-baseline` menunjuk commit tetap `7fb39c04b79ff6c5be4651c837a7340ff2ebfeb4`.
- `r06-workspace` mengambil sumber dari commit deployment saat build (`workspace`). Ini pembaruan UI/runtime atas **geometri R06 yang sama**, bukan klaim model R07 atau QA geometri baru.
- `build-artifacts.mjs` membuat registry publikasi dengan SHA penuh, sumber GitHub, hash setiap aset, dan URL preview admin pada `/alur/artifacts/`. Build gagal jika binary LFS tidak dapat diambil, hash salah, atau satu aset melebihi 25 MiB. Master dan arsip produksi tetap di GitHub; hanya bahan viewer yang disalin ke output Pages.
- Build lokal dengan perubahan atau file baru yang belum di-commit diberi `sourceVerified:false`; instruksi handoff untuk versi itu dinonaktifkan. Baseline committed tetap dapat dipilih.
- Paket Hatlapa sekarang mengimpor sumber model prosedural dari workspace Sites versi 5, commit `afd950e00b0cb16c1e802148e02860bb53372bf6`. Preview dimuat langsung di Alur. Ini impor sumber yang tersedia, bukan produksi ulang geometri atau persetujuan katalog; detail provenance dan keterbatasan ada pada paketnya.

## Menambahkan kandidat dari AI lain

1. Ambil commit dasar dan Git LFS binary yang tercantum pada instruksi handoff. Baca AGENTS.md dan agensi/ADOPSI-AI.md.
2. Kerjakan branch tugas yang sesuai; catat bagian yang berubah, sumber, generator, hash dan QA. Model, runtime, UI dan agensi tetap terpisah. Jangan menimpa baseline yang sudah direview.
3. Commit paket kandidat terlebih dahulu. Tambah entry versi pada registry di commit berikutnya, dengan `id` unik, `label`, **SHA commit penuh**, `parentVersion` dan `summary`. Paket tersebut harus mempunyai `model/manifest.json`, runtime dan UI yang cocok. Versi boleh memiliki `package` sendiri agar kandidat pada folder revisi baru bisa dibandingkan dengan baseline tanpa mengubah folder baseline. Untuk jenis mesin baru, tambah entry artefak tersendiri.
4. Buka PR dengan link sumber dan bukti desktop/HP. Build memverifikasi hash `model/manifest.json`; pemilik dapat membandingkan versi melalui Artefak setelah deployment.
5. Simpan hasil QA sesuai cakupannya. Registri saat ini tidak mengubah keputusan katalog, tidak menjalankan aplikasi AI eksternal, dan tidak menyatakan eksekusi historis yang tidak tercatat.

Serah terima melalui tombol Salin/Unduh memuat commit dasar, hash, lokasi master/generator/runtime/UI/QA dan batas tugas. Pengiriman prompt ke aplikasi AI adalah manual kecuali konektor executor yang sesuai tersedia dan dipakai secara eksplisit.

## Pemeriksaan implementasi

- Kontrak registry/handoff: `node --experimental-strip-types --test apps/alur-workflow/tests/artifacts.mjs`.
- Integritas publikasi: `node --test tests/alur/artifact-publication.test.mjs`.
- Build: `npm run build` memasukkan publikasi artefak setelah build Alur.
- Uji cold checkout dilakukan dengan Git LFS smudge dinonaktifkan: builder berhasil mengambil binary publik dari commit tetap dan memverifikasi hash sebelum menulis preview. Native fetch digunakan pada koneksi langsung; lingkungan ber-proxy memakai curl yang membaca konfigurasi proxy.
- Autentikasi preview/GLB mengikuti middleware `/alur`; repo sumber tetap publik sesuai keputusan pemilik. Keberhasilan build/hydration bukan kelulusan QA geometri.

- Smoke viewer publikasi: `node tests/browser/artifact-viewers.cjs` setelah build. Fixture melayani **berkas output asli**, termasuk kedua GLB, melalui URL deployment bertingkat. Baseline 1280×800 dan workspace baru 1280×800/390×844 memuat 1.184 komponen tanpa error JavaScript atau aset 404; pergantian ke Studio Terang mempertahankan kanvas yang sama. Ini Chromium headless/SwiftShader, bukan login admin produksi atau HP fisik.

## Sumber empat mesin katalog lama

Build juga menghasilkan `/alur/artifacts/catalog-sources.json`, metadata admin untuk Shinko, MAN, Tanabe dan Alfa Laval. Pemetaan sumber berada di `scripts/catalog-sources.mjs`; setiap tautan GitHub diperiksa keberadaannya pada **commit build penuh**, bukan branch yang berubah. Metadata ini tidak mendaftarkan produk, mengubah harga, atau menyalin runtime privat.

Shinko memiliki snapshot sumber repo yang nyata, dengan geometri/data/runtime lama masih tergabung dalam HTML. MAN, Tanabe dan Alfa Laval hanya mempunyai halaman katalog dan adapter UI bersama pada repo ini; runtime berasal dari penyimpanan privat setelah pemeriksaan akses. Karena versi runtime tersebut belum tercatat, daftar versi modelnya kosong, jumlah komponennya tidak diisi, dan master tidak diklaim tersedia. Commit UI/katalog tidak dianggap sebagai versi model premium.

Preview keempat mesin selalu membuka `/workspace.html?product=<id>` melalui pemeriksaan akses yang ada. Preview tersebut mengikuti workspace aktif dan **tidak dipatok ke snapshot sumber yang dipilih**, sehingga tidak menyediakan perbandingan versi model yang belum tersedia. Instruksi lanjutkan dengan AI mencatat batas sumber ini; ekspor sumber privat memerlukan jalur berizin pemilik sebelum AI dapat mengubahnya. Uji kontraknya: `node --experimental-strip-types --test apps/alur-workflow/tests/catalog-sources.mjs`.

## Mesin dan Sampah

Semua detail mesin memakai panel model yang sama: Preview, Versi & sumber, dan Lanjutkan dengan AI. Perbandingan hanya tersedia ketika ada dua versi nyata. Mesin lama memakai preview pemilik lewat `/alur/api/product-preview`; HTML model tetap berada dalam iframe sandbox tanpa origin bersama.

Hapus mesin menggunakan arsip server yang dapat dipulihkan, terpisah dari Hapus dari halaman. Artefak baru yang belum memiliki produk/sesi harus ditambahkan ke tabel privat `orangmesin_private.library_artifacts` lewat migrasi agar identitasnya dikenali tindakan Sampah. Jangan menerima identitas atau judul artefak sembarang dari browser. Produk dan sesi memakai identitas database serta pemeriksaan pemilik. Sumber model tidak dihapus dari GitHub.

## Aturan wajib: model langsung di Alur

Pemilik mewajibkan model interaktif tampil di **Mesin → Model & versi → Preview**. Tautan ke workspace luar hanya menjadi referensi sumber, bukan hasil integrasi yang selesai. Kandidat yang modelnya tersedia harus mempunyai paket viewer lokal lengkap dan versi registry yang mengarah ke `/alur/artifacts/…/package/ui-workspace/index.html`.

Model prosedural dapat diimpor bersama data, runtime dan pustakanya tanpa membuat GLB atau master Blender fiktif. Verifikasi checksum, pemuatan semua aset pada URL bertingkat, kontrol viewer, tampilan desktop/HP, dan batas akses. Catat bagian QA yang belum bisa dilakukan. Jika sumber belum diperoleh, tampilkan status belum tersedia dan teruskan pekerjaan; jangan mengganti preview dengan kartu tautan dan menyebutnya selesai.
