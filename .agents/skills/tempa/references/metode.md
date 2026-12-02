# Metode Tempa: dari dimensi katalog ke coran yang meyakinkan

Dokumen ini adalah "otak" pembentukan. Semua angka contoh berasal dari pompa Shinko GJ 80-25
(`scripts/mesin/shinko_gj_80_25.py`); ganti dengan bukti mesin yang sedang dibuat.

## 1. Kenapa SDF

Model mesin kapal kebanyakan benda cor: rumah pompa, braket, blok, tutup. Coran tidak pernah punya
sudut tajam di sambungan; ada fillet, rusuk, boss, dan dinding dengan tebal hampir rata. Fungsi jarak
bertanda (SDF) cocok untuk itu:

- `smin(a, b, k)` menyatukan dua bentuk dengan fillet berjari-jari ±`k` (meter). Satu baris = satu fillet.
- Rongga dibuat dengan `np.maximum(luar, -dalam)` sehingga tebal dinding terkendali dan potongan
  memperlihatkan dinding sungguhan.
- Ukuran katalog (bore, PCD baut, tebal flens, tinggi sumbu) langsung menjadi parameter.
- AO, zona material, dan potongan dihitung dari fungsi yang sama, jadi selalu konsisten dengan bentuk.

## 2. Frame dan satuan

- Meter, Y ke atas, lantai `y = 0` (cocok dengan glTF Y-up).
- Tetapkan sumbu utama sekali (pompa: poros di sumbu X, pompa di −X, motor di +X; tinggi sumbu `HS`).
- Tetapkan sisi kamera bawaan dan bidang potong: `CUT_PLANE = ((nx, ny, nz), w)`; bagian yang
  dipertahankan adalah `n·p + w ≥ 0`. Lab memakai `def.potong` yang sama.
- Tulis frame di docstring berkas mesin. Agen lain akan membacanya sebelum mengubah apa pun.

## 3. Kit `sdf.py`

| Fungsi | Isi |
|---|---|
| `smin(a, b, k)` / `smax(a, b, k)` | gabung / iris halus dengan fillet `k` |
| `sub(a, b, k)` | kurangi dengan fillet |
| `box(px, py, pz, hx, hy, hz, r)` | kotak terpusat, sudut membulat `r` |
| `boxb(x, y, z, x0, x1, y0, y1, z0, z1, r)` | kotak dari batas (lebih mudah untuk kaki/pad) |
| `cyl(a, b, c, r, h0, h1, rr)` | silinder sepanjang sumbu `b`, jari-jari dari `(a, c)` |
| `cyl2(rho, a, r, h0, h1, rr)` / `cone2` / `torus2` | bentuk putar bila `rho` (jarak ke sumbu) sudah dihitung |
| `polar_holes(...)` | lubang baut pada lingkaran (PCD) |
| `tube_path(px, py, pz, pts, radii)` | pipa sepanjang polyline dengan jari-jari per titik (nozzle mengecil) |
| `bezier(p0, p1, p2, p3, n)` | titik kurva untuk `tube_path` |
| `cut_by_plane(f, normal, offset)` | versi terpotong untuk mode potongan |
| `Part(...)` | satu bagian yang dibake (lihat bagian 5) |

Semua fungsi menerima array numpy (vektorisasi), jadi satu grid voxel dievaluasi sekaligus.

## 4. Resep bentuk (dari contoh pompa)

- **Volute.** Penampang spiral tumbuh terhadap sudut dari lidah (`PHI_T`):
  `r(φ) = sqrt(r0² + (r1² − r0²)·φ/2π)`, pusat penampang di `R3 + 0.6·r`. Dinding = jarak ke tabung
  spiral − `(r + T)`. Ruang impeller adalah `cyl2` yang disatukan dengan `smin(…, 0.02)`.
- **Nozzle buang.** Kurva Bezier yang bersinggungan dengan ujung spiral (`C0` + arah `TAN`) ke flens,
  dijadikan `tube_path` dengan jari-jari mengecil linear. Fillet ke volute 20 mm.
- **Flens.** `cyl2` tebal 18 mm (contoh JIS 10K) + raised face; lubang baut dengan `polar_holes`;
  pengenal muka mesin: normal sejajar sumbu flens dan posisi di dalam tebal flens.
- **Rusuk/gusset.** `boxb` tipis dipotong bidang miring (`np.maximum(g, bidang)`), fillet 6 mm.
- **Kaki dan pad.** `boxb` pad + `boxb` web, disatukan dulu (k 8 mm) lalu ke badan (k 20 mm).
- **Boss** (drain, manometer, vent). `cyl` pendek, fillet 6–8 mm; sumbat/fitting dibuat di viewer.
- **Motor bersirip.** Pengulangan sudut: `al = mod(ang + sec/2, sec) − sec/2` lalu satu `box` sirip
  dalam koordinat lokal (`u = rho·cos al`, `v = rho·sin al`). Sirip dihapus di bagian bawah (kaki).
- **Pipa instalasi.** `tube_path` dengan radius tekuk ±1,5 D, flens dan manik las kecil; tandai sebagai
  instalasi, bukan bagian pabrikan.
- **Impeller.** Frame lokal (`frame='local'`, `origin` di sumbu) supaya bisa berputar; shroud + sudu
  melengkung ke belakang; `ao='self'` (AO dari dirinya sendiri) + `self_extra` untuk dinding casing.
- **Rongga basah.** SDF terpisah (`cavity`) untuk permukaan dalam yang terkena fluida → zona besi cor
  kasar; terlihat jelas di mode potongan.
- **Stand-in AO.** Bagian kecil buatan viewer (baut, seal, kopling) diwakili bentuk sederhana di
  `AO_EXTRA` agar celah di sekitarnya ikut gelap.

## 5. `Part` dan anggaran

| Field | Arti |
|---|---|
| `name` | ID stabil bagian (juga nama node GLB) |
| `sdf`, `bmin`, `bmax` | fungsi bentuk dan kotak batas evaluasi (beri margin ±2h) |
| `h` | ukuran voxel; 1–2 mm untuk mesin seukuran pompa, 1 mm untuk bagian halus |
| `target` | jumlah segitiga setelah simplifikasi (paket lite = 0,55×) |
| `preset` | nama preset material |
| `cavity`, `machined` | rongga basah dan pengenal muka mesin `f(x, y, z, nx, ny, nz) → bool` |
| `cut`, `cut_target` | buat varian potongan dan targetnya |
| `frame`, `origin` | `'local'` untuk bagian berputar, `origin` = titik putar |
| `ao`, `self_extra` | `'scene'` (bawaan) atau `'self'`; penghalang tambahan untuk `'self'` |
| `in_cut_scene` | `False` untuk penutup yang disembunyikan di potongan (mis. tutup kopling) |

Contoh pompa: 9 bagian + 5 varian potongan, ±290 ribu segitiga paket penuh, bake 47 detik.

## 6. Pipeline bake

1. **Grid + marching cubes** per bagian (`skimage.measure.marching_cubes`), dievaluasi per irisan
   supaya memori aman.
2. **Simplifikasi QEM** (`pyfqmr`, aggressiveness 6) ke `target`.
3. **Proyeksi ke permukaan** dua kali: `p ← p − f(p)·∇f/|∇f|`, langkah dibatasi 0,6h. Ini yang menjaga
   fillet tetap bulat dan tepi tetap tajam setelah simplifikasi.
4. **Normal dari gradien SDF** (bukan rata-rata segitiga) → permukaan cor halus tanpa faset.
5. **AO**: untuk jarak `d ∈ {4, 10, 20, 34, 55} mm` dan bobot `{.10, .20, .25, .25, .20}`,
   `occ += w·clamp((d − S(p + n·d))/d, 0, 1)`; `ao = (1 − occ)^1.25`; lalu 3 iterasi perataan Laplacian
   di mesh. `S` = adegan: lantai + semua bagian + `AO_EXTRA`, dipangkas per kotak batas. Varian potongan
   memakai adegan yang juga terpotong, jadi bagian dalam tidak gelap palsu.
6. **Zona**: kasar = `|cavity(p)| < 1,1h` (ambang 0,35); mesin = pengenal `machined`; potong =
   `|n·p + w| < 0,7h` dan normal menghadap `−n` (> 0,85). Zona potong menghapus dua zona lain.
7. **Paket**: posisi Uint16 terkuantisasi (qmin/qmax per mesh), normal Int8 (stride 4), aux Uint8×4
   `[ao, kasar, mesin, potong]`, indeks Uint16/32 → zlib → base64 dalam JSON (`<id>.json` penuh,
   `<id>-lite.json` HP). Header membawa `cut_plane`, `aux`, dan `preset` yang dipakai.
8. **GLB** (`--glb`): POSITION/NORMAL float, `COLOR_0` = AO, `_AUX` = aux (u8 ternormalisasi), material
   PBR + `KHR_materials_clearcoat` dari preset, scene 0 `rakitan` dan scene 1 `potongan`, extras node
   `{bagian, varian, frame, preset}`, extras akar `tempa` (preset, cut_plane, aux).
9. **Laporan** `<id>.laporan.json`: versi alat, jumlah segitiga/vertex per mesh, durasi, SHA-256 keluaran.

Iterasi cepat satu bagian: `python3 tempa.py buat <id> --hanya casing --tanpa-lite`.

## 7. Bagian yang dibuat di viewer, bukan SDF

Baut, mur, ring (instancing), seal, bantalan, kopling, pelat nama (tekstur kanvas), manometer, kabel,
kisi kipas. Bentuknya sederhana dan berulang, jadi lebih murah sebagai geometri three.js. Fungsi bantu
ada di `TempaLab.makeGeo`: `revolve`, `ring`, `hexPrism`, `boltGeom`, `nutGeom`, `washerGeom`, `merge`.
Instance yang berada di sisi yang dibuang bidang potong otomatis disembunyikan di mode potongan.

## 8. Menambah mesin

1. `tempa.py baru <id> --judul "..." --paket <paket-baru>` membuat `<id>.py` + `<id>.js` dari templat dasar
   (atau `--dari <mesin>` untuk turunan varian) di `produksi/<paket>/agensi/produksi/tempa/`.
2. Ganti `ID`, `TITLE`, frame, `CUT_PLANE`, docstring bukti, lalu bentuk per rakitan.
3. Preset khusus seri: `PRESET_TAMBAHAN = {'cat_<seri>': {...}}` di `<id>.py`; ikut dibake ke paket/GLB.
4. Di `<id>.js`: `data` relatif terhadap file itu (`out/<id>.json`), `potong` = `CUT_PLANE`, `mesh`
   (grup urai per bagian), `bagian` (teks kartu), `urai`, `labels`, `sudutQA`, `build(c)`. `views` boleh
   dihilangkan: lab menghitung kamera dan skala adegan dari ukuran model.
5. `tempa.py buat <id> --glb` → `tempa.py lihat <id>` → `tempa.py cek <id>` (+ `--hp`, `--glb`).

## 9. Revisi

**Mesin Tempa.** Setiap `buat` memindahkan hasil lama ke `out/riwayat/<waktu>/` (5 terakhir, `--riwayat N`).
`laporan.json` mencatat SHA-256 `<id>.py`/`.js` dan commit Git, jadi setiap versi bisa ditelusuri.
`--hanya a,b` membake ulang bagian itu saja; paket lama dibaca (`Pack.baca`), entri bagian lain disalin byte
demi byte, entri yang direvisi diganti (`Pack.gabung`). AO bagian lain tidak dihitung ulang, jadi untuk hasil
final jalankan bake penuh. `tempa.py banding` merender versi lama (`lab.html?versi=<label>`) dan versi baru
dari kamera yang sama, lalu meringkas perubahan segitiga per bagian dan berkas definisi yang berubah.

**Model GLB yang sudah ada** (`realisme_glb.py`, dipanggil `tempa.py buat` untuk `<id>.impor.json`):

1. Baca GLB (chunk JSON + BIN), tolak pointer LFS, kompresi Draco/meshopt, dan buffer eksternal.
2. Hitung matriks dunia setiap node (TRS/matrix), ubah posisi dan normal (invers-transpos) ke dunia.
3. Ambil sampel permukaan berbobot luas (otomatis 1–6 juta titik, jarak antar-sampel ≤ 0,4× jarak AO
   terkecil) + semua vertex, lalu bangun pohon-KD (`scipy.spatial.cKDTree`).
4. AO = rumus yang sama dengan bake SDF, tetapi memakai jarak tak bertanda ke sampel terdekat dan lantai di
   titik terendah model. Jarak AO diskalakan dengan diagonal model (`skala = diag/1,6`, 0,6–8).
5. AO dirata-rata per mesh bila satu mesh dipakai beberapa node, lalu diratakan Laplacian 3×.
6. Preset per primitive: aturan `peta` (regex ke nama node/mesh/material) atau turunan material asli
   (warna linear → hex sRGB, metalness ≥ 0,45 = logam, kasar > 0,75 tanpa clearcoat).
7. Tulis GLB baru: accessor `_AUX` (u8 ternormalisasi) ditambahkan di akhir BIN, `extras.tempa_preset` per
   primitive, `extras.preset` per node, `extras.tempa` di akar (preset, cut_plane, SHA-256 sumber). Semua
   isi lain (material, UV, tekstur, animasi) tidak disentuh.

Contoh Yanmar 6AYM-WET eksterior: 663 primitive, 0,99 juta segitiga, 60 m², 6 juta sampel, AO 8–109 mm,
selesai ±15 detik; lab menskalakan kabut, bayangan, lantai, dan kamera otomatis untuk mesin sepanjang 2,8 m.
