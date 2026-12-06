# Brief R02 — kamar mesin bermakna per zona

Status: REPRESENTATIF / ESTIMATED. Disusun koordinator Claude, 3 Des 2026 (WIB), atas permintaan pemilik.

## Permintaan pemilik (ringkas)

- Kamar mesin R01 masih terlihat amatir. Tingkatkan desain dan pembuatan agar tampak seperti kamar mesin kapal niaga sungguhan.
- **Semua yang ada harus bermakna.** Tiap benda, dari baut sampai mesin induk, punya fungsi, alasan posisi, sambungan hulu/hilir, dan akibat bila gagal. Orang yang melihat harus paham maksud dan tujuannya.
- Mesin induk menentukan ukuran kamar mesin. M/E dua-tak besar berarti kamar mesin besar. Bila ditukar ke M/E kecil + gearbox, kamar mesin menyesuaikan menjadi kecil.
- Zona yang diminta, dengan lantainya:
  1. purifier room, lantai 2;
  2. generator area, lantai 2;
  3. air compressor + bottle room (lantai belum ditentukan pemilik; koordinator menaruhnya di lantai 1);
  4. M/E besar, lantai 1;
  5. perpompaan sea water/fresh water, lantai 1;
  6. FWG area, lantai 2;
  7. OWS area, lantai 1;
  8. boiler area, lantai 3;
  9. ECR, lantai 3;
  10. hal lain yang belum terpikirkan pemilik.
- Referensi pemilik berupa tautan Pinterest/Google Share tidak dapat dibuka otomatis. Gunakan riset web sendiri. Gambar pemilik akan diteruskan bila dikirim.

## Sumbu dunia (varian besar, M/E dua-tak)

- x: ke haluan (+), diukur dari sekat belakang kamar mesin.
- y: ke atas (+), diukur dari tank top.
- z: ke kanan/starboard (+), diukur dari centerline.
- Satuan meter.

Ukuran ruang dan geladak:

- Lambung: panjang 28 m; setengah lebar sekitar 8,8 m di lantai 1, sekitar 9,5 m di geladak 2, sekitar 10,3 m di geladak 3.
- Deckhead: y = 15.
- Lantai 1 (floor plates): y = 1,3. Sumur M/E di x 6,2–17,8, z ±3,0.
- Geladak 2: y = 6,2. Bukaan M/E di x 3,4–18,4, z ±4,4.
- Geladak 3: y = 10,6. Bukaan tutup silinder di x 3,4–17,8, z ±2,05. Pada R02 geladak ini diperluas menjadi x 0–28, z ±10,3.

Posisi M/E dua-tak (6 silinder, estimasi):

- Badan M/E pada x 4–17,6, z ±2,8, tinggi sampai y 14,6.
- Turbocharger di ujung belakang (x sekitar 4–6). Uptake gas buang vertikal di x 6, z 0, jari-jari 0,8.
- Poros baling-baling dari ujung belakang M/E (x sekitar 4) ke sekat belakang (x 0), pada z 0, y sekitar 1,0.

## Area zona (varian besar, koordinat dunia)

| Zona (id) | Lantai | x | z | Tinggi bebas | Catatan |
|---|---|---|---|---|---|
| `me-lantai` | 1 | 0,3–18,6 | -3,2–3,2 | 4,6 | Sekitar sumur M/E, ujung belakang: poros, turning gear, local control stand |
| `pompa-kanan` | 1 | 8,5–27,5 | 2,8–8,6 | 1,5* | Slot pompa SW/FW/LO, saringan, cooler sudah ada (keep-out) |
| `pompa-kiri` | 1 | 17,0–27,5 | -8,6–-3,2 | 1,5* | Ballast, fire & GS, bilge; sea chest tinggi di x 20,8–22, z ≤ -9,6 |
| `udara-tekan` | 1 | 7,5–16,5 | -8,6–-3,4 | 2,6 | Ruang kompresor + botol angin |
| `ows` | 1 | 0,8–7,2 | -8,4–-3,4 | 2,6 | OWS, bilge well, sludge |
| `genset` | 2 | 1,0–18,0 | -9,2–-4,6 | 4,2 | 3 genset (2 slot ada, 1 baru) |
| `fwg` | 2 | 9,5–18,4 | 4,6–9,2 | 4,2 | Fresh water generator + hydrophore |
| `purifier` | 2 | 19,0–27,6 | 2,0–9,0 | 4,2 | Ruang tertutup; slot purifier LO di (21,0; 6,2; 7,2) |
| `boiler` | 3 | 0,5–9,0 | -9,8–-3,0 | 4,2 | Dekat uptake (x 6, z 0) |
| `ecr` | 3 | 19,5–27,5 | 2,2–9,6 | 3,0 | Ruang tertutup berjendela menghadap M/E |

\* Tinggi bebas 1,5 m dari lantai hanya berlaku di bawah jalur pipa atas (y dunia 2,9–5,7) pada area yang dilalui pipa. Benda yang lebih tinggi harus berada di luar jalur pipa dan diberi tanda.

Area yang belum dibagi menjadi bagian arsitek. Contohnya geladak 2 x 0,5–9,0 z 4,6–9,2, geladak 2 di depan bukaan M/E, serta geladak 3 kiri depan dan kanan belakang. Kandidat isinya bengkel, gudang suku cadang, incinerator, sewage treatment plant, AC/refrigerasi, ventilasi, CO₂, escape trunk, steering gear, crane dan lainnya.

## Aturan bersama

- Jangan mengarang angka OEM. Ukuran adalah estimasi visual dengan alasan, ditandai ESTIMATED atau GENERIC_ONLY.
- Ruang bebas perawatan dan walkway minimal 0,8 m. Pintu dan jalan keluar harus logis.
- Warna cat dan kode warna pipa mengikuti kebiasaan kapal niaga; untuk pipa pakai ISO 14726.
- Bahasa kartu makna: Indonesia alami dengan istilah engine room (suction/discharge, LO, FO, HFO/MDO, sludge, bilge, dsb.).
- Agen tidak menyunting berkas di luar yang ditugaskan.
