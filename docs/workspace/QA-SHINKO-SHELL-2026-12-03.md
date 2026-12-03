# Shinko dan Shell-and-Tube — penyelesaian integrasi, 3 Desember 2026 WIB

## Revisi dan bukti

Runtime yang diperiksa: `01663b36e21b154c156d9fede9b03c68398a0996`, PR #74, dengan Shell-and-Tube PR #77 yang sudah digabung. [Run 47116665560](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47116665560) verify berhasil. [Artefak 15727054496](https://github.com/ryzgaming/PelautJagoMesin/actions/runs/47116665560/artifacts/15727054496), SHA-256 ZIP `22d73b0c0a12156dd4a8fbd5d7b5cbe7dd0310e525fe36bc5d627d0e3520f831`, diunduh dan hash diverifikasi.

Pemeriksa independen `qa_visual_viewer` membuka 26 frame tur desktop/HP (enam Shinko dan tujuh Shell pada masing-masing viewport), satu fallback, rakitan/potongan/urai/X-ray, dan empat set flow on/off/restored. Tidak ikut membuat runtime yang dinilai.

| Cakupan | Hasil |
|---|---|
| Label, leader, target dan kontrol pada frame tur | PASS pada sampel; terbaca dan berada di layar |
| Panah suction/discharge Shinko | PASS keterlihatan pada frame yang diperiksa |
| Dua media Shell, potongan tube bundle | PASS keterbedaan visual pada sampel |
| Flow on/off/restored | Perbedaan terlihat; ulangan on/restored nol piksel berbeda |
| Galat konsol empat viewport utama | Tidak tercatat pada artefak |
| Shell pada situs utama, akun pemilik | Koordinator membuka Alur, memuat preview, menjalankan Start; potongan dan kedua media tampil |
| Shinko revisi ini pada situs utama | Menunggu integrasi dan pemeriksaan langsung |
| Landscape dan transisi otomatis | Tes ditambahkan pada revisi berikut; belum diluluskan oleh bukti ini |

Overview Shell pada portrait relatif kecil; tur memperbesar target. Fokus Shinko di HP memotong sebagian motor/base, tetapi target dan rakitan tetangga terlihat. Tidak ada FAIL visual kritis baru pada sampel tersebut.

## Penutupan gap pengujian

`test_tempa_owner_viewer.py` kini menunggu pose Shell yang benar-benar dirender sebelum capture, sama seperti Shinko. Tambahan skenario 844×390 untuk keduanya dan transisi otomatis langkah pertama ke kedua melalui kontrol seek/play mempertahankan pemeriksaan pemulihan clock awal. Hasil CI revisi tes harus dilaporkan tersendiri; jangan memakai PASS 01663b3 untuk tes baru.

## Batas yang tetap berlaku

Shinko Tempa memakai konfigurasi mechanical seal, berbeda dari R04 gland packing. Jalur impeller/volute, kelengkapan internal motor, presisi OEM, seluruh fase gerak dan HP fisik belum diluluskan. Shell adalah rekonstruksi edukatif dengan ukuran estimasi dan suhu relatif, bukan solver termal. Integrasi ini tidak mengubah katalog, akses, MAN, Yanmar atau Plate.

Worker `workflow-bysup` gagal pada check yang terpisah; Pages dan verify berhasil. API check tidak memberikan error log. Repo kanonis memakai Pages; jangan membuat runtime Worker kedua untuk menghilangkan status merah. Pembukaan dashboard Cloudflare dalam sesi ini mengalami timeout, sehingga penyebab kegagalan terbaru belum diketahui.


## Temuan landscape dan perbaikan

Pemeriksaan browser pemilik pada viewport 844×390, Shell-and-Tube dalam preview layar penuh: kanvas tampil tetapi kontrol tur berada di bawah viewport; scrollbar terlihat. Aturan lama memaksa tinggi kanvas minimum 360 px di atas header/footer. Ini FAIL layout nyata, bukan sekadar kurang bukti.

Perbaikan dibatasi melalui class `tempa-reconstruction` setelah model berhasil dibuat. Pada layar pendek canvas memakai sisa tinggi, footer tetap di layar, dan detail landscape menggunakan kolom samping. Viewer legacy/MAN/Yanmar tidak mendapat override ini. Tes menilai bounding rectangle kontrol, stage dan footer tanpa auto-scroll, termasuk iframe 844×300 yang mewakili ruang setelah header Alur. Hasil browser revisi perbaikan menunggu CI; sintaks JS/Python/CSS lulus.

Perbaikan guard audit fastener dari sesi paralel pada 1f1f9ec dipertahankan: audit kini mengenali pemilihan model bersama dan identitas Shinko. Audit aktual exit 0; kontrol negatif tetap ditolak. Dashboard Cloudflare kemudian menampilkan halaman login, sehingga log Worker terbaru tetap belum dapat diperiksa.
