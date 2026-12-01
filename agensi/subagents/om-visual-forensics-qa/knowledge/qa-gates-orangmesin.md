# Gerbang QA & Standar Teknis Orang Mesin (Rujukan Kanonis)

Dokumen ini merangkum aturan verifikasi lintas-branch yang dipatuhi oleh subagent `om-visual-forensics-qa` berdasarkan inspeksi repositori `ryzgaming/PelautJagoMesin` (per 1 Desember 2026):

1. **Kejujuran Teknis (`AGENTS.md`)**
   - Setiap komponen dan dimensi wajib menandai sumbernya secara eksplisit (`oem_manual`, `oem_photo_video`, atau `estimated`).
   - Dilarang mengklaim data hasil estimasi sebagai data OEM.
   - Rute fluida perkiraan harus ditandai secara visual (putus-putus/redup) dan tercatat di metadata.

2. **Kepatuhan Warna Fluida & Efek Visual (`GEMINI.md`)**
   - Warna media mengikuti **ISO 14726**: air tawar (biru), air laut (hijau), bahan bakar (cokelat), oli pelumas (oranye/kuning), udara bertekanan (abu-abu terang/putih).
   - Target runtime seluler ringan (`three.min.js` r128, target `>= 30 fps`).
   - Dilarang memakai video AI (Veo, Pinterest AI, dsb.) sebagai referensi bentuk atau data mekanis.

3. **Gerbang QA Independen & Anti Self-Review (PR #53 `feat/ultra-engineering-agency-v1`)**
   - `maker_agent` tidak boleh sama dengan `auditor_agent` (selaras dengan `tools/gpt-production/toolkit.py check-review` schema 5).
   - Bukti verifikasi tidak boleh kosong; setiap klaim lulus wajib menyertakan metrik terukur dan hash SHA-256 artefak.
   - Jika pengujian hanya dijalankan oleh pembuat agen tanpa auditor independen, status wajib ditandai `UNVERIFIED_BUILDER_ONLY`.

4. **Verifikasi Geometri & Konsistensi Kamera R05/R06 (PR #57 & PR #58)**
   - Geometri pipa berongga (*hollow pipes* dengan *annular ends*) dan status *watertight* harus terdata eksplisit pada inventaris komponen.
   - Perbandingan kamera sebelum/sesudah (mis. 7 kamera R05 vs R06) diverifikasi secara kuantitatif melalui Silhouette IoU, PSNR, rasio piksel berbeda, dan peta panas perbedaan (*diff heatmap*).
   - Apabila render menggunakan CPU fallback (bukan GPU/Blender), keterbatasan tersebut wajib dicatat di `limitations`.
