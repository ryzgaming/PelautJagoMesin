# Format data kamar mesin (schema @1)

Koordinat: meter, glTF Y-up. **x** ke haluan dari sekat belakang kamar mesin, **y** ke atas dari tank top,
**z** ke kanan (starboard). Rotasi slot hanya `rot_y` kelipatan 90°, konvensi three.js (`x' = x cos + z sin`, `z' = −x sin + z cos`).

## `ga.json` — `kamar-mesin/ga@1`
- `lambung`: `panjang_m`, `setengah_lebar_bawah_m`, `setengah_lebar_atas_m`, `tinggi_bilga_m` (bilga seperempat elips),
  `tinggi_deckhead_m`, `tebal_double_bottom_m`, `jarak_web_frame_gading`.
- `gading`: `jarak_m`, `nomor_x0`, `jumlah`. `lantai`: `elevasi_m`, `lubang[]` (`x`,`z` rentang). `platform[]`: `id`, `elevasi_m`, `x`, `z`.
- `tangga[]`: `bawah`, `atas`, `lebar_m`.
- `lajur`: `bawah`, `atas`, `flat` (ketinggian pipa mendatar), `larangan_horizontal` (pita lantai/flat), `batas_y`.
  Opsional `koridor: {x:[], z:[]}` untuk jalur bantu router.
- `tetap[]`: titik kapal dan pipa utama, koordinat dunia.
  - `sea-chest` / `tangki-db`: `kotak{min,max}`, `port[]`.
  - `overboard`: `port[]` (normal mengarah ke dalam ruang; badan katup memanjang ke kulit).
  - `gearbox`: `kotak`, `poros{dari,ke,diameter_m}`.
  - `kolektor`: `sumbu` (`x`/`z`), `dari`, `ke`, `y`, `z` (atau `x`), `dn`, `media`, `aliran` (`dari-ke`/`ke-dari`),
    `tap[]` dengan `id`, `x` (posisi di sumbu), `sisi`: `atas|bawah|kiri|kanan|depan|belakang|ujung-dari|ujung-ke`.
- `slot[]`: `id`, `nama`, `peran`, `pos`, `rot_y`.

## `kartu/<id>.json` — `kamar-mesin/kartu@1`
- `id` = nama berkas, `nama`, `peran[]`, `status` (`MODEL_TEMPA` | `BENTUK_PERWAKILAN` | `DIMENSI_DARI_GLB` | `MODEL_TERVERIFIKASI`), `basis`.
- `kotak{min,max}` lokal: asal di tengah tapak pada permukaan dudukan, +x sumbu mesin, +y atas, +z kanan.
- `bentuk.jenis`: `tempa-lod` (+`aset`, `cadangan`) atau prosedural: `diesel-inline`, `diesel-genset`, `pompa-sentrifugal`,
  `pompa-ulir`, `saringan`, `cooler-shell-tube`, `katup-3-arah`, `tangki-ekspansi`, `filter-duplex`, `separator`,
  `kompresor`, `botol-angin`, `kotak-dimensi`.
- `port[]`: `id`, `pos` lokal (pusat lubang flens), `normal` satu sumbu ke luar mesin, `dn`, `basis`, opsional `sistem`, `fase`.

## `sistem/<id>.json` — `kamar-mesin/sistem@1`
- `id`, `nama`, `media` (`sea_water|fresh_water|lube_oil|fuel|start_air|exhaust`), `varian`, `status`, `basis`.
- `kolektor[]`: ID kolektor GA milik sistem.
- `link[]`: `id`, `dari`, `ke` (`<alat>.<port>`, searah aliran), `dn`, `label`, opsional `katup[]`
  (`di: awal|akhir`, `jenis: katup-laut|kupu-kupu|searah|overboard|start-utama`, `jarak_m`).
- `tur[]`: `target{jenis: alat|port|pipa, id}`, `teks` (≤ 12 kata, ≤ 84 karakter).

## `konfigurasi/<nama>.json` — `kamar-mesin/konfigurasi@1`
- `sistem[]` (jalur relatif `model/`), `isi{slot: kartu}`.

## `rute.json` — `kamar-mesin/rute@1` (hasil `bangun.mjs`)
- `masukan` (sha256 tiap berkas masukan), `ringkasan`, `links{id: {status, titik, garis, panjang_m, belokan, penetrasi, katup}}`,
  `kolektor`, `port_bebas` (port belum disambung, mis. sistem fase 2).
