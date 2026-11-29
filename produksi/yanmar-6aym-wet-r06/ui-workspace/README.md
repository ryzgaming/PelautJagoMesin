# UI Workspace

Buka folder paket melalui server HTTP, lalu masuk ke
[Studio](./index.html) atau [panel ringkas](./minimal.html). Dari akar
paket dapat dijalankan `python3 -m http.server 8080 --bind 127.0.0.1`,
lalu buka `http://127.0.0.1:8080/ui-workspace/`. Modul browser memakai
HTTP untuk membaca manifest dan model.

- `index.html`, `studio.js`, dan `assets/studio.css` berisi antarmuka
  Studio Gelap dan lembar rakitan. Jalur `?view=operation`,
  `?view=drives&drive=starter-pinion`, dan
  `?part=INT-FUELINJ-61&view=section` masih dapat dibuka.
- `minimal.html`, `minimal.js`, dan `minimal.css` menunjukkan
  antarmuka pengganti. Halaman mengimpor sesi model sendiri dan memakai
  perintah publik yang sama.
- `presentation.js` mengatur tautan perbandingan, rekaman browser dan
  laporan. Bahan QA dan diagram referensi berada di `../agensi/`. Folder `assets/` UI hanya menyimpan gaya Studio dan kode antarmuka diagram.
- Runtime dan algoritme simulasi berada di `../runtime/`. Inventaris, daftar suku cadang, manifest model, dan kedua GLB berada di `../model/`.
  Lihat [kontrak runtime](../runtime/README.md) saat membuat
  antarmuka baru. Aset model dapat diverifikasi kembali dari akar
  paket dengan `node tests/model-api.mjs`.

## Template tampilan pada sesi yang sama

Pemilih **Tampilan** pada Studio dan panel ringkas menyediakan `studio-dark`
(navigasi bawah), `light` (panel kiri pada desktop), dan `technical` (kontrol
atas pada desktop). Pada HP susunannya menyesuaikan ruang layar; seluruh
kontrol mesin tetap tersedia. Pilihan disimpan sebagai preferensi UI di
browser. Berpindah template tidak memuat ulang GLB, mengganti canvas, membuat
sesi baru, menjalankan ulang mesin, atau mengubah status review/katalog.

`assets/machine-templates.js` dan `assets/machine-templates.css` adalah salinan
portabel **persis** dari sumber kanonis repo `dist/assets/machine-templates.*`.
Ubah sumber kanonis dahulu lalu salin kedua berkas ke paket. Tes
`node --test tests/viewer/machine-templates.test.mjs` dari akar repo menolak
salinan yang berbeda. Salinan ini sengaja berada di folder UI agar paket dapat
dijalankan sendiri tanpa bergantung pada situs publik.

Registry versi 1 membatasi pilihan pada tiga ID terdaftar dan capability
`viewport`; tidak menerima URL skrip atau CSS dari input pengguna. Adapter UI
memasang `root.machineTemplates` dengan `setTemplate(id)`, `inspect()`,
`whenSettled()`, `subscribe(listener)`, dan `unmount()`. Pelepasan adapter hanya
melepas pemilih/listener miliknya, bukan sesi mesin. Adapter menjaga posisi
kamera dan target selama perubahan ukuran layout; status operasi, pilihan
komponen, X-ray, dan rakitan tetap berada pada sesi runtime yang sama.

Pemeriksaan browser repo `tests/browser/machine-templates.cjs` memuat aset
lokal melalui fixture terisolasi, mengganti ketiga template, membandingkan
state dan identitas canvas, serta memeriksa persistensi dan viewport desktop,
HP, dan landscape. Untuk model PelautSim lama tes juga menghitung hash buffer
geometri. `tests/model-api.mjs` tetap menjadi pemeriksaan hash GLB Yanmar.
