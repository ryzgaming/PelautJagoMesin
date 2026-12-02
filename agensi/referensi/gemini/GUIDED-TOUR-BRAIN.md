# BRAIN.md — Otak Arsitektur & Standar Tur Animasi Terpandu Orang Mesin

Dokumen ini menyimpan pengetahuan inti (*portable brain*) agar **ChatGPT, Claude Code, Codex, Antigravity, dan Gemini** memiliki pemahaman desain, pedagogi, dan aturan teknis yang 100% seragam saat membangun **Tur Animasi Terpandu** (*Guided Story Tour*) untuk seluruh model 3D mesin kapal di `ryzgaming/PelautJagoMesin`.

## 1. Filosofi Pedagogi (Adaptasi Gaya *Kita Bedah* untuk Permesinan Kapal)
Tujuan tur animasi bukan memamerkan geometri 3D, melainkan membuat pelaut, taruna, dan orang awam **langsung paham cara kerja mesin dan penyebab kerusakannya dalam 45–75 detik**.

Setiap tur mesin wajib mengikuti **Struktur 6 Babak (6-Beat Story Arc)**:
1. **Babak 1 — Gejala / Pengenalan Luar (`overview_hook`):** Tampilan eksterior utuh di atas latar *Studio Gelap*. Ajukan pertanyaan atau masalah nyata di kamar mesin (mis. tekanan pompa turun, kompresor tidak mencapai tekanan start, bahan bakar bercampur air).
2. **Babak 2 — Transisi X-Ray / Cutaway (`xray_reveal`):** Casing luar dibuat transparan/terbelah mulus (`setXray(0.35–0.7)`) agar penonton melihat isi dalam mesin tanpa kehilangan orientasi posisi komponen.
3. **Babak 3 — Alur Fluida & Mekanisme Utama (`flow_trace`):** Kamera menyusuri aliran media (air laut, air tawar, bahan bakar, oli, udara) mengikuti warna **ISO 14726** dan arah data asli mesin.
4. **Babak 4 — Zoom-In Komponen Kritis (`component_closeup`):** Kamera mendekat ke 1–3 komponen kunci. Pin label (*callout*) hanya muncul untuk komponen yang sedang dibahas, lalu menghilang saat pindah babak. Jika mekanisme bergerak cepat, aktifkan gerak lambat (`rpm_scale < 1.0`) + lencana **`GERAK LAMBAT`**.
5. **Babak 5 — Simulasi Normal vs. Gangguan (`fault_simulation`):** Perlihatkan secara visual apa yang rusak/berubah saat terjadi gangguan nyata (mis. kavitasi, katup bocor, *water seal* hilang) dengan indikator HUD sederhana dan lencana **`ILUSTRASI`**.
6. **Babak 6 — Ringkasan Praktis (`takeaway_summary`):** Kamera kembali ke sudut lebar (*wide cutaway*) disertai kartu 3 poin tindakan pemeriksaan/perawatan praktis di kamar mesin.

## 2. Aturan Teknis Tidak Boleh Dilanggar (Selaras `AGENTS.md` & `GEMINI.md`)
- **API Tetap:** `om-tour-engine.js` hanya boleh *memanggil* API publik `OrangMesinFlow` / `OrangMesinFire` (`create`, `start`, `stop`, `pause`, `resume`, `setRpm`, `setXray`, `setCrank`, `update`, `probe`, `links`, `phases`) tanpa mengubah tanda tangan API tersebut.
- **Kejujuran Visual:**
  - Wajib menampilkan lencana `GERAK LAMBAT` setiap kali `rpm_scale < 1.0`.
  - Wajib menampilkan lencana `ILUSTRASI` pada babak simulasi gangguan atau komponen berstatus `estimated`.
  - Dilarang memakai video AI generatif sebagai acuan bentuk atau data teknis.
- **Standar Warna ISO 14726:** Air tawar (`#1E88E5`), air laut (`#2E7D32`), bahan bakar (`#795548`), oli pelumas (`#FB8C00`), udara bertekanan (`#CFD8DC`), gas buang (`#D84315`).
- **Ringan di Seluler:** Target `>= 30 fps` di HP memakai `three.min.js` r128, tanpa pustaka berat baru dan tanpa tekstur internet.
- **Satu Engine untuk Semua Model:** Logika tur berada di `runtime/om-tour-engine.js`, sedangkan data per mesin dipisahkan 100% ke file `tour.json` masing-masing model.
