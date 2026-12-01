# Workflow QA Lintas-Platform (`om-visual-forensics-qa`)

## Alur End-to-End Produksi Orang Mesin
1. **Tahap Pembuatan (Codex / ChatGPT / Claude / Blender Pipeline):**
   - Pembuat menghasilkan render baseline vs kandidat (`PNG`), palet fluida (`palette_json`), inventaris komponen (`inventory_json`), dan metadata review (`review_bundle_json`).
2. **Tahap Handoff Tugas:**
   - Agen pembuat atau `om_master_qa` menyusun `TaskRequest` JSON sesuai `schemas/task_request.schema.json` dan memastikan `maker_agent != auditor_agent`.
3. **Tahap Eksekusi Audit (`om-visual-forensics-qa`):**
   - Menjalankan `python3 tools/run_task.py --task <req.json> --output <res.json>`.
   - Menghitung SHA-256 semua input, Silhouette IoU, PSNR, diff heatmap PNG, audit ISO 14726, audit inventaris OEM/watertight, dan anti-self-review.
4. **Tahap Keputusan & Kelanjutan:**
   - Jika `partial`: agen pengirim melengkapi kamera/berkas yang kurang lalu memanggil ulang dengan `mode: "resume"` + `resume_token`.
   - Jika `completed_with_findings`: kembalikan ke spesialis terkait (`spesialis_efek_visual`, `spesialis_jalur_fluida`, atau pemodel Three.js/Blender) untuk koreksi.
   - Jika `completed`: lampirkan `task_response.json` dan `diff_heatmap_*.png` ke PR dan `toolkit.py check-review`, lalu teruskan ke review pemilik di dashboard **Alur**.
5. **Tahap Self-Improvement (Opsional & Terkontrol):**
   - Jika terjadi pola kegagalan baru, jalankan dengan `--record-lesson` untuk mencatat entri `proposed_for_review` di `knowledge/lessons_learned.jsonl`, lalu tambahkan regression test di `tests/test_subagent.py` pada revisi PR berikutnya.
