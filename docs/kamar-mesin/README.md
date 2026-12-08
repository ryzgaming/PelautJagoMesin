# Kamar mesin (open world) — arah dan fase

Arahan pemilik yang dicatat pada sumber 3 Desember 2026. Semua mesin Orang Mesin nantinya berada di dalam satu **kamar mesin** yang
nyata: mesin terpasang di tempatnya, perpipaan tertata, setiap jalur jelas dari mana, lewat mesin bantu apa, dan
ke mana. Isi slot bisa ditukar (mis. mesin induk tipe A → tipe B) dan pipa penghubungnya menyesuaikan.
Tujuannya belajar **letak dan alur sistem**, bukan berjalan-jalan; pemakai menjelajah sendiri (bukan multipemain).

Tujuan jangka panjang: kapal utuh. Pekerjaan sekarang: **kamar mesin + perpipaan**.

## Pembagian kerja

| Siapa | Mengerjakan |
|---|---|
| Sumber PR #76 | Struktur dunia, tata letak R01, sistem perpipaan, router, native UI dan LOD asal |
| Integrator kandidat 4 Desember 2026 | Pemulihan snapshot sumber, perbaikan temuan review, kemasan privat dan jembatan runtime kanonis Alur |
| Pemodel mesin | Model mesin dan mesin bantu dari [daftar mesin](DAFTAR-MESIN.md), lengkap dengan kartu sambungan berbukti |
| Pemilik | Review, keputusan tipe mesin, GA/diagram pipa kapal nyata bila ada |

## Struktur

Empat lapis seperti dokumen galangan: **diagram sistem** (P&ID), **tata letak** (GA, dengan slot), **kartu
sambungan** tiap mesin (posisi flens), dan **rute 3D** yang dihitung router. Detail dan alat ada di skill
[kamar-mesin](../../.agents/skills/kamar-mesin/SKILL.md); data R01 di [paket](../../produksi/kamar-mesin-r01/README.md).

## Fase

1. **R01 — kandidat privat** — kamar mesin kapal kargo umum representatif; sistem air laut, air tawar jacket, minyak lumas,
   udara start; pompa air laut memakai LOD Tempa Shinko GJ 80-25, mesin lain bentuk perwakilan; tur per sistem;
   tukar slot. Snapshot sumber PR #76: `aa8f3d8e8b45b52d17e084ab3313093fb3c7c3cd`. Ada 22 slot dan 15 kartu; zona FWG belum ada pada sumber. Status revisi integrasi ada di [catatan QA](../../produksi/kamar-mesin-r01/agensi/qa/integration-20261204/STATUS.md).
2. Mesin bantu nyata dari Codex dipasang ke slot (cooler, saringan, pompa air tawar, pompa LO, filter, botol angin, …).
3. Sistem bahan bakar dan gas buang; varian pendinginan sentral (HT/LT) sebagai pilihan sistem.
4. Integrasi kandidat privat ke Alur dalam runtime tunggal. Mode native kamar dibuka sebelum renderer mesin individual; hanya satu renderer aktif. Pemeriksaan fixture desktop/viewport HP, uji inline Alur, QA independen dan tes HP nyata dicatat terpisah.
5. Operasi: start pompa, tekanan/suhu, katup buka-tutup, alarm. Setelah itu perluasan ke kapal utuh.

## Batas

- Data R01 estimasi dan ditandai; ganti dengan sumber nyata bila tersedia.
- Kandidat mesin individual yang sudah dapat direview tidak otomatis menjadi port, LOD atau instalasi valid di kamar mesin. Pemasangannya tetap memerlukan mapping sumber dan QA.
- Free tier, satu website, satu runtime; tanpa layanan berbayar.
- Model premium tidak dimuat ke dunia publik sebelum akses server siap.
- Pembuatan model mesin tetap mengikuti aturan multi-agen dan QA independen di [AGENTS.md](../../AGENTS.md).
