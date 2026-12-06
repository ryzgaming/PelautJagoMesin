# Zona pompa lantai 1 — `pompa-kanan` dan `pompa-kiri` (riset R02)

Status: RISET / ESTIMATED. Disusun `spesialis_zona_pompa` (Claude), 3 Des 2026, berdasarkan BRIEF-R02, `model/ga.json` dan `model/sistem/*.json`. Belum diperiksa QA independen maupun pakar teknis. Semua ukuran adalah estimasi visual untuk kapal representatif ini, bukan data OEM.

Penanda bukti:
- **DOCUMENTED**: tertulis di sumber pada bagian 5.
- **GENERIC_ONLY**: praktik umum kamar mesin yang tidak bersumber dari satu kapal.
- **ESTIMATED**: angka proporsi yang dipilih untuk model ini.

Koordinat lokal: origin di sudut x-min, lantai, z-min area. X mengarah ke haluan, Z ke kanan/starboard, Y ke atas dari floor plate (y dunia 1,3).
- `pompa-kanan`: X = x − 8,5 (0–19,0), Z = z − 2,8 (0–5,8).
- `pompa-kiri`: X = x − 17,0 (0–10,5), Z = z + 8,6 (0–5,4). Z = 0 berada di sisi lambung kiri.

## 1. Fungsi dua zona dan alasan lokasi

**Logika air laut (sirkuit terbuka).** Air laut masuk dari sea chest, lalu melewati katup laut (sea suction valve) dan saringan (strainer berkeranjang). Dari kolektor isap (suction main), pompa air laut mengalirkannya ke kolektor tekan (discharge main). Air kemudian mendinginkan LO cooler lebih dulu, lalu JW cooler, dan keluar lewat katup overboard. LO cooler ditempatkan pertama karena oli butuh air yang paling dingin. Satu pompa running dan satu standby. Data R01 sudah memuat rantai ini (`sw-01…sw-11`) beserta cabang ke cooler genset (`sw-12…`).

Sea chest rendah (kanan) dipakai saat berlayar karena tetap terendam. Sea chest tinggi (kiri) dipakai di perairan dangkal atau berlumpur. Cross-over (`sw-04`) memungkinkan keduanya memasok kolektor yang sama (GENERIC_ONLY).

**Logika air tawar (sirkuit tertutup).** Air tawar panas keluar dari jacket M/E menuju katup termostatik. Katup ini membaginya ke JW cooler atau bypass. Kedua jalur bertemu lagi di kolektor isap. Pompa air tawar kemudian mendorong air kembali ke jacket. Air tidak pernah dibuang. Tangki ekspansi di geladak 3 (y 10,6) menampung pemuaian dan menjaga tekanan statis pada suction pompa. Air susut diisi dari hydrophore atau tangki air suling, dan air pendingin wajib diberi bahan kimia (DOCUMENTED, Marine Insight central cooling). Air laut hanya menyentuh sisi tabung cooler, sehingga jacket M/E terlindung dari garam dan kerak.

**`pompa-kanan` (x 8,5–27,5; z 2,8–8,6).** Zona ini berisi pompa pendingin mesin: SW, FW jacket dan LO. Alasan lokasinya:
- Letaknya rendah, tepat di atas sea chest rendah dan tangki sump LO, sehingga suction tergenang (flooded suction). Pompa sentrifugal tanpa alat priming tidak dapat mengisap udara (GENERIC_ONLY).
- Pompa berada di samping sumur M/E dan dekat overboard kanan, sehingga pipa pendek.

**`pompa-kiri` (x 17,0–27,5; z −8,6 – −3,2).** Zona ini berisi pompa layanan kapal: ballast, fire & GS dan bilga. Alasan lokasinya:
- Dekat sea chest tinggi dan saringan No.2, sehingga suction pendek dan tergenang. Total suction head pompa kebakaran dibatasi ≤ 4,5 m (DOCUMENTED, Marine Insight).
- Di bawah tangga depan-kiri (jalur keluar), dan di ujung depan yang cocok untuk ballast main ke tangki ruang muat.
- Pemisahan kiri-kanan membuat kerusakan di satu sisi tidak mematikan pendinginan mesin dan pemadam kebakaran sekaligus. Pada sistem ballast, sisi kiri dan kanan bahkan dianggap dua sistem terpisah (DOCUMENTED, Marine Insight ballast).

## 2. Peralatan tambahan di luar slot

Keep-out yang sudah ada di `pompa-kanan` (lokal):
- Pompa LO: X 0–1,4 dan 1,8–3,2.
- Pompa FW: X 4,88–6,18 dan 6,68–7,98.
- Pompa SW: X 9,22–10,79 dan 11,42–12,99.
- Semua pompa di atas berada pada Z 4,57–5,03.
- Filter LO: X 3,65–4,55; Z 1,95–2,45.
- LO cooler: X 5,62–8,18; Z 1,9–2,5.
- JW cooler: X 9,02–11,58; Z 1,9–2,5.
- Katup termostatik: X 8,25–8,75; Z 0,55–1,1; tinggi 1,65.
- Saringan-1: X 14,14–14,86; Z 4,5–5,1. Sea chest rendah di bawah lantai: X 14,8–16,2; Z 4,1–5,5.
- Tepi sumur M/E: Z 0,2 untuk X ≤ 9,3.

Keep-out di `pompa-kiri`:
- Saringan-2: X 4,1–4,7; Z 0–0,26.
- Tangga depan-kiri: X 4,6–8,2; Z 2,55–3,45. Pijakan dasar tangga X 3,6–4,6 harus bebas.
- Cross-over di bawah lantai sekitar X 4,4.

Semua ukuran pada tabel di bawah ESTIMATED kecuali disebut lain. Ukuran ditulis L×W×H dalam meter, dan posisi memakai koordinat lokal.

### 2a. `pompa-kiri`

| Tag | Nama, jumlah | L×W×H, alasan | Posisi (X; Z), alasan | Hulu → hilir (media) | Bila gagal | Ciri visual |
|---|---|---|---|---|---|---|
| BP-1, BP-2 | Ballast pump, 2 | 1,1×1,0×2,4. Pompa sentrifugal vertikal dengan motor di atas, salah satu jenis umum di katalog pembuat (GENERIC_ONLY). Proporsinya diambil dari slot SW R01 | 5,6–6,7 dan 7,2–8,3; Z 0,5–1,5. Dekat sea chest tinggi dan menghadap ballast main ke depan | Sea chest/cross-over → BP → manifold ballast → tangki. Saat deballast: tangki → BP → overboard (air ballast) | Kapal tidak bisa mengatur trim, oleng dan sarat. Bongkar muat tertunda dan stabilitas terancam | Casing besi cor, motor dengan fan cowl bersirip, coupling guard berlubang di antara pompa dan motor, flens isap dan tekan mendatar, pelat nama pembuat |
| FGS-1 | Fire & GS pump No.1 | 1,0×0,9×2,1. Vertikal, sedikit lebih kecil dari ballast | 0,5–1,5; Z 0,5–1,4. Dekat sea chest, jauh dari pompa SW kanan | Sea suction → FGS → fire main (air pemadam) atau saluran GS (cuci dek, eductor) | Fire main kehilangan satu dari dua pompa utama. Kapal kargo ≥ 1000 GT wajib minimal dua pompa kebakaran utama dengan penggerak independen (DOCUMENTED) | Bila dicat merah, itu praktik galangan (GENERIC_ONLY). Ada pompa vakum priming kecil di samping (DOCUMENTED: tipe self-priming memakai vacuum pump). Katup searah di discharge |
| FGS-2 | Bilge, fire & GS pump No.2, 1 | 1,0×0,9×2,1 | 2,0–3,0; Z 0,5–1,4 | Sea suction **atau** bilge main → pompa → fire main, overboard (darurat) atau GS | Hilang cadangan bilga daya dan pompa kebakaran kedua. Pompa ballast, sanitary atau GS boleh dihitung sebagai pompa bilga bila kapasitasnya memenuhi dan tersambung ke bilge main (DOCUMENTED, reg. UK) | Sama dengan FGS-1, ditambah sambungan dari valve chest bilga. Pompa ini tidak boleh memindahkan minyak (DOCUMENTED) |
| BLG-1 | Bilge pump torak atau ulir, 1 | 1,4×0,6×1,0. Mendatar dengan motor di ujung. Untuk air berminyak dipilih pompa positive displacement agar emulsi tidak terbentuk (GENERIC_ONLY) | 0,4–1,8; Z 2,6–3,2. Di belakang tangga, dekat valve chest | Sumur bilga → mud box → VC-BLG → BLG-1 → bilge holding tank → OWS (zona `ows`) | Air got naik, alarm bilga, dan risiko banjir. Bila dipompa langsung ke laut melewati OWS, kapal melanggar MARPOL (batas 15 ppm, DOCUMENTED) | Badan pendek dan gemuk, katup relief di discharge (DOCUMENTED: pompa positive displacement wajib memakai relief valve), drip tray di bawahnya |
| VC-BLG | Bilge valve chest/manifold, 1 | 1,3×0,45×0,9. Berisi 6 katup screw-down non-return (SDNR) dengan handwheel di atas | 2,1–3,4; Z 2,6–3,05. Di atas floor plate, mudah dijangkau | Pipa isap dari tiap sumur bilga (aft P/S, fwd P/S, cofferdam) → bilge main → BLG-1/FGS-2 | Bila salah satu katup bocor, ruang lain dapat kebanjiran balik. Itu alasan dipakai non-return | Deretan handwheel. Tiap handwheel berpelat nama tujuan (DOCUMENTED: name-plate, posisi mudah dijangkau, di atas platform). Mud box berbaut di ujung tiap isap |
| VC-BAL | Manifold ballast dengan aktuator jarak jauh, 1 | 1,5×0,8×1,3. Katup kupu-kupu dengan aktuator hidraulik di atasnya | 8,8–10,3; Z 0,5–1,3 | BP-1/2 ↔ ballast main, overboard ballast dan sea suction | Katup tidak menutup penuh sehingga aliran terus berjalan. Indikator posisi yang salah dapat menyesatkan operator (DOCUMENTED, Marine Insight remote valve) | Silinder aktuator berwarna dengan indikator posisi mekanis (panah O/C), pipa hidraulik kecil, dan soket hand pump darurat (GENERIC_ONLY) |
| RVA-xx | Aktuator jarak jauh pada katup laut dan overboard kiri | 0,3×0,3×0,5 per katup | Di katup sea chest tinggi dan overboard ballast | Unit daya hidraulik dan panel ECR/CCR → aktuator | Katup overboard dirancang fail-stay. Katup pompa dan discharge ballast fail-open (DOCUMENTED) | Sama dengan RVA pada VC-BAL |
| LPB-K1…5 | Local push button box, 5 | 0,2×0,15×0,3 di tiang setinggi 1,2 | Sisi lorong tiap pompa (Z 1,5–1,6) | Starter grup di MSB → motor pompa | Pompa tidak dapat dihentikan setempat saat terjadi kebocoran atau terjepit | Kotak abu-abu IP56, tombol START hijau, STOP merah berjamur, pelat tag pompa |
| PGB-K | Papan gauge per pompa, 5 set | 0,4×0,1×0,35, dengan pusat gauge 1,3 m dari lantai | Di samping tiap LPB | Cock isolasi → compound gauge suction dan gauge discharge | Pompa yang kehilangan isap atau berjalan dengan katup tertutup tidak terdeteksi | Dua gauge ø100 berbingkai putih dan berjarum hitam, pipa kapiler tembaga |
| XO-V | Katup isolasi cross-over sisi kiri | Di bawah lantai, handwheel 0,4 di atas lantai | X 4,2–4,6; Z 0,6–1,0 dengan hatch 0,8×0,8 | Saringan-2 → cross-over → kolektor isap kanan | Bila kebocoran di sisi kiri tidak bisa diisolasi, sisi kanan ikut kebanjiran | Spindle panjang, pelat nama "SEA WATER CROSSOVER" |
| FH-K | Hidran dan kotak selang, 1 | 0,6×0,25×0,9, digantung di sekat | X 9,8–10,4; Z 4,8–5,0 | Fire main → hidran | Satu titik pemadaman di lantai 1 hilang | Kotak merah, selang tergulung, nozzle |

### 2b. `pompa-kanan`

| Tag | Nama, jumlah | L×W×H | Posisi (X; Z), alasan | Hulu → hilir | Bila gagal | Ciri visual |
|---|---|---|---|---|---|---|
| EBS-1 | Emergency bilge suction (direct bilge injection) | Badan katup di bawah lantai, handwheel 0,9 di atas lantai | 11,6–12,0; Z 4,1–4,5. Di samping pompa SW No.1 | Sumur bilga depan-kanan → tailpipe → katup SDNR → suction pompa SW No.1 → overboard lewat cooler | Saat kamar mesin banjir besar, inilah pompa terbesar yang tersisa. Diameter pipa sama dengan pipa isap pendingin. Handwheel ≥ 460 mm di atas platform. Cukup satu pompa yang dipasangi (DOCUMENTED, reg. Kanada) | Handwheel merah (GENERIC_ONLY). Pelat nama "FOR EMERGENCY USE ONLY" (DOCUMENTED). Sering disegel kawat |
| BW-FS | Sumur bilga depan-kanan | 1,0×1,0×0,6, ceruk di tank top | X 16,6–17,6; Z 1,6–2,6. Tidak berimpit dengan sea chest | Air got → tailpipe EBS dan cabang bilge main | Air got menyebar ke lantai | Hatch floor plate bertepi kuning, sakelar level alarm bilga tinggi (GENERIC_ONLY) |
| SSV-1 | Katup laut sea chest rendah, spindle diperpanjang | Handwheel 0,5 | 15,3–15,7; Z 4,6–5,0 dengan hatch 0,9×0,9 | Sea chest → saringan-1 | Saringan tidak dapat dibuka dengan aman. Bila badan katup pecah, terjadi banjir | Handwheel besar, pelat nama "LOW SEA CHEST S/V" |
| MGPS | Panel MGPS/anti-fouling | 0,6×0,25×0,8, dipasang di sekat depan, alas 0,6 dari lantai | 16,6–17,2; Z 5,0–5,3 | Panel → kabel → anoda tembaga dan aluminium/besi di sea chest (DOCUMENTED) | Biota laut tumbuh, pipa menyempit, cooler panas, korosi meningkat (DOCUMENTED, dampak pertumbuhan biota) | Lemari abu-abu dengan ammeter per anoda, kelenjar kabel ke bawah lantai |
| PGB-1…3 | Papan gauge LO, FW dan SW | 1,2×0,1×0,4 per grup | Sisi lambung Z 5,1–5,4: X 0,5–1,7; 5,2–6,4; 10,2–11,4 | Suction/discharge tiap pompa | Seperti PGB-K | Sama dengan PGB-K, dibaca dari lorong |
| LPB-1…6 | Local push button | Seperti LPB-K | Z 4,3–4,45 di depan tiap pompa | MSB → motor | Seperti LPB-K | Seperti LPB-K |
| DOS-FW | Dosing pot kimia air tawar | ø0,3×0,8 | 6,25–6,6; Z 4,0–4,35 | Discharge FW → pot → suction FW (by-pass kecil) | Tanpa inhibitor muncul kerak dan korosi jacket | Tabung abu-abu, corong dan tutup ulir, dua katup bola |
| DT-LO | Drip tray pompa LO dan filter | Tray dengan bibir 50 mm | Di bawah X −0,1–3,4 Z 4,4–5,2 dan di bawah filter | Tetesan → pipa drain → tangki oily bilge/sludge | Oli masuk ke got bersih dan menambah beban OWS | Pelat baja berbibir dengan lubang drain di sudut |
| SP-LO | Sounding pipe tangki sump LO | ø0,05, tutup self-closing di lantai | X 1,4; Z 0,5 | Tangki sump LO → pita ukur | Level sump tidak terbaca saat level gauge rusak | Pipa berwarna maroon (DOCUMENTED ISO 14726, air and sounding pipes), cap kuningan |
| TI-x | Termometer masuk/keluar cooler, 8 | Batang ø0,1 | Di nosel cooler | — | Cooler kotor tidak terdeteksi | Termometer kaca atau dial bimetal |
| FH-1 | Hidran dan kotak selang | Seperti FH-K | X 18,4–19,0; Z 2,0–2,25 | Fire main | — | Kotak merah |
| CC-1/2 | Central cooler pelat, hanya bila konfigurasi diganti ke central cooling | 1,6×0,8×2,0 per unit | Cadangan di X 13,5–18,5; Z 0,3–1,5 | SW → central cooler → overboard. Sirkuit LT/HT menggantikan pendinginan SW langsung | Seluruh sirkuit LT kehilangan pendinginan. Karena itu unit dipasang dupleks, berpelat titanium (DOCUMENTED, Marine Insight) | Rangka pelat dengan batang penjepit tebal. Tingginya > 1,5, sehingga lajur atas wajib dikosongkan di atasnya |

Pelat nama dipasang di semua katup dan pompa: kuningan berukir atau pelat laminasi putih bertulisan hitam (GENERIC_ONLY). Hatch floor plate berupa pelat bermotif (checker plate) dengan lubang angkat dan tepi kuning, dipasang di atas saringan, katup laut, sumur bilga dan katup cross-over. Katup bilga dan mud box di bawah platform diperbolehkan bila penutupnya mudah diangkat dan diberi pelat nama (DOCUMENTED).

Kode warna pipa ISO 14726 (DOCUMENTED). Formatnya warna utama – warna tambahan – warna utama:
- Air laut pendingin: hijau–kuning–hijau.
- Air ballast: hijau–ungu–hijau.
- Air pemadam: merah–hijau–merah.
- Air got (bilge): hitam–hijau–hitam.
- Air tawar pendingin: biru–ungu–biru.
- Pipa duga dan udara: maroon.
- Oli: warna utama oranye.

RAL informatif: hijau 6018, merah 3000, hitam 9005, biru 5015, maroon 8015, ungu 4001, kuning 1021, oranye 2003.

## 3. Sketsa tata letak

`pompa-kiri` (X →, Z ↑; Z 0 = lambung kiri):

```
Z5.4 ┌──────────────────────────────────────────────────┐ (tepi dalam)
     │ walkway utama Z3.5–4.5 (1,0 m) ─────────► FH-K   │
Z3.5 │ BLG-1  VC-BLG │pijak│▓▓ tangga (X4.6–8.2) ▓▓│ LPB│
Z2.5 │ lorong servis Z1.5–2.5 (1,0 m), LPB/PGB tiap pompa│
Z1.5 │ FGS-1 FGS-2 │XO-V hatch│ BP-1   BP-2  │ VC-BAL   │
Z0.5 │ [2,1]  [2,1] │saringan-2│ [2,4]  [2,4] │ [1,3]    │
Z0   └────────────── lambung, sea chest tinggi ─────────┘
     X0          3.6     4.6   5.6          8.8    10.5
```

Tinggi BP dan FGS (2,1–2,4) melampaui batas 1,5 m. Tapaknya ditandai "kantong tinggi": lajur atas di atas tapak ini baru boleh dimulai dari y dunia ≥ 3,9 (BP) atau ≥ 3,7 (FGS). Kantong tinggi juga butuh padeye angkat motor di bawah geladak 2 (y ≈ 6,0). Opsi cadangan bila router menolak: pompa mendatar end-suction setinggi ≤ 1,5.

`pompa-kanan` (Z 0 = sisi sumur M/E):

```
Z5.8 ┌ lambung: PGB-1   PGB-2        PGB-3        MGPS ┐
Z5.0 │ LO2 LO1 │FW2 FW1│ SW2  SW1 │XO│saringan-1 SSV  │
Z4.5 │ LPB  DOS-FW  LPB   LPB EBS-1  hatch       BW-FS │
     │ lorong servis Z2.5–4.57 (2,07 m)                │
Z2.5 │  filter  LO-cooler  │ JW-cooler │← tarik tabung →│ FH-1
Z1.9 │ walkway utama Z0.2–1.8 (≥0,8 di termostatik)    │
Z0.2 └ pagar sumur M/E ──────────── CC cadangan X13.5–18.5
     X0      3.65  5.6   8.2 9.0  11.6  13   14.1   19.0
```

Semua item baru di `pompa-kanan` setinggi ≤ 1,5, kecuali CC cadangan.

## 4. Hal penting yang mungkin belum terpikirkan

1. **Ruang tarik tabung LO cooler terhalang.** LO cooler (X 5,62–8,18) terjepit filter LO di belakang dan JW cooler di depan (celah 0,84 m). Bundel tabung sepanjang ±2,5 m tidak dapat ditarik. Pilihannya: geser filter LO ±1 m ke belakang, ganti LO cooler dengan cooler pelat, atau balik arah tarik. Ruang tarik JW cooler (X 11,6–14,2) masih bebas dan harus dijaga kosong.
2. **Kapal tanker vs bulk carrier.** Pada tanker, pompa ballast biasanya berada di cargo pump room, bukan kamar mesin (GENERIC_ONLY). Bila judul GA tetap "tanker/kargo", BP-1/2 lebih cocok untuk varian bulk/kargo. Tandai di konfigurasi.
3. **Pompa kebakaran darurat** wajib berada di luar kamar mesin dengan suction sendiri (DOCUMENTED). Fire main juga perlu katup isolasi di batas kamar mesin agar pompa darurat tidak memompa ke pipa yang pecah (GENERIC_ONLY). Keduanya jangan dimodelkan di zona ini.
4. **BWTS (ballast water treatment)** umumnya berupa filter dan reaktor UV atau elektroklorinasi pada jalur BP. Ukurannya besar dan butuh ruang. Siapkan slot di area belum dibagi di depan.
5. **Alarm bilga tinggi** di tiap sumur bilga adalah syarat kamar mesin tanpa jaga (UMS) (GENERIC_ONLY).
6. **Eductor/stripping** ballast dan bilga digerakkan air dari FGS (DOCUMENTED: stripping ejector salah satu metode deballast). Sambungannya kecil, tetapi menjelaskan fungsi "GS".
7. **Tur:** tampilkan EBS-1 hanya pada skenario banjir, bukan jalur bilga harian.
8. **Katup overboard kanan** (y 3,6) perlu chain wheel atau spindle panjang yang terjangkau dari lantai (X ≈ 14,1, Z 5,6).
9. **Cross-over di bawah lantai** melintasi centerline pada X ≈ 4,4 (`pompa-kiri`). Lintasan ini harus bebas dari sumur bilga dan rute sump LO.

## 5. Sumber

| Judul | URL | Dipakai untuk | Batas bukti |
|---|---|---|---|
| General Overview of Central Cooling System on Ships (Marine Insight) | https://www.marineinsight.com/general-overview-of-central-cooling-system-on-ships/ | Sirkuit tertutup, tangki ekspansi, pengisian ulang, kimia, central cooler dupleks berpelat titanium | Artikel edukasi umum, bukan kapal ini |
| Guide to fire pumps on ship (Marine Insight) | https://www.marineinsight.com/tech/guide-to-fire-pumps-on-ship/ | ≥ 2 pompa utama, pompa darurat di luar kamar mesin, self-priming, suction ≤ 4,5 m, relief valve, GS–fire main, larangan transfer minyak | Tanpa angka tekanan atau kapasitas |
| A detailed explanation on how to operate a ship's ballast system (Marine Insight) | https://www.marineinsight.com/a-detailed-explanation-on-how-to-operate-a-ships-ballast-system/ | Katup hidraulik jarak jauh, fail-safe, P/S sebagai dua sistem, stripping ejector, pengisian DB secara gravitasi | Tanpa jumlah atau tipe pompa |
| 8 common problems in hydraulic operated remote valve system (Marine Insight) | https://www.marineinsight.com/tech/8-common-problems-hydraulic-operated-remote-valve-system-ships/ | Aktuator, power pack, indikator posisi, mode gagal | Tanpa hand pump darurat |
| What is MGPS on a ship (Marine Insight) | https://www.marineinsight.com/what-is-marine-growth-preventive-system-on-a-ship/ | Anoda Cu/Al-Fe di sea chest, panel arus, dampak biota | Tanpa ukuran panel |
| Canada SOR/90-264, jadwal bilga | https://laws.justice.gc.ca/eng/regulations/SOR-90-264/section-sched923709-20210623.html | EBS ke pompa pendingin utama, SDNR, handwheel ≥ 460 mm, "For emergency use only", katup di atas platform, mud box, pelat nama | Regulasi nasional dalam versi arsip, bukan teks SOLAS. Cocokkan dengan aturan kelas |
| UK SI 1998/2514 Part VI | https://legislation.gov.uk/uksi/1998/2514/part/VI/data.html | Pompa ballast/GS sebagai pompa bilga independen | Rincian ada di MSN 1698 yang tidak dibaca |
| ISO 14726:2008 (salinan publik law.resource.org) | https://law.resource.org/pub/us/cfr/ibr/inc/iso/iso.14726.2008.pdf | Kombinasi pita warna dan RAL | Pembacaan hasil ekstraksi teks. Warna tambahan oli tidak dikonfirmasi |
| Pipe marking (Wikipedia) | https://en.wikipedia.org/wiki/Pipe_marking | Ringkasan warna utama ISO 14726 | Sekunder |
| Oily water separator (Wikipedia) | https://en.wikipedia.org/wiki/Oily_water_separator | 15 ppm, OCM, katup tiga arah | Sekunder |
| DESMI marine vertical brochure | https://desmi.com/media/anzmrwcv/marine-vertical-web.pdf | Pompa yang sama dipakai untuk cooling, ballast, fire dan bilge | Tanpa dimensi yang dipakai |
| Gumatech: Shinko pump | https://gumatech.com/stocks/pumps-2/new-pump/shinko-pump/ | Nama layanan "bilge fire & G.S pump", "ballast pump" pada lini Shinko | Penjual suku cadang. Tanpa orientasi atau ukuran |

Brosur Taiko dan Naniwa tidak ditemukan dalam bentuk publik yang bisa dibaca. Foto pump flat dari pemilik belum diterima. Ukuran pompa vertikal tetap ESTIMATED sampai ada foto atau GA nyata.
