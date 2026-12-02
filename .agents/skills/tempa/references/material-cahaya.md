# Material dan cahaya Tempa

Nilai ada di `preset-material.json` (satu sumber untuk GLB dan viewer). Dokumen ini menjelaskan arti
setiap nilai, cara memilihnya, dan cara menyalakan adegan supaya cat, besi cor, dan logam terbaca benar.

## 1. Isi preset

| Kunci | Arti | Kisaran wajar |
|---|---|---|
| `warna` | warna dasar sRGB hex; cat diambil dari foto produk seri itu | — |
| `rough`, `metal` | kekasaran dan logam PBR dasar | cat 0,32–0,45 / logam 0 |
| `cc`, `ccr` | lapisan bening (hanya di zona cat) dan kekasarannya | cat enamel 0,2–0,35 |
| `grime` | kekuatan kotoran/oli di daerah AO gelap | bersih 0–0,15, mesin kerja 0,3–0,6 |
| `bump` | kekuatan bump noise halus | cat 0,12–0,2, cor kasar 0,4–0,8 |
| `mottle` | variasi warna lebar (bintik cat) | 0,02–0,08 |
| `rvar` | variasi kekasaran | 0,15–0,3 |
| `spangle` | pola kristal galvanis | baja seng 0,15 |
| `raw`, `mach`, `cut` | warna zona besi cor kasar / logam mesin / muka potong (bawaan di `zona_bawaan`) | — |

Preset yang tersedia: cat mesin/motor/bed/pelindung/pipa/baut/merah, perunggu, kuningan, baja seng,
baja tahan karat, baja poros, sleeve SUS304, baja seal, baja bantalan, baja gelap, sumbat, rumah
manometer, karet, karbon, keramik, gasket, plastik kipas. Jangan menimpa preset yang dipakai mesin lain;
tambahkan preset baru (atau `PRESET_TAMBAHAN` di berkas mesin) untuk warna seri lain.

## 2. Cara shader menyusun permukaan

`aux = [ao, kasar, mesin, potong]` per vertex. Di fragment shader:

- `wCut` dari jarak fragmen ke bidang potong (< 1,6 mm) dan arah normal; `wMach`, `wRaw` dari aux;
  `wPaint` = sisanya. Muka potong dihitung per fragmen agar tidak luntur di segitiga besar.
- Cat: warna × mottle, dicampur ke cokelat-oli menurut `grime × smoothstep(1 − ao)` × noise bercak;
  kekasaran bervariasi + kotoran menambah kasar; clearcoat dikalikan `wPaint` (logam mesin tidak berkilap
  plastik).
- Besi cor kasar: warna `raw` × noise, kekasaran 0,74–0,90, metalness 0,35, bump 1,5×.
- Logam mesin: warna `mach`, kekasaran 0,24–0,36, metalness 1.
- AO menggelapkan cahaya tidak langsung dan memakai `computeSpecularOcclusion` untuk pantulan, sehingga
  celah tidak "bercahaya" oleh environment map.
- Kualitas `hemat` (HP): define `LOWQ` mematikan bump dan noise halus, clearcoat 0, paket lite.

## 3. Rig cahaya kamar mesin (lab)

| Unsur | Nilai | Alasan |
|---|---|---|
| Environment | ruangan 11×4,6×11 m, dinding #343a40, 12 lampu tabung terang ×11, panel hangat & sejuk, pilar gelap → PMREM | pantulan memanjang khas lampu tabung di cat dan logam |
| Matahari | #fff3e6, 2,3, dari depan-kiri-atas, bayangan 2048 (hemat 1024), bias −0,0004, normalBias 0,012 | bentuk terbaca, bayangan kaki di lantai |
| Isi | #cfe0ff, 0,35 dari belakang-kanan | sisi gelap tidak hitam mati |
| Lantai | pelat berlian (normal map dibuat dari pola lentil), metalness 0,6, kekasaran bervariasi + bayangan kontak lembut | konteks kamar mesin, skala terbaca |
| Latar + kabut | #15191c, kabut 2,6–6,2 m, bola langit warna sama | cakrawala lantai hilang, fokus ke mesin |

## 4. Perbedaan versi three.js (penting)

| Hal | r128 (runtime repo) | r152+ |
|---|---|---|
| Keluaran | `outputEncoding = sRGBEncoding` | `outputColorSpace = SRGBColorSpace` |
| Lampu | `physicallyCorrectLights = true` | fisik selalu |
| Tone mapping | ACES, eksposur 1,0 | AgX, eksposur 1,2 |
| Warna hex | **tidak** dikonversi → `TempaMaterial.warna()` mengonversi sRGB→linear | dikonversi otomatis |
| Warna kabut/latar | dipakai apa adanya (sRGB) | dikonversi otomatis; jangan dilinierkan manual |
| Intensitas env | `envMapIntensity` per material | `scene.environmentIntensity` |
| Chunk shader | `geometry.normal`, `material.specularRoughness`, `#ifdef CLEARCOAT` | `geometryNormal`, `material.roughness`, `#ifdef USE_CLEARCOAT` |

`TempaMaterial` mendeteksi semua ini dari `THREE.ShaderChunk`; lab sudah diuji di r128 repo dan r187.

## 5. Mengambil warna cat dari foto

1. Pakai foto produk seri yang sama (bukan render pabrik atau mesin lain), cahaya merata.
2. Ambil petak nada tengah yang datar: hindari kilap, bayangan, kotoran, dan tepi.
3. Rata-ratakan beberapa petak dari beberapa foto; catat white balance yang mencurigakan.
4. Simpan hex sRGB di preset dan tulis sumbernya (nama berkas/URL foto) di docstring mesin dengan
   label "estimasi visual dari foto".
5. Periksa di lab dengan kamera sudut foto yang sama; sesuaikan hanya bila QA melihat selisih jelas.

## 6. Kinerja

- Render sesuai permintaan: gambar hanya saat kamera/animasi bergerak; bayangan `autoUpdate = false`
  dan diperbarui saat urai/mode berubah.
- Pengatur DPR: diam 2 (hemat 1,5), saat gerak 1,25/1,0 dikali skala adaptif 0,45–1 dari waktu frame.
- HP: paket lite (0,55× segitiga), `LOWQ`, bayangan 1024. Paket penuh dimuat di latar bila diminta.
- Bagian yang tertutup rapat di rakitan (impeller) disembunyikan di mode Rakitan.
