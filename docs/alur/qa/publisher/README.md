# QA penerbitan OrangMesin — 29 November 2026

Pemeriksaan ini memisahkan tes kode/DOM/HTTP dari pemeriksaan visual. Tidak ada model mesin baru atau persetujuan katalog yang dihasilkan oleh perubahan ini.

Integrasi saat diperiksa: **190 tes root**, **106 tes aplikasi**, serta **9 tes runner, 18 worker, dan 36 toolkit** lulus. Pemeriksaan DOM terpisah juga lulus.

## Bukti yang dapat diulang

- `npm test`: akses server, API, migrasi PostgreSQL melalui PGlite, gateway artefak, viewer, serta regresi commerce. Termasuk harga publik atomik, transaksi lama tidak berubah, sumber storage yang benar-benar ada, penolakan revisi lama/idempotency, akses pembeli untuk produk tersembunyi, dan penolakan pendaftaran tanpa review.
- `npm run test:publisher-dom`: menjalankan komponen React admin dan modul halaman publik asli melalui JSDOM. Mencakup draf terpisah dari publik, simpan/publikasi, kunci saat permintaan aktif, konflik 409 mempertahankan isian, konfirmasi muat ulang, registrasi versi terkunci menjadi kartu tersembunyi, urutan kartu, penanganan HTML berbahaya, checkout nonaktif, dan kegagalan API tanpa katalog rekaan.
- `npm run test --workspace alur-workflow`: regresi routing, graf, snapshot dan state aplikasi.
- `npm run build`, `npm run check:repo`, dan kompilasi Pages Functions: kontrak TypeScript, struktur dan hasil build.
- `python produksi/yanmar-6aym-wet-r06/tools/verify.py --all`: seluruh 4.496 berkas cocok dengan manifest aktif. Satu perubahan UI yang disengaja adalah default template pemilik; baseline manifest sebelumnya diarsipkan. Geometri, master, runtime dan hash model tidak berubah.

## Pemeriksaan HTTP Cloudflare lokal

Wrangler Pages menjalankan middleware sebenarnya dan resolver static assets; permintaan diuji melalui HTTP, tanpa browser. Tes awal menemukan alias URL terenkode yang melewati middleware Alur. Root middleware diperbaiki agar alias nonkanonis namespace privat ditolak sebelum resolver static assets.

Laporan [alias artefak setelah perbaikan](wrangler-private-artifact-aliases-fixed.json) mencakup path normal, prefix/separator terenkode, slash ganda dan dot segment. Laporan [gate Shinko](wrangler-shinko-aliases.json) mencakup GET/HEAD, extensionless, `.html`, trailing slash, encoded dan parameter hero/template. Regresi [dot segment Shinko](wrangler-shinko-obscure-aliases-fixed.json) juga memastikan sumber tidak keluar melalui variasi path tersebut. Status 503 lokal membuktikan gagal tertutup ketika upstream tidak tersedia, bukan bukti sesi pelanggan berhasil.

Gateway juga diuji terhadap seluruh 43 berkas paket tetap Yanmar (43.397.554 byte) melalui adapter filesystem dan fixture akses: HTML, modul, kedua GLB, audio serta referensi cocok dengan manifest. Ini tidak menggantikan render mesin atau uji beban.

## Batas pembuktian

Managed preview gagal: `relay could not open browser port 4173: timed out waiting for relay readiness`; status preview kembali berhenti. Tidak memasang browser alternatif atau mengganti infrastruktur. **Render, layout desktop/HP, dan interaksi pada HP fisik belum diverifikasi pada revisi ini.** JSDOM tidak merender CSS/WebGL. Bukti visual historis pada folder QA lain tidak boleh dianggap bukti revisi Publisher.

Checkout Midtrans masih nonaktif; tidak dilakukan pembayaran nyata. Migrasi tidak membuat produk Yanmar, tidak menyetujui kandidat, dan mempertahankan empat produk/harga awal. Pemeriksaan DB produksi memastikan anonim tidak boleh menulis dan pengguna tidak dapat membaca tabel draf langsung.

Security advisor setelah migrasi menampilkan INFO untuk tiga tabel privat dengan RLS tanpa policy langsung; ini disengaja karena akses hanya melalui fungsi pemilik dengan hak tabel dicabut. [Penjelasan advisor RLS](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy). Peringatan [perlindungan kata sandi bocor](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) sudah ada sebelum perubahan ini; pengaturan autentikasi tersebut tidak diubah.

Operasional: [panduan penerbitan](../../PENERBITAN.md) dan [pengiriman artefak](../../../operations/ARTIFACT-DELIVERY.md).

## Perbaikan publikasi — 30 November 2026

Pemilik berhasil menyimpan draf revisi 2, tetapi publikasi mendapat HTTP 400. Draf valid dan seluruh sumber mesin tersedia. Koneksi REST Supabase memuat `safeupdate`; fungsi publikasi sebelumnya menjalankan `UPDATE public.products SET active=false` tanpa WHERE, yang ditolak pengaman tersebut. PGlite dan sesi SQL pemeriksaan sebelumnya tidak memuat pengaman ini sehingga tidak menangkap masalah.

Migrasi `20261129173646_publisher_scoped_updates.sql` membatasi penonaktifan pada produk yang sedang aktif (`WHERE active IS TRUE`). Pengaman database, hak akses, draf, harga, dan entitlements dipertahankan. Pengujian memeriksa klausa WHERE pada fungsi yang terpasang dan menguji publikasi setelah penghapusan kartu serta keberlanjutan akses pembeli. API membedakan penolakan server dari validasi isian, dan status UI membedakan draf tersimpan dari perubahan yang sudah tayang.

Pemeriksaan produksi setelah migrasi: revisi draf 2, publikasi 1, aksen draf `#7868f3` tetap utuh, fungsi memakai filter dan safeupdate tetap aktif. Percobaan SQL publikasi dibatalkan dengan rollback; ini bukan klaim publikasi melalui sesi browser pemilik. Tidak ada draf yang diterbitkan otomatis sebagai bagian perbaikan.
