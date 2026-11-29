# Model 3D & Data Rakitan — HATLAPA V150 (`hatlapa-v150-r01`)

Folder `model/` adalah bundel murni aset model 3D dan inventaris terstruktur untuk **HATLAPA V150** (Water-Cooled 2-Stage 2-Cylinder 90° V Marine Starting Air Compressor, 30 bar, 80–150 m³/h, 1000–1800 rpm).

## Struktur Berkas
- `manifest.json` — Manifest kontrak model (`schemaVersion: 1`) yang menunjuk ke GLB eksterior, GLB internal, inventaris `data.json`, katalog pos OEM `daftar-hatlapa.json`, serta skrip master di `masters/`.
- `assets/exterior.glb` — Geometri 3D rakitan luar (`RAK-*` & `EXT-*`, 40 komponen eksterior).
- `assets/internal.glb` — Geometri 3D subkomponen terminal dalam (`INT-*`, 58 komponen internal: poros engkol single-throw, bantalan taper roller & cylindrical roller, stang seher LP/HP, piston LP Ø180 mm & HP Ø75 mm beserta pena & 3 ring piston, katup konsentris LP & HP lengkap dengan dudukan/pelat cincin hisap & tekan/pegas gelombang/penahan/O-ring, bundel koil pipa serpentine intercooler & aftercooler, inti separator kondensat, dan plunyer solenoid unloader).
- `assets/data.json` — Data inventaris komponen, rakitan, cakupan bukti, 4 sirkuit fluida aktif (`intake`, `start_air`, `freshwater`, `lubrication`), domain `NOT_APPLICABLE` (`fuel`, `exhaust`, `combustion`), dan profil cara kerja.
- `assets/daftar-hatlapa.json` — Pemetaan pos katalog OEM HATLAPA V-Series (Pos 1–321) ke ID mesh 3D.
- `masters/` — Skrip master rekonstruksi parametrik (`exterior_master_bpy.py` & `internal_master_bpy.py`) yang kompatibel dengan Blender Python (`bpy`) maupun kernel CAD Python/NumPy mandiri.

## Batas Folder (Rule 7)
Folder `model/` **tidak mengandung** kode HTML, CSS, JavaScript UI, runtime Three.js, synthesizer audio, atau tangkapan layar QA.
