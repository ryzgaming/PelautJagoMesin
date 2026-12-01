---
name: fault-mode-storytelling
description: Merancang simulasi gangguan mesin kapal (normal vs rusak) dengan HUD indikator dan kepatuhan warna ISO 14726 serta lencana ILUSTRASI.
---
# Skill: Fault Mode Storytelling
1. Pilih 1 gangguan paling umum di kamar mesin untuk model tersebut (kavitasi pompa, katup/ring kompresor bocor, salah gravity disc purifier).
2. Pastikan warna fluida pada `media_palette` mematuhi **ISO 14726** (`brain/MEMORY.json`).
3. Wajib tambahkan badge `"ILUSTRASI"` pada setiap babak dengan `fault_mode != null`.
4. Sertakan `hud_card` (maks 3 poin tindakan pemeriksaan) pada babak `fault_simulation` dan `takeaway_summary`.
