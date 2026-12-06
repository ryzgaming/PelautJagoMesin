# Review seluruh mesin — 4 Desember 2026

Tanggal: 4 Desember 2026, Asia/Jakarta. Cakupan: 13 mesin dan satu integrasi Kamar Mesin. Baseline produksi: `82281e1e85718c4f8d0d6f8c5731dfce9936b367`. Branch kerja: `chatgpt/review-semua-mesin`.

## Hasil dan batas status

Kandidat yang sebelumnya hanya berupa sumber lama atau toolkit telah disiapkan sebagai model interaktif untuk review privat. Semua kandidat diarahkan ke **Alur → Mesin → Model & versi → Preview**, pada website asli `https://pelautjagomesin.pages.dev/alur/?mode=mesin`. Status pemasangan ke situs dan bukti akses pemilik dicatat pada bagian pemeriksaan; keberhasilan fixture lokal tidak dianggap sebagai bukti akses situs.

**Keputusan pemilik: PENDING. Persetujuan mengganti model aktif atau menerbitkan kandidat: belum diberikan.** Empat produk katalog yang sudah aktif dipertahankan. Jumlah mesh/node di laporan adalah ukuran model digital, bukan jumlah komponen BOM OEM.

Arti status: **kandidat tersedia** berarti sumber/model bisa dimuat pada pemeriksaan lokal yang disebutkan; **PASS** hanya berlaku pada pemeriksaan dan revisi yang tercatat; **UNVERIFIED** berarti bukti belum mencukupi. Jika suatu kandidat memiliki pemeriksaan wajib yang belum lengkap, kelulusan keseluruhan tetap UNVERIFIED. Kandidat statis diberi label statis dan tidak menampilkan operasi palsu.

## Daftar yang direview

| No. | Mesin / revisi | Pekerjaan yang sudah tersedia | Kekurangan yang tetap terlihat |
|---|---|---|---|
| 1 | Shinko GJ 80-25, R12 dan kandidat Tempa | Preview privat bersama; Start/pause, urai, X-ray, tur enam langkah. | Rute Tempa hanya pipa instalasi parsial; medium serta jalur impeller/volute belum dibuktikan. |
| 2 | Shell-and-Tube Cooler / Heater R01 | Bake full/lite, dua aliran ilustratif LO/FW, potongan, urai dan tur tujuh langkah. | Model generik; geometri lite masih berfacet pada beberapa permukaan. Bukan hasil CFD atau model OEM spesifik. |
| 3 | MAN L23/30H Mk3 R02 | 914 node pilihan; 299 node bergerak menurut runtime; tur 16 langkah. Tiga sudut kamera diperjelas. | Kesesuaian varian/serial, dimensi, sambungan dan interferensi belum lolos audit OEM menyeluruh. |
| 4 | Yanmar 6AYM-WET R07 | Badge revisi diperbaiki; satu Start menampilkan media aktif pada clock yang sama; pilihan media mengatur penekanan tampilan. | Siklus warmup penuh dan HP fisik belum diuji. Tur masih bottom dock; label mengambang/leader belum memenuhi seluruh kontrak tur bersama. Geometri R06 tetap. |
| 5 | HATLAPA V150 R01 | Cooling water aktif sejak awal; 24 pin memiliki nama aksesibilitas; drawer awal landscape tidak menutup kontrol. | Delapan langkah sistem masih manual, belum tur autoplay bersama. Pin padat dan detail OEM perlu review lanjut. |
| 6 | Tanabe H-74 R12 | Tur sembilan langkah, gerak, pause/resume, urai, X-ray; koreksi masuk tur dari X-ray 0%. | Demonstrasi edukasi; sumber OEM, setpoint dan parameter unit tidak dinyatakan lengkap. |
| 7 | Alfa Laval MAB 206S-24 R12 | Tur sembilan langkah dan kontrol bersama; target internal kembali terlihat saat tur setelah X-ray 0%. | Ketelitian OEM dan konfigurasi unit belum dinyatakan PASS. |
| 8 | CAT 3512C HD marine, kandidat toolkit | 600 mesh / 25 rakitan; inspeksi, isolasi piston/crank, urai, X-ray dan potongan. | Kinematika lengkap dan aliran belum tersedia; Start dinonaktifkan. QA 87 mesh historis tidak berlaku untuk kandidat ini. |
| 9 | Plate Heat Exchanger R01 | Dua channel representatif FW/SW, tur sembilan langkah, urai/potongan; hidden flow terlihat langsung saat tur jeda; penunjuk gasket memakai permukaan mesh nyata. | 12 pelat adalah susunan ilustratif. Dua channel bukan bukti seluruh jalur; flange/plate masih berfacet. |
| 10 | DESMI NSLH, pemulihan sumber | 138 mesh / 9 rakitan; geometri sumber dipertahankan, gauge asli dipulihkan, gerak sumber dan kontrol inspeksi tersedia. | Sumber menyebut NSLH Ø215/265 combination 02; unit pemilik, dimensi dan BOM belum terkonfirmasi. |
| 11 | Taiko HD300B, pemulihan sumber | 248 mesh / 17 rakitan; geometri dan gerak sumber dipertahankan, kontrol inspeksi tersedia. | Model/varian, dimensi dan BOM belum diverifikasi terhadap manual/unit pemilik. |
| 12 | Purifier ilustratif, sumber berlabel Mitsubishi SJ-H | 204 mesh / 13 rakitan; model lama dipulihkan untuk review, dengan identitas sumber tetap jujur. | Sumber adalah purifier self-cleaning umum, bukan gambar spesifik SJ-H. Tidak dinyatakan sebagai model SJ-H akurat. |
| 13 | Alfa Laval JWP-26-C80, kandidat struktur | 130 mesh / 10 rakitan; 33 dari 51 posisi parts list direpresentasikan; gambar OEM dan applicability direkam. | Statis; dua plate pack berupa envelope. Jumlah pelat UNKNOWN; profil casing/cover dan detail internal belum lengkap. |
| + | Kamar Mesin R01 | Sumber PR #76 diadopsi dengan provenance; sistem, tur, slot dan router dipakai sebagai mode native dalam viewer kanonis. | Tata letak/ukuran/DN representatif; model perwakilan belum diganti semua dengan model detail. Zona FWG tidak tersedia dalam snapshot. Varian Yanmar memiliki empat pipa putus karena port tidak tersedia. |

## Perubahan penting

Lima kandidat geometri menggunakan satu adapter Object3D dan satu shell viewer Alur. Renderer, inventaris dan sumber payload diperiksa checksum sebelum iframe dibuka. Kamar Mesin memakai runtime native yang telah ada, dengan dispatch sebelum renderer mesin individual dibuat; tidak ada dua renderer aktif atau situs baru per revisi.

Payload baru berada pada penyimpanan privat yang terpisah dari tabel produk. Endpoint dan RPC memeriksa admin. Payload serta dependensi dipatok SHA-256; batas ukuran diperiksa sebelum dekompresi. Perubahan ini tidak menaikkan status QA, tidak menambahkan produk katalog, dan tidak membuat keputusan pemilik.

Tiga recipe kamera MAN hanya mengubah `tour.json` dan integrity `manifest.json`. Sebanyak 43 dari 45 blob tetap identik, termasuk seluruh GLB, motion, flow dan renderer. Pada Plate, koreksi penunjuk gasket mencari segitiga mesh nyata karena pusat bounding box gasket berada di lubang; target tetap `gasket_02`.

## Pemeriksaan dan bukti

Pemeriksaan browser menggunakan Chromium 143 dengan WebGL SwiftShader, desktop serta emulasi viewport portrait/landscape. Ini bukan pengujian perangkat HP fisik. Review visual dilakukan oleh subagen lain dan cross-review root pada temuan kamera yang diimplementasikan penilai. Kesepakatan agen bukan sumber OEM tambahan.

- Build aktual dengan bake Tempa full/lite telah selesai pada snapshot kerja sebelum revisi kamera akhir. Pack mesh tidak diubah oleh koreksi kamera/penunjuk berikutnya. Build final tetap harus terikat commit yang dikirim.
- Geometri lima kandidat lulus pemuatan aktual dan kontrol yang tersedia; CAT/JWP diperiksa sebagai kandidat statis. Hasil awal empat model berisi 80 pemeriksaan; JWP 20 pemeriksaan. Koreksi kontrol potongan/reset CAT diuji terarah 10 pemeriksaan.
- MAN baseline: 15 pemeriksaan runtime di tiga viewport; seluruh 16 langkah desktop dan empat langkah sampel per orientasi HP. Revisi tiga kamera lulus 12 pemeriksaan; sembilan frame dibuka. Satu overlap kecil kartu dengan batang atas needle pada portrait tetap terbuka.
- Plate: kegagalan label gasket pada tiga viewport dicatat lalu diperbaiki. Retest 19 pemeriksaan meliputi tiga langkah dengan surface anchor, flow saat seek jeda dan pemulihan clock. Retest source terkini Shell/Shinko 54/54; restore clock nonnol Plate 7/7 dan Shinko 6/6. Kesalahan pembanding object pada harness Shinko dipertahankan sebagai diagnostik, bukan bug produk.
- Kamar Mesin: 16/16 pemeriksaan actual-loader pada tiga viewport; satu canvas/WebGL, tutup-buka tur, pergantian slot dan missing port ditampilkan. Dua perbaikan framing dibuka penilai terpisah.
- Tes utama 270/270, Alur 114/114, worker 20/20, kontrak MAN 3/3 dan DOM publisher/navigasi/library lulus.
- Store privat: RLS aktif, hak tabel anon/authenticated ditolak, anon tidak dapat menjalankan RPC, dan RPC nonadmin ditolak dengan `42501`. Admin guard live berasal dari tabel admin/profil, bukan `user_metadata`. Bukti berada pada [laporan akses privat](qa/review-semua-2026-12-04/private-draft-security.json).
- Store dibaca balik setelah upload: 21 blob draft, 9.554.108 byte gzip; dua blob delta MAN, 8.993 byte gzip. Seluruh compressed SHA cocok; tabel produk masih berisi empat ID awal. Lihat [bukti store final](qa/review-semua-2026-12-04/private-store-final.json).
- Pemeriksaan dengan sesi pemilik pada situs produksi: **UNVERIFIED**. Browser pemeriksaan mencapai halaman masuk admin. Tidak ada klaim akses live hanya dari fixture; status build/deployment final dicatat pada PR dan serah terima.

[QA independen dan koreksi hasil awal](qa/review-semua-2026-12-04/independent-qa.md) menjelaskan temuan, batas dan kegagalan harness. Metadata model privat ada pada manifest kandidat masing-masing; sumber, provenance, inventaris dan generator ada di paket `produksi/` terkait. Screenshot internal tidak dimasukkan ke repo publik.

## Yang perlu diputuskan setelah review

Pemilik dapat memeriksa bentuk luar, bagian dalam, gerak yang tersedia, kamera, label dan penggunaan HP. Catat revisi/hash yang dipilih, koreksi yang diminta, serta model yang boleh menggantikan versi aktif. Jika model masih bersifat ilustratif atau statis, label itu tetap melekat pada kandidat dan tidak berubah menjadi akurat hanya karena disukai.

Data unit/serial serta sumber OEM yang belum tersedia tetap menjadi kekurangan terpisah. Tidak ada klaim lengkap sampai baut, siap manufaktur, atau aman untuk pengoperasian mesin nyata. Langkah publikasi baru dilakukan setelah keputusan pemilik terikat pada kandidat yang sama dan pemeriksaan wajib yang relevan selesai.
