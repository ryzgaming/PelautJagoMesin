# Status QA — MAN L23/30H Mk3 R02

Diperbarui 3 Desember 2026 oleh pemeriksa independen `/root/man_final_qa`.

**DRAF review, belum READY dan belum lulus penuh. Katalog aktif tidak diganti.** Pemilik boleh meninjau draf dengan batas yang dinyatakan di bawah; persetujuan publikasi/jual tetap terpisah. Agen pembuat bukan pemeriksa independen, dan jumlah agen/bagian bukan bukti kelengkapan OEM.

## Geometri beku

| Aset | SHA-256 |
|---|---|
| Baseline historis | `98f39b187b2d454a6de109929783fd5fb937b2be6b8b8ca4b14180023348424c` |
| Patch eksterior | `faec962dddac796fc9aacaa8f51ee734a741bb69f43459ceb223a87081f63e36` |
| Patch internal | `afcea78a433e571c1bae6f4965f82ee0d5c27f75c5a88f3c3631d802ceae5da3` |
| Patch carrier aliran | `102f8e80e93b7780c23ba2786e1d23b6e9c3111ca25b272198123c867a701dd3` |

Keempat GLB diimpor ulang ke Blender: **914 mesh dapat dipilih, 378.627 segitiga**. Ini jumlah geometri, bukan 914 komponen OEM yang terbukti lengkap. Enam render netral dibandingkan dengan baseline historis pada kamera/cahaya sama. Baseline historis belum dibuktikan identik dengan aset premium aktif.

## Pemeriksaan yang lulus pada lingkup terbatas

- M10: 15 titik yang sebelumnya berubah diperiksa ulang dengan jarak point–triangle float64; deviasi maksimum sekitar 0,358 µm, di bawah ambang asli 10 µm.
- Perbaikan 24 clamp hanya mengubah transform node. BIN, node nonclamp, M10 dan port tetap identik. Penetrasi/gap lama hilang; sisa kontak numerik maksimum sekitar 0,348 µm dalam ambang 1 µm. Bercak hitam/putih pada skala kecil berasal dari kontras material metal; kontrol matte/closeup menunjukkan bentuk bintang utuh. Finish OEM belum diketahui, preset dipertahankan.
- Internal final mengubah enam head dan enam body pompa; 428 mesh lain tetap identik. Dari 24 pasangan fuel yang diuji, 18 tanpa irisan Boolean; enam spring-seat menyisakan satu ULP float32 pada bidang duduk, bukan penetrasi lama 5 mm. Sisa ini dilaporkan, bukan disebut nol atau toleransi manufaktur.
- Oil gear: 61 pose sampel dalam 0–30° tidak beririsan pada bind phase yang dipertahankan. Enam gasket/stud tidak beririsan pada geometri yang sama. Ini bukan audit kontak kontinu seluruh mesin.
- Carrier head: 960 sampel tidak berada dalam material atau melanggar radius pita; margin minimum sekitar 2,804 mm. Bukan bukti semua jalur/pose valve.
- Master patch Blender vs GLB internal: 440 himpunan posisi vertex dunia sama pada pembulatan 1e−7 m. Ini master patch, bukan master seluruh mesin; generator rebuild tidak dijanjikan byte-identik dengan export final.
- Fixture canonical memakai pemuatan checksum/dekompresi di host dan iframe sandbox. Desktop 1280×800, portrait 390×844 dan landscape 844×390 diuji dengan WebGL2 SwiftShader. Injektor 12 bagian dan fuel pump 21 bagian dapat dieksplor; Start/interlock, jeda/lanjut/stop, X-ray, urai/kembali dan template diuji. Marker landscape yang dahulu saling menutup sudah berhasil diklik ulang pada loader `09ef50db…`.
- Audio sintetis diuji dari gesture Start dan sinyal analyser: aktif saat operasi, senyap setelah jeda/mute/stop. Tidak ada klaim penilaian mendengar atau speaker HP fisik. Strip dua sudut menunjukkan crank/rod/piston bergerak terkait; tidak membuktikan semua poros dan dinamika OEM.

## Tur: masih diperbaiki, belum PASS

48 frame desktop (16 langkah × awal/tengah/akhir) telah dibuka oleh QA. Kegagalan nyata ditemukan pada starter (langkah 1/2 terhalang frame), exhaust transfer (10 terlalu jauh), LO pump (12 edge-on sehingga pasangan gear tidak terbaca), dan thermostat (13 tertutup cooler tubes). Detail mist catcher (5) dan HT impeller (15) belum cukup jelas untuk pengesahan edukasi penuh.

Koreksi terbatas sedang diintegrasikan: klasifikasi X-ray outer frame, kamera rute lokal, sudut muka gear, pandangan bawah thermostat, serta fit awal portrait. Kandidat sudut gear dan thermostat lebih jelas pada gambar yang diperiksa, tetapi **bukan pengganti pengujian final semua langkah pada desktop/HP**. Jangan menghapus mesh atau mengubah nama target agar suatu skor kamera lulus. Hasil final akan memperbarui bagian ini.

## Batas sumber dan sistem

- Identitas serial/arrangement tidak tersedia. Basis kerja adalah enam silinder L23/30H Mk3 750 rpm dengan cooling System 1.
- Lima original foto keluarga mesin/servis dibuka ulang. Hanya satu foto sisi mesin cukup lengkap; lainnya bare block, head dilepas, gear train terbuka atau rocker terbuka. Tidak sah menjadikannya empat sudut mesin terpasang yang cocok dengan Mk3. Foto nyata enam arah exact unit, skala/datum kamera dan part number masih belum tersedia. Render promosi resmi bukan foto nyata.
- Full terminal BOM, semua sambungan FO/LO/HT/start-air, seluruh gerak nonrigid dan audit swept collision semua pasangan belum selesai. Jalur visual yang tersedia adalah subset, bukan simulasi fluida/tekanan/pembakaran rekayasa.
- Akurasi bentuk/dimensi yang tak bersumber tetap ESTIMATED/ILLUSTRATIVE. Jangan memakai kandidat untuk fabrikasi atau menyebut keseluruhan mekanisme OEM terverifikasi.
- Autentikasi dan pemuatan draf di website produksi masih lingkup verifikasi koordinator. Bukti fixture lokal bukan bukti akses langsung Alur; viewport emulasi bukan HP fisik. Belum ada bukti worker produksi otomatis aktif.

## Melanjutkan dengan AI lain

Gunakan sumber dan runtime kanonis yang sama. Pertahankan model/data, runtime, UI, agensi serta laporan QA terpisah. Perubahan kamera/material tidak memerlukan salinan mesin atau website baru. Catat hash sebelum/sesudah, laporkan delta, dan minta QA independen memeriksa kasus yang terdampak. Pertahankan bukti kegagalan lama dan status UNVERIFIED; jangan mengganti status agen menjadi completed atau membuat alias GLB/HTML hanya agar validator lolos.

Validator historis juga mempunyai asumsi path paket lama. Adaptasi kontrak canonical tidak menghapus gerbang sumber, BOM, aliran atau gerak. Semua check tambahan dengan FAIL, terutama tur, harus ikut verdict. **DRAF dapat ditinjau ≠ READY ≠ disetujui katalog.**

## Identitas bukti asal

Berkas berikut berasal dari audit privat; tabel ini merekam identitasnya, bukan mengklaim file/foto/PDF privat disertakan dalam folder publik ini. Ringkasan di atas adalah handoff yang dapat dibaca ulang.

| Bukti | SHA-256 |
|---|---|
| `qa/final-r02/reimport-candidate.json` | `3b3abd4ba3e48d53bf33b2dfbda34f273a2a749f449c73ad885dac92abaf8da0` |
| `qa/final-r02/master-independent.json` | `74c7a7d8ab1de750cbd8cd294ed92b4126738f680dc8b6868ec95db9292e643d` |
| `qa/final-r02/clamps-after-independent.json` | `5c0c7cd55b45584c5deca56611a6d3b783660679b88fc695415247a3439187c9` |
| `qa/final-r02/fuel-final-independent.json` | `6cdc99e27e17079a28c3103b7312921228331e8fe4a1ba59e52452fb45a6db8f` |
| `qa/final-r02/canonical/final-proof.json` | `50c5a7fc94c43b3b8ce50de0f8799e2d2ce53081fee0f0459b2e77d7a08713b0` |
| `qa/final-r02/source-photo-audit.md` | `074677a78f772a33bd8d296958d9856af8dd7499dae4d3df7944a20b20756cae` |
