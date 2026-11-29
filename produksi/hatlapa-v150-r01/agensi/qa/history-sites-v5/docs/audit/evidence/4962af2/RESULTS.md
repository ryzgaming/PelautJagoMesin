# Bukti terbatas pada model 4962af2

Revisi penuh: `4962af22d8a7a709c4fc572bc7a072154f616b43`. Pengulangan test 2026-11-21 UTC. Berkas geometri tidak berubah sejak revisi tersebut.

Perintah yang benar-benar dijalankan:

```text
node /tmp/hatlapa-qa/check.cjs
node /tmp/hatlapa-qa/catalog.cjs
node /tmp/hatlapa-qa/fallback.cjs
```

Output:

```text
PASS: both cast sidewalls clear 172800 sampled piston-envelope points.
PASS: 24 groups, 473 meshes, all seven modes, component details, controls, workshop disassembly/reassembly, maintenance storage, fault resolution, pressure simulation, emergency stop, 720 linkage/clearance samples.
PASS: dashboard, ID/EN, account dialog, product access, filter, hero messages, workspace iframe, all local page assets.
PASS: missing library and unavailable WebGL show static model, disable 3D controls, preserve references.
```

## Batas hasil

- PASS berlaku pada assertion program, bukan kelulusan bentuk, toleransi teknik, semua benturan, atau penggunaan nyata.
- `check.cjs` menggunakan Three.js untuk matematika/geometri, tetapi WebGLRenderer, OrbitControls, ukuran elemen, dan beberapa API DOM dimock.
- Clearance merupakan pengambilan sampel envelope piston terhadap kontur dua dinding, dengan allowance bevel `0.035` **unit model** dari implementasi. Nilai ini bukan toleransi pabrikan dan bukan dasar kelulusan teknik.
- Hanya 720 sampel linkage dan 172.800 titik envelope yang diperiksa; bukan bukti bebas semua self-intersection atau benturan seluruh assembly.
- Salinan tiga skrip ada di folder ini sebagai bukti metode. Path masih menunjuk workspace/scratch asli; reproduksi memerlukan jsdom dan Three.js versi yang sama. Tidak mengklaim harness portabel atau CI telah dikonfigurasi.
- Pengguna menolak hasil visual 4962af2. Mutu bentuk keseluruhan FAIL menurut penilaian pengguna meskipun assertion kode PASS.

## Render historis yang disimpan

- `perspective.png`: thumbnail model pada source 4962af2.
- `front.png`, `side.png`: render Blender dari geometri model, sebelumnya dilihat oleh agent pada sesi revisi bodi.
- `cutaway-neutral.png`, `exploded-neutral.png`: render material netral dari ekspor geometry dengan clipping/offset untuk inspeksi terdahulu.
- Gambar disalin dari hasil yang sudah ada; tidak dirender ulang pada tahap pencatatan ini. Render terdahulu tidak menggunakan browser target.
- Belum tersedia pasangan sebelum–sesudah dengan kamera dan exposure identik untuk revisi berikutnya; baseline render tidak membuktikan kesamaan dengan kamera foto pabrikan. Tidak ada skor kemiripan yang ditetapkan.

Status: geometri/DOM **PASS terbatas** seperti di atas; kemiripan visual **FAIL menurut pengguna**; ukuran absolut, toleransi, browser/GPU, HP nyata, dan performa **UNVERIFIED**.
