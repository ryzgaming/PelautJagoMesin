# Memori proyek Orang Mesin — HATLAPA V150

Indeks bukti, bukan bukti bahwa seluruh model sudah akurat. Diperbarui 2026-11-21 UTC.

## Identitas dan keadaan saat handoff

- Repo kerja: `/workspace/sites/hatlapa-v150-workspace`, branch `main`.
- Revisi model terkini: `7f344cb9455d444ee4b245254f76700e4ea1ee83`. Baseline yang ditolak: `4962af22d8a7a709c4fc572bc7a072154f616b43`.
- Site: `appgprj_6b016eb3bf3081918e4f129a3c43e1f6`; akses terakhir dikonfirmasi owner-only. Jangan mengubah audiens tanpa instruksi pengguna.
- Situs model: https://hatlapa-v150-workspace.violetblackbird16.chatgpt.site
- Desain UI milik pengguna: https://pelautjagomesin.pages.dev/#catalog
- Permintaan aktif: perbaiki bentuk HATLAPA V150, khususnya bodi samping, dengan ketelitian referensi; pertahankan dashboard dan kontrol orangmesin.
- **Baseline 4962af2 DITOLAK pengguna:** “Hasilnya tidak sesuai!! Perbaiki”. Penerimaan hasil visual FAIL menurut pengguna; penyebab rinci belum dikonfirmasi. Respons terakhir terhadap pertanyaan bagian yang salah: “perbaikii!!!!”. Jangan memperlakukannya sebagai persetujuan terhadap diagnosis agent.
- **Skill `orang-mesin-3d-presisi` TERPASANG dan dibaca langsung.** Lampiran terbaru identik byte-for-byte dengan `.agents/skills/orang-mesin-3d-presisi/SKILL.md`: 58.101 byte, 500 baris, SHA256 `8bd998b5543f5a45a01784b314edf985daca0eae1de800f77a9acf7e415a64ee`. Pencarian sebelumnya memang gagal; hambatan itu diselesaikan oleh lampiran pengguna. [Bukti pemasangan/audit](audit/evidence/presisi-body/REPORT.md).
- [AGENTS.md](../AGENTS.md) mempertahankan seluruh aturan lama dan menambahkan isi lengkap lampiran `AGENTS-OrangMesin.md`. Aturan lampiran dapat dibaca dan diterapkan pada pencatatan ini; keterbacaan aturan bukan keterbacaan skill yang diminta.
- [Tracker revisi](audit/REVISI.md) menjadi tempat status pekerjaan dan hasil audit; [REVIEW.md](../REVIEW.md) adalah catatan pemeriksaan historis, bukan persetujuan mutu bentuk.

## Register sumber

| ID | Sumber spesifik | Varian/revisi dan batas penggunaan |
| --- | --- | --- |
| S01 | [Brosur HATLAPA V-line, hlm. 1–2](https://www.mshs.com/wp-content/uploads/2022/05/HATLAPA_Compressor_V_line_V105_V150_V200_V250_V375.pdf) | V105/V150/V200/V250/V375, revisi 01/2013. Hlm. 1: susunan dan pelumasan; hlm. 2: tabel V150 dan gambar ukuran paket. Render PDF diperiksa pada sesi pembangunan sebelumnya; belum diukur ulang pada handoff ini. |
| S02 | [Foto unit V150 — Steel Marine Service](https://steelmarineservice.com/hatlapa-v150-air-compressor/) | Bentuk luar yang terlihat; tidak memverifikasi serial range atau dimensi absolut. Foto `hatlapa-v-150-compressor-and-spares-3.jpg` untuk tampak samping atas; foto `...-6.jpg` untuk tampak depan miring. |
| S03 | [Salinan manual V-line, tabel 4.3](https://pdfcoffee.com/air-compressor-hatlapa-type-v105-pdf-free.html) | Salinan bertanggal 2011-06-21. Angka bore dibaca dari teks pada sesi sebelumnya. Gambar tabel asli/serial range belum diverifikasi; jangan mengubah pembacaan teks menjadi verifikasi gambar teknik. |
| S04 | [Video overhaul V150](https://www.youtube.com/watch?v=ixZJrHlImM0) | Hanya ditemukan sebagai referensi. Audit visual video UNVERIFIED; tidak ada timestamp yang telah diperiksa. |
| S05 | Lampiran pengguna `AGENTS-OrangMesin.md` | Dibaca lengkap pada 2026-11-21. SHA256 `519c937ef9c1e055f33c7e49da6cd7824c26f87bc0b9c620404aaaccbe37e06a`. Isi lengkap tersimpan di AGENTS.md di antara marker USER RULES. |
| S06 | Instruksi pengguna di percakapan ini | HATLAPA V150, pelumasan percik; UI mengikuti situs asal; detail oli/udara/panas; penolakan bentuk bodi terakhir. Ini keputusan/penilaian pengguna, bukan pengukuran teknik. |

## Fakta dan tingkat bukti

Kesegaran CURRENT berarti catatan masih berlaku untuk scope tertulis, bukan jaminan model cocok. Perubahan model/sumber membuat cek yang terdampak STALE sampai diulang.

| ID | Nilai/unit atau fakta | Kelas | Sumber/metode/tanggal | Kesegaran dan keterbatasan |
| --- | --- | --- | --- | --- |
| F01 | Target HATLAPA V150, pelumasan percik | DOCUMENTED — pilihan pengguna | S06; instruksi eksplisit, 2026-11-21 | CURRENT; tidak bergantung perubahan geometri |
| F02 | Dua silinder, dua tingkat, single acting, V 90°, single crank throw | DOCUMENTED | S01 hlm. 1; pembacaan brosur sesi 2026-11-21 | CURRENT untuk spesifikasi produk; kecocokan setiap detail model belum terverifikasi |
| F03 | Paket A × B × C = 1335 × 840 × 755 mm; massa sekitar 650 kg termasuk motor | DOCUMENTED | S01 hlm. 2, baris V150; pembacaan brosur sesi 2026-11-21 | CURRENT untuk brosur; dimensi absolut hasil ekspor UNVERIFIED |
| F04 | Pada 1800 rpm dan 30 bar: 150 m³/h, 30 kW | DOCUMENTED | S01 hlm. 2, baris V150; sesi 2026-11-21 | CURRENT untuk kondisi tabel tersebut; bukan hasil simulasi |
| F05 | Bore nominal LP 180 mm / HP 75 mm | DOCUMENTED dalam teks salinan; belum terverifikasi pada gambar asli | S03 tabel 4.3, pembacaan teks sesi 2026-11-21 | UNVERIFIED untuk klaim ukuran resmi unit/serial; perlu gambar tabel asli |
| F06 | Cover pendingin bersudut, manometer di atas, motor aksial di belakang | OBSERVED | S02 foto 3 dan 6 dilihat pada sesi 2026-11-21 | CURRENT sebagai ciri tampak; kamera foto tidak terkalibrasi |
| F07 | Model 24 kelompok, 473 mesh komponen | OBSERVED dari program | `check.cjs`, diulang 2026-11-21 pada 4962af2; [hasil](audit/evidence/4962af2/RESULTS.md) | STALE untuk model kini; tetap valid sebagai riwayat 4962af2, bukan jumlah part katalog |
| F08 | Panjang rod, crank throw, ketebalan/relief bodi, jumlah tube dan detail internal yang tidak berdimensi | ESTIMATED | Parameter prosedural `dist/assets/hatlapa.js`; foto/brosur tidak memberi ukuran lengkap | CURRENT sebagai status estimasi; toleransi penerimaan UNKNOWN |
| F09 | UI DOM dan beberapa interlock lulus pemeriksaan | OBSERVED | Harness jsdom + Three.js, renderer/OrbitControls dimock; diulang 2026-11-21 pada 4962af2 | STALE untuk model kini; retest 7f344cb dicatat pada F12; browser/GPU/HP nyata UNVERIFIED |
| F10 | Bentuk bodi hasil terakhir belum sesuai keinginan pengguna | OBSERVED — penilaian pengguna | S06, 2026-11-21 sesudah publikasi 4962af2 | CURRENT sebagai riwayat penolakan baseline; OM-001 kini READY_FOR_REVIEW |

Fakta tambahan (2026-11-21):

| ID | Fakta/nilai | Bukti, revisi, metode | Kesegaran |
| --- | --- | --- | --- |
| F11 | 24 kelompok / 464 mesh komponen; casing berongga melengkung | OBSERVED pada 7f344cb, harness Three.js dan render [audit](audit/evidence/presisi-body/REPORT.md). Casing detail tetap ESTIMATED | CURRENT; menggantikan hitungan F07 untuk model kini |
| F12 | 175.680 titik sampel mekanisme tidak menembus casing; lima siklus reset tidak drift pada test | OBSERVED, 7f344cb, BVH nearest triangle dan DOM/Three.js; [hasil](audit/evidence/presisi-body/after/tests.txt), [clearance](audit/evidence/presisi-body/clearance.json) | CURRENT hanya untuk sampel dan kondisi tersebut; bukan bukti kontinu atau browser nyata |
| F13 | Casing baru: 0 non-manifold edges, 0 degenerate faces pada cek build | OBSERVED, 7f344cb, Blender 4.3.2 bmesh, [topology](audit/evidence/presisi-body/casting-topology.json) | CURRENT terbatas pada casting; seluruh mesin belum diaudit penuh |
| F14 | Ukuran paket S01 1335 × 840 × 755 mm | DOCUMENTED, brosur hlm. 2 baris V150 dilihat kembali 2026-11-21 | CURRENT untuk sumber; model tetap belum terkalibrasi mm |

## Konvensi model yang saat ini ditemukan

- Scene Three.js memakai Y ke atas; poros motor/engkol memanjang sepanjang Z; motor berada ke arah Z negatif. X melintang kedua bank.
- Model belum memiliki unit fisik global yang terkalibrasi. LP bore diameter 1 unit model mewakili rasio nominal 180 mm, tetapi ini **tidak** membuktikan semua mesh memakai skala mm yang sama.
- Pusat engkol dalam kode `(0, 1.7, -0.75)` unit model; bank LP/HP memakai offset Z berbeda. Datum teknik pabrikan belum dipetakan lengkap.
- Transform assembly, pivot mekanisme dan offset explode terpisah di kode; ID part berupa `housing`, `lp-cylinder`, `hp-cylinder`, dll. Mapping ke part number katalog UNKNOWN.
- Ekspor untuk render audit mengubah koordinat Three.js `(x,y,z)` menjadi Blender `(x,-z,y)`. Belum ada aset CAD manufaktur atau sertifikasi geometri.

## Keputusan dan pelajaran

| ID/tanggal | Keputusan, alasan, dan status |
| --- | --- |
| D01 / 2026-11-21 | Varian HATLAPA V150 pelumasan percik dipilih pengguna; menggantikan acuan awal Tanabe H-74. CURRENT. |
| D02 / 2026-11-21 | UI orangmesin digunakan ulang sesuai instruksi; workspace HATLAPA dipublikasikan di Site pribadi terpisah. Tidak mengubah katalog publik atau pembayaran. CURRENT. |
| D03 / 2026-11-21 | Revisi 4962af2 menutup bodi dengan dinding samping tinggi dan relief silinder, kemudian dipublikasikan. Implementasi tercatat, tetapi penerimaan bentuk kemudian FAIL dari pengguna. Keputusan menerima bentuk ini DIBUKA KEMBALI. |
| D04 / 2026-11-21 | Diagnosis agent bahwa bodi terlalu kotak/tinggi adalah hipotesis dari perbandingan, bukan jawaban terkonfirmasi pengguna. Jangan mengunci diagnosis hanya karena user mendesak perbaikan. |
| D05 / 2026-11-21 | Hasil linkage/DOM dan banyaknya sampel tidak membuktikan kemiripan casing dengan mesin asli. Retest harus membedakan fungsi, geometri sampel, mutu visual, dan performa. CURRENT. |
| D06 / 2026-11-21 | Skill wajib belum tersedia pada tahap sebelumnya; revisi geometri sempat ditahan. SUPERSEDED oleh D07, riwayat tetap dipertahankan. |
| D07 / 2026-11-21 | Pengguna melampirkan skill asli; dipasang utuh dan dibaca. Revisi geometri dilanjutkan dengan Modul 01–03, 05, 07–08, 11–12. CURRENT. |
| D08 / 2026-11-21 | Casing tinggi diganti bentuk aksial melengkung berongga. Uji casing baru menemukan penetrasi pemercik oli dan volume oli keluar; dimensi ilustratif pemercik dan bentuk volume oli diperbaiki, retest sampel lulus. Gambar sebelum–sesudah tersimpan. CURRENT pada 7f344cb; bukan validasi manufaktur. |

## Pengujian, revisi terbuka, dan langkah berikutnya

- Laporan terkini [audit 7f344cb](audit/evidence/presisi-body/REPORT.md) berisi sumber/landmark, ukuran ekspor dalam unit model, gambar sebelum–sesudah, topology, pengujian, dan batas bukti.
- Riwayat [hasil 4962af2](audit/evidence/4962af2/RESULTS.md) tetap disimpan; tidak meluluskan revisi baru.
- Casing, tutup depan, kaki, pemercik, dan volume oli sudah diubah. Tidak ada penetrasi pada sampel retest casing; fungsi DOM, raycast dan reset lulus pada scope tertulis. Seluruh 24 kelompok tetap dapat dipilih.
- OM-002 pemasangan skill CLOSED/PASS. OM-005 penetrasi pemercik CLOSED/PASS pada sampel yang diuji. OM-001 bentuk READY_FOR_REVIEW/UNVERIFIED untuk kecocokan detail unit; penolakan baseline tidak dihapus.
- Preview browser dicoba kembali dan gagal relay readiness; browser/GPU/HP/performa UNVERIFIED. Tidak ada toleransi pabrikan, audit self-intersection seluruh mesin, atau kalibrasi kamera foto yang telah lulus. Scope keseluruhan UNVERIFIED.
- Berikutnya: verifikasi bentuk detail pada gambar ukur/serial yang cocok, kalibrasi unit global, serta pengujian viewer/browser dan HP nyata saat tersedia. Jangan mengubah ukuran terdokumentasi hanya untuk mencocokkan foto perspektif.
- Memori, tracker, master authoring, dan bukti tersimpan di repo ini. Codex lokal/dot/notifikasi latar belakang belum dikonfigurasi; file tidak mengaktifkan pemantauan otomatis.

## Pembaruan 22 November 2026 — workspace untuk review

- D09 / CURRENT / sumber: instruksi pengguna pada percakapan ini. Pelajari repo dan jadikan MAN acuan antarmuka HATLAPA. HATLAPA belum boleh ditambahkan sebagai produk toko; kelayakan harus direview dahulu. Hanya Site owner-private yang diperbarui, tanpa perubahan katalog publik/harga/pembayaran.
- F15 / OBSERVED: sumber MAN pada repo `/workspace/pelaut-site` commit `9bd495853d90992b9912014a20a2882beb48d4c6` memakai shell dan CSS bersama. Screenshot MAN historis memakai oranye, stylesheet situs sekarang hijau; gunakan source stylesheet sebagai acuan tema.
- Perubahan: font MAN, tipografi bersama, susunan Learn/BOM/detail/component tree, lima kelompok dengan 24 assembly dan semua subbagian, seleksi keyboard, gauge operasi dan kelompok tingkat bongkar. Kontrol aliran di System/Operation/Troubleshoot. Geometri konstruksi tidak berubah dari baseline 8c37426.
- Pengujian fungsi/struktur PASS pada scope harness; visual browser/sentuh/performa UNVERIFIED karena relay preview gagal. Kesamaan shell bukan klaim identik pixel atau seluruh fitur pembelajaran MAN. [Laporan dan perbedaan tersisa](audit/evidence/workspace-man/REPORT.md).
- OM-006 READY_FOR_REVIEW, hasil keseluruhan UNVERIFIED. Lanjutkan pemeriksaan viewport nyata dan review pengguna; jangan menutup OM-001/003/004 atau mendaftarkan produk berdasarkan tes DOM.
