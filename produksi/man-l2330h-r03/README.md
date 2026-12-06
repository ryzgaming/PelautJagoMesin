# MAN L23/30H Mk3 — R03 *source candidate* (belum dirender)

**FOKUS: MAN.** Revisi ini hanya memperbaiki dudukan seal atas pada enam
cylinder liner berdasarkan pemeriksaan penampang generator historis R02.
Paket R02, model premium aktif, model privat, data OEM, dan runtime Alur
**tidak diubah**. File ini bukan paket GLB/QA final atau persetujuan produk.

## Temuan teknis dan batas data

Sumber R02: \`produksi/man-l2330h-r02/agensi/produksi/internal/build_internal.py\`,
Git blob \`f64b89aaebb2b5a8c0b0376ba25ffb5271ab8500\`.
Sumber menciptakan tiga ring ilustratif per liner. Seal ketiga di
\`Y=top-0.068 m\` memiliki \`Ri=0.131 m, Ro=0.134 m\`, sedangkan dinding liner
pada tinggi yang sama \`Ro=0.141 m\`: keseluruhan seal radial tertanam
sekurang-kurangnya **7 mm** pada material liner.

**Perbaikan kandidat:** alur penampang atas dengan land \`R=.138 m\`
pada \`Y=top-.073..top-.063 m\`, ring lebar 6 mm dengan \`Ri=.138 m\`,
\`Ro=.144 m\`, dipusatkan pada \`Y=top-.068 m\`. Dua seal bawah,
nominal bore liner \`Ri=.1125 m\`, piston, cylinder pitch, dan sistem
lain tetap identik dengan input R02. Bagian ring yang menonjol
3 mm melampaui land \`R=.141 m\` adalah **parameter model estimasi**,
bukan toleransi/rancangan seal MAN OEM.

Skrip menghasilkan sumber Blender R03 **hanya di folder privat baru** dan
menyalin empat modul pendamping R02 secara byte-identik. Input diikat ke
Git blob untuk mencegah patch atas revisi lain. Tidak mengunduh atau
menyimpan GLB, PDF, foto, token, maupun payload privat.

\`\`\`sh
python3 produksi/man-l2330h-r03/agensi/produksi/patch_liner_seal.py --check
python3 produksi/man-l2330h-r03/agensi/produksi/patch_liner_seal.py \
  --output /lokasi/privat/job-man-r03/source
\`\`\`

Sesudah sumber privat disiapkan, **belum boleh dinyatakan selesai**:
operator berizin harus membangun \`internal.glb\` menggunakan Blender
dan baseline GLB yang sah, menguji enam liner terhadap shell/cooling
jacket, mengecek irisan Boolean dan jarak seal terhadap pasangan
sebenarnya, serta membuka render sebelum/sesudah enam sudut,
X-ray dan exploded view di desktop dan emulasi HP. QA harus dilakukan
oleh pemeriksa terpisah. Status varian/serial/OEM dan HP fisik tetap
\`UNVERIFIED\`; no merge/publish/katalog sampai disetujui pemilik.

Kontrak sumber: \`../man-l2330h-r02/agensi/REPRODUKSI.md\` dan
\`docs/workspace/REVIEW-SEMUA-MESIN-2026-12-04.md\`.
