# CAPABILITIES.md — Klasifikasi Kemampuan `om-visual-forensics-qa`

Kemampuan dipisahkan secara jujur menjadi tiga tingkat kematangan agar AI lain tidak salah mengira fitur rancangan sebagai fitur yang sudah diuji.

## 1. Teruji & Dapat Dieksekusi Sekarang (`verified_tested`)
| ID Kemampuan | Modul Eksekusi | Bukti Uji |
| :--- | :--- | :--- |
| `visual_silhouette_iou_and_diff` | `tools/visual_forensics.py` (`compare_renders`) | Diuji pada fixture Shinko GJ 80-25 (lulus, IoU 1.0) dan Tanabe H-74 (gagal terdeteksi, pergeseran kamera 26px + heatmap PNG). |
| `iso14726_color_compliance` | `tools/visual_forensics.py` (`check_iso14726_palette`) | Diuji pada palet air laut/tawar Shinko, oli ungu ilegal Tanabe (terdeteksi gagal), dan bahan bakar/oli Alfa Laval. |
| `artifact_provenance_and_anti_self_review` | `tools/artifact_auditor.py` | Diuji pada klaim OEM tanpa `source_ref`, pipa non-watertight, dan pelanggaran `maker_agent == auditor_agent`. |
| `structured_handoff_and_resume` | `tools/run_task.py` + `schemas/*.json` | Diuji pada alur parsial → `resume_token` → selesai pada Alfa Laval MAB 206S-24. |
| `versioned_self_improvement_logging` | `tools/self_improvement.py` | Diuji *append-only* pada `test_self_improvement_append_only`. |

## 2. Dirancang & Siap Integrasi (`designed_ready_for_integration`)
- **Adaptor Webhook Alur:** Format `TaskResponse` telah menyertakan `machine`, `artifacts` (dengan SHA-256), dan `test_results` yang siap dikonsumsi node review pada `apps/alur-workflow/worker/hosted_worker.py`.
- **Pembungkus MCP (Model Context Protocol):** `tools/run_task.py` bersifat *stateless* CLI berbasis JSON sehingga dapat dibungkus sebagai tool server MCP `stdio` tanpa mengubah logika inti.
- **GitHub Actions PR Gate:** Dapat dipicu otomatis di runner Linux standar (`ubuntu-latest`) untuk memvalidasi bundel review PR mesin.

## 3. Belum Tersedia di Lingkungan Sandbox Saat Ini (`unavailable_in_current_sandbox`)
- **Rendering Blender Headless GPU:** Sandbox ini tidak memiliki binary Blender + GPU; subagent mengaudit gambar hasil render yang diproduksi oleh pipeline Blender/Three.js eksternal.
- **Push GitHub / Login Admin Alur Langsung:** Tidak tersedia kredensial tulis GitHub maupun kredensial admin `pelautjagomesin.pages.dev/alur/`.
