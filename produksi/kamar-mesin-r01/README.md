# Kamar mesin R01 (representatif)

Dunia kamar mesin kapal kargo umum: tata letak, slot mesin, empat sistem perpipaan, rute pipa hasil router, viewer.
Status: **kandidat review, belum QA independen, belum di Alur/katalog.** Tata letak dan ukuran estimasi.

| Folder | Isi |
|---|---|
| `model/` | `ga.json`, `kartu/`, `sistem/`, `konfigurasi/`, `aset/` (LOD dunia Shinko), `rute.json` (hasil router) |
| `runtime/` | `manifest.json` — pustaka bersama yang dimuat dan data paket |
| `ui-workspace/` | `index.html`, `kamar-mesin-ui.js`, `kamar-mesin.css` |
| `agensi/` | `produksi/` cara membuat ulang, `referensi/SUMBER.md` status sumber, `qa/r01/` laporan rute dan render |

Membuka: sajikan root repo (mis. `python3 -m http.server`) lalu buka `produksi/kamar-mesin-r01/ui-workspace/index.html`.
Alat dan format: skill [kamar-mesin](../../.agents/skills/kamar-mesin/SKILL.md). Arah: [docs/kamar-mesin](../../docs/kamar-mesin/README.md).
