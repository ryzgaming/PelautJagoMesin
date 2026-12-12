# Status QA — MAN L23/30H Mk3 R02

Diperbarui 12 Desember 2026. Pemeriksaan visual independen oleh `/root/man_final_qa`.

**DRAF review, belum READY dan belum lulus penuh. Katalog aktif tidak diganti.** Pemilik boleh meninjau draf dengan batas yang dinyatakan di bawah; persetujuan publikasi/jual tetap terpisah. Agen pembuat bukan pemeriksa independen, dan jumlah agen/bagian bukan bukti kelengkapan OEM.

## Kandidat 12 Desember 2026

Paket privat `cbae8323787b71928eb4deb8ab9b7f018ed1c26bceaa083583973b52701a28fe`,
manifest model `7deb3d8635e84638f13e481250ae7a62f2ebe7df7f052d00e0b5527ff9942beb`.
Terdapat 1.020 mesh yang dapat dipilih, 501.209 segitiga aktif dan 70 rute.
Seluruh 45 blob privat telah dicocokkan dengan checksum server. Ukuran terkompresi
5.178.651 byte. Anggaran awal 450 ribu segitiga terlampaui, kinerja HP fisik belum diukur.

- Rumah turbo memakai inlet radial dan tutup muka terpisah. Rotor dan datum poros tetap.
  Panel lokal memiliki 17 bagian termasuk layar, dua selektor dan emergency stop.
  Panel adalah peraga statis. Sumber D01 halaman 301–302 dan 383–385, serta
  brosur pabrikan TCR halaman 1–2. Susunan tombol dan ukuran fitting masih estimasi.
- Enam cabang kepala terhubung ke kolektor HT. Rumah termostat memiliki rute resirkulasi
  ke pompa dan rute keluar ke G2 sesuai skema D01 halaman 253–254. Kedua cabang
  memperagakan arah aliran saat RUN tanpa menghitung suhu atau pembagian debit.
  Pengujian lokal meliputi lintasan dan sambungan, belum seluruh jaket air.
- Empat render netral dan enam sudut viewer diperiksa pada paket geometri
  `0dca53bf…`. Paket final menambahkan dua marker dan dua rute. Seluruh 102 mesh
  dan buffer biner GLB aliran tetap identik. P20 merupakan foto keluarga mesin.
  Detail generator, fitting dan tata letak panel masih terbatas terhadap varian Mk3.
- Garis pada cooler muncul ketika MSAA SwiftShader aktif, termasuk pada material
  tanpa cahaya. Supersampling 2× dengan batas 3,6 juta piksel memperbaiki garis
  dan tepi yang diperiksa pada viewport desktop dan HP. Hanya MAN yang mengaktifkannya.

## Riwayat 3 Desember 2026

Pemilik mengonfirmasi model kandidat tampil langsung di Alur, tetapi tampilannya
belum cukup realistis. Ini bukan persetujuan katalog atau kelulusan mutu visual.
Checkpoint gabungan 3 Desember 2026 memakai manifest
`5c5d799da5e3520ced3093dd1c8f882b791f624ec4211d98a26d8f94039b3c90`:

- Exterior `756e43b332dcf62d11a8e0b78d86cac518f2494f0ce2d207428895228bce315e`: 50 mesh berubah; 99 lainnya identik. Cover/coaming, panel lengkung, seal dan grip diperbaiki. QA independen menerima 18 mating cover/seal/coaming/gasket dengan Boolean nol serta lingkup stud/frame/clamp yang diperiksa. Kandidat sebelumnya ditolak karena volume irisan yang nyata.
- Internal `4689e3a52fed8fe9b303fadd4d21c9ef26ef6ad7f4341f4b632cebfb7c561ca8`: dua header air cooler berubah; 438 mesh lain serta tabel node/material tetap identik. Header duduk pada muka dalam casing. Sepuluh ray uji menunjukkan jarak sekitar 18 mm di belakang muka cat; ini ukuran model, bukan toleransi OEM. Kedua port terbuka; 72 span aliran cooler diperiksa pada 21 sampel per segmen.
- Material `9a776e906bbdecbd9491d23442ea0cfab6308db68086c98e42e90d2b9bfcae05`: tiga preset, dua aturan node dan stage Tempa MAN. Material lainnya mempertahankan intensitas lingkungan sebelumnya. Bukan bake AO dan bukan preset global baru.

Geometri gabungan menghitung **914 mesh dan 417.999 segitiga aktif** dari GLB dan
scene WebGL. Baseline, flow, port, tur serta override X-ray M1 tetap. Hanya enam
blob privat baru diunggah, 39 dipakai ulang; seluruh 45 checksum remote cocok.
Riwayat unik dipertahankan dan katalog aktif tidak diganti.

Garis perimeter besar cooler terbukti tetap ada pada kondisi lama tanpa bayangan
dan dengan material netral; sumbernya permukaan header/casing yang hampir
coplanar. Koreksi geometri menghilangkan artefak utama pada closeup gabungan.
Boolean mentah sebelum welding vertex ekspor bukan bukti yang cukup; audit
menggunakan salinan QA dengan welding 1 µm dan melaporkan batas itu. Beberapa
garis tipis/tekstur tepi masih terlihat; jangan menyatakan seluruh permukaan
bebas artefak atau menganggap semua bercak sebagai overlap tanpa pemeriksaan.

Checkpoint fixture `5731de62…` melewati pengujian desktop 1280×800 dan HP
390×844 untuk Start/Jeda, X-ray, eksplor injektor 12 bagian, pergantian template,
resize, sesi/canvas tetap dan anggaran shadow 2048/1024. Kondisi diam tidak
memperbarui shadow map. Perbandingan kamera sama menunjukkan komponen internal
kecil sudah gelap pada look terdahulu; ini batas keterbacaan yang tetap dicatat,
bukan alasan meluluskan seluruh materi belajar. Teks template terang juga
memerlukan koreksi kontras terpisah dari kualitas model.

Perbandingan keseluruhan sebelum–sesudah memiliki kamera, viewport dan pose yang
sama. Bentuk serta respons material membaik, tetapi header tinggi, fasia
instrumen kecil di dekat alternator, turbo dan beberapa permukaan masih
sederhana. Kotak besar sisi depan adalah rumah air cooler, bukan panel instrumen.
Foto keluarga dan ilustrasi resmi bukan bukti exact-unit/arrangement.

Hasil pemeriksaan tur terdampak, koreksi kontras dan status deployment yang
selesai sesudah checkpoint ini dicatat pada **[PR #79](https://github.com/ryzgaming/PelautJagoMesin/pull/79)**.
Tidak ada klaim setara Yanmar, READY, mutu visual penuh, atau persetujuan katalog.
Bukti checkpoint awal di bawah tetap historis dan tidak dipindahkan otomatis
menjadi kelulusan untuk aset baru.

## Geometri checkpoint awal

| Aset | SHA-256 |
|---|---|
| Baseline historis | `98f39b187b2d454a6de109929783fd5fb937b2be6b8b8ca4b14180023348424c` |
| Patch eksterior | `faec962dddac796fc9aacaa8f51ee734a741bb69f43459ceb223a87081f63e36` |
| Patch internal | `afcea78a433e571c1bae6f4965f82ee0d5c27f75c5a88f3c3631d802ceae5da3` |
| Patch carrier aliran | `102f8e80e93b7780c23ba2786e1d23b6e9c3111ca25b272198123c867a701dd3` |

Keempat GLB diimpor ulang ke Blender: **914 mesh dapat dipilih, 378.627 segitiga**. Ini jumlah geometri, bukan 914 komponen OEM yang terbukti lengkap. Enam render netral dibandingkan dengan baseline historis pada kamera/cahaya sama. Baseline historis belum dibuktikan identik dengan aset premium aktif.

## Pemeriksaan yang lulus pada lingkup terbatas

- M10: 15 titik yang sebelumnya berubah diperiksa ulang dengan jarak point–triangle float64; deviasi maksimum sekitar 0,358 µm, di bawah ambang asli 10 µm.
- Perbaikan 24 clamp hanya mengubah transform node. BIN, node nonclamp, M10 dan port tetap identik. Penetrasi/gap lama hilang; sisa kontak numerik maksimum sekitar 0,348 µm dalam ambang 1 µm. Bercak hitam/putih pada skala kecil berasal dari kontras material metal; kontrol matte/closeup menunjukkan bentuk bintang utuh. Finish OEM belum diketahui, preset dipertahankan.
- Internal final mengubah enam head dan enam body pompa; 428 mesh lain tetap identik. Dari 24 pasangan fuel yang diuji, 18 tanpa irisan Boolean; enam spring-seat menyisakan satu ULP float32 pada bidang duduk, bukan penetrasi lama 5 mm. Sisa ini dilaporkan, bukan disebut nol atau toleransi manufaktur.
- Oil gear: 61 pose sampel dalam 0–30° tidak beririsan pada bind phase yang dipertahankan. Enam gasket/stud tidak beririsan pada geometri yang sama. Ini bukan audit kontak kontinu seluruh mesin.
- Carrier head: 960 sampel tidak berada dalam material atau melanggar radius pita; margin minimum sekitar 2,804 mm. Bukan bukti semua jalur/pose valve.
- Master patch Blender vs GLB internal: 440 himpunan posisi vertex dunia sama pada pembulatan 1e−7 m. Ini master patch, bukan master seluruh mesin; generator rebuild tidak dijanjikan byte-identik dengan export final.
- Fixture canonical memakai pemuatan checksum/dekompresi di host dan iframe sandbox. Desktop 1280×800, portrait 390×844 dan landscape 844×390 diuji dengan WebGL2 SwiftShader. Injektor 12 bagian dan fuel pump 21 bagian dapat dieksplor; Start/interlock, jeda/lanjut/stop, X-ray, urai/kembali dan template diuji. Marker landscape yang dahulu saling menutup sudah berhasil diklik ulang pada loader `09ef50db…`.
- Audio sintetis diuji dari gesture Start dan sinyal analyser: aktif saat operasi, senyap setelah jeda/mute/stop. Tidak ada klaim penilaian mendengar atau speaker HP fisik. Strip dua sudut menunjukkan crank/rod/piston bergerak terkait; tidak membuktikan semua poros dan dinamika OEM.

## Tur final: 144 frame diperiksa, dengan batas keterbacaan

**144 frame** (16 langkah × awal/tengah/akhir × desktop 1366×768, portrait 390×844 dan landscape 844×390) telah dibuka oleh QA independen melalui 12 lembar frame dan gambar detail terpilih. Runtime fixture: `4f8aadebe6012a0810ef7fceaa34f9de7eca2bc58e70ffeed6c7d3cb8d480f43`; metadata paket: `79b5d21b74e041a16b54a194f9c0fb5eac1be314b1223fe421db66e75d3a6260`.

Perbaikan sudah diterapkan dan diperiksa: frame luar mengikuti X-ray, rute exhaust difokuskan lokal, dua muka gear LO pump terlihat, thermostat terlihat di bawah cooler, serta fit awal portrait lebih besar tanpa memotong mesin/base. Kegagalan desktop lama pada langkah 1/2/10/12/13 tidak disembunyikan; bukti sebelum koreksi tetap disimpan.

Tidak ditemukan kontrol keluar viewport atau target label ber-ID salah pada 144 frame ini. Target komponen tetap dapat dilihat. Ada batas keterbacaan: shaft/konteks starter pada seek portrait/landscape sebagian tertutup balok; kompresor desktop terlihat dari sisi; sebagian konteks impeller HT tertutup pipa dan kontras X-ray lebih rendah. Ini bukan pengesahan lengkap bentuk, engagement ring gear, aliran atau proses OEM. Kartu/panah yang tidak mempunyai anchor aman disembunyikan; penjelasan tetap ada di detail.

**Penting untuk memahami bukti:** 144 frame berasal dari seek ke pose terpilih, bukan rekaman autoplay kontinu. Pengujian terpisah untuk perpindahan otomatis, toggle label/X-ray dan pemulihan kamera/jam sedang berlangsung; hasilnya belum diklaim di dokumen ini. Akses owner-only di website produksi juga masih diverifikasi terpisah. Status delivery terbaru dan hasil lanjutan mengikuti **PR #78 di repositori ini**. Tidak ada klaim seluruh tur PASS atau model READY.

## Batas sumber dan sistem

- Identitas serial/arrangement tidak tersedia. Basis kerja adalah enam silinder L23/30H Mk3 750 rpm dengan cooling System 1.
- Lima original foto keluarga mesin/servis dibuka ulang. Hanya satu foto sisi mesin cukup lengkap; lainnya bare block, head dilepas, gear train terbuka atau rocker terbuka. Tidak sah menjadikannya empat sudut mesin terpasang yang cocok dengan Mk3. Foto nyata enam arah exact unit, skala/datum kamera dan part number masih belum tersedia. Render promosi resmi bukan foto nyata.
- Full terminal BOM, semua sambungan FO/LO/HT/start-air, seluruh gerak nonrigid dan audit swept collision semua pasangan belum selesai. Jalur visual yang tersedia adalah subset, bukan simulasi fluida/tekanan/pembakaran rekayasa.
- Akurasi bentuk/dimensi yang tak bersumber tetap ESTIMATED/ILLUSTRATIVE. Jangan memakai kandidat untuk fabrikasi atau menyebut keseluruhan mekanisme OEM terverifikasi.
- Autentikasi dan pemuatan draf di website produksi masih lingkup verifikasi koordinator. Bukti fixture lokal bukan bukti akses langsung Alur; viewport emulasi bukan HP fisik. Belum ada bukti worker produksi otomatis aktif.

## Melanjutkan dengan AI lain

Gunakan sumber dan runtime kanonis yang sama. Pertahankan model/data, runtime, UI, agensi serta laporan QA terpisah. Perubahan kamera/material tidak memerlukan salinan mesin atau website baru. Catat hash sebelum/sesudah, laporkan delta, dan minta QA independen memeriksa kasus yang terdampak. Pertahankan bukti kegagalan lama dan status UNVERIFIED; jangan mengganti status agen menjadi completed atau membuat alias GLB/HTML hanya agar validator lolos.

Validator historis juga mempunyai asumsi path paket lama. Adaptasi kontrak canonical tidak menghapus gerbang sumber, BOM, aliran atau gerak. Semua check tambahan dengan FAIL, terutama tur, harus ikut verdict. **DRAF dapat ditinjau ≠ READY ≠ disetujui katalog.**

## Identitas bukti asal

Berkas berikut berasal dari audit privat; tabel ini merekam identitasnya, bukan mengklaim file/foto/PDF privat disertakan dalam folder publik ini. Ringkasan di atas adalah handoff yang dapat dibaca ulang.

| Bukti | SHA-256 |
|---|---|
| `qa/final-r02/reimport-candidate.json` | `3b3abd4ba3e48d53bf33b2dfbda34f273a2a749f449c73ad885dac92abaf8da0` |
| `qa/final-r02/master-independent.json` | `74c7a7d8ab1de750cbd8cd294ed92b4126738f680dc8b6868ec95db9292e643d` |
| `qa/final-r02/clamps-after-independent.json` | `5c0c7cd55b45584c5deca56611a6d3b783660679b88fc695415247a3439187c9` |
| `qa/final-r02/fuel-final-independent.json` | `6cdc99e27e17079a28c3103b7312921228331e8fe4a1ba59e52452fb45a6db8f` |
| `qa/final-r02/canonical/final-proof.json` | `50c5a7fc94c43b3b8ce50de0f8799e2d2ce53081fee0f0459b2e77d7a08713b0` |
| `qa/final-r02/source-photo-audit.md` | `074677a78f772a33bd8d296958d9856af8dd7499dae4d3df7944a20b20756cae` |
