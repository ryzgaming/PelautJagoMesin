# Plate Heat Exchanger — R01 kandidat review edukatif

Kategori: Cooler / Heater. Permintaan pemilik: dua tipe dikerjakan bersamaan dari dua foto. Tidak ada model/serial OEM yang dapat diidentifikasi. Konfigurasi dan ukuran adalah estimasi edukatif. Sumber parameter: `model/assets/design.json`; definisi Tempa A ada di `agensi/produksi/tempa`. Ada 33 kelompok pada definisi, bukan BOM OEM. Riwayat bake baseline `58e23f6` tetap historis.

**Checkpoint 4 Desember 2026:** definisi geometri yang ada dibake ulang, dua rute edukatif dan sembilan langkah tur ditambahkan untuk runtime Alur kanonis. Rute memakai FW panas pada sirkuit A dan SW dingin pada sirkuit B sebagai skenario pilihan, bukan identitas servis foto. Satu lintasan dipetakan pada channel 01 dan satu pada channel 02; seluruh distribusi sebelas channel tidak dihitung. Tidak ada perubahan hak akses atau persetujuan katalog. Status terperinci dan batas kelulusan ada di [agensi/qa/STATUS.md](agensi/qa/STATUS.md).

## Kontrak integrasi

- `model/assets/routes.json`: port pada muka nozzle, span terpisah menurut carrier/passage, centerline dan radius dalam meter, penanda `partial/UNVERIFIED`, serta konfigurasi tampilan ilustratif.
- `model/assets/flow-scope.json`: dua sirkuit terpisah, sumber prinsip umum dan referensi geometri estimasi. Media serta arah skenario tidak dianggap bukti pemasangan OEM.
- `model/assets/tour.json`: sembilan langkah memakai ID kelompok yang benar-benar ada, label singkat dan penjelasan lengkap.
- `agensi/produksi/plate_routes.py`: pembuat data deterministik dari datum sumber. Bukan solver hidraulik.
- `agensi/qa/check_plate_flow.py`: pemeriksaan sampel terhadap semua solid SDF sumber; hasil lokal terikat hash pada `flow-source-20261204.json`.

Start memperlihatkan kedua aliran bersama dalam **rakitan + X-ray**. Bidang potongan lama menghilangkan sisi Z negatif dan karena itu tidak cocok untuk memperlihatkan kedua port A sekaligus. Potongan tetap pilihan inspeksi tersendiri. Rute terikat pada pose terpasang; aliran disembunyikan pada mode urai dan isolasi. Mesin ini statis, sehingga tidak diberi putaran poros atau indikator operasi mesin diesel.

Semua span bertanda `hidden`; integrator harus menyelaraskan `flow.setXray()` dengan mode X-ray/potongan. Rute, tur, efek, kontrol dan preview tetap memakai satu viewer yang sudah ada. Jangan menyalin lab Tempa menjadi website lain.

## Reproduksi data dan pemeriksaan sumber

```sh
python3 produksi/cooler-heater-plate-r01/agensi/produksi/plate_routes.py
python3 tools/gpt-production/check_cooler_heater.py
python3 produksi/cooler-heater-plate-r01/agensi/qa/check_plate_flow.py
```

Pemeriksaan ini tidak meluluskan geometri mesh hasil penyederhanaan, kebocoran, kapasitas termal, mutu gambar atau perangkat HP nyata. Perubahan definisi atau rute membuat bukti hash lama STALE.

## Bake dan pemeriksaan visual

Jalankan dari root checkout pada worker yang sah, setelah preflight:

```sh
python3 .agents/skills/tempa/scripts/bake.py produksi/cooler-heater-plate-r01/agensi/produksi/tempa/cooler_heater_plate.py --out produksi/cooler-heater-plate-r01/agensi/produksi/tempa/out --glb
python3 .agents/skills/tempa/scripts/tempa.py cek cooler_heater_plate
python3 .agents/skills/tempa/scripts/tempa.py cek cooler_heater_plate --hp
```

GLB bake memuat bagian SDF; hardware tie bolt prosedural dari definisi JS juga dimuat oleh builder kanonis. Hasil bake berada di folder kerja yang diabaikan Git, dan build memublikasikan pack pada namespace admin yang sama setelah pemeriksaan akses. Pemeriksa independen perlu menilai mesh serta frame runtime aktual. Sumber prinsip dan batas identitas tetap ada di `design.json`. Kata "kandidat" bukan status lulus QA atau persetujuan tayang.
