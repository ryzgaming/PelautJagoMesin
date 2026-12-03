# Kontrak tur otomatis — Orang Mesin

Keputusan pemilik 2 Desember 2026: tujuan tur adalah membuat orang memahami proses mesin, bukan memperbesar satu bagian saja. Semua mesin lama, baru, desktop dan HP wajib mengikuti kontrak ini setelah benar-benar diintegrasikan. Jangan memakai skor sebagai pengganti inspeksi visual.

## Pembagian kerja

| Peran kanonis | Hasil yang wajib diserahkan |
|---|---|
| spesialis_sinematografi_tur | Kandidat azimut/elevasi/jarak, komposisi subjek, konteks, alasan sudut dan transisi, bukti frame. |
| spesialis_visibilitas_anotasi | Pemeriksaan penghalang/mesh, port/rute, clipping/X-ray, panah dan label, viewport; temuan per langkah. |
| spesialis_bahasa_maritim | Kalimat singkat istilah kamar mesin, fungsi dan target yang benar. |
| spesialis_jalur_fluida dan spesialis_kinematika_benturan | Verifikasi teknis rute serta gerak per fase; tidak mengganti urutan operasi demi tampilan. |
| integrator | Satu runtime, pengikatan data, kontrol, transisi, uji regresi. |
| qa_visual_viewer | Pemeriksaan independen hasil render nyata, PASS/FAIL/UNVERIFIED dan hak menolak. |

Profil baru berada di .codex/agents dan registri agensi; eksekusi subagen hanya dapat diklaim bila ada ID dan hasil aktual. Reuse peran yang ada. Tidak ada API berbayar atau duplikasi viewer.

## Runtime yang diterapkan

Pada fokus alur otomatis, setiap langkah menilai 16 kandidat (8 arah termasuk azimut dan elevasi × 2 jarak). Prioritaskan anchor tepat yang terlihat; gunakan bounding box fokus dan sampling rute sekitar target untuk framing dan penilaian konteks. Raycast terhadap mesh material cukup opak serta clip plane; target sendiri dikecualikan dari ray penghalang anchor. Skor juga menguji ruang label, span, risiko kamera berada di box penghalang dan kedekatan dengan sudut sebelumnya. Pilih nilai tertinggi; bila target atau label belum jelas, catat needs-visual-review di detail. Ini metode terbatas: titik tengah node bukan verifikasi seluruh permukaan, raycast bukan bukti keterbacaan piksel, segmen rute lokal bukan seluruh jalur, dan sampel pose gerak tidak membuktikan semua frame. Jangan nyatakan sudut optimal global.

Pertahankan mesin terpasang; tidak auto-isolate atau mengubah data aliran. Tampilkan fokus yang relevan, zoom tidak terlalu sempit, label di luar titik tujuan, panah penunjuk berbeda dengan arah fluida. Gunakan interpolasi singkat hanya jika sudut dekat dan lintasan tidak memotong bounding box mesh opak; gunakan shot cut bila tidak aman atau reduced motion. Pengguna tetap dapat memilih Mesin utuh/Isolasi; orbit saat jeda. Evaluasi saat langkah masuk, seek, resize dan X-ray selesai digeser, bukan mencari sudut tiap frame. Probe diagnostik __omTourCamera mencatat skor, kandidat, pilihan, kualitas dan waktu evaluasi. Waktu pengukuran dalam runtime perlu dinilai pada perangkat sebenarnya.

## Gerbang penerimaan

Per mesin dan per langkah: screenshot nyata awal/tengah/akhir, serta langkah otomatis dan seek; desktop 1366×768, HP 390×844 dan landscape. Buktikan komponen dan aliran terlihat sesuai tujuan, konteks cukup, label ringkas dan panah tidak tertutup, kamera tidak menembus mesh, X-ray dan orbit bekerja, waktu simulasi dan state awal pulih saat keluar. QA independen memeriksa semua frame dan boleh menolak kandidat. Uji logika CI saja tidak mengesahkan view. Simpan bukti privat sesuai hak akses dan hash sumber; jangan mempublikasikan model privat sebagai screenshot publik tanpa izin. 

Cakupan perubahan saat ini adalah 24 langkah pada tiga preview pemilik yang menggunakan template review-runtime (Alfa Laval, Shinko, Tanabe). Legacy, MAN, Yanmar, HATLAPA, dan viewer publik berbeda belum dimigrasi. Bukti browser fixture privat dan QA independen belum tersedia pada revisi ini. Tes pemeringkatan sintetis menguji prioritas logika, bukan sudut riil. Tidak mengklaim lulus visual sebelum QA.
