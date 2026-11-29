# Perombakan OrangMesin dan Alur

Keputusan pemilik, 29 November 2026: website mempunyai dua bagian utama. **OrangMesin** melayani pengunjung, koleksi dan workspace mesin; **Alur** menyusun serta menjalankan workflow berbasis node seperti n8n. Produksi mesin adalah salah satu workflow, bukan aplikasi produksi terpisah. Artefak berada di dalam Alur. Pemilik menyetujui dimulainya pekerjaan dari audit repo dan branch.

**Status: tahap 1 audit dan rancangan selesai. Implementasi migrasi, eksekusi node produksi, jendela Artefak dan pemilih template belum dikerjakan.** Dokumen ini adalah rencana pelaksanaan, bukan bukti fitur tersebut sudah tersedia. Snapshot audit sebelum perubahan dokumentasi: `6aa1762`; produksi terdokumentasi: `cloudflare-store` pada `da0b1e8`.

## Hasil audit dan keputusan

- [Audit branch dan sumber](AUDIT.md): 49 branch remote, 36 kandidat pembersihan, 6 branch dengan PR terbuka, 5 branch dengan commit unik yang perlu diperiksa, serta 2 branch berperan utama/lama. Belum ada branch dihapus atau PR digabung.
- [Kontrak yang akan diterapkan](KONTRAK.md): graf eksekusi, artefak lintas AI, adapter runtime, dan template UI.
- [Snapshot mesin terbaca](branch-snapshot.json): SHA, ahead/behind, ancestry, patch-equivalence, dan kaitan PR setiap branch. Ini bukti pada waktu audit; validasi ulang sebelum mutasi remote.

```mermaid
flowchart LR
  G[GitHub: sumber dan versi bersama] --> A[Alur: kanvas workflow]
  A --> W[Worker atau AI sesuai tugas]
  W --> G
  G --> F[Artefak di Alur: preview, versi, QA]
  F --> R[Review pemilik]
  R -->|persetujuan revisi yang sama| O[OrangMesin: katalog dan workspace]
  T[Template UI berversi] --> A
  T --> F
  T --> O
```

GitHub adalah sumber kanonis bahan produksi dan perubahan. Database tetap boleh menyimpan antrean, lease, riwayat eksekusi dan keputusan akses. Checkout lokal adalah lingkungan kerja sementara; hasil yang diserahkan harus bisa diambil AI berikutnya melalui commit dan aset GitHub. Percakapan privat tidak menjadi satu-satunya tempat instruksi, master, atau hasil QA.

## Urutan pengerjaan dan gerbang selesai

| Tahap | Pekerjaan konkret | Bukti selesai |
|---|---|---|
| 1 — Audit | Petakan branch, sumber, konflik, kemampuan executor dan viewer; simpan arah baru di instruksi AI | Dokumen ini, audit, snapshot 49 branch dan review kode oleh dua agen; selesai |
| 2 — Konsolidasi | Selesaikan konflik PR #42 dengan Preview terbaru; bawa hasil ke #43; satukan Preview menjadi Artefak di Alur; tentukan satu jalur utama | Build dan regresi akses/job/viewer lulus pada commit gabungan; branch lama baru dibersihkan dengan bukti ketercakupan |
| 3 — Pilot artefak Yanmar | Daftarkan R06 sebagai baseline immutable; sediakan preview online, berkas sumber, catatan serah terima, kandidat revisi dan perbandingan | AI lain bisa mengambil commit dan binary asli dari GitHub, menghasilkan kandidat tanpa menimpa R06, lalu pemilik dapat membandingkan dua versi |
| 4 — Eksekusi workflow | Bekukan graf per run; sambungkan worker ke node dan attempt nyata, referensi input/output, retry/resume, node review | Mengubah instruksi node benar-benar mengubah paket tugas; putus/lanjut worker tidak menggandakan hasil; status node terikat run yang tepat |
| 5 — Template UI | Pisahkan store/sesi dari tampilan; pilot dua UI Yanmar, template Alur, lalu adapter Shinko dan premium | Swap UI mempertahankan kondisi runtime/graph, hash dan ID model; satu loop render/audio; tes desktop/HP dan akses lulus |
| 6 — Peluncuran | Migrasikan mesin yang sudah memenuhi kontrak, dokumentasikan sisa ketidakcocokan, rapikan branch selesai | Situs tetap dua bagian utama, hasil yang belum disetujui tidak masuk katalog, tautan lama dan rollback tersedia |

Tahap 2 tidak menggabungkan seluruh branch secara membabi buta. PR #41, Hatlapa dan PR lama dinilai tersendiri menurut [audit](AUDIT.md). Model R06 tidak dimodelkan ulang untuk sekadar mengganti UI.

## Pilot yang dapat direview

1. Ambil baseline Yanmar R06 beserta model, master, generator, runtime, referensi, QA dan hash. Pastikan binary LFS benar-benar tersedia, bukan hanya pointer.
2. Buka artefak tersebut secara online dari Alur. `localhost` bukan alamat review bersama; tautan ChatGPT/Claude hanya boleh menjadi rujukan historis tambahan.
3. Buat tugas revisi spesifik, misalnya pemolesan efek oleh Gemini. Catat versi dasar, cakupan file, kriteria QA dan runtime/template yang dipakai. Jika AI belum memiliki konektor, tampilkan serah terima manual secara jujur, bukan status "berjalan" palsu.
4. Simpan kandidat pada commit/versi baru; bukti sebelum–sesudah memakai kamera, pose, waktu animasi dan viewport yang sama. Lulus pemeriksaan kode tidak menggantikan render dan QA independen.
5. Pemilik mereview kandidat yang hash-nya sama dengan preview. Persetujuan publikasi katalog adalah keputusan tersendiri.
6. Untuk membuktikan executor, jalankan sumber R06 ke output kandidat baru melalui node build, putus/lanjut worker, periksa hash salah, serta ubah graf saat run aktif. Run aktif harus tetap memakai snapshot awalnya.

## Tata letak dan template

Pertahankan lokasi kanonis yang sudah ada dahulu: `apps/alur-workflow`, `produksi/<mesin-revisi>/{model,runtime,ui-workspace,agensi}`, `agensi`, dan folder autodiscovery skill. `dist` saat ini juga merupakan sumber storefront; jangan dihapus dengan anggapan seluruhnya output build. Folder template bersama dapat ditambahkan sesudah adapter dan peta migrasinya ada. Pemisahan tanggung jawab lebih penting daripada mengganti semua nama folder sekaligus.

Arah desain disetujui: React Flow untuk editor Alur, pola inspector Spline untuk Artefak, dan viewer ringkas seperti Sketchfab untuk pengunjung; identitas graphite/hijau limau OrangMesin dengan pilihan terang. Spline/Sketchfab adalah referensi desain, bukan sumber aset/kode untuk disalin. Template React Flow Pro memerlukan lisensi yang sesuai sebelum kode template dipakai; pemilihan referensi bukan pembelian lisensi. Pustaka editor tidak otomatis menyediakan executor produksi seperti n8n.

Studio Gelap yang sudah ada menjadi preset kompatibilitas, bukan satu-satunya tampilan yang diwajibkan selamanya. Template graph/produksi berbeda dari template UI. Tidak ada perubahan model, publikasi katalog, penghapusan data pekerjaan, atau perpindahan hak akses dalam tahap audit ini.

## Verifikasi tahap 1

`npm run check:repo` dan `git diff --check` lulus setelah dokumen/instruksi diperbarui. Snapshot JSON konsisten: 49 nama branch unik beserta SHA masing-masing, cocok dengan remote saat audit, dan 36 kandidat dibedakan dari branch ber-PR terbuka/commit unik. Agen QA meninjau kembali dokumen terhadap temuannya dan tidak menemukan blocker. Perubahan tahap ini hanya dokumentasi/instruksi; tes UI/model tidak diulang dan tidak diklaim sebagai QA fitur baru.
