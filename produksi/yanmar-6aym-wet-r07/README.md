# Yanmar 6AYM-WET R07 — kandidat realisme Tempa (draf review)

Kandidat revisi permukaan dari **R06 `r06-review-5d9576f`** (commit `5d9576f64e1f3f3aafcc7641a8462f589fbce7d4`).
Baseline R06 tidak diubah. Status: draf review, **belum disetujui masuk katalog**; QA independen UNVERIFIED.

## Yang berubah

| Bagian | Perubahan |
|---|---|
| `model/assets/exterior.glb`, `internal.glb` | Dibuat ulang oleh `.agents/skills/tempa/scripts/realisme_glb.py` dari GLB R06. **Geometri, node, ID komponen, material, animasi identik** (diverifikasi byte POSITION/NORMAL/index); ditambah atribut `_AUX` (AO dunia, zona) per primitive dan preset Tempa di `extras`. |
| `model/manifest.json` | ID/revisi R07, hash baru, `parentVersion`, `baseCommit`, `baseIntegrity` (hash R06). |
| `runtime/engine-session.js` | Adaptor `tempaSurfaces()`: mesh ber-`_aux` memakai `TempaMaterial` (AO, kotoran, variasi cat, clearcoat), salinan X-ray/potongan tetap TempaMaterial; environment PMREM kamar mesin; `snapshot().tempaSurfaces`. Tanpa pustaka Tempa, runtime jatuh ke material asli. |
| `runtime/vendor/tempa-material.js` | Salinan pustaka kanonis `.agents/skills/tempa/scripts/tempa-material.js` (sha256 sama, awalan `2f3ed9c588efee9d`). |
| `ui-workspace/index.html`, `minimal.html` | Memuat `tempa-material.js`; UI lain tidak berubah. |
| `data.json`, `daftar-yanmar.json`, mekanisme, aliran, tur | Tidak berubah (hash sama dengan R06). |

Generator dan input: `agensi/produksi/tempa/yanmar_r07_{exterior,internal}.impor.json`; laporan bake (hash input/output,
parameter AO) di `agensi/produksi/tempa/laporan/`. Master Blender tetap milik R06 (`../yanmar-6aym-wet-r06/model/masters/`),
karena bentuk tidak berubah. Bukti render sebelum/sesudah di `agensi/qa/r07-tempa/`.

## Reproduksi

```sh
git lfs pull --include="produksi/yanmar-6aym-wet-r06/model/assets/*"
cd .agents/skills/tempa/scripts
python3 realisme_glb.py ../../../../produksi/yanmar-6aym-wet-r07/agensi/produksi/tempa/yanmar_r07_exterior.impor.json
python3 realisme_glb.py ../../../../produksi/yanmar-6aym-wet-r07/agensi/produksi/tempa/yanmar_r07_internal.impor.json
# salin out/*.glb ke model/assets/, perbarui integrity di model/manifest.json
```

Menjalankan: `python tools/serve.py` dari folder ini (lihat README R06). `node tests/model-api.mjs` lulus.

## Bukti preview artefak

`agensi/qa/r07-tempa/banding-preview-{desktop,hp}.png` membandingkan preview artefak R06 dan R07 pada URL
bertingkat hasil build (`/alur/artifacts/yanmar-6aym-wet-r06/<versi>/package/ui-workspace/index.html`),
kamera dan pose awal sama. Keduanya memuat satu kanvas 3D hidup tanpa galat konsol; rincian di
`preview-artefak.json`. Aset preview R07 disajikan utuh (exterior.glb 25.196.272 byte, SHA-256 cocok
dengan manifest). Probe runtime pada halaman preview yang sama: R07 memakai **TempaMaterial pada 1.368 mesh**, R06 tidak
memuat pustaka Tempa sama sekali (`preview-artefak.json` bagian `probe`). Jadi material memang terpasang;
perbedaan visualnya halus karena cat R06 gelap dan rata.

Panel pemilik **Alur → Mesin → Model & versi → Preview** memakai jalur autentikasi admin
dan belum dapat diverifikasi dari lingkungan ini.

## Temuan terbuka

- QA independen (`qa_visual_viewer`) enam sudut, tur dan potongan pada desktop/HP: **belum dilakukan**.
- Dikerjakan satu agen (Claude Code) tanpa subagen; gerbang multi-agen pemilik belum terpenuhi untuk status lulus.
- Warna dipertahankan dari material asli (tanpa bukti foto baru); akurasi OEM tetap UNVERIFIED.
- Uji browser bawaan paket (`tests/browser.mjs`) timeout 90 dtk di lingkungan CPU/SwiftShader — juga terjadi pada R06.
