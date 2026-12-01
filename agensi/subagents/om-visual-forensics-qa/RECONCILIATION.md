# RECONCILIATION.md — Panduan Rekonsiliasi Branch & Registry

## Kondisi Branch Repositori (Per 1 Desember 2026)
- **`main`** (`89e29ca`): Memiliki `agensi/registri.json` dengan 15 profil dasar (`.codex/agents/`) dan 3 skill (`.agents/skills/` & `.claude/skills/`).
- **PR #53** (`feat/ultra-engineering-agency-v1` → `cloudflare-store`, Draft): Menambah 55 profil Ultra Engineering (total 70 profil, 10 divisi) + `toolkit.py` schema 5.
- **PR #56** (`review/tiga-mesin-r05-unified`): Menambah 6 spesialis R05 (total 76 profil gabungan).
- **PR #57** (`feat/blender-skill-adoption-v1` → `review/tiga-mesin-r05-unified`, Draft): Menambah `agensi/blender-skill-pack/README.md` dan skill `orangmesin-blender-production`.
- **PR #58** (`review/tiga-mesin-r06-skill-adoption` → `feat/blender-skill-adoption-v1`, Draft): Revisi R06 untuk Shinko GJ 80-25, Tanabe H-74, dan Alfa Laval MAB 206S-24.

## Aturan Non-Destruktif
Agar paket ini **tidak menimbulkan merge conflict** dengan keempat branch kandidat di atas:
1. Seluruh kode & dokumentasi subagent ditempatkan terisolasi di `agensi/subagents/om-visual-forensics-qa/`.
2. Adapter autodiscovery hanya menambahkan folder baru `.agents/skills/om-visual-forensics-qa/` dan `.claude/skills/om-visual-forensics-qa/` tanpa mengubah skill lama.
3. Pendaftaran ke `agensi/registri.json` disediakan dalam bentuk patch deklaratif `registri-patch.json` agar dapat digabungkan dengan aman setelah urutan merge `PR #53 → PR #56 → PR #57 → PR #58` disepakati pemilik repositori.
