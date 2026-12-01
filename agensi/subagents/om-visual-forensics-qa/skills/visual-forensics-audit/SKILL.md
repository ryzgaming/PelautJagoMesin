---
name: visual-forensics-audit
description: Menjalankan audit forensik visual kuantitatif (Silhouette IoU, PSNR, diff heatmap), kepatuhan warna fluida ISO 14726, integritas inventaris OEM, dan gerbang anti-self-review untuk model 3D mesin kapal Orang Mesin.
version: 1.0.0
canonical_source: agensi/subagents/om-visual-forensics-qa/skills/visual-forensics-audit/SKILL.md
---

# Skill: Visual Forensics & Cross-Platform QA Audit

## Kapan Mengaktifkan Skill Ini
Aktifkan ketika:
- Mengevaluasi revisi model 3D antar-versi (mis. R05 vs R06) untuk memastikan konsistensi kamera dan siluet.
- Memverifikasi warna fluida/pipa pada `gaya-efek.json` terhadap standar **ISO 14726** (`GEMINI.md`).
- Memeriksa inventaris komponen 3D (kejujuran sumber OEM vs estimasi sesuai `AGENTS.md`, status `watertight` & `annular_ends` pipa berongga sesuai PR #58).
- Memvalidasi bundel review sebelum `tools/gpt-production/toolkit.py check-review` (anti-self-review PR #53).

## Prosedur Eksekusi
1. Siapkan berkas `TaskRequest` JSON sesuai `schemas/task_request.schema.json`.
2. Jalankan:
   ```bash
   python3 agensi/subagents/om-visual-forensics-qa/tools/run_task.py \
     --task <path/to/task_request.json> \
     --output <path/to/task_response.json>
   ```
3. Periksa `status` pada `task_response.json`:
   - `completed`: Lanjutkan ke tahap review/Alur.
   - `completed_with_findings`: Perbaiki semua temuan `critical`/`major` berdasarkan `correction_recommendations` dan `diff_heatmap_*.png`.
   - `partial`: Lengkapi input yang kurang dan lanjutkan menggunakan `mode: "resume"` serta `resume_token`.
4. Jangan ubah `independent_qa_status` menjadi `VERIFIED_INDEPENDENT` sebelum auditor berbeda dari pembuat mengonfirmasi hasil.
