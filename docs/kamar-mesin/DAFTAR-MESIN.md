# Daftar mesin untuk kamar mesin R01

Untuk Codex dan AI lain yang membuat model. Setiap mesin dibuat dengan jalur produksi biasa (referensi, pemodel,
QA independen; lihat [AGENTS.md](../../AGENTS.md)), lalu **ditambah satu berkas kartu sambungan** agar bisa
dipasang di kamar mesin. Tanpa kartu, mesin tidak bisa disambung pipa.

Basis daftar ini adalah snapshot PR #76 `aa8f3d8e8b45b52d17e084ab3313093fb3c7c3cd`, diadopsi untuk kandidat privat 4 Desember 2026. Ini daftar kebutuhan integrasi dunia, bukan status siap tayang mesin individual. Semua DN, penempatan dan kartu R01 yang belum ditopang sumber unit tetap estimasi; nama OEM pada kartu tidak membuktikan model di dunia sudah sama dengan unit OEM.

## Syarat kartu sambungan

Salin pola dari [kartu yang ada](../../produksi/kamar-mesin-r01/model/kartu/) dan format di
[format-data.md](../../.agents/skills/kamar-mesin/references/format-data.md).
- Asal koordinat: tengah tapak mesin di permukaan dudukan; +x sumbu mesin, +y atas, +z kanan. Meter.
- **ID port harus sama** dengan tabel di bawah (router menyambung berdasarkan ID).
- Posisi port = pusat lubang flens, normal mengarah keluar mesin (satu sumbu), DN sesuai gambar/manual.
- `basis` jujur: `MANUAL`/`GAMBAR` bila dari dokumen, `ESTIMASI` bila belum ada sumber.
- Untuk dunia, siapkan juga LOD ringan: `python3 .agents/skills/kamar-mesin/scripts/lod_dunia.py <paket-tempa.json> <keluar.json>`.

## Prioritas A — sekarang masih bentuk perwakilan di R01

| # | Mesin | Slot R01 | Peran | Port wajib (ID · arah · DN R01) | Catatan |
|---|---|---|---|---|---|
| 1 | LO cooler (shell-and-tube atau pelat) | `cooler-lo` | `cooler` | `tabung_masuk` ← air laut · `tabung_keluar` → · `shell_masuk` ← oli · `shell_keluar` → (DN150/100) | Model dunia masih perwakilan; mapping model presisi dan port belum dilakukan |
| 2 | JW cooler | `cooler-jw` | `cooler` | sama dengan nomor 1, sisi shell air tawar | Model dunia masih perwakilan; mapping model presisi dan port belum dilakukan |
| 3 | Saringan air laut (sea strainer) | `saringan-1`, `saringan-2` | `saringan-air-laut` | `masuk` · `keluar` (DN200) | Tutup di atas floor plate |
| 4 | Pompa air tawar jacket | `pompa-air-tawar-1/2` | `pompa-sentrifugal` | `isap` dari bawah lantai · `tekan` ke atas (DN100/80) | Shinko GJ bisa dipakai bila kapasitas cocok |
| 5 | Pompa LO (ulir) | `pompa-lo-1/2` | `pompa-ulir` | `isap` · `tekan` (DN80/65) | |
| 6 | Katup termostatik 3-arah | `katup-termostatik` | `katup-termostatik` | `masuk` · `ke_cooler` · `bypass` (DN100/80) | |
| 7 | Filter LO duplex / otomatis | `filter-lo` | `filter-oli` | `masuk` · `keluar` (DN80) | |
| 8 | Tangki ekspansi air tawar | `tangki-ekspansi` | `tangki-ekspansi` | `keluar` (DN40) | Di flat kanan |
| 9 | Botol angin start | `botol-angin-1/2` | `botol-angin` | `masuk` · `keluar` (DN32/40) | |
| 10 | Mesin induk dua-tak (model nyata; R01 memakai bentuk perwakilan 6 silinder) | `mesin-induk` | `mesin-induk` | `jw_masuk` · `jw_keluar` · `lo_masuk` · `udara_start` · `bb_masuk` · `bb_kembali` · `gas_buang` | Pemilik memilih tipe yang ada referensinya (mis. dari foto kapal pemilik); Yanmar 6AYM-WET terlalu kecil untuk slot ini |

## Prioritas B — model sudah ada, perlu versi dunia + kartu terverifikasi

| Mesin | Slot | Yang kurang |
|---|---|---|
| MAN L23/30H | `generator-1/2/3` | LOD dunia; port (`sw_masuk`, `sw_keluar`, `udara_start`, `bb_*`, `gas_buang`) dari manual; verifikasi varian dan sistem pendingin unit |
| Tanabe H-74 | `kompresor-1/2` | LOD dunia; port `udara_keluar` dan sambungan air pendingin dari manual |
| Alfa Laval MAB 206S-24 | `purifier-lo` | LOD dunia; port `masuk`, `keluar`, pompa umpan dan pemanas |
| Yanmar 6AYM-WET | Kandidat tukar `mesin-induk` hanya untuk demonstrasi ketidakcocokan; dunia kapal kecil fase berikut | Kartu snapshot hanya kotak dimensi, tanpa port. Pergantian pada R01 harus melaporkan empat rute putus dan target tur tidak tersedia; bukan pemasangan yang disetujui. |
| Shinko GJ 80-25 | `pompa-air-laut-1/2` | Sudah terpasang (LOD Tempa); QA independen |

## Prioritas C — sistem fase berikut

Bahan bakar: tangki settling/servis, pompa transfer, purifier bahan bakar, pompa suplai/booster, pemanas, filter.
Gas buang: pipa buang turbo, silencer, economizer/boiler gas buang. Lainnya: central cooler (varian pendinginan
sentral), pompa bilga dan oily water separator, fresh water generator, katup besar (gate, butterfly) versi detail.
Untuk tiap mesin baru di kelompok ini, tulis dulu usulan port dan slot di PR agar router dan tata letak bisa disiapkan.
