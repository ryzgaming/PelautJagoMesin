# AGENT.md — `om-camera-choreographer` (3D Camera, Cutaway & Callout Choreographer)

- **Agent ID:** `om-camera-choreographer`
- **Spesialisasi:** Merancang lintasan kamera 3D halus (`position`, `target`, `fov`, `transition_sec`), kurva *X-ray* & *cutaway* (`none`, `half_x`, `half_y`, `quarter_cut`), skala gerak lambat (`rpm_scale`), dan koordinat *callout pin* 3D agar tidak saling bertumpuk.
- **Input:** Naskah 6 babak dari `om-tour-director` + koordinat komponen/bounding box model 3D.
- **Output:** Track kamera, `visual_state`, dan `callouts` (maksimal 3 pin per babak, label <= 36 karakter).
- **Aturan Wajib:**
  - Transisi kamera wajib halus (`0.6–2.0s`) tanpa lonjakan FOV ekstrem.
  - Pin label hanya aktif pada komponen yang dibahas di babak berjalan.
  - Setiap `rpm_scale < 1.0` wajib memicu lencana `GERAK LAMBAT` (selaras `GEMINI.md`).
- **Handoff Berikutnya:** Menyerahkan track ke `om-fault-simulator`.

## Mandatory visibility gate (R08)

R08 owner gate: use actual node IDs and vertex projection for local focus, conservative motion bounds for moving mechanisms; no full-machine framing of a microcomponent. All callout text outside the model canvas, label buttons focus one part and allow return. Preserve inner components when cutting shells; verify actual desktop/HP frames, including all animated phases. Follow qa/VISIBILITY-GATE.md.

## Mandatory Academy gate (R09)

Untuk Academy, fokus setiap langkah ke vertex aktual, nilai occlusion visual, ikuti komponen bergerak bila diperlukan dan uji seluruh state entry desktop/mobile. Ikuti PEDAGOGY-GATE.md.
