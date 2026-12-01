# Panduan penyempurnaan simulator

Untuk memulai mesin baru atau mengadopsi proyek dengan AI lain, baca [instruksi adopsi AI](agensi/ADOPSI-AI.md). Terapkan pemetaan jenis mesin, kelengkapan komponen dan gerbang QA-nya sebelum memakai contoh Yanmar sebagai acuan.

## Arah produk terbaru — 29 November 2026

Keputusan ini memperbarui arahan tampilan tunggal sebelumnya. Baca [rencana perombakan](docs/perombakan/README.md), [audit branch](docs/perombakan/AUDIT.md) dan [kontrak rancangan](docs/perombakan/KONTRAK.md). Dua bagian utama: **OrangMesin** untuk pengunjung/katalog/workspace; **Alur** sebagai admin halaman, harga/akses, penjualan, artefak dan workflow berbasis node seperti n8n. Keputusan terbaru 30 November 2026: halaman publik dan pratinjau memakai desain awal “Engineering. Reimagined.”; konsep Linktree tetap pada pengelolaan profil/kartu, harga dan publikasi di Alur; baca [panduan penerbitan](docs/alur/PENERBITAN.md). Draf dan publikasi dipisahkan, harga diperiksa server, dan model baru tetap memerlukan review pemilik. Produksi mesin adalah workflow di Alur. Artefak (model, versi, preview, QA, handoff) berada di dalam Alur dan menunjuk sumber GitHub yang bisa dilanjutkan GPT, Claude, Gemini atau alat lain sesuai kemampuan/izin aksesnya.

Template UI mesin dan Alur merupakan dua kelompok terpisah dari model, runtime dan state graf. Alur membuka pengelolaan Halaman sebagai bawaan pengguna baru. Editor workflow memakai React Flow; saat masuk Workflow, kanvas menjadi tampilan awal desktop dan HP, tanpa halaman Tahapan terpisah. Tiga preset Alur dan adapter template mesin telah diimplementasikan. Pertukaran UI wajib mempertahankan sesi mesin, graf, draf dan viewport. Artefak GitHub ada pada tab Alur, dengan versi Yanmar, perbandingan, tautan sumber dan serah terima manual; baca [panduan Artefak](agensi/artefak/README.md).

Produksi dari Alur mengirim brief v2 dengan snapshot graf/input/hash dan protokol attempt node persisten. Baca [panduan worker](apps/alur-workflow/worker/README.md) sebelum menjalankannya. Host worker belum disediakan pemilik: integrasi kode dan migrasi database bukan bukti worker hidup atau agen eksternal sudah mengeksekusi tugas. Jangan memberi status berhasil hanya karena instruksi agen telah disusun.

Sebelum bekerja, verifikasi branch/commit. Jalur produksi adalah `cloudflare-store`; `main` diselaraskan sebagai mirror lewat fast-forward setelah CI lulus. Pengaturan default GitHub belum berhasil diubah melalui API, sehingga jangan menganggap default branch sebagai deployment. PR #41, #42 dan #43 sudah digabung. Peta 49 head awal yang diarsipkan serta 46 branch pekerjaan yang dibersihkan ada di [arsip branch](docs/perombakan/branch-archive.json); [audit awal](docs/perombakan/AUDIT.md) bersifat historis. Gunakan branch tugas yang sesuai, bukan branch permanen per AI/mesin. Simpan sumber, hasil dan handoff pada commit/aset GitHub yang dapat diambil kembali. Pertahankan status review terpisah dari katalog dan aturan akses.

## Batas folder model dan workspace

Keputusan pemilik 29 November 2026: folder model hanya memuat model/data; UI harus terpisah. Paket aktif menggunakan `model/` (GLB/Blend/JSON), `runtime/` (pemuat/render, mekanisme, efek/audio), `ui-workspace/` (HTML/CSS/kontrol), serta `agensi/produksi`, `agensi/referensi`, dan `agensi/qa` sesuai fungsinya. Jangan memasukkan kode UI/runtime/generator ke folder model atau menyimpan model/BOM/laporan QA di UI. Arsip lama tetap utuh; perubahan tata letak aktif harus memiliki peta migrasi, checksum dan pengujian pemuatan.

## Peta kerja repo

Baca [peta repo](docs/REPOSITORY.md), [agensi aktif](agensi/README.md) dan [daftar model](produksi/REGISTRY.json). Sumber Alur dikelompokkan di `apps/alur-workflow/src/features/`; panduan toolkit ada di `tools/gpt-production/docs/`. Skill/agen tetap pada lokasi autodiscovery `.agents/`, `.codex/`, `.claude/`. Paket per mesin memisahkan model, UI dan arsip agensi. Jangan memperbarui arsip historis ketika mengedit konfigurasi aktif. Setelah memindahkan berkas, jalankan `npm run check:repo` dan tes yang terdampak.


## Standar UI Alur

Arah Alur terbaru memakai kanvas React Flow, identitas graphite/hijau limau OrangMesin dan pilihan Studio Gelap, Studio Terang, atau Teknis. HP juga membuka kanvas; penambahan langkah dilakukan melalui Tambah langkah. Inspector mempunyai ruang layout sendiri pada desktop dan drawer pada HP. Baca [panduan Alur](docs/alur/README.md) dan bukti QA terkurasi sebelum mengubah perilaku. Tema Alur terpisah dari model/runtime dan template workspace mesin.

Keputusan pemilik terbaru: seluruh katalog, artefak dan hasil sesi dikelompokkan dalam **Mesin** (`mode=mesin`). Halaman Produksi beserta panelnya, Tahapan, dan Beranda produksi dihapus dari UI. Produksi tetap dikirim melalui Workflow → Uji alur; Tambah langkah tetap menjadi tempat pemilihan langkah. URL lama diarahkan ke Mesin, Tahapan ke Kanvas, dan Beranda ke Halaman. Jangan menghapus data pekerjaan, model, API, status review atau aturan publikasi ketika menyederhanakan UI. Halaman mengelola profil/konten/tampilan publik; Mesin mengelola model, versi dan publikasi model. Semua mesin memakai panel Preview, Versi & sumber, Lanjutkan dengan AI serta Publikasi & akses. Metadata yang belum tersedia harus disebutkan, bukan dibuat-buat. Tambahkan ke halaman membuka draf, bukan menerbitkan otomatis. Hapus mesin memindahkan ke Sampah server; jangan menghapus sumber model, pekerjaan atau akses pembeli. Mesin yang masih dipublikasikan harus disembunyikan dan perubahan ditayangkan sebelum dapat dipindahkan ke Sampah. Pengaturan menjadi pusat kategori umum, tampilan, halaman/akses, AI/pekerja, integrasi dan akun. Draf penerbitan dan pengaturan yang belum disimpan harus bertahan saat berpindah halaman.

## Standar UI workspace mesin lintas sesi

**Aturan mutlak pemilik — model di dalam Alur:** setiap mesin yang sudah mempunyai model harus menampilkan model 3D interaktif langsung di **Alur → Mesin → Model & versi → Preview**. Tautan eksternal, gambar statis, atau kartu “Buka workspace” saja tidak memenuhi permintaan penambahan mesin. Impor sumber/aset melalui akses yang sah, simpan model/data, runtime, UI dan agensi secara terpisah, daftarkan versi serta checksum, lalu uji pemuatan pada URL preview bertingkat. Tautan asal hanya pelengkap provenance. Jika sumber belum tersedia, tandai pekerjaan belum selesai; jangan menyatakan model sudah ditambahkan hanya karena tautannya ada. Viewer tetap mengikuti autentikasi admin dan status review; penambahan preview tidak menerbitkan mesin ke katalog. Model prosedural sah tanpa GLB/Blender selama sumber nyata, data, dependensi dan kontrolnya tersedia; jangan mengarang master atau jumlah komponen.

- Sebelum membuat atau mengubah workspace mesin, baca [Standar Workspace Studio Gelap](docs/workspace/README.md) dan [memori proyek](docs/PROJECT_MEMORY.md).
- Preset kompatibilitas: **konsep nomor 2 — Studio Gelap** tetap dipertahankan bagi workspace yang sudah menggunakannya. Keputusan terbaru menambah pilihan template untuk semua mesin; jangan merusak runtime/model atau menganggap semua mesin sudah kompatibel hanya karena preset tersedia. Terapkan melalui kontrak adapter bersama.
- Workspace 3D memenuhi viewport, tema graphite gelap dengan aksen teal, navigasi mengambang di bawah berisi **Eksplor keseluruhan**, **Sistem**, **Pengoperasian**, dan **X-ray** secara berurutan, panel komponen/informasi dapat ditutup dan awalnya tertutup. Workspace dibuka dengan mesin terpasang. Mengetuk Eksplor keseluruhan membuka penggeser Jarak urai (0–100%, awal 50%) yang memisahkan rakitan utama mengikuti sumbu mesin. Gunakan warna cat eksterior berdasarkan foto produk tiap seri dan pertahankan material logam atau karet yang terlihat. Tombol keempat, X-ray, menyalakan atau mematikan transparansi rumah mesin di semua tampilan, termasuk detail rakitan. Pertahankan pilihan X-ray saat berpindah mode. Sesuaikan kontrol untuk HP dan desktop.
- Pemilik menyetujui **Eksplor rakitan** untuk semua model. Gunakan implementasi bersama di [assembly-diagram.js](dist/assets/assembly-diagram.js) pada PelautSim, dan uji ketuk komponen → diagram bernomor → rapatkan → kembali untuk setiap mesin lama maupun baru.
- Ketentuan ini mengatur workspace mesin, bukan UI Alur, dashboard, geometri, atau hak akses. Pertahankan batas publik/premium dan penanda ketidakpastian model.
- Bandingkan tangkapan layar setiap mesin langsung dengan Shinko, termasuk respons premium pelanggan dan admin yang memiliki lapisan UI lama. Catat cakupan implementasi dan hasil uji per mesin. Standar yang terdokumentasi tidak berarti seluruh mesin sudah dimigrasi. Jangan mengganti arah desain ini tanpa arahan baru pemilik.

Katalog awal sebelum pengaturan pemilik melalui Alur menampilkan satu simulator gratis (Shinko GJ Simulator) dan tiga katalog premium (MAN L23/30H Mk3, Tanabe H-74, Alfa Laval MAB 206S-24). Panduan deployment dan pembayaran ada di [operasional](docs/operations/README.md). Jangan tambahkan lagi Taiko HD300B, Shinko GJ versi lama (`shinko-gj`), Mitsubishi SJ-H, atau DESMI NSLH ke dashboard tanpa permintaan pemilik.

## Skill Blender eksternal terkurasi

Untuk pekerjaan desain/revisi mesin, baca [Orang Mesin Blender Production](./.agents/skills/orangmesin-blender-production/SKILL.md) dan routing pada references/adoption.json. Skill mengadaptasi metode arjun988, EL4CTEO, mromidev, RobLe3 dan integrasi MCP yang dipatok commit. Dispatcher memberi modul sesuai profile ID ke subagen nyata; worker prepare menyertakan paket kepada 10 role untuk semua provider. Tidak mengeksekusi skrip upstream atau memasang addon secara otomatis. Cek Blender/API/backend dan lisensi terlebih dahulu. Aturan OEM, QA independen, cloud-only, shader ownership dan persetujuan katalog tetap berlaku. Status INSTRUCTIONS_ONLY bukan bukti agent execution.

## Tur animasi dan audit forensik

Untuk tur animasi edukasi, gunakan [Guided Tour Suite](agensi/subagents/om-guided-tour-suite/README.md), baca BRAIN/MEMORY/ROUTING-GRAPH, lalu pilih ID, datum, route dan fase dari model aktual. Validasi JSON melalui tour_validator.py, uji binding kamera/komponen dan clock runtime di browser; enam babak, potongan sebenarnya, badge estimasi/gerak lambat dan gangguan ilustratif. Jangan mengubah API OrangMesinFlow/Fire. R07 tiga mesin memakai adapter di functions/_shared dengan sumber kanonis di paket tur. Gunakan [Visual Forensics QA](agensi/subagents/om-visual-forensics-qa/CHATGPT-HANDOFF.md) pada gambar kamera/fase yang sama dan inventaris nyata. Lulus perbandingan visual/palet bukan sertifikasi OEM/ISO, dan anti-self-review tetap wajib. Tidak ada QA agen independen tanpa invocation dan bukti sebenarnya. Kedua registry-patch tetap deklaratif sampai rekonsiliasi PR #53; profil yang sudah ada tidak dihapus.

## Gerbang keterbacaan internal dan tur (R08)

Temuan pemilik R07 wajib ditangani sebelum review semua mesin: label di luar area model, potongan rumah default menjaga geometri internal utuh, X-ray memperlihatkan penutup bertingkat (termasuk bowl dan disc), kamera fokus lokal berdasarkan mesh aktual. Baca [VISIBILITY-GATE.md](agensi/subagents/om-guided-tour-suite/qa/VISIBILITY-GATE.md); tugaskan om_sp_annotation_layout, om_sp_section_cut_interaction, om-camera-choreographer dan om_qa_tour_visibility yang independen. Gunakan tes browser dan bukti visual sebelum/sesudah. Paket konteks worker bukan bukti agen bekerja. Pertahankan seluruh standar OEM, anti-self-review, akses privat, dan persetujuan katalog.

## Prioritas model 3D

Untuk produksi dengan GPT/Codex, baca [prompt produksi GPT](tools/gpt-production/PROMPT-GPT.md) dan [toolkit](tools/gpt-production/README.md). Panduan ini mengadopsi lampiran pemilik 28 November 2026; contoh Caterpillar dan hasil QA historis tidak menjadi bukti untuk mesin baru.

1. Pakai rekaman POV atau vlog mesin nyata untuk bentuk yang terlihat, serta foto, gambar potongan, dimensi, dan dokumen pabrikan untuk ukuran dan varian tepat. Jangan gunakan animasi 3D sebagai acuan bentuk. Daftar awal dan tingkat kecocokannya ada di `dist/referensi.html`.
2. Cocokkan skala, siluet, proporsi, volume utama, posisi poros, rumah, pipa, dan sambungan dari tampak depan, samping, atas, dan perspektif sebelum memperhalus detail.
3. Periksa model dengan material netral. Benahi bentuk dan hubungan komponen terlebih dahulu, lalu tambahkan detail geometri, material, tekstur, dan cahaya.
4. Jangan menyajikan bentuk atau ukuran rekaan sebagai data resmi. Pertahankan penanda estimasi visual di materi belajar.
5. Bandingkan hasil pada desktop dan ponsel. Periksa juga pemilihan komponen, mode bongkar, dan akses katalog saat WebGL atau pustaka 3D gagal.
6. **Wajib multi-agen (keputusan pemilik):** setiap pembuatan mesin dikerjakan oleh subagen nyata per peran. Riset dokumen, foto, dan video berjalan paralel. Exterior dan Internal Modeler terpisah. QA independen yang tidak ikut membuat model memeriksa render enam sudut (depan, belakang, kiri, kanan, atas, 3/4) terhadap referensi dari sudut yang sama dan berhak menolak. Satu pekerja yang mengerjakan semua peran sendiri tidak diterima. Rincian dan gerbang `review` ada di [README worker](apps/alur-workflow/worker/README.md#wajib-multi-agen-aturan-pemilik).

Untuk simulasi mekanisme, tugaskan `spesialis_kinematika_benturan` memetakan tiap mesh ke bagian diam/bergerak per kondisi operasi. Gunakan [register gerak dan pemeriksaan benturan](tools/gpt-production/docs/MOTION-QA.md) hingga pengujian viewer.

Untuk perpipaan, lorong cor dan animasi fluida, aktifkan agen lintas rakitan `spesialis_jalur_fluida` sesuai [petunjuk registrasi dan uji rute](tools/gpt-production/docs/FLOW-ROUTING.md).

### Alat animasi (wajib dipakai untuk animasi gerak dan aliran)

Skill repo ada di `.agents/skills/` (Codex memuatnya otomatis saat dibuka dari root repo; agen lain membaca SKILL.md-nya langsung):

- **`animasi-aliran-mesin`** — air pendingin, air laut, oli, bahan bakar, udara, gas buang dan **pembakaran** di viewer three.js. Modul `scripts/flow-ribbons.js` dan `scripts/combustion-glow.js`, gaya bersama `references/gaya-efek.json`, lab `scripts/lab.html`, demo `scripts/demo.html`, perekam QA `scripts/capture_flow.py`, palet `references/palet-media.md` (keluarga warna ISO 14726). **Codex dan Claude tidak mendesain efek fluida/pembakaran sendiri**; muat pustaka dan gaya ini, lalu sambungkan data mesin. Tampilan efek dipoles Gemini sesuai [GEMINI.md](GEMINI.md).
- **`blender-animasi-mesin`** — poros engkol, batang, piston, katup dan kamera tur di Blender. Rig kinematika `scripts/crank_rig.py`, strip frame `scripts/render_strip.py`. Angka gerak mengikuti register [MOTION-QA](tools/gpt-production/docs/MOTION-QA.md).
- **Blender MCP** — server `blender` di `.codex/config.toml` (`uvx mcp-for-blender`, mode aman, telemetri mati). Butuh Blender terbuka dengan add-on "MCP for Blender". Tool `look` menampilkan strip frame animasi; pakai untuk melihat hasil sebelum menyerahkan. Tanpa Blender GUI, pakai skrip headless di skill.

Agen perakit mesin tetap dilarang mendesain efek sendiri, sedangkan profil `spesialis_efek_visual` dan skill [`lookdev-efek-mesin`](.agents/skills/lookdev-efek-mesin/SKILL.md) digunakan khusus saat pemilik meminta pemolesan pustaka efek bersama di branch `gemini/efek-*`, mengikuti semua aturan [`GEMINI.md`](GEMINI.md).

Animasi tidak boleh diserahkan sebelum lembar frame (web) atau strip frame (Blender) dibuka dan dinilai. Rute aliran tetap berasal dari FLOW-ROUTING, bukan digambar demi estetika.

Pada produksi dan revisi model mesin, koordinator juga [menugaskan spesialis tiap rakitan](tools/gpt-production/docs/SPECIALISTS.md) sebelum memodelkan. Gunakan daftar dari `specialist-briefs`, teruskan subkomponen yang diharapkan kepada modeler, dan periksa komponen tersembunyi hingga dapat dipilih melalui viewer.

Untuk tugas pemodelan atau revisi bentuk mesin, gunakan agen proyek `referensi_visual` (foto), `pemodel_eksterior` (eksterior), dan `qa_visual_viewer` (QA independen). Ikuti [cara menjalankan agen](tools/gpt-production/docs/ROLE-PROMPTS.md#agen-proyek-untuk-kemiripan-dan-viewer). Koordinator meneruskan foto dan penanda, model dan hash, lalu temuan QA di antara tiga peran ini.

Dashboard ada di `dist/index.html`. `dist/shinko-gj-sim.html` memuat simulator Shinko yang akses langsungnya diperiksa middleware sesuai publikasi pemilik. Berkas premium ada di `premium-source/`; jangan menyalinnya ke `dist/` sebelum autentikasi dan pemeriksaan akses server siap. Build aktif memakai `scripts/check-build.mjs` dan `scripts/build-alur.mjs`; daftar perintah tersedia di README akar.

## Academy R09 — kurikulum dan QA

Untuk tur panjang gunakan [PEDAGOGY-GATE.md](agensi/subagents/om-guided-tour-suite/qa/PEDAGOGY-GATE.md), delegasikan dekomposisi kurikulum, sinkronisasi narasi dan audit kelengkapan kepada profil Academy yang terdaftar. Jangan menggantikan audit independen dengan bundle instruksi. Gate visibilitas R08 tetap berlaku.

## R10 review context, caption and fullscreen

Follow the updated Guided Tour Suite visibility and pedagogy gates: assembled context is default; close-up must not hide other meshes; explicit isolation resets on the next step. Current process caption stays outside the model and outside the scrollable detail pane. Native fullscreen or viewport fallback must retain the same authorized opaque iframe. Assign existing annotation-layout, camera choreographer and tour visibility QA roles; actual independent execution and evidence remain mandatory.

## Bahasa maritim niaga (R11)

Tugaskan om_sp_merchant_marine_engineering untuk terminologi, keterangan ringkas, narasi dan konsistensi prinsip kerja pada mesin kapal niaga. Baca [agensi/subagents/om-merchant-marine-language/SKILL.md](agensi/subagents/om-merchant-marine-language/SKILL.md); gunakan nama OEM/istilah kamar mesin yang tepat dan pertahankan bukti/ID. Reviewer pembelajaran independen harus memeriksa materi. Klik komponen menampilkan satu label, detail lengkap hanya bila diminta. Tidak ada klaim seluruh istilah OEM terverifikasi atau agen nyata aktif dari paket instruksi.

## R12 functional marine workspace — mandatory

Apply [agensi/subagents/om-guided-tour-suite/qa/FUNCTIONAL-OPERATION-GATE.md](agensi/subagents/om-guided-tour-suite/qa/FUNCTIONAL-OPERATION-GATE.md) for all new/revised machines. Assign the two registered instrumentation/control and independent functional QA profiles. Keep all prior OEM evidence, component coverage, motion, safety, visibility and owner-approval gates. The new system-only tour and simplified visible toolbar take precedence over earlier default long lessons or mandatory extra menu pages. Existing models must be migrated and tested individually; no universal PASS from three fixtures.
