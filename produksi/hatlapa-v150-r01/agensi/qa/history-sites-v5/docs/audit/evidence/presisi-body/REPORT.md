# Audit bodi V150 setelah pemasangan skill presisi

Tanggal 2026-11-21 UTC. Revisi model **7f344cb9455d444ee4b245254f76700e4ea1ee83**; baseline **4962af22d8a7a709c4fc572bc7a072154f616b43**. Modul skill yang diterapkan: 01–03, 05, 07–08, 11–12; preset material/lighting mengikuti prinsip Modul 04. Tidak ada audit visual video baru.

## Pemasangan dan keterbacaan

Lampiran pengguna disalin utuh ke `.agents/skills/orang-mesin-3d-presisi/SKILL.md`, 58.101 byte, 500 baris, UTF-8. Isi dibandingkan byte-for-byte dan dibaca langsung. SHA256 `8bd998b5543f5a45a01784b314edf985daca0eae1de800f77a9acf7e415a64ee`. [Rekaman pemeriksaan](skill-installation.json). Tidak mengasumsikan katalog skill sesi otomatis diperbarui. AGENTS.md tetap identik dengan versi sebelum pemasangan; memori dan tracker diperbarui dengan mempertahankan riwayat.

## Sumber yang digunakan dan diperiksa

| ID | Sumber/fitur | Bukti dan batasnya |
| --- | --- | --- |
| S01 | [Brosur V-line hlm. 2](https://www.mshs.com/wp-content/uploads/2022/05/HATLAPA_Compressor_V_line_V105_V150_V200_V250_V375.pdf), gambar depan/samping dan baris V150 | Gambar halaman dilihat kembali. Paket 1335 × 840 × 755 mm terbaca pada tabel. Gambar tampak mewakili keluarga V-line; tidak diperlakukan sebagai gambar detail casting V150 berskala. |
| S02-2 | [Foto V150 sisi filter](https://steelmarineservice.com/wp-content/uploads/2024/10/hatlapa-v-150-compressor-and-spares-2.jpg) | Dilihat: casing aksial dan guard kopling membulat; kaki depan di bawah crankcase. Foto perspektif, ukuran absolut UNKNOWN. |
| S02-3 | [Foto V150 samping atas](https://steelmarineservice.com/wp-content/uploads/2024/10/hatlapa-v-150-compressor-and-spares-3.jpg) | Dilihat pada audit sebelumnya, dipakai bersama foto sisi lain; transisi casing–kopling dan jarak ke motor. Serial/unit dapat berbeda dari foto pengguna. |
| S02-4 | [Foto V150 sisi berlawanan](https://steelmarineservice.com/wp-content/uploads/2024/10/hatlapa-v-150-compressor-and-spares-4.jpg) | Dilihat kembali: permukaan aksial membulat, hubungan kepala silinder, cooler dan motor. Perspektif tinggi, sebagian fitur tertutup. |
| S02-6 | [Foto V150 depan miring](https://steelmarineservice.com/wp-content/uploads/2024/10/hatlapa-v-150-compressor-and-spares-6.jpg) | Dilihat pada audit sebelumnya: cover inspeksi, kaki dan kemiringan silinder. Bukan bukti radius fillet atau ketebalan casting. |
| S02-8 | [Foto assembly terbuka](https://steelmarineservice.com/wp-content/uploads/2024/10/hatlapa-v-150-compressor-and-spares-8.jpg) | Dilihat: rongga crankcase dan bukaan menuju silinder. Detail tersembunyi/serial tidak dipastikan; dipakai sebagai observasi bentuk rongga saja. |

## Temuan dan perubahan nyata

| Temuan/node | Sebelum | Perubahan dan alasan | Bukti/hasil |
| --- | --- | --- | --- |
| OM-001 / `housing` | Dua pelat depan/belakang melebar ke daerah silinder, ditambah dinding samping tinggi. Permukaan tampak seperti kotak besar. | Ganti dengan casing aksial melengkung dan menyempit ke sisi kopling, rongga internal dan dua leher dengan port silinder nyata. Mengikuti ciri S02; bukan rekonstruksi CAD terukur. | [Samping sebelum](before/side.png), [sesudah](after/side.png); [close-up sebelum](before/body-neutral.png), [sesudah](after/body-neutral.png). Ciri permukaan melengkung hadir; kecocokan radius/ketebalan tetap ESTIMATED/UNVERIFIED. |
| OM-001 / tutup inspeksi | Pusat cover Y=1,42 sedangkan pusat crankshaft Y=1,7 unit model. | Sejajarkan pusat cover dengan poros dan front flange pada Y=1,7. | [Depan sebelum](before/front.png), [sesudah](after/front.png). Keselarasan pada model diperbaiki; diameter cover dari pabrikan UNKNOWN. |
| OM-001 / kaki | Kaki/rib menyatu dengan dinding tinggi dan memanjang. | Bentuk dua kaki melengkung di bidang depan; dudukan bawah digeser agar tepat di bawah kaki. | [Netral sebelum](before/neutral.png), [sesudah](after/neutral.png), [sisi lain](after/left-neutral.png). Kontur detail adalah estimasi visual. |
| OM-005 / `crank` pemercik oli | Setelah casing baru dibuat, pemercik lama menembus dinding pada sampel rotasi mulai sekitar 12°. | Panjang ilustratif dikurangi dari 0,55 menjadi 0,32 unit model; radius ujung maksimum berubah dari sekitar 0,895 ke 0,74. Tidak mengubah nilai dimensi terdokumentasi. | [Hasil draft FAIL](clearance-draft-failed.json), [retest](clearance.json). Tidak ada penetrasi pada sampel yang diperiksa. |
| OM-005 / `oil` | Volume oli berbentuk balok keluar dari casing pada render draft. | Ganti dengan segmen elips di dasar rongga, bukan menyembunyikan bagian yang keluar. | Render final tidak memperlihatkan strip oli di luar casing; volume tetap terlihat dalam potongan. Bentuk cairan adalah ilustrasi, bukan simulasi fluida. |

## Komponen dan dimensi

ID assembly stabil: `housing`, `crank`, `oil`, `base`; parent masing-masing tetap `model`. Part number dan material teknik UNKNOWN. Mesh komponen total berubah 473 → 464 karena beberapa pelat/rib digantikan casting gabungan; seluruh 24 kelompok seleksi dipertahankan. Ekspor assembled yang terlihat memiliki 462 mesh, berbeda dari total karena dua volume gas tersembunyi pada kondisi tersebut.

Datum Three.js: X melintang, Y ke atas, Z poros; origin engkol `(0,1.7,-0.75)` unit model. Ekspor audit Blender `(x,-z,y)`. **Tidak ada kalibrasi unit global ke mm**, sehingga dimensi pabrikan tidak diklaim cocok dari tabel berikut.

| Fitur (assembled) | Sebelum, unit model | Sesudah, unit model | Metode/status |
| --- | --- | --- | --- |
| Envelope `housing` X × Y × Z | 3,212341 × 2,666892 × 3,325000 | 2,480000 × 2,540794 × 3,285000 | Min/max vertex world pada hasil ekspor termasuk cover/kaki. OBSERVED; toleransi teknik UNKNOWN. |
| Envelope model lengkap X × Y × Z | 5,089931 × 4,320000 × 7,782500 | 5,089931 × 4,320000 × 7,782500 | Dimensi keseluruhan tidak berubah oleh revisi lokal ini. Bukan klaim sama dengan 840 × 755 × 1335 mm. |
| Geometri oli X × Y × Z | 1,550000 × 0,230000 × 2,750000 | 1,113663 × 0,281600 × 2,000000 | Vertex ekspor; ESTIMATED untuk ukuran fisik. |
| Segmen casting / bevel | — | 96 / 0,018 unit model | Parameter tessellation / fillet visual, bukan radius manufaktur. |

Nilai lengkap dan hash sumber: [measurements.json](measurements.json). Ekspor assembled bertambah 73.672 → 80.600 triangle. Ini revisi bentuk, bukan optimasi; dampak FPS belum diukur.

## Render dan audit visual

Pasangan `before/` dan `after/` dibuat memakai skrip yang sama, `scripts/render-body-audit.py`, Blender 4.3.2 Cycles CPU, 24 sampel. Area lights: posisi `(-4,-5,9)/(5,-1,6)/(0,6,8)`, daya `1800/1200/1600`, ukuran `6/5/4`. World `(0.2,0.2,0.2)`. Exposure/color management tidak diubah antar-run. Preset netral memakai base color `(0.32,0.34,0.35)`, metalness 0,05, roughness 0,7. Tidak ada HDRI/tekstur eksternal baru.

Kamera ortografik isometrik `(10,-11,6.5)`, target `(0.1,2.5,2.1)`, scale 8,9, 1100 × 850. Depan/samping scale 9,0, 1000 × 700. Sisi berlawanan `(-10,-11,6.5)`. Close-up `(7,-6,4.5)` ke `(0,0.8,1.9)`, scale 4,6. Pose assembled dan waktu animasi sama. Semua koordinat kamera ini adalah koordinat Blender, bukan kalibrasi kamera foto sumber.

Ditinjau langsung: pasangan depan/samping, isometrik netral, sisi berlawanan, close-up bodi, serta render presentasi; [cutaway akhir](after/cutaway-neutral.png) dan [exploded akhir](after/exploded-neutral.png). Potongan diekspor dari plane material Three.js; Blender tidak menguji shader/clipping WebGL. Render cutaway/exploded historis tersedia di baseline 4962af2, tetapi tidak dipakai sebagai pasangan terkalibrasi penuh pada laporan ini.

## Pemeriksaan dan batas kelulusan

| Scope | Hasil | Bukti/batas |
| --- | --- | --- |
| Instalasi skill dan pelestarian AGENTS | PASS | Byte/hash sama; 500 baris terbaca langsung. |
| Topology casting baru | PASS terbatas | 5.292 vertex, 10.592 triangle; 0 non-manifold edges, 0 degenerate faces sebelum triangulasi. [Data](casting-topology.json). Bukan audit self-intersection seluruh mesin. |
| Gerak piston dan pemercik terhadap casting | PASS sampel | 175.680 sampel; nearest-triangle-normal sign pada mesh tertutup; jarak sampel minimum sekitar 0,024986 unit model. Epsilon numerik 1e-6 bukan toleransi manufaktur. Bukan bukti bebas benturan kontinu atau seluruh part. |
| Fungsi DOM, raycast casing, reset | PASS terbatas | [tests.txt](after/tests.txt): tujuh mode, interlock, seleksi, lima siklus explode/reset, fallback termasuk file casting hilang. Renderer dan OrbitControls dimock; raycast Three.js memakai geometri sebenarnya. |
| Ciri bentuk casing/kaki yang ditargetkan | PASS untuk hadirnya perubahan | Permukaan tinggi rata diganti kontur melengkung dan kaki terpisah; gambar dilihat. Kesamaan detail dengan unit asli tetap UNVERIFIED karena dimensi/kamera/serial belum lengkap. |
| Browser/GPU/HP/performa | UNVERIFIED | `sites-preview start` kembali gagal `relay could not open browser port 4173: timed out waiting for relay readiness`; status stopped. Tidak ada klaim FPS atau pengujian HP nyata. |
| Ketepatan teknik seluruh unit | UNVERIFIED | Unit mm global, toleransi, serial range, part number, dan gambar detail internal belum tersedia. |

Tidak ada FAIL tersisa pada cek sampel casing yang dikerjakan; ada UNVERIFIED yang berlaku, sehingga **scope keseluruhan UNVERIFIED**, bukan lulus akurasi mesin. OM-001 tetap READY_FOR_REVIEW, bukan CLOSED. Penolakan pengguna terhadap baseline tetap disimpan dalam riwayat.

## Reproduksi

Skrip authoring/audit berada di `scripts/`; master parametrik tetap tersimpan. Buildless runtime memakai Three.js yang sudah vendored dan tambahan data geometri `hatlapa-casting.js`; tidak berpindah engine.

```sh
blender -b --python scripts/build-crankcase.py
blender -b --python scripts/check-casting-clearance.py
NODE_PATH=/tmp/hatlapa-qa/node_modules node scripts/qa/check.cjs
NODE_PATH=/tmp/hatlapa-qa/node_modules node scripts/qa/catalog.cjs
NODE_PATH=/tmp/hatlapa-qa/node_modules node scripts/qa/fallback.cjs
```

Harness membutuhkan jsdom 26.1.0 yang pada sesi ini tersedia di `/tmp/hatlapa-qa/node_modules`; dependency scratch tidak dianggap penyimpanan permanen. Untuk mesin lain pasang dependency tersebut di lokasi terpisah dan sesuaikan NODE_PATH. Perbandingan visual memakai variabel `GEOMETRY` (JSON ekspor) dan `OUTPUT` (direktori bukti) dengan skrip render yang tersimpan.
