---
name: penjaga-konteks-orangmesin
description: Menjaga keputusan pemilik, versi sumber, keahlian, bukti dan revisi terbuka Orang Mesin lintas sesi dan AI; sebelum dan sesudah pekerjaan.
---

# Penjaga konteks Orang Mesin

Adaptasi repo dari aturan aktif, memori proyek, session-memory dan revision-tracking. Isi asli skill eksternal dengan nama ini belum ditemukan; ini versi repo baru, bukan ekspor identik.

## Sebelum pekerjaan

Baca [AGENTS.md](../../../AGENTS.md), [memori proyek](../../../docs/PROJECT_MEMORY.md), [peta repo](../../../docs/REPOSITORY.md), [pusat keahlian](../../../agensi/KEAHLIAN.md), [registri agensi](../../../agensi/registri.json), [registri mesin](../../../produksi/REGISTRY.json) dan [registri artefak](../../../agensi/artefak/registry.json). Verifikasi branch/commit, status review/publikasi, hash, varian, batas tugas dan kemampuan alat. Jangan menyamakan catatan chat, arsip, rencana atau kandidat dengan fitur aktif.

## Selama pekerjaan

Catat subagen nyata, tanggung jawab, sumber, checkpoint, berkas, hash, keputusan dan gap. Satu koordinator bukan banyak agen. Token, data sesi privat dan aset premium tidak boleh dipublikasikan. Rekonsiliasi keahlian baru sekali di sumber kanonis; pakai ulang profil yang sesuai. Jangan duplikasi skill/runtime/GLB atau mengubah arsip. Patuhi cloud-only, free-tier, satu website.

## Sesudah pekerjaan

Catat base SHA, hasil aktual, tes, temuan, status implementasi/CI/deployment/QA visual dan langkah berikut. Perbarui memori proyek untuk keputusan lintas mesin; bukti mesin di paket revisi. Untuk keahlian baru, catat asal, versi, konflik, bukti, status dan registri; uji discovery/packet worker. Jangan menyatakan PASS tanpa bukti. Skill bukan automasi latar belakang; notifikasi memerlukan permintaan dan layanan nyata.

Modul sumber: [session-memory](../../../produksi/yanmar-6aym-wet-r06/agensi/skills-cloud/orang-mesin-3d-presisi/references/session-memory.md), [revision-tracking](../../../produksi/yanmar-6aym-wet-r06/agensi/skills-cloud/orang-mesin-3d-presisi/references/revision-tracking.md).
