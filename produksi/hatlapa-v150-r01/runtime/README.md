# Runtime 3D & Mekanisme — HATLAPA V150 (`hatlapa-v150-r01`)

Folder `runtime/` berisi lapisan pemuat 3D (Three.js r128), siklus operasi kompresor 2-tahap (`powertrain.js`), kinematika engkol single-throw V-90° & katup konsentris (`vendor/functional-motion.js`), pita aliran 4 sirkuit fluida (`vendor/flow-ribbons.js`), synthesizer suara motor listrik + kompresi + blowdown unloader (`vendor/engine-audio.js`), serta API sesi publik (`engine-session.js`).

## Batas Arsitektur (Bundle Boundary)
- `runtime/` **bebas DOM UI**: tidak mengakses selector elemen HTML (`querySelector`, `getElementById`, `.innerHTML`, `.textContent`) dan tidak mengimpor berkas dari `ui-workspace/`.
- Seluruh aset geometri dan katalog dibaca dari `../model/` melalui `../model/manifest.json`.
- API `createEngineSession(options)` dapat dipasang ke antarmuka apa pun (`ui-workspace/index.html` Studio Gelap maupun `ui-workspace/minimal.html`).
