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
