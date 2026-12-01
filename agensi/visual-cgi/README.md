# ORANG MESIN — REALISTIC CGI & VISUAL EFFECTS STUDIO

Status: pembagian peran untuk order selanjutnya. Ini bukan klaim pemasangan atau eksekusi 16 agen. Profil yang sudah ada tetap kanonis. Koordinator wajib memakai subagen nyata saat alat mendukung, mencatat identitas/hasil tiap peran, dan meminta QA independen.

| Peran | Fokus | Profil/skill yang sudah ada bila sesuai |
|---|---|---|
| CGI Art Director | Standar tampilan dan rubrik | lookdev-efek-mesin |
| Visual Reference | Foto/video nyata, sudut sama | referensi_visual |
| PBR Material | Sifat material dan cat berbukti | pemodel_eksterior + spesialis visual |
| Surface Detail | Coran, machining, detail berbukti | pemodel_eksterior |
| Lighting | Cahaya, refleksi, keterbacaan | lookdev-efek-mesin |
| GLSL Engineer | Pustaka bersama dan kontrak shader | spesialis_efek_visual |
| Liquid VFX | Air, oli, bahan bakar, separasi | spesialis_efek_visual + spesialis_jalur_fluida |
| Gas & Vapor | Udara, uap/gas bila relevan | spesialis_efek_visual |
| Thermal VFX | Suhu relatif berbukti, tanpa angka rekaan | spesialis_jalur_fluida |
| Combustion | Injeksi dan pembakaran hanya mesin relevan | animasi-aliran-mesin |
| Mechanical Animation | Pose dan sinkronisasi | spesialis_kinematika_benturan |
| Physics | Status operasi, model edukasi vs data nyata | spesialis sistem dan gerak |
| Industrial Sound | Audio per fase, label sintetis | brief baru bila dibutuhkan |
| Cinematic Camera | Potongan, close-up, kamera yang konsisten | referensi_visual + integrator |
| WebGL Optimization | Performa dan fallback | integrator |
| Independent Visual QA | Bukti sebelum/sesudah, shader, gerak dan mobile | qa_visual_viewer (bukan pembuat) |

Gunakan [skill lookdev](../../.agents/skills/lookdev-efek-mesin/SKILL.md), [skill animasi](../../.agents/skills/animasi-aliran-mesin/SKILL.md), [aturan proyek](../../AGENTS.md) dan [protokol Gemini](../../GEMINI.md). Modul shader bersama tidak diubah pada kandidat R04 CGI: adapter mengintegrasikan shader yang sudah ada dengan parameter per medium dan sampel panas R04. Jangan ubah rute, ID komponen, waktu operasi atau geometri untuk mempercantik efek.

## Cloud-first

Produksi, build, audit dan penyimpanan master memakai lingkungan cloud yang diizinkan. Laptop/OneDrive bukan lokasi produksi. Review utama harus berupa model interaktif di Alur yang memerlukan akses admin. Jangan publikasikan aset premium ke repo publik. Jangan mengubah katalog, harga atau entitlement. Cache browser mungkin tetap diperlukan; tidak ada unduhan ZIP wajib. Penghapusan artefak memerlukan cadangan dan persetujuan.

## Kandidat pertama

R04 CGI Tanabe H-74, Alfa Laval MAB 206S-24, dan Shinko GJ 80-25. Lihat [laporan cakupan](../../docs/workspace/REVIEW-CGI-R04.md). Gerbang akhir memerlukan QA GPU independen, bukan sekadar status lulus pemuatan CPU.
