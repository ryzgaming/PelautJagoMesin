# Panel semua mesin, tambah ke halaman, dan Sampah

## Implementasi

- Seluruh mesin memiliki Preview, Versi & sumber, Lanjutkan dengan AI, dan Publikasi & akses. Empat mesin katalog lama memakai panel bersama; Yanmar mempertahankan viewer versi yang dipatok. Artefak/sesi belum lengkap menampilkan kondisi sebenarnya.
- Metadata katalog dibuat saat build dengan tautan GitHub ke commit penuh. Shinko memiliki snapshot sumber repo; runtime premium tersimpan privat dan tidak diberi versi/hash/jumlah komponen rekaan.
- Preview mesin lama memakai sesi HttpOnly Alur, pemeriksaan admin serta akses commerce, kemudian iframe `sandbox="allow-scripts"`. Dimuat hanya setelah klik. Template preview tidak memodifikasi publikasi/model.
- Tambahkan ke halaman membuka pengaturan kartu draf; kartu lama dipakai kembali. Kandidat perlu review versi dan pendaftaran sebelum pengaturan halaman.
- Hapus mesin memindahkan ke Sampah persisten; Pulihkan mengembalikan kartu tersembunyi. Mesin yang masih tayang ditolak. Hapus dari halaman hanya menghapus kartunya.
- Tidak ada model, file GitHub, sesi, pesanan atau entitlement yang dihapus. Tidak ada mesin pemilik yang sengaja ditambah/dihapus/dipublikasikan selama implementasi.

## Validasi

- `npm test`: 208 tes lulus, termasuk otorisasi preview dan transaksi Sampah.
- `npm run test --workspace alur-workflow`: 111 tes lulus, termasuk validasi sumber katalog.
- `npm run test:machine-library-dom`: panel empat katalog/incomplete/sesi, akses preview saat diklik, sandbox, perubahan template tanpa reload model, layar penuh fallback, retry/kedaluwarsa respons, tambah kartu, review, trash/restore, konflik dan tidak memublikasikan otomatis.
- `npm run test:publisher-dom` dan `npm run test:alur-navigation-dom`: regresi penerbitan, navigasi, state, dan siklus sesi lulus.
- `npm run check:repo`, `npm run build`, dan pemeriksaan hash model saat build lulus.
- Migrasi `20261129181843_machine_library_trash.sql` sudah diterapkan; pemeriksaan baca memastikan hash/revisi draf dan publikasi tetap sama, empat produk dan satu sesi tidak berubah, arsip masih kosong. RLS/grant diperiksa; tabel arsip tidak dapat dibaca langsung oleh authenticated/anon.

Pengujian UI memakai DOM dengan fixture, bukan renderer browser/WebGL atau perangkat HP. Tidak mengklaim screenshot atau login produksi pemilik. Handoff tetap manual; belum ada host worker baru.
