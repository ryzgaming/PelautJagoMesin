# Pilot build pekerja workflow

Pada 29 November 2026, adapter `workflow_runner.py yanmar-build` benar-benar menjalankan Blender 4.3.2 di direktori kandidat `/tmp/pjm-workflow-worker-qa/candidate-r06`. Ini fixture lokal, tanpa job Supabase, tanpa host/daemon produksi dan tanpa perubahan katalog.

[Laporan terukur](report.json) mencatat 1.184 mesh, 164 rute, 78 recipe rakitan dan tujuh tahap build yang lulus. Tahap internal memerlukan 14,12 detik dan exterior 93,09 detik. Empat aset baseline tetap cocok dengan manifest. Binary internal sama dengan baseline review; binary exterior berbeda, sehingga hasil ini **belum merupakan persetujuan geometri atau animasi**.

Uji resume mengirim input beku yang sama dengan ID attempt baru. Receipt dipakai ulang dalam 0,191 detik; seluruh hash dan waktu modifikasi kedua GLB serta log tetap sama. Input beku yang diubah ditolak pada output yang sama. Tidak ada build ulang diam-diam atau penimpaan sumber.

Perintah utama yang diuji:

```sh
python3 apps/alur-workflow/worker/workflow_runner.py yanmar-build --repo /workspace/pjm-yanmar-repo --output /tmp/pjm-workflow-worker-qa/candidate-r06 < /tmp/pjm-workflow-worker-qa/attempt.json
python3 produksi/yanmar-6aym-wet-r06/tools/verify.py
```

Fixture berbentuk `{attempt_id: UUID, status: "running", fixture: true, input: {snapshot_sha256: SHA256, node: {id, kind: "custom-agent", name, message}, form: {nama, email, catatan}, predecessors: []}}`. Gunakan input hasil database untuk job sebenarnya; fixture hanya memeriksa adapter, bukan akses antrean atau provider AI. Replay mengganti `attempt_id` saja; uji penolakan mengganti `input.snapshot_sha256` juga.

Binary dan log besar tetap di direktori sementara; repo hanya menyimpan laporan ringkas. Panduan komputer/VPS: [SETUP pekerja](../../../../apps/alur-workflow/worker/SETUP.md).
