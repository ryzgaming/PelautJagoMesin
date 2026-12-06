# Zona `fwg` — fresh water generator dan hydrophore (R02, tahap riset)

Status: REPRESENTATIF / ESTIMATED. Penyusun: `spesialis_zona_fwg` (Claude), 3 Des 2026. Belum diperiksa QA independen.
Area dunia: geladak 2 (y 6,2), x 9,5–18,4, z 4,6–9,2, tinggi bebas 4,2 m.
Koordinat lokal: origin (x 9,5; y 6,2; z 4,6) dunia. x lokal 0–8,9 ke haluan, z lokal 0–4,6 ke kanan (0 = tepi bukaan M/E, 4,6 = sisi lambung), y lokal ke atas.
Status angka: **DOCUMENTED** = tertulis di sumber publik (§5); **ESTIMATED** = perkiraan visual/proporsi dengan alasan; **GENERIC_ONLY** = praktik umum, bukan data kapal/OEM tertentu.

## 1. Fungsi zona dan alasan lokasi

Zona ini menghasilkan air tawar dari air laut dan menyalurkannya ke kapal. FWG adalah **vacuum evaporator**: air laut dididihkan pada vakum agar cukup dipanasi jacket water (JW) M/E. Panas buang ini gratis. Uapnya dikondensasi dengan air laut lalu dipompa ke tangki air tawar. Evaporasi berlangsung pada 40–60 °C dengan vakum 85–95 % (DOCUMENTED, Alfa Laval JWP). Untuk sumber panas, JWP dapat diukur untuk JW 55–95 °C (DOCUMENTED). Hilirnya adalah sistem hydrophore yang memberi tekanan pada jaringan air tawar teknis, air minum dan air panas (calorifier).

Alasan lokasi:
- **Dekat JW M/E.** Area ini bersebelahan langsung dengan bukaan M/E (z dunia 4,4). Pipa JW masuk/keluar pendek, sehingga kehilangan panas dan jumlah sambungan panas berkurang. Outlet JW M/E dijaga sekitar 85 °C oleh katup termostatik (DOCUMENTED, MAN project guide).
- **Di atas zona `pompa-kanan`.** Pompa SW/FW dan cooler berada di bawahnya (lantai 1, x 8,5–27,5). Pipa air laut umpan, brine overboard dan JW cukup turun lurus. Ejector pump sebaiknya di lantai 1 dekat sea chest (lihat FWG-P01).
- **Bersebelahan dengan purifier room (x ≥ 19).** Purifier memakai operating water dari hydrophore. Karena itu kelompok hydrophore ditempatkan di ujung haluan area.
- **Syarat operasi:** FWG hanya dijalankan di laut lepas saat M/E berbeban. Jangan dijalankan di perairan padat, terusan, atau dalam 20 NM dari pantai, karena limbah pabrik dan kotoran dapat mencemari distilat (DOCUMENTED, Marine Insight). Instruksi Sasakura juga meminta FWG dihentikan di pelabuhan, dekat daratan dan muara karena risiko bakteri (DOCUMENTED).

Kapasitas acuan: sekitar **30 m³/hari** (ESTIMATED). Panduan MAN memberi rumus M = Qd × 0,85 × K, dengan K ≈ 0,03 untuk single-stage. Contohnya, Qd 1.080 kW menghasilkan ≈ 28 t/24 jam (DOCUMENTED). Qd M/E R02 tidak diketahui. Angka 30 m³/hari hanya kelas ukuran representatif untuk M/E dua-tak 6 silinder dan masih berada dalam rentang JWP 4–35 m³/24 jam (DOCUMENTED).

## 2. Daftar peralatan

Format posisi: x lokal × z lokal (rentang tapak). Tinggi dihitung dari lantai geladak 2. Warna pipa mengikuti keluarga warna utama ISO 14726: air tawar biru, air laut hijau, uap abu perak. Pita identifikasi tambahan mengikuti pipe schedule kapal (GENERIC_ONLY).

### Kelompok FWG (buritan area, x 0,3–3,6)

**FWG-01 — Fresh water generator (evaporator + separator + condenser dalam satu shell), 1 unit**
- Ukuran: 1,3 × 1,6 × 1,5 m (ESTIMATED). Alasan: JWP-26-C100 berukuran L 1175 × D 1495 × H 1425 mm, berat kosong 820 kg (DOCUMENTED). Ukuran dibulatkan ke atas untuk pipa dan rangka. Angka ini bukan klaim tipe OEM.
- Posisi: x 0,4–1,7, z 1,2–2,8. Pintu/tutup depan menghadap walkway utama (z 0), sehingga plate pack dapat ditarik ke walkway. Unit berada di buritan agar JW valve station dan rear walkway dapat dicapai dari cross-aisle A.
- Hulu: JW panas dari outlet M/E (air tawar), air laut umpan dan pendingin dari ejector pump.
- Hilir: distilat ke distillate pump, brine dan udara tak terkondensasi ke ejector, JW kembali ke jalur JW cooler.
- Bila gagal: produksi air tawar berhenti, sehingga kapal hanya bergantung pada stok tangki dan bunker. Kebocoran plat menyebabkan dua akibat. JW masuk ke sisi vakum, level expansion tank turun, dan bahan kimia JW (nitrit) dapat mencemari distilat. Air laut yang masuk ke sisi JW menaikkan klorida JW M/E.
- Ciri visual: shell silinder berdiri yang pendek dan gemuk di atas rangka baja. Ada tutup depan bundar berbaut banyak, kaca intip ke ruang uap, plat titanium di dalam (warna abu kusam), dan nozzle flens di belakang serta samping. Warna cat mengikuti foto pabrikan. Bila belum ada foto, pakai abu muda netral (GENERIC_ONLY).
- Alternatif bentuk: shell-and-tube ala Sasakura berbentuk silinder tinggi, pemanas di bawah dan kondensor di atas. Bila dipilih, sediakan keep-out sampai H 2,4 m (ESTIMATED).

**FWG-EJ — Brine/air ejector dua tahap, 1 unit**
- Ukuran: 1,2 × 0,25 × 0,3 m (ESTIMATED; pipa DN80–100 dengan nosel dan diffuser).
- Posisi: di belakang shell, x 0,5–1,7, z 2,8–3,1, tinggi 0,4 m. Pada JWP, ejector termasuk lingkup unit (DOCUMENTED).
- Hulu: air laut bertekanan dari FWG-P01 dan hisapan brine serta udara dari shell.
- Hilir: overboard melalui katup lambung.
- Bila gagal (nosel tersumbat atau diffuser aus): vakum hilang, suhu didih naik, produksi turun, lalu salinitas naik. Tekanan keluar ≥ 0,08 MPa menunjukkan pipa overboard tersumbat atau katup kurang terbuka (DOCUMENTED, Marine Insight troubleshooting).
- Ciri visual: pipa lurus yang menyempit lalu melebar seperti terompet dengan flens di kedua ujung. Bodi perunggu atau baja tahan karat, ditambah pressure gauge kecil di sisi keluar.

**FWG-P01 — Ejector pump (pompa air laut umpan/pendingin/ejector), 1 unit**
- Ukuran: 1,4 × 0,6 × 0,7 m (ESTIMATED; pompa sentrifugal horizontal dengan motor). Tekanan kerja 3–4 bar (DOCUMENTED, Marine Insight).
- Posisi yang disarankan: **di luar area**, lantai 1, zona `pompa-kanan` dekat sea chest kanan. Alasannya, pompa ini memiliki hisapan sendiri dari laut (DOCUMENTED, JWP) dan memerlukan NPSH positif. Koordinasikan dengan spesialis pompa. Cadangan di area ini: x 2,6–3,6, z 2,4–3,0. Cadangan ini hanya dipakai bila sea suction terpisah dapat dibuat.
- Hulu: sea chest, katup sea suction, lalu strainer.
- Hilir: condenser FWG, umpan evaporator, dan ejector.
- Bila gagal: vakum hilang dan FWG berhenti total. Pompa tidak punya cadangan bawaan, yang sering menjadi titik lemah.
- Ciri visual: pompa dan motor di atas bedplate, pipa hijau air laut, strainer tipe keranjang di sisi hisap.

**FWG-P02 — Distillate pump, 1 unit (built-on)**
- Ukuran: 0,5 × 0,3 × 0,45 m (ESTIMATED).
- Posisi: di sisi bawah depan shell, x 1,2–1,7, z 1,2–1,5. Pompa built-on pada JWP (DOCUMENTED).
- Hulu: sumur distilat di shell, melalui sight glass.
- Hilir: flowmeter, salinometer, dump valve, lalu tangki FW.
- Bila gagal: distilat menumpuk dan terlihat penuh di sight glass. Penyebabnya bisa pompa rusak, katup keluar tertutup, atau seal menghisap udara (DOCUMENTED, troubleshooting). Tekanan buang normal 0,14–0,22 MPa (DOCUMENTED, Sasakura KM30).
- Ciri visual: motor kecil vertikal, rumah pompa baja tahan karat, pipa keluar biru.

**FWG-SG — Sight glass pada hisap distillate pump, 1 unit**
- Ukuran: 0,15 × 0,1 × 0,2 m.
- Posisi: menempel di pipa hisap FWG-P02, sekitar 0,5 m di atas lantai.
- Bila buram atau pecah: level distilat tidak terbaca. Pecah di sisi vakum menyebabkan kebocoran udara dan vakum turun.
- Ciri visual: jendela kaca bundar berbingkai kuningan.

**FWG-VG — Compound/vacuum gauge, 1–2 unit**
- Ukuran: dial Ø0,1–0,15 m.
- Posisi: di puncak depan shell, sekitar 1,4 m, agar terbaca dari walkway.
- Fungsi: menunjukkan vakum. Feed dibuka setelah vakum ≥ 90 %, lalu turun ke sekitar 85 % saat evaporasi mulai (DOCUMENTED, Marine Insight). Sasakura memakai sekitar 70 cmHgV (-0,092 MPa) sebelum membuka JW (DOCUMENTED).
- Ciri visual: dial putih dengan skala merah cmHg/MPa dan pipa impuls kecil.

**FWG-FM — Flow meter distilat, 1 unit**
- Ukuran: 0,3 × 0,15 × 0,3 m.
- Posisi: di jalur distilat, x 1,8–2,1, z 1,3, tinggi 0,9 m.
- Fungsi: mencatat produksi untuk log dan menilai unjuk kerja.
- Bila gagal: produksi tidak terukur dan penurunan akibat kerak tidak terdeteksi.
- Ciri visual: penghitung angka mekanis atau rotameter tabung kaca.

**FWG-SAL — Salinometer (sel elektroda + unit indikator/alarm), 1 set**
- Sel dipasang di pipa distilat. Indikatornya berada di panel CP.
- Batas kerja: < 10 ppm menurut Marine Insight (DOCUMENTED); keluaran AQUA Blue diklaim < 2 ppm (DOCUMENTED). Setpoint kapal mengikuti manual (GENERIC_ONLY).
- Bila gagal: distilat asin bisa masuk tangki dan berlanjut ke boiler. Sel perlu diuji dengan test switch dan elektrodenya dibersihkan (DOCUMENTED).
- Ciri visual: sel kecil berulir dengan kabel abu ke panel.

**FWG-DV — Dump valve (solenoid tiga arah), 1 unit**
- Ukuran: 0,3 × 0,2 × 0,35 m.
- Posisi: setelah sel salinometer, x 2,1–2,4, z 1,3, tinggi 0,9 m.
- Fungsi: bila salinitas melampaui setpoint, distilat dibuang ke drain/bilge atau dikembalikan, tidak ke tangki. Panel mengendalikan dump valve (DOCUMENTED, JWP).
- Bila macet terbuka ke tangki: tangki FW tercemar. Bila macet ke dump: produksi terbuang.
- Ciri visual: badan katup dengan kepala solenoid hitam dan lampu indikator.

**FWG-CP — Panel kontrol/starter + salinometer, 1 unit**
- Ukuran: 0,8 × 0,4 × 1,8 m (ESTIMATED, panel berdiri).
- Posisi: x 2,6–3,4, z 1,0–1,4. Muka panel menghadap walkway agar operator melihat panel sekaligus gauge FWG.
- Hulu: daya dari MSB/grup starter.
- Hilir: motor ejector pump dan distillate pump, salinometer, dump valve, alarm ke ECR/AMS (JWP dirancang untuk kamar mesin UMS, DOCUMENTED).
- Bila gagal: semua pompa FWG berhenti dan alarm tidak terkirim.
- Ciri visual: kotak baja cat abu muda RAL 7035 (GENERIC_ONLY), lampu indikator, saklar putar, display ppm dan pelat nama.

**FWG-DOS — Chemical dosing unit (anti-scale), 1 unit**
- Ukuran: 0,6 × 0,6 × 1,2 m (ESTIMATED; tangki plastik 100–200 L dengan pompa dosing diafragma di tutupnya).
- Posisi: x 2,6–3,2, z 2,4–3,0, dicapai dari cross-aisle A. Unit ini diperlukan bila pemanas > 75 °C (DOCUMENTED, JWP).
- Hilir: pipa kecil ke jalur air laut umpan.
- Bila gagal: kerak di plat, produksi turun, dan pembersihan asam (CIP) atau bongkar plat diperlukan.
- Ciri visual: tangki putih/biru semi-transparan dengan garis level, pompa dosing kecil, selang PE dan label bahan kimia.

**FWG-JW — Stasiun katup JW (inlet, outlet, bypass) + termometer, 1 set**
- Ukuran: 1,2 × 0,4 × 1,2 m (ESTIMATED; tiga katup kupu-kupu DN80–100).
- Posisi: di belakang FWG pada rear walkway, x 0,3–1,5, z 3,4–3,8.
- Hulu: header outlet JW M/E.
- Hilir: kembali ke jalur JW cooler/katup termostatik.
- Operasi: katup dibuka pelan, outlet lebih dulu lalu inlet (DOCUMENTED, Marine Insight). Bypass dipakai untuk mengatur beban (DOCUMENTED, Sasakura).
- Bila salah operasi: JW M/E mendingin mendadak, atau FWG kepanasan dan cepat berkerak.
- Ciri visual: pipa biru berinsulasi dengan cladding aluminium dan roda tangan katup. Termometer batang dipasang di inlet dan outlet.

**FWG-SW — Pipa air laut umpan dan brine overboard**
- Pipa vertikal DN80–100 (ESTIMATED) turun di sisi lambung, x 0,5–1,0, z 4,2–4,5, ke lantai 1. Brine dibuang melalui katup overboard dengan non-return di lambung kanan.
- Bila katup overboard kurang terbuka: tekanan balik ejector naik dan vakum turun.
- Ciri visual: pipa hijau, label arah aliran dan "OVERBOARD".

### Kelompok hydrophore dan air minum (haluan area, x 4,5–8,8)

**FW-HT — Hydrophore tank air tawar, 1 unit**
- Volume sekitar 1,0 m³ (DOCUMENTED, SAMK "around 1.0 m3").
- Ukuran: Ø1,0 × 2,2 m termasuk kaki (ESTIMATED; silinder tegak dengan kepala dished).
- Posisi: x 4,5–5,5, z 2,3–3,3. Tangki ini berada paling dekat purifier room, yang menjadi konsumen operating water.
- Hulu: FW-P01/02 dan udara tekan (service air) untuk bantalan.
- Hilir: air dingin akomodasi, calorifier, purifier, STP, expansion tank, OWS, serta kran FW di kamar mesin (DOCUMENTED, SAMK).
- Bila gagal (kehilangan bantalan udara): pompa start-stop terlalu sering (short-cycling) dan tekanan berfluktuasi.
- Ciri visual: tabung biru atau abu dengan gelas level vertikal, pressure gauge, safety valve, dan katup udara di puncak.

**FW-P01/P02 — Pompa hydrophore FW, 2 unit (duty/standby)**
- Ukuran: masing-masing 0,5 × 0,5 × 1,0 m (ESTIMATED; pompa sentrifugal inline vertikal).
- Posisi: x 4,5–5,0 dan 5,0–5,5, z 1,1–1,6, di depan tangki dan menghadap walkway.
- Hulu: tangki FW.
- Hilir: FW-HT.
- Operasi: start/stop otomatis menurut tekanan hydrophore (DOCUMENTED).
- Bila keduanya gagal: tekanan air di seluruh kapal hilang.
- Ciri visual: motor tegak di atas rumah pompa, pressure switch, dan pipa biru.

**DW-HT + DW-P01/P02 — Hydrophore air minum + 2 pompa**
- Ukuran: tangki Ø0,7 × 1,7 m (ESTIMATED, sekitar 0,4–0,5 m³). Pompa 0,4 × 0,4 × 0,8 m.
- Posisi: tangki x 5,7–6,4, z 2,5–3,2. Pompa x 5,7–6,05 dan 6,05–6,4, z 1,1–1,5.
- Hulu: tangki air minum (terpisah, DOCUMENTED SAMK).
- Hilir: filter, UV, mineraliser, lalu kran minum akomodasi dan fountain kamar mesin (DOCUMENTED).
- Ciri visual: seperti FW-HT tetapi lebih kecil, dengan label "DRINKING WATER".

**DW-TR — Skid pengolahan air minum (filter cartridge, UV sterilizer, mineraliser/re-hardening filter), 1 skid**
- Ukuran: 0,8 × 1,6 × 1,8 m (ESTIMATED).
- Posisi: x 6,6–7,4, z 1,1–2,7. UV reactor dipasang horizontal setinggi mata agar lampu indikatornya terlihat dari walkway.
- Fungsi: distilat terlalu murni, terasa hambar dan korosif. Mineraliser menambah mineral. UV atau silver-ion membunuh bakteri. Air dari darat tidak melewati sterilizer, sehingga harus diperiksa terpisah (DOCUMENTED, SAMK).
- Bila gagal: air minum tidak steril, dan risiko kesehatan kru langsung muncul.
- Ciri visual: tabung UV baja tahan karat Ø0,15 × 1,0 m dengan kepala lampu dan kabel, 2–3 housing filter transparan atau putih, serta silinder mineraliser biru.

**HW-CAL + HW-P — Calorifier (pemanas air domestik) + pompa sirkulasi air panas**
- Ukuran: calorifier Ø0,9 × 2,2 m (ESTIMATED). Pompa 0,4 × 0,4 × 0,6 m.
- Posisi: calorifier x 7,7–8,6, z 2,3–3,2. Pompa x 7,7–8,1, z 1,1–1,5.
- Hulu: FW-HT, uap dari boiler (geladak 3) melalui katup pengatur suhu, dan elemen listrik.
- Hilir: loop air panas akomodasi, kembali ke pompa sirkulasi.
- Operasi: pompa sirkulasi dijalankan sebelum uap dibuka. Katup uap outlet dibuka dulu, lalu inlet perlahan untuk mencegah water hammer. Elemen listrik dapat rusak dalam beberapa menit bila dinyalakan tanpa air (DOCUMENTED, SAMK).
- Bila gagal: tidak ada air panas, atau terjadi tekanan lebih tanpa safety valve.
- Ciri visual: tabung berinsulasi dengan cladding aluminium, kotak terminal elemen listrik di bawah samping, pipa uap abu perak dengan steam trap, termometer dan safety valve.

## 3. Sketsa tata letak (tampak atas, lokal)

```
z=4,6 lambung |== pipa SW/brine, riser JW, riser FW/air panas ke akomodasi ===========|
z=4,2         | rear walkway 0,8 m (x 0,3–8,8) — JW valve station di x 0,3–1,5      |
z=3,4         | [EJ ] |   |[DOS]|   |[FW-HT][DW-HT]        [HW-CAL]                |
              | [FWG-01]  | [P01*]  |  Ø1,0   Ø0,7  [DW-TR ]  Ø0,9                  |
z=1,2..1,0    | [FM][SAL][DV]|[CP ]|   |[P][P] [p][p]  [skid]  [HW-P]                |
z=0           | walkway utama 1,0 m + zona tarik plate pack (x 0–8,9)                |
              x0   0,4  1,7 2,5 2,6 3,6 4,5        6,4  6,6  7,4 7,7    8,8
                      aisle A   aisle B
— railing bukaan M/E (z dunia 4,4) —
```

- Walkway utama: z 0–1,0 sepanjang area, di sisi railing bukaan M/E. Lebar 1,0 m (≥ 0,8 m).
- Cross-aisle A: x 1,7–2,5 (0,8 m). Cross-aisle B: x 3,6–4,5 (0,9 m). Rear walkway: z 3,4–4,2 (0,8 m). Semua tangki dan katup dapat dicapai dari dua sisi.
- **Ruang tarik plate pack:** z 0–1,2 di depan FWG-01 (x 0,2–1,9) wajib kosong, tanpa pompa, panel atau pipa rendah. Pasang pad eye atau rel angkat di deckhead di atas x 1,0, z 0,8, tinggi lokal sekitar 3,9 m (ESTIMATED, sekitar 1 t SWL untuk tutup dan plate pack). Lembar JWP memuat "service area" (SD > D sekitar 0,5 m), tetapi tidak menjelaskan arti angkanya. Jarak bebas resmi harus diambil dari manual instalasi.
- Ruang tarik elemen calorifier: 0,9 m di sisi walkway (ESTIMATED).
- Pipa atas: tinggi lokal 2,6–4,0 untuk header FW, uap ke calorifier, kabel tray. Pipa JW panas diberi insulasi dan dijauhkan dari panel listrik.
- Akses: kedua ujung walkway terhubung ke area arsitek di buritan (x dunia < 9,5) dan ke pintu purifier room di haluan. Satu tangga ke lantai 1 di dekat cross-aisle B disarankan untuk pergi ke ejector pump.

## 4. Hal penting yang mungkin belum terpikirkan pemilik

1. **FWG hanya hidup bila M/E berjalan berbeban.** Saat berlabuh, di pelabuhan atau di dekat pantai, produksi nol. Kapasitas tangki FW/air minum dan bunker darat tetap wajib ada. Opsi pemanasan uap closed circuit dari boiler juga ada (DOCUMENTED, JWP).
2. **FWG mengganggu suhu JW M/E.** Menyalakan FWG mendadak mendinginkan JW. Katup termostatik M/E mengompensasi, tetapi start dan stop harus perlahan. Tur dapat menampilkan JW yang "dipinjam" FWG, lalu kembali ke cooler.
3. **Air FWG tidak langsung layak minum.** Distilat perlu mineraliser dan disinfeksi. Kebocoran plat dapat membawa bahan kimia JW (nitrit) ke distilat, dan salinometer **tidak** mendeteksinya karena hanya mengukur konduktivitas. Usulan ini GENERIC_ONLY dan perlu dicocokkan dengan manual: label tur menyarankan uji kimia berkala.
4. **Tangki FW teknis dan air minum dipisah**, dan pipanya tidak boleh tersambung silang dengan sistem non-potable (GENERIC_ONLY). Lokasi tangki belum ditentukan pada brief R02. Arsitek perlu menempatkannya, misalnya di sisi buritan atau double bottom, jauh dari tangki minyak.
5. **Kualitas air laut menentukan produksi.** Data JWP berdasarkan air laut 32 °C (DOCUMENTED). Di perairan tropis yang hangat, kondensasi melemah dan output turun. Produksi di atas rating meningkatkan kerak (DOCUMENTED, Sasakura).
6. **Ejector pump adalah titik tunggal kegagalan.** Pertimbangkan sambungan darurat dari sistem SW utama (GENERIC_ONLY).
7. **CIP/pembersihan asam:** sediakan titik sambung dan ruang drum kimia di dekat aisle A.
8. **Drain dan bottom blow** dialirkan ke bilge atau tangki drain lewat pipa turun. Jangan membuka bottom blow untuk memecah vakum karena dapat merusak deflector (DOCUMENTED). Vacuum breaker valve harus terlihat di puncak shell.
9. **Varian kamar mesin kecil (M/E empat-tak + gearbox).** Panas JW kecil, sehingga FWG mengecil. Unit seperti AQUA Blue Mini (1–15 m³/hari, DOCUMENTED) atau **RO** bisa dipakai. Pada RO, pompa tekanan tinggi mendorong air laut melewati membran. Pre-filter 40–50 µm → 5 µm, dengan UV di antaranya untuk plant besar. Single-pass menghasilkan < 500 ppm TDS, dan air boiler (< 20 ppm) perlu double-pass (DOCUMENTED, Wärtsilä). RO tidak bergantung pada beban M/E. Marine Insight mencatat RO lebih banyak di kapal penumpang karena biaya dan perawatan membran.
10. **Kartu sambungan wajib (aturan kamar mesin).** Usulan ID port FWG-01: `jw_masuk`, `jw_keluar`, `sw_masuk` (dari ejector pump), `brine_keluar` (overboard), `distilat_keluar`, `dosing_masuk`, `drain`. Usulan untuk FW-HT: `fw_masuk`, `fw_keluar`, `udara_masuk`. Semua DN ESTIMATED dan perlu didaftarkan di DAFTAR-MESIN melalui PR.
11. **Label tur (draf ≤ 12 kata):** "Panas jacket water M/E mendidihkan air laut dalam vakum." / "Salinometer membuang distilat asin sebelum masuk tangki." Label masih perlu diperiksa `spesialis_bahasa_maritim`.

## 5. Sumber

| Judul | URL | Dipakai untuk | Batas bukti |
|---|---|---|---|
| Alfa Laval, *Desalt JWP-26-C series* (lembar produk) | https://alfalaval.com/globalassets/documents/products/process-solutions/fresh-water-solutions/single-stage-fresh-water-generator/desalt-jwp-26-c-series.pdf | Kapasitas 4–35 m³/24 jam, JW 55–95 °C, evaporasi 40–60 °C / vakum 85–95 %, dimensi C80/C100, lingkup (ejector, pompa distilat built-on, panel, salinometer, dump valve, dosing > 75 °C), air laut 32 °C | Dimensi untuk tipe itu saja. Arti kolom "SD/service area" tidak dijelaskan |
| Alfa Laval, *AQUA Blue* (halaman produk) | https://www.alfalaval.com/products/process-solutions/fresh-water-generation/single-stage-fresh-water-generator/aqua-blue/ | Rentang 1–60 m³/hari, < 2 ppm, plat titanium, CIP, Mini E1 1–15 m³/hari | Klaim pemasaran, tanpa dimensi |
| Marine Insight, *Generating Freshwater on Ship: Fresh Water Generator Explained* | https://www.marineinsight.com/guidelines/converting-seawater-to-freshwater-on-a-ship-fresh-water-generator-explained/ | Urutan start/stop, vakum 90 %/85 %, pompa 3–4 bar, < 10 ppm, aturan 20 NM, RO vs evaporator | Artikel edukasi umum; ada inkonsistensi suhu JW (60/70 °C) |
| Marine Insight, *Troubleshooting Marine Freshwater Generators* | https://www.marineinsight.com/guidelines/troubleshooting-marine-freshwater-generators/ | Mode gagal ejector, salinitas tinggi, distillate pump, bottom blow | Umum, tidak spesifik tipe |
| SAMK Moodle, *Operation procedure FWG Sasakura KM30* | https://samkmoodle.samk.fi/mod/page/view.php?id=22072 | Prosedur shell-and-tube, -0,092 MPa, 45–60 °C, distilat 0,14–0,22 MPa, larangan dekat pantai/muara | Materi ajar; dimensi dan kapasitas tidak tersedia |
| SAMK Moodle, sistem air tawar/air minum | https://samkmoodle.samk.fi/mod/page/view.php?id=22050 | Hydrophore sekitar 1,0 m³, pompa duty/standby, cabang air minum (UV, mineraliser, silver-ion), daftar konsumen | Tekanan setpoint tidak disebut |
| SAMK Moodle, calorifier uap | https://samkmoodle.samk.fi/mod/page/view.php?id=22077 | Urutan operasi calorifier, peringatan elemen listrik | Tidak ada dimensi/setpoint |
| MAN Energy Solutions, project guide two-stroke (bab FWG) | https://man-es.com/applications/projectguides/2stroke/content/199151330.pdf | Rumus M = Qd × 0,85 × K, contoh 28 t/24 jam, JW 85 °C | Qd M/E R02 tidak diketahui |
| Wärtsilä, *Reverse osmosis* | https://wartsila.com/waw/freshwater/reverse-osmosis | Pre-filter, UV, single/double pass, 20–1000 t/hari | Tekanan membran tidak disebut |
| Jinbo Marine, listing "Sasakura 25 t/day" (ZFSG25) | https://www.jinbomarine.com/pdf/SASAKURA-25ton-day-Marine-Fresh-Water-Generator | Pembanding envelope shell-and-tube 2,13 × 1,3 × 1,9 m | **Listing penjual**, keaslian merek diragukan; hanya pembanding kasar |

Tidak terbaca: manual instalasi JWP-26 (alphahellas.gr, izin tidak dijawab). Halaman Wilhelmsen tentang air minum tidak memuat angka. Foto FWG nyata belum diperoleh dalam sesi ini. Warna cat unit masih GENERIC_ONLY sampai foto pemilik atau pabrikan tersedia.
