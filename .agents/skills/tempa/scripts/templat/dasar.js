/* __JUDUL__ — definisi lab Tempa (dari templat "dasar", __TANGGAL__).
 * Pasangan __ID__.py. Isi teks komponen dari bukti seri ini; k: true HANYA bila ada data katalog.
 * views/sudutQA boleh dihapus: lab menghitung kamera otomatis dari ukuran model.
 */
(function () {
  'use strict';
  const HS = 0.30, PI = Math.PI;

  TempaLab.daftar({
    id: '__ID__',
    judul: '__JUDUL__',
    catatan: 'Mesin baru dari templat Tempa. Semua ukuran masih ESTIMASI sampai bukti diisi.',
    data: { penuh: '__DATA__/__ID__.json', lite: '__DATA__/__ID__-lite.json' }, // relatif ke file ini
    potong: { n: [0, 0, 1], w: 0 },     // sama dengan CUT_PLANE di __ID__.py
    // sudutQA: { depan: { p: [...], t: [...] }, ... }   // isi dengan sudut foto referensi
    mesh: {
      rumah: { grup: 'rumah' }, tutup: { grup: 'tutup' }, bed: { grup: 'bed' },
    },
    bagian: {
      rumah: { n: 'Rumah (coran)', f: 'Isi fungsi dari bukti seri ini.', m: 'Besi cor (estimasi)', e: 'Belum ada bukti; templat.', k: false },
      tutup: { n: 'Tutup inspeksi', f: 'Isi fungsi dari bukti seri ini.', m: 'Besi cor (estimasi)', e: 'Belum ada bukti; templat.', k: false },
      bed: { n: 'Bed / dudukan', f: 'Isi fungsi dari bukti seri ini.', m: 'Baja fabrikasi (estimasi)', e: 'Belum ada bukti; templat.', k: false },
    },
    urai: { tutup: [0, 0.16, 0], rumah: [0, 0.05, 0], bed: [0, 0, 0] },
    labels: [
      { bagian: 'rumah', teks: 'Rumah', pos: [-0.1, HS + 0.13, -0.12], grup: 'rumah' },
      { bagian: 'tutup', teks: 'Tutup inspeksi', pos: [0, HS + 0.2, -0.05], grup: 'tutup' },
    ],
    catatanMode: {
      rakitan: 'Model terpasang. Ganti teks ini dengan penjelasan mesin yang sebenarnya.',
      urai: 'Komponen ditarik menurut urutan bongkar pasang.',
      potongan: 'Separuh depan dipotong; muka potong merah, rongga dalam besi cor.',
      animasi: 'Belum ada gerak untuk mesin ini.',
    },

    // bagian kecil yang dibuat di viewer (baut, mur, pelat nama); hapus bila belum perlu
    build(c) {
      const { G, mat, grp, addInst } = c;
      const baut = mat('baja_seng');
      for (const s of [-1, 1]) {
        addInst(grp('rumah'), G.nutGeom(0.019, 0.01, 0.006, 0.008), baut,
          c.polarPlaces(8, 0.14, PI / 8, 'x', [s * 0.25, HS, 0], [s, 0, 0]));
      }
      addInst(grp('tutup'), G.boltGeom(0.013, 0.006, 0.004, 0.02), baut,
        c.polarPlaces(4, 0.05, PI / 4, 'y', [0, HS + 0.12 + 0.047, 0], [0, 1, 0]));
      const plate = c.nameplate(['__JUDUL_PELAT__', ['TYPE', '—'], ['DATA', 'ESTIMASI']], 0.08, 0.045);
      plate.position.set(0.0, (HS - 0.2) / 2, -0.2015); plate.rotation.y = PI; grp('bed').add(plate); c.hideInCut.push(plate);
      return {};
    },
  });
})();
