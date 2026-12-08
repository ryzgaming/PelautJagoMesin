# Kamar mesin R01 — integrasi kandidat 4 Desember 2026

Sumber native: PR #76, commit `aa8f3d8e8b45b52d17e084ab3313093fb3c7c3cd`. Paket, skill dan dua dokumen kamar mesin diadopsi secara selektif; PR tidak digabung otomatis. SHA-256 berkas sumber dicatat pada `source-provenance.json`; perubahan lokal dicatat pada `integration-changes.json`. QA/render `r01/` adalah bukti historis snapshot asal, bukan kelulusan integrasi ini. Gambar historis dapat ditinjau pada commit sumber tanpa menggandakan berkasnya dalam kandidat.

**Kandidat dibekukan** pada payload `6975b423ab1c0318dbfc41959b68e8211b6238ebbac727b655505e886f7d7297`. Rincian hash dan ukuran ada di `payload-freeze.json`. Enam belas pemeriksaan melalui loader Alur sebenarnya dan iframe runtime kanonis lulus pada scope fixture terukur. Dua temuan visual yang ditemukan pada pemeriksaan native telah diperbaiki dan diperiksa ulang secara independen. Kandidat konkret ini disiapkan untuk review privat; belum merupakan keputusan tayang katalog.

## Cakupan

- 22 slot, 15 kartu sambungan, empat sistem, dua aset LOD Shinko, sembilan berkas zona tersedia dari sepuluh deklarasi.
- `model/zona/fwg.json` belum ada pada snapshot sumber. Kandidat tidak menambah geometri pengganti.
- GA, slot, kartu, LOD dan label perwakilan dipertahankan. Bahan bakar, gas buang dan operasi termofluida bukan scope implementasi ini.
- Payload privat `orangmesin-room-native@1` memuat native DOM, CSS, dependency script yang berurutan dan data lengkap. Mode kamar harus dipasang sebelum renderer mesin individual dinyalakan di runtime kanonis. Tidak ada hasil website/HTML kedua di `dist/`.

## Perbaikan temuan review sumber

| Temuan | Perubahan | Bukti / status |
|---|---|---|
| `discussion_r4774756452`: penyederhanaan menghapus stub port yang berbalik | Hanya segmen segaris searah disatukan. Kandidat dengan reversal stub tidak dapat diberi `ok`; pencarian dapat menghindari envelope endpoint melalui lajur yang sudah ada. | `routing-regression.json`: standar 49 `ok`, 0 bentrok, 0 putus. Seluruh rute `ok` pada tiga konfigurasi yang diuji mengikuti normal port. PASS pada scope algoritma ini. |
| `discussion_r4774756471`: anotasi terlepas setelah tur ditutup | Cache anotasi direset bersama DOM. | PASS: tur ditutup lalu dibuka kembali pada ketiga viewport canonical fixture; anotasi kembali terhubung ke DOM. |
| `discussion_r4774756490`: port hilang ditunjuk ke pusat ruangan | Target yang tidak ada menghasilkan `null`; penunjuk segera disembunyikan, kamera tidak dipindahkan ke pengganti dan langkah ditandai tidak tersedia. Tur aktif diperiksa ulang setelah tukar slot. | PASS pada canonical fixture desktop: varian Yanmar melaporkan empat pipa putus dan target tur `tersedia:false`; kembali ke standar menghapus empat status putus tersebut. |
| `discussion_r4774756503`: hasil tukar slot mengklaim tanpa bentrok saat ada bentrok | UI memeriksa ringkasan bentrok/putus seluruh rute dan menampilkan rute terkait. Klaim sukses dibatasi “menurut router”. | Cabang UI bentrok diperiksa dengan event sintetis pada fixture native snapshot awal: pesan bentrok muncul, pesan sukses tidak muncul. UI tersebut tidak berubah pada koreksi kamera. Ini bukan tes bentrok nyata di konfigurasi standar. |
| `discussion_r4774756513`: flow lama tidak dilepas saat rebuild | `OrangMesinFlow.dispose()` dipanggil sebelum instance dibuang. | Penghitung fixture native snapshot awal: 5 create, 4 dispose, 1 instance aktif setelah rangkaian tukar/reset. Fungsi lifecycle tidak diubah oleh koreksi kamera; ini bukan audit seluruh alokasi GPU. |
| Overview portrait memotong ruang dan label | Preset kamera memakai delapan sudut batas geometri yang tampil, FOV dan aspect aktual; label dibatasi di viewport. | PASS framing numerik ketiga viewport. QA visual independen pada frame portrait final mengonfirmasi envelope ruang dan label yang tampil tidak terpotong. |
| Tur pompa air laut tertutup geladak/kolom | Kandidat kamera memasukkan sudut rendah dan penghalang bersarang/kolom serta zona; kandidat di atas geladak atas target mendapat penalti. | PASS visual independen terbatas langkah 4/8: pompa, motor, coupling, suction/discharge dan sambungan vertikal terlihat; caption tidak menutup target. GA/port/model tidak dipindahkan. |

## Pemeriksaan kandidat final

`canonical-loader-qa.json` berasal dari `check-loaded-room.mjs`: pemanggilan `loadReview('/alur/', 'kamar-mesin-r01', signal)`, validasi checksum raw/gzip/data/dependency, assembler kanonis, lalu iframe `sandbox="allow-scripts"`. Manifest dan envelope privat disajikan dengan byte persis kandidat melalui mock di batas endpoint autentikasi. Tidak ada model, renderer atau pose pengganti.

| Scope | Hasil dan batas |
|---|---|
| Desktop 1280 × 800 | 6 PASS: loader, controls/viewport, tutup/buka tur, swap Yanmar/port putus, overview framing, noerror/satu renderer |
| Portrait 390 × 844 | 5 PASS: loader, controls/viewport, tutup/buka tur, overview framing, noerror/satu renderer |
| Landscape 844 × 390 | 5 PASS dengan scope sama seperti portrait |
| Renderer | Satu canvas DOM dan satu canvas WebGL yang dibuat per iframe; jalur renderer mesin individual tidak berjalan |
| Jaringan fixture | Tidak ada request aset eksternal atau request tidak terduga |
| Peringatan | Zona FWG yang tidak tersedia dan warning material `emissive` dari sumber masih dicatat. Tidak ada pageerror/console error dalam run final. |
| Inspeksi visual independen | Dua frame koreksi dibaca oleh agent QA yang tidak mengubah runtime; hanya framing target tur dan crop portrait. Hasil eksekusi 16 cek terpisah dari inspeksi gambar tersebut. |

Render memakai Chromium 143 dengan SwiftShader. Handler kontrol diuji melalui DOM, disertai pemeriksaan letak/visibilitas kontrol. Harness membatasi penjadwalan RAF antartindakan agar software renderer dapat menangkap frame yang sudah selesai; kode runtime dan pose tidak diganti. Percobaan awal continuous RAF memicu timeout stabilitas locator dan tidak dipakai sebagai kelulusan. Pemeriksaan buka ulang anotasi menunggu frame aktual, menggantikan sampel awal yang terlalu cepat. Hasil ini tidak mengukur FPS atau membuktikan pengalaman sentuh/performa HP fisik.

Frame kandidat final disimpan privat bersama payload:

| Frame | SHA-256 |
|---|---|
| `qa-loaded-desktop-tour-pump.png` | `cbba68a3501dc0433a6593d00b3a036298d5db43a2d597bc80a0c45eb730c28c` |
| `qa-loaded-portrait-overview.png` | `7e1d251afc623c00722bdc615d919961d7a8f95c3ea48c26d9d879f8bc8db69b` |
| `qa-loaded-desktop-overview.png` | `9bc2412793b911e38de9e2f0febf1cbbef1a7c8f77ca9f09df5ce7ecdc051d95` |
| `qa-loaded-landscape-overview.png` | `9713bc95e31701baa53233a713eddf44b7dfda1618d7ec6e48d5f651c9e1b756` |

## Batas pemeriksaan

Router memakai envelope/garis model representatif. PASS numerik di atas tidak membuktikan isometri kapal, clearance manufaktur, kapasitas pompa, DN yang benar, keselamatan operasi, atau simulasi fluida. Perubahan tidak memindahkan GA/port agar pemeriksaan lulus.

Paket sumber tetap berstatus pekerjaan **IN_PROGRESS** dan pemeriksaan keseluruhan **UNVERIFIED** karena tata letak, DN, topologi, geometri perwakilan dan applicability kapal belum terverifikasi. Keputusan pemilik **PENDING**, katalog belum disetujui. Integrasi runtime kanonis di batas fixture sudah diperiksa; akses melalui sesi pemilik sebenarnya, publikasi privat aktual dan performa perangkat HP nyata memerlukan bukti tersendiri dari penanggung jawab integrasi. Preview viewport HP bukan tes HP fisik. Ruang keseluruhan lebih kecil pada overview; pemeriksaan komponen memakai fokus/tur.
