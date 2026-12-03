# Plate Heat Exchanger — R01 draf sumber

Kategori: Cooler / Heater. Permintaan pemilik: dua tipe dikerjakan bersamaan dari dua foto. Tidak ada model/serial OEM yang dapat diidentifikasi. Konfigurasi dan ukuran adalah estimasi edukatif. Sumber parameter: model/assets/design.json; definisi Tempa A ada di agensi/produksi/tempa. 33 kelompok komponen pada definisi, bukan BOM OEM. Bake baseline 58e23f6 berhasil (run 47051041947); revisi seal belum dibake. Preview Alur, rute fluida dan QA independen belum tersedia. Tidak ada hak akses/katalog baru.

Jalankan dari root checkout pada worker yang sah, setelah preflight:

```sh
python3 .agents/skills/tempa/scripts/bake.py produksi/cooler-heater-plate-r01/agensi/produksi/tempa/cooler_heater_plate.py --glb
```

GLB bake memuat bagian SDF; hardware dan tube prosedural di definisi JS juga harus diintegrasikan saat ekspor final. Pemeriksa independen perlu menilai seluruh mesh aktual. Dilarang menandai siap atau mencatat subagen palsu. Sumber rujukan prinsip dan keterbatasan ada di design.json.
