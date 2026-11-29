# Menyiapkan pekerja Alur di komputer atau VPS

**Status:** integrasi antrean, snapshot workflow, lease, attempt node dan adapter build tersedia. Pengguna belum memilih host pekerja. Dokumen ini tidak memasang daemon, tidak menyewa VPS, tidak menjalankan order produksi, dan tidak menganggap Codex/Claude/Gemini sedang aktif.

Alur/Cloudflare menyediakan antarmuka dan antrean; pekerjaan Blender dijalankan di komputer yang memiliki alatnya. Helper Python dalam folder ini adalah alat bagi koordinator, bukan server AI yang terus bekerja sendiri. Node AI membutuhkan akun/alat/provider yang dipasang dan diizinkan pada host pilihan. Model/provider yang tidak tersedia tidak boleh diam-diam diganti.

## Persiapan komputer

Untuk uji awal, gunakan komputer Linux sendiri atau lingkungan kerja AI yang sudah ada. VPS baru tidak diperlukan untuk membaca repo atau mereview artefak. Sediakan:

- Git dan Git LFS untuk sumber serta binary master/GLB.
- Python 3.11+; pilot repo diuji pada Python 3.12.14.
- Blender 4.3.2 dengan executable `blender` pada `PATH`. Build geometri dapat berjalan headless tanpa display; pengujian viewer tetap membutuhkan browser/WebGL.
- Node.js 22+ dan npm bila akan menjalankan tes aplikasi, build viewer atau publikasi artefak.
- Ruang disk untuk checkout, aset LFS, kandidat build dan log. Audit ukuran dengan `du -sh` sebelum produksi; arsip referensi/QA jauh lebih besar daripada dua GLB saja.
- Akses GitHub untuk mengambil repo dan membuka PR; akses tulis hanya diperlukan ketika menyerahkan kandidat.
- Untuk mengambil antrean cloud: koordinator dengan connector SQL tepercaya yang terhubung ke project Supabase proyek, serta binding UUID pemilik/admin yang sudah diverifikasi. GitHub login saja tidak memberi akses antrean.

Jangan memasukkan secret/service-role key ke HTML, bundle Alur, manifest model, file artefak atau Git. Fungsi klaim/node mutasi tidak dibuka untuk browser atau role `authenticated`/`service_role`; gunakan jalur connector tepercaya yang ditetapkan proyek. Jangan melonggarkan grant database agar sebuah skrip biasa dapat mengklaim pekerjaan.

## Ambil sumber dan verifikasi alat

Periksa branch/commit yang dipakai pada README proyek. Jalur produksi kanonis saat ini `cloudflare-store`; bila sedang mereview kandidat, checkout commit kandidat yang disebut pada artefaknya.

```sh
git clone --branch cloudflare-store https://github.com/ryzgaming/PelautJagoMesin.git
cd PelautJagoMesin
git lfs install --local
git lfs pull --include="produksi/yanmar-6aym-wet-r06/model/**,produksi/yanmar-6aym-wet-r06/agensi/produksi/source/**"
git rev-parse HEAD
python3 --version
blender --version
node --version
```

Baca `AGENTS.md`, [instruksi adopsi](../../../agensi/ADOPSI-AI.md) dan [runbook pekerja](README.md). Aset LFS harus benar-benar terunduh; teks yang dimulai `version https://git-lfs.github.com/spec/v1` bukan GLB/Blender yang siap dipakai.

```sh
python3 produksi/yanmar-6aym-wet-r06/tools/verify.py
python3 -m unittest discover -s apps/alur-workflow/worker
python3 apps/alur-workflow/worker/hosted_worker.py rpc-spec
```

Untuk mengecek integrasi aplikasi:

```sh
npm ci
npm run check:repo
npm run test --workspace alur-workflow
```

Jika checksum gagal, periksa commit, kelengkapan unduhan LFS, dan manifest yang dirujuk; jangan mengganti hash agar tes hijau. Jika Blender tidak ditemukan, pasang versi yang sesuai pada host atau tambahkan direktori executable ke `PATH` sebelum memulai build.

## Uji lokal tanpa menyentuh antrean

Cara paling sederhana memeriksa toolchain Yanmar:

```sh
python3 produksi/yanmar-6aym-wet-r06/agensi/produksi/tools/build.py --target all --output /tmp/pjm-yanmar-candidate-01
```

Pilih folder baru untuk setiap build. Perintah ini membuat ulang kandidat dari sumber R06; tidak mengganti GLB review atau memasukkan model ke katalog. Laporan berada di folder output `result.json`, dengan log per tahap. Hasil build belum mendapat persetujuan geometri; pemeriksaan render/sumber dan QA independen tetap diperlukan.

Untuk uji adapter node dan receipt, gunakan fixture lokal yang jelas bertanda fixture sebagaimana [bukti pilot](../../../docs/alur/qa/workflow-worker/README.md). Fixture bukan bukti bahwa antrean cloud atau provider AI sudah berjalan.

## Hubungkan koordinator ke antrean cloud

Sebelum menerima order, operator host mengonfigurasi project Supabase dan binding admin di penyimpanan privat lingkungan/connector. Verifikasi project terhadap konfigurasi proyek dan UUID terhadap pemilik tepercaya; jangan mengambil admin pertama yang ditemukan. Instalasi tabel/fungsi dilakukan melalui migrasi yang dikelola proyek, bukan pada setiap tick pekerja.

1. Jalankan koordinator Codex/Claude atau integrasi AI lain yang benar-benar mendukung alat yang dibutuhkan. Ia membaca [README worker](README.md), membuat token claim acak dalam memori privat, lalu memakai helper `sql claim_as` dan connector SQL tepercaya. Hasil `null` berarti tidak ada pekerjaan yang dapat diambil.
2. Ambil `history`, cocokkan owner/session/machine, baca seluruh bagian brief, lalu jalankan `prepare` sesuai runbook. Semua JSON claim/context berizin privat dan berada di luar checkout.
3. Untuk brief v2, baca `execution`. Salin objek hasil terverifikasi (tanpa token) ke berkas kerja privat. Contoh pemakaian helper:

   ```sh
   python3 apps/alur-workflow/worker/workflow_runner.py ready < /path/private/execution.json
   ```

4. Koordinator memilih node siap, membuat UUID attempt dan memanggil `sql node-start` melalui connector. Gunakan input yang dikembalikan database. Node berstatus `skipped` tidak dikerjakan; node selesai tidak diulang. Node berjalan dengan `retryable: true` dapat diambil ulang setelah lease lama putus.
5. Untuk trigger/kondisi/gather deterministik:

   ```sh
   python3 apps/alur-workflow/worker/workflow_runner.py builtin < /path/private/claimed-node.json > /path/private/node-output.json
   ```

   Untuk node yang memang ditugaskan membangun kandidat Yanmar R06:

   ```sh
   python3 apps/alur-workflow/worker/workflow_runner.py yanmar-build --repo /path/PelautJagoMesin --output /path/private/candidate-r06-01 < /path/private/claimed-node.json > /path/private/node-output.json
   ```

   Ganti placeholder path dengan lokasi nyata. Adapter Yanmar tidak berlaku bagi kompresor, pompa, atau mesin lain. Node agen/konektor lainnya dijalankan oleh pekerja/provider yang ditugaskan dengan instruksi node asli. Tidak ada adapter AI universal atau daemon otomatis yang dipasang oleh perintah tersebut.
6. Panggil `sql node-finish` dengan output/error sebenarnya, lalu baca ulang `execution`. Helper SQL menerima payload lewat stdin; jangan menaruh claim token pada argumen shell, log, atau berkas repo. Contoh struktur payload dan operasi terdapat pada [runbook](README.md).
7. Perbarui heartbeat sebelum/setelah pekerjaan mahal dan paling lambat tiap lima menit. Jika lease ditolak, hentikan publikasi/penulisan. Pekerja baru mengambil alih dengan token baru; database mempertahankan node yang sudah selesai. Receipt build dapat dipakai ulang lintas attempt hanya bila input beku dan hash output tetap sama.
8. Simpan sumber, master, generator, runtime, UI dan QA di paket GitHub berversi; ikuti [panduan Artefak](../../../agensi/artefak/README.md). Setelah preview dan QA diverifikasi, kirim status review. Persetujuan katalog tetap milik pemilik.

## Bila kelak memakai VPS

Mulai dari uji lokal yang lulus dan satu job percobaan terkontrol. Tentukan provider AI, cara autentikasi connector, penyimpanan persisten untuk checkout/kandidat/receipt, batas biaya serta operatornya. Baru kemudian pasang koordinator atau scheduler yang disepakati. Menambahkan cron untuk `workflow_runner.py` saja tidak membuat pekerja antrean: skrip itu tidak login, tidak mengklaim job, tidak memperpanjang lease, dan tidak memanggil AI secara otomatis.

Konfigurasi layanan harus memakai user sistem tersendiri, secret store privat, log terbatasi dan restart yang mengikuti lease/idempotency; jangan menaruh password/token pada unit file yang ikut Git. Tidak ada host berbayar atau service background yang dibuat oleh tahap integrasi ini.

## Tanda siap menerima pekerjaan

- Commit dan binary yang dibutuhkan tersedia dan checksum cocok.
- Koordinator dapat membaca project/admin yang benar melalui koneksi berizin, tanpa secret di frontend.
- Job percobaan menunjukkan snapshot yang sama di UI dan input worker, output/attempt nyata, serta resume tanpa pengulangan hasil selesai.
- Kandidat dapat diambil AI lain lewat commit/aset GitHub; preview bukan localhost saja.
- Host/operator dan provider yang aktif diketahui. Jika belum ada, Alur tetap menjadi editor/review dan antrean menunggu pekerja; jangan menampilkan seolah produksi otomatis sudah berjalan.
