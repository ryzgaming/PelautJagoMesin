# Shinko GJ 80-25 — revisi realisme Tempa (draf penugasan)

Pemilik meminta menerapkan seluruh keahlian terbaru pada pompa sentrifugal. Dipilih Shinko GJ 80-25 karena ini pompa aktif yang telah menerima tur 6 langkah. Base produksi: `297168cb9b78486ac502e772c12e847220185222`. Model aktif privat R04, runtime tur bersama pada template review-runtime. Manifest dan metadata penyimpanan cocok untuk gzip `49dfd4e5d33d84961ba94b0cee20c65dac32ca85f519ca7481fe66f9a9afe636`, HTML manifest 2.813.346 byte. Tidak mengambil atau menerbitkan payload privat. Contoh Shinko SDF dalam Tempa adalah model berbeda, bukan pengganti baseline; status QA independen contoh masih belum terverifikasi.

## Prioritas revisi

Pertahankan bentuk yang sudah dinilai bagus. Dahulukan realisme permukaan pada GLB asli (Tempa B2: AO, preset dan variasi kasar material), tanpa mengubah mesh, animasi atau identitas. Jangan mengklaim dimensi OEM dari render. Pertahankan tambahan motor, pipa, gauge dan komponen R05/R06 yang dibentuk runtime; bake GLB tidak mencakup tambahan ini. Berikan treatment material yang konsisten pada tambahan hanya setelah spesialis mengidentifikasi material/zona. Periksa motor (stator, rotor, shaft, fan, terminal/lead, bearing, guard, coupling), pump casing/volute/impeller, shaft/bearing/gland packing, fastener, gasket, suction/discharge, instrument line dan jalur perpipaan terhadap sumber varian tepat. Jangan mengisi detail belum terbukti; gunakan 175-butir sebagai referensi cakupan, bukan bukti kelulusan. Terapkan indikator semua jalur aktif sesuai fase; pertahankan 6 langkah tur, kamera otomatis 16 kandidat, label maritim, panah tepat, pause/seek/X-ray dan pemulihan state. Audit komponen terminal sampai leaf fisik; koreksi geometri hanya dari bukti. Cek desktop/HP dan fallback.

## Perintah kerja privat

1. Baca [pusat keahlian](../agensi/KEAHLIAN.md), [Tempa](../.agents/skills/tempa/SKILL.md) B2, presisi, Blender production, aturan bahasa/tur, flow/motion dan registri aktif. Jalankan preflight; benar-benar tugaskan spesialis bahan/realisme, referensi visual, pemodel dan spesialis pompa sesuai kebutuhan, jalur fluida, kinematika, bahasa/visibilitas/sinematografi, integrator dan QA berbeda dari pembuat. Koordinator mencatat identitas nyata. Tanpa subagen jangan mengklaim produksi/QA.
2. Di lingkungan cloud privat yang diizinkan, ambil respons sumber melalui jalur admin yang sah dari `/alur/api/model-review?product=shinko-gj-sim&revision=r12` (atau paket gzip R04 asli yang sudah sah tersedia). Simpan sebagai JSON/gzip di folder privat; jangan menyimpan token atau data tersebut pada repo/artefak publik.
3. Jalankan [bridge](../tools/gpt-production/prepare_shinko_tempa.py) untuk validasi dua hash dan ekstraksi GLB. Dengan Tempa/numpy/scipy yang tersedia, gunakan `--bake` untuk menjalankan **realisme_glb.py kanonis**. Folder baru di luar checkout; tidak menulis ulang paket sumber.

```sh
python3 tools/gpt-production/prepare_shinko_tempa.py --source /private/shinko-r04.json --workspace /private/shinko-tempa-candidate --bake
```

4. QA struktural bridge hanya memeriksa binary lama, accessor, node, transform, material, animasi dan penambahan AUX. Periksa `receipt.json` dan laporan Tempa. Integrator menyiapkan adapter TempaMaterial dalam runtime yang sama, memelihara metadata/ID serta penambahan runtime; jangan menyisipkan viewer/lab kedua atau membuat salinan payload publik. Perubahan shader r128 perlu uji WebGL, CPU fallback dan akses. Tidak mengganti sourceManifest atau payload aktif sebelum hasil dibandingkan dan lolos QA.
5. QA independen membandingkan render sebelum/sesudah dengan kamera/pose/viewport/exposure sama, enam sudut dan potongan, cek brightness p95/clipped pixels, material, AO, rongga, detail motor/packing/pipa, gerak/rute dan 6 langkah tur awal/tengah/akhir pada desktop dan HP. Simpan bukti, hash, status, temuan dan identitas agen. Jika tidak dapat melihat frame, UNVERIFIED. Jangan menyebut model baru tersedia di Alur sampai benar-benar terintegrasi dan diuji.

## Status saat penugasan

- Paket sumber dan hash: metadata storage terverifikasi terhadap manifest.
- Bridge dan pengujian kontrak: disiapkan untuk sumber aktif, tidak memublikasikan model.
- Eksekusi Tempa pada GLB privat, pengumpulan bukti OEM, agen produksi nyata dan QA visual independen: **BELUM DILAKUKAN**.
- Tidak ada perubahan viewer, katalog, akses, database, atau model yang sudah direview. Jangan menandai `finish(review)` hanya dari brief atau tes sintetis.

## Draf yang dapat diperiksa — material interaktif

Di viewer pemilik Shinko yang sama, pustaka kanonis `tempa-material.js` dan preset dipakai sebagai perlakuan permukaan WebGL. Tombol **Tempa · draf / Material asli** di strip instrumen menukar material pada mesh yang sama, tanpa mengganti GLB, pose, komponen, jam simulasi atau data tur. Warna dan metalness sumber dipertahankan; permukaan tidak bertekstur mendapat variasi mikro, roughness dan pantulan yang lebih terkontrol. Material bertekstur/transparan/khusus dilewatkan, termasuk kemungkinan dial dan label. Eksposur kandidat 0.70 dibanding 0.76 asli; lampu dan kamera tetap. Atribut AUX netral bukan AO bake. Tidak menyatakan fitur Tempa SDF, AO offline, geometri baru atau validasi OEM sudah selesai. Renderer CPU memakai material asli; jika shader WebGL gagal, otomatis kembali ke material asli. Kandidat dimuat hanya pada Shinko owner preview, bukan katalog/pelanggan dan bukan mesin lain. Uji kontrak menggunakan three r128 dan shader asli; bukan bukti render aktual. QA independen tetap UNVERIFIED, bridge bake offline tetap menunggu GLB privat di worker yang sah. Tidak ada database atau perubahan akses/hosting.

## Alternatif ketika Blender/worker atau transfer privat terhalang

Tambahkan modul Tempa `contact-ao.js` ke pustaka kanonis, dipakai di browser pemilik Shinko setelah checksum sumber lulus. Estimasi AO kontak memanfaatkan titik vertex/centroid dari mesh terpasang dan jarak permukaan pada dua offset normal. Mengisi kanal AO dari AUX netral saja; tidak mengubah vertex/index, jalur, node, animasi, jam atau data OEM. Mesh dengan geometry sharing, atribut AUX yang bukan milik kandidat, skin/morph atau di luar anggaran dikecualikan. Grid berbatas 12 sampel/sel; desktop maksimum 24.000 sampel/36.000 vertex, HP/CPU 12.000/16.000, irisan kerja 4 ms hanya saat berhenti, terpasang, non-X-ray dan tanpa tur. Anggaran CPU 1.6/0.9 detik, hasil parsial dicatat; tidak mengulang bake setiap frame. Statistik coverage/status via __omTempaPreview. CPU renderer memakai AO intensitas ringan, bukan shader WebGL. Material asli tetap dapat dipilih; bila shader gagal kembali ke asli. Shroud reveal memakai AUX yang sama sesuai indeks vertex.

Uji sintetis tiga kasus (dua bidang dekat, dua bidang jauh, shared geometry) terhadap Three r128 lulus pada evaluasi logika; bukan uji GPU, model Shinko aktual atau QA independen. Ini alternatif preview tanpa transfer, bukan hasil bake realisme_glb.py penuh. Untuk bake penuh gunakan bridge privat yang sudah tersedia dan worker sah; tidak menambah website, RLS, API, penyimpanan, atau layanan berbayar.
