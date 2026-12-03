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
  --check
```

Tanpa `--check`, hasil ditulis ke `<workdir>/agensi/produksi/tempa/man-materials.json`. Tempatkan workdir pada penyimpanan privat. Jangan menambahkan JSON hasil, foto atau GLB tersebut ke commit publik. Skrip mencetak SHA-256 hasil dan keluar dengan kode nonnol jika masukan tidak tersedia atau hasil pemeriksaan berbeda.

## Batas penilaian

Data mencakup aturan material menurut aset/nama material, preset, checksum GLB dan provenance warna. Sampel foto keluarga L23/30H tetap estimasi visual; bukan kode cat OEM atau bukti varian Mk3. Pembentuk tidak mengubah geometri, tidak melakukan bake AO, tidak menjalankan render, dan tidak meluluskan QA. Setelah geometri berubah, bangun ulang data di workdir privat dan jalankan QA pada preview kanonis Alur.

Pemeriksaan 3 Desember 2026: `--check` cocok dengan JSON kandidat yang sudah ada, SHA-256 `4280fbbfd42f3bbe79fd33b76500d53ea7e2b25238ee7fe875fabbab225c62db`, tanpa menulis ulang JSON. Ini bukti reproduksi data material, bukan bukti kelulusan visual.
