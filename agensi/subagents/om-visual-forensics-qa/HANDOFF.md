# HANDOFF.md — Protokol Serah Terima & Komunikasi Antaragen

Dokumen ini mendefinisikan kontrak standar agar **ChatGPT, Claude, Gemini, Antigravity, Codex, GitHub Actions, atau Worker Alur** dapat memberikan tugas ke `om-visual-forensics-qa` dan menerima hasilnya secara terstruktur.

## 1. Format Task (`TaskRequest`)
Mengacu penuh pada `schemas/task_request.schema.json`:
```json
{
  "task_id": "qa-shinko-gj80-25-r06-001",
  "requested_by": "chatgpt",
  "target_agent": "om-visual-forensics-qa",
  "mode": "full_audit",
  "machine": {
    "brand": "Shinko",
    "model": "GJ 80-25",
    "revision": "R06",
    "branch": "review/tiga-mesin-r06-skill-adoption"
  },
  "objective": "Audit visual R05 vs R06, kepatuhan ISO 14726, dan integritas inventaris.",
  "inputs": [
    { "id": "base_cam01", "type": "baseline_render", "path": "fixtures/shinko_r05_cam01.png", "camera_id": "cam01" },
    { "id": "cand_cam01", "type": "candidate_render", "path": "fixtures/shinko_r06_cam01.png", "camera_id": "cam01" },
    { "id": "palette", "type": "palette_json", "path": "fixtures/shinko_palette.json" },
    { "id": "inventory", "type": "inventory_json", "path": "fixtures/shinko_inventory.json" },
    { "id": "review", "type": "review_bundle_json", "path": "fixtures/shinko_review.json" }
  ],
  "constraints": ["Dilarang mengubah aset produksi."],
  "required_outputs": ["task_response.json", "diff_heatmap_cam01.png"],
  "acceptance_criteria": ["Silhouette IoU >= 0.95", "ISO 14726 pass", "No self-review"],
  "status": "pending"
}
```

## 2. Format Input & Verifikasi Hash
- Setiap elemen di `inputs` dapat menyertakan `expected_sha256` (opsional).
- `run_task.py` menghitung SHA-256 setiap berkas masukan dan mencatatnya di `execution_evidence.input_hashes`. Ketidakcocokan hash langsung memicu temuan `critical` (`INPUT_HASH_MISMATCH`).

## 3. Format Output (`TaskResponse`) & Status Pekerjaan
Mengacu penuh pada `schemas/task_response.schema.json`. Nilai `status`:
- `completed`: Semua pemeriksaan lulus tanpa temuan kritis/mayor.
- `completed_with_findings`: Eksekusi selesai, namun ditemukan pelanggaran/cacat yang harus diperbaiki.
- `partial`: Sebagian input belum tersedia (mis. kamera kandidat belum lengkap). Mengembalikan `resume_token` dan daftar `pending_steps`.
- `failed`: Input utama hilang atau tidak dapat diproses.
- `blocked`: Dihentikan karena pelanggaran kebijakan keamanan/otorisasi.

## 4. Mekanisme Melanjutkan Pekerjaan yang Terhenti (`resume`)
Ketika respons sebelumnya berstatus `partial`:
1. Salin `task_id`, `execution_evidence.resume_token`, dan `execution_evidence.completed_steps`.
2. Buat `TaskRequest` baru dengan `"mode": "resume"`, `"status": "resumed"`, tambahkan berkas masukan yang sebelumnya kurang, dan isi objek `resume_from`:
```json
"resume_from": {
  "previous_task_id": "demo-alfalaval-mab206s-step1",
  "resume_token": "<token-16-hex-dari-step1>",
  "completed_steps": ["iso14726_audit"]
}
```
3. Jalankan ulang `tools/run_task.py`. Langkah yang sudah tercatat pada `completed_steps` dilewati sehingga tidak mengulang pekerjaan yang telah lulus.

## 5. Penanganan Error & Bukti Eksekusi
- Jika skema `TaskRequest` tidak valid, CLI keluar dengan kode non-nol dan pesan validasi eksplisit.
- Setiap artefak keluaran (mis. `diff_heatmap_*.png`) wajib menyertakan `path`, `sha256`, dan `bytes` pada array `artifacts`.
- Identitas revisi mesin (`brand`, `model`, `revision`, `branch`) selalu disalin utuh ke respons untuk keterlacakan di Alur dan GitHub PR.

## 6. Manual Handoff (Jika Platform Tidak Mendukung Eksekusi Otomatis)
Jika AI pengirim tidak memiliki akses terminal/Python:
1. AI pengirim menyusun JSON `TaskRequest` di atas dan menyimpannya ke repositori atau mengirimkannya ke pengguna/worker.
2. Pengguna atau AI dengan runtime Python (Gemini sandbox, Claude Code, Codex, Antigravity, atau GitHub Actions) menjalankan `python3 tools/run_task.py --task <req.json> --output <res.json>`.
3. JSON `TaskResponse` dan gambar `diff_heatmap_*.png` diserahkan kembali ke AI pengirim untuk pengambilan keputusan revisi.
