# R06 DRAF — Rekonstruksi perpipaan dan detail komponen

## Basis reproduksi
PR #57 (skill adoption) commit 12775b8892f9b92405fcd4e57399e51f082a934d, diturunkan dari R05/PR #56. Original R04 GLB dan payload privat tetap dipatok oleh sourceGzip. Tidak mengubah data katalog, route/state clock atau file model asli; R06 adalah rekonstruksi prosedural pada browser. Sumber R05 tetap diperlukan untuk membangun kembali model. Pilihan kandidat aktif hanya R06 pada branch ini; arsip R05/R04 tidak dihapus. Tidak ada aset privat di repository publik.

Metode dari skill pack: RobLe3 — segmentasi bagian dan iterasi perbandingan multiview; arjun988/EL4CTEO — rekonstruksi hard-surface, rongga, pemisahan material/QA; metode sampling fase animasi dan pemeriksaan rendering dari skill yang dikurasi. Ini aplikasi metode melalui Three.js/CPU dan Python mesh checks; bukan klaim Blender 5.x, addon, sinematografi/audio baru atau eksekusi subagen.

## Sumber yang diperiksa
- [SHINKO GJ catalogue 2026](https://www.shinkohir.co.jp/pdf/catalog2026/Centrifugal_Pumps_GJ.pdf), halaman cetak 23–24: GJ80-25, DN100/80, 132M. Tabel dibaca, screenshot PDF tidak tersedia pada fetch ini. Foto/register lama bukan bukti foto baru. 
- [Tanabe G2-8673](https://htm-bucket.oss-ap-southeast-5.aliyuncs.com/drawings/1702376529217-H-74_G2-8673.pdf), GA varian S-1444: gambar dibuka, empat gauge, motor 225S, outlet udara JIS 30K-40A, air pendingin 5K-25A. 
- [Alfa Laval 9033314-02 rev3](https://assets.alfalaval.com/documents/pcd2c2568/alfa-laval-separator-manual-mab-206s-24-spec-8812402215-rev3.pdf), gambar hlm.166 dan tabel koneksi hlm.167 benar-benar dibuka: koneksi 201.1/201.2/201.3, 206, 220, 221. Varian dengan pompa. Pemanas/jaringan kapal tidak dibuat sebagai jalur OEM.
- Generator R03 dan R04 mesh hasil ekspor diperiksa langsung. Nama/material/triangle ranges dan topologi strip menjadi dasar segmentasi. Rekonstruksi menghapus cap solid dan membangun inner wall serta annular ends dari cross-section yang diekstrak; bukan menggambar ulang jalur agar terlihat menarik. Ketebalan dinding dan konfigurasi terminal merupakan estimasi edukatif, bukan spesifikasi untuk pembuatan atau perawatan fisik.

## Hasil
| Mesin | Node inspeksi R05 | R06 | Tabung berongga | IoU minimum tujuh view kamera sama R05/R06 |
|---|---:|---:|---:|---:|
| Shinko GJ80-25 | 152 | 168 | 3 | 1.00000 |
| Tanabe H-74 | 99 | 136 | 8 | 0.99964 |
| Alfa Laval MAB206S-24 | 146 | 184 | 7 | 0.99807 |

Shinko: tubing tekanan dua manometer dan pipa perapat berongga, rakor/boss/vent/drain, pemisahan rumah manometer/rim/dial/jarum/koneksi. Tanabe: pipa udara/air, inlet-outlet drain, empat impulse tubes, flens/checker/katup pengaman/gauge terpisah, kotak terminal motor berongga dengan tutup asli yang dipisah. Alfa: jalur 201.1, 201.2, 201.3, 206, 220 dan dua ruas 221, flens/rakor/needle-valve/gauge/kaca intip terpisah dan kotak terminal. Semua ID R05 masih tersedia. Penghitungan adalah pilihan inspeksi, bukan jumlah part OEM.

## Pemeriksaan aktual di cloud
18 geometri tube diekstrak dari runtime final, dicek dengan Python trimesh setelah weld 6 desimal: watertight, consistent winding dan volume positif seluruhnya. Ada dua ujung annular terbuka ke lumen; klaim bukan seluruh sambungan pipa/port atau self-intersection bebas. Bbox global R05/R06 identik pada ketiganya; tujuh view per mesin (6 arah + hero) di kamera perspektif identik memberi IoU di atas. Ini stabilitas siluet relatif baseline, **bukan persentase kemiripan OEM**. Pada hero view CPU, luminance p95 R06 Shinko 143.15, Tanabe 161.87, Alfa 202.56 / 255, tidak ada pixel object-mask dengan luminance >=250. Tidak mengklaim perbaikan lighting baru; kalibrasi R05 dipertahankan. 
Browser Chromium Playwright (CPU fallback), 1100x760 dan 390x844: ketiga mesin sukses pemuatan, pencarian/pemilihan tabung, cut, start/pause, kontrol fase/stop, kembali dan tanpa overflow atau error JS/konsol. Fase demonstrasi t=10 detik dan potongan aktif: 1 route Shinko, 7 Tanabe, 5 Alfa. Alfa uji diulang terpisah karena batas waktu batch. Tangkapan layar disimpan privat. 
Source blob yang diperiksa: 11ee6c618a133c96636f433408845e1149173c77, 90a7590c52f57b0a71a84a9ca355d35dbc2ab638. QA report privat SHA256 b9e5bf6f6cd4f4c5bc39a8b97fdd606e97e0775b90fe41ca3982566db0188b6c. 
   
## Gate
UNVERIFIED: independent QA/actual agent receipts, native Blender export, WebGL/GPU, exact OEM thickness/terminal, full route continuity and all remaining cavities/fasteners, animated valve/gauge mechanism, separation/thermal physics, photo-based absolute multiview accuracy, owner login at deployed preview. No section caps. No new physical installation or automatic sludge discharge. No claim of full ultra completion, READY_FOR_REVIEW or catalog approval. No paid services or owner laptop downloads. 
