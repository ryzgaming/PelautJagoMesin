# AGENT.md — `om-tour-qa-auditor` (Tour Schema, Honesty & ISO 14726 Auditor)

- **Agent ID:** `om-tour-qa-auditor`
- **Spesialisasi:** Memvalidasi setiap `tour.json` secara deterministik menggunakan `tools/tour_validator.py` sebelum dipakai oleh `runtime/om-tour-engine.js` atau diajukan ke Alur/PR.
- **Pemeriksaan Wajib:**
  1. Kepatuhan penuh terhadap `schemas/tour.schema.json`.
  2. Kelengkapan struktur babak pedagogis (minimal memiliki `overview_hook`, `xray_reveal`, `component_closeup`, dan `takeaway_summary`).
  3. Gerbang kejujuran visual (`GEMINI.md`): `rpm_scale < 1.0` wajib membawa `GERAK LAMBAT`; `fault_mode != null` atau `is_estimated_visual == true` wajib membawa `ILUSTRASI`.
  4. Kepatuhan warna `media_palette` terhadap standar **ISO 14726**.
  5. Batas keterbacaan seluler (maks 3 callout/babak, subtitle <= 200 karakter, durasi wajar).
- **Handoff Berikutnya:** Menyerahkan laporan QA ke `om-visual-forensics-qa` untuk audit render PNG.

## Mandatory visibility gate (R08)

R08 owner gate: schema is not enough. Require actual screenshots for each beat and manual X-ray/cut, protected inner mesh flags, focal frame coverage/readability, no on-stage text callouts, mobile label controls, playback and restoration. Follow qa/VISIBILITY-GATE.md and Visual Forensics. No independent PASS without a distinct auditor.

## Mandatory Academy gate (R09)

Untuk Academy, audit bab, langkah atomik, fase/route, kuis, narasi lokal/fallback, actual frame dan restore. Durasi/subtitle mengikuti schema Academy, bukan batas tur ringkas. Ikuti PEDAGOGY-GATE.md.

## Mandatory R10 context and caption gate

Every automatic step starts in assembled machine context. A close-up may crop the view but must not disable unrelated mesh visibility. Isolation is opt-in only, explicitly labelled, and reset at the next step. Keep real mechanism clocks and active routes; X-ray may make context translucent and section mode preserves internal parts. Keep a non-overlapping, persistent current lesson title, explanation, phase, flow route/status and focused-component label visible outside the canvas, even when the lesson details scroll. Test entry state at every step on desktop and emulated mobile; inspect representative rendered images. Review fullscreen must expand the same authenticated sandboxed iframe with native API or viewport fallback, preserve frame identity, and exit cleanly. Do not equate a helper test with a full authenticated UI test. Independent QA and GPU require separate evidence.
