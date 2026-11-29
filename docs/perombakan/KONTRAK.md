# Kontrak perombakan — implementasi dan target lanjutan

Bagian berikut membedakan kontrak kode yang sudah tersedia dengan rancangan umum. Nama konseptual seperti `WorkflowDefinition`, `Run`, dan lifecycle template umum di bawah bukan API ekspor yang boleh diasumsikan ada. API mesin aktif tetap mengikuti [runtime R06](../../produksi/yanmar-6aym-wet-r06/runtime/README.md).

## Kontrak yang sudah diimplementasikan

| Area | Sumber dan kontrak aktual |
|---|---|
| Graf/UI | `features/workflow/flow.ts` menyimpan `Graph`; `canvas.tsx` memakai React Flow. Preferensi tampilan dan viewport disimpan terpisah dari graf. |
| Pengiriman produksi | `FlowProduce.tsx` dan formulir panel `MachineStudio.tsx` (mesin baru maupun revisi katalog) mengirim `flow_brief.version:2` dengan `workflow:{version:1,run_id,document,sha256}`. `document` berisi graf lengkap dan input; hash dihitung atas dokumen UTF-8 persis, bukan hasil serialisasi ulang JSONB. |
| Attempt persisten | `hosted_worker.py` menyediakan operasi `execution`, `node-start`, `node-finish`; RPC menyimpan input/output/error dan status `running/succeeded/failed/skipped`, memeriksa dependensi, attempt dan lease. Detail signature ada di [panduan worker](../../apps/alur-workflow/worker/README.md). |
| Executor | `workflow_runner.py ready` memilih node siap; `builtin` menjalankan trigger/kondisi/gather; `yanmar-build` menghasilkan kandidat baru dengan receipt/hash. Node agen/konektor memerlukan executor nyata. Ini bukan daemon atau scheduler paralel otomatis. |
| Artefak | `agensi/artefak/registry.json`, `scripts/artifact-package.mjs` dan `scripts/build-artifacts.mjs` menerbitkan versi sumber/preview terverifikasi. UI `features/artifacts/` memuat versi, handoff manual dan riwayat sesi. [Panduan lengkap](../../agensi/artefak/README.md). |
| Template mesin | `OrangMesinTemplates.mount` pada `dist/assets/machine-templates.js` menerima adapter/capabilities; pergantian preset menjaga kanvas/sesi. Jangan menggantinya dengan signature lifecycle rancangan di bawah. |
| Template Alur | `WorkspaceAppearance.tsx` menyediakan `dark/light/technical`; `canvas-viewport.ts` menyimpan pan/zoom per graf. Pergantian tema tidak mengantrekan job. |

Migrasi [eksekusi node](../../supabase/migrations/20261129103845_alur_workflow_execution.sql) dan [snapshot revisi katalog](../../supabase/migrations/20261129105548_alur_revision_workflow_snapshot.sql) telah diterapkan; retryability dan batas akses RPC diperiksa. Host worker belum disediakan pemilik; integrasi dan panduan setup tidak berarti worker aktif 24 jam atau model baru selesai diproduksi. Sesi v1 tetap didukung. QA browser menggunakan layanan fixture, sedangkan QA runtime model memiliki cakupan terpisah.

## Target kontrak umum

Ketentuan di bawah adalah arah pengembangan dan gerbang penerimaan. Field/provider/status tambahan hanya boleh diklaim aktif apabila ada implementasi dan pengujiannya; khususnya belum ada executor otomatis universal atau status `waiting_review` per node pada kontrak attempt sekarang.

## Graf dan eksekusi

- `WorkflowDefinition`: ID stabil, versi schema, revision, node ID/jenis/config/versi executor, port input/output, edges, dan aturan cabang. Referensi kredensial tidak menyertakan secret.
- `Run`: run ID, snapshot graf immutable beserta hash, commit sumber, pemicu, pemilik, waktu dan status. Mengedit graf tidak mengubah pekerjaan yang sudah berjalan.
- `NodeAttempt`: run ID + node ID + attempt ID, input terikat versi/hash, worker/provider, status, lease, log, output artefak dan error. Status `queued/running/succeeded/failed/skipped/waiting_review` berasal dari pekerjaan sebenarnya.
- Setiap jenis node mendeklarasikan schema input/output, capabilities, timeout dan kebijakan retry. Output besar berupa referensi artefak, bukan string besar di state React.
- Terapkan dependency/join dari graf. Beberapa worker hanya disebut paralel ketika memang dijadwalkan paralel. Hasil node selesai dipakai ulang saat resume jika input/kontrak tetap cocok.
- Perpanjang lease, heartbeat dan idempotency yang sudah ada pada produksi mesin; jangan menggantinya dengan antrean browser. Retry mempunyai identitas efek samping stabil; worker kedaluwarsa tidak boleh menerbitkan hasil.
- Pemilihan GPT/Claude/Gemini berarti pilihan executor yang terverifikasi tersedia. Nama model, profil agen dan node yang tampil bukan bukti agent sudah aktif. Handoff manual dicatat sebagai manual.
- Simpan attempt pending/gagal, bukan hanya run berhasil. Inspector node menunjukkan input/output, instruksi yang benar-benar dikirim, log dan versi artefak.

## Artefak bersama GitHub

**Aturan mutlak pemilik:** model yang ditambahkan harus tampil interaktif langsung dalam panel **Alur → Mesin → Model & versi → Preview**. Menambahkan tautan ke workspace eksternal saja bukan penyelesaian integrasi. Sumber/aset diimpor melalui akses yang sah, dihubungkan ke versi dan manifest, kemudian dimuat melalui preview Alur yang mengikuti pemeriksaan akses. Status menunggu review dan izin katalog tetap terpisah. Model prosedural dapat digunakan dengan data dan runtime nyata; master Blender/GLB tidak boleh diklaim jika tidak tersedia.

Identitas minimum: `artifactId`, `machineId`, versi, parent version, jenis artefak, run/node/attempt asal jika ada, repo, commit, path manifest, daftar aset SHA-256/ukuran, runtime/template compatibility, bukti QA, pembuat dan catatan serah terima. Impor model historis boleh tidak memiliki run asal; tandai `imported-baseline`, jangan membuat riwayat eksekusi rekaan.

Commit yang menunjuk manifest dicatat oleh indeks luar/hasil run setelah commit tercipta. Jangan membuat lingkaran hash dengan menulis SHA commit ke berkas yang menjadi bagian dari commit itu sendiri. Model, runtime dan template mempunyai versi terpisah; pemolesan runtime tidak harus mengganti ID geometri.

Manifest harus menghubungkan:

| Kelompok | Isi |
|---|---|
| Model | GLB, master Blender/CAD, inventaris/BOM dan datum/data model |
| Runtime | Loader, mekanisme, animasi, aliran, pembakaran dan audio |
| UI | Template, kontrol, panel dan label |
| Produksi | Generator, parameter, toolchain dan perintah build |
| Bukti | Referensi dengan locator, laporan spesialis, QA dan temuan terbuka |
| Handoff | Tujuan revisi, base commit/hash, file yang boleh berubah, perintah verifikasi, hasil serta sisa pekerjaan |

Berkas besar boleh di Git LFS atau aset GitHub Release. Resolver wajib memeriksa URL dapat diambil, ukuran dan hash binary; pointer LFS sendiri bukan model siap dimuat. Manifest membedakan lokasi sumber yang dapat diedit dengan URL preview yang dapat dijalankan. Preview artefak memakai deployment/package berversi; tautan privat chat atau localhost tidak mencukupi penyerahan bersama.

AI lain mengambil base commit yang sama, mengerjakan branch sementara per tugas, lalu menyerahkan PR berisi diff dan bukti. Dua AI yang mengubah bagian sama harus melakukan integrasi/QA pada hasil gabungan; keberhasilan masing-masing secara terpisah tidak membuktikan hasil merge benar.

Pisahkan tiga status: pekerjaan (`running/finished/failed`), QA (`PASS/FAIL/UNVERIFIED` beserta cakupan), dan keputusan pemilik (`pending/changes_requested/approved`). `approved` untuk review tidak otomatis mengubah katalog. Catat persetujuan katalog terhadap versi/hash tertentu di layanan berizin; nilai boolean dalam manifest publik bukan otorisasi.

## Runtime dan template mesin

Satu sesi memiliki scene, kamera, renderer, mekanisme, waktu dan audio. Adapter per mesin/keluarga mengungkap capabilities (`selection`, `exploded`, `xray`, `operation`, `flows`, dan lainnya). Mesin tanpa pembakaran tidak diberi fitur pembakaran rekaan. Runtime Yanmar bukan runtime generik untuk semua jenis mesin.

Template mendeklarasikan ID, versi, target `machine|alur`, versi kontrak yang diterima, capabilities wajib/opsional, dan entry point. Target lifecycle:

```text
mount({controlsHost, session, preferences}) -> unmount()
```

Host kanvas dan sesi tetap hidup ketika kontrol UI dilepas/pasang. Template memakai commands/events/read-only state; tidak memutasi Three.js lewat `engine.workspace` sebagai kontrak umum. `unmount()` melepas listener/DOM UI saja; tidak menghentikan simulasi, membuang model, atau membuat renderer/audio kedua. Kapabilitas yang tidak tersedia ditampilkan dengan penjelasan atau disembunyikan sesuai konteks.

State mesin yang dipertahankan: mode, kamera/target orbit, komponen/rakitan terpilih, isolasi, spread, X-ray/potongan, flow/fokus, waktu/fase operasi, running/paused, mute/volume. Snapshot/restore berversi digunakan untuk reload/pemulihan, bukan alasan membuat ulang sesi pada setiap swap. Aktivasi audio tetap mengikuti tindakan pengguna dan aturan browser.

Template tidak mengubah geometri/material asli di file. Efek tampilan sementara dipulihkan lewat runtime. Hash GLB/BOM dan ID komponen harus tetap sama untuk perubahan UI saja.

## Template Alur

Store graph, draft, revision/dirty, run, pilihan node, viewport pan/zoom, panel Artefak, isian belum dikirim dan riwayat berada di luar template. Pilihan tema disimpan sebagai preferensi UI tersendiri. Pergantian template tidak mengeksekusi ulang workflow, mengantrekan job, mengubah model AI atau menghilangkan form.

Shell utama tetap dua produk: OrangMesin dan Alur. Kanvas, riwayat eksekusi, konfigurasi node, Artefak dan pengaturan terkait adalah bagian Alur. Jangan membuat aplikasi terpisah untuk setiap agen/provider.

## Gerbang penerimaan

1. Sumber/master/generator bisa diambil AI lain dari commit yang disebut; paket tidak hanya berisi README yang mengklaim ada model.
2. Satu perubahan instruksi node mencapai attempt worker yang benar. Status graf terikat run ID, bukan sesi mesin terbaru secara global.
3. Putus/lanjut worker, double delivery dan lease kedaluwarsa tidak menghasilkan publikasi ganda. Graf yang diedit tidak mengubah run aktif.
4. Hash aset salah, aset hilang, atau pointer LFS yang belum terhidrasi menolak label siap preview/review.
5. Swap template saat mesin jalan, pause, terurai, X-ray, komponen dipilih, dan audio aktif mempertahankan state serta satu loop render/audio. Swap Alur mempertahankan graph/draft/run dan viewport.
6. QA membandingkan desktop dan viewport HP tegak/mendatar; uji keyboard, listener bersih, fallback WebGL/aset, dan kompatibilitas tiap mesin. Catat bahwa emulasi bukan HP fisik.
7. Preview premium tetap melewati pemeriksaan akses. Jalur pengiriman aset harus cocok dengan sandbox/CSP; jangan membuka bucket atau menyalin aset premium ke `dist` demi membuat loader bekerja.
8. Kandidat revisi tidak menimpa baseline dan tidak masuk katalog sampai persetujuan pemilik untuk versi tersebut tercatat.
