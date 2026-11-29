# Panduan Agen — Paket HATLAPA V150 (`hatlapa-v150-r01`)

1. Pertahankan pemisahan 7 folder secara tegas (`model/`, `runtime/`, `ui-workspace/`, `agensi/produksi/`, `agensi/agen/`, `agensi/referensi/`, `agensi/qa/`).
2. `runtime/` dilarang mengakses selector DOM (`document.querySelector`, `getElementById`, `.innerHTML`, `.textContent`) atau mengimpor berkas dari `ui-workspace/`.
3. `model/` hanya boleh memuat berkas yang terdaftar pada `model/manifest.json` dan `model/README.md`.
4. Jangan mempublikasikan paket ini ke katalog penjualan (`dist/`) tanpa persetujuan tertulis pemilik proyek.
5. Setiap klaim spesifikasi harus dilabeli status buktinya (`DOCUMENTED`, `OBSERVED`, `INFERRED`, `ESTIMATED`, atau `UNVERIFIED`) dan merujuk ke dokumen/foto/video yang benar-benar telah dibuka.
