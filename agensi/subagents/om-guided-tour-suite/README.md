# `om-guided-tour-suite` — Ekosistem Multi-Subagent, Skill, Memori Portabel & Engine Tur Animasi Universal Orang Mesin

Paket ini menyediakan **"otak & ingatan portabel"** (`brain/`), **4 subagent spesialis** (`subagents/`), **4 skill kanonis** (`skills/`), **engine Three.js universal** (`runtime/om-tour-engine.js`), dan **alat bangun + validator Python** (`tools/`) agar **ChatGPT, Claude Code, Codex, Antigravity, dan Gemini** dapat membuat tur animasi terpandu ala *Kita Bedah* untuk **seluruh model 3D mesin kapal** di `ryzgaming/PelautJagoMesin`.

## Cara AI Lain Mengakses Otak & Ingatan Paket Ini
Platform AI lain tidak bisa membaca memori sesi obrolan secara langsung, sehingga seluruh pengetahuan, keputusan arsitektur, kontrak API, dan profil mesin telah dieksternalkan ke berkas terstruktur:
1. Baca `CROSS-AI-BRAIN-ACCESS.md` sebagai pintu masuk utama.
2. Muat `brain/BRAIN.md` (pedagogi 6 babak & standar teknis) + `brain/MEMORY.json` (konteks repo, API `OrangMesinFlow`, daftar mesin).
3. Ikuti `brain/ROUTING-GRAPH.json` untuk menjalankan 4 subagent secara berurutan atau paralel.

## Mulai Cepat (CLI)
```bash
cd agensi/subagents/om-guided-tour-suite

# 1. Bangun tour.json untuk Shinko GJ 80-25, Tanabe H-74, dan Alfa Laval MAB 206S-24
python3 tools/tour_builder.py --all-examples

# 2. Validasi seluruh tour.json (skema, lencana kejujuran GERAK LAMBAT/ILUSTRASI, ISO 14726)
python3 tools/tour_validator.py --tour examples/tour_shinko_gj_80_25.json
python3 tools/tour_validator.py --tour examples/tour_tanabe_h74.json
python3 tools/tour_validator.py --tour examples/tour_alfa_laval_mab206s_24.json

# 3. Jalankan seluruh unit & integration test
python3 -m unittest discover -s tests -v
```
