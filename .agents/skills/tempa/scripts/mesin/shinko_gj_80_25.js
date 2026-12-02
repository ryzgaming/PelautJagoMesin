/* Tempa · definisi lab Shinko GJ 80-25 (pompa sentrifugal end-suction di common bed).
 *
 * Pasangan mesin/shinko_gj_80_25.py: bentuk cor (SDF) dibake di sana; file ini menambah bagian kecil
 * yang lebih murah dibuat langsung di viewer (baut, mur, seal, bantalan, kopling, manometer, pelat nama)
 * plus teks penjelasan, posisi urai dan label. Satuan meter, sumbu poros = X, pusat poros y = HS.
 * Status data: lihat docstring file .py. Semua ukuran tanpa sumber katalog = estimasi visual.
 * Partikel air di mode Animasi hanya penanda arah untuk QA lab. Animasi aliran produksi WAJIB
 * memakai skill animasi-aliran-mesin (rute dari FLOW-ROUTING), bukan partikel ini.
 */
(function () {
  'use strict';
  const HS = 0.34, Y_DF = 0.27, DY0 = HS + Y_DF, PI = Math.PI;

  const PART = {
    casing: { n: 'Rumah pompa (volute casing)', f: 'Saluran spiral yang mengubah kecepatan air dari impeller menjadi tekanan, lalu mengarahkannya ke flens buang di atas.', m: 'Besi cor (estimasi)', e: 'Bore isap 100 mm dan buang 80 mm dari katalog; bentuk spiral dan posisi flens buang estimasi.', k: true },
    impeller: { n: 'Impeller tertutup 6 sudu', f: 'Memutar air dan melemparkannya ke luar. Sudu melengkung ke belakang terhadap arah putar.', m: 'Perunggu (estimasi)', e: 'Diameter kelas 250 mm ditafsirkan dari kode 80-25 (estimasi).', k: false },
    cover: { n: 'Tutup rumah pompa (casing cover)', f: 'Menutup sisi belakang casing dan menjadi ruang mechanical seal.', m: 'Besi cor (estimasi)', e: 'Estimasi dari susunan pompa end-suction yang umum.', k: false },
    seal: { n: 'Mechanical seal', f: 'Mencegah air bocor di sepanjang poros: muka karbon berputar menekan dudukan keramik yang diam.', m: 'Karbon, keramik, pegas baja tahan karat (estimasi)', e: 'Katalog mencantumkan kolom mechanical seal dan gland; detail estimasi.', k: true },
    sleeve: { n: 'Sleeve poros', f: 'Selongsong pelindung poros di daerah seal.', m: 'SUS304', e: 'Material SUS304 tercantum di daftar komponen katalog.', k: true },
    shaft: { n: 'Poros', f: 'Meneruskan putaran motor ke impeller lewat kopling.', m: 'Baja tahan karat (estimasi)', e: 'Ukuran estimasi.', k: false },
    bracket: { n: 'Braket & rumah bantalan', f: 'Menopang poros dengan dua bantalan bola dan menyambungkan pompa ke bed. Jendela samping untuk memeriksa seal.', m: 'Besi cor (estimasi)', e: 'Rumah bantalan tercantum di daftar komponen katalog; bentuk estimasi.', k: true },
    bearing: { n: 'Bantalan bola (2 buah)', f: 'Menahan beban radial dan aksial poros.', m: 'Baja bantalan, ukuran 6308 (estimasi)', e: 'Estimasi.', k: false },
    coupling: { n: 'Kopling fleksibel', f: 'Menyambung poros pompa dan motor. Bus karet meredam getaran dan sedikit ketidaksejajaran.', m: 'Besi/baja + bus karet (estimasi)', e: 'Estimasi.', k: false },
    guard: { n: 'Tutup kopling', f: 'Pelindung bagian yang berputar.', m: 'Pelat baja dicat (warna estimasi)', e: 'Katalog: tutup kopling hanya untuk pompa horizontal.', k: true },
    motor: { n: 'Motor induksi rangka 132M', f: 'Penggerak pompa. Sirip pendingin di rangka dan kipas di balik tutup belakang.', m: 'Rangka besi cor (estimasi)', e: 'Rangka 132M dibaca dari tabel dimensi katalog yang tata letaknya kurang jelas, jadi perlu dicek; daya dan putaran estimasi.', k: true },
    motor_terminal_lid: { n: 'Terminal box cover', f: 'Menutup kotak terminal motor dan melindungi sambungan kabel.', m: 'Cat mesin (estimasi)', e: 'Tutup terpisah pada rekonstruksi visual; bentuk, ukuran dan fastener belum diverifikasi OEM.', k: false },
    motor_terminal_gasket: { n: 'Terminal box gasket', f: 'Merapatkan sambungan cover dengan terminal box.', m: 'Gasket elastomer (estimasi)', e: 'Lapisan sambungan ilustratif; jenis bahan dan ketebalan aktual belum diketahui.', k: false },
    bed: { n: 'Common bed', f: 'Dudukan bersama pompa dan motor dengan 4 lubang baut jangkar Ø19.', m: 'Baja fabrikasi (estimasi)', e: 'Empat lubang Ø19 dari katalog; ukuran bed mengikuti baris tabel yang terbaca (perlu dicek).', k: true },
    pipe: { n: 'Pipa isap DN100 & pipa buang DN80', f: 'Instalasi kapal, bukan bagian pompa. Ditambahkan supaya tampil seperti di kamar mesin, lengkap dengan katup kupu-kupu.', m: 'Baja dicat (estimasi)', e: 'Ukuran mengikuti bore pompa 100/80 mm; sisanya estimasi.', k: false },
    gauge: { n: 'Manometer tekanan buang', f: 'Menunjukkan tekanan di sisi buang. Jarum naik saat pompa jalan.', m: 'Rumah krom, kaca (estimasi)', e: 'Estimasi.', k: false },
    drain: { n: 'Sumbat drain', f: 'Untuk mengosongkan casing sebelum dibongkar.', m: 'Baja (estimasi)', e: 'Sumbat drain tercantum di daftar komponen katalog.', k: true },
  };

  // ---------------------------------------------------------------- tekstur kanvas khusus mesin ini
  function gaugeFace(c) {
    return c.canvasTex(512, 512, (g, W) => {
      const m = W / 2;
      g.fillStyle = '#f4f2ec'; g.beginPath(); g.arc(m, m, m - 4, 0, PI * 2); g.fill();
      g.strokeStyle = '#1b1b1b'; g.fillStyle = '#1b1b1b';
      const a0 = PI * 0.75, a1 = PI * 2.25;
      for (let i = 0; i <= 50; i++) {
        const a = a0 + ((a1 - a0) * i) / 50, big = i % 5 === 0;
        const r1 = m - 30, r2 = r1 - (big ? 34 : 18);
        g.lineWidth = big ? 6 : 3;
        g.beginPath(); g.moveTo(m + r1 * Math.cos(a), m + r1 * Math.sin(a)); g.lineTo(m + r2 * Math.cos(a), m + r2 * Math.sin(a)); g.stroke();
        if (big) {
          g.font = '600 38px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          const rt = r1 - 70; g.fillText((i / 50).toFixed(1), m + rt * Math.cos(a), m + rt * Math.sin(a));
        }
      }
      g.strokeStyle = '#b3261e'; g.lineWidth = 10;
      g.beginPath(); g.arc(m, m, m - 36, a0 + (a1 - a0) * 0.6, a0 + (a1 - a0) * 0.7); g.stroke();
      g.font = '600 44px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.fillStyle = '#1b1b1b'; g.textAlign = 'center';
      g.fillText('MPa', m, m + 120);
      g.font = '500 28px "Barlow", Arial, sans-serif'; g.fillText('PRESSURE', m, m + 160);
    });
  }
  function grillTex(c) {
    return c.canvasTex(512, 512, (g, W) => {
      const m = W / 2;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, W);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(m, m, m, 0, PI * 2); g.fill();
      g.fillStyle = '#000';
      for (let r = 46; r < m - 22; r += 21) for (let k = 0; k < 4; k++) {
        const a = (k * PI) / 2 + 0.12, b = ((k + 1) * PI) / 2 - 0.12;
        g.beginPath(); g.arc(m, m, r + 13, a, b); g.arc(m, m, r, b, a, true); g.closePath(); g.fill();
      }
    }, false);
  }
  function arrowTex(c) {
    return c.canvasTex(256, 256, (g, W) => {
      g.clearRect(0, 0, W, W);
      g.fillStyle = '#c62b20';
      g.beginPath(); g.moveTo(128, 20); g.lineTo(220, 120); g.lineTo(160, 120); g.lineTo(160, 236); g.lineTo(96, 236); g.lineTo(96, 120); g.lineTo(36, 120); g.closePath(); g.fill();
    });
  }

  // ---------------------------------------------------------------- penanda arah air (lab saja)
  const PHI_T = (315 * PI) / 180, R3 = 0.132, r0v = 0.01, r1v = 0.034;
  const Rc1 = R3 + 0.6 * r1v;
  const C0 = [0, HS + Rc1 * Math.cos(PHI_T), -Rc1 * Math.sin(PHI_T)];
  const TAN = [0, -Math.sin(PHI_T), -Math.cos(PHI_T)];
  const C1 = [0, C0[1] + 0.055 * TAN[1], C0[2] + 0.055 * TAN[2]];
  const C2 = [0, HS + 0.185, 0], C3 = [0, HS + 0.255, 0];
  function bez(t) { const u = 1 - t; return [0, u * u * u * C0[1] + 3 * u * u * t * C1[1] + 3 * u * t * t * C2[1] + t * t * t * C3[1], u * u * u * C0[2] + 3 * u * u * t * C1[2] + 3 * u * t * t * C2[2] + t * t * t * C3[2]]; }
  function bezT(t) { const a = bez(Math.max(t - 0.01, 0)), b = bez(Math.min(t + 0.01, 1)); const l = Math.hypot(b[1] - a[1], b[2] - a[2]); return [0, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; }
  function waterPos(out, w, t) {
    const u = (t * 0.3 * w.sp + w.ph) % 1;
    const ro = w.rad, al = w.al;
    if (u < 0.3) { // isap: kaki tegak -> siku -> mendatar ke mata impeller
      const s = u / 0.3, L1 = 0.16, L2 = (PI / 2) * 0.15, L3 = 0.302, d = s * (L1 + L2 + L3);
      let px, py, tx, ty;
      if (d < L1) { px = -0.512; py = 0.03 + d; tx = 0; ty = 1; }
      else if (d < L1 + L2) { const a = (d - L1) / 0.15; px = -0.362 - 0.15 * Math.cos(a); py = HS - 0.15 + 0.15 * Math.sin(a); tx = Math.sin(a); ty = Math.cos(a); }
      else { px = -0.362 + (d - L1 - L2); py = HS; tx = 1; ty = 0; }
      const rr = ro * (d > L1 + L2 + 0.2 ? 0.042 - (d - L1 - L2 - 0.2) * 0.04 : 0.044);
      return out.set(px + rr * Math.cos(al) * ty, py - rr * Math.cos(al) * tx, rr * Math.sin(al));
    }
    const phiIn = Math.atan2(-Math.sin(al), -Math.cos(al));
    if (u < 0.48) { // lewat celah impeller
      const s = (u - 0.3) / 0.18, r0s = ro * 0.0379;
      const rho = r0s + (0.122 - r0s) * Math.pow(s, 0.85);
      const x = -0.06 * (1 - Math.pow(Math.min(1, s / 0.55), 1.5)) + (ro - 0.5) * 0.012 * s;
      const phi = phiIn + s * 1.9;
      return out.set(x, HS + rho * Math.cos(phi), -rho * Math.sin(phi));
    }
    const phiOut = phiIn + 1.9;
    let dphi = (((PHI_T - phiOut) % (2 * PI)) + 2 * PI) % (2 * PI);
    if (dphi < 0.8) dphi += 2 * PI;
    if (u < 0.8) { // keliling volute
      const s = (u - 0.48) / 0.32, phi = phiOut + dphi * s;
      const pp = ((((phi - PHI_T) % (2 * PI)) + 2 * PI) % (2 * PI));
      const r = Math.sqrt(r0v * r0v + (r1v * r1v - r0v * r0v) * (pp / (2 * PI)));
      const rho = R3 + 0.6 * r + ro * r * 0.7 * Math.cos(al);
      return out.set(ro * r * 0.7 * Math.sin(al), HS + rho * Math.cos(phi), -rho * Math.sin(phi));
    }
    const s = (u - 0.8) / 0.2; // nozzle buang lalu naik ke pipa
    if (s < 0.45) {
      const tb = s / 0.45, b = bez(tb), tg = bezT(tb), er = [0, -tg[2], tg[1]];
      const rr = (0.031 + 0.006 * tb) * ro;
      return out.set(rr * Math.sin(al), b[1] + er[1] * rr * Math.cos(al), b[2] + er[2] * rr * Math.cos(al));
    }
    return out.set(0.036 * ro * Math.sin(al), C3[1] + ((s - 0.45) / 0.55) * 0.5, 0.036 * ro * Math.cos(al));
  }

  // ---------------------------------------------------------------- definisi
  TempaLab.daftar({
    id: 'shinko_gj_80_25',
    judul: 'Pompa sentrifugal GJ 80-25',
    catatan: 'Rekonstruksi visual dari cuplikan katalog Shinko, bukan model resmi pabrikan.',
    data: { penuh: '../out/shinko_gj_80_25.json', lite: '../out/shinko_gj_80_25-lite.json' }, // relatif ke file ini
    potong: { n: [0, 0, 1], w: 0 },
    views: {
      rakitan: { p: [-0.78, 0.98, -1.72], t: [0.17, 0.37, 0.0] },
      urai: { p: [-0.42, 1.42, -2.72], t: [0.06, 0.47, 0.0], fit: 1.18 },
      potongan: { p: [-0.5, 0.78, -1.58], t: [0.0, 0.4, 0.03] },
    },
    // enam sudut QA (repo: depan, belakang, kiri, kanan, atas, 3/4). Depan = sisi isap (-X).
    sudutQA: {
      depan: { p: [-1.95, 0.42, 0.0], t: [0.2, 0.32, 0.0] },
      belakang: { p: [2.45, 0.42, 0.0], t: [0.2, 0.32, 0.0] },
      kiri: { p: [0.2, 0.45, -2.05], t: [0.2, 0.32, 0.0] },
      kanan: { p: [0.2, 0.45, 2.05], t: [0.2, 0.32, 0.0] },
      atas: { p: [0.2, 2.35, -0.001], t: [0.2, 0.25, 0.0] },
      tigaperempat: { p: [-0.78, 0.98, -1.72], t: [0.17, 0.37, 0.0] },
    },
    bayangan: [1.25, 0.72], bayanganX: 0.41,
    mesh: {
      casing: { grup: 'casing' }, cover: { grup: 'cover' }, bracket: { grup: 'bracket' },
      suction: { grup: 'suction', bagian: 'pipe' }, discharge: { grup: 'discharge', bagian: 'pipe' },
      motor: { grup: 'motor' }, motor_terminal_lid: { grup: 'motor_terminal_lid' }, motor_terminal_gasket: { grup: 'motor_terminal_gasket' }, guard: { grup: 'guard', sembunyiPotong: true }, bed: { grup: 'bed' },
      impeller: { grup: 'impeller' },
    },
    bagian: PART,
    urai: {
      suction: [-0.44, 0, 0], casing: [-0.28, 0, 0], discharge: [-0.28, 0.24, 0], impeller: [-0.14, 0, 0],
      cover: [-0.05, 0, 0], sealRot: [0, 0, 0], bracket: [0, 0, 0], bcover: [0.03, 0, 0], shaft: [0, 0, 0],
      hubP: [0.075, 0, 0], hubM: [0.15, 0, 0], motor: [0.22, 0, 0], motor_terminal_lid: [0.22, 0.075, 0], motor_terminal_gasket: [0.22, 0.035, 0], guard: [0, 0.22, 0], bed: [0, 0, 0],
    },
    sembunyiRakitan: ['impeller'],
    putaranVisual: 0.9, arahPutar: -1,
    labels: [
      { bagian: 'casing', teks: 'Rumah pompa', pos: [-0.02, HS + 0.19, -0.2], grup: 'casing' },
      { bagian: 'impeller', teks: 'Impeller', pos: [0, HS - 0.13, -0.02], bawah: true, grup: 'impeller' },
      { bagian: 'cover', teks: 'Tutup casing', pos: [0.06, HS + 0.2, -0.04], grup: 'cover', minor: true },
      { bagian: 'seal', teks: 'Mechanical seal', pos: [0.08, HS - 0.075, -0.02], bawah: true, grup: 'sealRot', minor: true },
      { bagian: 'bracket', teks: 'Braket bantalan', pos: [0.27, HS + 0.09, -0.04], grup: 'bracket' },
      { bagian: 'coupling', teks: 'Kopling', pos: [0.415, HS - 0.07, -0.02], bawah: true, grup: 'hubM' },
      { bagian: 'motor', teks: 'Motor 132M', pos: [0.68, HS + 0.2, -0.06], grup: 'motor' },
      { bagian: 'guard', teks: 'Tutup kopling', pos: [0.395, HS + 0.11, 0], grup: 'guard' },
      { bagian: 'pipe', teks: 'Pipa buang + katup', pos: [0, DY0 + 0.15, -0.1], grup: 'discharge' },
      { bagian: 'pipe', teks: 'Pipa isap', pos: [-0.27, HS - 0.07, -0.05], bawah: true, grup: 'suction', minor: true },
    ],
    catatanMode: {
      rakitan: 'Pompa terpasang di common bed, lengkap dengan pipa isap dan buang seperti di kamar mesin.',
      urai: 'Komponen ditarik sepanjang poros sesuai urutan bongkar pasang. Ketuk komponen untuk penjelasan.',
      potongan: 'Separuh depan dipotong. Muka potong dicat merah seperti alat peraga potongan sungguhan.',
      animasi: 'Impeller berputar searah jarum jam dilihat dari motor (diperlambat). Titik biru hanya penanda arah air untuk QA lab.',
    },

    build(c) {
      const { THREE, G, mat, clipOf, grp, rotor, tag, mesh, both, hideInCut, addInst, partMat } = c;
      const px = (n, r, ph, at, dir) => c.polarPlaces(n, r, ph, 'x', [at, HS, 0], dir);
      const py = (n, r, ph, at, dir) => c.polarPlaces(n, r, ph, 'y', [0, at, 0], dir);
      const R = (parent) => rotor(parent, [0, HS, 0]);
      const _up = new THREE.Vector3(0, 1, 0);
      const M = {
        steel: mat('baja_tahan_karat'), shaftSteel: mat('baja_poros'), sleeve: mat('sleeve_sus304'), sealSteel: mat('baja_seal'),
        carbon: mat('karbon'), ceramic: mat('keramik'), rubber: mat('karet'), gasket: mat('gasket'), boltPaint: mat('cat_baut'),
        zinc: mat('baja_seng'), coupling: mat('baja_gelap'), darkSteel: mat('baja_gelap'), plug: mat('sumbat'),
        gaugeBody: mat('rumah_manometer'), red: mat('cat_merah'), brass: mat('kuningan'), brg: mat('baja_bantalan'), fan: mat('plastik_kipas'),
      };
      const gCasing = grp('casing'), gCover = grp('cover'), gBracket = grp('bracket'), gSuction = grp('suction'), gDisch = grp('discharge');
      const gMotor = grp('motor'), gGuard = grp('guard'), gBed = grp('bed');
      const gSealRot = grp('sealRot'), gBCover = grp('bcover'), gHubP = grp('hubP'), gHubM = grp('hubM'), gShaft = grp('shaft');

      // mur topi impeller (ikut berputar bersama impeller SDF)
      const rImp = c.rotorOf.impeller;
      const nut = G.withAux(G.merge([G.hexPrism(0.03, 0.016), new THREE.SphereGeometry(0.0125, 24, 12, 0, PI * 2, 0, PI / 2).translate(0, 0.016, 0)]), 0.9);
      const nutMesh = new THREE.Mesh(nut, M.steel); nutMesh.rotation.z = PI / 2; nutMesh.position.set(-0.045, 0, 0);
      nutMesh.castShadow = true; rImp.add(nutMesh); tag(nutMesh, 'impeller');

      // poros + pasak
      const rShaft = R(gShaft), ch = 0.0007;
      const shaftProf = [[0, -0.066], [0.0105, -0.066], [0.012, -0.0645], [0.012, -0.045], [0.0175 - ch, -0.045], [0.0175, -0.045 + ch], [0.0175, 0.022], [0.02, 0.022], [0.02, 0.244], [0.024 - ch, 0.244], [0.024, 0.244 + ch], [0.024, 0.302 - ch], [0.024 - ch, 0.302], [0.02, 0.302], [0.02, 0.331], [0.0175, 0.331], [0.0175, 0.392 - 0.0015], [0.016, 0.392], [0, 0.392]];
      mesh(G.revolve(shaftProf, 40), M.shaftSteel, rShaft, 'shaft');
      const key = new THREE.Mesh(G.withAux(new THREE.BoxGeometry(0.036, 0.007, 0.01)), M.darkSteel);
      key.position.set(0.372, 0.0185, 0); rShaft.add(key);

      // sleeve (SUS304, katalog) + bagian seal yang berputar
      const rSeal = R(gSealRot);
      mesh(G.ring(0.02, 0.025, 0.022, 0.112), M.sleeve, rSeal, 'sleeve');
      mesh(G.ring(0.025, 0.036, 0.04, 0.048), M.sealSteel, rSeal, 'seal');
      const helix = new THREE.Curve();
      helix.getPoint = (t, tgt) => (tgt || new THREE.Vector3()).set(0.0485 + t * 0.0225, 0.0305 * Math.cos(t * PI * 2 * 5.5), 0.0305 * Math.sin(t * PI * 2 * 5.5));
      mesh(G.withAux(new THREE.TubeGeometry(helix, 220, 0.0021, 8, false)), M.sealSteel, rSeal, 'seal');
      mesh(G.ring(0.025, 0.037, 0.072, 0.082), M.sealSteel, rSeal, 'seal');
      mesh(G.ring(0.027, 0.034, 0.082, 0.0902), M.carbon, rSeal, 'seal');

      // bagian seal yang diam + pelat gland (ikut grup tutup casing)
      const sCov = new THREE.Group(); sCov.position.set(0, HS, 0); gCover.add(sCov);
      const seatG = G.ring(0.0265, 0.038, 0.0902, 0.1);
      both(mesh(seatG, M.ceramic, sCov, 'seal'), mesh(seatG, clipOf(M.ceramic), sCov, 'seal'));
      const gp = G.ring(0.0285, 0.075, 0.105, 0.117);
      both(mesh(gp, partMat.cover, sCov, 'seal'), mesh(gp, clipOf(partMat.cover), sCov, 'seal'));
      const orG = G.withAux(new THREE.TorusGeometry(0.0392, 0.0017, 8, 48).rotateY(PI / 2).translate(0.096, 0, 0));
      both(mesh(orG, M.rubber, sCov, 'seal'), mesh(orG, clipOf(M.rubber), sCov, 'seal'));
      addInst(gCover, G.nutGeom(0.017, 0.008, 0.005, 0.006), M.steel, px(4, 0.059, PI / 4, 0.117, [1, 0, 0]));

      // dua bantalan bola
      for (const xc of [0.2295, 0.3165]) {
        const bg = new THREE.Group(); bg.position.set(0, HS, 0); gBracket.add(bg);
        mesh(G.ring(0.0392, 0.045, xc - 0.0115, xc + 0.0115), M.brg, bg, 'bearing');
        mesh(G.ring(0.02, 0.0262, xc - 0.0115, xc + 0.0115), M.brg, bg, 'bearing');
        const balls = new THREE.InstancedMesh(G.withAux(new THREE.SphereGeometry(0.0074, 16, 10)), M.steel, 9);
        for (let k = 0; k < 9; k++) { const a = (k * 2 * PI) / 9; balls.setMatrixAt(k, new THREE.Matrix4().makeTranslation(xc, 0.0326 * Math.cos(a), 0.0326 * Math.sin(a))); }
        balls.castShadow = true; bg.add(balls); tag(balls, 'bearing');
      }

      // tutup bantalan + baut, nipel gemuk, pelat nama pompa
      const bcG = new THREE.Group(); bcG.position.set(0, HS, 0); gBCover.add(bcG);
      const bcProf = [[0.0245, 0.33], [0.039, 0.33], [0.039, 0.322], [0.0452, 0.322], [0.0452, 0.33], [0.069, 0.33], [0.0705, 0.3315], [0.0705, 0.3405], [0.069, 0.342], [0.0245, 0.342], [0.0245, 0.33]];
      const bcGeom = G.revolve(bcProf, 48);
      both(mesh(bcGeom, partMat.bracket, bcG, 'bracket'), mesh(bcGeom, clipOf(partMat.bracket), bcG, 'bracket'));
      mesh(G.ring(0.0178, 0.0246, 0.334, 0.3425), M.rubber, bcG, 'bracket');
      addInst(gBCover, G.boltGeom(0.013, 0.0055, 0.004, 0.012), M.boltPaint, px(6, 0.06, PI / 6, 0.342, [1, 0, 0]));
      const gn = G.withAux(G.merge([G.hexPrism(0.011, 0.007), G.cylY(0.0028, 0.007).translate(0, 0.007, 0), new THREE.SphereGeometry(0.0042, 12, 8).translate(0, 0.0155, 0)]), 0.9);
      const gnm = mesh(gn, M.brass, gBracket, 'bracket'); gnm.position.set(0.27, HS + 0.089, 0);
      const np1 = c.nameplate(['CENTRIFUGAL PUMP', ['TYPE', 'GJ 80-25'], ['BORE', '100 × 80 mm'], ['ROTATION', 'CW (dari motor)'], ['DATA', 'ESTIMASI']], 0.072, 0.048);
      np1.position.set(0.261, HS, -0.0838); np1.rotation.y = PI; gBracket.add(np1); tag(np1, 'bracket'); hideInCut.push(np1);

      // mur sambungan casing (sisi braket) + baut kaki
      addInst(gBracket, G.nutGeom(0.019, 0.01, 0.006, 0.008), M.boltPaint, px(10, 0.176, PI / 10, 0.0785, [1, 0, 0]));
      addInst(gBracket, G.washerGeom(0.0066, 0.0118, 0.0025), M.boltPaint, px(10, 0.176, PI / 10, 0.076, [1, 0, 0]));
      const feetB = [], feetC = [];
      for (const hx of [0.222, 0.298]) for (const hz of [-0.047, 0.047]) feetB.push({ p: [hx, HS - 0.204, hz], d: [0, 1, 0] });
      addInst(gBracket, G.boltGeom(0.019, 0.008, 0.006, 0.03), M.boltPaint, feetB);
      for (const hx of [-0.023, 0.023]) for (const hz of [-0.105, 0.105]) feetC.push({ p: [hx, HS - 0.2, hz], d: [0, 1, 0] });
      addInst(gCasing, G.boltGeom(0.019, 0.008, 0.006, 0.03), M.boltPaint, feetC);

      // sumbat drain, sumbat udara, manometer
      const plug = G.withAux(G.merge([G.hexPrism(0.022, 0.01), G.cylY(0.011, 0.004).translate(0, -0.003, 0)]), 0.85);
      const dr = mesh(plug, M.plug, gCasing, 'drain'); dr.position.set(0, HS - 0.207, 0); dr.rotation.x = PI;
      const vp = new THREE.Mesh(G.withAux(G.hexPrism(0.019, 0.009)), M.darkSteel);
      vp.position.set(0, HS + 0.186 * 0.70711, -0.186 * 0.70711);
      vp.quaternion.setFromUnitVectors(_up, new THREE.Vector3(0, 0.70711, -0.70711)); vp.castShadow = true;
      gCasing.add(vp); tag(vp, 'casing'); hideInCut.push(vp);

      const gaugeG = new THREE.Group(); gaugeG.position.set(0, HS + 0.215, -0.068); gCasing.add(gaugeG); hideInCut.push(gaugeG);
      const zf = (g) => { g.rotateX(-PI / 2); return g; }; // +Y -> -Z
      gaugeG.add(new THREE.Mesh(G.withAux(zf(G.hexPrism(0.022, 0.011))), M.brass));
      gaugeG.add(new THREE.Mesh(G.withAux(zf(G.cylY(0.0085, 0.018).translate(0, 0.011, 0))), M.brass));
      const th = new THREE.Mesh(G.withAux(new THREE.BoxGeometry(0.032, 0.005, 0.005)), M.red); th.position.set(0, 0.012, -0.022); gaugeG.add(th);
      const stem = new THREE.Mesh(G.withAux(new THREE.CylinderGeometry(0.0022, 0.0022, 0.011, 8)), M.brass); stem.position.set(0, 0.006, -0.022); gaugeG.add(stem);
      const gcase = new THREE.Mesh(G.revolve([[0, 0.029], [0.012, 0.029], [0.012, 0.034], [0.048, 0.034], [0.05, 0.036], [0.05, 0.058], [0, 0.058]], 48), M.gaugeBody);
      gcase.rotation.y = PI / 2; gaugeG.add(gcase);
      const bezel = new THREE.Mesh(G.withAux(new THREE.TorusGeometry(0.0495, 0.0035, 12, 64)), M.steel); bezel.position.z = -0.0585; gaugeG.add(bezel);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.0475, 64), new THREE.MeshStandardMaterial({ map: gaugeFace(c), roughness: 0.5 }));
      face.position.z = -0.0583; face.rotation.y = PI; gaugeG.add(face);
      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.036, 0.0008).translate(0, 0.014, 0), new THREE.MeshStandardMaterial({ color: c.warna(0x151515), roughness: 0.4 }));
      needle.position.z = -0.0592; gaugeG.add(needle);
      const hubN = new THREE.Mesh(G.withAux(new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 16).rotateX(PI / 2)), M.steel); hubN.position.z = -0.0598; gaugeG.add(hubN);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.0478, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, envMapIntensity: 1.6 }));
      glass.position.z = -0.0605; glass.rotation.y = PI; gaugeG.add(glass);
      gaugeG.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      tag(gaugeG, 'gauge');
      const setNeedle = (mpa) => { const a0 = PI * 0.75, a1 = PI * 2.25; needle.rotation.z = a0 + (a1 - a0) * Math.min(Math.max(mpa, 0), 1) + PI / 2; };
      setNeedle(0.03);

      // sambungan pipa: gasket + baut
      const gsk = G.ring(0.051, 0.079, -0.128, -0.125).translate(0, HS, 0);
      both(mesh(gsk, M.gasket, gSuction, 'pipe'), mesh(gsk, clipOf(M.gasket), gSuction, 'pipe'));
      addInst(gSuction, G.boltGeom(0.024, 0.01, 0.008, 0.058), M.zinc, px(8, 0.0875, PI / 8, -0.146, [-1, 0, 0]));
      addInst(gSuction, G.nutGeom(0.024, 0.013, 0.008, 0.006), M.zinc, px(8, 0.0875, PI / 8, -0.104, [1, 0, 0]));
      addInst(gSuction, G.washerGeom(0.0085, 0.015, 0.003), M.zinc, px(8, 0.0875, PI / 8, -0.107, [1, 0, 0]));
      const dg = G.withAux(G.ring(0.04, 0.067, 0, 0.003).rotateZ(PI / 2).translate(0, DY0, 0));
      both(mesh(dg, M.gasket, gDisch, 'pipe'), mesh(dg, clipOf(M.gasket), gDisch, 'pipe'));
      addInst(gDisch, G.boltGeom(0.024, 0.01, 0.008, 0.058), M.zinc, py(8, 0.075, PI / 8, DY0 + 0.021, [0, 1, 0]));
      addInst(gDisch, G.nutGeom(0.024, 0.013, 0.008, 0.006), M.zinc, py(8, 0.075, PI / 8, DY0 - 0.018, [0, -1, 0]));
      const f2 = DY0 + 0.128, vb0 = f2 + 0.021, f3 = vb0 + 0.049;
      for (const yy of [f2 + 0.018, vb0 + 0.046]) {
        const vg = G.withAux(G.ring(0.04, 0.066, 0, 0.003).rotateZ(PI / 2).translate(0, yy, 0));
        both(mesh(vg, M.rubber, gDisch, 'pipe'), mesh(vg, clipOf(M.rubber), gDisch, 'pipe'));
      }
      const studLen = (f3 + 0.018 + 0.016) - (f2 - 0.016);
      addInst(gDisch, G.withAux(G.cylY(0.008, studLen, 16)), M.zinc, py(8, 0.075, PI / 8, f2 - 0.016, [0, 1, 0]));
      addInst(gDisch, G.withAux(G.hexPrism(0.024, 0.013)), M.zinc, py(8, 0.075, PI / 8, f3 + 0.018, [0, 1, 0]));
      addInst(gDisch, G.withAux(G.hexPrism(0.024, 0.013)), M.zinc, py(8, 0.075, PI / 8, f2, [0, -1, 0]));

      // katup kupu-kupu: tuas + piringan
      const vcz = vb0 + 0.023;
      const lever = new THREE.Group(); lever.position.set(0, vcz, -0.128); gDisch.add(lever); hideInCut.push(lever);
      const quad = new THREE.Mesh(G.withAux(new THREE.CylinderGeometry(0.04, 0.04, 0.003, 32, 1, false, -PI / 2, PI).rotateX(PI / 2)), M.zinc); quad.position.z = -0.003; lever.add(quad);
      const hub = new THREE.Mesh(G.withAux(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 20).rotateX(PI / 2)), M.red); hub.position.z = -0.012; lever.add(hub);
      const arm = new THREE.Mesh(G.withAux(new THREE.BoxGeometry(0.012, 0.15, 0.006).translate(0, 0.075, 0)), M.red); arm.position.z = -0.016; lever.add(arm);
      const grip = new THREE.Mesh(G.withAux(new THREE.CylinderGeometry(0.0085, 0.0085, 0.055, 16).translate(0, 0.125, 0)), M.rubber); grip.position.z = -0.016; lever.add(grip);
      lever.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      tag(lever, 'pipe');
      const disc = new THREE.Mesh(G.withAux(new THREE.CylinderGeometry(0.0395, 0.0395, 0.006, 40).rotateZ(PI / 2)), clipOf(M.steel));
      disc.position.set(0, vcz, 0); gDisch.add(disc); tag(disc, 'pipe');

      // kopling fleksibel (berputar) + ujung poros motor
      const rHubP = R(gHubP), rHubM = R(gHubM);
      mesh(G.revolve([[0.0176, 0.352], [0.0334, 0.352], [0.0344, 0.353], [0.0344, 0.3615], [0.0615, 0.3615], [0.0625, 0.3625], [0.0625, 0.3912], [0.0615, 0.392], [0.0176, 0.392], [0.0176, 0.352]], 56), M.coupling, rHubP, 'coupling');
      mesh(G.revolve([[0.0191, 0.396], [0.0615, 0.396], [0.0625, 0.397], [0.0625, 0.4235], [0.0375, 0.4245], [0.0375, 0.4358], [0.0365, 0.4365], [0.0191, 0.4365], [0.0191, 0.396]], 56), M.coupling, rHubM, 'coupling');
      const pins = [];
      for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + PI / 6; pins.push({ p: [0.3615, 0.045 * Math.cos(a), 0.045 * Math.sin(a)], d: [-1, 0, 0] }); }
      const pinNut = new THREE.InstancedMesh(G.nutGeom(0.014, 0.007, 0.0045, 0.004), M.zinc, 6);
      pins.forEach((pl, i) => pinNut.setMatrixAt(i, c.placeMatrix(pl.p, pl.d))); pinNut.castShadow = true; rHubP.add(pinNut); tag(pinNut, 'coupling');
      const bush = new THREE.InstancedMesh(G.withAux(G.cylY(0.0105, 0.012, 20)), M.rubber, 6);
      pins.forEach((pl, i) => bush.setMatrixAt(i, c.placeMatrix([0.392, pl.p[1], pl.p[2]], [1, 0, 0]))); bush.castShadow = true; rHubM.add(bush); tag(bush, 'coupling');
      mesh(G.revolve([[0, 0.396], [0.0182, 0.396], [0.019, 0.397], [0.019, 0.462], [0, 0.462]], 36), M.steel, R(gMotor), 'motor');

      // motor: kisi kipas, kipas, pelat nama, sekrup kotak terminal, mur gland kabel, kabel, baut kaki
      const grill = new THREE.Mesh(new THREE.CircleGeometry(0.1235, 64), new THREE.MeshStandardMaterial({ color: c.warna(0x9cb0a6), roughness: 0.45, alphaMap: grillTex(c), alphaTest: 0.5, side: THREE.DoubleSide }));
      grill.rotation.y = PI / 2; grill.position.set(0.981, HS, 0); grill.castShadow = true; gMotor.add(grill); tag(grill, 'motor');
      const rFan = R(gMotor);
      for (let k = 0; k < 9; k++) {
        const b = new THREE.Mesh(G.withAux(new THREE.BoxGeometry(0.004, 0.085, 0.03)), M.fan);
        const a = (k * 2 * PI) / 9; b.position.set(0.94, 0.06 * Math.cos(a), 0.06 * Math.sin(a)); b.rotation.x = -a; b.rotation.y = 0.5; rFan.add(b);
      }
      mesh(G.ring(0, 0.03, 0.925, 0.952), M.fan, rFan, 'motor');
      const np2 = c.nameplate(['3~ INDUCTION MOTOR', ['FRAME', '132M'], ['OUTPUT', '7.5 kW  4P'], ['SUPPLY', '440 V  60 Hz'], ['DATA', 'ESTIMASI']], 0.084, 0.06);
      np2.position.set(0.805, HS, -0.1358); np2.rotation.y = PI; gMotor.add(np2); tag(np2, 'motor');
      const tbs = [];
      for (const x of [0.614, 0.736]) for (const z of [-0.062, 0.062]) tbs.push({ p: [x, HS + 0.19, z], d: [0, 1, 0] });
      // On B1 the lid is separately removable. Baseline packs have no lid group.
      addInst(c.groups.motor_terminal_lid || gMotor, G.withAux(G.cylY(0.0045, 0.003, 16)), M.zinc, tbs, false);
      const glandNut = new THREE.Mesh(G.withAux(zf(G.hexPrism(0.03, 0.014))), M.brass); glandNut.position.set(0.675, HS + 0.13, -0.086); gMotor.add(glandNut);
      const cablePath = new THREE.CatmullRomCurve3([new THREE.Vector3(0.675, HS + 0.13, -0.098), new THREE.Vector3(0.675, HS + 0.13, -0.15), new THREE.Vector3(0.672, HS + 0.21, -0.2), new THREE.Vector3(0.668, HS + 0.45, -0.225), new THREE.Vector3(0.665, 2.2, -0.23)]);
      const cable = new THREE.Mesh(G.withAux(new THREE.TubeGeometry(cablePath, 80, 0.0105, 12, false)), M.rubber);
      cable.castShadow = true; gMotor.add(cable); tag(cable, 'motor');
      const mfb = [];
      for (const hx of [0.547, 0.725]) for (const hz of [-0.108, 0.108]) mfb.push({ p: [hx, HS - 0.114, hz], d: [0, 1, 0] });
      addInst(gMotor, G.washerGeom(0.0066, 0.0118, 0.0025), M.boltPaint, mfb, false);
      addInst(gMotor, G.boltGeom(0.019, 0.008, 0.006, 0.04), M.boltPaint, mfb.map((q) => ({ p: [q.p[0], q.p[1] + 0.0025, q.p[2]], d: q.d })), false);

      // tutup kopling: sekrup tab + stiker arah putar
      const gts = [];
      for (const hx of [0.37, 0.42]) for (const hz of [-0.108, 0.108]) gts.push({ p: [hx, HS - 0.2168, hz], d: [0, 1, 0] });
      addInst(gGuard, G.boltGeom(0.013, 0.0055, 0.004, 0.012), M.zinc, gts, false);
      const arrow = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.036), new THREE.MeshStandardMaterial({ map: arrowTex(c), transparent: true, roughness: 0.5 }));
      arrow.rotation.x = -PI / 2; arrow.position.set(0.395, HS + 0.0978, 0); gGuard.add(arrow);

      // baut jangkar di kaki bed
      const xc = 0.41, anc = [];
      for (const lx of [xc - 0.305, xc + 0.305]) for (const hz of [-0.2125, 0.2125]) anc.push({ p: [lx, 0.02, hz], d: [0, 1, 0] });
      addInst(gBed, G.washerGeom(0.0095, 0.017, 0.003), M.zinc, anc, false);
      addInst(gBed, G.nutGeom(0.024, 0.013, 0.008, 0.012), M.zinc, anc.map((q) => ({ p: [q.p[0], 0.023, q.p[2]], d: q.d })), false);

      // Production geometry review uses the same physical details but no lab-only flow markers.
      if(c.visualOnly)return {setDemoLoad(value){setNeedle(Math.max(0,Math.min(1,value)));}};
      // penanda arah air (lab saja, bukan animasi aliran produksi)
      const coarse = matchMedia('(pointer:coarse)').matches, NW = coarse ? 320 : 560, wp = [];
      const wm = new THREE.InstancedMesh(G.withAux(new THREE.SphereGeometry(0.0034, 8, 6), 1.0),
        new THREE.MeshPhysicalMaterial({ color: c.warna(0x5cb8ff), emissive: c.warna(0x0f4f8f), emissiveIntensity: 0.9, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.92 }), NW);
      wm.frustumCulled = false; wm.visible = false;
      const col = new THREE.Color();
      for (let i = 0; i < NW; i++) {
        wp.push({ ph: Math.random(), rad: Math.sqrt(Math.random()) * 0.85, al: Math.random() * PI * 2, sp: 0.9 + Math.random() * 0.2 });
        col.setHSL(0.57 + Math.random() * 0.04, 0.8, 0.55 + Math.random() * 0.2); wm.setColorAt(i, col);
      }
      c.scene.add(wm);
      const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
      function updateWater(t) {
        for (let i = 0; i < NW; i++) {
          waterPos(_a, wp[i], t); waterPos(_b, wp[i], t + 0.02); _b.sub(_a);
          const len = _b.length();
          if (len > 1e-6 && len < 0.05) { _b.multiplyScalar(1 / len); _q.setFromUnitVectors(_up, _b); _s.set(1, 1 + len * 170, 1); } else { _q.identity(); _s.set(1, 1, 1); }
          wm.setMatrixAt(i, _m.compose(_a, _q, _s));
        }
        wm.instanceMatrix.needsUpdate = true;
      }

      let gaugeP = 0.03;
      return {
        hilite: {
          seal: [M.sealSteel, M.carbon, M.ceramic], sleeve: [M.sleeve], shaft: [M.shaftSteel], bearing: [M.brg],
          coupling: [M.coupling], gauge: [M.gaugeBody], drain: [M.plug],
        },
        onMode(m) { wm.visible = m === 'animasi'; },
        tick(dt, t, st) {
          const gpv = 0.03 + 0.3 * (st.speed / (2 * PI * 0.9));
          if (Math.abs(gpv - gaugeP) > 1e-4) { gaugeP = gpv; setNeedle(gaugeP + 0.004 * Math.sin(t * 9) * (st.speed > 1 ? 1 : 0)); }
          if (st.running) { updateWater(t); return true; }
          return false;
        },
      };
    },
  });
})();
