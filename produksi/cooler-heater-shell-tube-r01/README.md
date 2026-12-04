# Shell-and-Tube Cooler / Heater — R01 kandidat review privat

Konfigurasi generik fixed tubesheet, satu pass, 37 tube dan tiga baffle **ILUSTRATIF**. Identitas OEM, dimensi unit nyata, kekedapan, tekanan kerja, material dan jumlah baut OEM **UNVERIFIED**. Dua rute LO/FW masih parsial; bukan distribusi seluruh bundle.

## Revisi geometri sambungan flange

Definisi 3D aktif: `agensi/produksi/tempa/cooler_heater_shell_tube.js`, dengan parameter dan provenance pada `model/assets/design.json` → `hardwareLayout`. Pada 12 posisi lubang baut setiap ujung yang sudah tersedia, builder Tempa kini membentuk **24 baut tembus, 24 ring kepala, 24 ring mur, dan 24 mur heksagonal berlubang**. Semua merupakan geometri 3D instanced yang dapat dipilih dan diurai per jenis. Tidak ada ulir/claim dimensi OEM. Keempat jenis hardware sekarang dipisah menjadi rakitan inlet dan outlet (12 instance/jenis/sisi; total 96). Saat mode urai, hardware inlet bergerak sepanjang -X dan outlet sepanjang +X, mengikuti sumbu koneksi. Spacing urai masih ilustratif, **bukan** prosedur overhaul.

Geometri SDF shell/head/tube sheet, 37 tube, baffle, rute fluida, mekanisme, harga/katalog dan website tidak diubah. Bake full/lite SDF dan perakitan hardware prosedural tetap memakai runtime kanonis yang sama. QA geometri, benturan, uji cut/urai enam sudut dan HP **PENDING**; kelulusan tes kode bukan bukti QA visual independen.

Cek terkait:

```sh
node --test tests/viewer/shell-tube-hardware.test.mjs
python3 .agents/skills/tempa/scripts/bake.py produksi/cooler-heater-shell-tube-r01/agensi/produksi/tempa/cooler_heater_shell_tube.py --glb
```

Review tetap privat di Alur → Mesin → Model & versi → Preview. Referensi bentuk dan batas penggunaan pada `model/assets/design.json`. Tidak ada izin merge atau publikasi otomatis.
