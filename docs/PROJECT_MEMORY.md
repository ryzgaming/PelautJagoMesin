# Memori proyek PelautJagoMesin

## Keputusan aktif

- **ENGINE-STUDIO-001 · 30 November 2026:** pemilik menyetujui nama OrangMesin Engine Studio untuk paket perangkat produksi Yanmar yang dapat diperbarui dan dipakai lintas mesin. Upgrade dilakukan satu per satu, mulai MAN L23/30H Mk3; lalu Tanabe H-74, Alfa Laval MAB 206S-24, Shinko GJ 80-25. Yanmar dipertahankan sebagai acuan mutu. Pemilik menyetujui penggantian/penghapusan versi lama dari website hanya setelah menerima pembaruan yang sama; riwayat Git tetap disimpan. Review kandidat wajib langsung di Alur Mesin.
- **TEMPA-001 · 2 Desember 2026 · permintaan pemilik:** cara membuat model mesin yang realistis (contoh pompa Shinko GJ 80-25 yang dibuat Claude sebagai artefak, bukan di website) disimpan sebagai skill bersama **Tempa** di `.agents/skills/tempa/` agar semua AI dengan akses repo memakai metode, alat dan peran yang sama: bentuk cor SDF, bake AO/zona material, lab QA enam sudut, GLB untuk runtime r128, panel lokal berjendela (`Tempa.bat`/`tempa.py`). Tempa melayani mesin baru (`tempa.py baru`, templat atau turunan) dan revisi: definisi Tempa dengan riwayat versi, bake sebagian dan banding sebelum/sesudah, serta GLB yang sudah ada (`tempa.py impor`, bentuk tidak diubah; diuji pada Yanmar R06 eksterior). Revisi produksi memakai paket revisi baru; paket lama tetap arsip beku. Profil baru `spesialis_material_realisme` memegang permukaan/material; bentuk tetap milik `pemodel_eksterior`, QA milik `qa_visual_viewer`. Contoh Shinko dikerjakan satu agen tanpa subagen dan belum diperiksa QA independen; website dan runtime produksi tidak diubah.

- **ALUR-MODEL-INLINE-001 · 29 November 2026 · aturan mutlak pemilik:** model harus terlihat dan dapat digunakan langsung di panel Mesin Alur. Kartu Hatlapa “Workspace tersedia / Buka workspace” ditolak karena hanya mengarah ke situs lain. Sumber model harus diimpor dan dimuat dalam viewer Alur; tautan asal hanya provenance. Jangan mengklaim selesai ketika baru menambahkan tautan. Status review/katalog dan akses tetap terpisah.

- **ARAH-PRODUK-001 · 29 November 2026 · disetujui pemilik:** hanya dua bagian utama, OrangMesin (website/katalog/workspace 3D) dan Alur (workflow node seperti n8n). Artefak berada di dalam Alur dengan sumber/master/generator/runtime/QA/handoff yang dapat diambil lewat GitHub lintas GPT, Claude dan Gemini. Checkout lokal boleh untuk bekerja; hasil bersama tidak hanya di chat privat. Model direview pemilik sebelum katalog. [Rencana](perombakan/README.md).
- **TEMPLATE-UI-001 · 29 November 2026 · disetujui pemilik:** pilihan template untuk workspace semua mesin dan untuk Alur, dengan model/runtime/state tetap terjaga. Ini memperbarui kewajiban satu tampilan UI-001: Studio Gelap menjadi preset kompatibilitas. Referensi React Flow untuk Alur, pola Spline untuk Artefak dan Sketchfab untuk viewer; template kode Pro tidak dianggap sudah dibeli. [Kontrak target](perombakan/KONTRAK.md); belum implementasi swap template.
- **AUDIT-FONDASI-001 · 29 November 2026:** pemilik mengizinkan mulai dari audit dan peta perombakan. Audit kode `6aa1762`, produksi `da0b1e8`, 49 branch remote: 36 kandidat pembersihan, 6 PR terbuka, 5 branch unik dan 2 utama/lama. Default GitHub `main` tertinggal 98 commit dari produksi. PR #42 berkonflik di App karena Preview baru; #43 bertumpu #42. Node agen belum mengeksekusi graf produksi 3D; dua UI Yanmar belum berarti live template swap. [Bukti dan urutan integrasi](perombakan/AUDIT.md). Tidak ada merge/penghapusan branch/perubahan aplikasi produksi dalam audit.

- **FOLDER-BOUNDARY-001 · 29 November 2026 · penegasan pemilik:** model hanya model/data, UI di folder sendiri, kelompok lain juga terpisah. Paket Yanmar layout-v2 memisahkan runtime dari model; generator/tools ke `agensi/produksi`, master ke `model/masters`, data katalog ke model, dan bukti/media ke referensi/QA. Geometri/inventaris/master tetap sama; manifest layout baru tidak mengganti bukti layout-v1 yang diarsipkan. Instruksi AI berikutnya mengikuti batas baru ini.


- **ADOPSI-AI-001 · 28 November 2026 · permintaan pemilik:** sediakan instruksi lintas AI/jenis mesin untuk menerapkan seluruh proses produksi. [Pintu masuk](../agensi/ADOPSI-AI.md) menggabungkan rujukan aktif, spesialis nyata, kelengkapan internal/BOM, jalur, gerak/audio, QA independen dan pemisahan model/UI/agensi. Contoh Yanmar tidak menjadi data teknik atau kelulusan untuk mesin lain. Instruksi tidak otomatis menjalankan agen atau menerbitkan order baru.


- **REPO-ORG-001 · 28 November 2026 · keputusan pemilik:** tata repo menyeluruh agar model, UI, agen/skill, alat, aplikasi dan bukti mudah ditemukan. [Peta struktur](REPOSITORY.md) dan [indeks agensi](../agensi/README.md) menjadi pintu masuk. Sumber Alur dan tes dikelompokkan menurut fungsi; toolkit/docs serta workspace/design dipisahkan. Folder penemuan alat, URL deployment, sumber model dan arsip R06 tetap dipertahankan. Periksa struktur lewat `npm run check:repo`. [Audit independen](audit/repo-organization-2026-11-28.md): 276 tes dan build lokal lulus; geometri/arsip Yanmar serta rute publik tidak berubah.


- **PROD-REPO-001 · 28 November 2026 · keputusan pemilik:** hasil pemisahan Yanmar R06 harus berada di repositori, bukan hanya ZIP lokal. Pemilik mengetahui repo `ryzgaming/PelautJagoMesin` publik dan memilih tetap menyimpan paket lengkap di sana. Sumber: [produksi/README.md](../produksi/README.md); tiga folder `model/`, `ui-workspace/`, `agensi/` berada di `produksi/yanmar-6aym-wet-r06/`. Aset besar memakai Git LFS; ekspor review dan inventaris dipertahankan checksum-nya. Ini bukan persetujuan katalog. Viewer/generator tidak berubah dalam impor repo. Audit mekanis yang belum lengkap tetap terbuka.


- **UI-001 · 24 November 2026 · pilihan pemilik:** konsep **2 — Studio Gelap** adalah standar workspace mesin untuk seluruh mesin lama dan mesin baru lintas sesi. Spesifikasi: [standar workspace](workspace/README.md); referensi: [papan konsep, kuadran kanan atas](workspace/design/workspace-concepts.png). Dibaca melalui AGENTS.md.
- Workspace yang dimaksud adalah viewer mesin 3D, bukan halaman Alur/antrean agen.
- Pertahankan model, data komponen, serta batas akses publik/premium saat menyeragamkan UI.
- **UI-002 · 24 November 2026:** navigasi pelanggan disederhanakan menjadi Sistem dan Pengoperasian. Aturan ini menggantikan susunan tombol di mockup UI-001 dan berlaku untuk model lama serta baru.

- **UI-003 · 24 November 2026:** panel Sistem, indikator dan aksi kontekstual mendapat ruang terpisah dari model. Eksplor rakitan memakai seleksi asli simulator dan menampilkan bagian milik komponen yang diketuk.

- **UI-004 · 24 November 2026:** Eksplor keseluruhan menjadi mode awal, diikuti Sistem dan Pengoperasian. Ini menggantikan UI-002. Dalam Eksplor rakitan, pelanggan dapat mengurai/merapatkan komponen dan memilih nomor penunjuk yang cocok dengan daftar bagian mesin.

## Penerapan Studio Gelap · 24 November 2026

Shinko memuat `dist/assets/studio.css`, `assembly-diagram.js`, dan `studio.js` langsung. Untuk MAN L23/30H Mk3, Tanabe H-74, dan Alfa Laval MAB 206S-24, `dist/assets/workspace.js` menyertakan ketiga aset di dokumen simulator setelah respons akses berhasil. Viewer PelautSim baru dapat memakai jalur yang sama. Saat mengemas viewer mandiri, sertakan CSS, lalu muat assembly-diagram.js dan studio.js sesudah UI PelautSim siap. Untuk runtime lain, ikuti kontrak interaksi di [standar workspace](workspace/README.md).

Untuk validasi UI-002, buka kedua mode, periksa isi panel, gunakan Stop pada simulasi, lalu tutup panel. Pada versi UI-002 pemeriksaan mencakup dua tombol mode pada desktop, HP portrait, dan landscape. Tiga viewer premium dapat diuji di iframe sandbox dengan respons akses lokal yang memuat salinan simulator dari branch main. Pengujian ini terpisah dari login akun premium produksi.

Perbandingan Shinko sebelum dan sesudah penyederhanaan menu tersedia untuk [desktop](workspace/design/studio-shinko-desktop.webp) dan [HP](workspace/design/studio-shinko-hp.webp).

Untuk UI-003, Chromium menguji ketuk mesh, pilihan rakitan, daftar bagian yang sesuai, isolasi dan kembali pada keempat mesin di 1280×800, 390×844, dan 844×390. Batas panel dan canvas diperiksa pada Sistem dan saat eksplorasi. Pada Shinko, satu baris bagian juga diuji hingga terpilih. [Perbandingan HP — Sistem sebelumnya, Sistem sekarang, dan eksplorasi rakitan](workspace/design/sistem-rakitan-hp.webp).

Untuk UI-004, [contoh rumah pompa Shinko](workspace/design/eksplor-rakitan.webp) memperlihatkan penunjuk pada mesh asli. Nomor penunjuk mengacu ke baris daftar rakitan. Nomor katalog ditampilkan terpisah. Saat pelanggan merapatkan rakitan atau meninggalkan mode detail, viewer memulihkan posisi tiap mesh. Gambar referensi pengguna menjadi acuan penyajian, sedangkan geometri dan isi daftar berasal dari model mesin masing-masing.

**UI-005 · 24 November 2026.** Pemilik menyetujui Eksplor rakitan sebagai acuan mesin lama dan baru. Pada Eksplor keseluruhan, pengujian Chromium menemukan tepi MAN L23/30H Mk3 terpotong pada 390×844 dan sorotan komponen masih aktif setelah pelanggan memilih kembali mode keseluruhan. Perbaikan menyetel kamera dari batas mesh mesin dan membersihkan pilihan melalui engine. Untuk uji ulang, proyeksikan vertex ke viewport saat awal dan setelah keluar dari rakitan, periksa sorotan dan tombol kontekstual, lalu periksa bahwa Kembali tetap memulihkan pilihan.

**UI-006 · 24 November 2026.** Tampilan awal kini mengikuti gambar pompa dari pemilik. Eksplor keseluruhan memisahkan rakitan utama sesuai pengelompokan mesin dan membingkai semuanya, termasuk pada HP tegak. Pada Shinko, kopling tetap segaris dengan poros. Lihat [contoh tampilan Shinko](workspace/design/eksplor-keseluruhan.webp). X-ray menjadi menu keempat setelah Pengoperasian dan menggunakan rumah tembus pandang pada posisi terpasang. Cek ketuk rumah pompa pada tampilan terurai, buka Eksplor rakitan, lalu pilih Kembali. Ulangi dari X-ray dan pastikan transparansi serta posisi awal pulih. Jarak pisah merupakan ilustrasi untuk belajar.

Chromium memeriksa posisi mesh, batas kanvas, empat tombol, pemulihan posisi dan transparansi saat pindah mode, serta Kembali dari rakitan pada Shinko, MAN, Tanabe dan Alfa Laval di 1280×800, 390×844 dan 844×390. Pengujian premium memakai respons akses lokal berisi salinan simulator. Pada Shinko, klik langsung rumah pompa di canvas juga diuji pada desktop dan HP tegak.

**UI-007 · 24 November 2026.** Workspace dimulai dengan mesin terpasang. Tampilan terurai pada gambar HP pemilik muncul saat pelanggan mengetuk Eksplor keseluruhan. Kembali dari detail rakitan memulihkan posisi yang terlihat sebelum detail dibuka. [Shinko di Chromium pada viewport HP, sebelum dan sesudah diketuk](workspace/design/eksplor-keseluruhan-ketuk.webp).

**UI-008 · 24 November 2026.** Gunakan tombol X-ray asli PelautSim di posisi keempat. Transparansi dapat dinyalakan atau dimatikan saat melihat mesin terpasang, mesin terurai, sistem, pengoperasian, dan detail rakitan. Pilihan tetap berlaku saat pengguna berpindah tampilan. [Shinko pada HP, X-ray mati dan menyala dalam Eksplor keseluruhan](workspace/design/xray-eksplor.webp).

**UI-009 · 24 November 2026.** Penggeser Jarak urai menggunakan posisi rakitan utama dari model. Saat baru dibuka nilainya 50%, lalu mengikuti pilihan pengguna hingga workspace ditutup. Tampilan awal, Sistem dan Pengoperasian memperlihatkan mesin terpasang. Pada Eksplor keseluruhan, cat dan logam terlihat berwarna.

Acuan cat adalah tampilan produk per seri. Warna layar merupakan perkiraan visual dan dapat berbeda menurut pencahayaan atau pengecatan unit di kapal.

- Shinko GJ memakai hijau laut muda pada rumah pompa, rumah bearing, pelindung kopling, motor bawaan dan dudukan. [Katalog GJ, halaman 23](https://www.shinkohir.co.jp/pdf/catalog2026/Centrifugal_Pumps_GJ.pdf)
- MAN L23/30H Mk. 3 memakai hijau pada permukaan blok bercat. [Lembar produk GenSet, halaman 1](https://www.man-es.com/docs/default-source/document-sync-archive/man-l23-30h-mk-3genset-eng.pdf)
- Tanabe H-74 mempertahankan hijau muda dan tutup gelap dari palet seri H. [Foto produk seri H](https://www.tanacomp.co.jp/en/product/detail/id/c3-6)
- Alfa Laval memakai biru pada rangka dan putih gading pada collecting cover. [Lembar produk MAB 206, halaman 1](https://assets.alfalaval.com/documents/p24bbda1b/alfa-laval-product-leaflet-mab-206-separator-product-leaflets-en-gb.pdf)

Chromium menguji keempat mesin pada viewport desktop, HP tegak dan HP mendatar, termasuk 0%, 25%, 50%, 73%, 100%, X-ray, serta kembali dari detail rakitan. Mesin premium diuji dengan salinan simulator pada respons akses lokal. [Contoh Shinko pada 50%](workspace/design/jarak-urai-shinko.webp)

**UI-010 · 24 November 2026.** Pemeriksaan berdampingan menemukan dek dan genset tetangga pada MAN serta ruang dan tangki udara pada Tanabe masih terlihat di eksplor. Instalasi udara Tanabe sekarang tampil di Sistem. Dokumen premium memakai pustaka 3D dan tema lokal Shinko, termasuk ketika dokumen MAN membawa lapisan tampilan admin V4. Uji regresi memeriksa respons pelanggan dan admin. Untuk pengujian browser, gunakan simulator privat di iframe sandbox dan periksa juga dengan CDN 3D diblokir. [Perbandingan Eksplor keseluruhan pada empat mesin](workspace/design/workspace-empat-mesin.webp)

**UI-011 · 24 November 2026.** Integrator, spesialis rakitan dan QA memeriksa empat workspace katalog. Pada HP 390×760 panel Pengoperasian sebelumnya menutupi bagian bawah mesin. Panel sekarang menggunakan ruang yang sama dengan Sistem. Di desktop, pegangan panel kembali mengubah lebarnya. Saat WebGL atau pustaka 3D gagal, Shinko dan ketiga simulator premium memakai tampilan katalog cadangan dengan inventaris mesin masing-masing.

Pada Eksplor rakitan, label nomor dan jumlah mengikuti metadata sumber mesin. Sebagai contoh, M4 pada Tanabe adalah posisi model, dan M78 pada MAN tidak mendapat penunjuk ketika mesh terkait tersembunyi. Pemeriksaan ini mencakup 398 baris inventaris bawaan. Uji premium menggunakan salinan simulator privat pada jalur akses lokal. Jalankan kembali [uji workspace](workspace/README.md#pemeriksaan-penerimaan) setiap kali template atau arsip simulator berubah.

Pada Alfa Laval, kamera bawaan Sistem membuat delapan kelompok komponen keluar dari kanvas HP dan sudut tersebut terbawa ke Pengoperasian. Saat pengguna membuka tampilan mesin, kamera kini memperhitungkan ukuran kanvas sesudah panel terbuka. [Perbandingan Pengoperasian pada empat mesin, 390×760](workspace/design/pengoperasian-empat-mesin.webp)


## GPT-001 · 28 November 2026 · adopsi toolkit produksi

Pemilik meminta prompt dan `toolkit-orang-mesin.tar.gz` diadaptasi untuk GPT. Kontrak aktif: [PROMPT-GPT](../tools/gpt-production/PROMPT-GPT.md), [peran](../tools/gpt-production/docs/ROLE-PROMPTS.md), [alat dan batas verifikasi](../tools/gpt-production/README.md). Provenance SHA-256 lampiran disimpan di `tools/gpt-production/PROVENANCE.json`. Data/skrip contoh Caterpillar asli hanya disertakan pada paket unduhan privat, tidak pada web publik/repository.

`hosted_worker.py prepare` menyertakan salinan panduan beserta SHA-256 ke context setiap peran untuk worker Codex atau pilihan GPT. Gunakan subfolder privat `production` di direktori attempt untuk `init`; jangan timpa folder lama saat resume. Tidak mengubah schema database, jadwal automasi, katalog, atau model mesin.

Pelajaran dari inspeksi lampiran: build khusus 3512C memakai path Claude tetap; `make_qa2.py` mengandung angka/hash/PASS historis. Jangan menjadikannya pemeriksa generik. Target nominal 1% adalah kriteria edukasi, bukan toleransi OEM; sampling BVH bukan bukti bebas benturan sepanjang lintasan. INFERRED/ILLUSTRATIVE lokal dipetakan UNKNOWN + alasan pada RPC yang lebih sempit.

Uji adaptasi: 9 tes kontrak toolkit dan 14 tes hosted worker lulus, termasuk penolakan hash basi, PASS tanpa bukti, QA oleh pembuat dan peran hilang. Blender 4.3.2 mengimpor GLB balok sintetis dan menghasilkan 12 PNG enam sudut pada 96×72/sampel 1; enam render netral dilihat. OpenImageDenoise tidak tersedia pada build ini; renderer mematikan denoising. Hasil ini tidak memvalidasi geometri Caterpillar/Yanmar, viewer HP, atau kualitas produksi mesin berikutnya. Pekerjaan berikut: jalankan order mesin nyata dengan sumber varian yang memadai, 13 subagen per peran, QA baru dan review pemilik.

## ALUR-UI-001 · 29 November 2026 · Studio Produksi profesional

Pemilik menyetujui konsep sidebar navy, antarmuka terang dan aksen teal untuk Alur. [Panduan, konsep, serta bukti desktop/HP](alur/README.md) tersimpan terpisah dari model. Draf pengguna dipertahankan; HP membuka Tahapan, desktop membuka Kanvas, dan Tim Agen/Aktivitas/Hasil memakai data nyata. Tema ini tidak menggantikan Studio Gelap pada workspace mesin. Model/runtime, katalog dan autentikasi admin tetap pada kontrak sebelumnya. Implementasi tersedia di branch `feat/alur-studio-profesional`, dibangun di atas pemisahan repo PR #42.


## ALUR-UI-002 · 29 November 2026 · percobaan opsi A Studio Gelap

Pemilik kurang menyukai preview terang ALUR-UI-001. Setelah melihat tiga alternatif, pemilik meminta mencoba rekomendasi A: graphite gelap, aksen violet, rail ikon dan inspector mengambang. Perubahan dilakukan di PR #43/branch preview yang sama. Ini arah percobaan Alur terbaru; tidak berarti katalog/model atau UI simulator ikut berubah. Konsep dan screenshot terang lama disimpan sebagai sejarah di docs/alur, sementara bukti gelap dipisahkan.


## ALUR-UI-003 · 29 November 2026 · produksi disatukan dalam Alur

Pemilik meminta menghapus halaman Produksi dan revisi mesin / Proyek Lokal. Keduanya dihilangkan sebagai halaman/menu tersendiri. Fungsi dan pekerjaan lama tetap tersedia melalui panel Produksi di Alur (Produksi & review / Runner lokal). URL lama dialihkan melalui resolver frontend; preferensi Mesin menjadi Alur. Instance formulir tetap terpasang saat ganti tab atau membuka login, sehingga isian belum terkirim tidak hilang. Perubahan hanya pada preview PR #43, tanpa migrasi database atau perubahan katalog/model.

## ALUR-UI-004 · 29 November 2026 · workflow, Artefak bersama dan template

Pemilik menyetujui perombakan menyeluruh: OrangMesin untuk pengunjung dan workspace mesin; Alur untuk kanvas workflow, eksekusi, Artefak dan pengaturan. Kanvas memakai React Flow dan menjadi tampilan awal desktop/HP. Artefak menghubungkan preview Yanmar, baseline commit, versi workspace, checksum dan handoff GitHub untuk GPT/Claude/Gemini. Handoff penyedia masih manual sampai executor tersedia. Hatlapa tercatat belum lengkap; jangan menyebutnya siap preview.

Template Gelap/Terang/Teknis terpisah dari model/runtime. Pergantian mempertahankan kanvas dan state; bukti emulasi desktop/HP di docs/workspace/qa/templates dan docs/alur/qa. Geometri R06 tetap sama dan belum disetujui masuk katalog. Eksekusi produksi memakai snapshot graf immutable dan attempt per node dengan lease/retry; migration 20261129103845 sudah diterapkan. Uji lokal graf bukan bukti AI/worker berjalan.

Pemilik menjawab belum memiliki server/komputer worker dan meminta integrasi beserta panduan dahulu. Jangan mengaktifkan layanan berbayar atau mengklaim daemon tersedia. Untuk tugas berikutnya baca status terbaru di docs/perombakan/README.md dan panduan worker, bukan catatan audit awal. Branch lama diarsipkan dengan tag archive/pre-refactor-20261129; produksi cloudflare-store dan main sebagai mirror terverifikasi. Hak integrasi GitHub menolak perubahan default branch; jangan membuat branch permanen tambahan untuk setiap AI atau mesin.

Penyelesaian integrasi ALUR-UI-004: PR #43 merged pada 79a2581; #41 juga tercatat merged. Setelah CI lulus, main berhasil diselaraskan otomatis dengan produksi. Sebanyak 46 branch pekerjaan selesai dibersihkan; tiga branch aktif mempunyai peran yang dicatat dalam docs/perombakan/README.md. Migrasi tambahan 20261129105548 memastikan formulir produksi/revisi katalog juga memakai snapshot graf. QA pengiriman tiga jalur lulus di desktop/HP; host worker tetap belum tersedia sesuai keputusan pemilik.


## AG-KEAHLIAN-001 · 2 Desember 2026 · pusat keahlian lintas AI

Pemilik meminta membaca Tempa dan menyusun semua keahlian di repo. Baseline `94c645e8bcdfc2183edac8a8a922d5dbca88ebac`; Tempa dan spesialis material sudah ada. [Pusat keahlian](../agensi/KEAHLIAN.md) memetakan perangkat kanonis, skill presisi diaktifkan melalui adapter sumber modular beku, penjaga konteks diadaptasi dari aturan repo karena ekspor aslinya tidak ditemukan, dan metode Blender dari PR #57 diadopsi tanpa menjalankan kode upstream. Checklist Ultra 175 dan dokumen pengetahuan Gemini dipertahankan dari commit sumber; PR #53/#56/#57/#58/#59 tetap dicatat sebagai kandidat, bukan merge runtime/profil massal. Registri menjadi sumber paket panduan worker lintas penyedia. Perubahan tidak memigrasikan mesin, mengubah aset/katalog, atau mengesahkan QA. Status CI dan kelulusan visual dilaporkan terpisah.


## SHINKO-TEMPA-001 · 2 Desember 2026 · persiapan revisi pompa

Pemilik meminta memakai pusat keahlian terbaru untuk revisi pompa sentrifugal; dipilih Shinko GJ 80-25. [Brief revisi](SHINKO-TEMPA-REVISION.md) dan bridge privat menggunakan source manifest aktif, Tempa B2 kanonis, guard hash, serta verifikasi bahwa GLB tidak berubah selain AUX/preset. Sumber R04 privat dan tambahan runtime R05/R06 dipertahankan. Belum ada hasil bake aktual, subagen atau QA visual independen; jangan klaim viewer berubah. Tidak ada perubahan katalog, database atau aset model.


### SHINKO-TEMPA-001 — kandidat permukaan di viewer yang sama

Pemilik meminta hasil yang dapat diperiksa. Aktifkan draf WebGL Shinko owner preview dari material Tempa kanonis dengan AUX netral (belum bake AO), perbandingan material asli dan fallback; warna, mesh, animasi, data tur dan hak akses tetap. Bukan pengganti GLB asli; bake offline serta QA independen masih terbuka. Lihat [brief/status](SHINKO-TEMPA-REVISION.md).


### SHINKO-TEMPA-001 — alternatif AO kontak tanpa transfer

CI dan Pages commit 127e6bb lulus; kendala transfer aset privat/worker independen tetap. Modul `contact-ao.js` dipakai pada Shinko owner preview dengan sampling mesh terpasang dan batas kerja CPU. Material asli tetap tersedia; tidak ada bake GLB penuh atau klaim QA. Rincian [brief](SHINKO-TEMPA-REVISION.md).


### SHINKO-TEMPA-001 — acuan render Claude

Pemilik menunjukkan lembar QA Tempa contoh Shinko sebagai acuan tampilan, bukan permintaan fitur baru. Gunakan rig asli Tempa bersama (refleksi lampu kamar mesin, ACES, lighting, diamond plate dan shadow) dalam owner preview pada model yang sama. Pertahankan bentuk/komponen R04, gerak, aliran dan tur; jangan mengimpor varian contoh tanpa audit. Material/lighting dapat dibandingkan dengan asli. Lihat [revisi visual](SHINKO-TEMPA-REVISION.md); QA visual aktual masih diperlukan.


### SHINKO-TEMPA-002 — rekonstruksi geometri, bukan shader

Pemilik menyetujui konsep bentuk fisik realistis dan meminta model di web. Kandidat actual Tempa SDF dibangun dari definisi contoh yang menghasilkan visual Claude melalui build kanonis, dengan full/lite dan AO bake, detail procedural asli, mode urai/potongan dan enam sudut dalam viewer Alur yang sama. Simulasi R12 tetap terpisah karena mechanical seal pada kandidat berbeda dari gland packing R04. Tur/rute belum dipetakan ulang. Status QA dan OEM UNVERIFIED; lihat [revisi Shinko](SHINKO-TEMPA-REVISION.md).


### SHINKO-TEMPA-003 — PR bagian B1

Permintaan pemilik: baca AGENTS dan Tempa B; buat pompa sentrifugal lebih realistis, serahkan melalui PR. Revisi sumber aktif Tempa memisah cover/gasket terminal, memperbaiki batas grid coaming/bed, ujung pipa discharge dan zona muka mesin. Memperbaiki TS2339 yang memblokir build kandidat sebelumnya. R04/simulator lama dan akses katalog tetap. Status bake, render, QA independen dan PR harus dibuktikan terpisah; [detail](SHINKO-TEMPA-REVISION.md).

### TEMPA-AKTIF-003 — lanjutkan selain MAN/Yanmar

Pemilik meminta melanjutkan revisi realisme dan merge setelah berhasil, mengecualikan MAN L23/30H dan Yanmar 6AYM. Shinko PR #68: pin runner Ubuntu 24.04 + Python 3.12, bake lulus; perbaiki capture urai dengan pose QA langsung. Tambahkan revisi fisik terbatas terminal motor/fillet untuk Tanabe H-74 dan Alfa Laval MAB 206S-24 di runtime bersama, geometri teruji fixture Three r128; material Tempa juga tersedia pada kedua preview. Ini bukan rekonstruksi penuh atau QA independen. HATLAPA dan mesin arsip belum dikerjakan; katalog, akses dan dua mesin yang dikecualikan tidak diubah. Lihat docs/workspace/TEMPA-REVISI-TANABE-MAB.md.


### TEMPA-ROADMAP-004 — kelanjutan delapan mesin

Pemilik meminta menyelesaikan roadmap (Shinko, Tanabe H-74, Alfa Laval MAB 206S-24, HATLAPA V150, DESMI NSLH, Taiko HD-300B, Mitsubishi SJ-H, Alfa Laval JWP-26-C80). MAN dan Yanmar dikecualikan. Baseline PR #71 merge b734dea: Pages dan verify lulus; artefak aktual 15624467241. PR #73 head awal 4657a56 menambah framing dan animasi instalasi parsial; verify gagal karena komentar flow-ribbons memuat penutup script. Perbaiki komentar + regresi assembler tanpa melemahkan CSP. Jangan lanjutkan klaim siap produksi bila rute/varian/QA belum terbukti. Seluruh mesin tetap menunggu subagen nyata dan QA independen sesuai AGENTS.md; arsip historis tidak diaktifkan ke katalog secara otomatis. Worker terpisah masih gagal di baseline. Prioritas selanjutnya: selesaikan tes PR #73, ikat rute/gerak/tur ke geometri Tempa dan bukti teknis per varian, baru pindah mesin.


### COOLER-HEATER-001 — dua tipe baru, 3 Desember 2026

Pemilik meminta Plate Heat Exchanger dan Shell-and-Tube Cooler / Heater sekaligus dalam kategori Cooler / Heater. Referensi foto pemilik untuk bentuk, prinsip dari Alfa Laval dan ASHRAE; tidak mengidentifikasi OEM. Draf Tempa A pada produksi/cooler-heater-plate-r01 dan produksi/cooler-heater-shell-tube-r01 memuat sumber SDF, dimensi estimasi, definisi detail dan status QA. Dua entri registri ditandai incomplete, kategori ditampilkan/dapat dicari di Alur; belum ada mesh hasil bake atau preview siap. Tambahkan checker numerik sumber kedua model pada build, tanpa menyatakan kelulusan sebelum CI. Tahap berikut: bake kedua kandidat di worker gratis yang sah, periksa hasil enam sudut, selesaikan gasket/komponen terminal dan rute dua media, integrasi runtime bersama dan QA independen. MAN/Yanmar, katalog dan akses tetap. Jangan menganggap subagen sudah bekerja.


### COOLER-HEATER-002 — seal dan framing, 3 Desember 2026

Baseline 58e23f6: verify, kedua matrix cooler-heater dan Pages lulus, artefak render aktual [plate 15691624324](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47051041947/artifacts/15691624324) dan [shell 15692243298](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47051041947/artifacts/15692243298). Worker terpisah workflow-bysup gagal; tidak diubah. Checkpoint source: port gasket berselang-seling A/B serta dua set ring terminal plate, seal water box shell, urutan urai/framing dan cut frame. Checker mempertahankan tes lama dan menambah sampel ring/bore, gap serta kecocokan inventaris. Revisi perlu bake/render ulang; hasil baseline bukan kelulusan revisi. Semua ukuran estimasi; tidak ada klaim OEM, kekedapan atau QA independen. PR #77 tetap draf incomplete, tanpa perubahan runtime/katalog/akses atau mesin lain. Base cloudflare-store saat inspeksi 09adb203; jangan menimpa perubahan paralel.


### COOLER-HEATER-003 — framing opt-in
Pertahankan perubahan seal dan cutaway paralel pada commit 93b6fea. Ganti framing lab khusus kedua definisi exchanger dengan fit berdasarkan bounds mesh/instance terlihat dan pose akhir urai. Sudut tetap mengikuti definisi foto, tetapi jarak kamera menyesuaikan aspek; abaikan instance yang disembunyikan dengan skala nol. Tambah regresi Three.js untuk desktop/HP/landscape dan metadata opt-in. Eksekusi langsung dua tes fixture menggunakan Three r128 repo lulus (9 kombinasi sudut/aspek, termasuk instance dan pose urai); bukan render bake revisi. Render ulang pada job matrix diperlukan untuk memeriksa perbaikan. Tidak mengubah runtime Alur, model lain, hak akses atau katalog; QA independen tetap UNVERIFIED.


### COOLER-HEATER-004 — paket sumber preview Shell-and-Tube

Head awal 22f71af (base cloudflare-store 09adb203): verify, Pages dan kedua matrix lulus. [Shell render 15694890609](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47054103002/artifacts/15694890609): log CI mencatat 2.839.834 byte full, 1.676.529 byte lite, 8 gambar desktop + 8 HP dan nol galat konsol. Gambar belum dibuka secara visual pada sesi ini; bukan QA independen. Worker workflow-bysup tetap gagal. Prioritaskan Shell-and-Tube: perluas publisher build Tempa yang sama agar membake satu kali pada venv yang sama, memeriksa ID/ukuran/hash laporan, nama mesh unik, indeks segitiga, seluruh bagian dan cut SDF, rasio full/lite serta SHA sumber desain/detail. Output hanya di namespace admin /alur/tempa/cooler-heater-shell-tube-r01; tidak menyalin lab/GLB atau mengubah akses, katalog atau Plate. Refactor mempertahankan manifest Shinko dan marker tes lama. Syntax diperiksa; build baru, otorisasi aset, UI/runtime, dua fluida, tur, X-ray dan QA visual belum terbukti. Status tetap incomplete/UNVERIFIED, tidak merge. Langkah berikut: cek hasil build baru, integrasikan pemuatan paket dan satu template viewer/OwnerMachinePreview, uji fail-closed dan WebGL desktop/HP.


### COOLER-HEATER-005 — Shell-and-Tube prioritas preview bersama

Pemilik memprioritaskan Shell-and-Tube. Baseline 22f71af: verify, kedua matrix bake/evidence dan Pages lulus (run 47054103002); Worker workflow-bysup tetap gagal. Integrasi draf memakai satu OwnerMachinePreview, viewer.html dan TempaReconstruction, bukan lab/website baru. Publisher paralel dipertahankan dan dilengkapi checksum renderer; build menghasilkan full/lite di /alur/tempa/cooler-heater-shell-tube-r01/ dengan hash pack, definisi, sumber dan pustaka Three r128/OrbitControls; tidak meminta R04/Supabase model-review. Pemuatan same-origin admin dan iframe opaque CSP. Mode rakitan, urai 0–100%, potongan, X-ray shell/head, pemilihan komponen termasuk hardware dan fit bounds instance ditambahkan. Model statis tidak menampilkan MCC atau memutar poros; flow/tur belum dipetakan dan tidak ditampilkan palsu. Registry tetap incomplete/UNVERIFIED, tanpa versi siap katalog. Plate tidak diubah. Uji langsung sintaks JS, builder fixture Three r128 (urai dan tag hardware) dan tiga aspek framing lulus. Pengujian komposisi, bake/build dan iframe aktual ditambah; hasil CI revisi baru belum diketahui. QA independen, jalur fluida, label tur dan akurasi OEM belum terverifikasi. Tidak menambah layanan atau mengubah akses.


### COOLER-HEATER-005 — hotfix bukti iframe

Head 58b68fa: Pages, source checker, bake dan kedua matrix render lulus. Job verify gagal hanya pada pembukaan iframe Shell-and-Tube dalam tes browser; tiga skenario Shinko lulus. Harness Node menggunakan process.stdout.write lalu process.exit(0), yang dapat memotong stdout ketika pipe masih berisi data. Reproduksi lokal Node 22: keluaran 4.000.000 byte terpotong menjadi 65.536 byte, sedangkan writeFileSync ke FD 1 menghasilkan 4.000.000 byte utuh. Ganti keluaran komposisi Shell-and-Tube dengan penulisan sinkron, validasi akhir HTML, hentikan polling pada browser error dan simpan status/error saat gagal. Tidak mengurangi tes atau CSP, tidak mengklaim viewer aktual lulus sebelum rerun. Flow/tur/OEM/QA independen tetap terbuka. Worker workflow-bysup gagal terpisah seperti baseline.


### COOLER-HEATER-006 — dua sirkuit edukatif, Shell-and-Tube

Tambahkan model/assets/routes.json untuk dua lintasan representatif pada definisi saat ini. Pilihan pendidikan LO cooler: LO shell side (oranye kanonis) dan FW tube side (biru kanonis), arah berlawanan. Bukan identifikasi media atau kondisi servis foto. Shell-side memakai ruang annular R=.173 m, tiga jendela baffle bergantian dan nozzle, radius pita .006 m; tube-side melalui lumen tube pusat (RI=.0125 m), water box dan tube sheet, pita .008 m. Tube pusat memiliki mesh half-annulus terpisah pada potongan agar lumen terlihat; mode utuh tidak diubah. Start membuka potongan dan mengalirkan keduanya dalam satu clock; Jeda/Lanjut/Stop dan legend dua media memakai kontrol/efek yang ada. Tidak ada putaran motor, CFD, suhu/debit/tekanan nyata, atau shader baru. Uji langsung 2106 sampel centerline terhadap envelope tube/baffle/nozzle dan lifecycle pustaka Three r128 lulus; margin geometri masih estimasi. Checker Python memeriksa sampel pusat dan ring dari data runtime terhadap SDF sumber aktual; belum dinyatakan lulus sebelum CI. Tes browser ditambah untuk kedua fase dan screenshot. Belum klaim bukti visual aliran, tur, kekedapan, OEM atau QA independen. Status draf incomplete/UNVERIFIED; Plate, MAN, Yanmar, akses dan katalog tidak berubah.


### COOLER-HEATER-007 — bukti render dan koreksi preflight browser

Head 828bd5b, base 09adb203. Pages [preview 84849a20](https://84849a20.pelautjagomesin.pages.dev), dua matrix evidence dan source checker lulus. Sampel SDF aktual pada kedua jalur: shell 69.498 titik (jarak minimum ke solid 4,816 mm), tube 41.052 titik (2 mm), termasuk ring uji; ini sampel geometri estimasi, bukan CFD/kekedapan. [Run 47059665241](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47059665241). Verify gagal sebelum browser pada skenario Shinko pertama, line 70: preflight keliru mencari literal window.__omTempaReconstructionProbe sedangkan adapter IIFE menetapkan root.__omTempaReconstructionProbe (root adalah window). Koreksi marker assignment nyata, pastikan tepat satu adapter/payload dan suffix lengkap; output sinkron untuk kedua composer. Uji langsung fixture template+adapter aktual: lengkap diterima, versi terpotong/adapter hilang/ganda/payload hilang ditolak. Pertahankan pengujian global runtime, CSP, seluruh skenario dan kriteria yang lama; belum ada bukti rerun.

Bukti [shell 15695768271](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47059665241/artifacts/15695768271) diunduh, 16 PNG diperiksa SHA-256 terhadap qa.json (semua cocok), lembar 8 sudut/mode desktop dan HP dibuka langsung oleh pembuat. Desktop: shell, head, flange, nozzle, saddle, tube bundle, baffle dan gasket terlihat; framing rakitan/urai tidak terpotong. Temuan visual terbuka: lite HP menunjukkan distorsi/facet mencolok pada ujung head dan nozzle atas dibanding desktop; sisi bayangan gelap, detail internal kurang kontras, model panjang kecil dalam viewport portrait, sehingga perlu fokus/pembesaran tur dan perbaikan kualitas mesh lite. Ini bukan QA independen; foto pemilik belum dibandingkan sudut-sepadan. Lab render tidak menunjukkan aliran, tur atau bukti preview admin aktual. Desktop 126.148 tris, HP 78.844 tris, masing-masing 38 draw calls dan konsol kosong. Artefak Plate 15696972080 tersedia (belum dibuka, bukan prioritas). Status incomplete/UNVERIFIED, tidak merge; Worker workflow-bysup gagal terpisah. Tidak mengubah model, akses, katalog, PR lain atau menambah layanan.


### COOLER-HEATER-008 — perbaikan transport HTML tes browser

Run 47068744203 pada 3a250e4: Pages dan kedua matrix evidence sukses, tetapi verify gagal sebelum browser karena Node writeFileSync(1, HTML) pada pipe stdout nonblocking menghasilkan EAGAIN. Gunakan TemporaryDirectory privat Python dan file HTML reguler dengan argumen output eksplisit pada kedua composer, baca UTF-8 setelah proses sukses dan pertahankan seluruh pemeriksaan preflight/runtime/CSP. Direktori dibersihkan otomatis; tidak memublikasikan HTML atau mengubah kode viewer, katalog maupun akses. CI ulang belum lulus. Shell-side/tube-side source checker tetap lulus 69.498/41.052 sampel, bukan QA independen.


### COOLER-HEATER-009 — tur edukasi Shell-and-Tube

Pemilik meminta pengerjaan langsung dan pause jadwal Cooler Heater. Head eb22437: Pages serta kedua bake/evidence lulus; verify browser masih berjalan saat checkpoint. Tambah tujuh langkah pada model/assets/tour.json (shell, inlet FW, tube pusat, inlet LO, baffle, outlet FW, tube sheet/gasket). Gunakan OrangMesinTourEngine, satu template/transport, dan fungsi pemeringkatan/penempatan label yang sama; adaptasi helper generik dari kandidat Shinko PR #74 ke branch ini tanpa menimpa PR #74. Dua lingkup rute lokal memperlihatkan detail pada HP; 16 kandidat dinilai melalui raycast mesh aktual, label disembunyikan bila anchor tidak terbukti terlihat, potongan tetap edukatif. Clock flow memakai save/restore/seek kanonis dari kandidat #74; tidak menambah shader atau salinan model. Default fokus mempertahankan konteks; isolasi hanya dipilih pengguna. Panel detail tertutup, kontrol play/seek/exit dan label tetap tersedia. Tes browser menangkap semua langkah desktop/HP dan memeriksa pemulihan fase, tidak mensyaratkan label terlihat palsu bila terhalang. Pemeriksaan sintaks JS lulus di alat, CI dan bukti visual tur baru belum lulus. Perlu rekonsiliasi helper bersama saat PR #74 diintegrasikan. QA independen/OEM masih UNVERIFIED; tidak mengubah katalog, akses, MAN/Yanmar atau Plate. Jangan nyatakan siap produksi sebelum pemeriksaan aktual.

### COOLER-HEATER-010 — kembali ke viewer Alur

Run 47090555278 gagal pada dua tes yang ikut memotong isi boot() setelah helper kamera dipindah. Batasi ekstraksi pada fungsi lengkap. Semua 21 tes model-review-stream lulus lokal. Hapus tiga sumber preview mandiri dari cabang aktif (tersimpan di 3cdf13d). Gunakan OwnerMachinePreview dan tur tujuh langkah. Verifikasi browser, sesi admin produksi dan QA independen masih terbuka.


### SHINKO-SHELL-QA-20261203 — bukti independen dan akses aktual

Head 01663b3: verify run 47116665560 dan Pages lulus. Artefak 15727054496 diverifikasi SHA-256 dan dinilai subagen QA independen: 26 frame tur desktop/HP, fallback, mode dan empat pasangan flow; tidak ditemukan FAIL visual kritis pada sampel. Shell berhasil dimuat dan Start menampilkan potongan serta kedua media di Alur situs utama dengan akun pemilik. Perketat barrier render Shell, tambah landscape kedua model dan tes transisi otomatis; hasil tes baru menunggu CI. [Cakupan, bukti dan batas](workspace/QA-SHINKO-SHELL-2026-12-03.md). PR74 belum boleh disebut tersedia di situs utama sebelum merge/deploy dan uji Shinko live. Worker terpisah masih FAIL; dashboard timeout, bukan bukti root cause. Tidak ada perubahan katalog/akses atau mesin lain.
# REVIEW-SEMUA-20261204 — kandidat seluruh mesin untuk review pemilik

Mandat terbaru 4 Desember 2026 (Asia/Jakarta): segera menuntaskan kandidat agar semua mesin dapat direview pemilik sebelum ditayangkan. Ini izin mengerjakan dan memasang preview privat di Alur asli; keputusan atas kandidat/revisi dan publikasi model tetap PENDING. Baseline `82281e1e85718c4f8d0d6f8c5731dfce9936b367`, branch tugas `chatgpt/review-semua-mesin`; pekerjaan PR #80 tidak diambil atau diaktifkan.

Lima model tambahan dipaketkan privat melalui adapter Object3D kanonis: DESMI NSLH, Taiko HD300B, purifier sumber berlabel Mitsubishi SJ-H (tetap ilustrasi umum), CAT 3512C dan JWP-26-C80. CAT/JWP statis dan Start tidak tersedia; jangan membuat gerak palsu. JWP mewakili 33/51 posisi parts list; jumlah pelat UNKNOWN dan applicability unit pemilik belum terkonfirmasi. Source/provenance/generator serta metadata hash tersedia pada paket `produksi/`; geometri JSON dan sumber HTML privat tidak dimasukkan ke repo/dist.

Plate mendapat dua jalur ilustratif FW/SW, tur sembilan langkah, bake full/lite dan koreksi normals planar terbatas. Flow hidden langsung terlihat ketika seek tur jeda. Anchor gasket memakai permukaan segitiga nyata, target tetap `gasket_02`. Yanmar R07 menampilkan semua route physical pada satu clock; filter media hanya emphasis. R06 acuan tidak diubah. HATLAPA memperbaiki cooling water default, nama 24 pin dan initial drawer landscape. Shared R12 memulihkan X-ray recipe saat tur dimulai dari 0%, lalu mengembalikan nilai pengguna pada exit. Tiga kamera MAN diperjelas; hanya tour/integrity manifest berubah, 43/45 blob identik. Seluruh temuan dan batas ada pada [laporan review](workspace/REVIEW-SEMUA-MESIN-2026-12-04.md).

Kamar Mesin diadopsi selektif dari PR #76 commit `aa8f3d8e8b45b52d17e084ab3313093fb3c7c3cd`, dengan provenance dan perbaikan lima temuan sumber serta dua framing. Mode native masuk sebelum renderer mesin individual, di iframe kanonis yang sama. 22 slot, 15 kartu, empat sistem, 49 rute standar lolos router; empat pipa varian Yanmar tetap putus karena port tidak tersedia. Zona FWG tidak ada; layout/DN dan banyak model masih representatif. Payload final SHA `6975b423ab1c0318dbfc41959b68e8211b6238ebbac727b655505e886f7d7297`; actual-loader fixture tiga viewport 16 PASS, kedua framing dikonfirmasi penilai lain. Bukan QA instalasi/OEM/HP fisik.

Migration actual `20261203183735_private_draft_geometry_review` menambah store kandidat terpisah dari produk. 21 blob draft (9.554.108 byte gzip) dan dua blob delta MAN (8.993 byte gzip) tersimpan serta dibaca balik dengan compressed SHA cocok. Role/RLS/nonadmin ditolak; empat produk katalog tetap sama. Bukti pada `workspace/qa/review-semua-2026-12-04/private-{draft-security,store-final}.json`. Engine Studio 1.1.3 mengikat integrasi lewat resource lock; kelulusan lock bukan kelulusan model.

Checkpoint sebelum deployment final: 270 tes utama, 114 tes Alur, 20 tes worker, tiga kontrak MAN dan DOM publisher/navigasi/library lulus lokal. Build bake aktual pernah lulus; build commit final/CI harus dicatat terpisah. Browser asli mencapai halaman masuk admin, belum ada sesi pemilik; jangan menyatakan login/viewer situs lulus dari fixture. Kode dituntaskan sebelum meminta langkah akses yang memang memerlukan pemilik. Screenshot internal tetap di luar commit publik; harness dan metadata QA memungkinkan reproduksi sesuai SHA.
