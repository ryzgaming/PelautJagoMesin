---
name: tour-qa-verification
description: Menjalankan validasi otomatis skema tour.json, lencana kejujuran visual, dan kepatuhan ISO 14726 menggunakan tools/tour_validator.py.
---
# Skill: Tour QA Verification
Jalankan validator Python kanonis:
```bash
python3 agensi/subagents/om-guided-tour-suite/tools/tour_validator.py --tour <path/to/tour.json>
```
Tolak `tour.json` bila muncul satu pun error (`status != "pass"`). Laporkan kode pelanggaran ke subagent pembuat.
