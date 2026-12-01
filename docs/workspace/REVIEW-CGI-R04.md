# R04 CGI — kandidat visual, bukan model OEM baru

Baseline PR #51 commit 02e42f24c8917cf6d6ddc88ba134846246e794e4. Pustaka efek Yanmar PR #41 telah di-merge dan shader flow-ribbons memang sudah ada di R04. Tidak mengganti mesin atau mengulang pemodelan. R04 CGI adalah turunan tampilan server dari payload privat R04 terverifikasi; endpoint memerlukan admin, memeriksa SHA-256 yang sudah dipatok dan menolak perubahan kontrak. R04, R03, R02 tetap utuh. Tidak ada model, sumber premium, token atau payload privat baru di repository publik.

## Perubahan

- PBR: kalibrasi pencahayaan studio, eksposur dan refleksi tanpa mengubah properti material asli.
- Flow: profil optik dan kepadatan gelombang sesuai panjang lintasan, air/oli/fase ringan/fase berat dibedakan; atribut warna termal interpolasi hanya bila data relatif memang berubah. Tidak mengubah jalur, clock, posisi, timing atau animasi asli. Tidak ada pembakaran buatan. Pita dan suhu tetap ilustrasi.
- CPU fallback: transparansi shell satu lapis dengan pengujian kedalaman, bukan pola titik; resolusi maksimum 960; garis aliran berlapis dan putus-putus bila geometri belum terverifikasi. Ini bukan rendering PBR atau CFD.
- Alur: pilih R04 CGI pada panel Mesin / Model & versi / Preview. Bandingkan R04 asli.

## Hasil uji di cloud pada arsip privat R04 yang diberikan pemilik

Ketiga payload JSON HTML tetap identik byte demi byte setelah adaptasi. Hash GLB cocok dengan catatan R04. Jumlah kelompok: 71 Tanabe, 118 Alfa, 93 Shinko. Chromium 144 melalui Playwright, ukuran 1280×800 dan 390×844, fase tetap 10 detik, kamera bawaan identik. File dan localhost navigation diblokir; halaman diuji dengan set_content dari file yang diberikan. WebGL tidak tersedia; fallback CPU aktif. Tidak ada error JS/konsol pada 12 pemuatan yang diperiksa. Semua 6 kasus kandidat mempertahankan jeda/lanjut/reset; jumlah jalur aktif pada fase 10 detik: Tanabe 7, Alfa 5, Shinko 1. Lembar frame kedua viewport diperiksa secara visual: shell lebih bersih, fase berat Alfa berwarna biru. Tidak ada klaim FPS atau kelancaran HP fisik. Tidak ada gambar atau aset model premium di repo ini.

Status GPU / GLSL compilation / visual realism WebGL: UNVERIFIED. Status QA independen multi-agent: UNVERIFIED (runtime chat tidak memiliki peluncur subagen aktif). Uji login pada deploy nyata: UNVERIFIED. Audio, model separasi volumetrik aktual, seluruh detail OEM dan perbaikan geometri baru tidak termasuk lingkup ini. Tidak boleh diberi status approved/published berdasarkan uji CPU. Kode dan tes endpoint/panel disiapkan untuk review, CI perlu diperiksa.

Pekerjaan berikutnya: QA independen dengan GPU yang diizinkan, cek tampilan di desktop/HP fisik, pertahankan estimasi rute, audit warna termal dan perf. Periksa fase sebelum start, semua rute aktif dan reset. Perubahan material/animasi berikutnya harus mengikuti kontrak model/runtime/UI.
