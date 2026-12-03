# Instruksi tahap BANGUN zona (R02)

Riset per zona sudah selesai. Tahap ini mengubah riset menjadi zona 3D yang bisa dilihat dan diketuk di dunia kamar mesin.

## Wajib dibaca

1. `.agents/skills/kamar-mesin/references/format-zona.md`: format `kamar-mesin/zona@1`, primitif, aturan mutu, dan bentuk primitif untuk kartu slot.
2. `produksi/kamar-mesin-r01/agensi/produksi/BRIEF-R02.md`.
3. Berkas riset zonamu di `produksi/kamar-mesin-r01/agensi/referensi/zona/<zona>.md`.
4. `produksi/kamar-mesin-r01/model/ga.json`. Slot, tetap dan kolektor yang menabrak zonamu menjadi keep-out dan diperiksa otomatis.

## Keluaran

- `produksi/kamar-mesin-r01/model/zona/<zona>.json`: satu berkas zona. **Hanya berkas yang ditugaskan kepadamu yang boleh ditulis.**
- Bila ditugaskan: bentuk primitif kartu slot di `produksi/kamar-mesin-r01/model/kartu/<id>.json`. Yang boleh diubah hanya `bentuk`, dan `kotak`/`port` bila disebut. Pertahankan semua kunci lain.

## Mutu yang diminta pemilik

- **Pembuatan dan desain tidak boleh tampak amatir.** Bentuk mengikuti siluet peralatan nyata:
  - alas atau bedframe dengan baut;
  - motor dengan fan cowl dan sirip;
  - kopling dengan guard;
  - gauge dengan muka putih;
  - hand wheel;
  - sight glass;
  - nameplate;
  - pipa lokal dengan flens dan pita warna ISO 14726;
  - drip tray dengan coaming;
  - label tag (`papan`).
- Mesin utama zona memakai 40–150 primitif, benda kecil 5–25. Pakai `templat` untuk benda kembar.
- Proporsi dan warna diambil dari riset. Hindari kotak polos besar tanpa detail.
- Jangan menggambar dinding lambung, lantai atau geladak; semuanya sudah ada.
- **Semua benda bermakna.** Setiap item punya `kartu` lengkap (fungsi, kenapa di sini, tersambung ke, bila gagal) dalam Bahasa Indonesia dengan istilah engine room, maksimal 2 kalimat per bidang. Nilai `basis` dan `sumber` harus jujur. Jangan mengarang angka OEM.
- Sisakan walkway ≥ 0,8 m dan ruang tarik perawatan sesuai riset.

## Alat (wajib dijalankan sendiri, ulangi sampai bersih)

```bash
node .agents/skills/kamar-mesin/scripts/cek-zona.mjs produksi/kamar-mesin-r01/model/zona/<zona>.json
python3 .agents/skills/kamar-mesin/scripts/lihat-zona.py <zona> --keluar /tmp/zona-<zona>
```

Buka gambar `/tmp/zona-<zona>/<zona>-lembar.png` dan keempat gambar per sudut dengan alat Read, lalu nilai sendiri kemiripannya dengan kamar mesin nyata. Lakukan **minimal dua putaran perbaikan** berdasarkan gambar tersebut.

`lihat-zona.py` membutuhkan sekitar 1–3 menit. Jalankan dengan timeout ≥ 600000 ms.

## Laporan akhir ke koordinator (≤ 12 baris)

- Jumlah item dan primitif.
- Hasil `cek-zona` (harus LULUS).
- Galat konsol (harus kosong).
- Path lembar pratinjau terakhir.
- Kartu slot yang diubah, beserta perubahan `kotak`/`port` bila ada.
- Hal yang belum selesai atau perlu keputusan.

Jangan menyatakan lulus QA. QA independen dikerjakan agen lain.
