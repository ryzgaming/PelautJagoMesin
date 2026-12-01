# INTEGRATION.md — Panduan Integrasi Lintas-Platform

Untuk setiap platform, tabel dan petunjuk di bawah memisahkan secara tegas **kemampuan baca-file (tanpa runtime)** dari **kemampuan eksekusi (butuh runtime/konektor)**.

| Platform | Cukup Baca File Repo (Read-Only) | Membutuhkan Runtime / Konektor Tambahan |
| :--- | :--- | :--- |
| **ChatGPT** | Membaca `CHATGPT-HANDOFF.md`, `AGENT.md`, `schemas/`, `knowledge/` untuk menyusun `TaskRequest` dan menafsirkan `TaskResponse`. | Menjalankan `tools/run_task.py` via **Code Interpreter / Python sandbox** (dengan berkas diunggah/tersedia) atau menyerahkan tugas via Manual Handoff. |
| **Gemini** | Membaca adapter `.agents/skills/om-visual-forensics-qa/SKILL.md` dan `AGENT.md` untuk menerapkan standar QA & ISO 14726. | Menjalankan `tools/run_task.py` di sandbox Python (VM cloud) atau lokal via Gemini CLI. |
| **Antigravity** | Autodiscovery otomatis melalui `.agents/skills/om-visual-forensics-qa/SKILL.md` (menunjuk ke sumber kanonis). | Menjalankan `tools/run_task.py` dan `unittest` lewat terminal agen Antigravity / `agy` CLI (lokal atau cloud sandbox). |
| **Claude Code** | Autodiscovery melalui `.claude/skills/om-visual-forensics-qa/SKILL.md`. | Menjalankan CLI Python dan `unittest` langsung melalui bash tool Claude Code pada repo lokal/cloud. |
| **Codex** | Membaca `.agents/skills/om-visual-forensics-qa/SKILL.md` dan `manifest.json` untuk melengkapi 70 profil Ultra Engineering. | Menjalankan `tools/run_task.py` di container eksekusi Codex sebelum memanggil `tools/gpt-production/toolkit.py check-review`. |
| **GitHub Actions** | Membaca konfigurasi skema & manifest. | Runner `ubuntu-latest` dengan Python 3.11 + `pip install pillow numpy` (opsional `opencv-python-headless jsonschema`) untuk menjalankan audit PR otomatis. |
| **Blender** | Membaca syarat kamera, latar Studio Gelap, dan `watertight`/`annular_ends` dari `knowledge/qa-gates-orangmesin.md`. | Pipeline Blender headless (`orangmesin-blender-production` PR #57) mengekspor render PNG + `inventory_json` sebagai input ke `tools/run_task.py`. |
| **MCP** | Skema input/output sudah JSON Schema Draft 2020-12. | Memerlukan wrapper MCP `stdio`/HTTP tipis (belum dibundel sebagai server daemon) yang meneruskan argumen JSON ke `tools/run_task.py`. |
| **Alur** | Membaca kontrak `TaskResponse` dan daftar artefak ber-SHA-256. | Memerlukan integrasi langkah worker pada `apps/alur-workflow/worker/hosted_worker.py` dan otorisasi admin Alur untuk menampilkan hasil di dashboard `/alur/`. |
| **Cloud Worker** | Membaca `manifest.json` (butuh 1–2 vCPU, 512 MB RAM, tanpa GPU). | Container Python 3.10+ yang mengeksekusi `tools/run_task.py` secara sinkron/asinkron dan menyimpan keluaran JSON + PNG ke penyimpanan artefak cloud. |

## Contoh Integrasi GitHub Actions (Referensi Siap Pakai)
```yaml
# .github/workflows/om-visual-forensics-qa.yml (opsional, pasang saat siap diaktifkan)
name: Orang Mesin Visual Forensics QA
on:
  pull_request:
    paths:
      - 'agensi/subagents/om-visual-forensics-qa/**'
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - run: pip install pillow numpy jsonschema
      - working-directory: agensi/subagents/om-visual-forensics-qa
        run: |
          python3 examples/generate_synthetic_fixtures.py
          python3 -m unittest discover -s tests -v
```
