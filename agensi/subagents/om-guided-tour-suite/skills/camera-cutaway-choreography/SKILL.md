---
name: camera-cutaway-choreography
description: Mengatur lintasan kamera 3D, transisi X-ray/cutaway, gerak lambat RPM, dan callout pin non-tumpang-tindih untuk model Three.js Orang Mesin.
---
# Skill: Camera, Cutaway & Callout Choreography
1. Mulai dari kamera eksterior (`xray_opacity: 0.0`, `cutaway_plane: "none"`).
2. Pada babak `xray_reveal`, transisikan `xray_opacity` ke `0.35–0.65` atau aktifkan `half_x`/`quarter_cut`.
3. Saat `component_closeup`, turunkan `rpm_scale` (mis. `0.25`) dan WAJIB tambahkan badge `"GERAK LAMBAT"`.
4. Batasi maksimal 3 `callouts` per babak agar tidak menutupi siluet mesin di layar vertikal/HP.
