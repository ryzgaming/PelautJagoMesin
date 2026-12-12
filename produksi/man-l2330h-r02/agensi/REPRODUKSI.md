# Sumber produksi MAN L23/30H Mk3 R02

Skrip ini adalah sumber buatan tim untuk membangun ulang kandidat dan menjalankan pemeriksaan terbatas. Model binari, master Blender, PDF/foto pihak ketiga dan kredensial **tidak disertakan**. Ambil input melalui penyimpanan privat yang memang dapat Anda akses. Hash mengidentifikasi input tertentu; tidak memberikan izin mengambil aset yang aksesnya belum tersedia.

## Komposisi draf 12 Desember

Gunakan Blender 4.3.2. Mulai dari baseline privat `98f39b18…` dan paket sebelumnya
`5c5d799d…` (PR #79). Gunakan direktori baru untuk keluaran. Perintah dasar di bawah
membangun patch sumber. Untuk menyusun geometri yang ditampilkan, ikuti juga langkah ini.

1. Gunakan `build_flow.py` bersama modul HT dalam direktori yang sama. Jalankan
   `register_ht_outlet.py --ports <ports-baru> --inventory <inventory-flow-baru> --scope <scope-62> --routes <routes-62> --output <viewer>`.
   Input 62 rute berasal dari paket sebelumnya. Hasil memuat 70 rute dan sembilan kelompok HT.
2. Gunakan master internal dengan sembilan perubahan HT, SHA GLB `8234255c…`.
   Tiga bagian pompa dan enam casting kepala cocok dengan ekspor master beku.
   Regenerasi Boolean kepala bisa menghasilkan triangulasi berbeda. Pada kepala keenam
   dijumpai dua posisi tambahan dalam regenerasi. Verifikasi ulang bila membangun dari awal.
3. Terapkan [delta turbo dan panel](produksi/exterior-detail/README.md) ke internal tersebut
   dan eksterior `756e43b3…`. Pertahankan pengecualian baseline, tambahkan kelompok
   M19 serta HT ke inventory, dan perluas kelompok turbo sesuai `subassemblies.json`.
4. Bangun [material](produksi/tempa/README.md) dengan ketiga GLB final dan
   `realism-look.json`. Pada manifest model aktifkan `renderer.antialias = "supersample"`,
   hitung ulang jumlah mesh serta checksum setiap aset sebelum mengemas.
   [Skrip penyusunan](produksi/prepare_candidate.py) memeriksa paket privat sebelumnya,
   menyusun inventory dan menulis hasil terpisah di direktori QA tanpa mengunggahnya.

## Susunan sumber

- `produksi/exterior/build_exterior.py`: generator patch eksterior.
- `produksi/internal/`: generator utama dan lima modul pendamping `systems_addons.py`, `repair_interfaces.py`, `readable_notes.py`, `cac_header_fit.py`, `ht_head_outlet.py`. Jalankan hanya `build_internal.py`; modul lain memakai konteks generator, bukan program CLI mandiri.
- `produksi/flow/build_flow.py`: generator carrier/rongga aliran ilustratif.
- `produksi/tour/build_tour.py`: penulis data tur; bukan runtime atau bukti visibilitas.
- `produksi/tempa/`: pemetaan material, dengan petunjuknya sendiri.
- `produksi/apply_inspection_overrides.py`: menetapkan rangka penopang luar `SM_base_M1_0` sebagai transparan hanya saat X-ray aktif. Jalankan setelah normalisasi inventory: `python3 "$MAN_SOURCE/produksi/apply_inspection_overrides.py" --model-dir "$MAN_JOB/package/model"`. Geometri, inventory historis, fastener dan komponen dasar lainnya tidak diubah.
- `qa/exterior/`: pemeriksa identitas/bounds, antarmuka, permukaan frame dan renderer.
- `qa/flow/`: pemeriksa manifold carrier, probe sambungan/ribbon dan renderer.

Tidak ada skrip QA internal baru yang direka dari generator internal. Lima berkas internal tetap dalam produksi. Pemeriksaan independen penuh dan hasil browser ada pada paket bukti privat; skrip yang tersedia di sini bukan seluruh proses atau sertifikasi OEM.

## Input yang harus dipatok

Baseline adalah GLB sumber historis Site, **bukan klaim byte-identik dengan model produk aktif di Storage**. SHA-256 baseline:

`98f39b187b2d454a6de109929783fd5fb937b2be6b8b8ca4b14180023348424c`

Checkpoint awal yang diperiksa pada 3 Desember 2026 mempunyai hash berikut. Periksa manifest review aktif dan delta realisme di bawah sebelum menjalankan pemeriksaan untuk revisi lain.

| Aset | SHA-256 |
|---|---|
| `exterior-patch.glb` | `faec962dddac796fc9aacaa8f51ee734a741bb69f43459ceb223a87081f63e36` |
| `internal.glb` | `afcea78a433e571c1bae6f4965f82ee0d5c27f75c5a88f3c3631d802ceae5da3` |
| `flow-patch.glb` | `102f8e80e93b7780c23ba2786e1d23b6e9c3111ca25b272198123c867a701dd3` |

Eksterior checkpoint awal memuat koreksi transformasi 24 clamp; buffer geometri dan node lainnya identik dengan sumber sebelum koreksi. Ekspor ulang dapat berbeda serialisasi TRS, dengan paritas posisi yang diuji hingga 0,243 µm. Hash regenerasi tidak otomatis menerima kelulusan kandidat.

### Delta realisme setelah umpan balik pemilik

Kandidat eksterior `756e43b332dcf62d11a8e0b78d86cac518f2494f0ce2d207428895228bce315e`
memperbaiki 50 mesh: coaming/cover/seal, panel lengkung, penutup ujung dan grip.
Seluruh 99 mesh di luar lingkup, M10 dan port dipertahankan. Sumber publik
merekam bentuk baru; dimensi/fillet/grip serta flange dudukan tetap estimasi
berbasis sumber yang dijelaskan dalam QA, bukan ukuran OEM.
Regenerasi segar mempunyai atribut vertex, normal, indeks dan transform sama
pada lingkup yang diperiksa, tetapi packing GLB berbeda. Jangan menuntut atau
mengklaim SHA byte-identik. CLI publik tetap memakai input/output eksplisit.

QA independen memeriksa 18 pasangan cover/seal/coaming/gasket setelah koreksi
mating; tidak ada volume irisan pada pasangan tersebut. Ini tidak meluluskan
seluruh antarmuka mesin. Internal `4689e3a52fed8fe9b303fadd4d21c9ef26ef6ad7f4341f4b632cebfb7c561ca8`
memperbaiki dua header air cooler; 438 mesh lainnya tetap identik. Header duduk
pada sisi dalam casing, dengan posisi seluruh tube dan port tetap. Model baru
mempunyai 417.999 segitiga aktif dan 914 mesh, dihitung dari indeks GLB.
Generator/master kedua header cocok dengan atribut kandidat pada pemeriksaan
terbatas; keterbatasan reproduksi seluruh internal di bawah tetap berlaku.
Pengujian gabungan visual dan interaksi terpisah dari audit geometri ini.
Hash review aktif mengikuti manifest,
bukan otomatis berpindah ketika generator diperbarui.

**Batas reproduksi internal:** generator memasukkan perbaikan terbatas enam casting kepala dan recess enam dudukan pegas. Regenerasi segar diketahui dapat menghasilkan triangulasi berbeda dari GLB kandidat `afcea78…`. Sumber ini dapat dilanjutkan, tetapi belum terbukti membangun ulang byte-identik kandidat tersebut. Jangan mengganti hash kandidat, memindahkan kelulusan QA atau mengklaim determinisme tanpa mengukur dan memeriksa hasil baru. Perubahan versi Blender/Boolean/export juga harus dicatat.

Referensi teknik D01 mempunyai SHA-256 `d7129eac7608bb0e29476d30adf6b210b543750cc1b9a45e00962ea2c9c8c38c`. PDF tetap privat; URL/locator sumber berada di metadata tur. Bentuk detail dan jalur ilustratif tetap estimasi walaupun generator dapat dijalankan.

## Direktori input privat

Pilih direktori kerja di luar repo. Jangan menaruh GLB di samping skrip publik. Contoh variabel di bawah harus Anda ganti dengan lokasi berizin yang tersedia:

```sh
MAN_JOB=/path/to/private-man-job
MAN_BASELINE=/path/to/authorized/baseline.glb
MAN_SOURCE=produksi/man-l2330h-r02/agensi
```

Probe mengharapkan tata letak eksplisit berikut di `MAN_JOB`:

```text
model/
  patches/exterior/  exterior-patch.glb, exterior-master.blend,
                    inventory.json, replacements.json, ports.json, frame-cutters.json
  patches/internal/ internal.glb, inventory.json, replacements.json
  patches/flow/     flow-patch.glb, inventory.json, replacements.json, ports.json
  flow/routes.json
qa/
  baseline-motion-720.json
```

`routes.json` adalah data rute yang disusun spesialis; generator carrier **tidak** otomatis menghasilkan seluruh rute mesin. Ambil versi data yang terikat hash kandidat dari paket privat, beserta `qa/baseline-motion-720.json` yang berisi sampel matriks mekanisme 720°; data gerak itu juga harus sesuai baseline. QA harus memakai ketiga patch yang cocok, bukan mencampur file dari revisi berbeda.

## Membangun kandidat baru

Perangkat kerja yang digunakan: Blender 4.3.2 dengan `bpy`, serta Python 3.12 dan NumPy untuk validator non-Blender. Cek CPU/RAM/storage dahulu. Output adalah direktori privat eksplisit; pilih direktori baru agar bukti lama tidak tertimpa. Perintah di bawah melakukan build yang bisa lama; tidak dijalankan otomatis oleh dokumentasi ini.

```sh
blender --background --python "$MAN_SOURCE/produksi/exterior/build_exterior.py" -- --baseline "$MAN_BASELINE" --output "$MAN_JOB/model/patches/exterior"
blender --background --python "$MAN_SOURCE/produksi/internal/build_internal.py" -- --baseline "$MAN_BASELINE" --output "$MAN_JOB/model/patches/internal"
blender --background --python "$MAN_SOURCE/produksi/flow/build_flow.py" -- --baseline "$MAN_BASELINE" --output "$MAN_JOB/model/patches/flow"
python3 "$MAN_SOURCE/produksi/tour/build_tour.py" --output "$MAN_JOB/model/tour.json"
```

Build internal memakai lima modul pendamping dari direktori sumber yang sama. Itu dependensi kode, bukan pencarian aset model tersembunyi. `--base` tetap alias `--baseline` pada generator eksterior/internal untuk kompatibilitas perintah lama.

## Pemeriksaan dan render

```sh
python3 "$MAN_SOURCE/qa/exterior/validate_patch.py" --workdir "$MAN_JOB" --baseline "$MAN_BASELINE" --output "$MAN_JOB/qa/reproduce-exterior"
blender --background --python "$MAN_SOURCE/qa/exterior/check_interfaces.py" -- --workdir "$MAN_JOB" --output "$MAN_JOB/qa/reproduce-exterior"
blender --background --python "$MAN_SOURCE/qa/exterior/check_frame.py" -- --workdir "$MAN_JOB" --output "$MAN_JOB/qa/reproduce-exterior"
blender --background --python "$MAN_SOURCE/qa/exterior/inspect_frame_components.py" -- --workdir "$MAN_JOB" --output "$MAN_JOB/qa/reproduce-exterior"
blender --background --python "$MAN_SOURCE/qa/exterior/render_exterior.py" -- --workdir "$MAN_JOB" --output "$MAN_JOB/qa/reproduce-exterior/renders"
blender --background --python "$MAN_SOURCE/qa/flow/check_carrier_topology.py" -- --workdir "$MAN_JOB" --output "$MAN_JOB/qa/reproduce-flow"
blender --background --python "$MAN_SOURCE/qa/flow/probe_flow_candidate.py" -- --workdir "$MAN_JOB" --baseline "$MAN_BASELINE" --output "$MAN_JOB/qa/reproduce-flow"
blender --background --python "$MAN_SOURCE/qa/flow/render_flow.py" -- --workdir "$MAN_JOB" --baseline "$MAN_BASELINE" --output "$MAN_JOB/qa/reproduce-flow/renders"
```

Render eksterior membuka master patch yang juga menyimpan baseline untuk pembanding; input alternatif dapat dipilih dengan `--input`. Hasil render dan scene pemeriksaan ditulis ke `--output`, bukan ke folder sumber/model. Probe flow menyimpan scene pemeriksaannya di output QA. Nilai PASS suatu probe hanya mencakup pengukuran yang ditulis laporan tersebut; bukan kelulusan seluruh mesin, QA visual independen, integrasi runtime, atau izin katalog.

Deployment menggunakan runtime bersama dan `OwnerMachinePreview` pada website asli. Jangan menjadikan renderer/probe sebagai viewer kedua, menggandakan GLB yang byte-identik, menerbitkan input privat, atau mengganti produk aktif tanpa persetujuan pemilik pada hash kandidat yang sama.
