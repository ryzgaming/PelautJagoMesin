# Pelaut Jago Mesin

Kelola halaman OrangMesin berbasis kartu, akses gratis/berbayar, harga dan template melalui Alur. Baca [panduan penerbitan](docs/alur/PENERBITAN.md).

Website, aplikasi Alur, alat produksi, agen/skill, serta model mesin disimpan menurut tanggung jawabnya. **Branch produksi website adalah `cloudflare-store`**. `main` diselaraskan sebagai mirror lewat fast-forward setelah CI lulus; pengaturan default GitHub belum dapat diubah melalui API. Paket Yanmar PR #42 sudah digabung. Alur sekarang memuat editor React Flow, Artefak GitHub, template UI dan integrasi snapshot/attempt produksi. Host worker belum disediakan: kode integrasi tidak berarti produksi otomatis sudah berjalan.

## Mulai dari sini

| Yang ingin dikerjakan | Buka |
|---|---|
| Perombakan dua bagian: OrangMesin + Alur, Artefak GitHub dan template UI | [Rencana dan status](docs/perombakan/README.md) · [Audit 49 branch](docs/perombakan/AUDIT.md) |
| Memulai produksi dengan AI berikutnya | [Instruksi adopsi dan prompt siap pakai](agensi/ADOPSI-AI.md) |
| Membuat mesin baru atau merevisi model mesin agar realistis (Tempa) | [Skill Tempa](.agents/skills/tempa/SKILL.md) · [Prompt untuk AI lain](agensi/ADOPSI-AI.md) |
| Model, master Blender, UI dan riwayat pembuatannya | [Produksi mesin](produksi/README.md) · [Daftar model](produksi/REGISTRY.json) |
| Semua keahlian, alat, profil agen, skill dan sumber kandidat | [Pusat Keahlian Orang Mesin](agensi/KEAHLIAN.md) · [Registri agensi](agensi/registri.json) |
| Prompt dan CLI produksi GPT | [Toolkit produksi](tools/gpt-production/README.md) |
| Artefak, versi sumber, preview dan serah terima lintas AI | [Panduan Artefak](agensi/artefak/README.md) |
| Protokol worker dan executor produksi | [Protokol](apps/alur-workflow/worker/README.md) · [Setup host/executor](apps/alur-workflow/worker/SETUP.md) |
| Editor Alur: mesin, agen, workflow, pengaturan dan beranda | [Sumber aplikasi](apps/alur-workflow/src/README.md) |
| Tampilan workspace dan bukti desain | [Standar workspace](docs/workspace/README.md) |
| Deployment, layanan dan cara menjalankan produksi | [Operasional](docs/operations/README.md) |
| Tes dan pemeriksaan struktur repo | [Panduan pengujian](tests/README.md) |
| Keputusan proyek dan alasan penataan | [Memori proyek](docs/PROJECT_MEMORY.md) · [Peta repo](docs/REPOSITORY.md) |

## Susunan repo

```text
apps/alur-workflow/   Aplikasi Alur; src/features dikelompokkan menurut fitur
agensi/              Indeks agen dan skill aktif, tanpa menyalin konfigurasinya
produksi/            Paket per mesin/revisi: model, runtime, ui-workspace, agensi
.agents/skills/      Skill kanonis yang dibaca alat
.codex/agents/       Profil agen Codex; konfigurasi di .codex/config.toml
.claude/skills/      Symlink ke skill kanonis
functions/           Adapter rute Cloudflare Pages
server/              Implementasi API commerce dan server pengujian
supabase/            Konfigurasi, Edge Function dan migrasi database
dist/               Aset/halaman website; dist/alur dihasilkan oleh build
tools/              Toolkit pembuat dan pemeriksa model
scripts/            Build, preview dan validator struktur
tests/              access, alur, commerce, viewer, integration, browser
docs/               Panduan, workspace/design dan operasional
```

## Menjalankan dan memeriksa

Gunakan Node 22+, npm dan Python 3.11+. Pasang Git LFS untuk mengambil berkas model besar; lihat [panduan pengambilan model](produksi/README.md).

```sh
npm ci
npm run check:repo
npm test
npm run test --workspace alur-workflow
npm run build
npm run dev
```

Build menghasilkan `dist/alur/` dan mempertahankan URL `/alur/`. `dist/`, `functions/` serta konfigurasi deployment tetap berada di lokasi yang diperlukan Cloudflare. Sumber model, master dan generator tetap di paket produksi. Build menyalin bahan viewer tervalidasi ke `dist/alur/artifacts/` untuk preview admin; master/arsip besar tetap di GitHub. Yanmar tetap draf review dan belum masuk katalog.

## Batas perubahan

Ubah tampilan Yanmar di `produksi/yanmar-6aym-wet-r06/ui-workspace/`; model/datanya berada di folder `model/` dan kode mekanisme di `runtime/` yang sejajar. `agensi/` di dalam paket mesin adalah arsip bukti versi tersebut, sedangkan [agensi akar repo](agensi/README.md) menunjuk alat aktif untuk pekerjaan berikutnya. Ikuti [AGENTS.md](AGENTS.md) sebelum mengubah sumber.
