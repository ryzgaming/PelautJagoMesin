# R04 DETAIL: inspeksi subkomponen sebelum rekonstruksi R05

R04 DETAIL mengakses tiga payload privat R04 yang sudah tersedia tanpa menyalin aset model ke GitHub publik. Ini perubahan UI/seleksi, bukan penambahan geometri atau penyelesaian BOM OEM. Adapter hanya berjalan setelah autentikasi admin dan verifikasi SHA-256 gzip yang sama dengan R04 CGI; anchor markup/kode harus unik dan cocok, jika berubah endpoint gagal tertutup. R02, R03, R04 dan R04 CGI dipertahankan.

## Audit baseline

Sumber: salinan Library R04 dan paket sumber R03 yang diperoleh kembali di cloud; GLB yang disematkan dalam HTML dibuka dan hash model dicocokkan dengan metadata privat Supabase. Tidak mengubah database. Catatan sumber OEM dan batas estimasi diambil dari register bukti historis R03, bukan verifikasi ulang halaman manual.

| Mesin | Pilihan katalog | Node ber-mesh | Induk bertingkat | Anak langsung total | Isian PN kosong | Posisi katalog kosong | Qty model kosong |
|---|---:|---:|---:|---:|---:|---:|---:|
| Tanabe H-74 | 71 | 68 | 8 | 35 | 47 | 61 | 35 |
| Alfa Laval MAB 206S-24 | 118 | 112 | 7 | 60 | 118 | 93 | 57 |
| Shinko GJ 80-25 | 93 | 87 | 6 | 46 | 93 | 58 | 47 |

282 pilihan tidak sama dengan 282 suku cadang OEM. Seluruh ID katalog unik ditemukan dalam GLB, semua subtree memiliki mesh, dan beberapa node induk juga mempunyai mesh sendiri. Anak di UI berasal dari hierarki scene GLB (nearest catalog ancestor), bukan dari penamaan ID atau BOM yang dikarang. Jumlah kosong tidak membuktikan bahwa PN tidak tersedia di manual; harus ditelusuri.

## Perubahan yang diuji

- Panel Komponen bertingkat: daftar induk, pencarian semua bagian dengan nama/posisi/ID, breadcrumb, anak langsung, metadata sumber dan penanda kosong.
- Memilih induk/anak mengisolasi dan memfokuskan geometri nyata. Tombol kembali mengembalikan rakitan utuh. Fungsi lama dan clock dipertahankan.
- Payload JSON HTML ketiga mesin identik byte demi byte dengan R04. Seluruh mesh, ID, rute, gerak dan kuantitas asli tetap.
- Node v22.16.0 berhasil menjalankan adapter pada tiga HTML asli. Browser Chromium via Playwright, 1280×800 dan 390×844, tanpa akses jaringan eksternal. Keenam pengujian lulus pencarian, pilih induk, klik anak, kembali melalui breadcrumb, isolate/restore, Start/Jeda/Lanjut, tidak ada horizontal overflow dan tidak ada galat JavaScript/konsol. Piston Tanabe (6 anak langsung), disc stack Alfa (22 instance ilustratif), set pin kopling Shinko (12 anak) diuji. Screenshot aktual disimpan pada lingkungan privat review, tidak disalin ke repo publik. Renderer CPU fallback aktif pada semua tes; GPU/WebGL, kinerja HP fisik, login deployment dan QA independen belum diverifikasi.
- Endpoint/panel punya tes regresi untuk otorisasi dan hash; CI perlu diperiksa.

## Rekonstruksi R05 masih terbuka

[Brief pekerjaan tiga mesin](../../agensi/orders/tiga-mesin-r05.json) terikat baseline dan paket Ultra Engineering PR #53. Brief memetakan spesialis, reviewer dan butir checklist, bukan pekerjaan yang telah diklaim. Status NOT_DISPATCHED. Worker Alur dikonfigurasi tetapi heartbeat terakhir yang ditemukan pada saat audit adalah 27 November; launcher subagen independen tidak tersedia pada sesi ini. Jangan menyatakan agen aktif atau QA lulus. Rekonstruksi bentuk, PBR, efek dan BOM OEM memerlukan subagen nyata serta master QA yang independen. Gunakan schema-5 sesuai PR #53 sebelum finish(review). Tidak ada publikasi katalog, perubahan hak akses, atau penyimpanan laptop/OneDrive wajib.
