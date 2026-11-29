# Audit fondasi dan branch — 29 November 2026

Audit read-only kode dilakukan pada `feat/alur-studio-profesional` commit `6aa1762fd19506fc670fdb0ec5ca79403cb6e2a8`. Semua remote heads diambil ulang dan SHA lokal dicocokkan dengan GitHub API. Branch produksi menurut dokumentasi repo adalah `cloudflare-store` pada `da0b1e874b7c32a91c9f9e29f2bb8314b34f4146`; pengaturan branch default GitHub masih `main` pada `9c760f8138bbafb530322453d7b6818c62370272`. Konfigurasi dashboard Cloudflare tidak diubah/diaudit langsung.

Metode: GitHub branches/PR API, `git rev-list --left-right --count`, `git merge-base --is-ancestor`, `git cherry`, pemeriksaan tree/sumber, serta simulasi `git merge-tree --write-tree` tanpa mengubah index/worktree. Dua agen meninjau eksekusi Alur dan pemisahan runtime/UI secara independen. Tidak ada login produksi, order mesin, render Blender atau perubahan database dalam audit ini.

## Temuan yang menentukan urutan pekerjaan

1. **Dua pusat versi.** `main` adalah ancestor 98 commit di belakang produksi. AI yang meng-clone branch default dapat mengambil situs dan instruksi lama. Gunakan `cloudflare-store` sebagai jalur integrasi saat ini; setelah konsolidasi dan verifikasi deploy, selaraskan default GitHub ke jalur itu. Rename menjadi `main` tidak diperlukan untuk merapikan repo; jika kelak dipilih, migrasikan konfigurasi CI/deploy/webhook serentak.
2. **Branch selesai menumpuk.** Dari 49 branch, 34 non-utama tanpa PR terbuka merupakan ancestor produksi; 2 lainnya memiliki patch setara dan PR merged. Keduanya adalah kategori kandidat, bukan izin menghapus tanpa pemeriksaan ref terakhir. Ada 6 branch PR terbuka, 5 branch unik yang ditahan, serta `main` dan `cloudflare-store`.
3. **PR #43 bertumpu pada #42.** #42 membawa paket Yanmar + pemisahan repo; #43 membawa UI Alur. `merge-tree` produksi terhadap #42 melaporkan konflik `apps/alur-workflow/src/App.tsx`. Produksi menambahkan `PreviewStudio.tsx` pada `da0b1e8`; #42 memindahkan MachineStudio ke `features/machines`. Konflik harus diselesaikan dengan mempertahankan fungsi kedua sisi, bukan memilih seluruh versi lama/baru.
4. **Preview produksi belum Artefak bersama.** `PreviewStudio.tsx` di commit produksi menyediakan iframe sesi serta preset `127.0.0.1:8766`, dan menerima URL penyedia chat tertentu. Itu tidak menyediakan indeks aset GitHub, versi dasar, hash hasil, atau serah terima lintas AI. Preset lokal juga menunjuk komputer pengunjung, bukan otomatis server pemodel. Kode baru ini harus diintegrasikan menjadi fitur Artefak di Alur.
5. **Graf belum menjadi rencana produksi 3D.** Executor `apps/alur-workflow/src/features/workflow/flow.ts` memang menjalankan DAG formulir/transform/kondisi/gather. Node `agent` membuat teks tugas; bukan pemanggilan model per node. Pada `App.tsx` dan `ProductionLink.tsx`, dua template produksi utama memakai `ProduceForm` yang meneruskan merek/model/opsi, bukan snapshot graf. `FlowProduce.tsx`/`production-brief.ts` pada jalur lain mengirim brief, tetap bukan edges/config/revisi graf lengkap. Produksi lalu mengikuti koordinator sepuluh peran.
6. **Status dan riwayat belum cukup untuk eksekusi seperti n8n.** `ProductionLink.tsx` memilih sesi mesin terbaru non-revisi atau pilihan manual; `production-status.ts` memetakan peran ke ID node tertentu. Badge belum terikat run/attempt graf. `functions/api/flows.ts` menyimpan hasil akhir, bukan attempt pending/gagal yang durable. Lease/heartbeat/checkpoint di `apps/alur-workflow/supabase/machine-sessions.sql` dan worker adalah fondasi yang dapat dipakai ulang.
7. **Yanmar terpisah tetapi belum live template swap.** Dua UI memakai model/runtime yang sama. `ui-workspace/studio.js` masih mengakses mutable `engine.workspace`; UI ringkas membuat sesi sendiri. `engine-session.js` belum punya restore lengkap dan snapshot tidak mencakup seluruh state kamera, spread, potongan/isolasi, serta volume. Menukar halaman tidak sama dengan mempertahankan sesi.
8. **Mesin lain memerlukan adapter.** Runtime Yanmar memuat ID/sumbu/enam silinder dan parameter khusus. Shinko masih memakai HTML monolitik, objek `__pp`, dan adapter DOM pada `dist/assets/studio.js`. Sumber tiga viewer premium tidak ada di checkout aktif; jalur premium memakai entitlement, iframe sandbox dan CSP terbatas. Jangan memindahkan loader Yanmar ke semua mesin dengan sekadar mengganti manifest.
9. **Hatlapa belum paket lengkap di branch remote.** Tree `feat/hatlapa-v150-r01` berisi 22 file paket berupa dokumentasi/manifest/runtime/UI. GLB, inventory, vendor, master, generator dan tes yang disebut README tidak ada di tree tersebut. Ini bukan bukti file tidak ada di tempat lain; repo belum menyediakan paket lengkap untuk AI berikutnya. Tidak boleh diberi status artefak siap dimuat hanya dari README.
10. **CI hijau bukan QA geometri.** Verifier repo dapat memeriksa OID pointer LFS tanpa binary; CI sekarang menjalankan tes/build, bukan Blender/render. Status review produksi mensyaratkan checkpoint peran dan URL, tetapi SQL tidak membuktikan hash GLB, enam render, atau independensi pemeriksa. Pertahankan status QA dan keputusan katalog terpisah.

## Urutan konsolidasi konkret

| Branch/PR | Tindakan berikutnya | Gerbang sebelum selesai |
|---|---|---|
| `cloudflare-store` | Pertahankan sebagai basis integrasi dan website saat ini | Verifikasi konfigurasi hosting sebelum mengubah default/target deploy |
| `main` | Tahan sebagai sumber sejarah; jangan dipakai AI sebagai kode aktif secara otomatis | Simpan ref sejarah bila default dipindah; tidak force-push |
| #42 `feat/yanmar-r06-paket-terpisah` | Integrasikan Preview baru, selesaikan konflik App dan import yang berpindah | Checker repo/checksum R06, tes aplikasi/akses/job, build dan review diff |
| #43 `feat/alur-studio-profesional` | Bawa hasil integrasi #42; gunakan sebagai pekerjaan Alur yang sedang aktif, tanpa menambah branch paralel untuk audit | Hapus ketergantungan stacked setelah #42 masuk; uji navigasi/URL/draf/riwayat; kanvas dan Artefak menjadi arah berikut |
| #41 `gemini/efek-poles-01` | Review efek terpisah dari integrasi struktur | Bukti sebelum–sesudah desktop/HP serta kompatibilitas rute/API runtime; tidak merge karena nama Gemini saja |
| `feat/hatlapa-v150-r01` | Pertahankan, cari dan unggah sumber/binary yang dirujuk | Paket dapat dibangun/dimuat dan hash dapat diverifikasi; belum ada PR terbuka pada snapshot |
| #1, #3, #4 | Bandingkan perubahan yang masih bernilai dengan produksi; catat penggantinya bila sudah superseded | Jangan merge utuh kode lama ke produk baru; tutup PR hanya setelah keputusan diff tercatat |
| Lima branch unik tanpa PR terbuka | Periksa diff/merge lama; tiga mempunyai PR merged tetapi tidak ancestor/patch-identical | Status PR merged saja tidak cukup membuktikan seluruh tip branch telah tercakup |
| 36 kandidat pembersihan | Re-fetch, pastikan SHA sama, PR tertutup, tidak ada pekerjaan/provider aktif; simpan daftar SHA dan ref arsip untuk tip non-ancestor | Hapus hanya branch yang lolos pemeriksaan; jangan menghapus worktree/draf lokal |

Target kebiasaan baru: satu branch utama; branch sementara bernama menurut pekerjaan seperti `feat/alur-artifacts` atau `fix/yanmar-flow`, bukan identitas AI. Satu tugas/PR memakai branch yang sama meski berpindah AI. Model/version disimpan dalam paket dan manifest, bukan branch permanen per mesin. Aktifkan kebijakan penghapusan branch setelah merge ketika jalur utama sudah diselaraskan. Aturan tersebut belum mengubah pengaturan GitHub pada tahap audit.

## Sumber yang dipakai

- [Peta repo saat ini](../REPOSITORY.md), [operasional](../operations/README.md), [registri model](../../produksi/REGISTRY.json).
- [Kode workflow](../../apps/alur-workflow/src/features/workflow/flow.ts), [handoff produksi](../../apps/alur-workflow/src/features/machines/ProductionLink.tsx), [runtime Yanmar](../../produksi/yanmar-6aym-wet-r06/runtime/README.md).
- [Preview pada commit produksi](https://github.com/ryzgaming/PelautJagoMesin/blob/da0b1e874b7c32a91c9f9e29f2bb8314b34f4146/apps/alur-workflow/src/PreviewStudio.tsx).
- [Tree Hatlapa yang diperiksa](https://github.com/ryzgaming/PelautJagoMesin/tree/c074608f877972dc4fb3ff88803449663461b210/produksi/hatlapa-v150-r01).
- [Snapshot 49 branch](branch-snapshot.json). Tabel berikut dihasilkan dari snapshot yang sama; angka bukan hasil audit runtime.

## Inventaris seluruh branch

`Belakang/depan` adalah jumlah commit terhadap produksi pada snapshot. `Patch setara` tetap bukan ancestry. SHA pendek di tabel memiliki SHA penuh pada snapshot JSON.

| Branch | SHA | Belakang/depan | Kategori | PR |
|---|---|---:|---|---|
| `chatgpt/admin-owner-access` | `19d8f45` | 96/5 | Commit unik — periksa | [#2](https://github.com/ryzgaming/PelautJagoMesin/pull/2) MERGED |
| `chatgpt/alur-integrasi-situs` | `2231e4a` | 94/0 | Kandidat bersih — ancestor | [#5](https://github.com/ryzgaming/PelautJagoMesin/pull/5) MERGED |
| `chatgpt/alur-workflow` | `bbfd9c3` | 98/3 | PR terbuka — tahan | [#4](https://github.com/ryzgaming/PelautJagoMesin/pull/4) OPEN |
| `chatgpt/katalog-robot-alur` | `9c1e9bc` | 85/0 | Kandidat bersih — ancestor | [#6](https://github.com/ryzgaming/PelautJagoMesin/pull/6) MERGED |
| `chatgpt/konektor-populer-claude` | `7766432` | 80/0 | Kandidat bersih — ancestor | [#7](https://github.com/ryzgaming/PelautJagoMesin/pull/7) MERGED |
| `chatgpt/man-workspace-v4-review` | `9c760f8` | 98/0 | Kandidat bersih — ancestor | — |
| `chatgpt/man-workspace-v4-ui` | `d181410` | 95/41 | PR terbuka — tahan | [#3](https://github.com/ryzgaming/PelautJagoMesin/pull/3) OPEN |
| `chatgpt/orangmesin-v3-frontend` | `bc297b6` | 98/1 | PR terbuka — tahan | [#1](https://github.com/ryzgaming/PelautJagoMesin/pull/1) OPEN |
| `claude/agent-penghimpun-word` | `0af3f91` | 31/1 | Commit unik — periksa | — |
| `claude/template-tim-produksi` | `ddca8fd` | 25/0 | Kandidat bersih — ancestor | [#30](https://github.com/ryzgaming/PelautJagoMesin/pull/30) MERGED |
| `cloudflare-store` | `da0b1e8` | 0/0 | Peran utama/lama | — |
| `feat/agen-visual-mesin` | `33b9b70` | 19/0 | Kandidat bersih — ancestor | [#33](https://github.com/ryzgaming/PelautJagoMesin/pull/33) MERGED |
| `feat/agent-mesin` | `15d5ade` | 28/0 | Kandidat bersih — ancestor | [#29](https://github.com/ryzgaming/PelautJagoMesin/pull/29) MERGED |
| `feat/agent-produksi` | `ca6c302` | 35/1 | Kandidat bersih — patch setara | [#26](https://github.com/ryzgaming/PelautJagoMesin/pull/26) MERGED |
| `feat/agent-prompt-router` | `2e8d2ac` | 48/0 | Kandidat bersih — ancestor | [#18](https://github.com/ryzgaming/PelautJagoMesin/pull/18) MERGED |
| `feat/aktivitas-langsung` | `1585064` | 52/0 | Kandidat bersih — ancestor | [#16](https://github.com/ryzgaming/PelautJagoMesin/pull/16) MERGED |
| `feat/alur-gpt-models` | `a0d50e8` | 23/0 | Kandidat bersih — ancestor | [#31](https://github.com/ryzgaming/PelautJagoMesin/pull/31) MERGED |
| `feat/alur-studio-profesional` | `6aa1762` | 1/8 | PR terbuka — tahan | [#43](https://github.com/ryzgaming/PelautJagoMesin/pull/43) OPEN |
| `feat/bagan-produksi` | `be73141` | 37/1 | Kandidat bersih — patch setara | [#24](https://github.com/ryzgaming/PelautJagoMesin/pull/24) MERGED |
| `feat/batas-langkah` | `daca222` | 34/2 | Commit unik — periksa | [#27](https://github.com/ryzgaming/PelautJagoMesin/pull/27) MERGED |
| `feat/beranda-dashboard` | `2e3f5ed` | 56/0 | Kandidat bersih — ancestor | [#14](https://github.com/ryzgaming/PelautJagoMesin/pull/14) MERGED |
| `feat/claude-utama-codex-cadangan` | `218b53f` | 60/0 | Kandidat bersih — ancestor | [#12](https://github.com/ryzgaming/PelautJagoMesin/pull/12) MERGED |
| `feat/efek-pembakaran-gemini` | `c65f562` | 4/0 | Kandidat bersih — ancestor | [#39](https://github.com/ryzgaming/PelautJagoMesin/pull/39) MERGED |
| `feat/gpt-production-toolkit` | `e7802c2` | 21/0 | Kandidat bersih — ancestor | [#32](https://github.com/ryzgaming/PelautJagoMesin/pull/32) MERGED |
| `feat/hapus-sesi-mesin` | `df56add` | 67/0 | Kandidat bersih — ancestor | [#10](https://github.com/ryzgaming/PelautJagoMesin/pull/10) MERGED |
| `feat/hatlapa-v150-r01` | `c074608` | 1/2 | Commit unik — periksa | — |
| `feat/hrd-agent-baru` | `5ca8c13` | 44/0 | Kandidat bersih — ancestor | [#20](https://github.com/ryzgaming/PelautJagoMesin/pull/20) MERGED |
| `feat/organisasi-57-agen` | `8f32885` | 69/0 | Kandidat bersih — ancestor | [#8](https://github.com/ryzgaming/PelautJagoMesin/pull/8) MERGED |
| `feat/pekerja-claude-codex` | `b941e2a` | 62/0 | Kandidat bersih — ancestor | [#11](https://github.com/ryzgaming/PelautJagoMesin/pull/11) MERGED |
| `feat/pengaturan-alur` | `16d486d` | 58/0 | Kandidat bersih — ancestor | [#13](https://github.com/ryzgaming/PelautJagoMesin/pull/13) MERGED |
| `feat/penghimpun-agen-produksi` | `ca77d4a` | 30/0 | Kandidat bersih — ancestor | [#28](https://github.com/ryzgaming/PelautJagoMesin/pull/28) MERGED |
| `feat/produksi-ke-agen-mesin` | `808be53` | 67/0 | Kandidat bersih — ancestor | [#9](https://github.com/ryzgaming/PelautJagoMesin/pull/9) MERGED |
| `feat/sisa-token` | `0077c1b` | 54/0 | Kandidat bersih — ancestor | [#15](https://github.com/ryzgaming/PelautJagoMesin/pull/15) MERGED |
| `feat/skill-animasi` | `a97ea45` | 6/0 | Kandidat bersih — ancestor | [#38](https://github.com/ryzgaming/PelautJagoMesin/pull/38) MERGED |
| `feat/spesialis-efek-visual` | `40d2a25` | 2/0 | Kandidat bersih — ancestor | [#40](https://github.com/ryzgaming/PelautJagoMesin/pull/40) MERGED |
| `feat/spesialis-jalur-fluida` | `a2411ef` | 13/0 | Kandidat bersih — ancestor | [#35](https://github.com/ryzgaming/PelautJagoMesin/pull/35) MERGED |
| `feat/spesialis-kinematika` | `244e4ad` | 9/0 | Kandidat bersih — ancestor | [#37](https://github.com/ryzgaming/PelautJagoMesin/pull/37) MERGED |
| `feat/spesialis-rakitan-mesin` | `e07c6d8` | 15/0 | Kandidat bersih — ancestor | [#34](https://github.com/ryzgaming/PelautJagoMesin/pull/34) MERGED |
| `feat/yanmar-r06-paket-terpisah` | `7fb39c0` | 1/4 | PR terbuka — tahan | [#42](https://github.com/ryzgaming/PelautJagoMesin/pull/42) OPEN |
| `fix/bagan-produksi-review` | `6676c66` | 36/2 | Commit unik — periksa | [#25](https://github.com/ryzgaming/PelautJagoMesin/pull/25) MERGED |
| `fix/bagan-zoom-roda-mouse` | `72534a6` | 50/0 | Kandidat bersih — ancestor | [#17](https://github.com/ryzgaming/PelautJagoMesin/pull/17) MERGED |
| `fix/hrd-otomatis` | `28d282d` | 42/0 | Kandidat bersih — ancestor | [#21](https://github.com/ryzgaming/PelautJagoMesin/pull/21) MERGED |
| `fix/jalur-jaga-rumah` | `d956670` | 11/0 | Kandidat bersih — ancestor | [#36](https://github.com/ryzgaming/PelautJagoMesin/pull/36) MERGED |
| `fix/prompt-besar` | `d3678cd` | 46/0 | Kandidat bersih — ancestor | [#19](https://github.com/ryzgaming/PelautJagoMesin/pull/19) MERGED |
| `fix/review-uji` | `b5dac9a` | 38/0 | Kandidat bersih — ancestor | [#23](https://github.com/ryzgaming/PelautJagoMesin/pull/23) MERGED |
| `fix/tanabe-h74-component-fit` | `9c760f8` | 98/0 | Kandidat bersih — ancestor | — |
| `fix/tugas-tak-terbaca` | `23d0ee4` | 40/0 | Kandidat bersih — ancestor | [#22](https://github.com/ryzgaming/PelautJagoMesin/pull/22) MERGED |
| `gemini/efek-poles-01` | `a9d6e27` | 1/2 | PR terbuka — tahan | [#41](https://github.com/ryzgaming/PelautJagoMesin/pull/41) OPEN |
| `main` | `9c760f8` | 98/0 | Peran utama/lama | — |
