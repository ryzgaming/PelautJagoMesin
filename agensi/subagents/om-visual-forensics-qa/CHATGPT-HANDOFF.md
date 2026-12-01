# CHATGPT-HANDOFF.md — Panduan Serah Terima Khusus ChatGPT

Dokumen ini disusun khusus agar **ChatGPT** (maupun Codex/Claude) dapat memahami, mengadaptasi, menguji, dan memanfaatkan subagent **`om-visual-forensics-qa`** sepenuhnya hanya dengan membaca isi repositori, tanpa memerlukan konteks percakapan sebelumnya.

---

## 1. Apa yang Sebenarnya Dibangun
Paket subagent lintas-platform bernama **`om-visual-forensics-qa`** (*Orang Mesin Visual Forensics & Cross-Platform QA Auditor*, v1.0.0) di `agensi/subagents/om-visual-forensics-qa/`. Paket ini bukan sekadar persona prompt, melainkan gabungan **Intelligence Layer** (spesifikasi, skill, basis pengetahuan ISO 14726 & gerbang QA), **Execution Layer** (4 modul Python siap eksekusi + CLI + suite uji), dan **Integration Layer** (JSON Schema kontrak komunikasi, panduan 10 platform, adapter autodiscovery tipis, dan patch registry non-destruktif).

## 2. Kemampuan yang Dimiliki Agen
- **Teruji & Berjalan Nyata (`verified_tested`):**
  1. Komparasi visual baseline vs kandidat (mis. R05 vs R06): menghitung **Silhouette IoU**, **PSNR**, **MAE**, rasio piksel berbeda, **Edge IoU** (OpenCV), serta menghasilkan **diff heatmap PNG** ber-SHA-256.
  2. Audit kepatuhan warna fluida kelautan **ISO 14726** pada berkas palet JSON (`gaya-efek.json` / `palette_json`).
  3. Audit integritas inventaris 3D: kejujuran provenance (`oem_manual`/`oem_photo_video` wajib punya `source_ref`; `estimated` dilarang diklaim OEM), verifikasi pipa berongga (`watertight=true` & `annular_ends=true`), serta deteksi duplikasi ID.
  4. Penegakan gerbang QA independen: memblokir *self-review* (`maker_agent == auditor_agent`), bukti kosong, dan referensi video AI terlarang (`GEMINI.md`).
  5. Protokol komunikasi tervalidasi skema dengan dukungan **status parsial** dan **`resume_token`** lintas-AI, serta pencatatan *lesson learned* berversi (`lessons_learned.jsonl`).
- **Dirancang (`designed_ready_for_integration`):** Adaptor webhook Alur, pembungkus MCP `stdio`, dan GitHub Actions PR gate.
- **Belum Tersedia (`unavailable_in_current_sandbox`):** Rendering Blender GPU headless langsung dan akses tulis GitHub/admin Alur.

## 3. Keunggulan Agen Dibanding Profil yang Sudah Ada
- Profil lama (`15` profil di `main`, `70` profil Ultra Engineering di PR #53, `6` spesialis R05 di PR #56) adalah definisi peran berbasis teks yang bergantung pada interpretasi subjektif LLM.
- `GEMINI.md` sebelumnya membatasi Gemini hanya pada polesan shader efek visual.
- `om-visual-forensics-qa` memberikan **mesin verifikasi deterministik dan kuantitatif** yang membuktikan klaim seperti IoU kamera PR #58, kepatuhan ISO 14726, dan anti-self-review PR #53 dengan angka, gambar heatmap, dan hash SHA-256 yang dapat direproduksi oleh AI mana pun.

## 4. File Mana yang Perlu Dibaca Terlebih Dahulu (Urutan Rekomendasi)
1. `agensi/subagents/om-visual-forensics-qa/manifest.json` (peta kapabilitas, skema, dan entry point).
2. `agensi/subagents/om-visual-forensics-qa/AGENT.md` (peran, aturan keputusan, dan batas wewenang).
3. `agensi/subagents/om-visual-forensics-qa/HANDOFF.md` (format `TaskRequest`, `TaskResponse`, dan `resume_token`).
4. `agensi/subagents/om-visual-forensics-qa/schemas/task_request.schema.json` & `task_response.schema.json`.
5. `agensi/subagents/om-visual-forensics-qa/RECONCILIATION.md` (status branch PR #53, #56, #57, #58).

## 5. Skill Apa yang Dapat Langsung Diadaptasi
- `agensi/subagents/om-visual-forensics-qa/skills/visual-forensics-audit/SKILL.md` (sumber kanonis).
- Basis pengetahuan `knowledge/iso-14726-marine-colors.json` dan `knowledge/qa-gates-orangmesin.md` dapat langsung diadopsi ChatGPT sebagai aturan verifikasi warna fluida dan gerbang QA tanpa perlu runtime tambahan.

## 6. Script Apa yang Dapat Digunakan
- `tools/run_task.py` — CLI utama untuk menjalankan tugas JSON dan menghasilkan respons JSON + heatmap.
- `tools/visual_forensics.py` — Fungsi `compare_renders()` dan `check_iso14726_palette()` (dapat diimpor langsung di Python).
- `tools/artifact_auditor.py` — Fungsi `audit_inventory_and_provenance()` dan `audit_review_bundle()`.
- `tools/self_improvement.py` — Pencatatan *lesson learned* append-only.
- `examples/generate_synthetic_fixtures.py` — Generator fixture sintetis Shinko, Tanabe, Alfa Laval.
- `tests/test_subagent.py` — Suite `unittest` (5 kasus uji).

## 7. Tools yang Diperlukan
- **Wajib:** Python 3.10+, `Pillow`, `numpy`.
- **Opsional:** `opencv-python` (menambah metrik `edge_iou`), `jsonschema` (validasi penuh Draft 2020-12; bila tidak ada, skrip otomatis memakai fallback validator wajib-field).
- **Tanpa GPU, tanpa jaringan, tanpa API key.**

## 8. Mekanisme Pemanggilan Agen yang Benar-Benar Tersedia
1. **Langsung via Python / Code Interpreter (ChatGPT):** Unggah/akses folder paket dan jalankan:
   ```bash
   python3 agensi/subagents/om-visual-forensics-qa/tools/run_task.py \
     --task <task_request.json> \
     --output <task_response.json>
   ```
2. **Manual Handoff (Jika ChatGPT dalam mode baca-saja tanpa Code Interpreter):** ChatGPT menyusun JSON `TaskRequest`, menyerahkannya ke pengguna/Codex/Gemini/GitHub Actions untuk dieksekusi, lalu menganalisis `TaskResponse` dan `diff_heatmap_*.png` yang dikembalikan.
3. **Catatan Jujur:** Tidak ada endpoint HTTP publik atau API panggilan subagent eksternal otomatis yang di-host untuk agen ini pada versi `1.0.0`.

## 9. Cara Menerima Hasil Pekerjaan
Baca berkas JSON keluaran (`TaskResponse`):
- Cek `status` (`completed`, `completed_with_findings`, `partial`, `failed`, `blocked`).
- Periksa `test_results.checks` untuk metrik kuantitatif (`silhouette_iou`, `psnr_db`, `oem_ratio`, `hollow_pipes_watertight`).
- Verifikasi integritas bukti melalui `execution_evidence.input_hashes` dan `artifacts[].sha256`.
- Jika `partial`, ambil `execution_evidence.resume_token` dan `completed_steps` untuk melanjutkan tugas setelah input lengkap.

## 10. Cara Membagikan Kemampuannya Kepada Subagent Lain
- **Ke agen Codex / Ultra Engineering (PR #53):** Gunakan `om_master_qa` untuk menjadwalkan `tools/run_task.py` sebelum `tools/gpt-production/toolkit.py check-review`. Agen `om_qa_lookdev`, `om_qa_geometry`, dan `qa_visual_viewer` dapat langsung mengonsumsi JSON `findings` dan `diff_heatmap_*.png`.
- **Ke Gemini / Antigravity / Claude Code:** Cukup arahkan ke adapter `.agents/skills/om-visual-forensics-qa/SKILL.md` atau `.claude/skills/om-visual-forensics-qa/SKILL.md` tanpa menduplikasi skrip.

## 11. Cara Mengintegrasikan dengan Sistem Produksi Orang Mesin
1. Jangan overwrite `agensi/registri.json` sebelum PR #53, #56, #57, dan #58 direkonsiliasi; gunakan `registri-patch.json` sebagai acuan penambahan entri.
2. Sambungkan keluaran `TaskResponse` JSON sebagai artefak bukti pada pipeline review PR dan langkah worker `apps/alur-workflow/worker/hosted_worker.py` sebelum review pemilik di `/alur/`.

## 12. Batasan yang Belum Dapat Diatasi
- Tidak merender Blender/Three.js secara langsung (hanya mengaudit hasil render & metadata).
- Segmentasi siluet saat ini dikalibrasi untuk latar *Studio Gelap* (`GEMINI.md`).
- Audit ISO 14726 versi `1.0.0` berbasis palet JSON, bukan segmentasi warna langsung dari piksel 3D berbayangan PBR.
- Status QA independen masih **`UNVERIFIED_BUILDER_ONLY`** sampai auditor independen menjalankan uji ulang.
- Paket ini dibuat di cloud sandbox tanpa akses `git push` langsung ke GitHub, sehingga perlu di-commit ke branch `feat/gemini-subagent-om-visual-forensics-qa` oleh pemilik repo atau agen yang memiliki akses repo.

## 13. Bukti Pengujian
Seluruh 5 kasus uji pada `tests/test_subagent.py` lulus (`0.038s`) menggunakan fixture sintetis non-produksi:
1. **Shinko GJ 80-25 (`task_shinko_gj_80_25.json`):** `completed`, 4/4 cek lulus, `silhouette_iou = 1.0`, `psnr_db = 48.67`, ISO 14726 lulus, 1/1 pipa berongga *watertight*, diff heatmap PNG ber-SHA-256 terbuat.
2. **Tanabe H-74 (`task_tanabe_h74_negative.json`):** `completed_with_findings`, 4/4 kegagalan sengaja terdeteksi akurat (`VISUAL_DRIFT_DETECTED`, `ISO14726_VIOLATION` pada oli ungu `#9C27B0`, `INVENTORY_PROVENANCE_ERROR` pipa non-watertight & OEM tanpa `source_ref`, dan `QA_GATE_VIOLATION` self-review + peringatan `cpu-fallback`).
3. **Alfa Laval MAB 206S-24 (`task_alfa_laval_mab206s_partial.json`):** Tahap 1 mengembalikan `partial` dengan `resume_token`; Tahap 2 (`mode: "resume"`) melengkapi kamera kandidat dan berakhir `completed`.
4. **Self-improvement (`test_self_improvement_append_only`):** Pencatatan `LSN-0001` append-only terverifikasi.
5. **Integritas Manifest (`test_manifest_and_reconciliation_integrity`):** Klasifikasi kapabilitas terverifikasi.

Detail metrik & hash lengkap tersimpan pada `qa/verification_report.json` dan `examples/outputs/`.

## 14. Rekomendasi Pengembangan Selanjutnya
1. **Verifikasi Independen:** Minta ChatGPT/Claude Code/Codex menjalankan `tests/test_subagent.py` dan audit nyata terhadap 7 kamera PR #58 untuk menaikkan status menjadi `VERIFIED_INDEPENDENT`.
2. **Pembungkus MCP & GitHub Actions:** Tambahkan workflow CI (template ada di `INTEGRATION.md`) dan wrapper MCP `stdio` untuk pemanggilan native di Antigravity/Claude Code.
3. **Masker Per-Komponen (Render ID Pass):** Integrasikan *Cryptomatte/ID pass* dari pipeline Blender PR #57 agar audit warna ISO 14726 dapat memeriksa piksel render 3D langsung per pipa.
4. **Koneksi Worker Alur:** Tambahkan pemanggilan `run_task.py` pada `apps/alur-workflow/worker/hosted_worker.py` untuk mengunggah ringkasan `TaskResponse` dan heatmap ke kartu review Alur.
