# MAN L23/30H Mk3 — kandidat Engine Studio

Upgrade pertama dalam pekerjaan katalog berurutan. Produk aktif `man-l2330h`
tetap terpisah dari kandidat R02 dan belum boleh diganti tanpa persetujuan pemilik
atas hash hasil yang ditinjau. Harga dan hak akses pembeli tidak berubah.

Konfigurasi kerja: enam silinder, 750 rpm, pendinginan System 1 sebagai opsi
terdokumentasi. Nomor seri/arrangement tidak tersedia. Acuan mutu Yanmar bukan
sumber ukuran MAN. Sumber utama adalah Project Guide L23/30H Mk3 Oktober 2026,
SHA-256 `d7129eac7608bb0e29476d30adf6b210b543750cc1b9a45e00962ea2c9c8c38c`.
Dimensi dan fungsi yang berasal dari sumber dibedakan dari rekonstruksi ilustratif.
Tidak ada klaim model fabrikasi atau kelengkapan BOM OEM.

## Susunan

- `model/`: metadata data/model dan checksum. Payload model privat disimpan sekali
  per SHA di penyimpanan review yang sudah ada, bukan dalam repo publik.
- `agensi/produksi/`: generator dan alat pengemasan; tidak berisi UI.
- `agensi/qa/`: pemeriksaan yang dapat dijalankan ulang dan ringkasan bukti.
- Runtime dan UI menggunakan [viewer kanonis](../../apps/alur-workflow/src/features/publisher/review-runtime/viewer.html)
  dan [OwnerMachinePreview](../../apps/alur-workflow/src/features/publisher/OwnerMachinePreview.tsx).
  Tidak ada HTML viewer kedua atau salinan paket baseline per revisi.

## Sumber dan batas baseline

Baseline geometri historis GLB memiliki SHA-256
`98f39b187b2d454a6de109929783fd5fb937b2be6b8b8ca4b14180023348424c`,
berasal dari workspace commit `6c5665e0ee34b15248c710a75429a5a44abb95e9`.
Baseline ini belum dibuktikan byte-identik dengan berkas premium aktif.
Master Blender yang tersedia hanya master patch; master mesin penuh tidak diklaim.
Dokumen/foto pihak ketiga tetap sebagai referensi privat dengan locator dan checksum.

## Pengemasan privat

Jalankan `agensi/produksi/pack_review.py --help` untuk membuat paket dari model
yang telah dipatok checksum. Folder keluaran harus di luar repo publik. Program
memeriksa identitas, jalur, hash dan anggaran ukuran, lalu menyimpan gzip sekali
per SHA. Metadata dapat dipasang ke rute admin `/alur/preserved/man-l2330h-r02/`.
Blob dibaca melalui endpoint admin `api/model-review`; server hanya otorisasi dan
streaming. Browser memeriksa checksum kompresi/asli dan mendekompresi sekali.
Menjalankan pengemas tidak mengunggah, menjalankan agen, meluluskan QA atau
menerbitkan mesin ke katalog.

Alat bersama: [Engine Studio](../../agensi/engine-studio/README.md),
[pusat keahlian kanonis](../../agensi/KEAHLIAN.md),
[aturan repo](../../AGENTS.md).

## Status 3 Desember 2026

Integrasi kandidat menggunakan runtime bersama; [PR #78](https://github.com/ryzgaming/PelautJagoMesin/pull/78) sudah digabung. Pemilik mengonfirmasi model 3D tampil di Alur, tetapi realisme visual belum memenuhi harapannya. Ini bukan persetujuan katalog. Perbaikan lanjutan bentuk/material serta pertemuan komponen sedang diperiksa independen melalui [PR #79](https://github.com/ryzgaming/PelautJagoMesin/pull/79). QA belum lulus penuh. Lihat [status QA dan batas bukti](agensi/qa/STATUS.md) sebelum melanjutkan dengan AI lain. Keberadaan kode, tes otomatis atau manifest bukan bukti kandidat telah tampil dan diperiksa pada website asli. Produk katalog aktif belum diganti.
