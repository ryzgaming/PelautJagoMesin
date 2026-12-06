# CAT 3512C HD marine — kandidat review dari toolkit pemilik

Generator asli eksterior dan internal dalam `toolkit-orang-mesin.tar.gz` dijalankan ulang dengan Blender 4.3.2. Kandidat memuat **143 mesh eksterior + 457 internal = 600 node**, 25 kelompok rakitan, dan 386.740 segitiga dalam pose sumber. Angka ini jumlah representasi model, bukan kelengkapan BOM OEM.

Pekerjaan **IN_PROGRESS**, review keseluruhan **UNVERIFIED**, keputusan pemilik **PENDING**, dan publikasi/katalog **PENDING**. Payload geometri tetap pada staging privat; tidak ada HTML, renderer, viewer, atau library baru untuk produk.

## Sumber dan batas identitas

Arsip sumber SHA-256 `6728153b76d3def0d20e00a4486f5873b6d2e554280cc3dfedc57ed0c7b775d8`. Sumber menyebut Caterpillar 3512C HD marine; serial, konfigurasi unit terpasang, dan applicability seluruh referensi belum diverifikasi ulang. Toolkit tidak menyertakan PDF/foto pihak ketiga, hanya register dan klaim rujukannya. Status ESTIMATED, INFERRED dan ILLUSTRATIVE tidak dinaikkan menjadi dimensi/geometri OEM terverifikasi.

Runner mengubah root keluaran lama ke folder staging yang ditentukan. `FIX=1` memilih revisi perbaikan yang sudah ada pada generator. Tidak ada perubahan definisi dimensi, bentuk, atau pose pada generator. Berkas .blend/.glb historis tidak disertakan, sehingga kesetaraan biner dengan render historis tetap UNVERIFIED. Eksterior memakai koordinat Blender `(x,-z,y)` dan dikembalikan ke datum model `(x,y,z)`; internal sudah memakai Y-up. Unit sumber meter, sumbu engkol X.

QA historis terhadap 87 mesh eksterior tidak dianggap kelulusan kandidat sekarang yang memiliki 143 mesh eksterior. Laporan baru hanya menyatakan pemeriksaan yang benar-benar dijalankan.

## Artefak dan pemulihan

Tiga skrip produksi digunakan berurutan, dari root repo:

```bash
python3 produksi/cat-3512c-review/agensi/produksi/recover_cat.py \
  --archive /path/to/toolkit-orang-mesin.tar.gz \
  --out /private/staging/cat-3512c-review --blender /usr/bin/blender

/usr/bin/blender -b --python-exit-code 1 \
  --python produksi/cat-3512c-review/agensi/produksi/export_scene.py \
  -- --stage /private/staging/cat-3512c-review

node produksi/cat-3512c-review/agensi/produksi/package_scene.mjs \
  --stage /private/staging/cat-3512c-review
```

Runner menolak hash arsip berbeda, path absolut/parent traversal atau member khusus dalam arsip, serta lokasi geometri di dalam repo. Pindahan root output tidak menimpa direktori produksi sesi lama.

Payload privat: `scene.json`, `inventory.json`, `motion.json`, `manifest.json` dan salinan sumber/build. `scene.json` merupakan keluaran native `THREE.Object3D.toJSON`, memakai Three r128 yang sudah ada. Inventaris mengikat setiap ID node ke rakitan, nama, status yang dilaporkan sumber, dan locator sumber. Part number/jumlah OEM yang tidak diketahui tetap `null`. Offset urai hanya tata letak ilustratif yang diturunkan dari bounds rakitan, bukan urutan pembongkaran.

Metadata yang dapat ditinjau di repo: [manifest](model/recovery-manifest.json), [sumber](agensi/referensi/source.json), [bukti build](agensi/qa/source-build.json), dan [integritas pemulihan](agensi/qa/recovery-integrity.json).

## Pemeriksaan dan keterbatasan

Pemeriksaan ulang ObjectLoader memverifikasi seluruh posisi/normal Float32 dan indeks segitiga tanpa selisih, matriks terpasang tanpa selisih, serta cakupan 600 node inventaris. Encoding angka menggunakan desimal terpendek yang kembali ke nilai Float32 sumber yang sama, sehingga JSON masuk budget blob yang berlaku tanpa remesh atau pengurangan geometri. Warna material menggunakan ketelitian integer RGB pada serialisasi native Three r128; nama, roughness dan metalness material sumber dipertahankan.

Toolkit tidak memiliki keyframe atau driver siap ekspor. Fungsi `pose(phi)` pada skrip pemeriksaan hanya mencakup sebagian gerak, sedangkan rumus tertulis belum memetakan seluruh valve train, gear train, follower/pushrod, rocker/bridge/retainer/spring dan injector. `motion.json` mempertahankan kinematika sumber tetapi menandai **UNSUPPORTED_IN_SHARED_ADAPTER** dan tidak menyediakan rotasi parsial. Start dinonaktifkan sampai mekanisme lengkap dapat dipetakan dan diuji.

Model siap menjadi kandidat pemeriksaan bentuk setelah integrasi runtime dikonfirmasi. Audit OEM, clash seluruh siklus, kinematika lengkap, arah aliran, ketelitian fisik, performa HP nyata, serta uji akun pemilik pada deployment tetap UNVERIFIED. Persetujuan pemilik dan publikasi terikat kandidat/revisi dan tidak diwarisi dari build atau pemeriksaan numerik.
