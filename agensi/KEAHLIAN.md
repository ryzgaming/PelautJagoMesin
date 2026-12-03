# Pusat keahlian Orang Mesin

**Pintu masuk tunggal untuk ChatGPT/Codex, Claude Code, Gemini/Antigravity dan agen lain.** Keputusan pemilik 2 Desember 2026: susun semua keahlian yang diperoleh di repo, terpisah dari produk/model. Baca [AGENTS.md](../AGENTS.md) dahulu. Baseline inventaris `94c645e8bcdfc2183edac8a8a922d5dbca88ebac`. [Registri JSON](registri.json) adalah daftar kanonis: 19 profil dan 7 skill aktif, bukan bukti agen berjalan atau model lulus QA.

## Lokasi

| Kelompok | Sumber |
|---|---|
| Aturan dan memori | [AGENTS.md](../AGENTS.md), [memori proyek](../docs/PROJECT_MEMORY.md), [adopsi lintas AI](ADOPSI-AI.md) |
| Skill | [.agents/skills](../.agents/skills/), alias symlink [.claude/skills](../.claude/skills/) |
| Agen | [.codex/agents](../.codex/agents/), [registri](registri.json) |
| Toolkit dan skrip | [tools/gpt-production](../tools/gpt-production/README.md) |
| Referensi metode kandidat | [agensi/referensi](referensi/) |
| Runtime bersama | [kontrak runtime](../docs/workspace/SHARED-REVIEW-RUNTIME.md), [tur otomatis](../docs/workspace/TUR-OTOMATIS.md) |
| Produk/bukti versi | [registri mesin](../produksi/REGISTRY.json), [artefak](artefak/registry.json); arsip per mesin tetap beku |

## Skill aktif

| Skill | Kegunaan |
|---|---|
| [animasi-aliran-mesin](../.agents/skills/animasi-aliran-mesin/SKILL.md) | Pustaka dan QA animasi fluida serta pembakaran; rute dan timing mengikuti data mesin. |
| [blender-animasi-mesin](../.agents/skills/blender-animasi-mesin/SKILL.md) | Rig mekanisme Blender serta render strip untuk memeriksa gerak. |
| [lookdev-efek-mesin](../.agents/skills/lookdev-efek-mesin/SKILL.md) | Poles shader dan gaya efek bersama dengan bukti sebelum/sesudah. |
| [orang-mesin-3d-presisi](../.agents/skills/orang-mesin-3d-presisi/SKILL.md) | Adapter aktif sumber presisi modular: OEM/BOM, bentuk, material, UX, optimasi, audit dan memori. |
| [orangmesin-blender-production](../.agents/skills/orangmesin-blender-production/SKILL.md) | Metode Blender dari lima sumber pinned: multiview, hard-surface, PBR, motion, export dan QA. |
| [penjaga-konteks-orangmesin](../.agents/skills/penjaga-konteks-orangmesin/SKILL.md) | Adaptasi repo: konteks, keputusan, versi, bukti, temuan, handoff dan pencegahan duplikasi. |
| [tempa](../.agents/skills/tempa/SKILL.md) | Penempa model mesin realistis untuk mesin baru dan revisi: bentuk cor SDF atau GLB yang sudah ada, bake AO/zona material, riwayat versi, banding sebelum/sesudah, lab QA enam sudut, GLB untuk runtime r128. |

## Pemetaan kompetensi

| Tahap | Peran dan alat | Hasil wajib |
|---|---|---|
| Koordinasi, konteks dan bukti | Koordinator, evidence dokumen/foto/video, Dimension & Reference, penjaga konteks, presisi, Blender pack | Kunci varian, register sumber, datum, konflik, rencana |
| BOM rekursif | Spesialis rakitan/sistem, `specialist-briefs`, [SPECIALISTS](../tools/gpt-production/docs/SPECIALISTS.md), Ultra checklist sebagai rujukan | FIG/sub-FIG, leaf fisik, kuantitas, ID sumber/mesh dan gap |
| Geometri | `referensi_visual`, `pemodel_eksterior`, Internal Modeler, spesialis rakitan, Blender/bpy, Tempa SDF | Siluet, coran, motor, cavity, seal, fastener, pipa dan interface berbukti; render netral enam sudut |
| Material dan exposure | `spesialis_material_realisme`, Tempa AO/preset, Blender pack lookdev | Material realistis, pencahayaan tidak silau, perbandingan sebelum/sesudah; revisi GLB tidak mengubah geometri |
| Fluida dan suhu | `spesialis_jalur_fluida`, [FLOW-ROUTING](../tools/gpt-production/docs/FLOW-ROUTING.md), `probe_flow.py`, skill animasi aliran | Port, lumen, arah, bypass, media terpisah; jalur yang aktif menurut kondisi berjalan bersama |
| Gerak dan lifecycle | `spesialis_kinematika_benturan`, starter/transmisi/katup, [MOTION-QA](../tools/gpt-production/docs/MOTION-QA.md), rig Blender, probe bounds | Fixed/moving, driver, fase, benturan, satu clock Start/Run/Stop/Pause; audio bila berlaku |
| CGI/VFX | `spesialis_efek_visual`, [GEMINI.md](../GEMINI.md), pustaka flow-ribbons/combustion-glow, lookdev | Efek di lumen, pembakaran sesuai fase, kontras dan pengukuran performa |
| Tur edukatif | `spesialis_sinematografi_tur`, `spesialis_visibilitas_anotasi`, `spesialis_bahasa_maritim`; [TUR-OTOMATIS](../docs/workspace/TUR-OTOMATIS.md), [BAHASA-MARITIM](../docs/workspace/BAHASA-MARITIM.md) | Kamera memilih kandidat, X-ray/potongan, label ringkas, panah tepat dan jelas, transisi |
| Integrasi | Integrator, Three.js/GLB, eksplor rakitan, fallback dan viewport HP | Model/runtime/UI/agensi terpisah, satu website dan preview pemilik |
| QA | `qa_visual_viewer` independen, render_six, render_strip, capture_flow, Tempa cek/banding, `check-review`, browser/CI | Bukti nyata, hash, PASS/FAIL/UNVERIFIED/N/A; fixture sintetis bukan kelulusan produk |

Pilih spesialis menurut varian: diesel (blok/piston/katup/injeksi/turbo/LO/CW/start/timing); pompa (impeller/shaft/seal/bearing/casing/motor); kompresor (LP/HP/unloader/valve/cooler); purifier (bowl/disc/drive/seal/discharge); FWG/heat exchanger (dua media/core/vacuum/ejector jika berlaku). Tambah brief spesialis hanya untuk gap nyata. Jangan mengaktifkan semua profil atau mewariskan parameter contoh.

## Alat dan perintah

| Alat | Pemakaian |
|---|---|
| Toolkit | `python3 tools/gpt-production/toolkit.py preflight`, `init`, `specialist-briefs`, `motion-candidates`, `check-review` |
| Tempa | `python3 .agents/skills/tempa/scripts/tempa.py` — siap, baru, impor, buat, lihat, cek, banding, riwayat, mesin |
| Blender | Headless/bpy atau [MCP opsional](../.codex/config.toml); render_six.py, probe_flow.py, probe_motion_bounds.py, crank_rig.py, render_strip.py |
| Fluida/efek | flow-ribbons.js, combustion-glow.js, gaya-efek.json, capture_flow.py |
| Evidence | Poppler, FFmpeg, yt-dlp jika diizinkan, baca gambar/frame nyata |
| Tes | `npm run check:repo`, `npm test`, `npm run build`, unit test toolkit/worker, browser QA |
| Handoff | GitHub/Git LFS, SHA-256, Alur Preview; `prepare` memakai registri, bukan menjalankan agen |

## Kandidat lama: referensi dan sumber tetap terjaga

| Paket | Keputusan konsolidasi | Sumber asli |
|---|---|---|
| Ultra Engineering | Checklist asli disimpan. 55 profil tambahan dan schema 5 belum diaktifkan; rekonsiliasi per tanggung jawab. | [PR #53](https://github.com/ryzgaming/PelautJagoMesin/pull/53) · [commit](https://github.com/ryzgaming/PelautJagoMesin/tree/9f89a4bdc74a7e67fb0928408a6291aeb0fbb36c) |
| R05 motor, instrumen, potongan dan pencahayaan | Enam profil kandidat dirujuk; tidak mengganti runtime terkini. | [PR #56](https://github.com/ryzgaming/PelautJagoMesin/pull/56) · [commit](https://github.com/ryzgaming/PelautJagoMesin/tree/e3bf320993883fbbf41f2d9bf1a12cb8b7076dc7) |
| Blender Production Skill Pack | Skill adaptasi dan adoption.json aktif; tidak memasang atau menjalankan upstream. | [PR #57](https://github.com/ryzgaming/PelautJagoMesin/pull/57) · [commit](https://github.com/ryzgaming/PelautJagoMesin/tree/12775b8892f9b92405fcd4e57399e51f082a934d) |
| R06 penerapan Blender | Brief/bukti mesin historis; bukan QA revisi kini. | [PR #58](https://github.com/ryzgaming/PelautJagoMesin/pull/58) · [commit](https://github.com/ryzgaming/PelautJagoMesin/tree/2e4d28d923affaf1fe45b7966799045dca195bb5) |
| Guided Tour Suite dan Visual Forensics QA | Empat dokumen pengetahuan disimpan. Engine, validator, CLI, agen dan contoh lengkap tetap di commit asal; belum diintegrasikan. | [PR #59](https://github.com/ryzgaming/PelautJagoMesin/pull/59) · [commit](https://github.com/ryzgaming/PelautJagoMesin/tree/252e35dd75e8ff7e05ba5bb62800c120d1890d8e) |

Dokumen yang dibawa byte-identik dari sumber:
- [ultra-checklist-v1](referensi/ultra-checklist-v1.json) — 175 kriteria, 10 divisi, 70 profil dalam rancangan asal; bukan schema 5 aktif. [Asal](https://github.com/ryzgaming/PelautJagoMesin/blob/9f89a4bdc74a7e67fb0928408a6291aeb0fbb36c/tools/gpt-production/ultra-checklist-v1.json).
- [gemini-tour-brain](referensi/gemini/GUIDED-TOUR-BRAIN.md) — Pedagogi dan shot list; durasi, panel dan palet historis tunduk pada tur aktif. [Asal](https://github.com/ryzgaming/PelautJagoMesin/blob/252e35dd75e8ff7e05ba5bb62800c120d1890d8e/agensi/subagents/om-guided-tour-suite/brain/BRAIN.md).
- [gemini-qa-capabilities](referensi/gemini/VISUAL-FORENSICS-CAPABILITIES.md) — Metode IoU/diff, audit palet dan inventaris, anti-self-review; uji asal fixture sintetis. [Asal](https://github.com/ryzgaming/PelautJagoMesin/blob/252e35dd75e8ff7e05ba5bb62800c120d1890d8e/agensi/subagents/om-visual-forensics-qa/CAPABILITIES.md).
- [gemini-qa-limits](referensi/gemini/VISUAL-FORENSICS-LIMITATIONS.md) — Batas segmentasi, palet dan QA pembuat. [Asal](https://github.com/ryzgaming/PelautJagoMesin/blob/252e35dd75e8ff7e05ba5bb62800c120d1890d8e/agensi/subagents/om-visual-forensics-qa/LIMITATIONS.md).
- [gemini-qa-gates](referensi/gemini/VISUAL-FORENSICS-GATES.md) — Rubrik kandidat QA, tidak mengaktifkan gerbang schema 5. [Asal](https://github.com/ryzgaming/PelautJagoMesin/blob/252e35dd75e8ff7e05ba5bb62800c120d1890d8e/agensi/subagents/om-visual-forensics-qa/knowledge/qa-gates-orangmesin.md).

Gunakan perbandingan siluet/landmark dan IoU hanya pada kamera/datum yang sepadan; ukur brightness mean/p95, clipped pixels dan heatmap bila relevan, serta lihat gambar aktual. Untuk tur, gunakan orientasi, reveal, proses, detail dan ringkasan/gangguan bila cocok; tidak memaksakan enam babak, 45–75 detik atau panel lama. Palet aktif dan aturan terbaru mengalahkan sumber kandidat. Uji Visual Forensics asal merupakan laporan pembuat atas fixture sintetis; CLI/validator/engine kandidat belum diuji atau diintegrasikan pada branch ini. Ultra 175 butir adalah referensi cakupan, bukan aktivasi schema 5.

## Pemeliharaan

Saat memperoleh teknik baru, catat asal/versi, pemilik tanggung jawab, konflik, bukti dan status. Gunakan sumber kanonis yang ada atau tambah modul unik. Registri dan packet worker mengikuti daftar aktif; jangan menyalin artefak atau mengubah arsip. Status integrasi per mesin, CI, deployment dan QA independen terpisah. Cloud-only/free-tier/satu website tetap; penataan pengetahuan tidak mengubah model atau katalog.
