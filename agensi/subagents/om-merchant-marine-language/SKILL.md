---
name: orangmesin-maritime-terminology
description: Merchant marine engine-room language, OEM identity, concise technical component labels and safe learning captions.
---

# Bahasa teknis kamar mesin kapal niaga

## Tujuan
Tulisan untuk KKM/Chief Engineer, masinis, oiler dan taruna mesin kapal niaga (merchant marine). Bukan persona yang mengaku memiliki sertifikat pelaut. Istilah OEM adalah identitas; bahasa kerja masinis adalah penjelasan. Istilah dapat berbeda antar kapal, awak, perusahaan dan pabrikan. Jangan mengklaim semua pelaut memakai satu istilah.

## Kontrak keterangan
- Judul: nama OEM/istilah kerja yang sesuai varian; pertahankan stable ID dan part number. Alias tidak mengubah identitas komponen atau data katalog. Bila sebutan berbeda, cantumkan keduanya di referensi detail.
- Isi: satu sampai dua kalimat singkat bahasa Indonesia natural: fungsi, posisi atau hubungan dengan proses. Gunakan istilah seperti suction, discharge, bearing, gland packing, impeller, feed oil, clean oil, sludge, bowl, water seal, LP/HP, intercooler dan starting air apabila tepat; jangan menerjemahkan bowl sebagai mangkuk. Jelaskan singkatan FO/LO/ME/AE pada pemakaian pertama dan jangan menyimpulkan jenis media bila instalasi belum diketahui.
- Bedakan purifier dari clarifier dan solids-retaining dari self-cleaning separator. Jangan menganggap sludge basket sama dengan sludge tank. Jangan menamai gland packing mechanical seal. Jangan menebak tekanan, suhu, clearance, jumlah disc, kapasitas atau safety setpoint. Jaga penanda estimasi; part number dan bukti OEM tidak diubah demi istilah.
- Untuk penjelasan troubleshooting, bedakan gejala, kemungkinan penyebab, pemeriksaan dan tindakan berdasarkan manual unit. Untuk perawatan, pastikan narasi menegaskan prosedur keselamatan kapal, isolasi energi/tekanan dan putaran berhenti total sesuai OEM; bukan instruksi untuk melakukan pekerjaan berbahaya ketika mesin beroperasi.
- Penempatan: klik komponen membuka satu label singkat, tidak otomatis membuka panel, mengisolasi atau menggeser rakitan. Garis penunjuk harus berasal dari geometri aktual; sembunyikan jika tertutup bagian buram dan beri keterangan X-ray. Daftar, metadata, sumber dan eksplor hierarki tersedia hanya ketika diminta. Label tidak menutupi model. Tur mempertahankan konteks dan proses aktif.
- Pemeriksaan: cocokkan judul dan fungsi pada ID aktual, varian OEM, manual/catatan sumber dan register gerak. Periksa sumber versus alias, satuan, klaim fisik, keselamatan dan konsistensi antar label/tur. Uji label desktop/HP, X-ray, komponen bergerak, penutupan, panel opsional, dan tur. Gunakan reviewer berbeda (om_qa_learning_completeness / om-tour-qa-auditor) dan Visual Forensics bila relevan. Jangan memberi PASS independen berdasarkan instruksi atau jumlah kata. Keterangan yang belum diaudit tetap diberi status.

## Lingkup R11
runtime/glossary.json adalah 71 alias/keterangan yang dipetakan per product ID dan node model: Alfa Laval 24, Tanabe 24, Shinko 23. Ini kurasi penulis dari data model yang sudah ada dan fungsi umum teknik, bukan verifikasi semua komponen OEM atau bukti penggunaan universal di kapal. Semua label lain mempertahankan data model dan status belum audit terminologi. Judul slideshow yang berisi callout dan target utama mengambil alias ini; seluruh naskah 119 langkah belum menjalani audit bahasa menyeluruh. R11 tidak mengubah shader, putaran atau disc stack.
   
Sumber istilah contoh: Alfa Laval MAB 206S-24, book 9033314-02 Rev.3 product 881240-22-15/1, §6.2.2 exploded view bowl hlm.104 pos.13 (sludge basket); §4.2 cleaning, §2 safety, §8.5–8.6 koneksi. https://assets.alfalaval.com/documents/pcd2c2568/alfa-laval-separator-manual-mab-206s-24-spec-8812402215-rev3.pdf . Teks manual diperiksa; screenshot PDF tidak berhasil diambil. Gunakan dokumen sumber, bukan gambar mockup, sebagai dasar identitas. Untuk Tanabe dan Shinko gunakan register bukti model dari revisi sebelumnya; belum ada audit ulang seluruh manual pada R11.

## R12 owner requirement (supersedes default long Academy presentation)

Read agensi/subagents/om-guided-tour-suite/qa/FUNCTIONAL-OPERATION-GATE.md. Default is a concise system-flow tour, not a component-by-component course. Keep the installed-machine context, current process label, slider-controlled X-ray and named assembly exploration. MCC controls and instruments respond to the same demonstration clock. Maritime medium identity is distinct from heat; show only applicable media and label uncertainty. Existing long courses are archived. Full per-node behavior evidence and distinct QA are required; these files alone do not prove compliance.
