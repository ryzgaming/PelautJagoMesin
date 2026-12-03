---
name: tempa
description: Tempa — membuat dan merevisi model 3D mesin kapal yang tampak nyata (pompa, motor listrik, mesin diesel, kompresor, penukar panas). Mesin baru dibentuk sebagai coran SDF (fillet, rongga, muka mesin) lalu dibake dengan bayangan celah (AO), kotoran, cat/besi cor/logam mesin dan muka potong merah; model lama berformat GLB direvisi tanpa mengubah bentuknya. Ada riwayat versi, banding sebelum/sesudah, lab QA enam sudut dan GLB untuk runtime three.js r128. Pakai saat membuat mesin baru, merevisi mesin, atau menilai realisme model. Jangan dipakai untuk animasi fluida/pembakaran (animasi-aliran-mesin), gerak mekanisme (blender-animasi-mesin), atau mengubah website/runtime produksi tanpa permintaan pemilik.
---

# Tempa — penempa model mesin kapal yang realistis

Dua pekerjaan utama: **membuat mesin baru** dan **merevisi mesin** (definisi Tempa maupun model GLB
yang sudah ada di repo). Hasilnya tampak seperti benda cor dan mesin sungguhan di kamar mesin, tetap ringan
di HP, dan tetap jujur: ukuran dari katalog dicatat sumbernya, sisanya ditandai **estimasi**.
Contoh lengkap: pompa Shinko GJ 80-25 (`scripts/mesin/shinko_gj_80_25.py` + `.js`).

## Mulai cepat

| Cara | Perintah |
|---|---|
| Panel berjendela (Windows) | klik dua kali `scripts/Tempa.bat`; panel terbuka di browser, proses jalan di latar dan berhenti sendiri ±2 menit setelah panel ditutup |
| Panel (Mac/Linux/AI) | `python3 .agents/skills/tempa/scripts/tempa.py` |
| Pasang pustaka sekali | `python3 tempa.py siap --pasang` (numpy, scikit-image, pyfqmr); alat QA: `--pasang --qa` |
| Daftar mesin | `python3 tempa.py mesin` (jenis `sdf`/`impor`, asal, versi lama tersimpan) |

Prompt siap tempel untuk menugaskan AI lain (mesin baru atau revisi) ada di `agensi/ADOPSI-AI.md`, bagian Tempa.

Semua lokal dan gratis. Butuh Python 3.9+; Cek QA dan Banding butuh Playwright + Chromium/Chrome/Edge.
Lab selalu dibuka lewat `tempa.py` (`fetch` tidak jalan dari `file://`). Perintah di bawah dijalankan dari
`.agents/skills/tempa/scripts/`.

## A. Membuat mesin baru

| Langkah | Perintah / panel |
|---|---|
| 1. Buat kerangka | `python3 tempa.py baru <id> --judul "..." --paket <paket-baru>` (panel: **+ Mesin baru**) |
| 2. Isi bukti dan bentuk | `<id>.py`: docstring bukti (katalog vs estimasi), `PARTS`, `CUT_PLANE`, rongga, muka mesin; pola di `references/metode.md` |
| 3. Isi lab | `<id>.js`: teks komponen (`k: true` hanya bila ada data katalog), urai, label, `sudutQA` sesuai sudut foto |
| 4. Tempa | `python3 tempa.py buat <id> --glb` |
| 5. Lihat dan QA | `python3 tempa.py lihat <id>`, `python3 tempa.py cek <id>` (+ `--hp`, `--glb`) |

- Tanpa `--dari`: templat **dasar** (rumah cor bersirip, flens berbaut, boss inspeksi bertutup, kaki, bed). Bake ±5 detik,
  semua mode lab langsung jalan, lalu ganti bentuknya.
- `--dari <mesin>`: **turunan** dari mesin Tempa yang mirip (varian seri). ID/judul diganti, semua penanda
  katalog `k` direset ke `false`, dan docstring diberi peringatan bahwa bukti wajib diperiksa ulang.
- Tanpa `--paket`: latihan lokal di `scripts/mesin-lokal/` (tidak ikut Git). Dengan `--paket <nama>`: dibuat di
  `produksi/<nama>/agensi/produksi/tempa/` (ditemukan otomatis oleh panel/CLI).

## B. Merevisi mesin

**B1. Mesin yang dibuat dengan Tempa** (punya `<id>.py`):

1. Ubah definisinya (bentuk, bukti, preset warna `PRESET_TAMBAHAN`, teks lab).
2. `python3 tempa.py buat <id>`. Versi sebelumnya **otomatis** dipindah ke `out/riwayat/<waktu>/` (5 versi terakhir).
   Revisi satu bagian: `--hanya casing`. Hanya bagian itu dibake ulang; bagian lain disalin dari paket sebelumnya.
   GLB selalu dibuat dari bake penuh.
3. `python3 tempa.py banding <id>` (panel: **Banding**): render versi lama dan versi baru dari kamera yang sama ke
   `out/qa/<id>-banding/banding.png`, ditambah ringkasan perubahan (segitiga per bagian, berkas yang berubah).
   `--versi <label>` untuk versi tertentu; `python3 tempa.py riwayat <id>` untuk daftar versi.
4. Lab bisa membuka versi lama langsung: `lab.html?...&versi=<label>`.

**B2. Model yang sudah ada, berformat GLB** (mis. `produksi/yanmar-6aym-wet-r06/model/assets/exterior.glb`):

1. Pastikan GLB benar-benar terunduh: `git lfs pull --include="<path>"`. File 133 byte adalah pointer LFS.
2. `python3 tempa.py impor <path.glb> --id <id> --paket <paket-revisi-baru>` (panel: **Revisi model yang sudah ada**).
   Hasilnya `<id>.impor.json` yang merujuk GLB sumber (hanya dibaca, tidak diubah).
3. `python3 tempa.py buat <id>` menjalankan `realisme_glb.py`. Bentuk, node, nama, UV, material asli, dan animasi
   tidak diubah. Tempa hanya menambah atribut `_AUX` (AO dunia, zona) dan preset per primitive. Preset diturunkan
   dari material asli: warna dipertahankan, metalness ≥ 0,45 dianggap logam. Aturan `peta` di JSON dapat memaksa
   preset/zona per nama node, mesh, atau material, mis. `{"cocok": "(?i)bolt|nut", "preset": "baja_seng"}`.
   Contoh: Yanmar eksterior (±1 juta segitiga) selesai ±15 detik.
4. `python3 tempa.py banding <id>` membandingkan **GLB asli** dan **hasil Tempa** dari kamera yang sama;
   `python3 tempa.py cek <id>` untuk enam sudut. Lab: `lab.html?impor=/<path>/<id>.impor.json` (`&asli` = material asli).
5. Viewer lama tetap bisa membuka GLB hasil (material asli masih ada); runtime yang memakai `TempaMaterial`
   mendapat realismenya.

**B3. Model prosedural** (Hatlapa `casting.json`, simulator HTML): ekspor dulu adegan runtime ke GLB
(GLTFExporter di runtime aslinya) lalu ikuti B2, atau bentuk ulang sebagai mesin Tempa (A) di paket revisi baru.

**Aturan paket revisi:** `produksi/<mesin>-rNN/` yang sudah ada adalah **arsip beku**. Tempa menolak menulis ke paket
lama tanpa folder `tempa/`; buat paket revisi baru (mis. `yanmar-6aym-wet-r07`). Koordinator melengkapi
`model/`, `runtime/`, `ui-workspace/`, manifest, SHA-256, dan `produksi/REGISTRY.json`.

## Lokasi alat (relatif ke `.agents/skills/tempa/`)

| Alat | Path | Fungsi |
|---|---|---|
| Peluncur + panel | `scripts/tempa.py`, `scripts/panel.html`, `scripts/Tempa.bat` | CLI dan panel (127.0.0.1, token, tolak Host asing); bake/QA/banding/pasang di latar |
| Pembentuk | `scripts/sdf.py` | Kit SDF numpy: `smin/smax` (fillet), `box/boxb`, `cyl/cyl2/cone2/torus2`, `polar_holes`, `tube_path`, `bezier`, `cut_by_plane`, `Part` |
| Bake SDF | `scripts/bake.py` | mesh → QEM → proyeksi ke permukaan → normal gradien → AO → zona → paket penuh/lite + GLB + `laporan.json`; `--hanya` digabung ke paket lama |
| Revisi GLB | `scripts/realisme_glb.py` | AO dunia (pohon-KD sampel permukaan), preset dari material asli + `peta`, tulis GLB baru dengan `_AUX` |
| Riwayat | `scripts/riwayat.py` | arsip versi `out/riwayat/`, hash sumber + commit Git di laporan |
| Templat | `scripts/templat/dasar.py`, `dasar.js` | kerangka mesin baru yang langsung bisa dibake |
| Material | `scripts/tempa-material.js` | `TempaMaterial.create(THREE, preset, {aux, kualitas, potong})`, r128 sampai three terbaru |
| Lab QA | `scripts/lab.html`, `scripts/tempa-lab.js`, `scripts/vendor/GLTFLoader-r128.js` | Rakitan/Urai/Potongan/Animasi, kartu komponen; `?def=`, `?impor=`, `?versi=`, `?asli`, `?sumber=glb`; skala adegan otomatis |
| Contoh mesin | `scripts/mesin/shinko_gj_80_25.py` + `.js` | pompa lengkap dengan bukti, baut, seal, bantalan, manometer |
| Preset | `references/preset-material.json` | satu sumber nilai material dan cahaya; ikut dibake ke paket/GLB |
| Otak metode | `references/metode.md`, `material-cahaya.md`, `jebakan.md` | cara membentuk, merevisi, menyalakan, dan semua jebakan yang pernah ditemui |
| Hasil | `out/` di samping definisi (`scripts/out/` untuk contoh) | folder kerja, otomatis diabaikan Git |

## Kenapa hasilnya terlihat nyata

1. **Satu coran utuh.** SDF disatukan dengan `smin`, jadi setiap nozzle, flens, rusuk, dan kaki punya fillet.
2. **Bayangan celah dibake** dan dipakai ulang sebagai kotoran/oli serta peredam pantulan di celah.
3. **Zona material per vertex.** Cat di luar, besi cor kasar di rongga basah, logam mesin di flens/dudukan,
   merah di muka potong (dideteksi per fragmen).
4. **Variasi mikro tanpa UV.** Noise triplanar untuk bintik cat, kilap tidak rata, dan bump halus.
5. **Cahaya kamar mesin.** Pantulan lampu tabung, matahari + isi, bayangan, lantai pelat berlian, kabut.
6. **Detail kecil yang dicari mata.** Baut, mur, ring, gasket, pelat nama, sumbat, nipel gemuk, kabel.

## Peran agen (multi-agen wajib untuk produksi)

Tempa adalah alat bersama; perannya tetap dijalankan subagen nyata sesuai `AGENTS.md`:
koordinator (branch, paket revisi, job) → `referensi_visual` (foto, enam sudut, warna cat) →
`pemodel_eksterior` + spesialis rakitan (bentuk `<id>.py`) → `spesialis_material_realisme` (preset, AO, zona,
bake/realisme GLB, render sebelum/sesudah) → `qa_visual_viewer` (bukan pembuat: `cek`, `--hp`, `--glb`, `banding`
terhadap foto dari sudut sama; berhak menolak) → integrator (pindahkan hasil terpilih ke `model/` dengan SHA-256,
daftarkan versi lewat Alur → Mesin → Model & versi → Preview). Aliran fluida tetap lewat `animasi-aliran-mesin`
dan rute `spesialis_jalur_fluida`; bagian bergerak diperiksa `spesialis_kinematika_benturan`.

## Gerbang sebelum serah terima

- [ ] Bukti tercatat di definisi; estimasi ditandai; turunan sudah diperiksa ulang (tidak ada `k: true` warisan).
- [ ] Siluet enam sudut cocok dengan foto pembanding menurut QA independen.
- [ ] Revisi: `banding.png` dinilai; perubahan sesuai brief; tidak ada regresi di sudut lain.
- [ ] Potongan: merah hanya di bidang potong, rongga besi cor, tanpa baut melayang (model GLB: bidang klip).
- [ ] Material: cat hanya di luar, muka mesin logam, tanpa bercak AO salah.
- [ ] Anggaran (acuan pompa): ±290 ribu segitiga, ±70 draw call desktop, paket lite 2,5 MB untuk HP.
- [ ] `tempa.py cek` dan `banding` keluar dengan kode 0 (tanpa galat konsol) di three r128 repo, `--hp`, `--glb`.
- [ ] `laporan.json`, `qa.json`, `banding.json` disimpan bersama hash keluaran.

## Memakai hasil di runtime (three r128)

```js
// GLB dari bake.py --glb atau realisme_glb.py, dimuat GLTFLoader r128 (runtime tunggal sudah memakainya)
const T = gltf.userData.tempa;                       // id, cut_plane, aux, preset yang ikut dibake
gltf.scene.traverse((o) => {
  if (!o.isMesh || !o.geometry.attributes._aux) return;   // GLTFLoader menamai _AUX sebagai _aux
  const nama = o.geometry.userData.tempa_preset || o.userData.preset;   // per primitive (GLB revisi) atau per node
  o.material = TempaMaterial.create(THREE, T.preset[nama], {
    aux: '_aux', kualitas: isPhone ? 'hemat' : 'tinggi', potong: { n: T.cut_plane[0], w: T.cut_plane[1] },
  });
});
// potongan: GLB SDF punya scenes[1] 'potongan' + TempaMaterial.setCut(mat, true); GLB revisi: bidang klip
```

Material butuh `scene.environment` (PMREM) agar logam tidak hitam, renderer sRGB, dan di r128
`physicallyCorrectLights = true` + ACES (eksposur 1,0). Integrasi ke runtime produksi hanya atas permintaan
pemilik dan melalui pemilik runtime yang ada.

## Batas dan kejujuran

- Lab adalah alat kerja/QA, bukan website atau runtime kedua. Jangan menyalinnya ke `dist/`.
- Render `cek`/`banding` adalah bahan QA, bukan bukti lulus. Status lulus hanya dari QA independen.
- Contoh Shinko dibuat satu agen (Claude) tanpa subagen dan belum diperiksa QA independen.
- Jangan mengarang data pabrikan, jumlah komponen, atau master model. Revisi GLB tidak menambah akurasi bentuk;
  ia hanya menambah realisme permukaan.

## Alternatif preview ringan tanpa Blender/transfer GLB

`scripts/contact-ao.js` menghitung estimasi AO kontak berbasis vertex/centroid pada scene terpasang dengan batas sampel, vertex dan waktu CPU. Hanya mengisi kanal AO dari AUX netral yang dibuat oleh material kandidat; tidak mengubah geometri/GLB, tidak mengunggah atau menjalankan bake setiap frame. Dipakai pada preview pemilik Shinko di runtime bersama, ketika mesin berhenti. Mode CPU hanya memperkirakan bayangan kontak, bukan shader WebGL. Hasil parsial dan keterbatasan dicatat. Ini bukan pengganti bake penuh `realisme_glb.py`, render pembanding atau QA independen. Untuk model lain integrasikan dan uji sesuai akses serta anggaran perangkat.

### Rig visual bersama lab dan preview

`scripts/tempa-stage.js` menyimpan generator tekstur lantai pelat berlian dan rig refleksi kamar mesin dari lab asli. Lab dan owner preview Shinko memakai sumber sama; preview membingkai lantai dan lampu dari bounds mesin dan mengatur shadow map sesuai kualitas. Lantai/lighting tidak menjadi komponen inventaris. Saat revisi visual, pertahankan identitas, bentuk dan fungsi asli; warna/preset tetap visual dan data OEM tidak dinaikkan. Gunakan render pembanding dari sudut yang sama dan QA independen sebelum klaim realisme tercapai. Tidak perlu Blender untuk look-dev runtime ini.

### Revisi analitik bagian yang sudah prosedural

`scripts/tempa-casting.js` membuat mesh tertutup rumah terminal, rongga, fillet, tutup dan gasket dari envelope sumber terpasang serta meround-over sudut convex luar profil motor tanpa memindahkan bore. Ini metode geometri analitik untuk revisi bagian estimasi R05/R06, bukan pengganti bake SDF penuh B1 atau bake GLB B2. Uji manifold, volume, aperture dan datum menggunakan three r128. Gunakan pada runtime bersama dengan penanda estimasi; jangan menerapkan pada komponen OEM terverifikasi tanpa bukti. Lab `modeQA` mengatur pose urai/potongan akhir untuk screenshot deterministik; UI pengguna tetap memakai animasi transisi.
