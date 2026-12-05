# Zona `udara-tekan` — ruang kompresor dan botol angin (R02, riset)

Status: REPRESENTATIF. Disusun oleh peran `spesialis_zona_udara_tekan` pada 3 Des 2026 untuk tahap riset. Belum melewati QA independen.
Penanda data: **DOCUMENTED** berarti ada di sumber publik yang tercantum di §5. **GENERIC_ONLY** berarti praktik umum buku ajar/kelas tanpa angka OEM. **ESTIMATED** berarti estimasi visual koordinator dengan alasan. Tidak ada angka OEM Tanabe atau pabrikan lain yang dipakai sebagai data kapal ini.

Area (BRIEF-R02): lantai 1 (floor plate y 1,3), x 7,5–16,5, z −8,6 – −3,4, tinggi bebas 2,6 m.
**Koordinat lokal:** x_l = x − 7,5 (0–9,0, ke haluan); y_l = y − 1,3 (ke atas); z_l = z + 8,6 (0–5,2). z_l = 0 adalah sisi lambung kiri dan z_l = 5,2 adalah sisi dalam yang menghadap sumur M/E.

## 1. Fungsi zona dan alasan lokasi

Zona ini adalah "paru-paru" start kapal. Main air compressor mengisi main air receiver sampai sekitar 30 bar. Udara dari receiver dipakai untuk men-start M/E dan genset. Udara yang diturunkan ke 7–8 bar menjadi service air, sedangkan control air adalah cabang yang disaring dan dikeringkan untuk katup pneumatik (DOCUMENTED, Marine Insight). Tanpa udara start, M/E dua-tak tidak bisa di-start atau di-reverse sehingga kapal tidak dapat olah gerak.

Alasan lokasi:
- **Dekat titik masuk udara start M/E.** Port `udara_start` pada kartu M/E berada di dunia (11; 8,4; −2,8), atau x_l 3,5. Titik ini tepat di sisi dalam zona, sehingga pipa 30 bar ke katup start utama menjadi pendek. Pipa pendek berarti sedikit sambungan, sedikit kebocoran, dan sedikit kantong kondensat.
- **Tepat di bawah zona genset (geladak 2, x 1–18, z −9,2 – −4,6).** Pipa start genset cukup naik tegak menembus geladak.
- **Di depan zona OWS (x_l < 0).** Drain kompresor dan botol berupa emulsi oli-air. Drain ini dialirkan ke bilge holding/sludge di zona OWS dan tidak boleh langsung overboard.
- **Lantai 1, di sisi lambung.** Area ini relatif sejuk dan dekat trunk ventilasi suplai. Udara isap yang dingin meningkatkan kapasitas kompresor. Lokasinya juga jauh dari boiler (geladak 3) dan purifier (uap oli).
- Kompresor dan botol yang berat duduk di atas pondasi tank top yang kaku.

## 2. Daftar peralatan

Format: **Tag — nama (jumlah)**. Ukuran L×W×H dalam meter, dengan L searah x. Posisi menunjuk pusat tapak lokal (x_l, z_l), lalu disusul alasan, hulu→hilir (media), akibat bila gagal dan ciri visual.

**MAC-1/2 — Main air compressor (2)**
- Ukuran: 1,7×0,9×1,2 (ESTIMATED, sama dengan kartu `tanabe-h-74`). Sebagai pembanding, Sperre XW150 berukuran 1,45×0,95×0,85 m untuk 140 m³/h (DOCUMENTED). Kompresor M/E dua-tak besar biasanya lebih besar.
- Posisi: MAC-1 (1,15; 2,75), x_l 0,3–2,0; MAC-2 (3,65; 2,75), x_l 2,8–4,5; z_l 2,3–3,2. Celah 0,8 antarunit cukup untuk membuka tutup silinder dan cooler. Bagian depan menghadap ruang servis selebar 1,1 m dan walkway.
- Hulu→hilir: udara kamar mesin → intake filter → LP → intercooler → HP → aftercooler → separator → non-return + isolating valve → charging header → MAR. Air tawar pendingin dari sistem LT. Seri Tanabe H dinyatakan berpendingin air tawar (DOCUMENTED).
- Bila gagal: satu unit mati masih aman karena aturan mensyaratkan minimal dua kompresor dan salah satunya digerakkan mandiri (DOCUMENTED). Jika keduanya mati, udara start tidak bisa diisi ulang, sehingga olah gerak di pelabuhan terancam. Udara yang bercampur oli akibat aus ring atau separator kotor menjadi bahan bakar bagi starting air line explosion (DOCUMENTED).
- Visual: kompresor torak tegak dua tingkat dengan motor horizontal pada bedplate bersama. Ada coupling guard, peredam kaki, dan intake filter/silencer silinder di kepala LP. Pipa pendingin kecil berwarna biru (FW). Papan gauge LP/HP/LO terpasang di badan unit. Separator kecil bersolenoid drain dengan selang fleksibel menuju DT. Warna mengikuti foto OEM yang dipilih; sementara memakai hijau-abu kartu R01 (#5f9f7a, ESTIMATED).

**TAC — Topping-up/emergency compressor (1)**
- Ukuran: 0,9×0,6×0,9 (ESTIMATED; Sperre HL2/90A seberat 326 kg dan 35 m³/h tanpa dimensi publik).
- Posisi: (5,65; 2,7), x_l 5,2–6,1.
- Hulu→hilir: sama dengan MAC, tetapi dapat mengisi AAR secara langsung.
- Fungsi: menutup kebocoran tanpa menjalankan MAC besar. Saat dead ship, unit ini mengisi botol agar genset bisa di-start. Unit harus diberi daya dari emergency switchboard atau digerakkan mesin sendiri (DOCUMENTED).
- Usul: pilih jenis berpendingin udara, misalnya HL2/90A dengan kipas aksial (DOCUMENTED). Unit ini tidak bergantung pada pompa air pendingin saat blackout.
- Bila gagal: kapal kehilangan jalur pemulihan dari blackout total.
- Visual: unit kecil bersirip dengan kipas di depan dan cat berbeda dari MAC. Beri pelat "EMERGENCY".

**MAR-1/2 — Main air receiver (2, kembar)**
- Ukuran: tabung horizontal Ø1,1 × L 2,9 di atas dua saddle setinggi 0,2. Tinggi total dengan kepala katup sekitar 1,7 m (ESTIMATED).
- Volume visual sekitar 2,5 m³ per botol. Angka ini hanya berasal dari geometri. Volume nyata harus dihitung dari konsumsi udara start pada project guide M/E. Aturan mensyaratkan **12 start berturut-turut tanpa isi ulang untuk M/E reversible** dan **6 start untuk M/E non-reversible**, ditambah 3 start untuk setiap genset. Kapasitas dibagi ke minimal dua botol berukuran hampir sama (DOCUMENTED, DNV via SAMK; Merchant Shipping Reg. 55).
- Posisi: sisi lambung, z_l 0,3–1,4 dengan pusat 0,85. MAR-1 berada di x_l 0,3–3,2 dan MAR-2 di x_l 3,6–6,5. Jarak 0,3 dari lambung disediakan untuk gading/web frame.
- Alasan bentuk horizontal: botol tegak yang umum di foto (≈Ø1 × 3,5–4 m) tidak muat di bawah 2,6 m.
- Botol sedikit dimiringkan ke ujung belakang, tempat drain berada (GENERIC_ONLY).
- Hulu→hilir: charging header → filling valve → botol. Dari botol, udara keluar melalui outlet M/E ke starting air header lalu ke katup start utama M/E. Outlet lain menuju AAR/genset dan service air (PRS-S) (DOCUMENTED, Marine Insight).
- Bila gagal: botol tetap mampu memberi start dengan satu unit tersisa, tetapi jumlah start berkurang setengah. Korosi di sekitar drain adalah temuan umum (DOCUMENTED). Ruptur bejana bertekanan 30 bar sangat berbahaya.
- Visual: cangkang baja abu terang atau hijau muda dengan stensil "STARTING AIR RECEIVER No.1", pelat nama, dan tanggal uji hidrostatik. Uji hidrostatik dilakukan pada 1,5× tekanan kerja (DOCUMENTED). Kepala katup memakai handwheel. Manhole bertutup baut berada di sisi yang menghadap lorong. Ada gauge 0–40 bar dengan garis merah, compensation ring di setiap nozzle, dan noda karat tipis di bawah drain.

**AAR — Auxiliary/genset air receiver (1)**
- Ukuran: tabung tegak Ø0,64 × 2,3 (kartu `botol-angin` yang sudah ada, ESTIMATED).
- Posisi: (7,3; 0,85).
- Hulu→hilir: MAR atau TAC → AAR → genset di geladak 2 dan horn/QCV sesuai kebutuhan.
- Bila gagal: genset masih bisa di-start dari MAR melalui crossover. Bila semua botol kosong saat blackout, bergantunglah pada TAC.
- Visual: botol tegak kecil berkepala katup. Kaki berupa tiga pelat atau cincin yang dilas ke lantai, dengan clamp ke penopang lambung.

**SAR — Service air receiver (1)**
- Ukuran: tegak Ø0,8 × 2,0 (ESTIMATED).
- Posisi: (8,45; 0,85).
- Hulu→hilir: PRS-S (7–8 bar) → SAR → service air ring untuk tool pneumatik, hydrophore, soot blowing, dan horn. Kebutuhan ini ditulis sebagai GENERIC/DOCUMENTED (merchantnavydecoded).
- Bila gagal: kerja bengkel dan perawatan terhambat. Botol ini tidak kritis untuk propulsi.
- Visual: lebih kecil dan pendek dari MAR. Pita pipa keluarnya oranye.

**PRS-S/PRS-C — Reducing station (1 rangka)**
- Ukuran: rangka katup 0,9×0,3×1,6 (ESTIMATED).
- Posisi: x_l 6,9–7,8, z_l 2,5–2,8, menghadap lorong z_l 1,4–2,3.
- Isi: dua reducing valve paralel (satu kerja, satu cadangan) dari 30 ke 7 bar, safety valve di hilir, dan gauge sebelum/sesudah. Susunan ini GENERIC_ONLY.
- Bila gagal: jika katup macet terbuka, sistem 7 bar mengalami over-pressure dan safety valve hilir mengangkat. Jika macet tertutup, service/control air hilang.

**CAF + CAD + CAR — Control air filter, dryer dan receiver**
- CAF: prefilter dan coalescer sampai sekitar 0,3 µm dengan gauge diferensial (DOCUMENTED). Posisi pada rangka x_l 7,8–8,2.
- CAD: dryer 0,6×0,5×1,0 (ESTIMATED) di x_l 8,2–8,8, z_l 2,6–3,1. Jenis membran disebut sumber, sedangkan jenis refrigeran juga umum (GENERIC_ONLY).
- CAR: Ø0,45 × 1,3 di (8,6; 3,7).
- Hulu→hilir: SAR → CAF → CAD → CAR → kontrol pneumatik M/E, katup regulasi, dan QCV/damper bila tidak memakai botol tersendiri.
- Bila gagal: air atau oli di control air menyebabkan katup kontrol macet dan respons manuver salah. Akibatnya bisa sangat mahal.
- Visual: CAD berupa kabinet putih/abu dengan kisi kipas dan lampu indikator. Filter memakai mangkuk logam dan auto drain bertipe pelampung (DOCUMENTED).

**ADT — Auto drain / drain trap**
- Ada di setiap tahap kompresor, di MAR, AAR, SAR, dan CAF.
- Pada kompresor, katup solenoid membuang kondensat secara berkala dan berfungsi sebagai unloader saat start/stop. Unloader menurunkan arus start, yang menurut sumber sekitar 5× arus nominal (DOCUMENTED, merchantnavydecoded).
- Drain botol juga dibuka manual setiap jaga (DOCUMENTED).
- Hilir: drain header di bawah floor plate pada lajur bawah y 0,7 dunia → bilge holding/sludge di zona OWS.
- Bila gagal: air masuk ke M/E, korosi botol, dan oli menumpuk di pipa start.
- Visual: katup kecil bersolenoid, corong tundish, dan pipa drain hitam/abu ke bawah lantai.

**SV — Safety valve**
- Lokasi: di setiap botol dan di setiap tahap kompresor. Untuk tekanan kerja 30 bar, setel botol sekitar 32 bar (DOCUMENTED, Marine Insight). Sperre XW menyetel safety valve HP sekitar 3 bar di atas HP (DOCUMENTED).
- Cooler kompresor memakai bursting disc pada jaket air (DOCUMENTED).
- Buangan dialirkan ke tempat aman.
- Visual: katup pegas berkap dengan tuas uji dan segel kawat.

**FP — Fusible plug**
- Lokasi: di bawah atau samping botol. Titik leleh sekitar 104 °C (DOCUMENTED, Marine Insight). Saluran buangnya dialirkan ke luar kamar mesin (DOCUMENTED).
- Fusible plug pada discharge kompresor tercantum sekitar 232 °C (DOCUMENTED, merchantnavydecoded). Kedua angka ini berasal dari sumber sekunder dan berbeda fungsi.
- Bila gagal: saat kebakaran, botol yang terisolasi dari SV bisa pecah.
- Visual: sumbat kecil berheksagon dengan pipa tipis yang naik ke atas.

**PG — Pressure gauge**
- Daftar gauge: MAR/AAR 0–40 bar, papan kompresor LP/HP/LO, sistem 7 bar 0–10 bar, dan gauge diferensial filter.
- Alarm tekanan rendah udara start dikirim ke anjungan dan kamar mesin. Level alarm harus masih memungkinkan start ulang M/E (DOCUMENTED, DNV via SAMK).
- Visual: dial Ø100–150 berbingkai kuningan atau krom, dengan pelat nama kecil (ESTIMATED).

**IV — Isolating dan non-return valve**
- Non-return di setiap discharge kompresor. Di antara kompresor dan botol tidak boleh ada sambungan ke sistem lain (DOCUMENTED, SAMK).
- Isolation non-return valve dipasang di suplai setiap mesin (DOCUMENTED).
- Non-return antara manifold dan botol menahan rambatan ledakan (DOCUMENTED).
- Visual: katup globe berbadan baja tempa dengan handwheel. Valve tag berbentuk pelat kuningan bernomor.

**SP-1/2/3 — Starter panel MAC-1, MAC-2 dan TAC**
- Ukuran: masing-masing 0,45×0,3×0,8, terpasang pada satu rangka bebas di x_l 6,9–8,2, z_l 3,6–3,9, dengan muka menghadap walkway (ESTIMATED).
- Fungsi: selektor AUTO/MANUAL dan LEAD/LAG, start/stop otomatis lewat pressure switch, emergency stop, dan hour meter. Trip yang terhubung: LO rendah sekitar 2 bar, suhu udara keluar tinggi, aliran air pendingin hilang, dan overload motor (DOCUMENTED, merchantnavydecoded).
- Bila gagal: kompresor tidak start otomatis, sehingga botol turun diam-diam sampai alarm.
- Visual: kabinet baja abu muda (RAL 7035 umum) dengan lampu hijau/merah, ammeter, dan tombol jamur merah.

**IF — Intake filter/silencer**
- Lokasi: satu di setiap kompresor, di atas kepala LP.
- Arahkan outlet duct ventilasi suplai ke atas area kompresor pada lajur atas y_l ≥ 2,6.
- Bila tersumbat: kapasitas turun dan suhu discharge naik.
- Visual: tabung berkisi atau kertas lipat dengan kap.

**CW — Pendingin air tawar MAC**
- Jalur: supply/return LT FW DN25–32 (ESTIMATED). Sperre XW150 butuh sekitar 40–50 l/min (DOCUMENTED).
- Lengkapi dengan katup, flow switch, dan termometer.
- Bila gagal: trip no-flow atau suhu tinggi. Jika tube cooler retak, bursting disc pecah.
- Visual: pipa biru RAL 5015 sesuai ISO 14726.

**Pipa udara (SAP)**
- Pipa tekanan tinggi: kompresor → charging header (DN40, ud-01..04) → MAR → starting air header (DN65) → M/E. Genset dilayani pipa DN40 (ud-05..09, ESTIMATED R01).
- Pita ISO 14726: dasar abu RAL 7001. Udara HP diberi pita merah (GY–RD–GY), udara LP/service oranye (GY–OG–GY), dan control air violet (GY–VT–GY) (DOCUMENTED, ISO 14726:2008).
- Tandai di setiap penetrasi, di dekat katup, dan setiap 3–5 m, lengkap dengan panah aliran (DOCUMENTED).

**DT — Drain tray**
- Tapak: di bawah MAC-1, MAC-2 dan TAC, masing-masing tapak alat +0,1 m dengan bibir 50 mm (ESTIMATED).
- Bila tidak ada: oli bocor merembes ke lantai dan bilge sehingga licin dan menjadi sumber kebakaran.
- Visual: baki baja dicat dengan sumbat drain dan bekas noda oli.

## 3. Sketsa tata letak (tampak atas, lokal; x_l → haluan, z_l ↓ ke dalam)

```
z_l 0,0 ── lambung kiri (gading/web frame) ──────────────────────────
z_l 0,3  [MAR-1 ═══ 0,3–3,2 ═══] [MAR-2 ═══ 3,6–6,5 ═══] (AAR) (SAR)
z_l 1,4 ───────── lorong servis 0,9 m (drain, manhole, kepala katup) ─
z_l 2,3  [MAC-1 0,3–2,0] ░ [MAC-2 2,8–4,5] ░ [TAC 5,2–6,1] ░ [PRS|CAF|CAD]
z_l 3,2 ───────── ruang servis depan kompresor 1,1 m ──────────────────
z_l 3,6                                          [SP-1|2|3] (CAR)
z_l 4,3 ═════════ WALKWAY UTAMA 0,9 m (OWS ↔ pompa kiri) ══════════════
z_l 5,2 ── tepi zona; railing sumur M/E di z dunia −3,0 ─────────────
         x_l 0                                                 x_l 9,0
```

- Walkway utama z_l 4,3–5,2 menghubungkan zona OWS dan pompa kiri. Lorong servis z_l 1,4–2,3 memberi akses ke drain dan manhole. Kedua jalur selebar 0,9 m, lebih dari batas minimum 0,8.
- Celah antarkompresor 0,8 m. Di atas tiap MAC, sediakan padeye/lifting beam di bawah balok geladak 2 untuk mengangkat kepala silinder dan piston.
- Pipa mendatar hanya boleh di lajur dunia y ≥ 3,9 (charging header usul z_l 1,85 pada y 4,3; starting air header z_l 4,8 pada y 4,1) atau di bawah floor plate y 0,7. Kolektor R01 `hdr-udara-start` y 4,0 tidak berada di lajur; perlu dirapikan oleh router.
- Pipa ke genset menembus geladak 2 secara tegak di atas AAR.

## 4. Hal penting yang mungkin belum terpikirkan pemilik

1. **M/E menentukan ukuran botol.** M/E dua-tak direct-reversible butuh 12 start, sedangkan M/E kecil dengan gearbox/CPP yang non-reversible cukup 6 start (DOCUMENTED). Saat slot M/E ditukar, MAR, MAC dan zona boleh mengecil. Volume dan kapasitas harus menjadi parameter kartu, bukan angka tetap.
2. **Waktu isi.** Seluruh kompresor bersama-sama harus mengisi botol dari atmosfer sampai penuh dalam 1 jam, dengan kapasitas dibagi kira-kira sama (DOCUMENTED). Ini menghubungkan ukuran MAC dengan MAR.
3. **Botol udara generator darurat tidak diletakkan di sini.** Jika generator darurat di-start dengan udara, botolnya terpisah dan berada di ruang generator darurat. Sambungan ke sistem kamar mesin hanya boleh melalui screw-down non-return valve di ruang tersebut (DOCUMENTED).
4. **Ledakan pipa udara start.** Oli dari kompresor, oksigen, dan katup start silinder yang bocor dapat memicu ledakan. Perlindungan yang diperlukan: flame arrester/bursting disc per silinder untuk M/E reversible berbore >230 mm, relief valve manifold, drain setiap jaga, dan separator yang terawat (DOCUMENTED). Ini layak menjadi langkah tur.
5. **Kebakaran dan CO₂.** Fusible plug dan pipa buang SV harus keluar dari kamar mesin. Marine Insight menyebut atmospheric relief valve dibuka sebelum pelepasan CO₂. Cocokkan dengan prosedur kapal.
6. **Tinggi 2,6 m memaksa botol horizontal.** Jika pemilik ingin tampak botol tegak seperti di foto, naikkan batas khusus zona ini sampai di bawah balok geladak 2 (y dunia ≤ ~5,6). Akibatnya, lajur pipa atas di atas botol tidak boleh dipakai.
7. **Kartu sambungan baru.** `tanabe-h-74` baru memiliki `udara_keluar`. Tambahkan `cw_masuk`, `cw_keluar` dan `drain`. MAR horizontal perlu kartu baru dengan port `isi`, `keluar_me`, `keluar_ae`, `keluar_layanan`, `drain`, `sv_buang` dan `fp_buang`. Kartu `botol-angin` lama cocok untuk AAR.
8. **Kebisingan.** Unit kecil saja tercatat 84 dBA (DOCUMENTED). Pasang tanda wajib pelindung telinga.
9. **Opsi service air terpisah.** Kompresor sekrup 7–13 bar (seri Tanabe TAS, DOCUMENTED) menghemat udara 30 bar. Opsi ini butuh slot sekitar 1,2×0,8, misalnya menggantikan TAC bila emergency compressor dipindah.
10. **Gading dan bentuk lambung di z −8,6.** Setengah lebar lantai 1 hanya sekitar 8,8 m. Periksa tonjolan web frame dan lengkung bilge sebelum memasang MAR. Jarak 0,3 m adalah asumsi.

## 5. Sumber

| Judul | URL | Dipakai untuk | Batas bukti |
|---|---|---|---|
| Compressed Air Line On Ships – A General Overview (Marine Insight) | https://www.marineinsight.com/compressed-air-line-on-ships/ | Tekanan 30/7–8 bar, alur, mounting botol (FP ~104 °C, SV 32 bar), filter/dryer control air, uji 1,5× | Artikel sekunder. Menyebut SOLAS untuk 12/6 start, padahal rinciannya berada di aturan kelas |
| Air bottle or Air receiver On board Ship (Marine Insight) | https://www.marineinsight.com/main-engine/air-bottle-or-air-receiver-on-board-ship/ | Daftar mounting, drain di dasar, FP dibuang ke luar kamar mesin | Tanpa angka |
| The basics of air compressor on a ship (Marine Insight) | https://www.marineinsight.com/the-basics-of-air-compressor-on-a-ship/ | Fungsi topping-up dan emergency compressor | Tanpa angka ukuran |
| How to prevent starting air line explosion (Marine Insight) | https://www.marineinsight.com/how-to-prevent-starting-air-line-explosion-on-ships/ | Penyebab ledakan, flame arrester, bursting disc, non-return | Umum |
| Main air compressors safeties (merchantnavydecoded) | https://www.merchantnavydecoded.com/main-air-compressors-safeties/ | Trip LO 2 bar, FP 232 °C, bursting disc cooler, unloader | Sekunder; setpoint OEM berbeda |
| Compressed air system on ships (merchantnavydecoded) | https://www.merchantnavydecoded.com/compressed-air-system-on-ships/ | Pemakaian service air, emergency bottle | Sekunder |
| SAMK course page (merangkum DNV-RU-SHIP Pt.4 Ch.6) | https://samkmoodle.samk.fi/mod/page/view.php?id=22193 | 12/6/3 start, 2 kompresor, isi 1 jam, alarm, non-return, botol generator darurat | Ringkasan aturan DNV, bukan teks aturan; cocokkan dengan aturan kelas kapal |
| Merchant Shipping Reg. 55 (UK SI 1998/2515) | https://www.legislation.gov.uk/uksi/1998/2515/regulation/55/made | Teks resmi 12 start reversible/6 non-reversible, drain, fusible plug | Untuk kapal penumpang kelas III–VI di Inggris; hanya dipakai sebagai pembanding |
| Merchant Shipping Reg. 68 (UK SI 1998/2514) | https://www.legislation.gov.uk/uksi/1998/2514/regulation/68/made | Dua kompresor, dua botol, proteksi ledakan | Peraturan nasional |
| Air starting of main engine (situs studi) | https://sites.google.com/site/frerfuninstudy/air-starting-of-main-engine | Flame arrester >230 mm bore, relief manifold | Situs pribadi; hanya pendukung |
| Tanabe Marine Compressors | https://www.tanacomp.co.jp/group3_e.html | Seri H berpendingin air tawar, 2 tingkat, 2,45–2,94 MPa; seri TAS sekrup | H-74 tidak tercantum; tanpa dimensi |
| Sperre XW150 dan HL2/90A | https://sperre.com/products/models/xw150 · https://sperre.com/products/models/hl2-90a | Pembanding ukuran, air pendingin, SV, air-cooled, kebisingan | Bukan unit kapal ini |
| ISO 14726:2008 (salinan publik) | https://law.resource.org/pub/us/cfr/ibr/inc/iso/iso.14726.2008.pdf | Warna dan pita pipa udara, aturan penandaan | Starting air dan service air tidak disebut secara khusus; dipetakan ke HP/LP |
| T.S. Patriot State Engineering Manual | https://weh.maritime.edu/campus/TSPS/manual/AirSystems.html | Contoh "compressor flat" dan emergency compressor di ruang generator darurat | Kapal latih uap; tidak menjadi acuan angka |

Ukuran, posisi, DN dan warna alat (selain RAL dari ISO) berstatus ESTIMATED. Foto ruang kompresor tidak diunduh atau dianalisis dalam tahap ini, sehingga ciri visual berasal dari deskripsi sumber dan praktik umum (GENERIC_ONLY). Ciri visual perlu dicocokkan dengan foto pemilik sebelum pemodelan.
