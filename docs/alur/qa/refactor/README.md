# QA perombakan Alur — 29 November 2026

Bukti ini berasal dari aset hasil build yang dilayani melalui Playwright fixture terisolasi, bukan login/admin atau produksi mesin di situs langsung. Emulasi HP bukan pengujian perangkat fisik. Versi sumber pada saat pemeriksaan masih checkout integrasi sebelum commit akhir.

- [Laporan semua viewport](browser-all-viewports.json): 1440×1000, 1280×800, 390×844, 360×800, 844×390; seluruhnya PASS tanpa galat JavaScript.
- [Pemeriksaan akhir](browser-final.json): sesudah koreksi header Artefak, 1280/390/844 PASS; build `index-Cr6xWS1i.js` / `index-wezDAzBX.css`. Koreksi diuji dengan batas teks/header/konten agar tidak bertumpuk.
- [Snapshot formulir produksi](production-panel-snapshot.json): build `index-CvOmCuQ9.js`, 1280×800 dan 390×844 PASS. Hasil uji, formulir mesin baru dan revisi katalog masing-masing mengirim snapshot v2 dengan graf/input/hash yang tepat; sumber revisi tetap berasal dari produk katalog dan histori lama tetap ada.
- [Laporan editor/template](canvas-templates.json): drag node, koneksi native, Enter membuka inspector, tiga template mempertahankan graf dan elemen kanvas, viewport tersimpan serta pulih setelah reload.

[Editor desktop](editor-desktop.png) · [Editor mendatar](editor-landscape.png) · [Artefak HP](artefak-hp.png) · [Template teknis desktop](template-technical-desktop.png) · [Template terang HP](template-light-hp.png).

Suite `tests/browser/alur-workspace.cjs` juga memeriksa panel produksi/local/login, GPT dan anggaran, pilihan versi Artefak, penolakan pembanding identik, link commit GitHub, clipboard/download handoff dan riwayat review fixture. POST produksi fixture diperiksa membawa brief v2, graf beserta koneksi/revisi, input, run ID dan SHA-256 yang tepat. Tidak ada job nyata dibuat.

Frame model pada suite Alur sengaja berisi fixture berlabel agar tes shell tidak menjadi uji GPU. Bukti GLB asli berasal dari `tests/browser/artifact-viewers.cjs`, terpisah dan dijelaskan pada [panduan Artefak](../../../../agensi/artefak/README.md). Semua bukti ini tidak menyatakan akurasi OEM, kelulusan katalog, atau kesiapan host worker.
