# QA independen — kandidat review semua mesin

Tanggal penilaian: 4 Desember 2026 (Asia/Jakarta). Penilai: Penjaga Konteks OrangMesin, terpisah dari penulis model/UI. Status dokumen: cakupan runtime dan retest kamera yang ditugaskan selesai; temuan terbuka tetap tercatat. Ini bukan persetujuan pemilik dan bukan izin publikasi. Tidak ada kelulusan agregat semua mesin.

## Batas pemeriksaan

Pengujian memakai source aktual checkout `chatgpt/review-semua-mesin`, base `82281e1e85718c4f8d0d6f8c5731dfce9936b367`, Chromium 143 dan WebGL SwiftShader. Sumber privat R04 dirakit dalam memori, diperiksa SHA terhadap manifest, tidak disalin ke repo. Resolusi desktop 1280×800, portrait 390×844, landscape 844×390. Ini emulasi viewport, bukan tes HP fisik. Tidak memakai login pemilik Alur.

QA handle hanya membuka objek runtime untuk observasi atau mengubah kamera pengujian. Enam sudut adalah pemeriksaan render aktual; bukan pembuktian dimensi/akurasi terhadap OEM. Pada screenshot Yanmar, animation loop dihentikan sementara agar SwiftShader bisa menangkap frame lalu dipulihkan, algoritme simulasi tidak diganti.

## HATLAPA V150 R01

Sumber model prosedural aktual memuat 24 kelompok komponen. Desktop dan portrait: Start/pause/resume, X-ray+cut, explode interlock/reset, delapan langkah sistem manual, dan operation Start/Stop lulus. Enam sudut desktop serta gambar UI sudah dibuka secara visual. Tidak terlihat mesh hilang atau seluruh model terpotong, tetapi nomor pin padat dan banyak pin komponen tersembunyi bertumpuk.

Tiga temuan awal telah diperbaiki penulis dan di-retest pada landscape:

| Temuan | Dampak | Hasil retest |
|---|---|---|
| Cooling water default mati pada Start | Lapisan pendingin tidak tampak tanpa pilihan manual | PASS: `water=true` sejak Start |
| 24 pin memiliki aria-label kosong | Pembaca layar tidak mendapat nama bagian | PASS: semua 24 pin berlabel |
| Drawer landscape menutup model dan Play/X-ray pada initial | Kontrol bawah terhalang pointer | PASS: initial drawer tertutup; frame model dan toolbar terlihat |

Retest `hatlapa-retest-report.json` menjalankan kembali kontrol normal, urai/reset, delapan langkah dan operation pada landscape. Tombol Panel tetap tersedia; saat panel dibuka memang berupa drawer. Butir otomatis `viewport-controls` tetap UNVERIFIED karena mencakup item di panel scroll, bukan diagnosis bahwa semua kontrol terpotong.

Kesenjangan terbuka: delapan langkah sistem ini masih pilihan manual; belum merupakan tur autoplay dengan label mengambang/leader dan kamera per langkah sesuai kontrak shared viewer. Akurasi geometri/dimensi, benturan dan BOM OEM belum diangkat menjadi PASS.

## Yanmar 6AYM-WET R07

GLB native berhasil dimuat, 1368 Tempa surfaces dan 1184 entri pilihan komponen terdeteksi. Enam sudut desktop aktual dibuka; seleksi injector, urai/reset dan pause/resume terbukti. Badge revisi sudah R07.

Harness awal mencatat FAIL pada Start karena menuntut perubahan crankAngle saat fase masih engaging, sedangkan fase berikutnya terbukti cranking. Itu cacat timing harness, bukan bukti mesin gagal Start. Percobaan tur kedua juga lupa membuka kembali menu Opsi setelah exit; kegagalan itu tidak dipakai sebagai bug produk. X-ray/portrait mengalami timeout SwiftShader saat renderer sibuk, sehingga cakupan itu belum dapat dinyatakan PASS dari laporan awal. Laporan awal dihentikan setelah load landscape dan tidak dianggap lengkap.

Retest terarah current source pada landscape memakai tunggu fase cranking aktual. Start mencapai rpm>0 dan crankAngle bergerak; setiap route physical lintas media terlihat pada clock yang sama. Mengubah Fuel/Lubrication/Freshwater/Seawater hanya mengubah emphasis, route physical tetap terlihat: PASS untuk patch ini. Switching thermal bypass/exchanger selama warmup penuh belum diuji dengan waktu nyata. Retest X-ray bertahan saat pindah Systems/Operation dan satu transisi tur otomatis nyata, pause, next, serta exit: PASS. `yanmar-focused-report.json` memuat lima butir PASS dan satu butir FAIL berupa timeout screenshot akhir 90 detik setelah Reset; tangkapan akhir dan gabungan pemeriksaan butir itu UNVERIFIED, bukan bukti seluruh produk gagal. Tidak ada page error saat cakupan yang berhasil. Tur tetap memakai bottom dock, sehingga kontrak label mengambang/leader belum terpenuhi.

## Shared R04 — Shinko/Tanabe/MAB

SHA sumber privat cocok dengan `sourceManifest` sebelum dirakit. Desktop Shinko dan Tanabe sudah memuat WebGL asli, enam sudut, Start/pause/resume/Stop, X-ray, urai, semua 6/9 langkah tur, satu transisi autoplay nyata, detail opsional, isolate dan exit. Seluruh assertion tersebut lulus. Shinko dan Tanabe enam sudut serta seluruh enam/sembilan gambar tur desktop telah dibuka; floating caption/leader terlihat dan target utama terbaca. Permukaan cast masih tampak sangat bertekstur pada muka flange; tidak ada klaim akurasi material.

Koreksi fixture: hasil mobile pada `shared-runtime-report.json` tidak sah sebagai bukti responsif karena parent iframe belum memiliki viewport meta, menyebabkan browser mobile memakai layout desktop diperkecil. Hasil mobile itu dibatalkan; harness diperbaiki dan assert `innerWidth/innerHeight` harus sama dengan viewport yang diminta. Hasil yang berlaku berada di `shared-current-report.json`: 43 assertion PASS, meliputi Shinko dan Tanabe portrait/landscape serta MAB desktop/portrait/landscape. Desktop Shinko/Tanabe pada laporan awal tetap terikat snapshotnya. Gambar MAB enam sudut serta seluruh sembilan langkah desktop juga sudah dibuka. Perpindahan ke semua langkah memakai seek UI; hanya satu transisi otomatis tiap run yang ditunggu, bukan seluruh autoplay tanpa interupsi.

Temuan visual kombinasi: setelah X-ray diubah 60% lalu 0% dan tur dimulai, `tourReveal` mengubah boolean X-ray tetapi menyisakan intensitas `r12Xray=0`. `r12Ghost` lalu menghasilkan opacity1. Pada langkah internal Tanabe (piston/oli/cooler), housing tetap menutupi target meskipun objek secara programatik visible dan dalam bounds. Ini menunjukkan assertion geometry-visible tidak membuktikan target terbaca. Dilaporkan ke penulis untuk perbaikan intensity dari recipe saat masuk langkah, dengan pemulihan pilihan awal pada exit. Semua klaim tur-lulus di atas hanya mencakup assertion kontrol/layout, bukan kelulusan visual keseluruhan. Koreksi penulis sudah diuji: X-ray 60% → 0% → masuk tur semua langkah → keluar, pada portrait aktual 390×844. Shinko dua butir PASS dalam `shared-xray-retest-report.json` (laporan parsial karena sesi dihentikan; kedua butir selesai), Tanabe dan MAB empat butir PASS dalam `shared-xray-retest-remaining-report.json`. Opacity housing turun sesuai recipe dan nilai pengguna kembali 0 pada exit. Ketiga gambar target internal sudah dibuka; target sekarang terlihat. Temuan ini RESOLVED pada template SHA `b9c0e8bf501c68473ab51916321baeb8b4afde48d471cb8f097888d196e681e7`. Perubahan template setelah hash itu tidak otomatis mewarisi hasil; retest terdampak mengikuti lingkup perubahan.

## Cross-review Plate HX

Dua contact sheet desktop/HP (16 frame material asli) dibuka: empat port/frame/plate pack terlihat, render multisudut+urai+section berada di kanvas. Bayangan diagonal dan permukaan seperti terlipat membuat inspection gasket dan sambungan sulit.

Dua closeup netral sebelum/sesudah patch `MACHINED_PLANES` juga dibuka. Bidang frame dan sebagian besar muka flange lebih rata: perbaikan lokal terkonfirmasi. Masih ada crease segitiga pada muka flange, bore/lubang baut berfaset atau bergelombang, dan garis tajam plate pack. Kualitas permukaan keseluruhan belum PASS. Pemeriksaan awal ini memakai lab Tempa. Setelah itu, dua frame runtime actual-loader (`cooler-heater-plate-r01-desktop-start-paused-evidence.png` dan `tour-4.png`) dibuka: warna FW/SW dan legend ilustrasi dapat dibedakan; caption langkah5/9 menuju portB bawah terbaca tanpa menutup port. Garis sirkuit overview tipis dan plate pack gelap; frame tidak membuktikan arah gerak atau jalur kanal/solver termal. Facet flange masih tampak. Tidak mengklaim seluruh sembilan langkah/HP telah dibuka oleh penilai ini. Geometri sumber tetap generik, bukan unit OEM tertentu.

## JWP — sumber dan applicability

PDF aktual SHA `6dc997c5e0d1fa497961fc08cad4870e43462382c9fac70fb1caf05f10c57d07`. Halaman 2/54/67/68 dirender lalu dibaca visual. Halaman2 printed `JWP-26-C80/100`, doc026WE07PT4 ON7947/R:00/97.05.01; catatan tulisan tangan JWP-26-C80 B. Halaman54 adalah dimensional drawing JWP-26-C80(B), Doc9.2.2.5.1 Ed96.04, drawing98517313 R00. Halaman68 parts drawing98516349 R02, article98516349-83, varian JWP-26-C80 DIN 440/220. Ini mendukung kandidat exterior varian tersebut; kesesuaian dengan unit pemilik UNKNOWN. Note ±5 mm sumber tidak boleh menjadi klaim toleransi model tercapai. Kandidat scene SHA `45aa4ae2166655210f6bed9feb41c5a9203661c414f1fe7878da28ff6ecb9d1a` kemudian diterima dan sembilan frame netral termasuk dua cover-open dibuka. Struktur besar, port dan tumpuan terbaca serta terbingkai. Siluet casing/cover terlalu rata atau kotak dibanding kurva side view halaman54/67; pola fastener depan belum terbaca jelas; dua plate-pack envelope berupa slab ilustratif, bukan detail atau jumlah plate OEM. Kandidat layak diperlihatkan sebagai struktur bersumber dengan temuan terbuka; akurasi exterior/OEM dan kelengkapan internal belum PASS. Penulis telah menerima temuan, snapshot tidak diubah.


## Legacy DESMI, Taiko dan Mitsubishi

Delapan gambar desktop per aset pada `qa-object-final` dibuka secara independen: assembled, lima sudut sumbu, cut dan exploded. Tiga gambar portrait 390×844 juga dibuka. Model dan kontrol utama terbingkai; tidak terlihat kehilangan seluruh rakitan atau crop besar. Gambar cut pada snapshot ini masih menampilkan panel yang menutup sebagian objek sehingga tidak membuktikan seluruh internal terbaca. Penulis melaporkan 80 assertion PASS dari `tools/gpt-production/qa_object_review.mjs`; itu laporan penguji lain, bukan eksekusi independen penilai ini. Snapshot tersebut mendahului perubahan cut terbaru.

Mitsubishi berlabel `ilustrasi historis purifier`; identitas OEM SJ-H tidak dipastikan oleh sumber generic. DESMI/Taiko juga belum memperoleh kelulusan OEM/arah gerak/aliran dari review gambar ini. Gerak yang tersedia tetap ilustrasi.

## CAT 3512C — geometri toolkit aktual

Scene SHA `a9b74c90a609b480292790e2072eee7e7078bac0ca3ccff191bdb29acc32da11`. Enam sudut/assembled/exploded dibuka; dua bank, aksesori dan rangka terbaca serta seluruh model terbingkai. Frame internal 3/4 X-ray dan cut+X-ray diperiksa setelah panel disembunyikan lewat tombol aktual: kelompok internal terlihat, tetapi overview terlalu kecil untuk verifikasi bagian individual.

Dua frame isolate `INT-PISTON-01` dan `INT-CRANK-01` kemudian dibuka. Piston bowl/ring grooves dan susunan crank terbaca; keduanya terbingkai penuh dan caption tidak menutup objek. Caption menampilkan ID, UNKNOWN part number dan ESTIMATED/INFERRED. PASS terbatas untuk keterbacaan isolasi dan keterbukaan status sumber; jumlah/dimensi/clearance atau bentuk OEM belum diperiksa. Tombol Start tidak menjalankan engine kinematics: UI menyatakan gerak/aliran belum tersedia, sesuai batas sumber toolkit. QA87 historis tidak diwariskan.

## MAN R02 — baseline runtime dan tindak lanjut kamera

Paket privat diverifikasi independen: 42 referensi manifest, 23.873.213 byte raw, seluruh SHA dan ukuran cocok (`man-integrity.json`). Empat GLB dapat dibaca. Manifest privat SHA `977d68723cb41959c2483ec69d30d914c1a426ef5b8a92623a4bcf704d08556a`; status sumber `review-not-catalog`, QA UNVERIFIED, catalogApproval null.

Runtime native current assembler memuat 914 komponen dan 299 moving menurut probe aktual. Enam sudut desktop dibuka; model terbingkai tanpa crop besar. `man-runtime-report.json` selesai dengan 15/15 assertion PASS: load, Start/pause/resume/Stop, X-ray/urai, tur dan tidak ada page error pada desktop, portrait serta landscape. Start/crank bergerak, pause membekukan clock, resume melanjutkan, Stop menghentikan. Seluruh 16 langkah tur desktop dapat dimasuki dengan seek UI; empat langkah representatif 0/6/10/15 per orientasi HP juga lulus index dan load. Delapan gambar tur HP dibuka; caption, leader dan transport berada di viewport. Ini belum merupakan bukti seluruh autoplay atau semua langkah mobile. Cut tidak tersedia pada preserved candidate ini; tidak diklaim lulus.

Seluruh 16 gambar tur desktop dibuka. Caption/leader terbaca, tetapi tiga temuan fokus visual tetap terbuka walau probe memberi `candidate-clear`: langkah7 `INT-FUEL-RACK-01` sebagian terhalang pelat/duct dekat; langkah8 `INT-INJECTOR-NEEDLE-01` dikelilingi duct opak yang dominan; langkah15 `INT-HT-IMPELLER` kecil di balik jacket/pipa. Eksplorasi fixture kemudian menemukan tiga recipe kamera lokal pada mesh asli tanpa perubahan geometri, transform, shell, algoritme opacity atau timing. Gambar yang diperiksa: `man-camera-candidates-step-6-primary.png`, `man-camera-needle-close-step-7-primary.png`, `man-camera-candidates-step-14-auto.png`. Rack/gear, needle/tip, dan impeller utuh lebih terbaca; setiap pilihan lulus opaque camera, actual surface anchor dan label-fit planner. Nilai recipe serta batasnya berada di `man-camera-recommendations.json`. Root kemudian membuka ketiga frame rekomendasi dan menyetujui implementasi data kamera, terpisah dari owner approval. Atas penugasan itu, penilai mengubah hanya tiga recipe `build_tour.py` dan meregenerasi metadata paket; source/model/UI lain tidak disentuh. Perubahan menyentuh `tour.json` dan integrity `manifest.json` saja; 43 blob lain identik. Recipe yang ditulis penilai mendapat cross-review visual root; retest bukan pemeriksaan OEM independen baru. Review-manifest final SHA `0e256ca806ef1789b96fe7af27f4096fc08512dfcf303ae0a2ca0a419e373f9e`, tour SHA `c353f7f53cdf4da89c193ae1204f235bdfe56756a865ecb05ea7465efc497efc`. Rincian delta berada di `man-camera-package-delta.json`. Retest aktual `man-camera-acceptance-report.json` selesai: 12/12 assertion PASS pada tiga recipe × desktop/portrait/landscape ditambah exit/error. Seluruh sembilan frame final dibuka. Tiga kendala framing utama teratasi; target rack, needle/tip dan impeller terlihat. Sisa temuan visual: pada portrait, kartu fuel-nozzle menutup sebagian batang atas jarum (planner labelCover 0,112 terhadap area kartu/box target); tip serta bagian bawah tetap jelas. Jadi hasil 12 PASS tidak menyatakan zero-overlap label atau seluruh kontrak visual lulus. Tidak ada page error. Semua label target cocok, anchor/labelFits valid dan cameraInside opaque false pada cakupan tersebut. Root melaporkan dua blob baru diunggah privat dengan raw/gzip SHA cocok; penilai ini belum melakukan readback layanan atau login pemilik. Akurasi OEM, sambungan, media dan interferensi belum PASS.


## Kamar mesin R01 — frame native

Delapan frame native pada payload SHA `2819b11d89a5dc7053600e28c5efde43583a1079f4af5a7cbcd7fa53e13f653b` dibuka: desktop POV/overview/tour/missing-port/X-ray dan phone POV/overview/slots. Badge `representatif`, teks bentuk perwakilan, kotak dimensi dari GLB, dan empat sambungan putus setelah pertukaran slot ditampilkan. Kontrol utama, joystick, Pakai tangga dan close drawer dapat dibaca dari frame.

Dua temuan pada snapshot awal: phone overview memotong sisi kiri/kanan ruang dan label; desktop tur langkah4/8 Pompa air laut No.1 terhalang deck/kolom sehingga target kurang jelas. Penulis memperbaiki fit portrait berbasis bounds/aspect dan pemilihan kamera lower-deck. Dua frame baru dari actual loadReview → canonical iframe kemudian dibuka: `qa-loaded-desktop-tour-pump.png` dan `qa-loaded-portrait-overview.png`, payload SHA `6975b423ab1c0318dbfc41959b68e8211b6238ebbac727b655505e886f7d7297`. Pompa/motor/coupling/suction/discharge kini terbaca utuh dan caption tidak menutupi pompa; envelope ruang serta label yang tampil masuk portrait. Kedua temuan RESOLVED untuk framing yang diperiksa. Penulis melaporkan 16 cek runtime PASS pada tiga viewport termasuk satu canvas/WebGL, close/reopen tur dan swap empat port putus; itu eksekusi penulis, bukan eksekusi ulang penilai. Pemeriksaan ini tidak menguji gerak POV/router, collision, physics, actual canonical bridge, login Alur atau HP fisik. Pernyataan tanpa bentrok di UI dibatasi pada router dan belum dibuktikan oleh inspeksi screenshot ini.

## Audit statis store geometri draf

Migration `20261203183735_private_draft_geometry_review.sql` menempatkan payload di schema privat, mengaktifkan RLS, mencabut hak table anon/authenticated/PUBLIC, menggunakan fungsi definer dengan search_path kosong dan guard `is_admin() IS NOT TRUE`. Wrapper public invoker hanya memberi EXECUTE kepada authenticated; fungsi tetap melakukan admin guard. Tidak ada perubahan produk/katalog pada SQL ini. Tidak ditemukan blocker di teks SQL baru.

Definisi dependency `alur_access_private.is_admin()` tidak ada di migration ini. Root kemudian memeriksa layanan aktual dan menyimpan `private-draft-security.json`; penilai membaca laporan itu, tidak mengeksekusi ulang SQL live. Laporan root menyatakan RLS aktif; SELECT table anon/authenticated false; EXECUTE RPC anon false; authenticated tanpa owner claims ditolak 42501; guard memakai join public.admins dan public.profiles nonblocked dengan auth.uid(), bukan user_metadata. Hash upload terkompresi dilaporkan cocok. `liveOwnerBrowser` tetap UNVERIFIED. Audit statis independen dan laporan uji role root adalah bukti berbeda; tidak ada klaim login pemilik oleh penilai ini.

Rujukan resmi Supabase yang diperiksa: https://supabase.com/docs/guides/database/functions (search_path kosong, pembatasan EXECUTE dan guard isi fungsi) dan https://supabase.com/docs/guides/database/postgres/row-level-security. Changelog https://supabase.com/changelog.md diperiksa pada 4 Desember 2026 WIB.


## Audit statis integrasi Room/Object — penutupan

`integration-static-review.json` menyimpan hash tepat file yang ditinjau dan lima cek statis. Tidak ditemukan blocker pada rantai akses privat, kecocokan ID, renderer ganda aktif, validasi payload atau jalur build source privat. ID UI `kamar-mesin-r01` memang berbeda dari storage/API `kamar-mesin-review`; pemetaan loader, metadata, allowlist API dan upload konsisten. Dispatch Room kembali sebelum renderer mesin individual dibuat; adapter Object memakai renderer yang diterima dari shell.

Loader Room memeriksa raw/gzip SHA, identitas/dependensi/data/UI. Native source datang dari endpoint privat; build metadata menyalin descriptor, bukan payload. Sandbox iframe tidak memperoleh same-origin. Middleware `/alur` memeriksa admin untuk seluruh asset/API; endpoint memeriksa admin lagi dan memanggil RPC ber-guard. Cek ini membaca source, bukan login pemilik atau pembuktian seluruh route pada deployment. Snapshot dist dibuat selama integrasi berjalan; final build/root deployment masih gerbang terpisah. Source setelah hash laporan harus ditinjau sesuai dampak perubahannya.

## Penyimpanan bukti

Folder QA ini berisi screenshot privat dan render halaman manual untuk pemeriksaan internal. Jangan commit seluruh folder/PNG ke repo publik tanpa memilih artefak aman. Laporan raw yang belum finished bersifat parsial; kesimpulan di atas membedakan error harness dari temuan produk. Owner decision belum diberikan; publication/integrasi live belum diverifikasi oleh penilai ini.

## Hash sumber untuk retest

- `produksi/hatlapa-v150-r01/ui-workspace/workspace.js`: `8b4f5d3e0aa3a7eda362aa2c9a931253c48504fdd6a89c49eb1a822a93a2316a`
- `produksi/yanmar-6aym-wet-r07/runtime/engine-session.js`: `1edc82559599283060f0c428b33dad98c65e40f1a37d2cce2f94c8691117482b`
- `supabase/migrations/20261203183735_private_draft_geometry_review.sql`: `e80fd1c6ea52580a3403f90296583dde79b986e758bba4f14832dfdf38d9f731`
