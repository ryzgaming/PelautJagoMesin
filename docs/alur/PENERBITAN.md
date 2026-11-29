# Mengelola halaman OrangMesin

Halaman publik OrangMesin kembali memakai desain awal “Engineering. Reimagined.” (30 November 2026). Pengelolaan profil, urutan koleksi, kartu dan akses tetap memakai konsep seperti Linktree. Pratinjau draf mengikuti desain halaman tersebut; model 3D ditampilkan sebagai gambar di pratinjau agar editor tetap ringan. Hero publik hanya memuat Shinko 3D jika mesin itu sedang terlihat dan gratis; mesin berbayar memakai pratinjau gambar serta tombol akses. Alur adalah ruang admin: mengatur halaman, penjualan, workflow, tim, dan artefak. Model, runtime, template workspace, serta bahan produksinya tetap terpisah di repo.

## Mengubah halaman

1. Masuk ke `/alur/?mode=halaman` menggunakan akun admin yang sudah terdaftar.
2. Di **Konten**, tambah kartu mesin yang terdaftar, tautan, atau video. Ubah judul, deskripsi, urutan, dan visibilitas. Tombol naik/turun juga tersedia selain drag.
3. Di **Profil**, ubah nama, bio, teks logo, serta tautan sosial. Di **Tampilan**, pilih tema gelap, terang, atau teknis dan warna aksen.
4. Pratinjau menunjukkan draf. **Simpan draf** menyimpannya ke server tanpa mengubah halaman publik. **Tayangkan perubahan** menampilkan ringkasan sebelum menerbitkan revisi tersebut.

Jika dua sesi menyunting bersamaan, server menolak revisi yang sudah kedaluwarsa. Isian lokal tetap ada. Memuat versi server meminta konfirmasi karena mengganti isian yang belum disimpan. Permintaan dengan ID yang sama tidak menghasilkan dua perubahan; retry yang sudah tertinggal dari revisi lain tidak boleh menerbitkan draf orang lain.

## Mesin, harga dan template

- Pengaturan kartu mesin mempunyai akses **Gratis** atau **Berbayar**, nominal rupiah bulat, dan template workspace **Studio Gelap**, **Studio Terang**, atau **Teknis**.
- Harga dan akses berubah saat draf ditayangkan. Transaksi yang sudah dibuat mempertahankan nominalnya; menyembunyikan kartu tidak menghapus hak pembeli lama.
- Template halaman publik, tampilan Alur, dan template workspace mesin adalah pengaturan terpisah. Mengubah template tidak mengubah GLB, master Blender, atau mekanisme mesin.
- Mesin gratis dapat dibuka tanpa membeli. Mesin berbayar diperiksa di server. Halaman Shinko langsung, termasuk alias URL, juga mengikuti pengaturan ini.
- Menu **Penjualan** membaca transaksi asli. Tidak ada angka penjualan atau pembayaran contoh. Layanan pelanggan, sinkronisasi pembayaran, dan afiliasi lama masih dapat dibuka melalui Pengaturan → Layanan admin.
- Checkout mengikuti konfigurasi layanan pembayaran. Pada pemeriksaan 29 November 2026, `checkoutEnabled` masih `false`; memasukkan harga tidak mengaktifkan Midtrans. Pengunjung mendapat keterangan pembayaran belum tersedia.

## Dari artefak ke halaman publik

1. Produksi/revisi dan review berlangsung melalui Workflow dan halaman Mesin. Sumber, versi, bahan model dan QA tersimpan di GitHub.
2. Kandidat yang dapat didaftarkan harus menunjuk commit penuh yang tetap, model/runtime/UI yang dapat dimuat, serta manifest integritas hasil build. Nama branch bergerak bukan versi katalog yang tetap.
3. Di tab **Mesin**, pemilik memeriksa versi tersebut lalu menyatakan sudah mereview. **Daftarkan sebagai draf** hanya membuat produk nonaktif dan kartu tersembunyi.
4. Pemilik mengatur akses, harga, template, dan visibilitas, lalu menayangkan draf secara terpisah.

Kandidat Yanmar `r06-review-5d9576f` menunjuk commit `5d9576f64e1f3f3aafcc7641a8462f589fbce7d4`. Penambahan kemampuan penerbitan tidak menyetujui atau menerbitkan Yanmar. Hatlapa tetap ditandai belum lengkap. Kandidat berikutnya harus ditambahkan melalui registry tepercaya dan pemeriksaan sumber; URL HTML sembarang bukan sumber model yang diterima.

## Batas akses dan operasional

Preview Artefak tetap memakai sesi admin. Viewer produk artefak memakai gateway `/models/` yang memeriksa akses dan integritas tiap berkas; sesi pengunjung menggunakan cookie HttpOnly dengan masa berlaku singkat. Token tidak ditempelkan pada URL. Sumber premium lama tetap berada di storage privat.

Repo ini publik atas keputusan pemilik. Pembatasan akses website tidak dapat menarik kembali salinan sumber/model yang sudah pernah tersedia di GitHub atau diunduh. Jika suatu model harus dirahasiakan secara komersial, sumbernya perlu strategi distribusi privat tersendiri.

Host worker belum tersedia. Workflow, artefak, dan penerbitan tidak berarti GPT, Claude, atau Gemini otomatis berjalan terus-menerus. Ikuti [panduan worker](../../apps/alur-workflow/worker/SETUP.md) untuk menyiapkan executor.

## Lokasi sumber

| Bagian | Lokasi |
| --- | --- |
| UI admin halaman dan penjualan | `apps/alur-workflow/src/features/publisher/` |
| Halaman publik | `dist/index.html`, `dist/assets/publisher-*` |
| API admin | `apps/alur-workflow/functions/api/publisher.ts` |
| Database, draf, publikasi atomik | migrasi `orangmesin_publisher` di `supabase/migrations/` |
| Commerce dan pemeriksaan akses | `server/api.mjs`, `server/edge.mjs` |
| Registry kandidat dan pengiriman artefak | `server/artifact-candidates.mjs`, `server/artifact-gateway.ts` |
| Gate Cloudflare Pages | `functions/_middleware.ts`, `functions/api/model-session.ts`, `functions/models/` |

Gunakan `npm test`, `npm run test --workspace alur-workflow`, `npm run check:repo`, dan `npm run build`. Tes DOM dan batas pembuktian visual dicatat dalam [QA penerbitan](qa/publisher/README.md).

## Menambah dan menghapus mesin

Di Mesin, tombol **Tambahkan ke halaman** membuka pengaturan kartu untuk draf. Kartu tersembunyi dipakai kembali tanpa menggandakan kartu. Kandidat baru melalui review versi dan pendaftaran tersembunyi terlebih dahulu, lalu pengaturan kartu. Simpan draf dan Tayangkan perubahan tetap merupakan tindakan terpisah. Model tanpa sumber siap tidak dapat ditambahkan.

**Hapus dari halaman** hanya menghapus kartu dari draf. **Hapus mesin** memindahkan model ke Sampah server setelah konfirmasi dan draf tersimpan. Mesin yang masih tayang ditolak: sembunyikan kartunya, simpan/tayangkan perubahan, kemudian hapus. Sampah menyediakan **Pulihkan**; kartu lama kembali tersembunyi. Berkas model, sesi pekerjaan, pesanan dan hak akses pembeli tetap disimpan. Konflik revisi atau kartu saat pulih tidak menghapus data arsip.
