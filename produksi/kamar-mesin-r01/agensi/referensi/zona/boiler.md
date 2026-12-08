# Zona `boiler` — rancangan riset R02

Status: RISET / ESTIMATED. Disusun `spesialis_zona_boiler` (Claude), 3 Des 2026. Belum diperiksa QA independen. Tidak ada angka OEM yang dipakai sebagai ukuran model.

Area (dunia): geladak 3, y = 10,6; x 0,5–9,0; z -9,8 sampai -3,0; tinggi bebas 4,2 m. Uptake M/E vertikal di x 6, z 0.
Koordinat lokal dipakai di bawah: origin = (x 0,5; y 10,6; z -9,8). Konversi: x_dunia = 0,5 + x; z_dunia = -9,8 + z; y_dunia = 10,6 + y. Area lokal: x 0–8,5 (ke haluan), z 0–6,8 (z = 0 sisi lambung kiri, z = 6,8 tepi ke arah M/E).

Penanda: **DOCUMENTED** = angka tertulis di sumber publik (bukan untuk ukuran model kita); **GENERIC_ONLY** = praktik umum tanpa angka pabrikan; **ESTIMATED** = estimasi visual koordinator/spesialis dengan alasan.

## 1. Fungsi zona dan alasan lokasi

**Fungsi.** Zona ini adalah "dapur uap" kapal. Auxiliary boiler oil-fired dan exhaust gas economizer (EGE) membuat steam jenuh tekanan rendah untuk:

- pemanasan HFO di tangki dasar ganda, settling dan service tank agar viskositasnya cukup untuk dipompa;
- heater purifier HFO/LO (zona `purifier`, geladak 2) dan FO heater sebelum M/E;
- steam tracing pipa bahan bakar, calorifier air panas akomodasi, galley dan laundry;
- pada tanker: cargo heating dan tank cleaning (Marine Insight, sumber S3).

Bila steam hilang, HFO mengental, purifier berhenti memanaskan, dan M/E harus pindah ke MDO/MGO. Kasus Gard (S5) mencatat kapal off-hire sekitar tiga minggu dan M/E pindah dari HFO ke diesel setelah boiler rusak akibat oli di feed water.

**Kenapa di geladak 3, kiri belakang (alasan yang dapat diperiksa):**

1. *Jalur gas buang pendek.* Flue boiler dan escape pipe safety valve harus naik ke funnel. Geladak 3 berada tepat di bawah deckhead (y 15) dan casing. Dari sini flue cukup menembus satu deckhead. Kalau boiler ada di lantai 1, cerobongnya akan melewati tiga geladak.
2. *Dekat uptake M/E.* EGE dipasang di jalur gas buang setelah turbocharger, "near the engine top or in the funnel" (S6). Pipa sirkulasi boiler ↔ EGE jadi pendek. Uptake di x 6, z 0 berjarak sekitar 1,2 m (x) dan 5,5 m (z) dari pusat boiler usulan.
3. *Hot well di atas feed pump.* Air feed bersuhu >85 °C (S4) cenderung flash di suction. Cascade tank diletakkan di stand dan pompa di bawahnya supaya suction mendapat tekanan statis positif. Sebaiknya pompa dan tangki berada di geladak yang sama.
4. *Stabilitas: bukan alasan.* Boiler di atas justru menaikkan KG. Contoh: massa operasi sekitar 30 t (orde besarnya dari contoh Saacke CMB-VS: dry 20,3 t + air 11,2 m³, S8) dinaikkan sekitar 9 m. Momennya ≈ 270 t·m. Pada kapal dengan displacement 50.000 t (ESTIMATED), kenaikan KG hanya ≈ 0,005 m, jadi dapat diabaikan. Lokasi dipilih karena jalur gas, ruang dan panas, bukan karena stabilitas.
5. *Udara pembakaran hangat.* Udara di bagian atas kamar mesin sudah hangat, sehingga baik untuk FD fan.

**Keputusan penting: boiler oil-fired + EGE terpisah, bukan composite.** Composite boiler (Aalborg OC, Saacke CMB-VS) dilalui gas buang M/E sehingga harus berdiri tepat di jalur uptake (x 6, z 0), bukan di area z -9,8..-3,0. Contoh CMB-VS untuk M/E 6S50MC-C memiliki dimensi 2710 dan 6120 mm (S8, label sumbu tidak jelas). Bila 6,12 m adalah tinggi, unit itu tidak muat dalam tinggi bebas 4,2 m. Untuk zona ini dipilih boiler vertikal oil-fired (kelas seperti Aalborg OS, 1,6–6,5 t/h, ≤10 bar(g), **DOCUMENTED** S1) dan EGE forced circulation di casing. Dalam susunan ini boiler oil-fired berfungsi sebagai steam drum EGE (prinsip Aalborg Micro, S2).

## 2. Daftar peralatan

Semua ukuran **ESTIMATED**, kecuali bila ditandai lain. Tinggi bebas 4,2 m memaksa boiler kelas kecil–menengah (bulk carrier/container).

| Tag | Nama (jml) | L×W×H (m) dan alasan | Posisi lokal (x; z) dan alasan | Hulu → hilir (media) | Bila gagal | Ciri visual |
|---|---|---|---|---|---|---|
| B-01 | Auxiliary boiler vertikal oil-fired (1) | Ø2,1 × 3,9 termasuk plinth 0,3 dan mounting atas. Muat di bawah 4,2 m dengan sisa ruang untuk flange flue; proporsi kelas ±2 t/h. Ukuran OEM tidak diketahui | Pusat (4,3; 4,3), tapak x 3,25–5,35, z 3,25–5,35. Dekat sisi dalam supaya flue lurus ke casing dan pipa ke EGE pendek | Feed water dari FWP → feed check valve. FO dari FOU. Udara dari FD. Steam → main steam stop valve → SDH. Gas → F-01 | Steam hilang, HFO tidak dapat dipanaskan. Low water menyebabkan tube/plat overheat. Furnace explosion bila fuel masuk tanpa nyala | Shell silinder berbalut insulasi dengan cladding aluminium/galvanis berpanel bersambung paku keling. Top plate rata/kubah. Manhole/inspection door oval berbaut di bawah dan di samping. Pelat nama. Plinth/kaki baja abu-abu |
| B-01-SV | Safety valve ganda (2, set pressure berbeda sedikit) | Tiap Ø0,25 × 0,6 di top | Di top, sisi lambung | Steam drum → escape pipe naik ke funnel | Tekanan berlebih bisa menyebabkan shell pecah. SOLAS: ≥2 safety valve (S7) | Body cor merah/abu, tuas easing gear dengan tali tarik ke lantai, escape pipe Ø0,15 naik menembus deckhead, drain kecil di kaki |
| B-01-MSV | Main steam stop valve (1) + aux steam stop (1) | Handwheel Ø0,35 | Di top, sisi lambung (arah SDH) | Steam space → SDH-01 | Tanpa isolasi, steam tidak dapat diputus dari header | Globe valve tipe screw-down non-return (S6) dengan handwheel; extension spindle ke platform |
| B-01-GG | Gauge glass (2) + transmitter level | 0,15 × 0,1 × 0,9 tiap unit | Kuadran belakang, sisi dalam (menghadap posisi operator dan BCP), pusat glass y ≈ 2,3 | Water/steam space ↔ glass; drain ke tundish | Level salah dibaca, sehingga low water atau carry-over | Kaca vertikal berpelindung, valve atas/bawah/drain dengan rantai, lampu di belakang glass |
| B-01-BD | Blowdown bottom (cock + valve seri) & scum valve | Kecil | Kaki shell, kuadran lambung belakang | Dasar/permukaan air → overboard ship-side valve atau BDT-01 | Endapan dan TDS naik, terjadi foaming/carry-over. Valve bocor membuat level turun | Dua valve seri pada pipa pendek di kaki boiler, kunci/handle lepas (T-key), pipa ke lambung |
| BR-01 | Burner (1) + windbox | 1,0 × 0,8 × 0,9 | x 2,35–3,25; z 3,9–4,7; pusat y 1,1. Di muka belakang furnace, menghadap posisi operator | FO dari FOU-01, udara dari FD-01 → furnace | Tidak ada steam. Flame failure tanpa purge berisiko ledakan | Rumah burner abu muda, flame eye, igniter, engsel swing-out, selang FO fleksibel berbalut braid |
| FD-01 | Forced draught fan (1) | 1,2 × 1,2 × 1,5 | x 1,9–3,1; z 1,6–2,8. Dekat burner, ducting pendek | Udara kamar mesin → duct → windbox BR-01 | Burner trip. Stop darurat dari luar ruang (GENERIC_ONLY) | Kipas sentrifugal berrumah keong, motor horizontal, guard kawat, duct persegi |
| FOU-01 | Boiler FO pump & heater unit (1 skid; 2 pompa) | 1,8 × 1,0 × 1,3 | x 0,3–2,1; z 0,3–1,3. Di sisi lambung, jauh dari muka panas | HFO service tank / MDO (cold start, tanpa steam) → filter → pompa → heater → BR-01 | Burner tidak dapat menyala atau HFO terlalu kental | Skid pompa roda gigi ganda, filter duplex, heater tubular, pipa FO coklat (ISO 14726), spray shield di flange |
| BCP-01 | Boiler control panel (1) | 1,2 × 0,5 × 2,0 | x 0,0–0,5; z 4,7–5,9, menempel sekat belakang dan menghadap ke haluan. Operator melihat burner dan gauge glass sekaligus | Sensor level/tekanan/flame → BMS → ECR alarm | Tidak ada proteksi trip (low-low level, flame failure, high pressure) | Lemari baja krem/abu, mimic, lampu, tombol E-stop merah, layar kecil |
| FWP-01/02 | Feed water pump (2: duty/standby) | Tiap 0,7 × 0,7 × 1,0 | x 6,6–7,3 dan 7,6–8,3; z 2,3–3,1. Di bawah dan dekat CT-01 agar suction pendek dan berhead positif | CT-01 → feed check valve B-01 (via kontrol level) | Level turun, burner trip low-low | Pompa vertikal multistage, motor di atas, cat hijau pompa/abu, pipa feed hijau-biru (air tawar) |
| CT-01 | Cascade/hot well tank + observation tank (1) | 2,0 × 1,6 × 1,6 di atas stand 0,5 | x 6,5–8,4; z 0,3–2,1. Sisi lambung depan, ruang observasi menghadap gang W2 | Condensate kotor (heater FO/LO/purifier) → observation → settling → filter → hot well → FWP. Condensate bersih langsung masuk hot well (S4) | Oli lolos ke boiler: plat retak, pin tube meleleh (S5) | Tangki persegi berbalut insulasi, sight glass berlampu di ruang observasi, manhole atas, vent pipe tegak, skimming funnel + valve ke bilge, sensor oli, katup diverter 3-arah |
| DC-01 | Atmospheric/drain cooler (1) | 1,8 × 0,5 × 0,5 | Di bracket di atas CT-01, y 2,6–3,1 | Drain/dump steam → DC-01 → CT-01; LT FW pendingin masuk/keluar | Condensate terlalu panas dan flash di suction; steam lepas di vent | Shell-and-tube horizontal, pipa FW pendingin, termometer |
| CDU-01 | Chemical dosing unit (1) | 0,8 × 0,6 × 1,2 | x 7,6–8,4; z 4,3–5,0 | Bahan kimia → pompa dosis → hot well/feed line | Korosi, kerak, oksigen terlarut | Tangki plastik putih/biru bertakaran, pompa diafragma kecil, label bahaya, ember/corong |
| SC-01 | Sample cooler + titik uji (1) | 0,4 × 0,3 × 0,8 di stand 1,2 | x 6,6–7,0; z 4,3–4,8, mudah dicapai dari gang | Boiler water → coil cooler (FW) → kran sampel | Tidak ada data chloride/alkalinity/TDS untuk menentukan blowdown | Silinder kecil dengan coil, kran kuningan, wastafel/funnel, lemari test kit |
| CP-01/02 | EGE circulation pump (2) | Tiap 0,7 × 0,6 × 0,9 | x 6,6–7,3 dan 7,6–8,3; z 3,3–4,1 | Air jenuh dari B-01 → EGE → campuran uap-air → steam space B-01 (S2) | Tube EGE kering dan soot fire. Pompa harus jalan saat M/E jalan (S6b, S10) | Pompa sentrifugal horizontal, pipa berinsulasi naik ke deckhead |
| SDH-01 | Steam distribution header (1) | 3,0 × 0,35 × 0,4 + valve cabang | x 3,3–6,3; z 0,15–0,55; garis tengah y 1,7 (handwheel terjangkau). Menempel gading sisi lambung | Main steam → cabang: tangki HFO, settling/service, heater purifier (geladak 2 haluan kanan), FO heater M/E, tracing, calorifier, EGE soot blower, [cargo heating hanya tanker] | Satu cabang bocor tidak boleh mematikan semua cabang | Header berbalut aluminium, deretan globe valve dengan plat nama cabang, pressure gauge, drain trap di ujung bawah, pipa steam perak (berinsulasi) dengan pita kode ISO 14726 |
| BDT-01 | Blowdown tank (opsional; 1) | Ø0,7 × 1,1 | Pusat (3,9; 2,1) | Blowdown B-01 → BDT (vent ke atas) → cooler → bilge/overboard | Air panas bertekanan langsung ke pipa overboard, risiko water hammer | Silinder tegak kecil, vent pipe naik, drain bawah |
| EGE-01 | Exhaust gas economizer (1) — **di luar area** | Kelas Aalborg Micro: Ø1,07–1,99 m, tinggi 1,65–4,28 m termasuk insulasi (DOCUMENTED S2, hanya rentang produk). Model kita: Ø2,0 × 3,5 (ESTIMATED) | **Dunia** x 6, z 0, y ≈ 15,5–19 di casing, setelah turbocharger dan sebelum silencer/spark arrestor (S6) | Gas buang M/E dan air sirkulasi CP | Soot fire (kasus Iron Flinders, S10). Tube bocor | Silinder berinsulasi perak di dalam trunk, bellows atas/bawah, pintu inspeksi, soot blower, drain water washing ke tangki |
| F-01 | Flue/chimney boiler (1) | Ø0,65 (ESTIMATED: proporsional dengan boiler) | Dari top B-01 → bellows → menembus deckhead → casing → funnel (pipa terpisah dari uptake M/E) | Gas buang boiler → atmosfer | Gas bocor ke ruang: panas dan CO | Pipa berinsulasi perak, bellows, damper/flap, label |
| INS | Insulasi | Tebal tampak 0,08–0,12 m | Boiler, flue, steam line, CT-01 | — | Permukaan panas menjadi sumber nyala bagi semburan FO | Cladding aluminium/galvanis dengan sambungan tumpang dan paku keling, sedikit kusam; bagian flange berselubung |
| PL-01 | Platform servis atas + tangga | Grating 1,3 × 2,5 di y 1,9; tangga vertikal | x 4,3–5,6; z 3,0–5,6 (setengah depan boiler); tangga di x 4,6–5,2, z 5,4–5,9 dari W1 | Akses ke MSV, SV, air vent | — | Grating galvanis, handrail kuning, toe plate, tangga kuning |

## 3. Sketsa tata letak (lokal, tampak atas; x → haluan, z ↑ ke M/E)

```
z 6,8 ┌───────────────────────── W1 walkway 0,9 m (menuju sisi turbo M/E) ─────────────┐
z 5,9 │BCP│ ·opr·  ladder▓           │ W2 │ SC   CDU                                    │
      │   │ ·  ·  ┌─────────┐        │gang│                                             │
z 4,7 │   │[zona tarik][BR]│  B-01   │PL │0,8 │ CP-01  CP-02                              │
z 3,9 │   │ burner 1,55 │  │ Ø2,1    │   │ m  │                                           │
      │       ┌────┐      └─────────┘    │    │ FWP-01 FWP-02                             │
z 2,3 │       │FD  │     (BDT)           │    │ ┌──────────── CT-01 + obs ──┐             │
z 1,3 │ FOU-01└────┘                     │    │ │  (DC-01 di atasnya)       │             │
z 0,15│▒▒▒▒▒▒▒▒▒  SDH-01 header y 1,7 ▒▒▒▒▒▒▒▒▒│ └───────────────────────────┘             │
z 0   └─ sisi lambung kiri ──────────────────────────────────────────────────────────────┘
      x 0                2,35  3,25     5,35  5,6 6,4                                  8,5
```

- **Walkway:** W1 di z 5,9–6,8 (0,9 m), sepanjang area. Gang ini juga menjadi akses ke sisi turbocharger M/E. W2 di x 5,6–6,4 (0,8 m), dari W1 ke sisi lambung, untuk akses CT-01, pompa dan SDH. Ruang operator x 0,5–1,5 di depan BCP. Celah servis boiler ke W2 adalah 0,25 m. Mounting depan tidak boleh menonjol masuk ke W2.
- **Ruang tarik burner:** x 0,8–2,35; z 3,7–4,9 (≥1,5 m) harus bebas. Tandai garis kuning-hitam di lantai. Beam/lifting lug di deckhead di atas burner, FWP dan CP untuk mengangkat motor.
- **Akses masuk:** dari geladak 3 bagian depan (x > 9) dan W1. Tangga dari geladak 2 perlu dikoordinasikan dengan zona `genset` di bawahnya. Usul bukaan tangga x 7,3–8,5, z 5,0–5,9 bila tidak bentrok (perlu keputusan arsitek).
- **Pipa atas:** steam, flue, escape pipe SV dan riser EGE berada di pita y 3,2–4,2 lokal. Jalur ini tidak boleh melintas di atas ruang tarik burner pada ketinggian <2,1 m.

## 4. Hal penting yang mungkin belum terpikirkan pemilik

1. **Incinerator sebaiknya bertetangga.** Incinerator juga perlu flue ke funnel. Ia membakar sludge dari purifier dan waste oil, dan memerlukan waste oil service tank yang dipanaskan steam. Usul lokasi: geladak 3 kanan belakang (x 0,5–9, z +3..+9,8), simetris dengan boiler terhadap uptake dan berbagi casing. Pembakaran sludge wajib dicatat di Oil Record Book (S9).
2. **Local application fire-fighting (water mist).** Sistem ini wajib untuk boiler front, incinerator dan purifier HFO pada kapal yang dibangun sejak 1 Juli 2002 (Wärtsilä, S11; ambang ukuran tidak disebut di sumber). Tampakkan nozzle water mist dan pipa merah di atas BR-01.
3. **Remote stop.** FD fan dan pompa FO boiler harus bisa dihentikan dari luar ruang, dan tangki FO perlu quick-closing valve (GENERIC_ONLY). Cukup tampakkan tombol stop di W1/ECR.
4. **Tanker berbeda kelas.** Cargo heating di tanker biasanya memakai boiler watertube yang jauh lebih besar. Contoh Saacke FMB-VM 6–25 t/h berdimensi 5,3–8,2 m pada sisi terbesar dan dry weight 12,5–29,7 t (DOCUMENTED S12). Unit seperti itu tidak muat di 4,2 m. Bila pemilik memilih varian tanker, zona harus dua geladak atau berada di casing.
5. **Pemisahan condensate.** Condensate dari heater FO/LO dan cargo/tank heating adalah condensate "kotor" dan wajib melewati observation tank. Alarm sensor oli yang dicabut pernah membuat kerusakan tidak terdeteksi (S5). Narasi tur sebaiknya menunjukkan sight glass berlampu.
6. **EGE butuh drain water washing** ke tangki/bilge dan soot blower. Kasus Iron Flinders terjadi karena tidak ada fasilitas water washing, alarm uptake high temp tidak tersambung, dan sirkulasi feed water dihentikan (S10).
7. **Purifier heater jauh.** Zona purifier berada di geladak 2 haluan kanan (x 19–27,6). Pipa steam dan condensate return harus melintasi kamar mesin. Rute perlu diserahkan ke `spesialis_jalur_fluida`.
8. **Whistle steam** (bila kapal memakai suling uap) dan sambungan steam untuk tank cleaning keluar dari header yang sama.
9. **Kontrol/alarm ke ECR** (geladak 3, kanan depan). Rute kabel dari BCP-01 menyeberang di atas M/E.

## 5. Sumber

| No | Judul / URL | Dipakai untuk | Batas bukti |
|---|---|---|---|
| S1 | Alfa Laval, *Aalborg OS* — https://www.alfalaval.co.uk/products/heat-transfer/boilers/oil-gas-fired-steam-boiler/aalborg-os/ | Kelas boiler vertikal oil-fired 1,6–6,5 t/h, ≤10 bar(g), burner KBE; preassembled + control panel | Tanpa dimensi; tidak dipakai untuk ukuran model |
| S1b | Alfa Laval, *Aalborg OC* — https://alfalaval.com/products/heat-transfer/boilers/oil-gas-fired-composite-steam-boiler/aalborg-oc | Definisi composite boiler, 0,75–5 t/h oil-fired, 9 bar(g), burner berengsel | Tanpa dimensi |
| S2 | Alfa Laval, *Aalborg Micro* — https://www.alfalaval.com/products/heat-transfer/boilers/exhaust-gas-economizers/aalborg-micro/ | Prinsip forced circulation (boiler oil-fired = steam drum), rentang Ø/tinggi EGE | Produk untuk auxiliary engine/M/E kecil; hanya rentang |
| S3 | Marine Insight, *Why boilers are used on ships* — https://www.marineinsight.com/tech/boiler/boilers-are-used-on-ships | Konsumen steam, cargo heating tanker | Umum |
| S4 | Dieselship, *Hotwell or boiler feed water cascade tank* — https://dieselship.com/marine-technical-articles/marine-engineering-knowledge-general/marine-boilers/hotwell-or-boiler-feed-water-cascade-tank | Kompartemen cascade tank, sight glass berlampu, skimming, >85 °C | Artikel komunitas; angka suhu berbeda (85/90 °C) |
| S5 | Gard, *Problems caused by oil in boiler feed water system* — https://gard.no/insights/problems-caused-by-oil-in-boiler-feed-water-system | Akibat oli di feed water, alarm observation tank | Satu kasus |
| S6 | Marine Insight, *Boiler mountings – a comprehensive list* — https://www.marineinsight.com/tech/boiler/boiler-mountings-a-comprehensive-list/ | Daftar mounting: SV berpasangan, gauge glass berpasangan, blowdown, scum, sample cooler, low-low level | Generik, bukan per model |
| S6b | Marine Insight, *Exhaust gas system of main engine* — https://www.marineinsight.com/main-engine/exhaust-gas-system-of-main-engine-on-ship/ | Lokasi EGB "near the engine top or in the funnel", urutan silencer/spark arrester, bellows | Generik |
| S7 | Marine Insight, *Understanding boiler safety on ships* — https://www.marineinsight.com/understanding-boiler-safety-on-ships-common-risks-and-safety-features/ | SOLAS ≥2 safety valve, flame eye, low-low trip, high-pressure cutout | Kutipan SOLAS tidak diperiksa ke teks asli |
| S8 | Saacke, *CMB-VS* katalog — https://pdf.nauticexpo.com/pdf/saacke/08-pb-cmb-vs/31562-36919.html | Contoh composite untuk 6S50MC-C: 2710/6120 mm, 20,3 t, 11,2 m³ | Label sumbu dimensi tidak jelas; hanya alasan menolak composite di zona ini |
| S9 | Marine Insight, *Sludge and bilge management* — https://www.marineinsight.com/tech/sludge-and-bilge-management-onboard-ships/ | Incinerator, waste oil tank, ORB | Tidak menyebut lokasi |
| S10 | ATSB, *Iron Flinders* economiser fire — https://ncsp.tamu.edu/reports/ATSB/iron.htm ; maritimepage — https://maritimepage.com/?p=2239 | Soot fire: lokasi di trunking dasar funnel, wet soot ±150 °C, sirkulasi harus tetap jalan | Kasus 1993 |
| S11 | Wärtsilä Encyclopedia, *Water-based local fire-fighting system* — https://www.wartsila.com/encyclopedia/term/water-based-local-fire-fighting-system | Cakupan boiler front/incinerator/purifier | Nomor regulasi dan ambang volume tidak disebut |
| S12 | Saacke, *FMB-VM* katalog — https://pdf.nauticexpo.com/pdf/saacke/fired-marine-boiler-fmb-vm/31562-36929.html | Skala boiler watertube 6–25 t/h untuk catatan tanker | Label sumbu tidak jelas |

Tidak ditemukan dimensi publik Miura (halaman VWH di vesmec.com hanya menyebut kompak dan efisiensi 85%/87% yang saling bertentangan). Foto boiler flat tanker belum diperoleh; ciri visual di atas bersifat GENERIC_ONLY dan perlu dicocokkan dengan foto pemilik.
