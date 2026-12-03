# CROSS-AI-BRAIN-ACCESS.md — Cara AI Lain Mengakses Otak, Ingatan, Skill & Subagent Ini

## Keterbukaan Teknis
Platform AI lain (ChatGPT, Claude Code, Codex, Antigravity) **tidak dapat membaca memori sesi percakapan Gemini secara langsung**. Oleh karena itu, seluruh **"otak & ingatan"** untuk sistem Tur Animasi Terpandu Orang Mesin telah dieksternalkan ke berkas kanonis berversi di dalam repositori ini agar setiap AI yang membaca repositori langsung mewarisi konteks, aturan, skill, subagent, dan alat eksekusi yang persis sama.

## Urutan Bootstrapping untuk AI Lain (ChatGPT / Claude / Codex / Antigravity / Gemini)
Cukup arahkan AI lain untuk membaca 4 berkas ini terlebih dahulu:
1. **`brain/BRAIN.md`** — Filosofi pedagogi 6 babak (*Kita Bedah* untuk permesinan kapal) dan aturan teknis wajib (`AGENTS.md`, `GEMINI.md`, ISO 14726).
2. **`brain/MEMORY.json`** — Ingatan terstruktur kondisi repo (`main` `89e29ca`, PR #53/#56/#57/#58), daftar API `OrangMesinFlow` yang tidak boleh diubah, palet ISO 14726, dan daftar mesin aktif.
3. **`brain/ROUTING-GRAPH.json`** — Peta alur kerja 4 subagent (`om-tour-director` → `om-camera-choreographer` → `om-fault-simulator` → `om-tour-qa-auditor`) + serah terima ke `om-visual-forensics-qa`.
4. **`schemas/tour.schema.json`** — Kontrak data universal untuk semua model 3D.

## Cara Menambahkan Tur Animasi untuk Mesin Baru Apa Pun
1. Jalankan peran `om-tour-director`, `om-camera-choreographer`, dan `om-fault-simulator` (baca `subagents/*/AGENT.md` & `skills/*/SKILL.md`) untuk menyusun `tour_<machine_id>.json` sesuai `schemas/tour.schema.json`.
2. Validasi secara otomatis menggunakan:
   ```bash
   python3 agensi/subagents/om-guided-tour-suite/tools/tour_validator.py --tour <path/to/tour.json>
   ```
3. Muat `tour_<machine_id>.json` ke `runtime/om-tour-engine.js` bersama objek `camera`, `controls`, dan `window.OrangMesinFlow` milik model Three.js tersebut.
4. Jalankan audit visual render (jika sudah dirender PNG) menggunakan subagent pendamping `agensi/subagents/om-visual-forensics-qa/tools/run_task.py`.

## Prompt Siap Tempel untuk ChatGPT / Claude / Codex
> "Baca `agensi/subagents/om-guided-tour-suite/CROSS-AI-BRAIN-ACCESS.md`, `brain/BRAIN.md`, `brain/MEMORY.json`, dan `brain/ROUTING-GRAPH.json`. Gunakan 4 subagent dan skill di dalam folder tersebut untuk membuat `tour_<nama_mesin>.json` bagi model 3D [NAMA MESIN], lalu validasi dengan `tools/tour_validator.py` hingga berstatus `pass`."
