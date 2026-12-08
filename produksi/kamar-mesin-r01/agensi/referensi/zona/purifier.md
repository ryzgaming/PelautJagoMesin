# Zona `purifier` — purifier room (geladak 2)

Status: RISET / REPRESENTATIF. Disusun `spesialis_zona_purifier`, 3 Des 2026. Belum QA independen, bukan GA kapal nyata.
Penanda angka: **DOC** = tertulis di sumber; **GEN** = kebiasaan umum tanpa angka sumber; **EST** = estimasi visual koordinator zona.

Area dunia: x 19,0–27,6; z 2,0–9,0; lantai y 6,2; tinggi bebas 4,2 (deckhead lokal y 4,2).
Koordinat lokal: origin = dunia (19,0; 6,2; 2,0). x lokal ke haluan (0–8,6), z lokal ke kanan/sisi lambung (0–7,0), y ke atas. Dunia = lokal + (19,0; 6,2; 2,0).
Slot `purifier-lo` yang ada (dunia 21,0; 6,2; 7,2) = lokal (2,0; 0; 5,2).

## 1. Fungsi zona dan alasan lokasi

**Fungsi.** Purifier room membersihkan bahan bakar dan minyak lumas dengan separator sentrifugal. Air dan kotoran padat (termasuk cat fines) dibuang dari HFO/MDO sebelum masuk service tank. LO sistem M/E juga diputar terus untuk membuang air dan kotoran. Sumber: [Wärtsilä Encyclopedia – fuel oil system] (DOC alur settling → heater → purifier → service tank).

**Kenapa ruang tertutup.** Minyak dipanaskan, alat berputar cepat, dan pipa bertekanan berada di satu tempat. Ketiga unsur api (bahan bakar, udara, panas) ada di sini. Marine Insight menyebut purifier room salah satu tempat paling mungkin terbakar di kamar mesin. IACS Rec. 58 §9.1.1 menganjurkan purifier untuk heated fuel oil ditempatkan di ruang terpisah. Ruang itu dibatasi sekat baja dari geladak ke geladak dengan **pintu baja self-closing** (DOC). §9.1.2 mensyaratkan:
- ventilasi mekanis tersendiri atau dapat diisolasi dari ventilasi kamar mesin;
- sistem deteksi kebakaran;
- pemadam tetap yang dapat diaktifkan dari luar ruang;
- penutup bukaan ventilasi yang berada dekat tempat aktivasi (DOC).

Bila ruang terpisah tidak praktis, IACS meminta perhatian khusus pada lokasi dan penampungan bocoran (DOC).

**Pemadam lokal (water mist).** SOLAS II-2/10.5.6 berlaku untuk kapal kargo ≥2.000 GT dan ruang mesin >500 m³. Bagian berbahaya harus dilindungi local application system berbasis air, termasuk "purifiers for heated fuel oil" (DOC, Steamship Mutual; MarineLink). Sistem bekerja tanpa mematikan mesin, mengosongkan ruang, atau menutup ruang. IACS Rec. 58 menyebut pemadam lokal tetap yang bisa aktif otomatis harus punya pelepasan manual tambahan (DOC).

**Kenapa geladak 2.** GEN/EST, alasan desain untuk dunia ini:
1. Dekat tangki settling/service HFO dan MDO yang lazim berada di tingkat atas kamar mesin. Pipa isap pendek, dan oli panas tidak perlu diangkat jauh.
2. Sludge dari bowl dapat dijatuhkan secara gravitasi ke purifier sludge tank di bawah.
3. Lantai ini dekat hydrophore/air tawar zona `fwg` (x 9,5–18,4; sebelah belakang) untuk operating water.
4. Ruangan berada jauh dari permukaan panas di sekitar turbocharger/uptake (x ≈ 6).

**Sludge tank.** Bowl membuang sludge berkala ke sludge tank atau purifier sludge tank khusus. Sludge kemudian dipindah dengan pompa sludge ke incinerator, waste oil tank, atau fasilitas darat, dan dicatat di Oil Record Book (DOC, Marine Insight). Menurut MARPOL I Reg. 12 (berlaku 1 Jan 2017), sludge tank tidak boleh punya sambungan buang ke sistem bilga, bilge holding tank, tank top, atau OWS (DOC, LR ClassNews 29/16).

## 2. Daftar peralatan

Ukuran modul separator dirujuk dari leaflet Alfa Laval S/P Flex. Flex module dengan heater CBM berukuran H1×W1×W2 1650×1200×1100 sampai 1900×1700×1650; satuannya tidak tertulis, diasumsikan mm (DOC untuk keluarga model itu). Di dunia ini ukurannya **EST**, karena tipe kapal dan kapasitas belum dipilih. Warna yang disebut adalah GEN dan perlu dicocokkan dengan foto pemilik.

**P-HFO1 / P-HFO2 — HFO purifier ×2**
- Ukuran: modul 1,5×1,5×1,9 (EST, di dalam rentang S 966–987 DOC).
- Posisi: P-HFO1 di (7,5; 5,5), P-HFO2 di (7,5; 3,4), berjajar sepanjang sekat depan. Lokasi ini paling dekat dengan tangki settling/service di balik sekat depan.
- Sambungan: suction dari HFO settling tank lewat feed pump dan heater. Clean oil ke HFO service tank. Sludge ke PST. Juga menerima operating water, control air, steam, dan condensate.
- Bila gagal: unit kedua mengambil alih. Bila keduanya mati, level service tank turun, M/E dan genset kehabisan bahan bakar bersih, dan cat fines merusak pompa injeksi serta liner.
- Visual: rangka cor abu/krem, hood bowl bulat dengan baut klem dan mata angkat. Motor di samping rangka; Alfa Laval S memakai friction clutch dan belt (DOC). Ada panel EPC di rangka, gauge feed/outlet, dan sight glass air keluar.

**P-MDO — MDO/MGO purifier ×1**
- Ukuran: 1,25×1,15×1,65 (EST, rentang S/P 926–936).
- Posisi: (5,33; 5,45), di barisan luar setelah HFO.
- Sambungan: MDO storage/settling → MDO service tank; juga ke PST.
- Bila gagal: MDO kotor masuk genset dan menyebabkan keausan injektor. Pada banyak kapal, satu HFO purifier dapat disetel sebagai cadangan (GEN).
- Visual: seperti HFO tetapi lebih kecil; heater kecil atau tanpa heater.

**P-LOME — LO purifier M/E ×1 (slot yang ada)**
- Ukuran: kotak kartu 1,0×0,8×1,35 (EST, kartu `alfa-laval-mab-206s-24`).
- Posisi: (2,0; 5,2), sudah ada di slot. Pipa `lo-09`/`lo-10` naik dari sump di bawahnya.
- Sambungan: sump tank M/E (DB) → feed pump → heater → separator → kembali ke sump (DOC rute R01).
- Bila gagal: air dan kotoran menumpuk di system oil, film bearing rusak, dan oli harus diganti lebih cepat.
- Visual: unit kecil. Pipa LO diberi warna keluarga oranye (palet proyek).

**P-LOGE — LO purifier genset ×1 (bila ada)**
- Ukuran: 1,25×1,15×1,65 (EST).
- Posisi: (3,63; 5,45).
- Sambungan: sump genset bergiliran melalui manifold (GEN).
- Bila gagal: oli genset harus diganti manual lebih sering.

**FP-x — feed pump ×5 (satu per separator)**
- Ukuran: 0,5×0,3×0,4 (EST).
- Posisi: di skid modul, sisi aisle, agar mudah dicapai saat priming dan pengecekan.
- Sambungan: suction dari tangki melalui strainer; discharge ke heater.
- Bila gagal: tidak ada umpan, separator idle, atau aliran bypass kembali.
- Visual: pompa roda gigi/ulir dengan motor horizontal kecil dan gauge suction/discharge. Alfa Laval ALP feed pump bermotor IE3 (DOC).

**H-x — heater ×5 (steam untuk HFO; steam/listrik untuk LO dan MDO)**
- Ukuran: 0,9×0,35×0,5 (EST).
- Posisi: di skid modul, di belakang atau samping separator, jauh dari aisle karena permukaannya panas.
- Sambungan: oli dari FP ke separator. Steam masuk dari boiler (zona `boiler`, geladak 3) dan condensate lewat steam trap ke cascade/hot well. Ada thermometer dan transmitter suhu (DOC komponen).
- Bila gagal: suhu tidak cukup sehingga pemisahan buruk dan controller tidak mau start (DOC, Marine Insight). Bila terlalu panas, terjadi uap minyak dan risiko api.
- Prosedur: katup oli dibuka sebelum steam (DOC, Marine Insight).
- Visual: shell & tube atau pelat (HEATPAC CBM/EHM, DOC). Insulasi dan cladding aluminium, label "HOT", steam trap dengan sight glass.

**CV-x — katup 3-arah (change-over/recirculation), regulating valve, katup outlet back-pressure**
- Posisi: di depan separator setinggi 1,0–1,4 m (EST).
- Fungsi: bila separator belum siap, oli dikembalikan ke suction/tangki; bila siap, oli dibelokkan masuk (DOC: pneumatically controlled change-over valve).
- Bila gagal: oli tidak terolah tetapi tampak berjalan, atau terjadi overflow.

**SV — solenoid valve block, operating water**
- Ukuran: 0,4×0,2×0,3 (EST), di rangka separator.
- Fungsi: membuka/menutup bowl dan desludging.
- Bila gagal: bowl tidak menutup sehingga terjadi overflow, atau desludging gagal (DOC, Marine Insight).

**OWT — operating water header tank (opsional)**
- Ukuran: 0,5×0,4×0,6 (EST).
- Posisi: tinggi di sekat belakang, (0,05; 2,3), y 2,6–3,2, agar ada head gravitasi.
- Catatan: Alfa Laval P Flex menulis "No tank is needed to supply operating water" (DOC), jadi tangki ini untuk model lama/Mitsubishi.
- Sambungan: fresh water dari hydrophore (`fwg`) ke SV.
- Bila gagal: bowl tidak menutup atau desludging gagal.
- Visual: tangki kecil biru, gelas level, pelampung.

**PST — purifier sludge tank ×1**
- Ukuran: ~2,0×1,5×1,5 (EST).
- Posisi: **di bawah ruangan**, di lantai 1 sekitar dunia x 21–24, z 6–8,5. Perlu koordinasi keep-out dengan zona `pompa-kanan` dan jalur pipa y 2,9–5,7.
- Sambungan: pipa jatuh vertikal DN besar dari tiap sludge outlet tanpa kantong. Pompa sludge ke incinerator, waste oil tank, atau standard discharge connection. Tidak ada sambungan ke bilga (MARPOL, DOC).
- Bila gagal/penuh: alarm level tinggi (DOC: high sludge tank level alarm), desludging harus dihentikan, dan sludge berisiko meluap ke ruangan.

**DT — drip tray bercoaming**
- Ukuran: T1 x 1,2–6,3 × z 4,6–6,5; T2 x 6,6–8,5 × z 2,5–6,5. Tinggi coaming 0,1–0,15 (EST).
- Fungsi: menampung bocoran (DOC prevention, Marine Insight).
- Sambungan: drain ke oil drain/leakage tank, bukan bilga (GEN, sejalan semangat Reg. 12).
- Bila gagal: oli menyebar di dek dan ke permukaan panas.
- Visual: pelat baja tepi kuning, lubang drain dengan sumbat.

**M1/M2 — monorail atau lifting beam dengan chain block**
- M1 sepanjang x 0,6–8,3 di z 5,4; M2 sepanjang x 4,2–8,3 di z 3,4. Sisi bawah balok y ≈ 3,75 (EST, menyisakan ruang untuk chain block di bawah deckhead 4,2).
- Fungsi: mengangkat hood, disc stack, dan bowl ke bowl stand.
- Bila tidak ada: bowl diangkat tangan atau dengan rantai sembarang, sehingga cedera dan bowl rusak.
- Visual: balok I kuning, troli, chain block oranye, label SWL. Angka SWL tidak dikarang.

**BS1/BS2 — bowl stand / landasan bongkar**
- Ukuran: 0,6×0,6×0,7 (EST). Posisi BS1 (0,8; 5,4) di ujung M1, BS2 (4,6; 3,4) di ujung M2.
- Fungsi: disc stack dilepas sebagai satu unit dan urutannya dijaga (DOC, MND overhaul).
- Visual: dudukan kayu atau berlapis karet, baki minyak.

**WB — bench bongkar + vise**
- Ukuran: 1,8×0,75×0,9 (EST). Posisi: x 3,7–5,5, z 0–0,75, di sisi dalam yang jauh dari separator.
- Fungsi: membersihkan disc, gravity disc, dan O-ring.

**TB — tool board**
- Posisi: di atas WB, y 1,1–2,0.
- Isi: kunci bowl, compression tool, kunci Allen untuk CentriLock (DOC), dan set gravity disc dengan tabel nomogram.
- Visual: siluet alat dicat, label merek.

**SP — group starter panel**
- Ukuran: 1,8×0,5×2,0 (EST). Posisi: x 1,5–3,3, z 0–0,5, lebih dari 4 m dari separator agar jauh dari semprotan oli.
- Fungsi: starter separator dan feed pump. Tombol emergency stop ditempatkan juga **di luar pintu** (DOC, Marine Insight).
- Visual: lemari abu RAL, lampu run/trip, ammeter.

**LK — locker suku cadang + kabinet uji oli**
- Ukuran: 0,8×0,4×1,8 (EST). Posisi: x 5,8–6,6, z 0–0,4.
- Isi: O-ring kit, disc cadangan, sample bottle dan test kit air/BN (GEN).

**EF — exhaust fan dan duct**
- Fan Ø0,6 (EST). Riser di sudut belakang-luar (0,3; 6,7), menembus geladak 3 di dunia (19,3; 8,7), **di luar tapak ECR** (ECR mulai x 19,5).
- Intake grille di atas separator, y ≈ 3,0.
- Fungsi: membuat tekanan ruang sedikit negatif agar uap minyak tidak bocor ke kamar mesin (GEN).
- Bila gagal: uap minyak dan suhu naik, sehingga risiko api bertambah.
- Visual: duct galvanis, fire damper dengan tuas merah, label arah aliran.

**SA — bukaan suplai udara + fire damper**
- Posisi: sekat dalam, x 6,0, y 3,4.
- Fungsi: udara dari kamar mesin. Damper dapat ditutup dari luar dekat tombol pelepasan (DOC, IACS §9.1.2).

**WM — water mist local application**
- Nozzle di atas P-HFO1/2 dan P-MDO, y ≈ 3,3 (EST). Section valve dan pelepasan manual di luar pintu D1.
- Sambungan: pump unit water mist (zona lain).
- Bila gagal: api kecil menjadi kebakaran kamar mesin.
- Visual: pipa merah kecil dan nozzle kuningan.

**FD — fire detector**
- Detector api/flame di atas HFO (7,5; 4,5) dan heat/smoke detector di tengah deckhead (4,3; 3,5). Detector memicu alarm dan pelepasan WM otomatis (DOC IACS: otomatis + manual).

**CO₂ nozzle**
- Bagian dari sistem utama kamar mesin (DOC: boleh menjadi bagian sistem utama). Tidak ada pelepasan dari dalam ruangan.

**D1/D2 — pintu baja self-closing**
- Ukuran: 0,8×2,0 (EST) dengan ambang. D1 di sekat dalam x 0,3–1,1; D2 di sekat dalam x 7,2–8,0.
- Kedua pintu membuka ke arah walkway geladak 2 di depan bukaan M/E.
- Vision panel kaca kawat hanya bila memiliki rating kelas-A yang sama (GEN; perlu dicek).

**L — lampu**
- 6 fitting LED kedap di deckhead y 3,9 (EST), ditambah 1 lampu darurat di atas D1.

**QCV — quick-closing valve**
- Di outlet tangki settling/service, **di luar ruangan**, dengan pull-wire/udara dari fire control station (DOC Marine Insight: dapat ditutup dari jarak jauh).
- Visual: katup bertuas merah dengan kawat atau pipa udara.

**Instrumen kecil**
- Sample cock sebelum dan sesudah tiap separator.
- Sight glass di water outlet: oli muncul di sini berarti seal hilang.
- Gauge inlet/outlet, thermometer setelah heater, dan sight glass oli gear case di dasar rangka.
- Tuas rem bowl di dekat gear (DOC: harus dilepas sebelum start).
- Pipa double-sheathed atau pipa dengan anti-spray tape di flens (DOC, Marine Insight).

## 3. Sketsa tata letak (lokal)

```
z7.0 ── sisi lambung: pipa, riser EF(0.3,6.7), pipa jatuh sludge ─────────────
z5.4  BS1   [P-LOME 2.0] [P-LOGE 3.6] [P-MDO 5.3]   [P-HFO1 7.5]   M1 ═════
      (0.8)   └──────── drip tray T1 ────────┘       T2 │
z3.4                         BS2(4.6) ═══════ M2 ═══ [P-HFO2 7.5]
            ← aisle utama / laydown z 0.8–4.6, lebar ≥2 m →
z0.0  D1(0.3–1.1) SP(1.5–3.3) WB+TB(3.7–5.5) LK(5.8–6.6) D2(7.2–8.0)
      x0 (sekat belakang: OWT)                       x8.6 (sekat depan: pipa FO, ke tangki)
```

- Walkway utama berada di depan barisan separator (z 0,8–4,6). Lebarnya lebih dari 0,8 dan juga dipakai sebagai area laydown bowl.
- Celah samping antar-separator 0,5–0,7 m hanya untuk akses tangan, bukan walkway (EST).
- Ruang tarik bowl: bowl diangkat vertikal di bawah M1/M2 lalu digeser ke BS1/BS2. Tidak boleh ada duct atau cable tray yang melintang di bawah balok.
- Jalan keluar: dua pintu di ujung yang berlawanan. Jarak terjauh ke pintu kira-kira 4 m. Pelepasan WM/CO₂, emergency stop, dan penutup damper ditempatkan di luar D1.

## 4. Hal yang mungkin belum terpikirkan pemilik

1. **ECR tepat di atas purifier room** (geladak 3, x 19,5–27,5, z 2,2–9,6). Batas antara ruang mesin kategori A dan control station biasanya menuntut isolasi A-60 (GEN; tabel SOLAS II-2/9 belum diverifikasi teksnya dalam riset ini). Duct exhaust tidak boleh lewat ECR. Riser diletakkan di x < 19,5 karena alasan ini.
2. **Lokasi tangki settling/service belum ada di brief.** Purifier room hanya bermakna bila tangki-tangki itu dekat. Usulan: dinding tangki struktural di balik sekat depan (x ≥ 28), dengan QCV dan sounding pipe terlihat dari sisi ER. Banyak aturan mensyaratkan dua service tank per jenis bahan bakar (GEN, teks belum diverifikasi).
3. **Ukuran slot LO.** Kartu memakai MAB 206S, unit kecil generasi lama. Untuk M/E dua-tak besar, bentuk ini sebaiknya ditandai sebagai bentuk perwakilan. Bisa juga dipakai untuk LO genset dan diganti unit yang lebih besar untuk M/E. Kapasitas tidak dikarang.
4. **Steam dan condensate** dari boiler (geladak 3, sisi kiri belakang) perlu jalur deckhead panjang. Warna perak/abu (uap) dan insulasi harus terlihat. Tanpa ini, heater tidak bermakna.
5. **Control air** untuk katup pneumatik berasal dari zona `udara-tekan` melalui reducing valve.
6. **Cat fines dan VLSFO.** Suhu settling tidak seragam di sumber: Wärtsilä menyebut 50–60 °C lalu heater ~80 °C, ExxonMobil menyebut settling tank 85 °C (DOC). Parameter bergantung pada bahan bakar. Jangan menuliskan satu angka sebagai fakta di label.
7. **Kebisingan**: rambu wajib pelindung telinga di D1/D2 (GEN).
8. **Bahan tur**: urutan start purifier dapat dijadikan tur "Pengoperasian". Urutannya: cek oli gear case → rem dilepas → operating water → feed pump → buka katup oli lalu steam → suhu tercapai → start → bowl menutup → change-over valve → desludge (DOC Marine Insight).

## 5. Sumber

| Sumber | Dipakai untuk | Batas |
|---|---|---|
| IACS Rec. No. 58 Rev.2 (2021) *Fire Protection of Machinery Spaces* §9, via https://www.iims.org.uk/download/153 | Ruang terpisah, sekat baja, pintu self-closing, ventilasi, deteksi, pemadam lokal otomatis + manual | Rekomendasi, bukan rule kelas tertentu |
| Steamship Mutual, *IMO fire* — https://www.steamshipmutual.com/publications/articles/safety_imofire0702 | SOLAS 10.5.6: >500 m³, "purifiers for heated fuel oil" | Artikel menyoroti kapal penumpang |
| MarineLink, *Keeping Machinery Spaces Safe* — https://www.marinelink.com/news/machinery-keeping-spaces301949 | Kapal kargo baru >2.000 GT | Tidak ada detail aktivasi |
| Marine Insight, *What to do in case of purifier room fire* — https://www.marineinsight.com/what-to-do-in-case-of-purifier-room-fire/ | Risiko api, drip tray, double sheathing, QCV jarak jauh, emergency stop di luar | Artikel populer |
| Marine Insight, *10 things to check before starting FO purifier* — https://www.marineinsight.com/tech/10-things-must-check-starting-fo-purifier/ | Operating water tank, rem, gear case, urutan heater, solenoid | Tanpa angka |
| Marine Insight, *Sludge and bilge management* — https://www.marineinsight.com/tech/sludge-and-bilge-management-onboard-ships/ | Alur sludge, ORB, IOPP | Tidak menyebut posisi tangki |
| LR ClassNews 29/16 — https://www.lr.org/en/knowledge/class-news/29-16/ | MARPOL I Reg. 12: sludge tank tanpa sambungan ke bilga | Ringkasan kelas |
| Alfa Laval, leaflet S 921–987 dan P 626–646 (alfalaval.com, PDF) | Komponen sistem, dimensi modul H1×W1×W2, berat, interval servis, CentriLock | Satuan dimensi tidak tertulis; model tertentu, bukan kapal kita |
| Wärtsilä Encyclopedia, *Fuel oil system* — https://www.wartsila.com/encyclopedia/term/fuel-oil-system | Urutan settling → heater → purifier → service | Suhu kisaran |
| ExxonMobil Marine, *Onboard fuel storage* (PDF) | Settling 85 °C, operasi paralel, throughput rendah | Tidak ada ukuran tangki |
| Merchant Navy Decoded, *Purifier overhaul procedure* dan *Mitsubishi Selfjector operation* | Urutan bongkar bowl; sealing water | Tidak ada ruang/alat angkat |

Reed's/McGeorge tidak dapat diakses langsung. Belum ada foto purifier room kapal nyata yang dianalisis ukurannya, jadi warna dan posisi masih GEN/EST sampai foto pemilik diterima.
