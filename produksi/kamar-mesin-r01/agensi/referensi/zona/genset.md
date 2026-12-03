# Zona `genset` — generator area, geladak 2 (riset R02)

Status: RISET, REPRESENTATIF. Disusun oleh `spesialis_zona_genset`, 3 Des 2026. Belum ada QA independen.
Label angka: **DOC** = DOCUMENTED (ada sumber, lihat §5), **EST** = ESTIMATED (estimasi visual dengan alasan),
**GEN** = GENERIC_ONLY (praktik umum, bukan data tipe tertentu).

Koordinat lokal: origin = sudut x-min, lantai, z-min area = dunia (x 1,0; y 6,2; z −9,2). x lokal ke haluan,
z lokal ke kanan (z lokal 0 = sisi lambung kiri, z lokal 4,6 = tepi bukaan M/E), y ke atas.

## 0. Temuan penting dulu: area 17 m terlalu pendek untuk 3 × MAN 6L23/30H

Panjang total genset MAN L23/30H Mk3 6 silinder 720/750 rpm (mesin + alternator) = **5,944 m DOC**
(A 3,690 + B 2,254; B bergantung alternator). Tiga unit berjajar = 17,83 m, sudah melebihi panjang area 17,0 m
sebelum diberi celah. Unit 5 silinder (5,582 m DOC) juga tidak muat bila diberi celah ≥0,8 m.
Kartu R01 (`man-l23-30h.json`, kotak 5,2 × 1,8 × 2,7 m EST) terlalu pendek dibanding data project guide.

Usulan ke koordinator (keputusan bukan wewenang zona ini):
- **Opsi A (disarankan):** perpanjang area ke haluan sampai dunia x ≈ 22,6 (panjang 21,6 m). Geladak 2 sisi
  kiri di depan bukaan M/E belum dibagi menurut BRIEF-R02. Bonus: alternator DG3 dekat ECR (x ≥ 19,5).
- **Opsi B:** tetap 17,0 m dengan genset kelas lebih kecil (panjang ≤ ~4,7 m, kelas 600–750 kW, mis. Yanmar
  6EY18ALW yang dimensi "A"-nya 4,391–4,680 m DOC, arti kode A belum diverifikasi dari gambar). Celah tinggal 0,8 m.
- Kartu `man-l23-30h` perlu direvisi: panjang 5,944, tinggi 2,446 (DOC), lebar ~2,0 (EST dari Wärtsilä 6L20 lebar
  1,96 m DOC; lebar MAN tidak terbaca dari sumber), berat kering 18,4 t (DOC).

Sisa dokumen memakai **Opsi A**; item yang melewati x lokal 17,0 ditandai *(perluasan)*.

## 1. Fungsi zona dan alasan lokasi

**Fungsi.** Generator area adalah pembangkit listrik utama kapal (main source of electrical power). Tiap genset =
mesin diesel 4-tak putaran menengah yang memutar alternator pada putaran tetap (720 rpm untuk 60 Hz, 750 rpm untuk
50 Hz DOC). Listrik 440 V 60 Hz tiga fase (umum di kapal niaga, GEN) dikirim ke MSB lalu ke pompa, kompresor,
purifier, blower, lampu, crane dan navigasi. Tanpa listrik, M/E pun mati karena pompa LO/FO/cooling-nya elektrik.

**Kenapa 3 unit (N+1, sebenarnya N+2 saat pelayaran).** Aturan (SOLAS II-1/41, diterapkan di UK SI 1998/2514
reg. 54) meminta **minimal dua genset**, dan bila salah satu tidak bekerja, sisanya tetap menyuplai layanan esensial,
habitabilitas minimum, dan bisa menghidupkan M/E dari kondisi dead ship DOC. Pola operasi umum (GEN):
- laut: 1 unit jalan, 1 standby auto-start lewat PMS, 1 bebas untuk overhaul;
- olah gerak/bongkar muat: 2 unit paralel, 1 standby.
Tiga unit inilah yang membuat overhaul terjadwal tidak menghilangkan cadangan.

**Kenapa di geladak 2.** (a) Tank top sudah penuh pompa, cooler dan sumur M/E. (b) Udara start, FO dan LT/HT
datang dari lantai 1 tepat di bawahnya (zona `udara-tekan` x 7,5–16,5 sisi kiri), jadi pipa pendek.
(c) Gas buang naik ke casing/funnel lebih pendek. (d) Lebih dekat ke ECR/MSB di geladak 3. Catatan jujur:
ECR R02 ada di **kanan depan** (x 19,5–27,5; z +2,2…+9,6), bukan tepat di atas genset kiri; kabel harus
menyeberang di geladak 3. Aturan yang sama meminta MSB berada di ruang yang sama dengan genset utama; ECR di
dalam batas kamar mesin dihitung satu ruang DOC.

**Pemisahan dengan M/E.** Genset terpisah dari M/E oleh bukaan M/E (tepi bukaan z dunia −4,4; badan M/E
z −2,8) dengan railing. Getaran genset diredam resilient mount, panasnya tidak menumpuk di sumur M/E, dan
api di satu mesin tidak langsung menghalangi akses ke mesin lain. Zona ini tetap ruang mesin kategori A.

**Ventilasi pembakaran.** Genset mengisap udara dari kamar mesin lewat filter turbo. Kapasitas fan harus melebihi
total udara pembakaran semua genset dan ruang genset dijaga bertekanan positif ±50 Pa (5 mmWC) DOC MAN;
rugi tekanan intake ≤ 20 mbar DOC. Karena itu ujung duct suplai diarahkan ke intake turbo dan ujung alternator.

## 2. Peralatan

Ukuran L×W×H dalam meter. Posisi untuk DG1; DG2 = +6,94 m, DG3 = +13,88 m pada x lokal.
Orientasi usulan: semua genset `rot_y 180` dari kartu, jadi alternator menghadap haluan (+x) dan port
sambungan ke sisi lambung (z kecil). Alasan: kabel ke ECR (di depan) lebih pendek dan pipa tidak memotong walkway utama.

### 2a. Per genset (×3: DG1, DG2, DG3)

| Tag | Nama | L×W×H (basis) | Posisi lokal DG1 & alasan | Hulu → hilir (media) | Bila gagal | Ciri visual |
|---|---|---|---|---|---|---|
| DGn | Mesin diesel 6L, 4-tak | 3,69×2,0×2,45 (A, H DOC; W EST) | x 0,9–4,59, z 0,9–2,9; ujung bebas di buritan | FO, udara → gas buang; poros → alternator | Trip; PMS start standby | Blok cor dicat warna pabrikan (GEN; kartu memakai #8dbf9c), tutup silinder berderet, pipa injeksi berjaket |
| DGn-ALT | Alternator sinkron brushless | 2,25×~1,8×~1,9 (L DOC, sisanya EST) | x 4,59–6,84 | Poros mesin → kabel daya ke MSB | Tanpa tegangan; ACB trip | Silinder/kotak berventilasi, warna sering beda dari mesin (merek alternator), pelat nama, kisi udara |
| DGn-BF | Common bedframe + bak LO (wet sump) | 5,94×2,0×~0,45 (EST) | Di bawah mesin + alternator | Menampung LO 492–617 L DOC (6 sil.) | Bocor/level rendah → alarm, trip LO | Rangka baja las, dipstick, drain valve |
| DGn-RM | Resilient mount kerucut | 3 standar, opsi 4 DOC; ~0,3×0,3×0,15 EST | 1 pasang ±1,25 m dari ujung depan, 1 di alternator ±5,24 m DOC | Bedframe → seating geladak | Getaran ke struktur, retak pipa | Karet hitam bertumpuk pelat baja, kabel arde jembatan |
| DGn-SEAT | Seating/girder pondasi | 5,9×2,0×~0,25 EST | Di bawah RM, sejajar web frame geladak | Beban 18,4 t DOC ke struktur | Retak geladak | Profil baja dicat, chock |
| DGn-TC | Turbocharger + filter-silencer intake | ~0,9×0,8×0,9 EST | Di atas ujung bebas, x ≈ 0,9–1,8, y ≈ 2,0–2,9 | Udara ER → udara bilas; gas buang → exhaust | Surging, asap hitam, daya turun | Rumah turbin dibalut selimut insulasi abu/perak, filter bundar berlubang |
| DGn-EXB | Bellows di outlet turbo | Ø ~0,35×0,3 EST | Langsung di flens outlet turbo DOC | Turbo → pipa exhaust | Bocor gas panas | Gelombang stainless, sering tanpa insulasi tebal |
| DGn-EXP | Pipa gas buang berinsulasi (riser) | DN 250–300 EST (kartu DN 250); Ø luar berinsulasi ~0,5 | Naik dari x ≈ 1,4, z ≈ 1,4 ke geladak 3 lalu casing | Turbo → silencer di casing | Gas buang/api ke ruang | Pipa besar berselubung aluminium/stainless atau kain kaca putih, klem tumpuan tetap di atas bellows DOC |
| DGn-LOP | LO priming pump (roda gigi, listrik) | 0,6×0,3×0,35 EST (0,75–1,5 kW DOC) | Sisi lambung bedframe, x ≈ 2,0 | Bak LO → galeri bantalan, 2 menit sebelum start DOC | Start tanpa pra-lumas → aus bantalan | Motor kecil + pompa, label LO |
| DGn-LOF | LO filter dupleks/otomatis + LO cooler | ~0,8×0,5×0,8 EST | Terpasang di mesin, sisi lambung | LO → bantalan; LT mendinginkan LO 66 °C DOC | dP tinggi, LO panas | Dua tabung dengan tuas pindah, cooler pelat |
| DGn-FOF | FO filter dupleks 25 µm | ~0,5×0,4×0,7 EST | Sedekat mungkin ke mesin DOC, sisi lambung, di atas drip tray | Header FO → pompa injeksi | Mesin mati kekurangan BB | Dua tabung, spray shield di flens DOC |
| DGn-HT/LT | Pompa HT & LT dari mesin, katup termostat | menempel di mesin | Ujung bebas | HT keluar 82 °C, LT 35 °C DOC → cooler sentral | Overheat → trip | Pipa band biru (FW) |
| DGn-PH | HT preheater listrik + pompa | ~0,8×0,5×1,0 EST (9 kW untuk 6 sil. DOC) | Sisi lambung dekat ujung bebas | Jaga HT ≥ 60 °C saat standby DOC | Standby dingin, start lambat/berat | Kotak elemen + thermostat 70 °C DOC |
| DGn-SA | Air starter motor + katup start | ~0,5×0,3×0,3 EST | Di mesin, dekat flywheel | Udara 30 bar diturunkan ke 7–9 bar DOC | Gagal start | Motor udara kecil, pipa abu-abu |
| DGn-LCP | Local control panel / gauge board | ~0,6×0,25×0,8 EST | Di mesin sisi walkway (z ≈ 2,9), x ≈ 3,0 | Sensor → PMS/ECR (start/stop, trip ACB DOC) | Tanpa kendali lokal | Panel layar kecil, tombol emergency stop merah, selector local/remote |
| DGn-TBX | Terminal box alternator + kabel | ~0,6×0,4×0,5 EST | Atas/samping alternator, x ≈ 6,0 | Alternator → cable tray → MSB; kabel tidak boleh membebani terminal box DOC | Short circuit, ACB trip | Kotak baja, gland kabel tebal hitam melengkung ke atas |
| DGn-CCV | Pipa crankcase vent | DN ~65 EST | Dari blok ke atas, ikut riser | Uap karter → atmosfer/separator | Tekanan karter naik | Pipa kecil tegak |
| DGn-DT | Drip tray filter & pompa | ~1,5×0,8×0,1 EST | Di bawah filter FO/LO DOC | Bocoran → leak oil tank | Minyak ke permukaan panas | Baki logam dengan pipa drain |

### 2b. Peralatan area

| Tag | Nama (jml) | L×W×H (basis) | Posisi lokal & alasan | Hulu → hilir | Bila gagal | Ciri visual |
|---|---|---|---|---|---|---|
| GS-CR | Overhead crane/rail + chain block (1) | rel 21×0,3; hook y ≈ 3,9 EST | Melintang z 0,2–4,4, berjalan sepanjang x 0,5–21,1 *(perluasan)* | Angkat cylinder head ±166 kg, liner ±64 kg DOC | Overhaul harus manual/berbahaya | Balok I kuning, pelat SWL (SWL 1–2 t EST) |
| GS-WW | Walkway utama + railing tepi bukaan (1) | lebar 1,0 bersih, panjang 21,6 | z 3,6–4,6 | Jalur inspeksi ronda | Jalan buntu evakuasi | Floor plate hijau bergaris kuning, railing kuning (ACUAN FOTO R01) |
| GS-LANE | Lorong servis sisi lambung (1) | lebar 0,9 | z 0–0,9 | Akses filter, priming, preheater | — | Lantai polos, pipa di frame di atas 2,6 m |
| GS-HDR | Header di sisi lambung: FO supply/return, LT/HT FW, udara start, drain (set) | DN 32–150 EST | y 2,6–3,3, z 0,1–0,5 | Lantai 1 & purifier/booster → drop ke tiap genset | Satu header bocor memengaruhi semua genset | Pipa berwarna ISO 14726 sesuai `palet-media.md` |
| GS-ABF | Auto back-flush filter FO 10 µm (1) | ~1,0×0,6×1,2 EST | Ujung header FO di x ≈ 20,8 *(perluasan)*; sebelum cabang ke genset DOC | Booster FO → header genset | dP 0,5–0,8 bar alarm DOC | Silinder vertikal + motor flushing |
| GS-SAR | Reduction station udara start 30→7–9 bar (1) | ~0,8×0,4×0,6 EST | x ≈ 7,3, z 0,3, dekat riser dari botol di bawah | Botol angin → starter DG | Tidak bisa start | Katup reduksi, dua manometer, safety valve |
| GS-CT | Cable tray daya + kontrol (1 jalur) | lebar 0,6 EST | y ≈ 3,4, z ≈ 4,0, sepanjang x, naik ke geladak 3 di x ≈ 21 | Terminal box → MSB di ECR | Kabel rusak = genset terisolasi | Ladder tray galvanis, kabel hitam diikat |
| GS-VEN | Ujung duct suplai ventilasi (3–4) | Ø 0,5–0,7 EST | y ≈ 3,2 di dekat intake turbo & alternator | Fan ER → udara pembakaran + pendinginan | Udara panas, daya genset turun | Duct galvanis dengan louver |
| GS-FD | Detektor kebakaran (min. 1 per genset) | Ø 0,1 | Deckhead di atas tiap genset | → panel alarm kebakaran | Api terlambat terdeteksi | Kepala detektor putih kecil |
| GS-LAFF | Nozzle water-mist local application (2–3 per genset) | Ø 0,05 | Di atas turbo, exhaust dan sisi pompa injeksi | Pompa LAFF → nozzle | Api lokal membesar → CO₂ total | Pipa merah kecil dengan nozzle kuningan |
| GS-LAY | Area taruh suku cadang saat overhaul | ~1,0×0,9 EST | Ujung depan x 20,7–21,6 *(perluasan)* | Komponen dari crane | Komponen diletakkan di walkway | Lantai bergaris, rak kayu |
| GS-LAD | Tangga ke lantai 1 dan geladak 3 (2) | lebar 0,7–0,8 EST | Ujung belakang dan ujung depan | Jalur keluar dua arah | Terperangkap | Tangga baja kuning, anak tangga belang |

## 3. Sketsa tata letak (Opsi A, tampak atas, lokal)

```
z 4,6 ─────────────── tepi bukaan M/E + railing ──────────────────────────────
z 3,6 ═══════════════ walkway utama 1,0 m (cable tray di atas, y 3,4) ═════════
z 2,9 ┌──TC─DG1───┬ALT┐ 1,0 ┌──TC─DG2───┬ALT┐ 1,0 ┌──TC─DG3───┬ALT┐  LAY
      │ mesin 3,69│2,25│ m  │           │    │  m  │           │    │
z 0,9 └───────────┴────┘    └───────────┴────┘     └───────────┴────┘
z 0   ─ lorong servis 0,9 m; header FO/FW/SA di frame lambung y 2,6–3,3 ───────
      x 0,9      4,59 6,84  7,84      11,53 13,78  14,78    18,47 20,72  21,6
                       (batas area sekarang x 17,0 ↑ di tengah DG3)
```

- Poros sejajar x (fore-aft) agar 3 unit muat dalam lebar 4,6 m. Melintang tidak mungkin: panjang 5,94 m > lebar.
- Pusat slot dunia: DG1 (4,87; 6,45; −7,3), DG2 (11,81; 6,45; −7,3), DG3 (18,75; 6,45; −7,3) *(perluasan)*.
  y 6,45 = geladak 6,2 + seating 0,25 EST.
- Celah antarunit 1,0 m, lebih lebar dari free passage minimum MAN 0,6 m × 2,0 m DOC, agar walkway ≥0,8 m proyek
  terpenuhi dan ada ruang buka pintu karter.
- Tarik piston vertikal: tinggi bongkar 3,046 m DOC (lewat turbo, 6 sil.) + seating 0,25 + blok/kait ±0,5 ≈ 3,8 m
  EST di bawah tinggi bebas 4,2 m. Ketat. MAN menyediakan alat "low dismantling height" DOC; gelagar deckhead
  tidak boleh melintas tepat di atas garis silinder.
- Riser gas buang di x lokal ≈ 1,4 / 8,3 / 15,3 menembus geladak 3. DG1 jatuh di zona `boiler`
  (dunia x 0,5–9,0), jadi harus dikoordinasikan dengan spesialis boiler. Silencer dipasang setinggi mungkin di
  casing DOC.
- Opsi B (17,0 m): genset ≤ 4,7 m, celah 0,8 m, ujung 0,65 m. Tanpa ruang laydown dan crane; tidak disarankan.

## 4. Hal yang mungkin belum terpikirkan pemilik

1. **Emergency generator tidak ada di sini.** Generator darurat harus di atas geladak menerus teratas dan terpisah
   dari kamar mesin, start otomatis saat blackout, dan menyuplai beban darurat dalam 45 detik (sumber sekunder).
   Di dunia ini cukup ditandai sebagai "di luar kamar mesin" atau dibuat ruang terpisah di casing.
2. **Shaft generator (PTO).** Bila M/E diberi PTO, genset bisa berhenti saat laut tenang. Diesel genset tetap
   dibutuhkan saat rpm rendah, cuaca buruk, dan pelabuhan. Letaknya di poros (zona `me-lantai`), bukan di sini.
3. **Expansion tank HT genset harus tinggi.** Muka air terendah ≥ 8–10 m di atas garis poros engkol DOC. Poros
   genset ±y 7,3 dunia, jadi tangki ±y 15,3–17,3, di casing di atas deckhead. Bukan tangki kecil di samping genset.
4. **Pendinginan sentral.** R01 memakai air laut langsung ke genset (disederhanakan). Kapal niaga modern umumnya
   memakai LT/HT air tawar dari central cooler. Port kartu perlu diganti dari `air-laut` ke `air-tawar` HT/LT.
5. **Proteksi api lokal (LAFF).** Ruang mesin kategori A > 500 m³ (kapal kargo ≥ 2.000 GT) wajib punya fixed
   local application system untuk bagian mesin pembangkit yang rawan api, tanpa harus mematikan mesin DOC.
6. **Jaket pipa injeksi, spray shield, insulasi > 220 °C.** Pipa HP FO wajib berjaket dengan alarm bocor; flens
   minyak dekat permukaan panas diberi spray shield; drip tray di bawah filter DOC. Ini detail visual yang membedakan
   kamar mesin nyata dari amatir.
7. **Standby genset terasa hangat.** Preheater menjaga HT ≥ 60 °C agar siap ambil beban. Tur bisa menjelaskan ini.
8. **PMS, blackout, preferential trip.** Saat genset jalan trip, PMS start standby dan beban non-esensial
   dilepas lebih dulu (GEN). Cocok sebagai skenario tur.
9. **Struktur geladak.** 3 × 18,4 t DOC di geladak 2 butuh girder pondasi sejajar web frame; kekakuan pondasi
   ≥ 20× kekakuan mount arah vertikal DOC.
10. **Oil mist detector** biasanya diwajibkan untuk mesin ≥ 2.250 kW atau diameter silinder > 300 mm (GEN, perlu
    verifikasi aturan). Genset kelas ini di bawah ambang, jadi jangan ditambahkan tanpa alasan.
11. **Kebisingan.** Tanda wajib pelindung telinga di pintu masuk zona (GEN).
12. **LO genset dibersihkan purifier** (batch atau purifier khusus genset) di zona `purifier` (GEN).

## 5. Sumber

| # | Judul & URL | Dipakai untuk | Batas bukti |
|---|---|---|---|
| 1 | MAN Energy Solutions, *Project Guide GenSet L23/30H Mk3 (IMO Tier II)* — https://man-es.com/applications/projectguides/4stroke/GenSet/PG_G-IMO_L2330H%20Mk3.pdf | A/B/C/H, berat, tinggi bongkar H1–H3, free passage 0,6×2,0 m, daya per silinder, suhu HT/LT/LO, volume LO bedframe, priming pump, filter FO 25 µm & back-flush 10 µm, udara start 30→7–9 bar, expansion tank 8–10 m, preheater, ventilasi 50 Pa, panduan exhaust (bellows, silencer setinggi mungkin, 35 m/s), 3 mount kerucut, berat komponen, terminal box | Dibaca lewat ekstraksi teks; pemetaan kolom tabel dimensi disimpulkan (A+B=C cocok). Lebar genset dan diameter pipa exhaust tidak terbaca. Data "non-binding" |
| 2 | Yanmar, katalog 6EY18ALW — https://www.yanmar.com/media/global/com/product/marinecommercial/catalog/pdf/auxiliaryEngine/6EY18ALW.pdf | Dimensi A 4,391–4,680 m, massa 11,2–12,1 t untuk Opsi B | Arti kode A belum dicocokkan dengan gambar |
| 3 | Wärtsilä 20 brochure — https://wartsila.com/docs/default-source/product-files/engines/wartsila-20-brochure.pdf | 6L20 genset: panjang 5,8 m, lebar 1,96 m, ±18 t (pembanding lebar) | Kolom tinggi "I" bukan tinggi total |
| 4 | Daihatsu DE series (Nauticexpo) — https://pdf.nauticexpo.com/pdf/daihatsu-diesel-pro/technology-daihatsu-de-series-engine/30894-79115.html | Modul LO, pompa HT/LT, common baseplate | Tanpa angka dimensi |
| 5 | UK SI 1998/2514 reg. 54 — https://legislation.gov.uk/uksi/1998/2514/regulation/54/data.html | Minimal 2 genset, satu boleh mati, MSB satu ruang dengan genset | Penerapan nasional SOLAS II-1/41 |
| 6 | MCA, *Regulation 10 – Fire-Fighting* — https://assets.publishing.service.gov.uk/media/5a7f91bde5274a2e8ab4cf90/Regulation_10_-_Fire-Fighting.pdf | LAFF para. 5.6 (>500 m³, area yang dilindungi, alarm) | — |
| 7 | Wärtsilä Encyclopedia, FWBLAFFS — https://www.wartsila.com/encyclopedia/term/fixed-water-based-local-application-fire-fighting-system-(fwblaffs) | Rujukan SOLAS 10.5.6, MSC/Circ.913 | Ringkas |
| 8 | IMO Guidelines for measures to prevent fires in engine rooms (salinan safety4sea) — https://safety4sea.com/wp-content/uploads/2018/10/IMO-Guidelines-for-measures-to-prevent-fires-in-engine-rooms-and-cargo-pump-rooms-2009_06.pdf | 220 °C, pipa HP berjaket, spray shield, drip tray | Salinan pihak ketiga |
| 9 | AM Nautical, *How is power generated and distributed on a ship* — https://www.amnautical.com/a/s/es/blogs/the-mariners-blog/how-is-power-generated-and-supplied-on-a-ship | 2–4 genset umum, 440 V 60 Hz, lokasi & 45 detik emergency generator | Sumber sekunder; cocokkan dengan SOLAS II-1/42–43 |
| 10 | Marine Insight, *Operational modes of shaft generator* — https://www.marineinsight.com/tech/generator/understanding-different-operational-modes-of-shaft-generator-on-ships/ | PTO/PTI, kenapa diesel genset tetap perlu | Artikel edukasi |
| 11 | Marine Insight, *10 important generator features* — https://staging1.marineinsight.com/tech/generator/10-important-points-marine-engineers-must-know-while-handling-ship-generator | Air start motor, filter dupleks, indicator cock | Domain staging |
| 12 | Repo: `model/kartu/man-l23-30h.json`, `model/ga.json` (slot `generator-1/2` di y 1,3, kolektor `hdr-sw-dg`), `.agents/skills/animasi-aliran-mesin/references/palet-media.md`, `agensi/referensi/SUMBER.md` | Kotak dan port lama, palet ISO 14726, acuan suasana foto pemilik | Kartu R01 berstatus ESTIMASI |

Tidak ada foto generator flat yang dibuka langsung dalam riset ini. Ciri visual di §2 adalah GEN kecuali disebut
DOC, dan warna cat OEM tidak boleh diklaim sebelum ada foto produk tiap seri.
