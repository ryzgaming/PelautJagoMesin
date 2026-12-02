# Sumber dan status data R01

| Data | Status | Sumber |
|---|---|---|
| Lambung, gading, lantai, flat, slot, kolektor | ESTIMASI | Tata letak representatif kapal kargo umum; bukan kapal tertentu |
| Topologi sistem (urutan peralatan) | REPRESENTATIF | Susunan buku ajar sistem konvensional; perlu dicocokkan dengan diagram pipa kapal dan manual |
| Ukuran pipa (DN) | ESTIMASI | Dipilih agar proporsional; bukan hasil perhitungan aliran |
| Rute 3D | ESTIMASI | Router `kamar-mesin/rute.js` dari data di atas |
| Shinko GJ 80-25 | MODEL_TEMPA | Definisi `.agents/skills/tempa/scripts/mesin/shinko_gj_80_25.py`; port = ujung pipa instalasi contoh |
| Yanmar 6AYM-WET | DIMENSI_DARI_GLB | Bbox `produksi/yanmar-6aym-wet-r07/model/assets/exterior.glb`; port belum ada |
| MAN L23/30H, Tanabe H-74, Alfa Laval MAB 206S-24 | BENTUK_PERWAKILAN | Model premium tidak dimuat; ukuran dan port estimasi |
| Mesin/peralatan lain | BENTUK_PERWAKILAN | Bentuk umum, ukuran estimasi |
| Label tur | DRAF | Ditulis mengikuti BAHASA-MARITIM; belum diperiksa `spesialis_bahasa_maritim` |

Bila ada GA atau diagram pipa kapal nyata, catat di sini (judul, kapal, halaman) sebelum mengganti data.
