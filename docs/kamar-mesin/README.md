# Kamar mesin (open world) — arah dan fase

Keputusan pemilik 3 Desember 2026. Semua mesin Orang Mesin nantinya berada di dalam satu **kamar mesin** yang
nyata: mesin terpasang di tempatnya, perpipaan tertata, setiap jalur jelas dari mana, lewat mesin bantu apa, dan
ke mana. Isi slot bisa ditukar (mis. mesin induk tipe A → tipe B) dan pipa penghubungnya menyesuaikan.
Tujuannya belajar **letak dan alur sistem**, bukan berjalan-jalan; pemakai menjelajah sendiri (bukan multipemain).

Tujuan jangka panjang: kapal utuh. Pekerjaan sekarang: **kamar mesin + perpipaan**.

## Pembagian kerja

| Siapa | Mengerjakan |
|---|---|
| Claude (sesi ini) | Struktur dunia, tata letak R01, sistem perpipaan, router, viewer, arahan repo |
| Codex / AI lain | Model mesin dan mesin bantu dari [daftar mesin](DAFTAR-MESIN.md), lengkap dengan kartu sambungan |
| Pemilik | Review, keputusan tipe mesin, GA/diagram pipa kapal nyata bila ada |

## Struktur

Empat lapis seperti dokumen galangan: **diagram sistem** (P&ID), **tata letak** (GA, dengan slot), **kartu
sambungan** tiap mesin (posisi flens), dan **rute 3D** yang dihitung router. Detail dan alat ada di skill
[kamar-mesin](../../.agents/skills/kamar-mesin/SKILL.md); data R01 di [paket](../../produksi/kamar-mesin-r01/README.md).

## Fase

1. **R01 (sekarang)** — kamar mesin kapal kargo umum representatif; sistem air laut, air tawar jacket, minyak lumas,
   udara start; pompa air laut memakai model Tempa Shinko GJ 80-25, mesin lain bentuk perwakilan; tur per sistem;
   tukar slot. Belum QA independen, belum terintegrasi ke Alur.
2. Mesin bantu nyata dari Codex dipasang ke slot (cooler, saringan, pompa air tawar, pompa LO, filter, botol angin, …).
3. Sistem bahan bakar dan gas buang; varian pendinginan sentral (HT/LT) sebagai pilihan sistem.
4. Integrasi ke Alur dalam runtime tunggal (tanpa situs/viewer kedua), lalu QA independen desktop dan HP.
5. Operasi: start pompa, tekanan/suhu, katup buka-tutup, alarm. Setelah itu perluasan ke kapal utuh.

## Batas

- Data R01 estimasi dan ditandai; ganti dengan sumber nyata bila tersedia.
- Free tier, satu website, satu runtime; tanpa layanan berbayar.
- Model premium tidak dimuat ke dunia publik sebelum akses server siap.
- Pembuatan model mesin tetap mengikuti aturan multi-agen dan QA independen di [AGENTS.md](../../AGENTS.md).
