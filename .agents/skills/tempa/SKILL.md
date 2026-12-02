---
name: tempa
description: Tempa — membuat model 3D mesin kapal yang tampak nyata (pompa, motor listrik, mesin diesel, kompresor, penukar panas) dari bentuk cor SDF dengan fillet, rongga, muka mesin, bayangan celah (AO), kotoran, cat/besi cor/logam mesin dan muka potong merah, lalu lab QA enam sudut serta GLB untuk runtime three.js r128. Pakai saat membuat, memperbaiki, atau menilai realisme bentuk dan material model mesin. Jangan dipakai untuk animasi fluida/pembakaran (animasi-aliran-mesin), gerak mekanisme (blender-animasi-mesin), atau mengubah website/runtime produksi tanpa permintaan pemilik.
---

# Tempa — penempa model mesin kapal yang realistis

Tujuan: model mesin terlihat seperti benda cor dan mesin sungguhan di kamar mesin, tetap ringan di HP,
dan tetap jujur: ukuran dari katalog dicatat sumbernya, sisanya ditandai **estimasi**.
Contoh lengkap: pompa sentrifugal Shinko GJ 80-25 (`scripts/mesin/shinko_gj_80_25.py` + `.js`).

## Mulai cepat

| Cara | Perintah |
|---|---|
| Panel berjendela (Windows) | klik dua kali `scripts/Tempa.bat` — panel terbuka di browser, server lokal jalan di latar dan berhenti sendiri ±2 menit setelah panel ditutup |
| Panel (Mac/Linux/AI) | `python3 .agents/skills/tempa/scripts/tempa.py` |
| Pasang pustaka sekali | `python3 tempa.py siap --pasang` (numpy, scikit-image, pyfqmr); alat QA: `--pasang --qa` |
| Daftar mesin | `python3 tempa.py mesin` |
| Bake | `python3 tempa.py buat <id> --glb` (contoh pompa ±50 detik di CPU awan) |
| Lihat 3D | `python3 tempa.py lihat <id>` (mode: `--mode urai/potongan/animasi`) |
| QA otomatis | `python3 tempa.py cek <id>` lalu `--hp`, `--glb`, `--three esm@0.170.0`; hasil `out/qa/<id>*/lembar.png` + `qa.json` |

Semua lokal, gratis, tanpa layanan berbayar. Butuh Python 3.9+; Cek QA butuh Playwright + Chromium/Chrome/Edge.
`fetch` tidak jalan dari `file://`, jadi lab selalu dibuka lewat `tempa.py`.

## Lokasi alat (relatif ke `.agents/skills/tempa/`)

| Alat | Path | Fungsi |
|---|---|---|
| Peluncur + panel | `scripts/tempa.py`, `scripts/panel.html`, `scripts/Tempa.bat` | CLI, server lokal (127.0.0.1, token, tolak Host asing), proses latar bake/QA/pasang |
| Pembentuk | `scripts/sdf.py` | Kit SDF numpy: `smin/smax` (fillet), `box/boxb`, `cyl/cyl2/cone2/torus2`, `polar_holes`, `tube_path`, `bezier`, `cut_by_plane`, dataclass `Part` |
| Bake | `scripts/bake.py` | marching cubes → QEM → proyeksi ke permukaan → normal dari gradien → AO → zona → paket JSON penuh/lite + GLB + `laporan.json` (SHA-256) |
| Material | `scripts/tempa-material.js` | `TempaMaterial.create(THREE, preset, {aux, kualitas, potong})` — r128 sampai three terbaru |
| Lab QA | `scripts/lab.html`, `scripts/tempa-lab.js` | Rakitan / Urai / Potongan / Animasi, pilih komponen, label, kualitas, `window.__tempa` |
| Contoh mesin | `scripts/mesin/shinko_gj_80_25.py` (bentuk + bukti), `.js` (lab: penjelasan, urai, label, sudut QA, baut/seal/bantalan) |
| Preset | `references/preset-material.json` | Satu sumber nilai material + lingkungan cahaya; ikut dibake ke paket dan GLB |
| Otak metode | `references/metode.md`, `references/material-cahaya.md`, `references/jebakan.md` | Cara membentuk, membake, menyalakan, dan semua jebakan yang sudah ditemui |
| Hasil | `scripts/out/` (contoh) atau `out/` di samping file mesin | Folder kerja, otomatis diabaikan Git (`out/.gitignore`) |

## Kenapa hasilnya terlihat nyata

1. **Satu coran utuh.** Bentuk ditulis sebagai fungsi jarak (SDF) dan disatukan dengan `smin` sehingga
   setiap nozzle, flens, rusuk dan kaki punya fillet seperti hasil cor, bukan tabung yang ditempel.
2. **Bayangan celah dibake.** AO dihitung dari SDF di sepanjang normal, lalu dipakai ulang sebagai
   kotoran/oli di sudut yang sulit dibersihkan dan untuk meredam pantulan (specular occlusion).
3. **Zona material per vertex.** Cat di luar, besi cor kasar di rongga basah, logam mesin di muka flens
   dan dudukan, merah di muka potong. Muka potong dideteksi per fragmen di shader supaya tepinya tajam.
4. **Variasi mikro tanpa UV.** Noise triplanar memberi bintik cat, kilap tidak rata, dan bump halus.
5. **Cahaya kamar mesin.** Pantulan lampu tabung (PMREM), matahari + isi, bayangan, lantai pelat
   berlian, kabut yang menyatu dengan latar.
6. **Detail kecil yang dicari mata.** Baut, mur, ring, gasket, pelat nama, sumbat, nipel gemuk, kabel.

Rinciannya ada di `references/metode.md` dan `references/material-cahaya.md`.

## Alur kerja mesin baru (multi-agen wajib untuk produksi)

Aturan pemilik di `AGENTS.md`: setiap mesin produksi dikerjakan subagen nyata per peran dan QA
independen boleh menolak. Tempa adalah alat bersama untuk peran-peran berikut, bukan pengganti mereka.

1. **Koordinator** — verifikasi branch/commit, buat job, tetapkan folder:
   `produksi/<mesin>/agensi/produksi/tempa/<id>.py` + `<id>.js` (ditemukan otomatis oleh panel/CLI).
   Folder `scripts/mesin/` di skill hanya untuk contoh dan latihan.
2. **`referensi_visual`** (paralel dengan riset dokumen) — foto produk seri itu, video POV, gambar
   potongan, tabel dimensi; tetapkan enam sudut pembanding (depan, belakang, kiri, kanan, atas, 3/4) dan
   warna cat dari foto.
3. **`pemodel_eksterior`** dan **spesialis rakitan** (mis. `spesialis_pendingin_pompa_katup` untuk
   internal pompa) — tulis `<id>.py`: `PARTS`, `CUT_PLANE`, rongga, pengenal muka mesin, dan docstring
   bukti (katalog vs estimasi). Pola bentuk: `references/metode.md`.
4. **`spesialis_material_realisme`** — preset dari foto (`PRESET_TAMBAHAN` di `<id>.py`), parameter AO
   dan zona, anggaran segitiga; jalankan `tempa.py buat <id> --glb`; simpan render sebelum/sesudah.
5. **Lab** — `<id>.js`: penjelasan komponen (`k: true` hanya jika ada data katalog), posisi urai, label,
   `sudutQA` sesuai sudut foto referensi, bagian kecil buatan viewer. Lihat dengan `tempa.py lihat <id>`.
6. **`qa_visual_viewer`** (bukan pembuat) — `tempa.py cek <id>`, `--hp`, `--glb`; bandingkan dengan foto
   dari sudut yang sama; catat temuan; berhak menolak.
7. **Aliran dan gerak** — rute dari `spesialis_jalur_fluida` dan animasi lewat skill
   `animasi-aliran-mesin`; bagian bergerak diperiksa `spesialis_kinematika_benturan`. Titik biru di mode
   Animasi lab hanya penanda arah untuk QA, bukan animasi produksi.
8. **Serah terima** — GLB + `laporan.json` + `qa.json` dikirim ke integrator. Integrator memindahkan
   hasil terpilih ke `produksi/<mesin>/model/`, cek SHA-256 agar tidak ada byte duplikat, dan mendaftarkan
   versi lewat jalur yang ada (Alur → Mesin → Model & versi → Preview). Tidak membuat website, runtime,
   atau branch review baru; tidak menerbitkan ke katalog.

## Gerbang sebelum serah terima

- [ ] Bukti: setiap ukuran katalog tercatat di docstring `<id>.py`; selebihnya bertanda estimasi; pelat
      nama dan kartu komponen tidak menyajikan estimasi sebagai data resmi.
- [ ] Bentuk: siluet enam sudut cocok dengan foto pembanding menurut QA independen.
- [ ] Potongan: merah hanya di bidang potong, rongga dalam tampak besi cor, tidak ada baut melayang di
      depan potongan, bagian di belakang bidang tetap utuh.
- [ ] Material: cat hanya di luar; muka flens/dudukan logam mesin; tidak ada bercak hitam besar dari AO
      yang salah (biasanya AO_EXTRA/stand-in salah posisi).
- [ ] Anggaran (acuan contoh pompa): ±290 ribu segitiga dan ±70 draw call di desktop, paket lite 2,5 MB
      untuk HP, bake < 1 menit. Mesin besar boleh lebih, asal HP tetap lancar di mode hemat.
- [ ] `tempa.py cek` keluar dengan kode 0 (tanpa galat konsol) di three r128 repo, `--hp`, dan `--glb`.
- [ ] `laporan.json` dan `qa.json` disimpan bersama hash keluaran.

## Memakai hasil di runtime (three r128)

```js
// GLB dari bake.py --glb dimuat GLTFLoader r128 (runtime tunggal sudah memakainya)
const T = gltf.userData.tempa;                       // id, cut_plane, aux, preset yang ikut dibake
gltf.scenes[0].traverse((o) => {                      // scenes[0] = rakitan, scenes[1] = potongan
  if (!o.isMesh || !o.geometry.attributes._aux) return;   // GLTFLoader menamai _AUX sebagai _aux
  o.material = TempaMaterial.create(THREE, T.preset[o.userData.preset], {
    aux: '_aux', kualitas: isPhone ? 'hemat' : 'tinggi',
    potong: { n: T.cut_plane[0], w: T.cut_plane[1] },
  });
});
// mode potongan: tampilkan scenes[1] dan TempaMaterial.setCut(mat, true)
// sorotan pilih komponen: TempaMaterial.setHighlight(mat, r, g, b); kualitas: TempaMaterial.setQuality(mat, 'hemat')
```

Material butuh `scene.environment` (PMREM) agar logam tidak hitam, renderer sRGB, dan di r128
`physicallyCorrectLights = true` + ACES (eksposur 1.0). Warna hex dikonversi otomatis oleh
`TempaMaterial.warna()` sesuai versi three. Integrasi ke runtime produksi hanya atas permintaan pemilik
dan melalui pemilik runtime yang ada.

## Batas dan kejujuran

- Lab adalah alat kerja/QA, bukan website atau runtime kedua. Jangan menyalinnya ke `dist/`.
- Render `tempa.py cek` adalah bahan QA, bukan bukti lulus. Status lulus hanya dari QA independen.
- Contoh Shinko dibuat oleh satu agen (Claude) tanpa subagen dan belum diperiksa QA independen; ia
  contoh metode, bukan mesin produksi yang lulus gerbang.
- Jangan mengarang data pabrikan, jumlah komponen, atau master model. Bagian tersembunyi yang
  diestimasi tetap punya status bukti sendiri.
