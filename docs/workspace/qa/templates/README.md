# QA template workspace mesin — 29 November 2026

Pemilih terdaftar `studio-dark`, `light`, dan `technical` diuji melalui browser
Chromium dengan renderer software SwiftShader. Halaman memuat aset lokal
sesungguhnya melalui origin fixture terisolasi. Viewport HP adalah emulasi
ukuran layar, bukan pengujian perangkat fisik. Login, pembelian, publikasi,
izin pengguna, dan penyimpanan premium produksi tidak disentuh.

Hasil: **24 kasus utama lulus** (18 operasi × viewport dan 6 inspeksi
komponen/rakitan), masing-masing mengganti tiga template; **3 pemeriksaan
ulang terarah lulus** setelah koreksi visual landscape/Options. Enam tes
Node untuk registry, parity aset, dan integrasi premium juga lulus.

- `legacy-operation.json`: Shinko, MAN, Tanabe, dan Alfa Laval pada 1280×800,
  390×844, dan 844×390. Sebelum swap mesin dijalankan lalu dijeda dan X-ray
  diaktifkan. Tiap kasus mengganti ketiga template.
- `yanmar-operation.json`: Studio dan panel ringkas Yanmar pada ketiga ukuran
  viewport dengan mesin hidup dijeda dan X-ray aktif.
- `legacy-inspection.json`: empat mesin tersebut pada desktop dengan komponen
  dipilih dan eksplor rakitan aktif. Penyesuaian fokus kamera bawaan selesai
  sebelum baseline diambil.
- `yanmar-minimal-landscape-final.json`: pemeriksaan ulang panel ringkas di
  landscape; kanvas harus terlihat minimal 80px dalam viewport, tidak hanya
  mempunyai ukuran di luar layar. Panel kontrol menggulir sendiri.
- `yanmar-options-final.json`: panel Opsi pada template teknis dibuka dan
  batasnya diperiksa tetap di dalam viewport landscape, dengan gulir internal.
- `yanmar-landscape-final.json`: pemeriksaan ulang layout landscape setelah
  merapatkan kontrol menjadi dua kolom, menjaga area canvas tetap terpisah.
- `yanmar-inspection.json`: Studio Yanmar dengan injektor terbuka sebagai
  rakitan terurai, serta panel ringkas dengan satu komponen dipilih.

Setiap kasus memeriksa identitas canvas yang sama, state operasi/pilihan yang
identik, posisi/target/zoom kamera (toleransi numerik 1e-9), picker terlihat,
kanvas tidak runtuh, tanpa overflow horizontal, pilihan tersimpan setelah
reload, dan tanpa kesalahan JavaScript. Uji PelautSim juga membandingkan hash
buffer vertex geometri. Iframe premium tetap memakai `sandbox="allow-scripts"`;
parent hanya bertukar preferensi template terdaftar, tanpa membuka akses model.

Tangkapan layar pilihan memperlihatkan layout panel kiri terang, navigasi
atas teknis, preset Studio Gelap, serta tiga template di HP. Mereka merupakan
bukti tampilan, bukan penilaian akurasi komponen/animasi model. Model Yanmar
masih berstatus draf review; tes hash GLB dan 1.184 ID komponen lulus tanpa
perubahan aset geometri.

Ulangi dari akar repo:

```sh
node --test tests/viewer/machine-templates.test.mjs tests/viewer/premium-workspace.test.mjs
node produksi/yanmar-6aym-wet-r06/tests/model-api.mjs
QA_PREMIUM_DIR=/path/to/private-html node tests/browser/machine-templates.cjs
QA_PREMIUM_DIR=/path/to/private-html QA_WIDTHS=1280 QA_INSPECTION=1 node tests/browser/machine-templates.cjs
```

`QA_PLAYWRIGHT_MODULE` dan `QA_CHROMIUM` dapat menunjuk instalasi browser lokal;
`QA_CASES`, `QA_WIDTHS`, dan `QA_OUTPUT` membatasi/menyimpan run. HTML premium
hanya fixture privat lokal, tidak disalin ke folder bukti atau aset publik.
