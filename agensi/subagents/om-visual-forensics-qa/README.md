# `om-visual-forensics-qa` — Orang Mesin Visual Forensics & Cross-Platform QA Auditor

Subagent lintas-platform untuk ekosistem produksi **Orang Mesin / Pelaut Jago Mesin** (`ryzgaming/PelautJagoMesin`).

## Mengapa Subagent Ini Dibangun?
Berdasarkan inspeksi repositori (`main` commit `89e29ca` serta branch draft PR #53, #56, #57, dan #58):
- 15 profil dasar di `main`, 55 profil tambahan Ultra Engineering (PR #53), 6 spesialis R05 (PR #56), dan Blender Skill Pack (PR #57) masih berupa definisi peran berbasis teks atau terikat pada satu ekosistem AI.
- PR #58 (tiga mesin: **Shinko GJ 80-25**, **Tanabe H-74**, **Alfa Laval MAB 206S-24**) menunjukkan kebutuhan audit independen yang terukur terhadap klaim Silhouette IoU antar-kamera, pipa berongga *watertight*, kepatuhan warna fluida **ISO 14726**, kejujuran provenance OEM vs estimasi (`AGENTS.md`), dan pencegahan *self-review* (`toolkit.py check-review` schema 5).

`om-visual-forensics-qa` mengisi celah tersebut dengan **3 lapisan terpisah**:
1. **Intelligence Layer:** `AGENT.md`, `skills/visual-forensics-audit/SKILL.md`, `knowledge/`, `workflows/`.
2. **Execution Layer:** Skrip Python siap pakai (`tools/run_task.py`, `tools/visual_forensics.py`, `tools/artifact_auditor.py`, `tools/self_improvement.py`) dengan dependensi ringan (`Pillow`, `numpy`, opsional `opencv-python` & `jsonschema`).
3. **Integration Layer:** Protokol JSON ber-skema (`schemas/`), `HANDOFF.md`, `INTEGRATION.md`, `CHATGPT-HANDOFF.md`, adapter autodiscovery tipis di `.agents/skills/` dan `.claude/skills/`, serta `registri-patch.json`.

## Mulai Cepat (CLI)
```bash
cd agensi/subagents/om-visual-forensics-qa

# 1. Buat fixture sintetis (non-produksi)
python3 examples/generate_synthetic_fixtures.py

# 2. Jalankan audit penuh (contoh Shinko GJ 80-25)
python3 tools/run_task.py \
  --task examples/task_shinko_gj_80_25.json \
  --output examples/outputs/out_shinko_gj_80_25.json

# 3. Jalankan seluruh unit & integration test
python3 -m unittest discover -s tests -v
```

## Dokumen Utama
- **`CHATGPT-HANDOFF.md`** — Panduan serah terima langsung untuk ChatGPT.
- **`AGENT.md`** — Identitas, keahlian, metode analisis, aturan keputusan, dan batas wewenang.
- **`manifest.json`** — Metadata programatis (kapabilitas teruji vs dirancang vs belum tersedia).
- **`HANDOFF.md`** — Protokol komunikasi antaragen, hash artefak, dan *resume token*.
- **`INTEGRATION.md`** — Panduan integrasi untuk ChatGPT, Gemini, Antigravity, Claude Code, Codex, GitHub Actions, Blender, MCP, Alur, dan Cloud Worker.
- **`RECONCILIATION.md`** & **`registri-patch.json`** — Cara mendaftarkan subagent tanpa merusak branch `main`, PR #53, PR #56, PR #57, dan PR #58.
