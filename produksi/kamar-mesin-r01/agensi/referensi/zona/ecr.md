# Zona `ecr` — Engine Control Room (rancangan riset R02)

Status: RISET / REPRESENTATIF. Penulis: spesialis_zona_ecr (Claude), 3 Des 2026. Belum diperiksa QA independen.
Semua ukuran adalah **ESTIMATED** atau **GENERIC_ONLY**. Tidak ada angka OEM. Ketentuan aturan bertanda **DOCUMENTED** disertai sumber [Sx].

Area dunia: geladak 3 (y 10,6), x 19,5–27,5, z 2,2–9,6, tinggi bebas 3,0 m.
Kerangka lokal (`kamar-mesin/zona@1`): W = 8,0 (x, ke haluan), D = 7,4 (z, ke starboard), H = 3,0.
- Dinding x = 0 berada di sisi belakang dan **menghadap M/E**. Jendela dipasang di sini.
- Dinding z = 0 berada di sisi dalam, dekat centerline.
- Dinding z = 7,4 berada di sisi luar, sekitar 0,7 m dari kulit lambung.

## 1. Fungsi zona dan alasan lokasi

**Fungsi.** Pos jaga masinis: kendali jarak jauh M/E, pemantauan alarm, pengaturan listrik lewat MSB/PMS, penerimaan perintah anjungan, logbook, serta pusat komando saat blackout atau kebakaran. ECR umumnya berada di bagian atas kamar mesin, berjendela ke mesin, dengan MSB di dalam atau di sebelahnya [S14].

**Kenapa di sini:**
- **Jendela menghadap M/E.** Tutup silinder, platform geladak 3 dan turbocharger terlihat tanpa keluar ruangan; dinding x = 0 hanya 1,9 m di depan ujung M/E.
- **Di atas garis banjir.** Kendali UMS harus berada di atas tinggi genangan saat kapal bermuatan penuh [S1, Div. II item 24, DOCUMENTED].
- **Dekat generator dan MSB.** Kabel genset (lantai 2, kiri) naik ke MSB dengan jalur pendek. Untuk M/E elektronik, EICU dianjurkan di ECR dan kabel jaringan kontrol dibatasi panjangnya [S10, DOCUMENTED untuk MAN].
- **Ruang kedap suara dan ber-AC.** Batas bising ECR 75 dB(A), ruang mesin 110 dB(A) [S2, DOCUMENTED]. AC memberi jeda dari panas [S3 ¶6.2.3] dan mendinginkan elektronik [S14].
- **Jalan keluar.** Kapal dengan lunas sejak 1 Jan 2016 wajib punya **dua jalan keluar** dari machinery control room (SOLAS II-2/13.4, MSC.365(93)) [S4, DOCUMENTED; juga S1 Div. II item 3].
- **UMS.** Alarm berbunyi di ECR dan anjungan; bila tidak ditanggapi, naik ke ruang umum dan kabin masinis [S1 item 6, DOCUMENTED]. ECR wajib punya komunikasi suara ke anjungan/kabin [S1 item 15] dan stop darurat propulsi yang terpisah dari kendali normal [S1 Div. IV item 7].

## 2. Daftar peralatan

Format per item: **Tag — nama (jumlah)**. Ukuran ditulis sebagai L(x) × W(z) × H(y) dalam meter, dan posisi memakai koordinat lokal tapak. Warna bawaan panel adalah abu muda RAL 7035 (GENERIC_ONLY, kebiasaan galangan). Daun pintu panel dipasang pada bidang muka.

### 2.1 Konsol

**CON-1 — ECR control console (1 unit, 4 seksi)**
- **Ukuran:** 0,9 × 3,6 × 1,25 (ESTIMATED). Kedalaman 0,9 m memberi ruang meja dan rak elektronik. Tinggi 1,25 m menjaga pandangan duduk (mata sekitar 1,2 m) ke jendela tetap terbuka dari atas layar.
- **Posisi:** x 1,0–1,9; z 0,9–4,5. Operator duduk di sisi x > 1,9 dan menghadap jendela. Lorong servis selebar 1,0 m di belakang konsol dipakai untuk pintu belakang konsol dan pembersihan kaca.
- **Seksi dari dalam ke luar:**
  - z 0,9–1,7 **Komunikasi**: telepon otomatis, telepon *sound-powered*, talk-back ke anjungan, dan panel *engineer's call* (selector kabin).
  - z 1,7–2,6 **AMS**: 2 layar operator station dan panel lampu tombol *acknowledge/silence* [S9].
  - z 2,6–3,6 **M/E remote control**: tuas telegraf kombinasi telegraf dan speed setting [S8, S10], selector lokasi kendali (Bridge/ECR/Local), tombol start/stop, tombol **emergency stop** merah bertutup, indikator RPM dan arah putar, load/fuel index, tekanan *starting air*, panel shut down/slow down beserta tombol *cancel*, dan 2 layar MOP bila memakai mesin elektronik [S10].
  - z 3,6–4,5 **PMS/aux/CCTV**: mimic genset, start/stop pompa standby, dan monitor CCTV.
- **Tersambung:** field I/O di kamar mesin (sensor suhu, tekanan, level), M/E safety system, governor/ECS, bridge control dan telegraf anjungan, local control stand M/E (zona `me-lantai`), MSB/PMS, dan extension alarm ke kabin.
- **Bila gagal:** alarm *system failure* muncul di ECR dan anjungan [S1 item 5]. Status UMS gugur sehingga kamar mesin harus dijaga terus. Bila remote control hilang, M/E dikendalikan dari local stand mengikuti perintah telegraf.
- **Visual:** meja abu gelap, muka miring abu RAL 7035, layar alarm (`layar` jenis `alarm`), mimic proses, tuas telegraf dengan skala Full/Half/Slow/Dead Slow Ahead–Stop–Astern, tombol lampu hijau/kuning/merah, tombol E-stop merah berkerudung kuning, dan pelat label.

**PRN-1 — Alarm/event printer (1 unit).** Ukuran 0,45 × 0,4 × 0,2 (GENERIC_ONLY), di atas meja seksi komunikasi CON-1, tersambung ke jaringan AMS. Bila gagal, jejak tertulis alarm hilang, tetapi riwayat tetap ada di layar. Visual: printer dot-matrix atau termal dengan kertas lipat.

**CH-1, CH-2 — Kursi jaga putar (2 unit).** Ukuran 0,65 × 0,65 × 1,1 (GENERIC_ONLY) di (x 2,4; z 2,1) dan (x 2,4; z 3,2), di depan seksi AMS dan M/E. Kursi hitam dengan rantai ke cincin di lantai, karena kursi lepas dapat terlempar saat kapal oleng berat.

### 2.2 Main switchboard (MSB)

**MSB-1 — Main switchboard 440 V/230 V (1 susunan, 8 seksi)**
- **Ukuran total:** 5,6 × 1,0 × 2,3 termasuk plinth 0,1 (ESTIMATED).
- **Posisi:** x 1,4–7,0; z 5,6–6,6. Muka panel menghadap −z (ke dalam), sehingga operator cukup menoleh ke kanan dari konsol.
- **Ruang bebas:**
  - **depan:** z 4,6–5,6 (1,0 m);
  - **belakang:** z 6,6–7,4 (0,8 m), dapat dimasuki dari ujung belakang (x 0–1,4) dan ujung depan (x 7,0–8,0).
- **Kenapa:** MSB harus dapat diakses dari depan dan belakang [S6]. Di depan MSB perlu tinggi bebas minimal 2 m, dan pintu panel yang terbuka tidak boleh menghalangi lorong [S7, DOCUMENTED]. Lebar ruang bebas di atas adalah ESTIMATED karena angka class tidak berhasil diverifikasi (lihat §4).
- **Seksi dari belakang (x 1,4) ke depan (x 7,0):**

| x | Seksi | Isi (GENERIC_ONLY) |
|---|---|---|
| 1,4–2,0 | **F230 + SHORE** | Feeder 230 V lewat trafo 440/230 V. ACB shore dengan lampu *shore power available*. ACB shore diinterlock dengan ACB generator karena shore power tidak diparalelkan [S12]. |
| 2,0–2,6 | **F440-A** | Feeder 440 V bus A: MCCB ke GSP, pompa besar, purifier room. |
| 2,6–3,4 | **G1** | Panel generator No.1. |
| 3,4–4,2 | **G2** | Panel generator No.2. |
| 4,2–5,0 | **SYNC** | Synchroscope, lampu sinkron, frequency meter, voltmeter bus, dan selector sinkron [S5, S11]. Panel insulation monitor/earth lamp juga ditaruh di sini. |
| 5,0–5,6 | **BT** | Bus-tie breaker yang membagi bus A/B. |
| 5,6–6,4 | **G3** | Panel generator No.3. |
| 6,4–7,0 | **F440-B** | Feeder 440 V bus B, termasuk interkoneksi ke ESB. |

- **Isi panel generator:** ammeter dan voltmeter dengan selector, wattmeter (wajib bila paralel), lampu indikator, ACB, dan saklar governor raise/lower [S5, DOCUMENTED aturan AS]. Panel juga memakai proteksi OCR, sekering, dan konstruksi *dead front* [S16].
- **Tersambung:** generator No.1–3 (zona `genset`, kabel daya naik melalui MCT di geladak), GSP, ESB, shore connection box (di luar zona), dan PMS/AMS.
- **Bila gagal:** terjadi blackout. Pompa SW/FW/LO berhenti dan M/E trip. Lampu darurat dan beban vital pindah ke ESB dan generator darurat.
- **Visual:** deretan pintu RAL 7035 dengan **mimic busbar** berupa garis berwarna yang melintas di semua seksi dan simbol ACB. Meter analog persegi 96 mm tersusun di bagian atas. Synchroscope berupa jarum putar dengan lampu sinkron di kiri-kanan. ACB memiliki jendela posisi ON/OFF/charged. Bagian lain:
  - handrail non-konduktif di muka panel [S6];
  - pelat nama hitam-putih;
  - rambu kuning **DANGER 440 V**;
  - drip shield di atas panel [S6].

**MAT-F, MAT-R — Matras karet insulasi (2 lajur).** 5,6 × 1,0 × 0,01 di depan dan 5,6 × 0,8 × 0,01 di belakang MSB, wajib menurut [S6, S7, DOCUMENTED]. Tanpa matras, risiko kejut listrik meningkat. Visual: karet hitam bergaris.

### 2.3 Panel listrik pendukung

**GSP-1 — Group starter panel (1 susunan)**
- **Ukuran:** 0,6 × 3,0 × 2,1 (ESTIMATED).
- **Posisi:** dinding depan, x 7,4–8,0; z 0,9–3,9. Muka panel menghadap −x, dengan ruang bebas x 6,4–7,4.
- **Isi:** starter DOL/star-delta untuk pompa dan kipas, lampu running/trip, ammeter, dan selector Local/Remote/Auto.
- **Tersambung:** feeder MSB (hulu) serta motor pompa SW/FW/LO, kipas ER, dan purifier (hilir).
- **Bila gagal:** satu grup motor mati. PMS atau AMS menyalakan standby bila tersedia.
- **Catatan:** banyak kapal menaruh GSP di kamar mesin atau switchboard room. Penempatan di dalam ECR adalah pilihan (GENERIC_ONLY).

**UPS-1 — Lemari UPS 24 V DC dan distribusi otomasi (1 unit).** 0,6 × 0,8 × 2,0 (GENERIC_ONLY) di x 7,4–8,0; z 0,05–0,85. Hulu MSB/ESB; hilir AMS, M/E remote control dan telepon. Bila gagal, AMS mati saat blackout, tepat ketika masinis paling membutuhkan informasi.

### 2.4 Keselamatan dan kebakaran

**FAP-R — Repeater panel fire detection (1 unit, panel dinding)**
- **Ukuran:** 0,6 × 0,2 × 0,7.
- **Posisi:** dinding dalam, x 5,4–6,0, pada y 1,3–2,0.
- **Tersambung:** panel fire detection utama di anjungan atau fire control station, serta detektor kamar mesin [S1 item 14].
- **Bila gagal:** masinis di ECR tidak tahu lokasi kebakaran.
- **Visual:** panel merah-putih dengan layar zona dan lampu merah.

**ESP-1 — Emergency stop panel tambahan (1 unit)**
- **Ukuran:** 0,6 × 0,15 × 0,6.
- **Posisi:** dinding dalam, x 4,6–5,2, pada y 1,3–1,9, dekat pintu D2.
- **Isi:** tombol bertutup kaca untuk kipas ER, pompa FO/LO, dan purifier.
- **Catatan penting:** kendali jarak jauh *quick-closing valve* (QCV) dan stop darurat yang diwajibkan biasanya berada di **fire control station di luar kamar mesin**. Contoh pada satu kapal: QCV dan grup stop ES2 dioperasikan dari fire control room [S13]. Item ini **tambahan** dan tidak menggantikannya.
- **QCV:** jangan memodelkan lemari QCV di ECR. Cukup tampilkan status QCV pada mimic AMS (GENERIC_ONLY).
- **CO₂:** jangan memodelkan tuas pelepas CO₂ di ECR karena ECR berada di dalam ruang yang dilindungi. Di ECR hanya ada lampu atau sirene peringatan pelepasan CO₂.
- **Visual:** panel merah dengan tombol jamur merah bertutup flip dan label per grup.

**EXT-1, EXT-2 — APAR CO₂ 5 kg (2 unit).** Ø0,15 × 0,7 (GENERIC_ONLY) pada braket dinding dekat D1 dan D2. CO₂ aman untuk kebakaran listrik. Visual: tabung merah dengan corong hitam.

### 2.5 Meja dan dokumen

**DESK-1 — Meja dokumen dan logbook dengan PC (1 unit)**
- **Ukuran:** 1,6 × 0,7 × 0,75.
- **Posisi:** dinding dalam, x 4,6–6,2; z 0–0,7. Kursi **CH-3** berada di (x 5,4; z 1,2).
- **Isi:** logbook mesin, PC untuk planned maintenance, telepon, dan dokumen order/bunker.
- **Kenapa:** pekerjaan administrasi masinis terus bertambah, dan desain ECR lama tidak mengakomodasinya [S15].
- **Bila tidak ada:** catatan berserakan di atas konsol kendali.

**RACK-1 — Rak manual (1 unit).** 1,0 × 0,4 × 2,0 di dinding dalam, x 2,2–3,2. Isinya manual M/E, genset dan purifier, wiring diagram, serta alarm list. Visual: binder berwarna dengan **bilah penahan** horizontal agar tidak jatuh saat kapal oleng.

### 2.6 Ruang dan utilitas

**D1 — Pintu ke kamar mesin (1 unit)**
- **Ukuran:** bukaan 0,9 × 2,0, baja kedap suara dan menutup sendiri, dengan jendela kecil.
- **Posisi:** dinding x = 0, z 4,8–5,7. Daun pintu mengayun ke dalam di area x 0–0,9.
- **Tersambung:** platform geladak 3 di depan M/E (x 17,8–19,5).
- **Visual:** pintu abu dengan pelat "ENGINE CONTROL ROOM" dan rambu jalan keluar.

**D2 — Pintu escape ke trunk dan akomodasi (1 unit)**
- **Ukuran:** bukaan 0,8 × 2,0, pintu baja A-60 yang menutup sendiri dan membuka ke arah keluar.
- **Posisi:** dinding dalam z = 0, x 3,4–4,3.
- **Tersambung:** usulan escape trunk di geladak 3 sekitar x 23–24,5, z 0,4–2,2, naik ke upper deck dan akomodasi. **Trunk ini adalah ketergantungan bagi arsitek.** Inilah jalan keluar yang memberi perlindungan api [S4].
- **Bila tidak ada:** ECR menjadi perangkap saat kebakaran kamar mesin, dan rancangan melanggar aturan dua jalan keluar.
- **Visual:** pintu hijau atau putih dengan rambu hijau "EMERGENCY EXIT" dan lampu exit.

**WIN-1..3 — Jendela kaca berbingkai (3 panel)**
- **Ukuran:** total 4,0 (z) × 1,1 (y), terdiri dari 3 panel sekitar 1,3 m dengan mullion baja (ESTIMATED).
- **Posisi:** dinding x = 0, z 0,6–4,6, ambang y 1,0, kepala y 2,1. Jendela sejajar dengan konsol.
- **Kenapa:** memberi kontak visual ke M/E. Kaca ganda membantu mencapai batas 75 dB(A).
- **Bila pecah:** kebisingan dan panas masuk ke ECR, dan asap masuk saat kebakaran.
- **Visual:** bingkai baja abu, karet hitam, dan kaca sedikit kehijauan. Dari dalam terlihat tutup silinder M/E.

**AC-1, AC-2 — Unit AC kaset plafon (2 unit)**
- **Ukuran:** 0,85 × 0,85 × 0,3 (GENERIC_ONLY).
- **Posisi:** (x 2,6; z 2,7) dan (x 5,4; z 2,3), pada y 2,7–3,0. **Tidak ada unit di atas MSB.**
- **Tersambung:** plant AC sentral atau kondensor di luar ECR. Pipa drain kondensat menjauhi MSB.
- **Kenapa:** ketentuan AC [S3 ¶6.2.3]. Peralatan listrik harus terlindung dari cairan [S3 ¶6.4.2.3].
- **Bila gagal:** suhu naik dan elektronik AMS atau PMS dapat error. Pintu dibiarkan terbuka sehingga ruangan menjadi bising.

**Utilitas kecil (GENERIC_ONLY kecuali disebut):**

| Tag | Isi dan posisi | Makna |
|---|---|---|
| VEN-1 | Kisi supply/exhaust 0,4 × 0,4 dengan fire damper, dinding depan atas | Tekanan sedikit positif menahan uap oli dan debu ER |
| LT-1..6 | LED linear 1,2 × 0,2 di plafon, 2 di sirkuit darurat (titik merah) | Muka MSB terang; pedoman 32 dekalux [S3 ¶6.2.4, DOCUMENTED] |
| FLR-1 | Ubin vinyl/antistatis abu muda atau hijau pucat | Kabel MSB masuk lewat MCT tahan api di lantai, atau lewat **CT-1** (cable tray di atas MSB, y 2,45–2,6, ESTIMATED) |
| ALB-1 | Beacon putar kuning/merah, buzzer, dan jam 24 jam di atas jendela (y 2,3) | Isyarat alarm AMS yang terlihat dari mana saja di ECR |

## 3. Sketsa tata letak (tampak atas, lokal; x ke kanan sketsa = haluan)

```
 z=7,4 ┌──────────────────────── dinding luar (lambung ±0,7 m) ───────────────────────┐
       │ ░░░░░░░░░░░░ MAT-R / lorong belakang MSB 0,8 m ░░░░░░░░░░░░░░░░░░ │
 z=6,6 │      ┌─F230/SH─F440A──G1───G2──SYNC─BT──G3──F440B─┐ ujung depan  │
       │ ujung│              MSB-1 (muka → -z)             │ 1,0 m        │
 z=5,6 │ blkg └────────────────────────────────────────────┘              │
       D1  ▒▒▒▒▒▒▒▒▒▒▒▒▒ MAT-F ruang depan MSB 1,0 m ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒   │
 z=4,6 W┌──────┐                                                          │
       W│CON-1 │  CH-2                                       ┌─────┐      │
       W│ M/E  │                                             │GSP-1│      │
       W│ AMS  │  CH-1                     CH-3              │(→-x)│      │
       W│ KOM  │                        ┌──DESK-1──┐         └─────┘      │
 z=0,9 W└──────┘     [RACK-1]   ═D2═   [ESP][FAP]               [UPS-1]  │
 z=0   └─────────────────────────────── dinding dalam ──────────────────────┘
      x=0   1,0  1,9   2,2   3,2  3,4 4,3 4,6     6,2  7,0    7,4  8,0
      (W = jendela menghadap M/E; konsol menghadap jendela; lorong servis 1,0 m)
```

**Walkway:**
- belakang konsol 1,0 m;
- ujung dalam konsol 0,9 m;
- depan MSB 1,0 m;
- belakang MSB 0,8 m dengan dua akses;
- depan GSP 1,0 m;
- jalur D1 → MSB → D2 → GSP selebar ≥ 0,8 m dan bebas dari ayunan pintu.

**Tinggi:** MSB setinggi 2,3 m menyisakan 0,7 m untuk cable tray. AC kaset hanya dipasang di atas zona konsol dan meja.

**Pandangan:** jendela berada di z dunia 2,8–6,8, sedangkan M/E di z ±2,8. Pandangan mengarah serong ke belakang-dalam. Bila arsitek boleh, tambahkan jendela kecil pada dinding dalam di x 0,1–0,9 untuk melihat centerline.

## 4. Hal penting yang mungkin belum terpikirkan pemilik

1. **ESB dan generator darurat tidak berada di ECR.** Keduanya punya ruang sendiri di atas geladak sekat, di luar kamar mesin; ECR hanya punya interkoneksi lewat F440-B. Batas 45 detik dari SOLAS II-1/43 **belum diverifikasi teksnya**.
2. **Shore connection box berada di luar ECR**, biasanya di pintu masuk akomodasi atau ruang generator darurat [S12]. MSB hanya memuat ACB shore dan lampunya.
3. **Tidak boleh ada air di atas MSB** (pipa air, drain AC, sprinkler) [S3 ¶6.4.2.3]. Router `rute.js` perlu keep-out di geladak 3, x 20,9–26,5, z 7,8–8,8 sampai deckhead.
4. **QCV dan pelepas CO₂ berada di fire control station.** Bila belum dimodelkan di tempat lain, catat sebagai kekosongan GA.
5. **Dead-man / watch safety alarm.** Masinis yang masuk kamar mesin sendirian saat UMS menyalakan timer di ECR. Bila timer tidak di-reset, alarm berbunyi ke anjungan (GENERIC_ONLY). Cocok untuk langkah tur.
6. **Pemindahan kendali** Bridge ↔ ECR hanya sah dari ruang mesin atau ECR, dan hanya satu lokasi yang memegang kendali [S1 Div. III item 14–15]. Cocok untuk langkah tur.
7. **Preferential trip.** Saat generator kelebihan beban, PMS lebih dulu memutus beban non-esensial seperti AC dan galley (GENERIC_ONLY).
8. **Medan elektromagnetik.** Chalmers menyarankan konsol dijauhkan dari switchboard atau switchboard dipindah ke ruang sendiri [S15]. Di rancangan ini MSB berada di samping, sekitar 2 m dari kursi terdekat. *Switchboard room* terpisah tetap menjadi opsi.
9. **Lebar ruang bebas MSB versi class** (DNV/LR/IEC 60092) tidak berhasil diakses. Angka 1,0 m dan 0,8 m ESTIMATED.
10. **Varian kecil** (M/E kecil + gearbox): ECR menyusut, genset menjadi 2 (MSB sekitar 6 seksi), dan ECR sering berada di lantai 2. Dua jalan keluar dan batas 75 dB(A) tetap berlaku.

## 5. Sumber

| ID | Judul / URL | Dipakai untuk | Batas bukti |
|---|---|---|---|
| S1 | Canada SOR/90-264 Sched. VIII, *Remote Control & Monitoring in Periodically Unattended Machinery Spaces* — https://laws-lois.justice.gc.ca/eng/regulations/SOR-90-264/page-10.html | Alarm UMS, engineer's call, komunikasi, dua akses, E-stop, pemindahan kendali, kendali di atas genangan | Aturan nasional Kanada yang sejalan dengan SOLAS II-1 Bag. E; bukan teks SOLAS |
| S2 | IMO MSC.337(91) Code on Noise Levels — https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/Documents/MSC%20-%20Maritime%20Safety/337(91).pdf | 75 dB(A) ECR, 110 dB(A) ruang mesin | DOCUMENTED |
| S3 | MSC/Circ.834 Guidelines for engine-room layout — https://www.deutsche-flagge.de/de/redaktion/dokumente/interpretationen/solas/ii-1/msc-1-circ-834-guidelines-for-engine-room-layout-design-and-arrangement.pdf | AC ruang kontrol, cahaya switchboard 32 dekalux, perlindungan dari cairan | Pedoman, bukan wajib |
| S4 | LR Class News 26/15 — https://www.lr.org/en/knowledge/class-news/26-15/ | Dua jalan keluar dari machinery control room (SOLAS II-2/13.4, MSC.365(93)) | Ringkasan class; teks SOLAS penuh tidak dibuka |
| S5 | 46 CFR 111.30-25 — https://www.law.cornell.edu/cfr/text/46/111.30-25 | Instrumen MSB: meter, synchroscope, lampu, wattmeter, ground detection | Aturan AS; isi panel umum |
| S6 | USCG MSC PRG.E2-21 Ship Service Generator Switchboard — https://www.dco.uscg.mil/Portals/9/MSC/PRG/PRG.E2-21.2010.06.07.Ship_Service_Generator_Switchboard.pdf | Akses depan/belakang, matras, handrail non-konduktif, drip-proof | Tanpa angka lebar ruang |
| S7 | DSB Norway, Regulations on maritime electrical installations — https://www.dsb.no/globalassets/dokumenter/elsikkerhet-els/regulations_relating_to_maritime_electrical_installations.pdf | Tinggi bebas 2 m di depan MSB, pintu tidak menghalangi lorong, matras | Aturan nasional |
| S8 | Kongsberg AutoChief 600 product sheet — https://www.kongsberg.com/globalassets/kongsberg-maritime/km-products/product-documents/366198-f---autochief-600-product-sheet.pdf | Telegraf tuas di anjungan dan ECR, tombol di ER, panel RPM/udara start | Brosur; tanpa dimensi |
| S9 | Kongsberg K-Chief 600 — https://www.kongsberg.com/maritime/products/engines-engine-room-and-automation-systems/automation-safety-and-control/vessel-automation-k-chief/integrated-marine-automation-system-k-chief-600 | AMS terdesentralisasi dengan operasi terpusat di operator station | Brosur |
| S10 | MAN ES 2-stroke project guide (ECS) — https://man-es.com/applications/projectguides/2stroke/content/199158260.pdf | 2 MOP di ECR, unit telegraf dan speed setting, safety system terpisah, EICU di ECR | Khusus mesin MAN ME |
| S11 | Marine Insight, How to Synchronize Generators — https://www.marineinsight.com/how-to-synchronize-generators-on-a-ship/ | Cara kerja synchroscope dan lampu sinkron (narasi tur) | Artikel edukasi |
| S12 | Electrotechnical-officer.com, Shore supply connection — https://electrotechnical-officer.com/shore-supply-connection-on-ship-electrical-system | Lokasi shore box dan interlock dengan ACB generator | Artikel edukasi |
| S13 | Knowledge of Sea, QCV, emergency stops & fire dampers — https://knowledgeofsea.com/?p=4422 | QCV dan stop darurat di fire control room | Contoh satu kapal |
| S14 | Merchant Navy Decoded, ECR — https://www.merchantnavydecoded.com/?p=94365 | Gambaran umum isi ECR, jendela, AC, kedap suara | Artikel edukasi |
| S15 | Chalmers, *Engine Control Rooms – Human factors field studies* — https://research.chalmers.se/en/publication/167457 | Jarak konsol–switchboard, beban administrasi | Hanya abstrak yang dibaca |
| S16 | Marine Insight, MSB safety devices — https://www.marineinsight.com/marine-electrical/what-are-the-main-safety-devices-for-main-switch-board-on-ship/ | ACB/OCR, sekering, dead front | Artikel edukasi |

**Batas umum:**
- Foto ECR tanker/bulk carrier hanya dilihat lewat pencarian gambar tanpa sumber yang dapat dikutip. Karena itu, ciri visual (RAL 7035, mimic busbar, meter 96 mm, warna lantai) bernilai **GENERIC_ONLY**.
- Semua dimensi peralatan bernilai **ESTIMATED** berdasarkan ergonomi dan proporsi, bukan data pabrikan.
- Sumber class untuk lebar ruang bebas MSB (arsip TP127 Transport Canada) gagal diakses.
