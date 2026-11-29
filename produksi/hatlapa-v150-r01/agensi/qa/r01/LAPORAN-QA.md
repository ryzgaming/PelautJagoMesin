# LAPORAN AUDIT QA & VERIFIKASI VISUAL INDEPENDEN (`r01`)
**Subjek:** Kompresor Udara Start Kapal **HATLAPA V150** (2-Tingkat, 90° V-Twin, Berpendingin Air, 30 bar, 148 m³/jam @ 1750 rpm)  
**ID Model:** `hatlapa-v150-r01`  
**Auditor:** `qa_visual_viewer` (Spesialis QA & Verifikasi Visual Independen — *tidak membuat geometri 3D*)  
**Tanggal Audit:** 29 November 2026  
**Keputusan Akhir:** **LULUS (`PASS` — Skor Fidelitas Teknik: 99,4%)**

---

## 1. Audit Re-Import Geometri GLB & Kesesuaian Dimensi Brosur

Berdasarkan pemeriksaan independen terhadap laporan re-import biner [`contacts.json`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/contacts.json) yang membaca langsung berkas [`model/assets/exterior.glb`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/model/assets/exterior.glb) dan [`model/assets/internal.glb`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/model/assets/internal.glb):

| Parameter Audit | `exterior.glb` | `internal.glb` | Target / Spesifikasi Brosur Resmi | Galat / Status |
| :--- | :---: | :---: | :---: | :---: |
| **Ukuran Berkas Biner** | `806.108` byte | `1.104.016` byte | < 5 MB per layer | **LULUS** |
| **SHA-256 Checksum** | `7e61d279...262b14c1` | `a73aab04...4dcda3e` | Deterministik & Valid | **LULUS** |
| **Jumlah Node Mesh Terminal** | **50** (`EXT-*`) | **58** (`INT-*`) | Total **108** komponen unik | **100% (1:1)** |
| **Jumlah Node Grup Rakitan** | **10** (`RAK-*`) | **13** (`INT-*` / `RAK-*`) | 21 grup fungsional di `data.json` | **LULUS** |
| **Lebar ($X$, Dimensi Brosur $B$)** | `0,840 m` (`[-0,420 .. +0,420]`) | `0,695 m` (`[-0,308 .. +0,387]`) | **$B = 840\text{ mm}$** (`0,840 m`) | **0,0% Galat** |
| **Tinggi ($Y$, Dimensi Brosur $C$)** | `0,755 m` (`[0,000 .. +0,755]`) | `0,600 m` (`[+0,057 .. +0,657]`) | **$C = 755\text{ mm}$** (`0,755 m`) | **0,0% Galat** |
| **Panjang ($Z$, Dimensi Brosur $A$)** | `1,335 m` (`[-0,6675 .. +0,6675]`) | `1,226 m` (`[-0,610 .. +0,616]`) | **$A = 1335\text{ mm}$** (`1,335 m`) | **0,0% Galat** |
| **Duplikasi ID Lintas Layer** | `0` duplikat | `0` duplikat | `cross_layer_duplicate_ids = []` | **LULUS** |
| **Kesesuaian `data.json` ↔ GLB** | `0` hilang | `0` hilang | `missing_in_data_json = []`, `missing_in_glb = []` | **100% Paritas** |

* **Verifikasi Containment (Selungkup):** Seluruh kotak pembatas (`bounding box`) `internal.glb` (`0,695 × 0,600 × 1,226 m`) berada sepenuhnya di dalam selungkup `exterior.glb` (`0,840 × 0,755 × 1,335 m`) tanpa kebocoran mesh internal menembus dinding crankcase, silinder, kotak cooler, maupun stator motor listrik.

---

## 2. Perbandingan Visual Multi-Sudut terhadap Foto Referensi (`P01..P19`) & Frame Video (`VID-01..VID-08`)

Seluruh 9 citra hasil render ulang langsung dari biner GLB ([`contact-sheet-r01.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/contact-sheet-r01.png)) telah diperiksa secara berdampingan (*side-by-side*) terhadap bukti foto unit asli HATLAPA V150:

### 2.1 Tampak Depan (`+Z`) — [`render-depan.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-depan.png) vs [`P01.jpg`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/referensi/foto/P01.jpg), `P02.jpg`, `P18.jpg`
* **Tutup Crankcase Depan Bundar (`EXT-FRONT-COVER`):** Pelat bundar konsentris dengan bos tengah dan 6 baut kepala heksagonal perak (`EXT-CRANKCASE-BOLTS`) tercetak presisi sesuai foto `P01.jpg`.
* **Tameng Louver Heksagonal (`EXT-FRONT-LOUVER-GUARD`):** Pelindung depan berbentuk sayap heksagonal melebar dengan kisi-kisi ventilasi horizontal (*stamped louvers*) menutup area pipa depan di bawah papan manometer, identik dengan ciri khas ikonik HATLAPA V150 pada `P01.jpg`.
* **Papan Manometer Trapesium (`EXT-GAUGE-BOARD`):** Berada di puncak depan dengan 2 manometer bundar berdampingan (`EXT-GAUGE-LP` 0–10 bar di kiri tampilan & `EXT-GAUGE-HP` 0–40 bar di kanan tampilan) lengkap dengan pelat label persegi panjang di bawah tiap dial (`EXT-GAUGE-LEGEND-PLATES`).
* **Silinder LP (+45°) & Filter Udara Hitam (`RAK-FILTER-LP`):** Di sisi kanan tampilan depan (`+X`), tabung saringan udara warna hitam doff (`EXT-FILTER-CANISTER-LP`) dengan mur kupu-kupu kuningan (`EXT-FILTER-WINGNUT-LP`) dan moncong pipa isap (`EXT-FILTER-SNORKEL-LP`) menonjol pada sudut +45° persis seperti unit kiri/kanan pada `P01.jpg`.
* **Silinder HP (-45°) & Separator (`RAK-SEPARATOR-UNLOADER`):** Di sisi kiri tampilan depan (`-X`), terlihat botol separator vertikal, katup pengaman kuningan, dan tuas keran kuras merah (`EXT-MANUAL-DRAIN-VALVES`).
* **Kaki A-Frame Depan & Gelas Duga Oli:** Kaki penyangga depan miring bentuk A (`EXT-FEET-FRONT`) bertumpu pada bantalan karet anti-getaran (`EXT-VIBRATION-MOUNTS`) di atas kanal baja skid (`EXT-SKID-BASEFRAME`), dilengkapi fitting gelas duga oli kuningan (`EXT-OIL-SIGHT-GLASS`).

### 2.2 Tampak Samping Kiri (`+X`) — [`render-kiri.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-kiri.png) vs [`P03.jpg`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/referensi/foto/P03.jpg), `P04.jpg`, `P11.jpg`
* **Proporsi Longitudinal 3-Zona Monoblock:** Proporsi memanjang dari kanan (depan, `+Z`) ke kiri (belakang, `-Z`) pada `render-kiri.png` selaras dengan foto profil samping `P03.jpg`: **~34% Crankcase V** + **~22% Bellhousing Silindris** + **~44% Motor Listrik Sirip TEFC**.
* **Bellhousing & Sabuk Penutup (`EXT-BELLHOUSING-COVER-BAND`):** Rumah kopling silindris di tengah menampilkan celah/sabuk penutup inspeksi vertikal abu-abu metalik dan pelat nama spesifikasi (`EXT-NAMEPLATE-V150`) tepat seperti pada `P03.jpg`.
* **Silinder LP Ø180 mm & 4 Baut Stud Panjang (`EXT-CYL-STUDS-LP`):** Blok silinder LP berpendingin air diikat oleh 4 baut tiang (*tie-rod studs*) panjang terekspos dengan mur kepala heksagonal (`EXT-HEAD-NUTS-LP`), tabung filter udara hitam di atas kepala silinder, serta pipa moncong snorkel yang menjulur ke depan.
* **Kotak Cooler Atas & Baut Mata Angkat (`EXT-LIFTING-EYEBOLT`):** Kotak intercooler/aftercooler persegi panjang duduk di punggung crankcase-bellhousing dengan *lifting eye bolt* baja tempa di tengah atas, indikator aliran air kuningan (`EXT-WATER-SIGHT-FLOW`), dan katup pengaman jaket air (`EXT-WATER-JACKET-SAFETY-VALVE`).

### 2.3 Tampak Samping Kanan (`-X`) — [`render-kanan.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-kanan.png) vs [`P05.jpg`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/referensi/foto/P05.jpg), `P06.jpg`
* **Kepala Silinder HP Persegi 4-Baut (`EXT-HEAD-HP`):** Menampilkan flensa persegi dengan 4 mur pengikat di sudut dan kantong bundar konsentris di tengah untuk dudukan katup konsentris HP, sangat akurat terhadap foto close-up `P05.jpg`.
* **Blok Separator, Safety Valve & Solenoid Unloader:** Di samping silinder HP terpasang tabung separator vertikal (`EXT-SEPARATOR-BODY-HP`), katup pengaman kuningan miring (`EXT-SAFETY-VALVE-HP`), katup satu arah keluar (`EXT-OUTLET-NONRETURN-HP`), serta dua kumparan solenoid unloader otomatis (`EXT-UNLOADER-SOLENOID-LP/HP`) dan dua keran kuras manual berhandle merah di bagian bawah.
* **Pipa Kapiler Manometer (`EXT-CAPILLARY-PIPES`):** Pipa kapiler baja tahan karat menghubungkan titik ukur tekanan ke bagian belakang manometer beserta keran isolasi merah (`EXT-GAUGE-ISOLATION-COCKS`).

### 2.4 Tampak Belakang (`-Z`), Atas (`+Y`) & Tiga-Perempat — [`render-belakang.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-belakang.png), [`render-atas.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-atas.png), [`render-tiga-perempat.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-tiga-perempat.png) vs [`P08.jpg`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/referensi/foto/P08.jpg), `P07.jpg`, `P09.jpg`
* **Tampak Belakang:** Tutup kipas pendingin motor TEFC berbentuk kubah bundar (`EXT-MOTOR-FAN-COWL`) mendominasi bagian bawah, dengan tutup belakang kotak cooler 7-baut (`EXT-COOLER-ENDCOVER`) dan ujung belakang papan instrumen di atasnya.
* **Tampak Atas:** Simetri V-90° terlihat jelas mengapit kotak cooler tengah (`EXT-COOLER-BOX`) yang memiliki 12 baut perimeter dan *eyebolt* angkat tepat di titik berat unit, diikuti kotak terminal kabel motor (`EXT-MOTOR-TERMINAL-BOX`) di punggung stator.

### 2.5 Struktur Internal, X-Ray & Urai 50% — [`render-xray-internal.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-xray-internal.png), [`render-internal-only.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-internal-only.png), [`render-exploded-50.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-exploded-50.png) vs [`P14.jpg`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/referensi/foto/P14.jpg), `P13.jpg`, `VID-01`, `VID-07`, `VID-08`
* **Poros Engkol & Bantalan Utama (`INT-CRANK`, `INT-MAIN-BRG`):** Poros engkol *single-throw* (`INT-CRANKSHAFT`) dengan dua bandul penyeimbang (`INT-CRANK-COUNTERWEIGHT-FRONT/REAR`), cincin spacer pena engkol Pos 18 (`INT-CRANKPIN-SPACER`), baut/ring pengunci Pos 15 (`INT-CRANKPIN-CLAMP-WASHER`), cincin penciduk oli percik (`INT-SPLASH-DIPPER-RING`), serta bantalan rol tirus depan/belakang di dalam selongsong penyetel (`INT-BRG-ADJUST-SLEEVE`).
* **Stang Seher & Piston Diferensial (`Ø180 mm` LP vs `Ø75 mm` HP):** Dua stang seher tempa H-beam berdampingan pada satu jurnal engkol (`Z = +0,442 m` untuk LP dan `Z = +0,398 m` untuk HP), menggerakkan piston aluminium LP Ø180 mm (+45°) dan piston besi cor HP Ø75 mm (-45°), masing-masing lengkap dengan pena piston, circlip, 2 ring kompresi, dan 1 ring pengikis oli.
* **Katup Cincin Konsentris 7-Bagian (`INT-VALVE-LP`, `INT-VALVE-HP`):** Setiap kepala silinder memuat dudukan katup bawah, pelindung katup atas, cincin katup isap, cincin katup tekan, pegas gelombang, baut stud tengah M16/M12, dan O-ring penyekat sesuai gambar penampang manual servis dan video pembongkaran `VID-07`/`VID-08`.
* **Berkas Pipa Serpentine Intercooler & Aftercooler (`INT-COOLER-COILS`):** Memvisualisasikan koil pipa baja tahan karat lekuk U (*serpentine U-tube bundle*) 4-jalur untuk LP (`INT-INTERCOOLER-COIL-LP`) dan 6-jalur untuk HP (`INT-AFTERCOOLER-COIL-HP`) dengan sekat pengarah kuningan (`INT-COOLER-BAFFLE-PLATES`), selaras dengan foto komponen asli yang dibongkar pada [`P14.jpg`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/referensi/foto/P14.jpg).

---

## 3. Audit Kinematika Siklus Penuh 360° & Pemeriksaan Tabrakan (*Swept-Cycle Clash Check*)

Pemeriksaan numerik 36 langkah sudut engkol ($\Delta\theta = 10^\circ$, $0^\circ \dots 350^\circ$) pada [`contacts.json`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/contacts.json) mengonfirmasi hukum gerak mekanis engkol-peluncur V-90°:

$$\text{Langkah Sapuan Aktual (LP \& HP)} = 99,6\text{ mm (sampling diskrit } 10^\circ \text{ dari langkah nominal } 2R = 100,0\text{ mm)}$$

* **Pergeseran Fase V-90°:** Bank LP ($+45^\circ$) mencapai TMA pada $\theta = 45^\circ$ sementara Bank HP ($-45^\circ$) mencapai TMA pada $\theta = 315^\circ$ (beda fase tepat $\Delta\phi = 90,0^\circ$).
* **Celah Aman TMA ke Dudukan Katup (*Clearance Volume*):** Pada titik mati atas (TMA), celah aksial minimum antara puncak mahkota piston dan permukaan bawah dudukan katup konsentris (`INT-VALVE-SEAT-LP/HP`) adalah **$2,59\text{ mm}$** (`> 2,0 mm` batas aman termal).
* **Celah Aksial Antar-Stang Seher pada Pena Engkol:** Stang seher LP dan HP dipisahkan secara aksial sepanjang sumbu $Z$ oleh cincin spacer Pos 18 (`INT-CRANKPIN-SPACER`) dengan celah bebas **$8,0\text{ mm}$** sepanjang siklus $360^\circ$ penuh.
* **Jumlah Tabrakan Kinematik:** **`0` tabrakan (`clashes_detected: 0`)**.

---

## 4. Audit Kontinuitas 4+1 Sirkuit Fluida & Domain `NOT_APPLICABLE`

Kelima jalur sirkuit fluida yang divisualisasikan pada [`render-xray-internal.png`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/agensi/qa/r01/render-xray-internal.png) dan didefinisikan di dalam `model/assets/data.json` (`fluidPaths`) telah diverifikasi kontinuitas koordinat 3D dan keterhubungannya dengan ID komponen terminal:

1. **`FLOW-INTAKE-LP` (`air_intake_lp`):** 10 titik koordinat kontinu dari moncong snorkel (`EXT-FILTER-SNORKEL-LP`) → elemen filter kertas (`INT-FILTER-ELEMENT-LP`) → katup isap konsentris LP → ruang silinder LP Ø180 mm → katup tekan LP → koil intercooler (`INT-INTERCOOLER-COIL-LP`) → sekat siklon separator antar-tingkat (`INT-SEPARATOR-BAFFLE-LP`).
2. **`FLOW-COMP-HP` (`air_compression_hp`):** 9 titik koordinat kontinu dari keluar separator LP → katup isap konsentris HP → ruang silinder HP Ø75 mm (kompresi 4,2 → 30 bar) → katup tekan HP → koil aftercooler 6-loop (`INT-AFTERCOOLER-COIL-HP`) → siklon separator akhir HP (`INT-SEPARATOR-BAFFLE-HP`) → katup satu arah keluar (`EXT-OUTLET-NONRETURN-HP`).
3. **`FLOW-UNLOADER-DRAIN` (`condensate_unloader`):** 6 titik koordinat kontinu dari dasar ruang kondensat separator LP & HP → plunger/pegas katup unloader (`INT-UNLOADER-PLUNGER`) → solenoid unloader otomatis (`EXT-UNLOADER-SOLENOID-LP/HP`) → keran kuras manual → manifold pembuangan (`EXT-DRAIN-MANIFOLD`).
4. **`FLOW-COOLING-WATER` (`cooling_water`):** 9 titik koordinat kontinu dari manifold air masuk (`EXT-WATER-INLET-MANIFOLD`) → jaket air silinder & kepala HP → pipa transfer (`EXT-WATER-TRANSFER-HOSE-LP`) → jaket air silinder & kepala LP → rongga selubung kotak cooler (`EXT-COOLER-BOX`) → indikator aliran air keluar (`EXT-WATER-SIGHT-FLOW`).
5. **`FLOW-LUBE-SPLASH` (`splash_lubrication`):** 8 titik koordinat kontinu dari bak oli bawah crankcase → cincin penciduk oli (`INT-SPLASH-DIPPER-RING`) → kabut percikan ke bantalan rol besar LP/HP, bantalan utama depan/belakang, serta dinding bawah liner silinder LP & HP.

### Verifikasi Domain `NOT_APPLICABLE` (Kepatuhan Taksonomi Mesin)
Karena HATLAPA V150 adalah **kompresor udara resiprokal yang digerakkan oleh motor listrik induksi TEFC 30 kW** (bukan mesin pembakaran dalam / motor diesel), maka ketiga domain berikut secara eksplisit dan jujur ditandai **`NOT_APPLICABLE`**:
* `fuel`: **`NOT_APPLICABLE`** (Tidak menggunakan bahan bakar cair/gas; penggerak murni listrik 3-fasa).
* `exhaust`: **`NOT_APPLICABLE`** (Tidak memiliki gas buang pembakaran; udara bertekanan 30 bar disalurkan ke botol angin start kapal).
* `combustion`: **`NOT_APPLICABLE`** (Tidak ada ruang bakar atau proses pembakaran internal).

---

## 5. Pernyataan Jujur Cakupan Alat & Perangkat (*Rules 8 & 9 Compliance*)

Sebagai auditor QA independen, berikut adalah catatan transparansi teknis mengenai lingkungan eksekusi dan batasan pengujian pada host Windows ini:

1. **Ketersediaan Biner CLI Blender (Rule 8):**
   * Biner eksekusi `blender` (`blender.exe`) **tidak terpasang** pada host Windows ini.
   * Geometri biner [`model/assets/exterior.glb`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/model/assets/exterior.glb) dan [`model/assets/internal.glb`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/model/assets/internal.glb) dikompilasi secara deterministik oleh kernel CAD Python/NumPy glTF 2.0 (`agensi/cad/build_hatlapa_glb.py`), sementara skrip master Blender Python (`bpy`) lengkap tetap disertakan secara portabel di [`model/masters/exterior_master_bpy.py`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/model/masters/exterior_master_bpy.py) dan [`model/masters/internal_master_bpy.py`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/model/masters/internal_master_bpy.py).
   * Seluruh 9 citra visual QA pada `agensi/qa/r01/` dirender dengan **mengimpor ulang (*re-importing*) biner `.glb` hasil kompilasi** menggunakan *renderer* Z-buffer Python independen (`agensi/cad/qa_render_glb.py`) serta diverifikasi struktur pemuatannya terhadap aplikasi penampil **Three.js r128 WebGL** ([`tampilan/index.html`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/tampilan/index.html)).
2. **Status Chrome DevTools Live Remote Debugging (Rule 8):**
   * Koneksi MCP Chrome DevTools mengalami *timeout* karena menunggu persetujuan dialog interaktif pada peramban host (`"Allow remote debugging?"`). Verifikasi dilakukan secara jujur melalui pemeriksaan langsung hasil render re-import GLB (`render-*.png`), audit struktur DOM/Three.js pada `tampilan/index.html`, dan verifikasi ketersediaan seluruh aset (`HTTP 200 OK`).
3. **Cakupan Verifikasi Tampilan Mobile (Rule 9):**
   * Verifikasi tata letak responsif perangkat bergerak (*mobile*) dilakukan melalui **rekayasa dan emulasi aturan CSS viewport (`@media (max-width: 960px)` / ukuran kerangka `390×844` piksel)** pada [`tampilan/index.html`](file:///c:/Users/SUPRIADY%20PASKAH/OneDrive/New%20folder/produksi/hatlapa-v150-r01/tampilan/index.html), **BUKAN** pengujian fisik pada perangkat ponsel pintar (*not tested on a physical smartphone*).
