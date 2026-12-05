# Zona `me-lantai` — mesin induk lantai 1 dan poros (riset R02)

Status: RISET / ESTIMATED. Penulis: spesialis_zona_mesin_induk (Claude), 3 Des 2026 WIB. Belum diperiksa QA independen.
Penanda angka: **DOC** = tertulis di sumber publik (dibaca lewat ringkasan WebFetch, perlu dicek manual di PDF sebelum dipakai sebagai data), **EST** = estimasi visual dengan alasan, **GEN** = GENERIC_ONLY (pengetahuan umum engine room, belum ada sumber yang dibuka sesi ini).

Koordinat **dunia** mengikuti BRIEF-R02 (x ke haluan dari sekat belakang, y ke atas dari tank top, z ke starboard). Slot M/E di `ga.json` berada di (12; 0; 0), sehingga **x_dunia = x_lokal + 12**, y dan z sama. Pada model sekarang receiver gas buang berada di −z, jadi **sisi buang (exhaust side) = port (−z)** dan **sisi kendali (manoeuvring/camshaft side) = starboard (+z)**. Pembagian ini cocok dengan pompa, cooler LO dan ECR yang berada di starboard.

---

## 1. Fungsi area dan alasan posisi M/E

Area ini adalah "tulang punggung" kamar mesin: tempat tenaga mesin induk diubah menjadi putaran poros dan dorongan (thrust) ke lambung. Ada tiga alasan M/E ditempatkan di tengah, rendah dan segaris poros.

1. **Segaris poros.** Mesin dua-tak crosshead langsung memutar baling-baling (direct drive). Poros engkol, thrust shaft, intermediate shaft dan tail shaft harus satu garis lurus (alignment) dari flens M/E sampai baling-baling. Karena itu centerline M/E = centerline kapal (z 0), dan tinggi poros engkol ditentukan oleh tinggi boss baling-baling di buritan.
2. **Rendah.** M/E adalah benda terberat di kapal. Pada kelas 60–70 bore, 6 silinder, beratnya 326–665 t (DOC, program mesin MAN B&W). Massa serendah mungkin di atas double bottom menjaga stabilitas (KG rendah). Thrust juga diteruskan ke lambung lewat bedplate, end chock dan engine seating (DOC, engine description). Tank LO sump berada di double bottom di bawahnya, sehingga oli kembali ke tangki secara gravitasi.
3. **Di tengah ruang.** Kedua sisi M/E harus bisa didatangi untuk membuka pintu crankcase, memeriksa ruang bilas (scavenge space) dan mencabut piston. Piston dicabut ke atas lewat lubang overhaul di platform paling atas sisi kendali (DOC). Karena itu crane kamar mesin berada tepat di atas garis silinder.

Akibatnya, ukuran M/E menentukan panjang dan tinggi kamar mesin. Bagian 4 membahas hal ini.

---

## 2. Peralatan sekitar M/E di lantai 1 dan poros

### 2a. Varian besar — M/E dua-tak crosshead, direct drive

Catatan tinggi poros: BRIEF menulis poros di y ≈ 1,0. Untuk kelas mesin ini jarak C (pusat poros engkol ke dasar foot flange) adalah 1,30 m (S60ME-C), 1,30 m (UEC60LSE) dan 1,75 m (G70ME-C9.5) (DOC). Ditambah chock dan seating, pusat poros wajar berada di **y ≈ 1,5–1,9 (EST)**. Pada model, bedplate berakhir di y 1,5, sehingga y 1,5 juga cocok dengan geometrinya. **Usulan: pusat poros di y 1,5.** Lantai 1 di y 1,3, sehingga poros hanya menonjol sekitar 0,45 m di atas floor plates dan perlu shaft guard serta tangga seberang. Konflik ini perlu diputuskan koordinator.

| Tag | Nama | Jml | L×W×H (m) dan alasan | Posisi (dunia) | Sambungan | Akibat bila gagal | Ciri visual |
|---|---|---|---|---|---|---|---|
| ME-TG | Turning gear | 1 | 0,9×0,6×0,8 EST (motor listrik + gearbox worm kecil) | Ujung belakang bedplate sisi kendali, x≈6,6 z≈+1,5 y 0,9–1,7 | Pinion ke turning wheel (DOC), kabel starter + kotak kendali manual (DOC), interlock start | Mesin tidak bisa diputar untuk perawatan. Bila interlock gagal, M/E bisa start saat gear masuk dan gear rusak | Motor abu/warna mesin, tuas engage merah atau kuning, papan "TURNING GEAR ENGAGED" |
| ME-TW | Turning wheel (flywheel) | 1 | Ø2,2×0,3 EST (gigi luar, sebanding tinggi bedplate) | x 6,3–6,6, pusat y 1,5 | Flens poros engkol ↔ intermediate shaft (DOC) | Tidak dapat diputar untuk timing atau inspeksi | Roda baja tanpa cat, gigi rapat, skala derajat dan penunjuk TDC kuning |
| ME-TB | Thrust bearing (Michell, terpadu di bedplate) | 1 | Rumah 1,0×3,0×1,6 EST, bagian ujung belakang bedplate | x 6,8–7,8 | Dilumasi sistem LO M/E (DOC), sensor suhu | Suhu > 75 °C slowdown, > 90 °C shutdown (DOC, Marine Insight). Bila gagal, thrust tidak tertahan | Tutup besar berbaut di ujung bedplate, termometer dan sensor bercabang kabel |
| SH-IS | Intermediate shaft | 1 | Ø0,50 × ~5,7 EST (kelas 10–15 MW pada ~100 rpm). Flens Ø0,95 | x 0,6–6,3, y 1,5, z 0 | Flens M/E ↔ propeller shaft di stern tube | Putus berarti kapal kehilangan propulsi | Baja dibubut berkilap atau dicat merah oksida, baut flens dengan mur hidrolik, pelindung (guard) kuning |
| SH-IB | Intermediate bearing (plummer, half-case) | 1 (2 bila poros > ~8 m) | 1,1×1,3×1,1 EST di atas stool 0,6 m | x≈3,2, di bawah poros | Oli bak sendiri, sensor suhu, kadang air pendingin | Bearing panas atau aus, alignment berubah | Rumah cor terbelah dua, gelas duga oli, termometer, baut fondasi ke stool di tank top |
| SH-EA | Shaft earthing device | 1 | Slip ring Ø0,6×0,1 + dudukan sikat 0,3×0,2×0,4 EST | x≈1,2 di poros | Kabel ke lambung, mV-meter di sekat (GEN) | Arus mengalir lewat bearing, permukaan bearing berlubang (pitting), proteksi katodik baling-baling tidak bekerja (DOC, Wärtsilä) | Cincin tembaga berjalur perak, sepasang sikat (DOC), kabel hijau-kuning |
| SH-LK | Shaft locking / brake | 0–1 opsional | 0,8×0,6×1,0 EST | x≈2,0 | Mekanis | Poros berputar sendiri (windmilling) saat perbaikan | Rahang atau pin merah, rantai gembok. GEN, tidak wajib di semua kapal |
| ST-FS | Stern tube forward seal | 1 | Ø1,1×0,4 EST | x 0,1–0,5, di sekat belakang | Oli dari header tank, drain bocoran | Oli bocor ke bilga atau air masuk | Rumah bulat merah oksida berbaut, pipa kecil oli di atasnya |
| ST-HT | Header tank stern tube | 1–2 | 0,8×0,6×0,8 EST (volume kecil, gravitasi) | **Di luar zona**: geladak 3 kanan belakang, mis. x 1–2, z +4, y ≥ 10,6. Tangki 2–3 m di atas garis air (DOC, Marine Insight) | Pipa turun ke stern tube dan aft seal | Tekanan hilang, air laut masuk ke bearing stern tube | Tangki kecil dengan gelas duga, pipa oli kuning/oranye (ISO 14726) |
| ME-LCS | Local control stand / LOP (emergency control) | 1 | 1,2×0,6×1,8 EST | Sisi kendali, di galeri bawah M/E dekat tengah, mis. x≈11, z≈+2,9, y≈1,3 (GEN) | Kabel ke ECR/bridge, udara kendali | Bila remote gagal, M/E tidak dapat dikendalikan dari tempat | Konsol abu dengan tachometer, telegraf darurat, tuas atau tombol start/stop merah |
| ME-OMD | Oil mist detector | 1 unit + pipa sampling per silinder | 0,6×0,3×0,5 EST | Sisi kendali, x≈12, y≈2,2 | Pipa sampling ke tiap crankcase (DOC, Marine Insight), alarm ke ECR | Ledakan crankcase tidak terdeteksi | Kotak abu dengan layar, pipa tipis dari tiap pintu |
| ME-CRV | Crankcase relief valve | 1 per throw (6) GEN; jumlah menurut bore dan volume crankcase (DOC) | Ø0,35×0,15 EST | Pada pintu crankcase, y 2,5–3,2 | — | Ledakan crankcase merobek pintu, api menyembur ke walkway | Tutup bundar aluminium dengan saringan api (flame arrester), arah buang menjauhi orang |
| ME-CD | Pintu crankcase | 6 per sisi | 1,1×1,6 EST (sesuai pitch) | Di antara kolom A-frame, y 2,1–3,7 | — | — | Pelat berbaut dengan pegangan dan label nomor silinder besar |
| ME-SD | Scavenge drain + test cock | 6 + kolektor | Pipa DN25–40 EST, kotak uji 0,4×0,3×0,5 | Sisi buang (−z), turun dari kotak bilas ke y≈1,5, x per silinder | Ke tangki scavenge drain atau sludge di double bottom (GEN) | Oli dan karbon menumpuk di ruang bilas, kebakaran scavenge | Deretan katup kecil dengan corong uji, noda oli hitam |
| ME-LOI | LO inlet M/E + auto backflush filter | 1 | Pipa DN125 (kartu). Filter 1,2×0,8×1,6 EST | Inlet di (12; 1,7; +2,8) (port kartu). Filter memakai slot `filter-lo` yang ada di pompa-kanan | Pompa LO → cooler → katup termostatik → filter → M/E | LO pressure rendah, slowdown atau shutdown, bearing terbakar | Pipa oranye/kuning, filter silinder ganda dengan motor flushing |
| ME-CO | Cylinder oil daily/measuring tank + lubricator | 1 tangki + 6 lubricator | Tangki 1,0×0,8×1,2 EST | **Di luar zona**: geladak 2 sisi kendali. Lubricator di cylinder frame y≈7 | Gravitasi atau pompa ke lubricator, lalu ke liner | Liner aus atau scuffing | Tangki dengan gelas ukur bergaris, pipa kecil ke tiap silinder |
| ME-AVD | Axial vibration damper | 1 | Ø1,2×0,5 EST | Ujung depan poros engkol, x 17,4–17,9, y 1,5 (DOC: collar damper di ujung depan) | Oli M/E, monitor getaran aksial (DOC, Mk 9+) | Getaran aksial merusak poros engkol dan thrust | Rumah bundar di ujung depan bedplate, sensor dengan kabel |
| ME-PL | Galeri/platform dan handrail M/E | 3 tingkat | Lebar 0,8–1,0 EST | Bawah y≈3,8; tengah y 6,2 (menyatu geladak 2); atas y 10,6 (menyatu geladak 3, berlubang overhaul) | Bracket galeri juga memikul pipa utama (DOC) | — | Grating abu, toe board dan railing kuning. Tangga tidak termasuk suplai pabrik (DOC) |

**Yang tampak dari lantai 1:** bedplate dan baut fondasi, deretan pintu crankcase dengan relief valve, pipa sampling OMD, inlet LO, turning wheel bersama turning gear, intermediate shaft yang dilindungi guard, plummer bearing, slip ring earthing dan sekat belakang dengan forward seal. Kolektor scavenge drain terlihat di sisi buang. Di atas kepala tampak sisi bawah galeri, scavenge air cooler, aux blower dan pipa-pipa yang menempel pada bracket galeri.

**Konflik ruang yang perlu diputuskan.** Walkway minimum 0,8 m tidak terpenuhi di kedua sisi M/E.
- **Starboard:** sisi M/E di z 2,8, sedangkan zona `pompa-kanan` sudah mulai di z 2,8. Usul: cadangkan z 2,8–3,8 di x 6–17,8 sebagai walkway.
- **Port:** jarak z −3,4 ke −2,8 hanya 0,6 m dari zona `udara-tekan` dan `ows`. Usul: geser batas kedua zona ke z ≤ −3,6.

### 2b. Varian kecil — M/E empat-tak + reduction gearbox

Koordinat diberikan **relatif terhadap flens output M/E** (x′ = 0, ke belakang negatif). Pusat poros y′ ≈ 1,0 di atas tank top (kartu `tinggi_poros`). Kelas acuan: 2–3 MW, 6 silinder (EST; Motorship menyebut paket 6L27/38 sekitar 2 MW).

| Tag | Nama | Jml | L×W×H (m) dan alasan | Posisi | Sambungan | Akibat bila gagal | Ciri visual |
|---|---|---|---|---|---|---|---|
| ME4 | M/E 4-tak inline 6 silinder | 1 | 6,0×2,0×3,6 (kartu, EST) | x′ 0 sampai +6, z 0 | JW, LO, udara start, bahan bakar, gas buang (kartu) | Propulsi hilang | Blok satu warna, tutup silinder berderet, turbo di ujung bebas atau ujung flywheel |
| FC | Flexible coupling | 1 | Ø1,0×0,5 EST | x′ −0,5 sampai 0 | Flywheel ↔ poros input gearbox | Getaran torsi masuk ke roda gigi, elemen karet sobek | Cakram dengan elemen karet hitam, guard kuning berlubang |
| GB | Reduction gearbox dengan clutch | 1 | 1,8×2,0×2,2 EST. Offset vertikal input–output 545–780 mm (DOC, Motorship) | x′ −2,3 sampai −0,5. Poros output lebih rendah | Pompa LO terpasang + pompa standby listrik (DOC, Kongsberg). Hidrolik clutch dari sistem gearbox (DOC) | Clutch selip atau gigi rusak, kapal tanpa propulsi | Rumah cor berpenguat rusuk, tutup inspeksi, gelas duga oli, manometer |
| GB-C | Gearbox LO cooler | 1 | 1,2×0,4×0,4 EST | Menempel di sisi gearbox | LT/SW cooling | Oli gearbox panas, alarm, pengurangan beban | Shell-and-tube kecil, pipa hijau/biru |
| GB-TB | Thrust bearing | — | Terpadu di gearbox (GEN) | — | Oli gearbox | Thrust tidak tertahan | Tidak terlihat terpisah |
| SH4 | Intermediate/propeller shaft | 1 | Ø0,22×2–3 EST | x′ −5 sampai −2,3 | Gearbox ↔ stern tube | — | Poros kecil dengan guard |
| OD | CPP oil distribution (OD/FO) box | 0–1 (hanya CPP) | 0,8×0,8×1,0 EST | Di ujung depan gearbox atau di poros (GEN). Kongsberg GFC memakai "FO box" terpisah, GHC/GDC memadukannya dalam gearbox (DOC) | Oli hidrolik lewat poros berlubang ke hub, umpan balik pitch | Pitch tidak dapat diatur, baling-baling terkunci di pitch terakhir | Kotak berbaut dengan pipa hidrolik dan penunjuk pitch |
| HPU | Unit hidrolik CPP | 0–1 | 1,5×1,0×1,2 EST | Dekat gearbox | Pipa ke OD box | Sama dengan OD | Tangki dengan dua motor-pompa |

Turning device kecil (motor atau tuas manual), shaft earthing, plummer bearing dan stern tube seal tetap ada dalam ukuran lebih kecil (GEN). Yang **hilang**: scavenge drain, cylinder oil system, galeri bertingkat dan turning wheel raksasa.

---

## 3. Kritik bentuk `BENTUK['diesel-2tak']` dan perbaikan

Sumber yang dikritik: `.agents/skills/kamar-mesin/scripts/dunia.js` baris 411–461.

### 3a. Yang membuat M/E terlihat amatir

1. **Receiver di sisi yang salah.** Receiver gas buang berada di −z (y 9,5), sedangkan "receiver bilas" berupa silinder di +z (y 6,4). Pada mesin crosshead nyata, receiver bilas berada di **sisi yang sama** dengan receiver gas buang dan tepat di bawahnya. Scavenge air cooler dan dua aux blower ikut menempel di sisi buang (GEN). Sisi kendali justru berisi HCU/pompa bahan bakar, LOP dan pipa-pipa kecil.
2. **Silinder terlalu panjang.** Pitch model = (10,6 − 0,8)/6 = 1,63 m. Jarak silinder kelas yang mirip: S60ME-C 0,94 m, UEC60LSE 1,086 m, G70ME-C9.5 1,26 m, S70ME-C 1,098 m (DOC). Panjang Lmin 6 silinder sekitar 7,4–9,6 m (DOC), sedangkan bedplate model 10,6 m. Mesin tampak seperti "kotak panjang" dengan blok silinder yang jarang.
3. **Ujung belakang kosong.** Tidak ada turning wheel, turning gear, rumah thrust bearing, flens kopling atau chain/gear drive. Inilah bagian yang paling dilihat orang di lantai 1, padahal sumber DOC menyebut semuanya ada di ujung belakang. Ujung depan juga tidak punya axial vibration damper.
4. **Bedplate terlalu tipis dan tanpa fondasi.** Pelat baja 0,5 m ditambah kotak 1,0 m terlihat seperti alas. Bedplate nyata tinggi (G ≈ 1,8–2,1 m, pusat poros engkol ke titik terendah, DOC). Bedplate juga punya foot flange lebar (B1 3,4–4,8 m, DOC), deretan baut holding-down hidrolik, end chock dan side chock.
5. **"Anak tangga belang kuning-hitam" di geladak tutup silinder** tidak punya fungsi nyata. Di sana seharusnya ada **grating platform atas dengan lubang overhaul piston** (DOC), toe board kuning dan railing.
6. **Tidak ada galeri dan railing pada mesin.** Mesin crosshead tanpa galeri bertingkat langsung tampak seperti mainan. MAN memasok gallery bracket, stanchion, railing dan platform (DOC).
7. **Warna monoton mint (#a9d4b4).** Semua bagian memakai keluarga warna yang sama, sehingga bagian logam tak dicat, insulasi, pipa media dan pelat pelindung tidak terbedakan. Warna kuning kehijauan (#d3df84) untuk aktuator dan pipa tidak punya makna ISO 14726.
8. **Pipa terlalu sedikit dan tanpa media.** Hanya ada beberapa batang pendek. Mesin nyata dibalut pipa: bahan bakar ber-dinding ganda, hidrolik 300 bar (DOC), JW inlet/outlet per silinder, LO ke crosshead, udara start ke tiap tutup silinder, udara kendali, cylinder oil dan pipa drain.
9. **Pintu crankcase** memakai 10 baut melingkar pada kotak, sehingga terlihat seperti lubang lampu. Relief valve tidak dibedakan dari pintu, dan pelat kuning kecil tidak punya arti.
10. **Turbo + uptake.** Turbo dibuat dari tiga silinder tanpa rumah kompresor, saringan/silencer intake (DOC: turbo mengisap langsung dari kamar mesin lewat intake silencer), kompensator, maupun saluran ke scavenge air cooler. Uptake berupa satu tabung polos dengan tiga cincin.

### 3b. Daftar perbaikan (cukup dengan kotak dan silinder)

Koordinat dalam **lokal M/E**.

1. **Proporsi.** Pilih kelas "6 silinder ~70 bore" dengan pitch 1,2–1,26 m (EST, mengacu G70ME-C9.5). Bedplate x −4,6 … 4,6 (≈9,6 m), sehingga ada ruang 1,5–2 m di ujung belakang untuk turning wheel dan kopling. Pusat poros engkol di y 1,5. Tutup silinder tetap di y ≈ 9,3–10 dan aktuator sampai y ≈ 11,2. Ini konsisten dengan D ≈ 8,9–9,6 m di atas pusat poros engkol (DOC kelas 60–62).
2. **Bedplate.** Kotak y 0,15–1,5 lebar 4,6 dengan foot flange (kotak tipis y 0,15–0,35 selebar 4,8). Tambahkan baut holding-down: deret silinder Ø0,05 tiap 0,5 m dengan mur hex (kotak kecil). Pasang chock merah oksida/abu y 0–0,15 di bawah flange. Bagian ini berwarna abu gelap seperti fondasi, bukan warna mesin.
3. **Frame box / A-frame.** Tetap y 1,5–5,0. Tiap pintu crankcase berupa pelat 1,0×1,5 m menonjol 0,04 m, dengan 6–8 "dog" (kotak kecil) di tepinya dan plat nomor silinder putih. Pada 1 dari 1–2 pintu per silinder dipasang relief valve: silinder Ø0,35 menonjol 0,15 m, cakram depan abu terang, cincin gelap sebagai flame arrester. Pipa sampling OMD (silinder Ø0,015) menghubungkan tiap pintu ke satu kotak OMD.
4. **Sisi buang (−z).** Pindahkan receiver bilas ke −z: silinder Ø1,1 di y ≈ 5,8. Receiver gas buang Ø1,2 di atasnya (y ≈ 9,0), dibalut insulasi perak dengan sambungan sabuk (cincin tipis tiap 1 m). Tambahkan kotak scavenge air cooler (≈2,0×1,2×2,5) di ujung belakang di bawah turbo, dua aux blower (silinder Ø0,7 dengan motor), dan deretan scavenge drain + kolektor turun ke lantai.
5. **Sisi kendali (+z).** Deret HCU per silinder (kotak 0,6×0,5×0,9 di y ≈ 7), pipa hidrolik dan bahan bakar dinding ganda (silinder kecil berpasangan), LOP di galeri bawah, inlet LO DN125 di y 1,7, dan lubricator cylinder oil (kotak kecil per silinder di y ≈ 7,4).
6. **Ujung belakang.** Rumah thrust bearing (kotak 1,0×3,0×1,6 dengan tutup dan termometer), turning wheel Ø2,2 tebal 0,3 dengan skala derajat dan penunjuk kuning, turning gear (kotak + silinder motor) di +z, serta flens kopling Ø0,95 berbaut 10 menuju intermediate shaft.
7. **Ujung depan.** Axial vibration damper (silinder Ø1,2×0,5) dengan sensor, dan pelat tutup ujung depan bedplate.
8. **Tutup silinder.** Satu silinder baja tempa Ø1,3 (abu gelap/logam, bukan warna cat). Rumah katup buang di tengah, aktuator hidrolik di atasnya, katup udara start dan safety valve (silinder kecil merah), pipa JW outlet ke manifold. Saluran buang per silinder memakai kompensator (cincin bergelombang = 3–4 cincin tipis) sebelum masuk receiver.
9. **Galeri tiga tingkat.** Grating lebar 0,8–1,0 m (kotak tipis abu gelap) dengan stanchion Ø0,04 tiap 1,2 m, railing dua batang kuning, toe board 0,1 m kuning. Galeri bawah di y ≈ 3,8 pada kedua sisi. Galeri tengah dan atas menyatu dengan geladak 2 dan 3. Platform atas diberi lubang overhaul bertutup di atas tiap silinder. Tambahkan tangga miring baja di ujung belakang dan depan.
10. **Warna.**
    - Badan mesin: satu warna pabrik/galangan, sesuai foto pemilik (MT Emmanuel). Varian umum hijau muda atau abu muda (GEN).
    - Bagian tak dicat: logam mesin (turning wheel, poros, flens, batang aktuator).
    - Insulasi: perak/abu muda bertekstur lembaran.
    - Pipa: keluarga warna ISO 14726 (biru FW, hijau SW, oranye/kuning LO, cokelat FO, abu udara).
    - Peringatan: merah untuk safety valve, kuning untuk guard dan railing.
11. **Turbo dan uptake.** Silencer intake (silinder Ø1,6 berlubang dengan cincin), rumah kompresor (setengah torus didekati silinder pendek), rumah turbin abu gelap, kompensator ke uptake, dan saluran turun ke scavenge air cooler. Posisi turbo di ujung belakang boleh dipertahankan demi uptake x 6 dalam BRIEF, tetapi beri catatan bahwa susunan side-mounted di sisi buang juga umum (GEN).

---

## 4. Konsep skala — M/E kecil + gearbox

| Ukuran | Varian besar (R02) | Varian kecil (usulan) | Alasan |
|---|---|---|---|
| Tenaga M/E | ~10–15 MW, ~80–110 rpm (EST) | 2–3 MW, 750–800 rpm (EST; L27/38 340 kW/silinder pada 800 rpm, DOC) | Kapal kargo umum atau feeder kecil |
| Panjang kamar mesin | 28 m | **14–16 m EST** | Shaft line 2–3 + gearbox 1,8 + coupling 0,5 + M/E 6 + ruang depan 4–5 untuk pompa, genset dan jalan |
| Tinggi tank top → deckhead | 15 m | **7–8 m EST** | M/E 3,6 + angkat piston ~1,5–2 + balok/crane 0,6–1 (GEN) |
| Jumlah lantai | 3 (y 1,3; 6,2; 10,6) | **2**: floor plates y≈0,8–1,0, flat y≈4,0 | Tidak perlu flat tutup silinder |
| Setengah lebar | 8,8–10,3 m | **6–7 m EST** | Lambung kapal 2–3 MW lebih sempit |
| Tinggi poros | y 1,5 (usulan) | y≈1,0 (kartu) | C mesin 4-tak kecil jauh lebih kecil |
| Uptake | Ø1,6, sampai y 15 | Ø0,35–0,5 (port kartu DN350) | Volume gas buang kecil |

**Zona yang hilang atau mengecil (EST/GEN):**
- **Geladak 3 dan flat tutup silinder: hilang.** ECR pindah ke flat y≈4 (ruang kecil 4×3 m) atau kendali hanya dari anjungan.
- **Boiler:** bila bahan bakar hanya MDO/MGO, boiler bisa tidak ada. Bila memakai HFO, cukup boiler komposit kecil atau thermal oil heater.
- **Purifier:** 1–2 unit (FO + LO), sebagian kapal kecil hanya memakai filter.
- **Udara tekan:** botol angin dan kompresor lebih kecil, tetap 2 unit kompresor dan 2 botol menurut kebiasaan class (GEN).
- **Genset:** 2–3 unit kecepatan tinggi berukuran ~3×1,2×1,8 (EST).
- **FWG:** kecil atau tidak ada.
- **OWS:** ukurannya hampir tetap. Bilga tetap harus diolah, sehingga zona ini mengecil paling sedikit.
- **Sistem M/E yang hilang:** cylinder oil, scavenge drain, sistem LO crosshead, turning wheel besar dan crane 2-tak.
- **Yang muncul:** gearbox, flexible coupling, cooler gearbox, serta HPU dan OD box bila memakai CPP.

**Aturan skala untuk dunia.** Panjang kamar mesin ≈ L(shaft line di ruang) + L(M/E + gearbox) + 4–5 m ruang depan. Tinggi ≈ tinggi M/E + tinggi angkat overhaul + 1 m. Setiap zona perlu ditulis sebagai fungsi kotak M/E, bukan angka tetap, supaya penukaran slot dapat menghitung ulang ruang.

---

## 5. Sumber dan batas bukti

| Sumber | Dipakai untuk | Batas bukti |
|---|---|---|
| [Everllence/MAN ES, ME engine description 50-35ME-C9 (199 05 61-7)](https://man-es.com/applications/projectguides/2stroke/content/199056174.pdf) | Turning gear dan blocking device, thrust bearing Michell di ujung belakang, flens ujung belakang dan collar damper depan, holding-down bolt, galeri tanpa tangga, lubang overhaul piston | Dibaca lewat ringkasan WebFetch. Unduh langsung diblokir proxy (403) |
| [Engine description G95-80ME-C10.5 (199 11 09-6)](https://www.man-es.com/applications/projectguides/2stroke/content/199110962.pdf) | Konfirmasi butir di atas dan bracket galeri yang memikul pipa | Sama |
| [Engine description G95-50ME-C10.7/.5 (199 07 85-8)](https://man-es.com/applications/projectguides/2stroke/content/199078584.pdf) | Konfirmasi | Sama |
| [MAN ES Marine Engine Programme](https://man-es.com/docs/default-source/document-sync-archive/marine-engine-programme-eng.pdf) | Jarak silinder, B1, C, H1, Lmin, dry mass S/G50–70ME-C | Ringkasan; data G80 tidak konsisten (selisih Lmin ≠ A), jadi tidak dipakai |
| [J-ENG UEC60LSE-Eco-B1](https://www.j-eng.co.jp/product/product-lineup/UEC60LSE-Eco-B1.html) | L, LCC, B, C, D, G kelas 60 bore | Ringkasan |
| [WinGD X62-B](https://my.wingd.com/media/ekenvdar/x62-b_20240718_1644.pdf) | B, C, D, F, G kelas 62 bore | Kolom "Length A" dalam ringkasan tampak berisi angka tenaga (kelipatan 2900), sehingga **ditolak** |
| [Marine Insight — Stern tube arrangement](https://www.marineinsight.com/understanding-stern-tube-arrangement-on-ships/) | Header tank 2–3 m di atas garis air, jenis seal | Artikel populer |
| [Marine Insight — Propeller shaft design](https://www.marineinsight.com/naval-architecture/marine-propeller-shaft-design-and-construction/) | Urutan thrust/intermediate/tail shaft, bearing half-case | Artikel populer, tanpa angka ukuran |
| [Marine Insight — Crankcase explosion](https://www.marineinsight.com/main-engine/how-to-prevent-crankcase-explosion-on-a-ship/) | Relief valve, cara kerja OMD | Tanpa angka setting |
| [Marine Insight — Propulsion engine protection](https://www.marineinsight.com/main-engine/how-marine-propulsion-engine-of-the-ship-is-protected/) | Interlock turning gear, batas suhu thrust 75/90 °C, overspeed 107 % | Angka generik, bukan untuk mesin tertentu |
| [Wärtsilä Encyclopedia — Shaft earthing device](https://www.wartsila.com/encyclopedia/term/shaft-earthing-device) | Fungsi dan bentuk slip ring + sikat | Posisi tidak disebut |
| [marinediesels.info — Scavenge inspection](https://marinediesels.info/repairs/scavenge_insp.htm) | Isi pemeriksaan ruang bilas, drain | Lokasi pintu tidak disebut |
| [Kongsberg reduction gears](https://www.kongsberg.com/maritime/products/reduction-gears/reduction-gears/) | Clutch hidrolik, pompa LO terpasang + standby, FO box terpisah atau terpadu | Rentang 2–18 MW |
| [Motorship — L27/38 propulsion package](https://www.motorship.com/?p=128454) | 340 kW/silinder pada 800 rpm, offset gearbox 545–780 mm | Artikel lama; angka 780 mm hasil koreksi salah ketik |

**Gagal dibuka:** halaman propulsi Everllence (izin tidak dijawab tepat waktu), halaman CPP Wärtsilä (batas kuota alat) dan unduhan langsung PDF man-es.com (proxy 403). Foto lantai M/E tanker dan foto M/E 4-tak + gearbox **tidak** dibuka sesi ini, sehingga ciri visual memakai acuan foto pemilik R01 dan GEN. Semua ukuran peralatan sekitar M/E adalah EST, bukan angka OEM.
