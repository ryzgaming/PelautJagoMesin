# Arsitek tata letak kamar mesin — R02 (riset dan rancangan)

Peran: `arsitek_tata_letak_kamar_mesin`. Tanggal: 4 Des 2026 (WIB). Status: **RANCANGAN, belum QA independen.**
Sumbu sama dengan BRIEF-R02: x ke haluan dari sekat belakang, y ke atas dari tank top, z ke kanan dari centerline, meter.
Penanda: **DOC** = tertulis di sumber; **GEN** = kebiasaan umum tanpa angka sumber; **EST** = estimasi visual arsitek.
Tidak ada angka OEM yang dikarang. Dasar: ga.json terkini (tangga baru, geladak 3 penuh, genset x 1,0–22,6), zona yang sudah dibangun di `model/zona/`, dan `me-lantai.md` bagian 4.

---

## 1. GA varian kecil — M/E 4-tak + gearbox

Masukan dari `me-lantai.md` §4: panjang ER 14–16 m, tinggi 7–8 m, dua lantai, poros y≈1,0, M/E ±6 m, gearbox ±1,8 m, coupling ±0,5 m. Arsitek memilih nilai tengah agar zona muat.

### 1a. Lambung, lantai, bukaan

| Unsur | Varian besar (R02) | Varian kecil | Basis |
|---|---|---|---|
| Panjang ER | x 0–28 | **x 0–16** | EST (rumus §1d) |
| Setengah lebar | 9,0 bawah / 11,0 atas | **6,0 di floor, 6,6 di flat, 7,0 di deckhead** | EST |
| Double bottom | y -1,6–0 | **y -1,0–0** | EST |
| Floor plates (L1) | y 1,3 | **y 0,9** | EST |
| Flat (L2) | y 6,2 dan 10,6 | **satu flat, y 4,0** (geladak 3 hilang) | EST |
| Deckhead / geladak utama | y 15 (+ casing) | **y 7,6** | EST |
| Bukaan di flat (atas M/E + gearbox) | x 3,4–18,4, z ±4,4 | **x 2,8–12,0, z ±2,4** | EST |
| Casing/uptake | uptake x 6, Ø1,6 | **uptake x 10,8, z 0,6, Ø0,45**, naik menembus deckhead | EST |
| Alat angkat | crane di casing | **dua rel monorail + chain block di y≈7,2, x 2,8–12,0, z ±0,9** | GEN |

### 1b. Slot penggerak

| Slot | Tapak x | z | y | Catatan |
|---|---|---|---|---|
| `poros` (shaft line) | 0–3,0 | 0 | 1,0 | Stern tube di sekat belakang x 0 — EST |
| `gearbox` | 3,0–4,8 | ±1,1 | 0,3–3,0 | Poros keluaran lebih rendah dari poros masuk (offset vertikal 0,55–0,78 m menurut Motorship L27/38, lihat me-lantai §5); pompa LO gearbox terpasang dan cooler gearbox di sisi kanan — GEN |
| `kopling` (flexible coupling) | 4,8–5,3 | ±0,7 | poros y≈1,6 | EST |
| `mesin-induk` 4-tak 6 silinder | 5,3–11,3 | ±1,2 | 0,3–3,8 | Pos slot usul (8,3; 0,3; 0) di tengah tapak dudukan; turbo di ujung bebas (x 10,4–11,3) — EST |
| HPU + OD box CPP (bila CPP) | 2,0–3,0 | -1,8–-1,0 | lantai | GEN |

### 1c. Tangga dan jalan keluar

| id | bawah | atas | Catatan |
|---|---|---|---|
| `tangga-depan` L1→L2 | (12,4; 0,9; -1,6) | (15,4; 4,0; -1,6) | Mendarat di flat depan, di luar bukaan, 44° — EST |
| `tangga-belakang-kanan` L1→L2 | (5,8; 0,9; 3,4) | (2,6; 4,0; 3,4) | Lubang flat x 2,6–5,0, z 2,95–3,85 |
| `tangga-keluar` L2→geladak utama | (12,4; 4,0; 1,4) | (15,6; 7,6; 1,4) | Pintu ke akomodasi |
| `escape-trunk` | x 0,4–1,4, z 4,4–5,4, dari y 0,9 | sampai y 7,6 lalu ke geladak terbuka | Kapal <1000 GT boleh mendapat dispensasi satu jalan keluar (DOC, SOLAS II-2/13.4.2.2); untuk edukasi tetap dua |

### 1d. Zona varian kecil

| Zona | Dipakai? | Lantai | x | z | Tinggi bebas | Keterangan |
|---|---|---|---|---|---|---|
| `me-lantai` | ya, mengecil | L1 | 0,3–12,2 | -2,4–2,4 | 6,7 (di bawah bukaan) | Jalan samping M/E 1,2 m (\|z\| 1,2–2,4) untuk pintu crankcase — EST |
| `pompa-kanan` | ya, digabung | L1 | 6,0–15,6 | 2,6–5,6 | 3,1 | SW, FW (central cooler pelat menggantikan JW cooler + LO cooler terpisah), LO standby. Sea chest rendah di DB x 13–14,4 — GEN |
| `pompa-kiri` | ya | L1 | 9,0–15,6 | -5,6–-2,6 | 3,1 | Fire & GS, bilga, ballast; sea chest tinggi kiri |
| `udara-tekan` | mengecil | L1 | 4,2–8,8 | -5,6–-2,6 | 3,1 | 2 kompresor kecil + 2 botol (GEN). Hilang bila start elektrik |
| `ows` | ya, ukurannya hampir sama | L1 | 0,6–4,0 | -5,6–-2,6 | 3,1 | OWS wajib bagi kapal ≥400 GT (GEN); bilge holding tank di DB di bawahnya |
| `stp` (baru) | ya | L1 | 1,8–4,6 | 4,4–5,8 | 3,1 | Cek lengkung bilga |
| `genset` | ya, 2 unit | L2 | 1,0–10,6 | -6,2–-3,2 | 3,6 | Jalan 0,8 di z -3,2–-2,4. Bisa ditambah PTO shaft generator di gearbox |
| `ecr` | mengecil / opsional | L2 | 11,0–15,6 | -6,2–-2,6 | 2,8 | Dengan MSB; kapal UMS kecil bisa hanya punya konsol di anjungan |
| `purifier` | mengecil | L2 | 10,4–13,2 | 3,0–6,2 | 3,6 | Purifier LO; purifier FO opsional bila MGO. Ruang tertutup |
| `tangki-bb` (baru) | ya | L2 | 13,4–16,0 | 3,0–6,6 | sampai y 7,6 | Tangki settling/servis MGO dengan QCV |
| `fwg` | opsional | L2 | 6,4–10,2 | 3,0–6,2 | 3,6 | Kapal short-sea biasanya bunker air tawar |
| `bengkel` + gudang | digabung | L2 | 1,6–6,2 | 3,9–6,2 | 3,6 | Bersebelahan dengan escape trunk |
| `boiler` | **hilang** bila MGO/MDO | — | — | — | — | Bila memakai HFO: boiler komposit kecil atau thermal oil heater di area `fwg` |
| incinerator, AC/ref | hilang dari ER | — | — | — | — | Sludge diturunkan ke darat; AC/ref di dekat galley — GEN |
| steering gear | di luar ER | geladak utama | -6,0–-0,3 | -4,0–4,0 | y 7,6–10,4 | EST |

### 1e. Aturan skala untuk kode

Semua dalam meter. `ME` adalah kotak slot M/E, `GB` gearbox (0 untuk dua-tak).

```
L_ER      = L_poros_dalam_ER (2,5–4,0) + L_GB + L_kopling + L_ME + L_depan (4,0–5,0; dua-tak 10)
y_floor   = y_tanktop + (DB dua-tak 1,3 | empat-tak 0,9)
n_flat    = 2 bila dua-tak (tengah + tutup silinder), 1 bila empat-tak
y_flat1   = empat-tak: ME.ymax + 0,2 ; dua-tak: ≈ 0,4 × tinggi ME di atas floor
y_deck    = ME.ymax + h_angkat_overhaul + 1,0   (dua-tak: tinggi angkat masuk ke casing, lihat koreksi K5)
bukaan    = ME∪GB diperlebar 0,6 (x) dan 1,2–1,6 (z) tiap sisi
jalan_ME  = |z| dari ME.zmax sampai ME.zmax + (dua-tak 1,8 | empat-tak 1,2)
zona_sisi = z dari tepi jalan_ME sampai setengah_lebar(y) − 0,4 (ruang pipa dan gading)
```
Zona disimpan sebagai fungsi kotak ME. Angka tetap tidak dipakai, sehingga hasil tukar slot bisa dihitung ulang.

---

## 2. Ruang tambahan "yang belum terpikirkan" (varian besar)

Koordinat dunia, EST kecuali ditandai. Posisi sudah dicek terhadap tangga dan zona di ga.json terkini.

| Ruang (id usul) | Lantai / area | Makna singkat (fungsi → alasan posisi → akibat gagal) |
|---|---|---|
| `escape-trunk` | L1 y 1,3 → y 15 → geladak terbuka; x 0,5–1,5, z 6,6–7,6 (dalam 0,8×0,8 bersih) | Jalan keluar darurat kedua dari bagian bawah ER, berupa selubung tahan api dengan tangga baja, lampu darurat dan pintu self-closing di tiap level (**DOC** SOLAS II-2/13.4.2.1). Ditempatkan di belakang kanan karena tangga utama berada di depan tengah, sehingga keduanya sejauh mungkin. Bila gagal, kru di floor terjebak asap. |
| `bengkel` | L2, x 1,6–9,4, z 5,4–9,2 | Lathe, bor tegak, gerinda, workbench, bilik las dengan exhaust. Tabung O₂/asetilen disimpan di geladak terbuka dan disalurkan lewat pipa (GEN). Bengkel utama di dalam ER wajib punya dua jalan keluar, salah satunya continuous fire shelter (**DOC**, LR 26/15), sehingga dinding x 1,6 berbagi pintu dengan escape trunk. Pintu kedua ke koridor z 4,4–5,4 di depan lubang tangga (x > 5,9). Dekat bukaan M/E agar crane bisa menurunkan suku cadang. |
| `gudang-suku-cadang` | L2, x 22,8–27,8, z -9,2–-4,6 | Rak suku cadang, consumable, dan oli kaleng. Circ.834 menganjurkan suku cadang disimpan dekat peralatannya (**DOC**). Letaknya di dekat tangga depan dan hatch barang. Bila gagal, perbaikan tertunda. |
| `hatch-barang` | geladak 3 x 18,8–20,0, z -2,0–-0,8, turun ke L2 x 18,4–22,4 | Jalur memasukkan suku cadang dan provisi dengan hoist tanpa melewati tangga (Circ.834 6.3.8, **DOC**: kurangi angkat lewat tangga). |
| `incinerator` | Geladak 3 kanan belakang, x 3,0–5,6, z 4,6–6,8, tinggi ±2,4 | Membakar sludge dan sampah padat. Cerobongnya masuk casing di dekatnya, simetris dengan boiler kiri. Disuplai `tangki-waste-oil` (x 6,0–8,8, z 7,4–9,8, y 10,6–12,6) yang diisi pompa sludge dari sludge tank (**DOC** alur: sludge → waste oil tank → incinerator, Marine Insight). Bila gagal, sludge menumpuk dan harus dibuang ke darat. |
| `stp` (sewage treatment) | L1 kanan belakang, x 2,4–5,6, z 6,5–8,3, tinggi ±2,2 | Mengolah black/grey water. Ditaruh rendah dan di belakang karena drainase dari akomodasi di atas ER turun secara gravitasi. Discharge ke overboard. Bila gagal, kapal tidak boleh membuang limbah dan tangki penampung cepat penuh. |
| `ac-ref` | Geladak 3 tengah kiri, x 12,8–17,8, z -9,6–-5,0 | Kompresor AC akomodasi dan provision refrigeration. Kondensornya didinginkan air laut. Dekat akomodasi di atas. Sisakan jalur riser gas buang genset 2 dan 3 (x 11,8 dan 18,75 ±0,6, z -7,3). |
| `tangki-bb` (HFO settling, HFO servis, MDO servis) | Geladak 3 kiri depan, x 23,6–28,0, z -10,6–-3,0, y 10,6–14,4 | Tangki struktural di sekat depan. Outlet memakai **quick-closing valve** yang dioperasikan dari fire control station di luar ER (**DOC**, knowledgeofsea). Settling tank memberi suction gravitasi ke purifier (L2 kanan depan, pipa ±10 m). Jangan menaruh tangki di atas boiler atau permukaan panas (GEN, SOLAS II-2/4.2.2.3, teks tidak dibuka di sesi ini). |
| `tangki-lo-simpan` (system oil, cylinder oil, measuring tank) | Geladak 3 kiri depan, x 19,5–23,4, z -10,6–-7,0 | Mengisi ulang sump dan memasok cylinder oil dari ketinggian. |
| Tangki DB tambahan | sludge x 24,8–27,6, z 2,6–6,4 (di bawah purifier); bilge holding x 1,0–6,0, z -8,0–-3,4 (di bawah OWS); bilge well belakang (x 1,8–2,8, z ±4,0–5,0) dan depan (x 26–27, z ±6,5–7,5) | Sludge purifier jatuh secara gravitasi. Bilge well dipasang di depan dan belakang, kiri dan kanan (**DOC** Marine Insight). Sounding pipe naik ke floor plate dengan self-closing cock (GEN). |
| `casing` + `crane-er` | casing x 3,4–18,4, z ±4,4, y 15 → ±20,5; rel crane y≈19,8, travel x 4–18 | Overhead travelling crane mengangkat tutup silinder, piston dan exhaust valve. Circ.834 6.3.4 (**DOC**) meminta sistem angkat yang aman. Tinggi angkat sebenarnya mengikuti tabel overhaul height di project guide M/E (angka tidak dikutip, GEN). Area taruh suku cadang M/E ada di geladak 3, x 9–17,8, z ±(2,05–4,4), dalam jangkauan hook. |
| `ventilasi` | 2 trunk suplai ±1,4×1,4 dari fan room di casing: kiri x 9,4–10,8, z -10,6–-9,4; kanan x 9,4–10,8, z 9,4–10,6; turun ke L2 lalu disalurkan ke turbo, genset dan floor | ISO 8861 (**DOC** koefisien: udara bakar 0,0023 kg/kWs untuk dua-tak, 0,0020 untuk empat-tak, ambient 35 °C, kenaikan ≤12,5 K, overpressure ±50 Pa). Untuk M/E ±9–10 MW (EST) total udara ±40–50 m³/s (EST). Fire damper ada di bukaan casing dan ditutup dari luar. Ruang purifier memakai exhaust tersendiri. |
| Steering gear room | Di luar ER, x -8,0–-0,3, z ±5,0, lantai y 10,6; pintu di sekat belakang geladak 3, x 0, z 2,6 | "Readily accessible and separated from machinery spaces" (**DOC** SOLAS via Wärtsilä). Emergency fire pump boleh ditempatkan di sini atau ruang terpisah di luar ER (GEN). |
| CO₂ room + fire control station | Di luar ER (geladak terbuka, y ≥ 15); placeholder saja | Ruang CO₂ di geladak terbuka atau satu geladak di bawahnya dengan tangga langsung ke luar dan pintu membuka ke luar (**DOC** Wärtsilä). Di dalam ER cukup model pipa dan nozzle CO₂ di deckhead, sirene dan lampu peringatan. Emergency stop fan/pompa FO/LO dan QCV dioperasikan dari fire control station (**DOC**). |
| `tangga-keluar` L3 → geladak utama | bawah (23,4; 10,6; -1,4), atas (27,0; 15,0; -1,4) | Melengkapi rute utama L1 → L2 → L3 → akomodasi. Saat ini rute berhenti di geladak 3. |
| Fire main | Hydrant + hose box dekat setiap kaki tangga: (25,6; 1,3; -2,2), (6,4; 1,3; 5,6), (22,2; 6,2; -2,0), (2,8; 6,2; -2,0), (21,6; 10,6; 1,6), (2,8; 10,6; 2,6) | Air dari pompa fire & GS di `pompa-kiri`. Alat pemadam jinjing ditaruh paling dekat ke mesin berisiko tertinggi (**DOC** Circ.834 6.5.4): pintu purifier, ujung genset, depan boiler, incinerator, ECR (CO₂ untuk MSB), dan bengkel. |
| Local water-mist | Nozzle di atas genset, purifier, burner boiler, incinerator dan sisi pompa bahan bakar M/E | Pemadam lokal untuk area berisiko tinggi (GEN, SOLAS II-2/10.5.6, ambang GT tidak diverifikasi di sesi ini). |
| EEBD dan lifejacket | EEBD di ECR, bengkel, mulut trunk tiap level; lifejacket dekat pintu keluar utama | **DOC** Circ.834 6.5.1 dan 6.5.3. |
| Cable tray | Pita kabel di bawah deckhead: L1 y 5,75–6,0; L2 y 10,05–10,4; L3 y 14,0–14,6 | Lajur pipa (`lajur`) tidak terpakai. Jalur utama MSB (ECR) → genset → pompa. |
| Penerangan | Lampu di deckhead tiap level, lampu darurat di sepanjang rute keluar dan di trunk | Tingkat Circ.834 (**DOC**): ER 22, bengkel 32, workbench 54, gudang 5,4 dekalux. |
| Floor plate & handrail | Chequered plate y 1,3 yang bisa diangkat di atas bilga; handrail ±1,0 m (EST) di tepi sumur M/E, bukaan geladak 2 dan 3, serta sisi tangga | Katup di bawah floor plate perlu indikator posisi yang terlihat dari atas (**DOC** Circ.834 6.1.4). |

---

## 3. Koreksi atas zona saat ini

| # | Temuan | Usul | Basis |
|---|---|---|---|
| K1 | **ECR (geladak 3 kanan depan) berada tepat di atas purifier room** (L2 x 19–27,6, z 2–9). Ruang kendali duduk di atas salah satu ruang berisiko kebakaran tertinggi. | Minimal: geladak di antaranya diisolasi (kelas A), purifier memakai exhaust tersendiri yang tidak lewat ECR, pemadam tetap purifier diaktifkan dari luar (**DOC** IACS Rec.58 §9.1.1). Lebih baik: pindahkan ECR ke geladak 3 kiri depan (x 19,5–25,0, z -9,6–-2,4); tangki BB pindah ke kanan depan di atas purifier (suction gravitasi lebih pendek). Kabel ke genset (kiri) juga lebih pendek. | GEN |
| K2 | ECR belum punya jalan keluar kedua. Aturan berlaku untuk kapal yang keel-nya diletakkan sejak 2016. | Tambah tangga terlindung dari pojok ECR (x 26,0–27,5, z 8,0–9,6, y 10,6 → 15) ke akomodasi, sehingga ECR punya continuous fire shelter. | **DOC** LR 26/15 |
| K3 | Jalan samping M/E di floor terlalu sempit. `udara-tekan`/`ows` mulai di z -3,4 dan `pompa-kanan` mulai di z 2,8, padahal badan M/E sampai ±2,8. | Tetapkan keep-out \|z\| 2,8–4,6 (target 4,8) di x 4–17,8. Slot kompresor/botol (z -7,6) aman. **`katup-termostatik` (z 3,7) harus dipindah** ke z ≥ 5,4. Tapak `cooler-lo` dan `filter-lo` (z 5,0) dicek agar tidak masuk band. | EST |
| K4 | `tangki-ekspansi` duduk di geladak 3 (y 10,6). Tangki ekspansi harus menjadi titik tertinggi sistem JW, sedangkan outlet jacket dua-tak berada di sekitar tutup silinder. | Naikkan dasar tangki ke y ≥ 13 di atas stand, atau pindahkan ke casing. | GEN |
| K5 | Puncak M/E y 14,6, deckhead y 15. Tidak ada ruang untuk crane dan cabut piston. | Tambah volume casing di atas bukaan (y 15 → ±20,5, EST) berisi crane dan uptake. | GEN |
| K6 | Genset sekarang di L2 x 1,0–22,6. Riser gas buang setiap genset (x 4,87 / 11,81 / 18,75, z ≈ -7,3) menembus geladak 3, dan riser genset 1 masuk zona boiler. | Keep-out riser ±0,6 di geladak 3, lalu pipa horizontal di y 14,2–14,8 ke casing (z -4,4). Boiler ditaruh di x 0,5–4,2 atau x 5,6–9,0. | EST |
| K7 | Boiler di geladak 3 hanya punya tinggi bebas 4,2. Boiler vertikal sering lebih tinggi. | Beri bukaan deckhead ke casing di atas boiler, atau pilih boiler kecil. Economizer gas buang ditaruh di uptake dalam casing. | GEN |
| K8 | Zona di L2 yang berbatasan dengan bukaan M/E (z ±4,4): genset -4,6, FWG 4,6, purifier 2,0. | Peralatan mulai dari \|z\| ≥ 5,2 agar ada walkway 0,8 di tepi handrail. | EST |
| K9 | Rute keluar utama berhenti di geladak 3. | Tambah `tangga-keluar` (§2) dan escape trunk. Kedua jalan keluar dari floor kini berjauhan: tangga depan tengah dan trunk belakang kanan (**DOC** "as far apart as possible"). | DOC |

---

## 4. Sumber

| Sumber | Dipakai untuk | Batas |
|---|---|---|
| [UK MCA — SOLAS II-2 Reg.13 Means of Escape](https://assets.publishing.service.gov.uk/media/5a80f3c6ed915d74e33fd543/Regulation_13_-_Means_of_Escape.pdf) | Dua jalan keluar, enclosure 800×800, pintu self-closing, lift tidak dihitung, dispensasi <1000 GT | Edisi sebelum amandemen 2016 |
| [Lloyd's Register Class News 26/15](https://www.lr.org/en/knowledge/class-news/26-15/) | ECR dan bengkel utama wajib punya 2 jalan keluar, salah satunya continuous fire shelter | Ringkasan class |
| [MSC/Circ.834 (Deutsche Flagge)](https://www.deutsche-flagge.de/de/redaktion/dokumente/interpretationen/solas/ii-1/msc-1-circ-834-guidelines-for-engine-room-layout-design-and-arrangement.pdf) | Suku cadang dekat peralatan, sistem angkat, lux, EEBD, pemadam, indikator katup | Tidak ada angka lebar jalan atau clearance |
| [Heinen & Hopman — ER ventilation](https://www.heinenhopman.com/20220308-engine-room-ventilation-explained/) | Koefisien ISO 8861, 35 °C, 12,5 K, 50 Pa | Artikel vendor |
| [Wärtsilä — CO₂ room](https://wartsila.com/encyclopedia/term/co2-room) / [steering gear compartment](https://www.wartsila.com/encyclopedia/term/steering-gear-compartment) | Lokasi ruang CO₂, pemisahan steering gear | Ensiklopedia |
| [Marine Insight — Sludge & bilge management](https://www.marineinsight.com/tech/sludge-and-bilge-management-onboard-ships/) | Bilge well, alur OWS dan incinerator | Lokasi incinerator tidak disebut |
| [Marine Insight — Workshop processes](https://www.marineinsight.com/tech/a-list-of-processes-used-in-marine-workshop-of-ship/) | Isi bengkel | Lokasi tidak disebut |
| [knowledgeofsea — QCV, emergency stop](https://knowledgeofsea.com/?p=4422) | QCV di outlet tangki FO/LO dari fire control station, grup emergency stop | Contoh satu kapal |
| [IIMS — IACS Rec.58 §9](https://www.iims.org.uk/download/153) | Ruang purifier: sekat baja, pintu self-closing, ventilasi terpisah, pemadam dari luar | Rekomendasi IACS |
| [shippingposition — platform ER](https://shippingposition.com.ng/?p=70886) | Sebaran umum peralatan per platform | Artikel populer |
| [Wärtsilä 31 Product Guide hlm. 152](https://www.manualslib.com/manual/1228139/Wartsila-31.html?page=152) | Area servis overhaul bergantung strategi; geladak baja polos | Tanpa angka |
| `me-lantai.md` §4–5 (repo) | Masukan varian kecil | Sumber lihat di sana |

Belum dibuka: teks SOLAS II-2/4.2.2.3 dan 10.5.6, tabel overhaul height MAN B&W, serta foto GA tanker/bulk carrier. Semua angka terkait ketiganya ditandai GEN.
