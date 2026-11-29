# HATLAPA V150 — Paket Model 3D Edukasi (`hatlapa-v150-r01`)

Paket mandiri model 3D teknik terpisah (**7 folder**) untuk **HATLAPA V150** (*Water-Cooled 2-Stage 2-Cylinder 90° V Marine Starting Air Compressor*, 30 bar, 80–150 m³/jam, 1000–1800 rpm). Status paket: **`review-not-catalog`** (disiapkan untuk ditinjau pemilik proyek, **belum dimasukkan ke katalog penjualan**).

## Cara Membuka Viewer 3D

Dari dalam folder `produksi/hatlapa-v150-r01`:

```bash
python tools/serve.py --port 8766
```

Lalu buka di browser:
- **Studio Gelap (Konsep 2)**: `http://127.0.0.1:8766/ui-workspace/index.html`
- **UI Ringkas Pengganti**: `http://127.0.0.1:8766/ui-workspace/minimal.html`
- **Daftar Pos Suku Cadang OEM (Pos 1–321)**: `http://127.0.0.1:8766/ui-workspace/suku-cadang.html`
- **Perbandingan Foto Referensi vs Render 3D**: `http://127.0.0.1:8766/ui-workspace/perbandingan.html`

## Cara Membangun Ulang & Memverifikasi Paket

```bash
python agensi/produksi/tools/build.py --target all
python tools/verify.py --all
node tests/model-api.mjs
```

## Pemisahan 7 Folder (Aturan 7)
1. `model/` — Aset murni model 3D (`assets/exterior.glb`, `assets/internal.glb`), inventaris (`assets/data.json`, `assets/daftar-hatlapa.json`), skrip master (`masters/`), dan `manifest.json`.
2. `runtime/` — Mesin mekanisme & pemuat 3D bebas DOM (`powertrain.js`, `engine-session.js`, `vendor/`).
3. `ui-workspace/` — Antarmuka Studio Gelap (`index.html`, `studio.js`) dan antarmuka pengganti (`minimal.html`, `minimal.js`).
4. `agensi/produksi/` — Generator CAD Python/NumPy (`source/model/exterior/build.py`, `source/model/internal/build_internal.py`), datum, rute fluida, register kinematika, dan alat build.
5. `agensi/agen/` — Profil agen spesialis dan brief produksi.
6. `agensi/referensi/` — Brosur resmi Hatlapa V-line, manual teknis `03.2047-52`, katalog suku cadang Pos 1–321, 19 foto referensi nyata (`P01.jpg`–`P19.jpg`), dan 32 frame video overhaul.
7. `agensi/qa/` — Bukti pemeriksaan geometris, kontak/benturan (`contacts.json`), render 6 sudut, dan tangkapan layar pengujian browser desktop & emulasi HP.
