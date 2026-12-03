# Kamar mesin R01 (representatif)

Dunia kamar mesin kapal kargo umum: tata letak, slot mesin, empat sistem perpipaan, rute pipa hasil router, viewer.
Status: **kandidat review privat; akurasi instalasi, QA independen dan performa HP nyata belum terverifikasi.** Tata letak dan ukuran estimasi. Sumber native PR #76 pada commit `aa8f3d8e8b45b52d17e084ab3313093fb3c7c3cd`; PR tidak digabung otomatis.

Kandidat integrasi 4 Desember 2026 mempertahankan 22 slot, 15 kartu sambungan, empat sistem dan dua aset LOD Shinko. Sembilan dari sepuluh berkas zona ada pada sumber; `model/zona/fwg.json` belum tersedia. Model lain di dunia tetap bentuk perwakilan. Kandidat 13 mesin individual di Alur tidak otomatis menjadi model/port terverifikasi di kamar mesin.

| Folder | Isi |
|---|---|
| `model/` | `ga.json`, `kartu/`, `sistem/`, `konfigurasi/`, `aset/` (LOD dunia Shinko), `rute.json` (hasil router) |
| `runtime/` | `manifest.json` — pustaka bersama dan data; `review-manifest.json` — hash payload privat untuk runtime kanonis |
| `ui-workspace/` | `index.html`, `kamar-mesin-ui.js`, `kamar-mesin.css` |
| `agensi/` | `produksi/` cara membuat ulang; `referensi/SUMBER.md` sumber; `qa/r01/` bukti historis; `qa/integration-20261204/` perubahan, provenance dan pemeriksaan revisi integrasi |

Kemas kandidat: `node scripts/build-room-review.mjs --out <folder-privat-di-luar-repo>`. Hasil `room.json`, `room.json.gz`, `manifest.json`, `upload-manifest.json` dan `blobs/` tetap privat; jangan salin ke `dist/`. Integrasi memakai mode native pada awal boot runtime kanonis sebelum renderer mesin individual dibuat. ID API `kamar-mesin-review`; ID artefak `kamar-mesin-r01`.

Pemeriksaan dan temuan terbuka: [status kandidat integrasi](agensi/qa/integration-20261204/STATUS.md). Pemeriksaan fixture native tidak menggantikan uji akses privat dan inline Preview Alur. Sumber UI lokal tetap tersedia untuk diagnosis; bukan alamat website atau hasil tayang kedua.
Alat dan format: skill [kamar-mesin](../../.agents/skills/kamar-mesin/SKILL.md). Arah: [docs/kamar-mesin](../../docs/kamar-mesin/README.md).
