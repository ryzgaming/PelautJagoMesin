# Pembentuk data material MAN

Folder publik ini hanya berisi kode produksi dan petunjuk. Foto, GLB, paket material, payload review, dan lab privat tidak disertakan. Material ditampilkan melalui runtime bersama Alur; pembentuk ini tidak membuat viewer atau mengubah katalog.

## Masukan privat

Python 3 dengan `numpy` dan `Pillow` diperlukan. Berikan tiga lokasi secara eksplisit:

- `--workdir`: job produksi berizin, dengan `doc/photos/evidence-foto.json`, `doc/photos/P20.jpg`, `model/patches/{exterior,internal,flow}/` dan `package/model/manifest.json`.
- `--repo`: checkout repo yang memuat `.agents/skills/tempa/references/preset-material.json`.
- `--baseline`: GLB sumber historis yang boleh diakses operator.

`manifest.json` harus menyediakan `materialOverrides`, dan setiap patch memuat GLB yang tercatat pada skrip. Sumber dibaca tanpa modifikasi. URL/hash foto dan sampel warna diambil dari bukti privat saat eksekusi, bukan disalin ke folder publik ini.

## Perintah

Sesuaikan lokasi di komputer pelaksana. Untuk memeriksa konsistensi tanpa menulis keluaran:

```bash
python3 produksi/man-l2330h-r02/agensi/produksi/tempa/build_material_spec.py \
  --workdir /lokasi/privat/job-man \
  --repo /lokasi/PelautJagoMesin \
  --baseline /lokasi/privat/baseline.glb \
  --look-config produksi/man-l2330h-r02/agensi/produksi/tempa/realism-look.json \
  --check
```

Tanpa `--check`, hasil ditulis ke `<workdir>/agensi/produksi/tempa/man-materials.json`. Tempatkan workdir pada penyimpanan privat. Jangan menambahkan JSON hasil, foto atau GLB tersebut ke commit publik. Skrip mencetak SHA-256 hasil dan keluar dengan kode nonnol jika masukan tidak tersedia atau hasil pemeriksaan berbeda.

Untuk membandingkan perbaikan tampilan tanpa menimpa kandidat yang sedang direview,
tambahkan `--look-config` yang menunjuk `realism-look.json` di folder ini,
`--exterior-glb`, `--internal-glb` dan/atau `--flow-glb` yang menunjuk GLB kandidat privat,
dan `--output` ke berkas JSON privat baru. Ketiga override hanya membaca
masukan alternatif; direktori model kanonis tidak diubah. `--check` juga dapat memeriksa output alternatif tersebut.
Tanpa opsi kandidat ini, recipe material lama tetap berlaku.

Konfigurasi look adalah parameter buatan tim, bukan foto atau model privat.
SHA byte JSON-nya `cc5eff44c23fdcaca1e7cb352b897cc367262431cbc2fe711e3e254d4af4a58f`.
Capture memakai hash serialisasi objek JSON tanpa indentasi; kedua representasi
telah diperiksa berisi parameter sama. Hanya tiga preset dan dua kelompok node
yang diubah; material lainnya mempertahankan intensitas lingkungan awal 0,95.
Stage memakai pustaka Tempa yang sama, dengan sumber cahaya dan bayangan geometri;
tidak menambahkan bake AO atau menyembunyikan cacat bentuk. Perbandingan dua sudut
dinilai sebagai peningkatan terbatas, bukan bukti realisme seluruh mesin.

Jika GLB kandidat memuat panel kontrol dan tutup silencer baru, pembentuk menambah
aturan khusus ID untuk kaca display gelap, tombol stop merah, cincin kuning,
karet, serta logam satin. Warna linear dari sumber authoring dipertahankan;
fungsi display/sakelar mengikuti D01 halaman 383–385 dan bentuk tutup mengikuti
foto TCR. Warna, finish dan susunan tetap estimasi, bukan spesifikasi OEM.
Display tidak diberi angka atau indikator menyala yang dibuat-buat. Aturan hanya
ditambahkan untuk ID yang benar-benar ada pada aset masukan. Gunakan **kedua**
GLB gabungan final melalui `--exterior-glb` dan `--internal-glb`, termasuk kepala
silinder/HT terbaru, agar checksum dan daftar material tidak mengacu patch lama.
Sertakan `--flow-glb` untuk patch perpipaan HT gabungan. Sebanyak 85 ID HT pada
kandidat yang diperiksa terdiri dari 40 bagian cat pipa, 10 seal elastomer dan
35 perangkat logam. Material sumber bernama `Estimated exhaust insulation`
ternyata dipakai ulang pada union, baut/mur dan elemen thermostat HT; pembentuk
mengoreksi hanya ID HT tersebut menjadi logam satin. Insulasi exhaust di luar
daftar itu tetap utuh. Nama material HT baru yang belum dipetakan menyebabkan
error agar tidak mendapat finish generik secara diam-diam.

Pilihan antialias berada pada manifest/runtime, bukan material: kandidat MAN
dapat memakai `renderer: {"antialias": "supersample"}`. Runtime bersama memakai
canvas yang sama tanpa MSAA, merender pada kepadatan 2× lalu menurunkannya ke
ukuran tampilan, dengan batas 3,6 juta piksel yang mengalahkan target 2× pada
viewport besar. Resize memperbarui ukuran dan kepadatan sekaligus. Ini perbaikan
artefak sampel render yang dibuktikan pada SwiftShader; bukan perubahan geometri
atau janji FPS pada HP fisik. Mesin lain dan MAN tanpa opsi ini tetap memakai
pengaturan renderer sebelumnya.

## Batas penilaian

Data mencakup aturan material menurut aset/nama material, preset, checksum GLB dan provenance warna. Sampel foto keluarga L23/30H tetap estimasi visual; bukan kode cat OEM atau bukti varian Mk3. Pembentuk tidak mengubah geometri, tidak melakukan bake AO, tidak menjalankan render, dan tidak meluluskan QA. Setelah geometri berubah, bangun ulang data di workdir privat dan jalankan QA pada preview kanonis Alur.

Checkpoint historis 3 Desember 2026 sebelum delta realisme: `--check` tanpa look cocok dengan JSON kandidat yang sudah ada, SHA-256 `b2f2de9be2b4264f23c18ef56ee2112cbe3ec05b5d1e255615197484a43d23a7`, tanpa menulis ulang JSON. Hash `4280fbbf…` adalah snapshot sebelum koreksi clamp. Ini bukti reproduksi data material, bukan bukti kelulusan visual. Bangun ulang setelah geometri kandidat dibekukan agar checksum GLB dalam data material tidak tertinggal.

Kandidat gabungan exterior `756e43b3…` dan internal `4689e3a5…` memakai
material `9a776e906bbdecbd9491d23442ea0cfab6308db68086c98e42e90d2b9bfcae05`.
Untuk mereproduksinya, pakai `--look-config` seperti contoh di atas. Opsi
`--check` tanpa look menguji recipe lama sehingga memang tidak cocok dengan
JSON aktif setelah pergantian recipe; jangan menimpa hasil aktif untuk
membuat pemeriksaan lama seolah lulus.
