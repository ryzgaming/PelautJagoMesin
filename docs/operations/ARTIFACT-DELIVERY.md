# Pengiriman model artefak ke workspace publik

Yanmar tetap kandidat **belum disetujui pemilik**. Mendaftarkan kandidat memerlukan pernyataan review eksplisit pada Alur; setelah itu produk masih tersembunyi sampai pemilik menerbitkan kartu. Migrasi tidak membuat produk Yanmar otomatis dan tidak mengubah model.

## Sumber tetap

`server/artifact-candidates.mjs` memuat allowlist paket repo yang dipercaya. Kandidat Yanmar menggunakan versi `r06-review-5d9576f`, commit penuh `5d9576f64e1f3f3aafcc7641a8462f589fbce7d4`. Versi `r06-workspace` tetap untuk review pengembangan; versi yang berubah setiap deployment tidak dipakai sebagai versi pembelian tetap.

Build artefak mengambil model/runtime/UI dari commit tersebut, memverifikasi hash model, dan membuat daftar hash setiap berkas. Registrasi dan publikasi melalui Pages memeriksa manifest integritas yang benar-benar tersedia pada deployment. Ketidaktersediaan paket memblokir operasi itu; gateway juga menolak penyajian berkas secara mandiri.

## Permintaan workspace

1. Commerce `/access` memeriksa publikasi gratis, pembelian aktif, atau hak pemilik. Hasil artefak memuat identitas paket, commit, versi, template dan URL gateway.
2. Workspace mengirim POST JSON `{productId}` ke `/api/model-session` dengan Bearer sesi pelanggan, bila login. Endpoint hanya menerima Origin yang sama, memvalidasi sesi dengan Supabase Auth, mengulang pemeriksaan Commerce dan memeriksa integritas paket.
3. Cookie `__Secure-om_model` berumur paling lama 15 menit, dibatasi masa berlaku JWT; `HttpOnly; Secure; SameSite=Strict; Path=/models`. Workspace memperbarui sesi saat viewer aktif. Logout mengirim `{action:'clear'}`. Sesi gratis anonim menghapus cookie lama.
4. Iframe memakai `/models/<product>/<immutable-version>/package/ui-workspace/index.html`. Setiap HTML, modul, JSON, GLB, suara dan gambar melewati pemeriksaan Commerce serta kecocokan kandidat dan manifest. SHA-256 serta panjang byte diperiksa sebelum respons. GET dan HEAD mengikuti aturan akses yang sama. Header Range tidak melewati pemeriksaan; respons lengkap dikirim setelah verifikasi.
5. Gateway mengambil sumber lewat binding Pages `ASSETS`, menggunakan pretty-path HTML yang diwajibkan Cloudflare. URL `/alur/artifacts/...` tetap dilindungi admin. Respons pelanggan tidak boleh dicache publik (`private, no-store`), tidak membawa cookie atau JWT dalam URL, dan menolak berkas di luar daftar manifest.

Paket HTML/JS menjalankan kode repo yang dipercaya pada origin situs; ini **bukan** layanan hosting HTML unggahan bebas. Kandidat baru memerlukan audit kode sebelum ditambah ke allowlist. CSP membatasi sumber konten/network ke origin situs (dan blob/data untuk media). Harga dan akses diatur server; query template tidak memberikan hak akses.

## Batas layanan

Pemeriksaan Commerce per berkas menambah permintaan backend. Hash aset besar dihitung sebelum dikirim; pengujian beban diperlukan sebelum menaikkan trafik produksi. Batas per berkas mengikuti Pages, 25 MiB. Worker produksi Blender tetap memerlukan host terpisah.

Repo sumber saat ini publik atas keputusan pemilik. Gateway mengatur akses **workspace di website**, bukan menghapus salinan yang dapat diunduh langsung dari GitHub. Jika penjualan kelak mensyaratkan kerahasiaan berkas sumber, pindahkan sumber premium ke penyimpanan privat dan ubah build/distribusinya melalui keputusan terpisah.

Verifikasi: `node --test tests/access/artifact-gateway.test.mjs`, `node scripts/build-artifacts.mjs`, dan `npx wrangler pages functions build functions --outdir /tmp/orangmesin-functions-check`. Build dan tes akses bukan bukti model lolos review bentuk atau bukti pemilik menyetujui publikasi.

Dokumentasi binding: <https://developers.cloudflare.com/pages/functions/api-reference/#envassetsfetch>.
