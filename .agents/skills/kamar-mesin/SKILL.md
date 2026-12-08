---
name: kamar-mesin
description: Dunia kamar mesin (open world) Orang Mesin — menempatkan mesin-mesin di tata letak kamar mesin, merutekan perpipaan antarmesin per sistem (air laut, air tawar, minyak lumas, udara start, menyusul bahan bakar dan gas buang), menelusuri jalur dengan tur, dan menukar isi slot mesin. Pakai saat membuat/merevisi kamar mesin, menambah sistem pipa, atau menyiapkan mesin baru agar bisa dipasang di kamar mesin (kartu sambungan). Jangan dipakai untuk memodelkan bentuk mesin (tempa / orang-mesin-3d-presisi) atau mendesain efek aliran (animasi-aliran-mesin).
---

# Kamar mesin — dunia, slot, dan perpipaan

Tujuan pemilik: semua mesin Orang Mesin berada di dalam satu kamar mesin yang nyata, perpipaannya tertata,
setiap jalur jelas arahnya dan melewati mesin bantu apa saja (contoh: sea chest → saringan → pompa → LO cooler
→ JW cooler → overboard), dan isi slot bisa ditukar (mis. mesin induk A → B) tanpa menggambar ulang pipa.
Jangka panjang: kapal utuh. Sekarang: kamar mesin + perpipaan. Baca [arah dan fase](../../../docs/kamar-mesin/README.md).

## Struktur empat lapis (sama dengan dokumen galangan)

| Lapis | Berkas | Isi |
|---|---|---|
| Diagram sistem (P&ID) | `model/sistem/<id>.json` | link port → port (arah aliran), DN, katup, kolektor, langkah tur |
| Tata letak (GA) | `model/ga.json` | lambung, gading, lantai/flat, lajur pipa, titik kapal (sea chest, overboard, tangki DB), kolektor, **slot** |
| Kartu sambungan | `model/kartu/<id>.json` | kotak, bentuk, **port** (posisi lokal flens, normal satu sumbu, DN), peran slot |
| Rute 3D | `model/rute.json` (hasil) | garis tengah pipa ortogonal + belokan, katup, panjang; dihasilkan router, jangan disunting tangan |

Isi slot dipilih di `model/konfigurasi/<nama>.json`. Kandidat tukar = kartu yang `peran`-nya cocok dengan peran slot.
Menukar isi slot hanya mengubah kartu; router menghitung ulang spool penghubung, kolektor dan pipa utama tetap.
Format lengkap: [references/format-data.md](references/format-data.md).

## Alat

| Alat | Fungsi |
|---|---|
| `scripts/rute.js` | Router (Node + browser): `dunia()` merakit, `rutekan()` merutekan, `aliran()` payload OrangMesinFlow |
| `scripts/bangun.mjs` | Validasi data + rute + tulis `model/rute.json` dan `agensi/qa/r01/rute-laporan.json`. `--cek` tanpa menulis |
| `scripts/dunia.js` | Runtime 3D three.js r128: ruang, peralatan, pipa, aliran, label, tur sudut otomatis, tukar slot. Tampilan bawaan **POV** (berdiri setinggi mata, menoleh dengan geser, berjalan dengan joystick/WASD, tidak menembus mesin/pipa, naik-turun flat lewat tangga, tur berjalan ke titik berdiri terbaik); ikhtisar dari atas lewat menu Sudut. Panggung terbuka tanpa dinding (`ruang: 'tertutup'` untuk lambung). Semua permukaan memakai `TempaMaterial` (preset `tempa/references/preset-material.json`) dengan AO voxel yang dipanggang di browser, bayangan jatuh, tepi membulat dan baut flens |
| `scripts/lod_dunia.py` | Paket Tempa → LOD dunia (mesh `_cut` dibuang, AO/zona/normal dari vertex terdekat) |
| `scripts/rekam.py` | Bukti render: 6 sudut + sistem + X-ray + tur + tukar slot, desktop dan HP, lembar kontak, laporan konsol |
| `scripts/bundel.mjs` | Alat diagnosis lokal historis; jangan jadikan website atau jalur review tayang kedua. Gunakan kemasan privat di bawah untuk Alur |

UI kontrol ada di paket (`produksi/kamar-mesin-r01/ui-workspace/`), bukan di skill. Paket tidak menyalin pustaka;
`runtime/manifest.json` menunjuk three.js situs, Tempa, aliran, dan router ini.

## Kandidat privat di Alur

Untuk revisi integrasi 4 Desember 2026, baca `produksi/kamar-mesin-r01/agensi/qa/integration-20261204/STATUS.md` dan provenance sumber PR #76. Pertahankan model, GA, kartu dan label pada snapshot; jangan menaikkan bentuk perwakilan menjadi OEM terverifikasi. Zona `model/zona/fwg.json` tidak ada pada snapshot.

Kemas dengan `node scripts/build-room-review.mjs --out <folder-privat-di-luar-repo>`. Payload `orangmesin-room-native@1` memuat DOM/CSS native, dependensi berurutan dan data; ID API `kamar-mesin-review`, ID artefak `kamar-mesin-r01`. Simpan payload dan blob terkompresi di penyimpanan privat. Boot mode kamar sebelum renderer mesin individual di runtime kanonis, lalu hentikan jalur boot mesin agar tidak ada renderer kedua. Status pemeriksaan fixture, integrasi Alur, QA independen, keputusan pemilik dan publikasi harus tetap terpisah.

```bash
node .agents/skills/kamar-mesin/scripts/bangun.mjs                 # validasi + rute (exit 2 bila bentrok/putus/data salah)
python3 .agents/skills/kamar-mesin/scripts/rekam.py                # render bukti ke agensi/qa/r01/render
# lihat di browser: sajikan root repo lalu buka produksi/kamar-mesin-r01/ui-workspace/index.html
```

## Alur kerja

**Memasang mesin baru di kamar mesin** (mesin dibuat di Codex/Tempa/Blender seperti biasa):
1. Buat kartu `model/kartu/<id>.json`: `peran` sesuai slot, `kotak` lokal (asal = tengah tapak di permukaan dudukan,
   +x sumbu mesin, +y atas), `port` dengan ID yang sama seperti di [daftar mesin](../../../docs/kamar-mesin/DAFTAR-MESIN.md).
   Posisi port = pusat lubang flens; `basis` jujur (`MANUAL`, `GAMBAR`, `MODEL_TEMPA`, `ESTIMASI`).
2. Model: `bentuk.jenis: "tempa-lod"` + `aset` hasil `lod_dunia.py`, atau bentuk prosedural sementara.
3. Daftarkan kartu di `runtime/manifest.json`, isi slot di konfigurasi bila menjadi bawaan, jalankan `bangun.mjs`.
4. Jalankan `rekam.py`, buka lembar kontak, nilai. Status QA independen tetap UNVERIFIED sampai `qa_visual_viewer` menilai.

**Menambah sistem**: tulis `model/sistem/<id>.json` (link berurutan searah aliran, kolektor di GA bila ada cabang),
tambahkan ke konfigurasi, jalankan `bangun.mjs`. Label tur maksimal 12 kata / 84 karakter (BAHASA-MARITIM);
`spesialis_jalur_fluida` memeriksa topologi dan urutan peralatan, `spesialis_bahasa_maritim` memeriksa kalimat.

**Bila router melapor bentrok**: geser slot/kolektor di GA, tambah lajur, atau ubah sisi tap. Jangan menyembunyikan
status `bentrok`/`putus`; viewer menampilkannya apa adanya.

## Aturan

- Tata letak R01 **representatif**, bukan kapal tertentu. Jangan menyebut ukuran, urutan peralatan atau rute sebagai
  data resmi. Ganti dengan GA/diagram pipa kapal nyata bila ada, catat sumber di `agensi/referensi/SUMBER.md`.
- Semua rute `geometry_basis: ESTIMATED` → pita aliran tampil putus-putus (aturan animasi-aliran-mesin). Jangan diubah.
- Efek aliran memakai `OrangMesinFlow` + `gaya-efek.json` apa adanya; jangan mendesain efek sendiri.
- Satu website, satu runtime, free tier. Dunia kamar mesin adalah data + pustaka ini; jangan membuat situs/viewer kedua,
  jangan menyalin GLB/pustaka ke paket. Model premium tidak dimuat ke dunia publik sebelum akses server siap.
- Model 3D mesin tetap dibuat lewat jalur masing-masing (multi-agen, QA independen). Kamar mesin tidak menggantikan
  workspace mesin; ketuk mesin = info, detail komponen tetap di workspace mesin.
- Integrasi ke Alur (Mesin → Preview atau tab baru) adalah pekerjaan terpisah yang butuh perubahan runtime tunggal dan QA.
