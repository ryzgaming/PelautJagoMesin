# Jebakan yang sudah ditemui (dan perbaikannya)

Baca sebelum mengubah Tempa atau membuat mesin baru. Setiap butir pernah terjadi pada contoh pompa.

## Bentuk dan bake

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| Busur gelap di lantai | gasket/ring hasil `revolve` dipusatkan di y = 0, lupa digeser ke sumbu | `.translate(0, HS, 0)` |
| Siku pipa bersegi, bed/pelindung bergaris | `h` terlalu kasar, target terlalu kecil | `h` lebih halus, target naik, AO diratakan 3× |
| Pipa tampak keriput | bump/kotoran berlebihan pada cat pipa | turunkan `bump`, `grime`; pipa dicat (`cat_pipa`) |
| Bercak hitam di permukaan rata | stand-in `AO_EXTRA` menembus permukaan | perbaiki posisi stand-in, bake ulang |
| Fillet hilang setelah simplifikasi | tanpa proyeksi ke permukaan | pertahankan 2 iterasi proyeksi (batas 0,6h) |
| Bagian dalam potongan gelap | AO varian potong memakai adegan utuh | adegan AO potongan harus ikut terpotong (sudah di `scene_fn`) |

## Viewer

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| Layar muat tidak pernah hilang | CSS `display:grid` mengalahkan atribut `hidden` | `[hidden]{display:none!important}` |
| Warna merah potongan luntur ke segitiga besar | zona potong hanya dari interpolasi vertex | deteksi per fragmen di shader (`uCutOn`, jarak ke bidang + normal) |
| Ring/baut terbalik, mur tumpang tindih ring | arah `rotateZ` salah, offset tidak dihitung | geometri sepanjang +Y, arah lewat `placeMatrix`, cek offset tebal ring |
| Muka manometer menghadap ke dalam | profil `revolve` sisi salah | profil x positif + `rotation.y = π/2` |
| Stiker panah membelakangi kamera | rotasi tambahan | hapus rotasi z |
| Bayangan kontak tidak tampak | `alphaMap` membaca kanal hijau | `map` + `transparent` saja |
| Cakrawala lantai terlihat | latar polos tanpa kabut | bola langit + kabut warna sama |
| Baut melayang di depan potongan | instance di sisi yang dibuang tetap tampil | sembunyikan instance dengan `n·p + w < −4 mm` |
| Bayangan tidak ikut berubah | `shadowMap.autoUpdate = false` | panggil `shadowDirty()` saat urai/mode/geometri berubah |

## Versi three.js

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| Cat pucat di r128 | r128 tidak mengonversi hex sRGB | `TempaMaterial.warna()` |
| Langit/latar hitam di r128 | warna kabut ikut dilinierkan, padahal kabut dicampur setelah encoding | warna kabut/latar `new THREE.Color(hex)` apa adanya |
| Shader gagal kompilasi di r128 | `geometryNormal`/`material.roughness` tidak ada | deteksi dialek dari `ShaderChunk` |
| Clearcoat salah deteksi | `USE_CLEARCOATMAP` juga mengandung `USE_CLEARCOAT` | cocokkan baris `#ifdef USE_CLEARCOAT` persis |
| `dFdx` gagal di WebGL1 | butuh ekstensi derivatives | `material.extensions = { derivatives: true }` |
| Peringatan `THREE.Clock` di three baru | Clock usang | pakai `THREE.Timer` bila ada |
| Panggung Tempa menolak jalan di produksi ("membutuhkan WebGL dan preset") | `renderer.isWebGLRenderer` tidak ada di r128, hanya di three baru | kenali renderer WebGL dari `shadowMap` + `capabilities` dan `isSoftware!==true` |
| Atribut aux hilang dari GLB | GLTFLoader menurunkan huruf `_AUX` → `_aux` | `TempaMaterial.create(…, { aux: '_aux' })` atau ganti nama atribut |
| `three.module.min.js` / UMD tidak ada di CDN | r160+ tanpa UMD; r171+ memecah `three.core.js` | ES module + import map (`?three=esm@<versi>`) |

## Revisi

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| GLB sumber 133 byte, "bukan GLB" | pointer Git LFS belum diunduh | `git lfs pull --include="<path>"` |
| `tempa.py baru/impor` menolak paket | paket `produksi/<mesin>-rNN` lama adalah arsip beku | buat paket revisi baru (mis. `-r07`) |
| Bake `--hanya` menghapus bagian lain | (versi lama Tempa) paket ditimpa sebagian | sekarang digabung ke paket lama; GLB tetap dari bake penuh |
| Turunan membawa klaim katalog mesin asal | teks/penanda `k: true` ikut tersalin | `--dari` mereset `k` ke false + peringatan di docstring; periksa ulang bukti |
| Revisi GLB tampak hampir sama | cat asli sangat gelap/seragam | aturan `peta` (preset cat dari foto seri), naikkan `grime`/`mottle`; nilai di render banding |
| Mesin besar terpotong kabut/bayangan | rig cahaya dibuat untuk pompa ±1 m | lab menskalakan otomatis bila `views` tidak diisi atau model impor |

## Alat dan lingkungan

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| Data tidak termuat saat membuka HTML langsung | `fetch` diblokir di `file://` | buka lewat `tempa.py` |
| Artefak claude.ai menolak `.bin` | jenis berkas tidak diizinkan | paket JSON (zlib + base64) + `DecompressionStream`; fflate sebagai cadangan |
| Proses di Windows memunculkan jendela hitam | subprocess biasa di bawah `pythonw` | `CREATE_NO_WINDOW`; server tidak menulis ke stdout/stderr |
| `pip install --user` ditolak di Linux | Python sistem PEP 668 | pakai venv |
| WebGL kosong di QA headless | tanpa GPU | `--enable-unsafe-swiftshader` (+ `--use-angle=swiftshader` / `tempa.py cek --cpu`) |
| Situs lain bisa membaca server lokal | DNS rebinding / CSRF | server hanya 127.0.0.1, menolak Host asing, API wajib token |
