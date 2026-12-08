# Zona `ows` — OWS, bilge dan sludge (MARPOL Annex I)

Status: RISET / REPRESENTATIF. Disusun `spesialis_zona_ows`, 3 Des 2026. Belum QA independen; belum dicocokkan dengan GA atau diagram pipa kapal nyata.

Area dunia (BRIEF-R02): lantai 1 (floor plates y 1,3), x 0,8–7,2, z -8,4–-3,4, tinggi bebas 2,6 m.
Kerangka lokal: origin di (x 0,8; lantai; z -8,4). **X** ke haluan 0–6,4; **Z** ke dalam (ke centerline) 0–5,0, jadi Z 0 = sisi lambung kiri dan Z 5,0 = tepi sumur M/E; **Y** ke atas 0–2,6. Posisi = tengah tapak.

Penanda: **DOCUMENTED** = ada di sumber yang dibuka; **GENERIC_ONLY** = praktik umum, bukan kapal/OEM tertentu; **ESTIMATED** = ukuran/posisi pilihan kami dengan alasan.

## 1. Fungsi zona dan alasan lokasi

**Fungsi.** Air bilge dari kamar mesin bercampur minyak (bocoran gland pompa, drip tray, kondensat, cucian). Zona ini menampung bilge, memisahkan minyaknya sampai efluen ≤15 ppm, lalu membuang efluen ke laut hanya lewat jalur yang dipantau. Minyak hasil pemisahan dan sludge disimpan untuk dibakar (incinerator) atau diserahkan ke darat. Batas 15 ppm tanpa pengenceran: DOCUMENTED [S1].

**Kenapa di ujung belakang, sisi kiri.**
- Kapal biasanya trim ke buritan, sehingga bilge mengalir ke **bilge well belakang**. Pompa umpan OWS paling pendek suction-nya bila dekat well dan bilge holding tank (GENERIC_ONLY).
- Sisi lambung dekat: pipa overboard pendek, ship-side valve mudah diawasi dan dikunci.
- Tidak berada di jalur pipa atas pompa (`pompa-kiri` mulai x 17). Masinis jaga lewat dari `me-lantai` dan `udara-tekan` di sebelahnya.
- Steam pemanas sludge tank cukup dekat dengan boiler di geladak 3 tepat di atas (x 0,5–9,0, sisi kiri).

**Bila zona gagal.** Bilge naik, alarm bilge high level di ECR berbunyi, dan pada akhirnya pompa listrik di bawah floor plates bisa terendam. Bila efluen >15 ppm keluar karena alat dimanipulasi, akibatnya pencemaran laut, PSC menahan kapal, denda perusahaan dan pidana pribadi. Contoh: Chief Engineer M/V ASL Singapore dihukum 3 bulan penjara (2025) karena membuang bilge dengan "magic pipe" dan memalsukan Oil Record Book (ORB) [S9].

## 2. Daftar peralatan

Ukuran pipa efluen: 5 m³/h pada kecepatan ±1,5 m/s memberi ID ±34 mm → **DN40** (ESTIMATED, hitungan sederhana, bukan desain). Warna pipa ISO 14726 [S10]: bilge **BK–GN–BK** (hitam, pita hijau); minyak bekas/sludge **BK–BN–BK**; steam pemanas **SR–BK–SR**; udara kontrol **GY–OG–GY**.

### OWS-01 — 15 ppm bilge separator 5 m³/h (1 unit)
- **Ukuran:** 1,85 × 1,40 × 1,75 (X × Z × Y). ESTIMATED, mengikuti proporsi tabel publik RWO OWS-COM 5.0 (1825 × 1385 × 1715 mm, 757 kg kosong; DOCUMENTED [S4]). Unit lain berkapasitas sama bisa jauh lebih besar, misalnya Jinbo YWC-5.00 2590 × 2000 × 1900 mm dengan heater 12 kW [S5]. Jangan beri merek di model.
- **Posisi:** X 2,3–4,15, Z 1,3–2,7, pos [3,22; 0; 2,0]. Muka panel menghadap +Z ke ruang operator. Tutup coalescer dibuka dari atas, dengan sisa ruang ±0,85 m (lihat §4 bila elemen lebih panjang).
- **Isi:** tahap 1 berupa separator gravitasi dengan catch plate dan oil collecting chamber, kadang dengan heater. Tahap 2 berupa filter dan coalescer [S1][S2]. Separated oil dibuang otomatis ke sludge tank lewat solenoid/pneumatic valve [S1].
- **Sambungan:** hulu = P-OWS-01 (bilge). Hilir = efluen ke SP-01 → V-3W-01, oil discharge ke TK-SLG, isi awal dengan air laut/tawar untuk priming [S3], udara kontrol, listrik 440 V.
- **Bila gagal:** coalescer tersumbat atau oli lolos ke tahap 2 membuat ppm tinggi, katup 3-arah terus resirkulasi, dan bilge menumpuk [S7]. Godaan bypass inilah akar kasus pidana. Heater yang terlalu panas dapat menimbulkan gas mudah terbakar di dalam unit [S7].
- **Ciri visual:** dua bejana silinder tegak berkepala dish dengan tutup flens berbaut banyak dan mata angkat. Ada test cock/sight glass di oil collecting chamber, probe level, pressure gauge, safety valve dan kotak terminal heater di atas skid baja. Kotak panel kontrol diberi lampu indikator. Warna OEM tidak diketahui: pakai abu muda (RAL 7035) atau hijau mesin, ESTIMATED, lalu cocokkan dengan foto pemilik. Pasang nameplate "15 ppm Bilge Separator — MEPC.107(49)".

### P-OWS-01 — Pompa umpan OWS (1)
- **Jenis:** pompa positive displacement (eccentric screw/progressive cavity atau piston). Marine Insight menjelaskan pompa sentrifugal memecah oli menjadi butiran halus sehingga pemisahan memburuk [S1]. GENERIC_ONLY. Sebagian OWS menyedot dari sisi masuknya ("suction type") untuk alasan yang sama [S4].
- **Ukuran:** 1,40 × 0,40 × 0,50 dengan motor. ESTIMATED: screw pump kecil berbadan panjang ramping.
- **Posisi:** X 5,7–6,1, Z 1,0–2,4 (sumbu sepanjang Z, rot_y 90), di DT-02. Suction turun ke TK-BH di bawah floor; stator bisa dicabut ke arah lambung.
- **Sambungan:** suction dari TK-BH (dan dari bilge well lewat valve chest bila disetujui; GENERIC_ONLY), discharge ke OWS-01. Medium bilge.
- **Bila gagal:** OWS tidak bisa beroperasi dan bilge harus diserahkan ke darat (biaya). Stator kering lekas rusak bila pompa jalan tanpa cairan.
- **Ciri visual:** casing besi cor memanjang, nozzle suction di atas ujung pompa, kopling berpelindung, motor TEFC bersirip, pressure gauge discharge dan relief valve.

### OCM-01 — 15 ppm bilge alarm / oil content meter (1)
- **Fungsi:** mengukur ppm efluen terus-menerus, alarm >15 ppm atau bila alat rusak, dan memerintah katup 3-arah. DOCUMENTED [S3]. Mencatat tanggal, jam, status alarm dan status operasi; data disimpan ≥18 bulan dan bisa ditampilkan/dicetak untuk inspeksi (MEPC.107(49) 4.2.9) [S6]. Waktu respons tampilan ≤5 detik; total respons dengan alat penghenti ≤20 detik [S3].
- **Ukuran:** kotak 0,40 × 0,20 × 0,50. ESTIMATED.
- **Posisi:** pada tiang rangka, pos [3,2; 0; 3,05], layar menghadap +Z, tengah layar Y 1,5 m (tinggi mata).
- **Sambungan:** sample line dari SP-01. Air tawar bilas/kalibrasi lewat katup bersegel, yang saat dibuka juga harus memicu alarm dan alat penghenti (4.2.10.2) [S3]. Sinyal ke V-3W-01 dan alarm ke ECR.
- **Bila gagal:** fail-safe; tidak boleh ada discharge, termasuk bila aliran sampel hilang (4.1.3) [S3]. Bila data rekaman tidak cocok dengan ORB, PSC mencatat deficiency [S6].
- **Ciri visual:** kotak abu/putih dengan layar digital ppm, LED alarm merah, sample cell kaca, pipa sampel kecil stainless, flow indicator dan **segel bernomor** pada union atau katup.

### SP-01 — Oil content sampling point (1)
- **Posisi:** pada **pipa efluen tegak** sedekat mungkin dengan outlet separator (MEPC.107(49) 6.1.1) [S8]: X 4,3, Z 2,4, cock pada Y 1,1. Pipa horizontal ditolak karena minyak mengapung di atas sehingga sampel tidak representatif [S8].
- **Ukuran:** cock DN10–15 dengan nampan kecil; 0,15 × 0,15 × 0,20. ESTIMATED.
- **Sambungan:** riser efluen OWS → SP-01 → V-3W-01.
- **Bila gagal/salah letak:** sampel PSC tidak sah dan menjadi deficiency [S8].
- **Ciri visual:** keran kecil berpegangan tuas dengan label "SAMPLING POINT" dan nampan tetes di bawahnya.

### V-3W-01 — Katup 3-arah (automatic stopping device) dan resirkulasi (1)
- **Fungsi:** saat >15 ppm, aliran dibelokkan dari overboard kembali ke bilge (TK-BH) [S1][S3]. Resirkulasi tangki ke tangki juga dipakai untuk uji operasi tanpa buangan [S3].
- **Ukuran:** DN40 dengan aktuator pneumatik, 0,35 × 0,25 × 0,45. ESTIMATED.
- **Posisi:** puncak riser X 4,45, Z 2,0, Y 1,6. Cabang overboard naik ke Y 2,3 lalu melintang di atas W2 ke lambung (headroom 2,3 m). Cabang resirkulasi turun menembus floor ke TK-BH.
- **Bila gagal:** bila macet di posisi overboard, efluen berminyak ikut terbuang (pelanggaran). Bila macet di posisi resirkulasi, OWS berputar tanpa hasil.
- **Ciri visual:** badan katup kecil dengan aktuator silinder pneumatik abu, limit switch box, selang udara GY–OG–GY dan panah arah aliran.

### V-OB-01 — Katup overboard OWS bersegel (1, ditambah 1 stop valve di dalam)
- **Fungsi:** batas terakhir ke laut. Katup dikunci tertutup saat tidak beroperasi dan kuncinya dipegang Chief Engineer [S2]. Pengawasan di sisi kapal dilakukan selama discharge [S2].
- **Ukuran:** screw-down non-return globe valve DN40 dengan distance piece, 0,35 × 0,30 × 0,45. ESTIMATED.
- **Posisi:** X 5,1, Z 0,15, Y 0,9, dijangkau dari W2. Pelat lambung berada di ±z dunia -8,8 (0,4 m di luar area; buritan menyempit), jadi pipa pendek menembus area batas (lihat §4).
- **Sambungan:** dari V-3W-01 (efluen bilge BK–GN–BK) ke laut.
- **Bila gagal:** bocor ke dalam membuat air laut masuk ke bilge. Membuka katup tanpa catatan ORB dianggap pelanggaran.
- **Ciri visual:** badan besi cor/baja dengan handwheel, **rantai dan gembok**, segel kawat bernomor, plat merah "OWS OVERBOARD — KEEP LOCKED" dan tanda di lambung.

### TK-BH — Bilge holding tank (1, di bawah floor plates)
- **Ukuran:** ±4,5 × 3,3 × 1,1 ≈ 16 m³. ESTIMATED: mengisi ruang di bawah floor plates di bawah zona (tank top y 0 sampai floor plates y 1,3). Kapasitas resmi mengikuti IOPP/kapal; tidak dikarang.
- **Posisi:** di bawah X 1,9–6,4, Z 0,8–4,1 (Y lokal −1,3–−0,2). Yang tampak: **hatch floor plate** berisi manhole, kepala **sounding pipe** dengan self-closing cock dan tutup kuningan di X 4,9, Z 3,9 (dekat W1), transmitter level, dan pipa vent ke geladak.
- **Sambungan:** hulu = oily bilge pump (`pompa-kiri`) dari well depan dan BW-AP, resirkulasi V-3W-01, drip tray. Hilir = P-OWS-01, serta P-SLG-01 ke SDC bila diserahkan ke darat. Tangki ini tercantum di IOPP; setiap transfer dicatat di ORB [S11].
- **Bila gagal/penuh:** bilge well meluap ke tank top; kapal harus memakai reception facility.
- **Ciri visual:** hatch floor plate bertepi kuning-hitam, label "BILGE HOLDING TK" dan kepala sounding pipe bertutup ulir.

### BW-AP + MB-AP — Bilge well belakang kiri dan mud box (1 set)
- **Ukuran:** well 0,8 × 0,8 × 0,5 di bawah tank top (±0,3 m³), mud box Ø0,30 × 0,35. ESTIMATED.
- **Posisi:** well X 0,3–1,1, Z 0,2–1,0, sudut paling belakang dan paling luar, tempat air terkumpul saat trim ke buritan. Mud box di X 1,4, Z 0,5, flush dengan floor dan dapat dibuka.
- **Strum box atau mud box:** di kamar mesin, praktik kelas umumnya memakai **mud box yang mudah dijangkau dengan tail pipe lurus**, sedangkan strum box/rose box dipakai di palka (GENERIC_ONLY, perlu cek rules kelas). Wärtsilä: "suction end is fitted with a strainer or mud box" [S12]. USCG: strainer di setiap kompartemen, luas bukaan ≥3× luas pipa [S13].
- **Sambungan:** ke bilge main/oily bilge pump (`pompa-kiri`), ke TK-BH, dan ke emergency/direct bilge suction pompa besar [S13]. Ada float switch **bilge high level** ke ECR (GENERIC_ONLY; wajib untuk UMS).
- **Bila gagal:** mud box tersumbat membuat suction hilang, air naik dan motor serta pompa di bawah floor terendam. Saat kebakaran atau kebocoran, kapal kehilangan kemampuan mengeringkan ruang.
- **Ciri visual:** lubang berpelat tebal dengan grating, tail pipe lurus, tutup mud box berbaut kupu-kupu dan label "AFT BILGE WELL (P)".

### TK-SLG — Sludge tank / bilge oil tank (1, built-in)
- **Ukuran:** tapak 1,9 × 2,2, naik 1,1 m di atas floor (total ±2,4 m dari tank top) ≈ 10 m³. ESTIMATED: tangki dibuat tampak agar bermakna. Kapasitas resmi mengikuti pedoman Reg. 12 dan perhitungan kapal.
- **Posisi:** X 0–1,9, Z 1,4–3,6, menempel sudut belakang. Manhole dan katup steam berada di muka +Z, dijangkau dari W1.
- **Aturan (DOCUMENTED [S11][S14]):** tidak boleh punya sambungan discharge ke sistem bilge, bilge holding tank, tank top atau OWS. Pengecualian: drain dengan katup manual self-closing dan pengamatan visual air endapan. Tidak boleh ada pipa yang tersambung langsung ke overboard. Pembuangan lewat SDC atau incinerator; jumlahnya dicatat mingguan di ORB.
- **Sambungan:** hulu = oil discharge OWS-01, drip tray FO (lihat §4 tentang sludge purifier). Hilir = P-SLG-01. Heating coil dari steam boiler (SR–BK–SR), vent ke geladak dengan flame screen.
- **Bila gagal:** tangki penuh membuat purifier/OWS tidak bisa membuang minyak dan operasi terhenti. Sambungan ilegal ke bilge melanggar Reg. 12 (diperiksa PSC).
- **Ciri visual:** pelat berstiffener bercat struktur, manhole oval berbaut, katup steam berbalut, sounding pipe self-closing, papan "SLUDGE TANK", noda gelap di manhole.

### P-SLG-01 — Sludge pump (1)
- **Jenis:** positive displacement (screw/gear) untuk minyak kental yang dipanaskan; GENERIC_ONLY (Marine Insight tidak menyebut jenisnya [S11]).
- **Ukuran:** 1,60 × 0,45 × 0,55. ESTIMATED.
- **Posisi:** X 5,7–6,15, Z 2,5–4,05 (rot_y 90), di DT-02 sebelah P-OWS-01.
- **Sambungan:** suction dari TK-SLG (dan sludge tank purifier bila disetujui lewat valve chest). Discharge naik di sisi lambung (X 6,2, Z 0,3) ke **standard discharge connection** di geladak, serta ke waste oil tank incinerator. Pipa BK–BN–BK.
- **Bila gagal:** sludge tidak dapat diserahkan; tangki penuh.
- **Ciri visual:** pompa ulir gemuk dengan motor, relief valve, compound gauge suction dan pressure gauge discharge.

### SDC — Standard discharge connection (2, di geladak; bukan 3D zona)
- **Lokasi:** geladak terbuka kiri dan kanan, untuk bilge dan sludge ke barge/darat (Reg. 13). Di zona ini hanya riser dengan label "KE SDC — GELADAK P/S" yang tampak.
- **Ukuran flens (DOCUMENTED [S15], salinan tabel Reg. 13):** OD 215 mm, bolt circle 183 mm, 6 slot 22 mm, 6 baut 20 mm, tebal 20 mm, muka rata, gasket tahan minyak, 6 kg/cm².
- **Bila gagal:** flens tidak standar membuat reception facility tidak bisa disambung dan sludge tertahan di kapal.

### DT-01/DT-02 — Drip tray (2)
- DT-01 di bawah OWS-01: X 2,2–4,25, Z 1,2–2,8. DT-02 di bawah kedua pompa: X 5,55–6,3, Z 0,9–4,05. Coaming 0,075 m (ESTIMATED), drain dengan katup ke TK-BH. Bila tidak ada, tetesan minyak menyebar ke tank top dan bilge bertambah. Ciri: baki baja dengan bibir, plug drain dan noda minyak.

### Label dan papan
- Nameplate OWS/OCM (persetujuan tipe MEPC.107(49)), tag pipa ISO 14726 berpanah, plat merah V-OB-01, placard "OIL DISCHARGE PROHIBITED" (GENERIC_ONLY), tag segel bernomor. Teks ≤28 karakter (`papan`).

### ORB — Oil Record Book Part I (tidak 3D)
- Disimpan di ECR/kantor Chief Engineer. Diisi untuk transfer, sludge, operasi OWS dan pembukaan overboard; harus cocok dengan rekaman OCM [S6][S2]. Kode kegiatan (C, D, E, I) GENERIC_ONLY, cek formulir resmi. Tur menyebut ORB pada langkah "buka overboard".

## 3. Sketsa tata letak (tampak atas, X → haluan, Z ↑ ke centerline)

```
Z 5.0 ┌──────────────────── W1 walkway 0.9 m (X 0–6.4, Z 4.1–5.0) ───────────────────┐ → me-lantai / udara-tekan
Z 4.1 │ ·SND-BH(4.9,3.9)                                                    │W2 │ ┌─DT-02─┐
      │┌─TK-SLG──────┐      OCM-01▣(3.2,3.05)  ruang operator 1.4 m          │0.8│ │P-SLG  │
Z 3.6 ││ sludge tank │                                                     │ m │ │  01   │
      ││ X0–1.9      │   ┌──DT-01──────────────┐ SP-01● riser              │   │ ├───────┤
Z 2.7 ││ Z1.4–3.6    │   │ OWS-01 tahap1 tahap2│ V-3W-01◆                  │   │ │P-OWS  │
      │└─────────────┘   │ X2.3–4.15 Z1.3–2.7  │  └─pipa Y2.3 di atas W2──▶│   │ │  01   │
Z 1.3 │ ▤MB-AP           └─────────────────────┘                           │   │ └───────┘
Z 0.8 │▒BW-AP▒ ─ ─ ─ jalur servis sisi lambung (floor, di atas TK-BH) ─ ─ ─ ─ │ V-OB-01⊗
Z 0   └──────────────────────────── lambung kiri (pelat ±Z −0.4) ─────────────────────────┘
      X 0                1.9    2.3                4.15  4.45           4.7   5.5 5.55   6.4
```
- **W1** (0,9 m) menghubungkan `me-lantai` ke `udara-tekan` dan merupakan jalan keluar utama. **W2** (0,8 m) memotong ke lambung untuk V-OB-01 dan pengawasan discharge. Jalur servis sisi lambung (Z 0–0,8 untuk X 1,9–4,7) menjangkau mud box dan well.
- TK-BH ada di bawah seluruh lantai X 1,9–6,4. Hatch manhole diletakkan di W2/jalur servis supaya bisa dibuka tanpa memindahkan mesin.
- Tinggi pipa yang melintas walkway ≥2,0 m.

## 4. Hal penting yang mungkin belum terpikirkan

1. **Benda di bawah lantai keluar dari batas zona** (format zona: Y 0..H). TK-BH, bilge well dan bagian bawah TK-SLG perlu diizinkan di bawah floor plates (Y −1,3..0) atau dipindah ke GA/rute. V-OB-01 dan pelat lambung berada ±0,4 m di luar z-min area. Ini keputusan koordinator.
2. **Sludge purifier** jatuh secara gravitasi ke tangki tepat di bawah purifier (geladak 2, x 19–27,6, sisi kanan), bukan ke sini. Usulan: sludge tank purifier di zona `pompa-kanan`/dasar ganda depan, dan P-SLG-01 menarik dari keduanya lewat valve chest. Tangki di zona ini menjadi "sludge tank (OWS/bilge oil)".
3. **Incinerator + waste oil (settling) tank:** sludge dipanaskan steam sampai air menguap (masuk <90 °C, siap >100 °C) lalu dibakar [S11]. Kandidat lokasi: **geladak 3 kanan belakang**, dekat uptake (x 6) untuk cerobong dan dekat boiler.
4. **Sewage treatment plant (Annex IV)** dengan holding tank dan overboard sendiri. Kandidat lokasi: **geladak 2 x 0,5–9,0, z 4,6–9,2** (kanan belakang, di bawah akomodasi, aliran gravitasi). Tangki pengumpul di dasar ganda.
5. **Bilge primary/settling tank** sebelum TK-BH, serta **air cooler drain tank** untuk kondensat scavenge air cooler M/E yang volumenya besar dan dibuang lewat monitor ppm tersendiri [S11]. Usulan lokasi di dekat ujung belakang M/E (`me-lantai`, di bawah floor).
6. **Syarat buang (GENERIC_ONLY, cek teks konsolidasi MARPOL):** kapal berlayar (en route), efluen ≤15 ppm lewat alat yang disetujui. Kapal ≥10.000 GT wajib alarm dan alat penghenti otomatis. Area Antarktika/Arktik lebih ketat. AS di dalam 12 nm dan sebagian negara Eropa/Kanada memakai batas lebih rendah [S16]. Tur sebaiknya menampilkan syarat "kapal berjalan".
7. **Ruang angkat coalescer:** dengan tinggi bebas 2,6 m, pastikan panjang elemen. Bila >0,8 m, unit harus memakai bukaan samping atau ditempatkan di bawah bukaan geladak.
8. **Clean drain vs oily drain:** bocoran air bersih dipisah agar beban OWS kecil.
9. **Kebakaran:** jangan mengelas dekat lapisan tar-epoxy OWS [S7]; pasang pemadam portabel di tiang dekat W2.

## 5. Sumber

| ID | Judul | URL | Dipakai untuk | Batas |
|---|---|---|---|---|
| S1 | Oily Water Separator: Construction and Working — Marine Insight | https://www.marineinsight.com/oily-water-separator-construction-and-working/ | Tahap, coalescer, katup 3-arah, jenis pompa, 15 ppm | Artikel edukasi, bukan OEM |
| S2 | How to Operate an OWS on Ship — Marine Insight | https://www.marineinsight.com/how-to-operate-an-oily-water-separator-ows-on-ship/ | Prosedur, kunci overboard, sampel, ORB | Prosedur umum |
| S3 | AMSA 2025/06 Testing and inspection of oil filtering equipment (MEPC.107(49)) | https://www.amsa.gov.au/about/regulation-standards/202506-testing-and-inspection-oil-filtering-equipment-mepc10749 | Resirkulasi, segel, 5/20 detik, fail-safe, bilas | Ringkasan otoritas, bukan teks resolusi penuh |
| S4 | RWO OWS-COM brochure (Mackay) | https://www.mackaycomm.com/wp-content/uploads/2018/05/RWO-OWS-COM-Brochure_07-22-LTR-v01-MR_Mackay-ER.pdf | Ukuran publik 5 m³/h (DOCUMENTED untuk unit itu) | Satu produk; hanya acuan proporsi |
| S5 | Jinbo YWC-5.00 Marine Bilge Oil Water Separating Equipment | https://www.jinbomarine.com/print/YWC-5-00-Marine-Bilge-Oil-Water-Separating-Equipment | Pembanding ukuran/heater | Satuan berat tidak disebut |
| S6 | Transport Malta MS Notice 155 | https://www.transport.gov.mt/maritime/merchant-shipping-notices/ms-notice-155-marpol-related-deficiencies-to-the-15-ppm-bilge-alarm-system-3309 | Rekaman 18 bulan (4.2.9), kecocokan ORB | Fokus BilgMon 488 |
| S7 | 10 OWS Maintenance Tips — Marine Insight | https://www.marineinsight.com/10-oily-water-separator-ows-maintenance-tips-every-ship-engineer-must-know/ | Mode gagal, heater, tar-epoxy | Tips umum |
| S8 | DNV — Focus for PSC: OWS sampling point | https://www.dnv.com/news/2023/focus-for-psc-oily-water-separator-sampling-point-245071/ | Sampling di pipa tegak (6.1.1) | Interpretasi kelas |
| S9 | US DOJ EDLA — Chief engineer guilty (ASL Singapore) | https://www.justice.gov/usao-edla/pr/chief-engineer-vessel-guilty-obstruction-and-violating-ship-pollution-prevention-laws | Akibat hukum | Yurisdiksi AS |
| S10 | ISO 14726:2008 (law.resource.org) | https://law.resource.org/pub/us/cfr/ibr/inc/iso/iso.14726.2008.pdf | Warna pipa bilge/sludge/steam/udara | Dibaca lewat ringkasan alat; cek ulang tabel sebelum final |
| S11 | Sludge and Bilge Management Onboard Ships — Marine Insight | https://www.marineinsight.com/sludge-and-bilge-management-onboard-ships/ | Jenis tangki, incinerator, air cooler drain, IOPP/ORB | Umum |
| S12 | Wärtsilä Encyclopedia — Bilge suctions | https://www.wartsila.com/encyclopedia/term/bilge-suctions | Mud box/strainer | Definisi singkat |
| S13 | USCG MSC PRG E1-02 Bilge and Ballast Systems | https://www.dco.uscg.mil/Portals/9/MSC/PRG/PRG.E1-02.2020.07.10.Bilge_and_Ballast_Systems.pdf | Strainer 3×, direct/emergency suction | Aturan AS (46 CFR) |
| S14 | LR Class News 29/16 dan UK MIN draft MARPOL Annex I (2018) | https://www.lr.org/en/knowledge/class-news/29-16/ ; https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/759213/181025_MIN_XXX_M__MARPOL_Annex_I_-_Draft.pdf | Reg. 12 (MEPC.266(68)): larangan sambungan sludge, ORB mingguan | Ringkasan; teks resolusi tidak dibuka |
| S15 | 33 CFR Appendix A to Part 155 — Shore connection | https://www.law.cornell.edu/cfr/text/33/appendix-A_to_part_155 | Dimensi flens SDC | Teks AS yang sama dengan tabel Reg. 13; cek MARPOL |
| S16 | Wikipedia — Oily water separator (marine) | https://en.wikipedia.org/wiki/Oily_water_separator | Batas AS/EU/Kanada, gambaran umum | Sekunder |

Batas umum: tidak ada GA, P&ID atau foto kapal nyata untuk zona ini. Foto OWS kapal belum dibuka langsung; ciri visual disusun dari deskripsi sumber dan praktik umum, sehingga warna dan detail harus dicocokkan dengan foto pemilik sebelum dimodelkan. Ukuran tangki dan posisi adalah ESTIMATED.
