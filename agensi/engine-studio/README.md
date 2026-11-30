# OrangMesin Engine Studio 1.0.0

Satu nama untuk perangkat yang dipakai membuat dan memperbaiki mesin OrangMesin: agen, skill, prompt, toolkit, generator, referensi, runtime/efek/audio, UI, pengujian dan riwayat yang tersedia dari Yanmar R06. Paket ini menghubungkan sumber kanonis dan mengunci identitas berkasnya; tidak membuat salinan arsip sebesar satu gigabita.

**Engine Studio adalah sistem pembuat yang dapat diperbarui. Setiap mesin tetap mempunyai paket dan revisinya sendiri.** Model Yanmar yang disukai pemilik menjadi acuan mutu visual, kedalaman eksplorasi dan proses. Geometri, jumlah silinder, komponen, ukuran, sistem starting, serta kelulusan QA Yanmar tidak diwariskan ke mesin lain.

## Mulai bekerja

Jalankan dari akar repository. Ganti ID model AI dengan model yang benar-benar tersedia pada sesi; direktori kerja harus baru/kosong dan berada di luar repo.

```sh
python3 agensi/engine-studio/studio.py verify
python3 tools/gpt-production/toolkit.py preflight
python3 agensi/engine-studio/studio.py prepare --machine man-l2330h --workspace /workspace/private-production/man-upgrade-order --ai-model 'ID_MODEL_AI_AKTUAL'
```

`prepare` benar-benar membuat kerangka order toolkit MAN, `studio-order.json`, snapshot kunci sumber, serta `ENGINE-STUDIO-PROMPT.md`. Agent membaca prompt itu dan menjalankan peneliti/spesialis nyata melalui alat delegasi yang tersedia. Perintah ini **tidak** menjalankan modeler, memulai worker, menjamin kemampuan AI yang ditulis, atau mengubah katalog. Host worker masih memerlukan penyediaan sesuai [panduan worker](../../apps/alur-workflow/worker/SETUP.md).

Pesanan yang sudah berisi berkas tidak ditimpa. Untuk melanjutkan pekerjaan yang ada, gunakan order dan konteks sebelumnya, baca resource lock-nya, lalu tentukan apakah akan tetap pada versi Studio lama atau melakukan migrasi yang dicatat.

Pemilik memilih pengerjaan **satu per satu**: MAN L23/30H → Tanabe H-74 → Alfa Laval MAB 206S-24 → Shinko GJ 80-25. Yanmar dikecualikan dari upgrade ini. Preset adalah daftar tugas penelitian, bukan pernyataan bahwa setiap sistem sudah terbukti ada. Kontrak toolkit saat ini berorientasi diesel; preset non-diesel hanya menyiapkan brief penelitian sampai kontrak peran/sistem/review diadaptasi dan diuji. Jangan menciptakan injektor, GLB atau sistem diesel palsu untuk meluluskan checker pada pompa atau separator.

## Isi dan keterlacakan

- [Manifest](manifest.json) mencatat versi Studio, kelompok sumber, batas folder dan kebijakan review/penggantian.
- [Resource lock](resources.lock.json) mengunci SHA-256/ukuran setiap berkas perangkat aktif yang dicakup, termasuk semua profil agen dan skill, toolkit, worker, runtime serta UI acuan.
- [Preset mesin](presets.json) menjaga identitas produk dan cakupan awal tiap jenis mesin.
- [Lifecycle](lifecycle.json) mendefinisikan bukti yang diperlukan sebelum berpindah tahap. Ini kontrak untuk koordinator dan sistem publikasi, bukan daemon otomatis.
- [Indeks lengkap Yanmar](../../produksi/yanmar-6aym-wet-r06/MANIFEST-PAKET.json) merujuk semua berkas paket yang tersedia dengan checksum. Generator/input, master, referensi, brief, snapshot skill, QA dan arsip R01–R06 tetap berada pada lokasi aslinya. Semua itu dapat ditemukan dari [README paket](../../produksi/yanmar-6aym-wet-r06/README.md).
- [Registri agensi](../registri.json) tetap menjadi sumber autodiscovery. `.codex/agents`, `.agents/skills`, dan alias `.claude/skills` tidak dipindahkan atau diduplikasi.

Manifest Yanmar mencatat bahwa akurasi OEM dan HP fisik masih UNVERIFIED. Arsip berisi bahan yang tersedia, termasuk brief yang direkonstruksi; bukan seluruh transkrip atau proses internal AI. Model/R06 tidak berubah ketika Studio diperbarui. Referensi pihak ketiga mempertahankan batas pemakaian masing-masing.

## Alur upgrade dan persetujuan

1. **Audit baseline.** Ambil versi model aktif melalui akses yang sah, catat commit/hash, unit/varian, sumber dan kekurangannya. Pertahankan identitas katalog, harga dan entitlement pembeli.
2. **Riset dan rencana.** Peneliti dokumen, foto dan video menyerahkan bukti masing-masing. Spesialis menetapkan komponen hingga bagian servis terakhir, antarmuka, fluida dan bagian bergerak sebelum modeling. Ketidakpastian tetap terlihat.
3. **Perbaiki kandidat.** Exterior dan internal memiliki pembuat terpisah. Integrator menjaga batas `model/`, `runtime/`, `ui-workspace/`, dan `agensi/`. Efek/audio memakai pustaka serta aturan kanonis; spesialis menyesuaikan rute, kondisi dan timing mesin target.
4. **QA independen.** Ukur/reimpor aset final, periksa enam sudut terhadap referensi yang dibuka, komponen tersembunyi, benturan, sambungan dan gerak. Bandingkan sebelum–sesudah desktop/HP dengan kondisi tercatat. Catat agent aktual, metode, input/output hash, temuan dan cakupan. Tes kode atau daftar agen tidak menggantikan inspeksi ini.
5. **Review di Alur.** Kandidat tampil interaktif langsung pada **Mesin → Model & versi → Preview**, terikat sumber dan hash. Tautan ke situs luar saja tidak menyelesaikan integrasi. Bila QA belum lengkap, tampilkan statusnya sebagai draf; jangan menyebutnya lolos atau siap menggantikan katalog.
6. **Penggantian setelah persetujuan.** Catat persetujuan pemilik terhadap revisi/hash yang sama. Baru ganti model aktif pada produk yang sama, periksa akses dan viewer, lalu hapus versi lama dari daftar/penyajian aktif sesuai arahan pemilik. Riwayat Git dipertahankan untuk pemulihan. Persetujuan ini tidak boleh dibuat sendiri oleh agent atau disimpulkan dari persetujuan umum memulai pekerjaan.

Setelah satu mesin diterima, lanjut ke mesin berikutnya. Pola perbaikan yang terbukti berguna dapat diajukan sebagai revisi Engine Studio; hasil satu mesin bukan bukti otomatis untuk semua jenis mesin.

## Memeriksa dan memperbarui Studio

`verify` memeriksa identitas berkas perangkat aktif dan keberadaan path yang dicatat indeks Yanmar. Bila Git LFS masih berupa pointer, hasil menyebutnya sebagai pemeriksaan identitas objek saja. Pemeriksaan byte seluruh arsip berbeda dan harus diminta secara eksplisit:

```sh
git lfs pull --include='produksi/yanmar-6aym-wet-r06/**'
python3 agensi/engine-studio/studio.py verify --deep
python3 -m unittest discover -s agensi/engine-studio/tests
```

Perubahan sumber aktif sengaja membuat lock tidak cocok. Tinjau perubahan, tingkatkan versi pada manifest sesuai cakupan, catat alasan/tes di [changelog](CHANGELOG.md), lalu buat lock baru dan commit semuanya. Jangan memperbarui hash untuk menutupi perubahan tak dikenal atau menghapus bukti kegagalan QA.

```sh
python3 agensi/engine-studio/studio.py lock
python3 agensi/engine-studio/studio.py verify
```

`lock` hanya merekam identitas file yang tersedia saat itu. Keberhasilan lock, prepare atau verify bukan kelulusan geometri, aktivasi agent, persetujuan pemilik, deployment, atau sertifikasi manufaktur. Order menyimpan versi Studio, hash lock dan commit repo agar AI lain dapat melanjutkan proses yang sama.
