# CHANGELOG.md — `om-visual-forensics-qa`

## [1.0.0] — 2026-12-01
### Ditambahkan
- Paket subagent kanonis di `agensi/subagents/om-visual-forensics-qa/` dengan arsitektur 3 lapis (Intelligence, Execution, Integration).
- Modul eksekusi nyata Python:
  - `tools/visual_forensics.py` (Silhouette IoU, PSNR, MAE, diff heatmap PNG, audit palet ISO 14726).
  - `tools/artifact_auditor.py` (audit inventaris komponen 3D, `watertight`/`annular_ends`, kejujuran provenance OEM, anti-self-review).
  - `tools/self_improvement.py` (pencatatan *lesson learned* berversi append-only).
  - `tools/run_task.py` (CLI runner dengan validasi JSON Schema & dukungan *partial/resume*).
- Skema kontrak komunikasi `schemas/task_request.schema.json` dan `schemas/task_response.schema.json`.
- Basis pengetahuan `knowledge/iso-14726-marine-colors.json`, `knowledge/qa-gates-orangmesin.md`, dan `knowledge/lessons_learned.jsonl`.
- Fixture sintetis non-produksi & suite uji `tests/test_subagent.py` (5/5 lulus) untuk **Shinko GJ 80-25**, **Tanabe H-74**, dan **Alfa Laval MAB 206S-24**.
- Adapter tipis non-duplikasi di `.agents/skills/om-visual-forensics-qa/SKILL.md` dan `.claude/skills/om-visual-forensics-qa/SKILL.md`.
- Dokumen serah terima khusus ChatGPT (`CHATGPT-HANDOFF.md`) serta panduan rekonsiliasi registry (`RECONCILIATION.md`, `registri-patch.json`).
