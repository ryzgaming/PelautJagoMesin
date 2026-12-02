/*
 * KamarMesinDunia — viewer dunia kamar mesin untuk three.js r128 (global THREE).
 * Membangun lambung, lantai, flat, peralatan (prosedural / LOD Tempa), pipa dari hasil KamarMesinRute,
 * aliran OrangMesinFlow, label, tur per sistem dengan pemilihan sudut kamera, dan tukar isi slot.
 * UI (tombol/panel) ada di ui-workspace paket; berkas ini hanya runtime 3D + lapisan label/anotasi.
 *
 *   const d = await KamarMesinDunia.mulai({kanvas, lapisLabel, lapisAnotasi, data:{ga,kartu,sistem,konfigurasi},
 *                                          aset:{'aset/x.json': objekPaket}, gaya, mobile});
 */
(function (root) {
  'use strict';
  const CAT = {sea_water: '#3c9a66', fresh_water: '#3d78b9', lube_oil: '#c8922c', fuel: '#8a5a32', start_air: '#9aa3ab', exhaust: '#6b6b6b', unknown: '#8a949b'};
  const NAMA_MEDIA = {sea_water: 'Air laut', fresh_water: 'Air tawar', lube_oil: 'Minyak lumas', fuel: 'Bahan bakar', start_air: 'Udara start', exhaust: 'Gas buang'};
  const STATUS = {MODEL_TEMPA: 'Model Tempa', BENTUK_PERWAKILAN: 'Bentuk perwakilan (estimasi)', DIMENSI_DARI_GLB: 'Kotak dimensi dari GLB'};

  async function mulai(o) {
    const THREE = root.THREE, R = root.KamarMesinRute;
    if (!THREE || !R) throw new Error('KamarMesinDunia butuh THREE dan KamarMesinRute');
    const mobile = !!o.mobile;
    const C = (hex) => { const c = new THREE.Color(hex); return THREE.ColorManagement ? c : c.convertSRGBToLinear(); };
    const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
    const data = o.data, ga = data.ga, L = ga.lambung.panjang_m;
    const isi = Object.assign({}, data.konfigurasi.isi);
    const ev = {};
    const emit = (n, x) => (ev[n] || []).forEach((f) => f(x));

    // ------------------------------------------------------------------ renderer, kamera, cahaya
    const renderer = new THREE.WebGLRenderer({canvas: o.kanvas, antialias: !mobile, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, mobile ? 1.6 : 2));
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace; else renderer.outputEncoding = THREE.sRGBEncoding;
    if ('physicallyCorrectLights' in renderer) renderer.physicallyCorrectLights = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const scene = new THREE.Scene();
    scene.background = C('#171b1f');
    if (root.TempaStage && root.TempaStage.environment) {
      try { scene.environment = root.TempaStage.environment(THREE, renderer).texture; } catch (e) { /* lingkungan opsional */ }
    }
    const camera = new THREE.PerspectiveCamera(mobile ? 52 : 40, 1, 0.05, 160);
    const controls = new THREE.OrbitControls(camera, o.kanvas);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true;
    controls.minDistance = 1.0; controls.maxDistance = 75; controls.maxPolarAngle = Math.PI * 0.495;
    const pusat = new THREE.Vector3(L / 2, 2.2, 0);
    scene.add(new THREE.HemisphereLight(C('#e3ebee'), C('#3b4144'), 1.35));
    const key = new THREE.DirectionalLight(C('#fff6e8'), 2.0); key.position.set(L * 0.7, 14, 9); scene.add(key);
    const fill = new THREE.DirectionalLight(C('#cfe2ff'), 0.7); fill.position.set(-6, 8, -10); scene.add(fill);

    // ------------------------------------------------------------------ alat bantu geometri
    const up = new THREE.Vector3(0, 1, 0);
    function matStd(hex, opt) {
      opt = opt || {};
      return new THREE.MeshStandardMaterial({color: C(hex), roughness: opt.rough ?? 0.55, metalness: opt.metal ?? 0.15,
        side: opt.side ?? THREE.FrontSide, envMapIntensity: opt.env ?? 0.9, transparent: !!opt.transparent, opacity: opt.opacity ?? 1,
        depthWrite: opt.depthWrite ?? true, emissive: opt.emissive ? C(opt.emissive) : undefined});
    }
    function gabung(items) {
      let nv = 0, ni = 0;
      for (const it of items) { nv += it.g.attributes.position.count; ni += it.g.index ? it.g.index.count : it.g.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
      const v = new THREE.Vector3(), nm = new THREE.Matrix3();
      let vo = 0, io = 0;
      for (const it of items) {
        const p = it.g.attributes.position, n = it.g.attributes.normal;
        nm.getNormalMatrix(it.m);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(it.m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
        }
        if (it.g.index) for (let i = 0; i < it.g.index.count; i++) idx[io + i] = it.g.index.getX(i) + vo;
        else for (let i = 0; i < p.count; i++) idx[io + i] = vo + i;
        vo += p.count; io += it.g.index ? it.g.index.count : p.count;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      return g;
    }
    const GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: (s) => GEO['c' + s] || (GEO['c' + s] = new THREE.CylinderGeometry(1, 1, 1, s, 1)),
      sph: (s) => GEO['s' + s] || (GEO['s' + s] = new THREE.SphereGeometry(1, s, Math.max(6, s >> 1))),
      tor: (s) => GEO['t' + s] || (GEO['t' + s] = new THREE.TorusGeometry(1, 0.12, 6, s)),
    };
    /** Kit: kumpulan primitif lokal yang digabung per material menjadi sedikit mesh. */
    function Kit() {
      const per = new Map();
      const tambah = (mat, g, m) => { if (!per.has(mat)) per.set(mat, []); per.get(mat).push({g, m}); };
      const k = {
        box(mat, a, b) {
          const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion(),
            new THREE.Vector3(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])));
          tambah(mat, GEO.box, m); return k;
        },
        cyl(mat, a, b, r, seg, r2) {
          const A = V(a), B = V(b), d = B.clone().sub(A), l = d.length();
          if (l < 1e-6) return k;
          const q = new THREE.Quaternion().setFromUnitVectors(up, d.normalize());
          const g = r2 !== undefined ? new THREE.CylinderGeometry(r2, r, 1, seg || 16, 1) : GEO.cyl(seg || (mobile ? 12 : 18));
          const m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(r2 !== undefined ? 1 : r, l, r2 !== undefined ? 1 : r));
          tambah(mat, g, m); return k;
        },
        sph(mat, c, r, seg, sy) {
          const m = new THREE.Matrix4().compose(V(c), new THREE.Quaternion(), new THREE.Vector3(r, r * (sy || 1), r));
          tambah(mat, GEO.sph(seg || 14), m); return k;
        },
        tor(mat, c, axis, R, tebal) {
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), V(axis).normalize());
          const g = new THREE.TorusGeometry(R, tebal, 6, mobile ? 14 : 22);
          tambah(mat, g, new THREE.Matrix4().compose(V(c), q, new THREE.Vector3(1, 1, 1))); return k;
        },
        flens(mat, c, n, r) { const N = V(n).normalize(); return k.cyl(mat, V(c).addScaledVector(N, -0.012).toArray(), V(c).addScaledVector(N, 0.012).toArray(), r, 18); },
        hasil(parent) {
          const meshes = [];
          for (const [mat, items] of per) { const mesh = new THREE.Mesh(gabung(items), mat); parent.add(mesh); meshes.push(mesh); }
          return meshes;
        },
      };
      return k;
    }

    // ------------------------------------------------------------------ ruang (lambung, lantai, flat, tangga)
    const ruang = new THREE.Group(); ruang.name = 'ruang'; scene.add(ruang);
    const matLambung = matStd('#c9cdc7', {rough: 0.85, metal: 0.05, side: THREE.BackSide});
    const matRangka = matStd('#a9aea8', {rough: 0.8, metal: 0.05, side: THREE.DoubleSide});
    const matTankTop = matStd('#5d6365', {rough: 0.8, metal: 0.1, side: THREE.DoubleSide});
    const matLantai = matStd('#71777b', {rough: 0.55, metal: 0.45, side: THREE.DoubleSide});
    const matGrating = matStd('#8a9095', {rough: 0.5, metal: 0.4, side: THREE.DoubleSide});
    const matRel = matStd('#d2b143', {rough: 0.45, metal: 0.1});
    const matLampu = new THREE.MeshBasicMaterial({color: C('#f4fbff')});
    const lantaiMats = [matTankTop, matLantai, matGrating];
    // grating flat: tekstur batang berlubang (alphaTest) sehingga peralatan di bawahnya tetap terlihat, seperti di kapal
    let texGrating = null;
    function matGratingUntuk(w, d) {
      if (!texGrating && root.document) {
        const cv = root.document.createElement('canvas'); cv.width = cv.height = 64;
        const g = cv.getContext('2d'); g.clearRect(0, 0, 64, 64); g.fillStyle = '#ffffff';
        for (let i = 0; i < 64; i += 16) { g.fillRect(i, 0, 3, 64); g.fillRect(0, i, 64, 2); }
        texGrating = new THREE.CanvasTexture(cv); texGrating.wrapS = texGrating.wrapT = THREE.RepeatWrapping; texGrating.anisotropy = 4;
      }
      const m = matStd('#8a9095', {rough: 0.5, metal: 0.4, side: THREE.DoubleSide});
      if (texGrating) { const t = texGrating.clone(); t.needsUpdate = true; t.repeat.set(w / 0.32, d / 0.32); m.map = t; m.alphaTest = 0.35; m.transparent = true; m.opacity = 0.8; m.depthWrite = false; }
      lantaiMats.push(m);
      return m;
    }
    {
      const DB = -ga.lambung.tebal_double_bottom_m, TOP = ga.lambung.tinggi_deckhead_m;
      const prof = [];
      prof.push([0, DB]);
      prof.push([ga.lambung.setengah_lebar_bawah_m, DB]);
      for (let i = 0; i <= 10; i++) { const y = ga.lambung.tinggi_bilga_m * i / 10; prof.push([R.setengahLebar(ga, y), y]); }
      prof.push([ga.lambung.setengah_lebar_atas_m, TOP]);
      prof.push([0, TOP]);
      const full = prof.map(([z, y]) => [z, y]).concat(prof.slice(1, -1).reverse().map(([z, y]) => [-z, y]));
      // dinding: strip sepanjang x untuk tiap tepi profil (normal ke luar), lalu sekat belakang & depan
      const pos = [], idx = [];
      const n = full.length;
      for (let i = 0; i < n; i++) {
        const a = full[i], b = full[(i + 1) % n], base = pos.length / 3;
        pos.push(0, a[1], a[0], L, a[1], a[0], L, b[1], b[0], 0, b[1], b[0]);
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
      const shape = new THREE.Shape(full.map(([z, y]) => new THREE.Vector2(z, y)));
      const tri = THREE.ShapeUtils.triangulateShape(shape.getPoints(), []);
      for (const [x, flip] of [[0, true], [L, false]]) {
        const base = pos.length / 3;
        for (const [z, y] of full) pos.push(x, y, z);
        for (const t of tri) idx.push(...(flip ? [base + t[0], base + t[1], base + t[2]] : [base + t[0], base + t[2], base + t[1]]));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      // pastikan normal mengarah ke luar (dipakai BackSide): uji satu titik dinding kanan
      const lambung = new THREE.Mesh(g, matLambung); lambung.name = 'lambung'; ruang.add(lambung);
      // gading besar (web frame): pita menghadap ke dalam ruang, sehingga dinding dekat tetap terbuka saat dilihat dari luar
      const fpos = [], fidx = [];
      const step = ga.gading.jarak_m * (ga.lambung.jarak_web_frame_gading || 4), lebar = 0.14, dalam = 0.22;
      for (let x = step; x < L - 0.1; x += step) {
        for (let i = 0; i < full.length - 1; i++) {
          const a = full[i], b = full[i + 1];
          if (Math.abs(a[0]) < 0.01 && Math.abs(b[0]) < 0.01) continue;
          if (a[1] > TOP - 0.01 && b[1] > TOP - 0.01) continue;
          const sh = (q) => [q[0] - Math.sign(q[0]) * dalam, q[1]];
          for (const [p0, p1, dx] of [[a, b, 0]]) {
            const ia = sh(p0), ib = sh(p1), base = fpos.length / 3;
            fpos.push(x - lebar / 2, ia[1], ia[0], x + lebar / 2, ia[1], ia[0], x + lebar / 2, ib[1], ib[0], x - lebar / 2, ib[1], ib[0]);
            const kanan = (p0[0] + p1[0]) > 0;
            fidx.push(...(kanan ? [base, base + 2, base + 1, base, base + 3, base + 2] : [base, base + 1, base + 2, base, base + 2, base + 3]));
            void dx;
          }
        }
      }
      const fg0 = new THREE.BufferGeometry();
      fg0.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fg0.setIndex(fidx); fg0.computeVertexNormals();
      const rangka = new THREE.Mesh(fg0, matStd('#a9aea8', {rough: 0.8, metal: 0.05, side: THREE.FrontSide})); rangka.name = 'gading'; ruang.add(rangka);
      // tank top (y=0)
      const tt = new THREE.Mesh(new THREE.PlaneGeometry(L, 2 * ga.lambung.setengah_lebar_bawah_m), matTankTop);
      tt.rotation.x = -Math.PI / 2; tt.position.set(L / 2, 0, 0); tt.name = 'tank-top'; ruang.add(tt);
      // floor plate dengan sumur mesin
      const yF = ga.lantai.elevasi_m, hbF = R.setengahLebar(ga, yF) - 0.02;
      const s = new THREE.Shape([new THREE.Vector2(0.05, -hbF), new THREE.Vector2(L - 0.05, -hbF), new THREE.Vector2(L - 0.05, hbF), new THREE.Vector2(0.05, hbF)]);
      for (const h of ga.lantai.lubang || []) s.holes.push(new THREE.Path([new THREE.Vector2(h.x[0], h.z[0]), new THREE.Vector2(h.x[0], h.z[1]), new THREE.Vector2(h.x[1], h.z[1]), new THREE.Vector2(h.x[1], h.z[0])]));
      const fg = new THREE.ShapeGeometry(s); fg.rotateX(Math.PI / 2); fg.translate(0, yF, 0);
      const lantai = new THREE.Mesh(fg, matLantai); lantai.name = 'floor-plate'; ruang.add(lantai);
      // flat (grating) + rel tepi dalam
      const krel = Kit();
      for (const p of ga.platform) {
        const w = p.x[1] - p.x[0], d = p.z[1] - p.z[0];
        const mg = matGratingUntuk(w, d);
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), mg); m.userData.grating = true; m.position.set((p.x[0] + p.x[1]) / 2, p.elevasi_m - 0.02, (p.z[0] + p.z[1]) / 2); m.name = 'flat:' + p.id; ruang.add(m);
        const inner = Math.abs(p.z[0]) < Math.abs(p.z[1]) ? p.z[0] : p.z[1];
        const rail = (a, b) => { krel.cyl(matRel, a, b, 0.022, 8); };
        if (p.id !== 'flat-depan') {
          for (const yy of [0.55, 1.05]) rail([p.x[0] + 0.1, p.elevasi_m + yy, inner], [Math.min(p.x[1], 13.4) - 0.1, p.elevasi_m + yy, inner]);
          for (let x = p.x[0] + 0.1; x < Math.min(p.x[1], 13.4); x += 1.4) rail([x, p.elevasi_m, inner], [x, p.elevasi_m + 1.05, inner]);
        } else {
          for (const yy of [0.55, 1.05]) rail([p.x[0], p.elevasi_m + yy, -3.6], [p.x[0], p.elevasi_m + yy, 3.6]);
          for (let z = -3.5; z < 3.6; z += 1.4) rail([p.x[0], p.elevasi_m, z], [p.x[0], p.elevasi_m + 1.05, z]);
        }
      }
      // tangga miring
      for (const t of ga.tangga || []) {
        const a = V(t.bawah), b = V(t.atas), w = t.lebar_m / 2;
        for (const s2 of [-w, w]) krel.cyl(matRel, [a.x, a.y, a.z + s2], [b.x, b.y, b.z + s2], 0.03, 8);
        const n = Math.round(a.distanceTo(b) / 0.25);
        for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); krel.box(matLantai, [p.x - 0.09, p.y - 0.015, p.z - w], [p.x + 0.09, p.y + 0.015, p.z + w]); }
      }
      krel.hasil(ruang);
      // lampu neon: bidang menghadap ke bawah (hanya terlihat dari dalam/bawah, tidak melayang saat dilihat dari atas)
      const lpos = [], lidx = [];
      const lampu = (x0, x1, y, z0, z1) => { const b0 = lpos.length / 3; lpos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); lidx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); };
      for (let x = 1.5; x < L - 1; x += 3.0) for (const z of [-2.4, 2.4]) lampu(x - 0.6, x + 0.6, TOP - 0.05, z - 0.06, z + 0.06);
      for (let x = 1.5; x < L - 1; x += 3.5) for (const z of [-5.2, 5.2]) lampu(x - 0.5, x + 0.5, 4.54, z - 0.05, z + 0.05);
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lpos, 3)); lg.setIndex(lidx);
      const lm = new THREE.Mesh(lg, matLampu); lm.name = 'lampu'; ruang.add(lm);
    }

    // ------------------------------------------------------------------ peralatan
    const PAINT = (hex) => matStd(hex, {rough: 0.5, metal: 0.12});
    const BAJA = () => matStd('#5f6669', {rough: 0.6, metal: 0.4});
    const LOGAM = () => matStd('#b9bec2', {rough: 0.32, metal: 0.85});
    const GELAP = () => matStd('#30363a', {rough: 0.7, metal: 0.2});
    const BENTUK = {
      'diesel-inline'(k, c, b) {
        const p = PAINT(b.warna || '#8fa39a'), s = BAJA(), m = LOGAM(), ins = matStd('#d9d9d2', {rough: 0.9, metal: 0});
        const [x0, , z0] = c.kotak.min, [x1, y1, z1] = c.kotak.max, W = z1 - z0;
        k.box(s, [x0, 0, z0 + 0.05], [x1, 0.35, z1 - 0.05]);
        k.box(p, [x0 + 0.1, 0.35, -W * 0.42], [x1 - 0.4, 1.6, W * 0.42]);
        k.box(p, [x0 + 0.3, 1.6, -W * 0.35], [x1 - 0.7, 2.75, W * 0.35]);
        const n = b.silinder || 6, pitch = (x1 - x0 - 1.4) / n;
        for (let i = 0; i < n; i++) {
          const cx = x0 + 0.45 + pitch * (i + 0.5);
          k.box(p, [cx - pitch * 0.42, 2.75, -W * 0.28], [cx + pitch * 0.42, 3.15, W * 0.28]);
          k.box(GELAP(), [cx - pitch * 0.3, 3.15, -W * 0.2], [cx + pitch * 0.3, 3.32, W * 0.2]);
          k.cyl(ins, [cx, 3.0, W * 0.28], [cx, 3.0, W * 0.36], 0.07, 10);
        }
        k.cyl(ins, [x0 + 0.4, 3.0, W * 0.36], [x1 - 0.65, 3.0, W * 0.36], 0.17, 16);
        k.cyl(p, [x0 + 0.4, 2.3, -W * 0.38], [x1 - 0.8, 2.3, -W * 0.38], 0.2, 16);
        k.cyl(m, [x1 - 0.62, 3.05, 0], [x1 - 0.3, 3.05, 0], 0.34, 22);
        k.cyl(p, [x1 - 0.3, 3.05, 0], [x1 - 0.02, 3.05, 0], 0.3, 22);
        k.cyl(ins, [x1 - 0.45, 3.3, 0], [x1 - 0.45, y1, 0], 0.2, 16);
        k.cyl(m, [x0, 1.0, 0], [x0 + 0.14, 1.0, 0], 0.85, 28);
        k.cyl(p, [x1 - 0.4, 0.9, 0.45], [x1 - 0.05, 0.9, 0.45], 0.2, 16);
        k.cyl(p, [x1 - 0.4, 0.9, -0.45], [x1 - 0.05, 0.9, -0.45], 0.2, 16);
      },
      'diesel-genset'(k, c, b) {
        const p = PAINT(b.warna || '#9aa7a0'), s = BAJA(), m = LOGAM(), gen = PAINT('#7f8f96');
        const [x0, , z0] = c.kotak.min, [x1, y1, z1] = c.kotak.max, W = z1 - z0;
        k.box(s, [x0, 0, z0 + 0.05], [x1, 0.3, z1 - 0.05]);
        const ex = x0 + (x1 - x0) * 0.44;
        k.cyl(gen, [x0 + 0.1, 1.15, 0], [ex - 0.25, 1.15, 0], 0.78, 28);
        k.box(gen, [x0 + 0.5, 1.9, -0.35], [x0 + 1.4, 2.35, 0.35]);
        k.cyl(m, [ex - 0.25, 1.15, 0], [ex, 1.15, 0], 0.62, 24);
        k.box(p, [ex, 0.3, -W * 0.4], [x1 - 0.3, 1.35, W * 0.4]);
        k.box(p, [ex + 0.15, 1.35, -W * 0.33], [x1 - 0.55, 2.15, W * 0.33]);
        const n = b.silinder || 6, pitch = (x1 - 0.65 - ex - 0.15) / n;
        for (let i = 0; i < n; i++) { const cx = ex + 0.15 + pitch * (i + 0.5); k.box(p, [cx - pitch * 0.42, 2.15, -W * 0.25], [cx + pitch * 0.42, 2.45, W * 0.25]); }
        k.cyl(m, [x1 - 0.55, 2.35, 0], [x1 - 0.1, 2.35, 0], 0.3, 20);
        k.cyl(matStd('#d9d9d2', {rough: 0.9}), [x1 - 0.32, 2.55, 0], [x1 - 0.32, y1, 0], 0.15, 14);
        k.cyl(p, [x1 - 0.3, 0.7, 0.35], [x1 - 0.02, 0.7, 0.35], 0.16, 14);
      },
      'pompa-sentrifugal'(k, c, b) {
        const p = PAINT(b.warna || '#7d98a6'), s = BAJA(), m = LOGAM();
        k.box(s, [-0.62, 0, -0.22], [0.68, 0.08, 0.22]);
        k.cyl(p, [0.06, 0.4, 0], [0.66, 0.4, 0], 0.17, 18);
        k.box(s, [0.12, 0.08, -0.12], [0.6, 0.24, 0.12]);
        k.box(matStd('#d6b24a', {rough: 0.5}), [-0.06, 0.3, -0.1], [0.06, 0.5, 0.1]);
        k.cyl(p, [-0.34, 0.4, 0], [-0.12, 0.4, 0], 0.22, 22);
        k.box(s, [-0.3, 0.08, -0.1], [-0.16, 0.2, 0.1]);
        k.cyl(p, [-0.5, 0.4, 0], [-0.34, 0.4, 0], 0.057, 14);
        k.cyl(p, [-0.5, -0.05, 0], [-0.5, 0.4, 0], 0.057, 14);
        k.sph(p, [-0.5, 0.4, 0], 0.057, 10);
        k.cyl(p, [-0.1, 0.55, 0], [-0.1, 0.95, 0], 0.044, 14);
      },
      'pompa-ulir'(k, c, b) {
        const p = PAINT(b.warna || '#8c8f7a'), s = BAJA();
        k.box(s, [-0.7, 0, -0.21], [0.7, 0.08, 0.21]);
        k.cyl(PAINT('#7d98a6'), [0.1, 0.38, 0], [0.68, 0.38, 0], 0.16, 18);
        k.box(matStd('#d6b24a', {rough: 0.5}), [-0.02, 0.28, -0.09], [0.1, 0.48, 0.09]);
        k.cyl(p, [-0.62, 0.38, 0], [-0.02, 0.38, 0], 0.13, 18);
        k.box(s, [-0.5, 0.08, -0.1], [-0.15, 0.25, 0.1]);
        k.cyl(p, [-0.55, -0.05, 0], [-0.55, 0.3, 0], 0.045, 12);
        k.cyl(p, [-0.25, 0.48, 0], [-0.25, 0.85, 0], 0.038, 12);
      },
      saringan(k, c, b) {
        const p = PAINT(b.warna || '#7f8f86'), m = LOGAM();
        k.cyl(p, [0, 0, 0], [0, 1.1, 0], 0.27, 22);
        k.cyl(p, [0, 1.1, 0], [0, 1.18, 0], 0.31, 22);
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.cyl(m, [Math.cos(a) * 0.29, 1.17, Math.sin(a) * 0.29], [Math.cos(a) * 0.29, 1.22, Math.sin(a) * 0.29], 0.012, 6); }
        k.tor(m, [0, 1.3, 0], [1, 0, 0], 0.1, 0.012);
        k.cyl(p, [-0.36, 0.55, 0], [0.36, 0.55, 0], 0.11, 18);
      },
      'cooler-shell-tube'(k, c, b) {
        const p = PAINT(b.warna || '#a3adb2'), s = BAJA(), r = (b.diameter || 0.5) / 2, h = b.tinggi_sumbu || 0.75;
        k.cyl(p, [-1.0, h, 0], [1.0, h, 0], r, 24);
        for (const sx of [-1, 1]) {
          k.cyl(p, [sx * 1.0, h, 0], [sx * 1.04, h, 0], r + 0.04, 24);
          k.cyl(p, [sx * 1.04, h, 0], [sx * 1.22, h, 0], r * 0.92, 24);
          k.sph(p, [sx * 1.22, h, 0], r * 0.92, 18, 0.4);
          k.box(s, [sx * 0.6 - 0.08, 0, -r - 0.02], [sx * 0.6 + 0.08, h - r * 0.4, r + 0.02]);
        }
        k.cyl(p, [-1.28, h, 0], [-1.18, h, 0], 0.084, 14); k.cyl(p, [1.18, h, 0], [1.28, h, 0], 0.084, 14);
        k.cyl(p, [0.65, h, 0], [0.65, 1.0, 0], 0.057, 14); k.cyl(p, [-0.65, h, 0], [-0.65, 0.5, 0], 0.057, 14);
      },
      'katup-3-arah'(k, c, b) {
        const p = PAINT(b.warna || '#6f7d86'), s = BAJA(), h = b.tinggi_badan || 1.4;
        k.sph(p, [0, h, 0], 0.15, 16);
        k.cyl(p, [-0.25, h, 0], [0.25, h, 0], 0.06, 14); k.cyl(p, [0, h - 0.25, 0], [0, h, 0], 0.05, 14);
        k.cyl(GELAP(), [0, h + 0.12, 0], [0, h + 0.22, 0], 0.07, 14);
        k.box(matStd('#c8cdd0', {rough: 0.4, metal: 0.3}), [-0.09, h + 0.18, -0.07], [0.09, 1.65, 0.07]);
        k.box(s, [-0.05, 0, -0.33], [0.05, h - 0.1, -0.25]); k.box(s, [-0.05, h - 0.14, -0.3], [0.05, h - 0.08, -0.05]);
        k.box(s, [-0.18, 0, -0.42], [0.18, 0.02, -0.16]);
      },
      'tangki-ekspansi'(k, c, b) {
        const p = PAINT(b.warna || '#b4bcb4'), s = BAJA(), kh = b.tinggi_kaki || 0.4;
        for (const [x, z] of [[-0.42, -0.32], [0.42, -0.32], [-0.42, 0.32], [0.42, 0.32]]) k.box(s, [x - 0.04, 0, z - 0.04], [x + 0.04, kh, z + 0.04]);
        k.box(p, [-0.5, kh, -0.4], [0.5, 1.4, 0.4]);
        k.cyl(matStd('#d0e6ef', {rough: 0.1, metal: 0, transparent: true, opacity: 0.6}), [0.52, kh + 0.1, 0.2], [0.52, 1.3, 0.2], 0.02, 8);
        k.cyl(GELAP(), [0, 1.4, 0], [0, 1.45, 0], 0.18, 18);
        k.cyl(p, [0, 0.2, 0], [0, kh, 0], 0.024, 10);
      },
      'filter-duplex'(k, c, b) {
        const p = PAINT(b.warna || '#8a9096'), s = BAJA(), m = LOGAM();
        k.box(s, [-0.42, 0, -0.22], [0.42, 0.06, 0.22]);
        for (const x of [-0.2, 0.2]) { k.cyl(p, [x, 0.2, 0], [x, 0.92, 0], 0.13, 18); k.cyl(p, [x, 0.92, 0], [x, 0.97, 0], 0.15, 18); k.cyl(s, [x, 0.06, 0], [x, 0.2, 0], 0.05, 8); }
        k.box(p, [-0.1, 0.45, -0.1], [0.1, 0.65, 0.1]);
        k.box(matStd('#c43b2f', {rough: 0.5}), [-0.02, 0.65, -0.18], [0.02, 0.69, 0.18]);
        k.cyl(p, [-0.45, 0.55, 0], [-0.2, 0.55, 0], 0.045, 12); k.cyl(p, [0.2, 0.55, 0], [0.45, 0.55, 0], 0.045, 12);
      },
      separator(k, c, b) {
        const p = PAINT(b.warna || '#c9ccc6'), s = BAJA();
        k.box(p, [-0.45, 0, -0.35], [0.45, 0.7, 0.35]);
        k.cyl(p, [0, 0.7, 0], [0, 1.08, 0], 0.32, 26);
        k.sph(p, [0, 1.08, 0], 0.32, 22, 0.55);
        k.cyl(PAINT('#5c7a8a'), [-0.45, 0.32, 0], [-0.72, 0.32, 0], 0.16, 16);
        k.cyl(s, [0.25, 1.1, 0.15], [0.25, 1.35, 0.15], 0.018, 8); k.cyl(s, [-0.1, 1.1, 0.15], [-0.1, 1.35, 0.15], 0.018, 8);
      },
      kompresor(k, c, b) {
        const p = PAINT(b.warna || '#6e8a7b'), s = BAJA(), m = LOGAM();
        k.box(s, [-0.85, 0, -0.42], [0.85, 0.1, 0.42]);
        k.box(p, [-0.2, 0.1, -0.3], [0.6, 0.6, 0.3]);
        for (const x of [0.05, 0.38]) { k.cyl(p, [x, 0.6, 0], [x, 0.98, 0], 0.12, 16); k.cyl(GELAP(), [x, 0.98, 0], [x, 1.08, 0], 0.14, 16); }
        k.cyl(m, [-0.3, 0.42, 0], [-0.22, 0.42, 0], 0.3, 24);
        k.cyl(PAINT('#5c7a8a'), [-0.85, 0.4, 0], [-0.35, 0.4, 0], 0.22, 18);
        k.tor(m, [0.22, 0.85, 0.36], [0, 0, 1], 0.12, 0.012);
        k.cyl(m, [0.38, 1.0, 0], [0.65, 1.0, 0], 0.02, 8); k.cyl(m, [0.65, 1.0, 0], [0.65, 1.0, 0.45], 0.02, 8);
      },
      'botol-angin'(k, c, b) {
        const p = PAINT(b.warna || '#93a0a8'), s = BAJA(), m = LOGAM();
        k.cyl(s, [0, 0, 0], [0, 0.3, 0], 0.22, 16);
        k.cyl(p, [0, 0.55, 0], [0, 1.82, 0], 0.3, 24);
        k.sph(p, [0, 0.55, 0], 0.3, 20, 0.85); k.sph(p, [0, 1.82, 0], 0.3, 20, 0.85);
        k.box(GELAP(), [-0.16, 2.06, -0.08], [0.16, 2.22, 0.08]);
        for (const x of [-0.12, 0.12]) { k.cyl(m, [x, 2.22, 0], [x, 2.3, 0], 0.02, 8); k.tor(matStd('#c43b2f', {rough: 0.5}), [x, 2.18, 0.1], [0, 0, 1], 0.05, 0.008); }
      },
      'kotak-dimensi'(k, c, b) {
        const p = matStd(b.warna || '#c7b07a', {rough: 0.6, transparent: true, opacity: 0.35, depthWrite: false});
        k.box(p, c.kotak.min, c.kotak.max);
      },
    };
    BENTUK['tempa-lod-cadangan'] = BENTUK['pompa-sentrifugal'];

    const alatRoot = new THREE.Group(); alatRoot.name = 'alat'; scene.add(alatRoot);
    const objAlat = new Map(); // id -> {group, meshes, mats, alat}
    const pickables = [];
    const asetCache = new Map();

    async function paketTempa(path) {
      if (asetCache.has(path)) return asetCache.get(path);
      const man = o.aset && o.aset[path];
      if (!man || !root.TempaModel || !root.TempaMaterial) { asetCache.set(path, null); return null; }
      const p = root.TempaModel.decodePack(THREE, man).catch((e) => { console.warn('LOD Tempa gagal', path, e); return null; });
      asetCache.set(path, p);
      return p;
    }
    async function bangunTempa(card, grp) {
      const pk = await paketTempa(card.bentuk.aset);
      if (!pk) return false;
      const pres = pk.header.preset || {};
      const zona = {raw: '#4f4c48', mach: '#aeb2b5', cut: '#b32a20'};
      const dekat = new THREE.Group();
      for (const nm of Object.keys(pk.meta)) {
        const e = pk.meta[nm];
        const mat = root.TempaMaterial.create(THREE, Object.assign({}, pres[e.preset] || {}), {zona, kualitas: mobile ? 'hemat' : 'tinggi', env: 1.0});
        const mesh = new THREE.Mesh(pk[nm], mat);
        if (e.frame === 'local' && Array.isArray(e.origin)) mesh.position.set(e.origin[0], e.origin[1], e.origin[2]);
        dekat.add(mesh);
      }
      const jauh = new THREE.Group();
      const k = Kit(); BENTUK['pompa-sentrifugal'](k, card, {warna: '#8fa5a0'}); k.hasil(jauh);
      const lod = new THREE.LOD();
      lod.addLevel(dekat, 0); lod.addLevel(jauh, mobile ? 7 : 11);
      grp.add(lod);
      return true;
    }

    function hapusAlat(id) {
      const ob = objAlat.get(id);
      if (!ob) return;
      alatRoot.remove(ob.group);
      ob.group.traverse((x) => { if (x.isMesh) { const i = pickables.indexOf(x); if (i >= 0) pickables.splice(i, 1); } });
      objAlat.delete(id);
    }

    async function bangunAlat(a) {
      const grp = new THREE.Group(); grp.name = 'alat:' + a.id;
      if (a.jenis === 'slot') {
        const s = a.slot, card = a.kartu, b = card.bentuk || {};
        grp.position.set(s.pos[0], s.pos[1], s.pos[2]); grp.rotation.y = (s.rot_y || 0) * Math.PI / 180;
        let ok = false;
        if (b.jenis === 'tempa-lod') ok = await bangunTempa(card, grp);
        if (!ok) { const k = Kit(); (BENTUK[b.jenis === 'tempa-lod' ? (b.cadangan || 'pompa-sentrifugal') : b.jenis] || BENTUK['kotak-dimensi'])(k, card, b); k.hasil(grp); }
        // flens di setiap port kartu (titik sambung pipa)
        const kf = Kit(), mf = BAJA();
        for (const p of card.port || []) kf.flens(mf, p.pos, p.normal, (R.od(p.dn) / 2) * 1.55 + 0.012);
        kf.hasil(grp);
      } else if (a.jenis === 'kolektor') {
        // dirender bersama pipa
      } else if (a.jenis === 'sea-chest') {
        const k = Kit(), mn = a.kotak.min, mx = a.kotak.max;
        k.box(matStd('#2f5f4c', {rough: 0.3, metal: 0.1, transparent: true, opacity: 0.55, depthWrite: false}), mn, mx);
        const gr = BAJA();
        const bawah = mx[1] <= 0.001;
        for (let i = 0; i <= 6; i++) {
          if (bawah) { const x = mn[0] + (mx[0] - mn[0]) * i / 6; k.box(gr, [x - 0.015, mn[1], mn[2]], [x + 0.015, mn[1] + 0.03, mx[2]]); }
          else { const x = mn[0] + (mx[0] - mn[0]) * i / 6; const zz = Math.abs(mn[2]) > Math.abs(mx[2]) ? mn[2] : mx[2]; k.box(gr, [x - 0.015, mn[1], zz - 0.015], [x + 0.015, mx[1], zz + 0.015]); }
        }
        k.hasil(grp);
      } else if (a.jenis === 'tangki-db') {
        const k = Kit(), mn = a.kotak.min, mx = a.kotak.max;
        k.box(matStd('#b0852b', {rough: 0.25, metal: 0.05, transparent: true, opacity: 0.45, depthWrite: false}), [mn[0], mn[1] + 0.05, mn[2]], [mx[0], mx[1] - 0.35, mx[2]]);
        for (const p of a.port.values()) { const r = R.od(p.dn) / 2; k.cyl(BAJA(), [p.pos[0], -0.85, p.pos[2]], p.pos, r, 12); k.cyl(BAJA(), [p.pos[0], -0.95, p.pos[2]], [p.pos[0], -0.85, p.pos[2]], r * 1.6, 12, r); }
        k.hasil(grp);
      } else if (a.jenis === 'overboard') {
        const k = Kit(), p = [...a.port.values()][0], r = R.od(p.dn) / 2;
        k.cyl(BAJA(), p.pos, a.ujung, r, 14);
        const n = V(p.normal).multiplyScalar(-1);
        k.cyl(BAJA(), V(a.ujung).addScaledVector(n, -0.03).toArray(), a.ujung, r * 2.2, 18);
        k.flens(BAJA(), p.pos, p.normal, r * 1.55 + 0.012);
        k.hasil(grp);
      } else if (a.jenis === 'gearbox') {
        const k = Kit(), mn = a.kotak.min, mx = a.kotak.max, pnt = PAINT('#8fa39a'), m = LOGAM();
        k.box(BAJA(), [mn[0], 0, mn[2]], [mx[0], 0.3, mx[2]]);
        k.box(pnt, [mn[0] + 0.05, 0.3, mn[2] + 0.1], [mx[0] - 0.05, mx[1] - 0.3, mx[2] - 0.1]);
        k.cyl(pnt, [mn[0] + 0.05, mx[1] - 0.3, 0], [mx[0] - 0.05, mx[1] - 0.3, 0], (mx[2] - mn[2]) / 2 - 0.1, 24);
        const ps = a.def.poros;
        if (ps) {
          k.cyl(m, ps.dari, ps.ke, ps.diameter_m / 2, 20);
          k.cyl(m, [ps.ke[0] - 0.05, ps.ke[1], 0], [ps.ke[0] + 0.02, ps.ke[1], 0], ps.diameter_m, 24);
          const xb = (ps.dari[0] + ps.ke[0]) / 2;
          k.box(pnt, [xb - 0.25, 0, -0.35], [xb + 0.25, ps.ke[1] - 0.05, 0.35]);
          k.cyl(BAJA(), [0.0, ps.ke[1], 0], [0.35, ps.ke[1], 0], ps.diameter_m * 0.9, 20);
        }
        k.hasil(grp);
      }
      grp.userData.alat = a.id;
      const mats = new Set(), meshes = [];
      grp.traverse((x) => { if (x.isMesh) { x.userData.alat = a.id; meshes.push(x); pickables.push(x); (Array.isArray(x.material) ? x.material : [x.material]).forEach((m) => mats.add(m)); } });
      for (const m of mats) m.userData.asli = {opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite};
      alatRoot.add(grp);
      objAlat.set(a.id, {group: grp, meshes, mats: [...mats], alat: a});
    }

    // ------------------------------------------------------------------ pipa, flens, katup
    const pipaRoot = new THREE.Group(); pipaRoot.name = 'pipa'; scene.add(pipaRoot);
    let pipaSistem = new Map(); // sistem -> {mesh, mat, linkIdx:[]}
    const matPipa = new Map();
    function matPipaUntuk(sys, media) {
      if (!matPipa.has(sys)) { const m = matStd(CAT[media] || CAT.unknown, {rough: 0.42, metal: 0.2}); m.userData.asli = {opacity: 1, transparent: false, depthWrite: true}; matPipa.set(sys, m); }
      return matPipa.get(sys);
    }
    function tabung(garis, r, radial, out, li) {
      const P = garis.map(V);
      if (P.length < 2) return;
      const T = P.map((p, i) => P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
      let n = Math.abs(T[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(T[0]).normalize() : new THREE.Vector3(1, 0, 0).cross(T[0]).normalize();
      const base = out.pos.length / 3;
      for (let i = 0; i < P.length; i++) {
        if (i > 0) {
          const ax = T[i - 1].clone().cross(T[i]), s = ax.length();
          if (s > 1e-6) n.applyAxisAngle(ax.normalize(), Math.atan2(s, T[i - 1].dot(T[i])));
        }
        const bvec = T[i].clone().cross(n).normalize();
        for (let j = 0; j < radial; j++) {
          const th = j / radial * Math.PI * 2, d = n.clone().multiplyScalar(Math.cos(th)).addScaledVector(bvec, Math.sin(th));
          out.pos.push(P[i].x + d.x * r, P[i].y + d.y * r, P[i].z + d.z * r); out.nor.push(d.x, d.y, d.z); out.li.push(li);
        }
      }
      for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < radial; j++) {
        const a = base + i * radial + j, b = base + i * radial + (j + 1) % radial, c2 = a + radial, d2 = b + radial;
        out.idx.push(a, c2, b, b, c2, d2);
      }
    }
    let flensMesh = null, katupMeshes = [];
    function bangunPipa() {
      for (const ch of [...pipaRoot.children]) { pipaRoot.remove(ch); if (ch.geometry) ch.geometry.dispose(); }
      for (const ob of pipaSistem.values()) { const i = pickables.indexOf(ob.mesh); if (i >= 0) pickables.splice(i, 1); }
      pipaSistem = new Map();
      const per = new Map();
      const radial = mobile ? 10 : 14;
      const ambil = (sys, media) => { if (!per.has(sys)) per.set(sys, {media, pos: [], nor: [], idx: [], li: [], ids: []}); return per.get(sys); };
      const flens = [], katup = [];
      for (const l of Object.values(hasil.links)) {
        if (!l.garis || l.status === 'putus') continue;
        const b = ambil(l.sistem, l.medium);
        b.ids.push(l.id);
        tabung(l.garis, l.od_m / 2, radial, b, b.ids.length - 1);
        const g = l.garis, rf = l.od_m / 2 * 1.55 + 0.012;
        flens.push({p: g[0], d: V(g[1]).sub(V(g[0])).normalize(), r: rf});
        flens.push({p: g[g.length - 1], d: V(g[g.length - 1]).sub(V(g[g.length - 2])).normalize(), r: rf});
        for (const k of l.katup || []) katup.push(Object.assign({od: l.od_m}, k));
      }
      for (const k of Object.values(hasil.kolektor)) {
        const sys = k.sistem[0], b = ambil(sys, k.medium);
        b.ids.push('kol:' + k.id);
        tabung(k.garis, k.od_m / 2, radial, b, b.ids.length - 1);
        const a = w.alat.get(k.id), dir = V(k.garis[1]).sub(V(k.garis[0])).normalize();
        const terpakai = new Set([...a.port.values()].filter((p) => p.pos.join() === k.garis[0].join() || p.pos.join() === k.garis[1].join()).map((p) => p.pos.join()));
        for (const end of k.garis) if (!terpakai.has(end.join())) flens.push({p: end, d: dir, r: k.od_m / 2 + 0.004, tutup: true});
      }
      for (const [sys, b] of per) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
        g.setAttribute('linkIndex', new THREE.Float32BufferAttribute(b.li, 1));
        g.setIndex(b.idx); g.computeBoundingSphere();
        const mesh = new THREE.Mesh(g, matPipaUntuk(sys, b.media));
        mesh.name = 'pipa:' + sys; mesh.userData.sistem = sys; mesh.userData.ids = b.ids;
        pipaRoot.add(mesh); pickables.push(mesh);
        pipaSistem.set(sys, {mesh, ids: b.ids, media: b.media});
      }
      // flens (instanced)
      const fg = new THREE.CylinderGeometry(1, 1, 1, 18, 1);
      flensMesh = new THREE.InstancedMesh(fg, matStd('#6c7478', {rough: 0.45, metal: 0.55}), flens.length);
      const q = new THREE.Quaternion(), M = new THREE.Matrix4();
      flens.forEach((f, i) => {
        q.setFromUnitVectors(up, f.d);
        const c = V(f.p).addScaledVector(f.d, f.tutup ? 0 : -0.014);
        M.compose(c, q, new THREE.Vector3(f.r, f.tutup ? 0.02 : 0.026, f.r));
        flensMesh.setMatrixAt(i, M);
      });
      flensMesh.name = 'flens'; pipaRoot.add(flensMesh);
      // katup
      const kk = Kit(), badan = matStd('#4d5559', {rough: 0.5, metal: 0.35}), roda = matStd('#c43b2f', {rough: 0.5});
      for (const k of katup) {
        const t = V(k.arah).normalize(), c = V(k.pos), r = k.od / 2;
        let s = Math.abs(t.y) > 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
        s = s.sub(t.clone().multiplyScalar(s.dot(t))).normalize();
        const a = c.clone().addScaledVector(t, -r * 0.9), b = c.clone().addScaledVector(t, r * 0.9);
        if (k.jenis === 'kupu-kupu') {
          kk.cyl(badan, c.clone().addScaledVector(t, -0.04).toArray(), c.clone().addScaledVector(t, 0.04).toArray(), r + 0.035, 18);
          kk.box(badan, c.clone().addScaledVector(s, r + 0.02).toArray().map((v, i) => v - 0.04), c.clone().addScaledVector(s, r + 0.12).toArray().map((v) => v + 0.04));
        } else if (k.jenis === 'searah') {
          kk.cyl(badan, a.toArray(), b.toArray(), r + 0.03, 18);
          kk.cyl(badan, c.toArray(), c.clone().addScaledVector(s, r + 0.09).toArray(), r * 0.75, 14);
        } else {
          kk.cyl(badan, a.toArray(), b.toArray(), r + 0.035, 18);
          const top = c.clone().addScaledVector(s, r + 0.22 + r);
          kk.cyl(badan, c.toArray(), top.toArray(), r * 0.55 + 0.02, 14);
          kk.cyl(LOGAM(), top.toArray(), top.clone().addScaledVector(s, 0.12).toArray(), 0.012, 8);
          kk.tor(roda, top.clone().addScaledVector(s, 0.12).toArray(), s.toArray(), Math.max(0.09, r * 1.1), 0.012);
        }
      }
      katupMeshes = kk.hasil(pipaRoot);
    }

    // ------------------------------------------------------------------ aliran (OrangMesinFlow)
    let flow = null;
    function bangunAliran() {
      if (flow) { scene.remove(flow.group); flow = null; }
      if (!root.OrangMesinFlow) return;
      const f = R.aliran(w, hasil, {rasioPita: 0.42});
      try {
        flow = root.OrangMesinFlow.create(THREE, {routes: f.routes, scope: f.scope, mobile, ratedRpm: 1000, style: o.gaya || null, showEstimated: true});
        flow.group.visible = false;
        scene.add(flow.group);
      } catch (e) { console.warn('aliran tidak tersedia', e); flow = null; }
    }

    // ------------------------------------------------------------------ status dunia
    let w = null, hasil = null;
    async function rakit(ubahSlot) {
      w = R.dunia({ga, kartu: data.kartu, sistem: data.sistem, isi});
      hasil = R.rutekan(w);
      for (const a of w.alat.values()) {
        if (ubahSlot && objAlat.has(a.id) && !ubahSlot.has(a.id)) { objAlat.get(a.id).alat = a; continue; }
        hapusAlat(a.id);
        await bangunAlat(a);
      }
      bangunPipa();
      bangunAliran();
      terapkanTampilan();
    }

    // ------------------------------------------------------------------ tampilan: sistem, X-ray, sorot
    const st = {sistem: null, xray: false, label: true, alir: true, sorot: null, tur: null};
    function setOpasitas(m, op) {
      const a = m.userData.asli || {opacity: 1, transparent: false, depthWrite: true};
      if (op >= 0.999) { m.opacity = a.opacity; m.transparent = a.transparent; m.depthWrite = a.depthWrite; }
      else { m.opacity = Math.min(a.opacity, op); m.transparent = true; m.depthWrite = false; }
      m.needsUpdate = true;
    }
    for (const m of [...lantaiMats, matRel]) m.userData.asli = {opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite};
    function terapkanTampilan() {
      const sys = st.sistem;
      for (const m of lantaiMats) setOpasitas(m, st.xray ? 0.14 : 1);
      setOpasitas(matRel, st.xray ? 0.3 : 1);
      for (const ob of objAlat.values()) {
        const terlibat = !sys || (ob.alat.sistem || []).includes(sys);
        const op = st.xray ? (terlibat ? 0.55 : 0.12) : (terlibat ? 1 : 0.16);
        for (const m of ob.mats) setOpasitas(m, op);
      }
      for (const [s, ob] of pipaSistem) {
        const aktif = !sys || s === sys;
        const kaca = aktif && st.alir && sys && flow;
        setOpasitas(ob.mesh.material, aktif ? (kaca ? 0.5 : 1) : 0.07);
        // sistem terpilih menyala lembut dengan warna medianya supaya jalurnya mudah diikuti
        ob.mesh.material.emissive.copy(sys && aktif ? C(CAT[ob.media] || CAT.unknown).multiplyScalar(0.45) : C('#000000'));
      }
      if (flensMesh) setOpasitas(flensMesh.material, sys ? 0.25 : 1);
      for (const km of katupMeshes) setOpasitas(km.material, sys ? 0.35 : 1);
      if (flow) {
        flow.group.visible = !!(sys && st.alir);
        if (sys) { const media = data.sistem.find((s) => s.id === sys).media; flow.showMedia([media]); flow.setXray(true); }
        if (flow.group.visible) flow.start({fillSeconds: 2.2});
      }
      emit('tampilan', Object.assign({}, st));
    }
    function sorot(id) {
      if (st.sorot && objAlat.has(st.sorot)) for (const m of objAlat.get(st.sorot).mats) { if (m.emissive) m.emissive.setRGB(0, 0, 0); if (m.userData.tempa && root.TempaMaterial) root.TempaMaterial.setHighlight(m, 0, 0, 0); }
      st.sorot = id;
      if (id && objAlat.has(id)) for (const m of objAlat.get(id).mats) { if (m.emissive) m.emissive.copy(C('#0d4f49')); if (m.userData.tempa && root.TempaMaterial) root.TempaMaterial.setHighlight(m, 0.05, 0.3, 0.27); }
    }

    // ------------------------------------------------------------------ kamera: preset, animasi, pemilihan sudut
    let anim = null;
    function terbang(pos, target, detik) {
      anim = {p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), t: 0, d: detik ?? 1.1};
    }
    const SUDUT = {
      '3/4': [-0.55, 0.62, 0.78], depan: [1, 0.35, 0.02], belakang: [-1, 0.35, 0.02], kanan: [0.02, 0.4, 1], kiri: [0.02, 0.4, -1], atas: [0.001, 1, 0.12],
    };
    function sudut(nama, instan) {
      const d = V(SUDUT[nama] || SUDUT['3/4']).normalize();
      const jarak = 25 * Math.max(1, Math.pow(1.35 / Math.max(0.3, camera.aspect), 0.62));
      const pos = pusat.clone().addScaledVector(d, jarak);
      if (instan) { camera.position.copy(pos); controls.target.copy(pusat); controls.update(); anim = null; }
      else terbang(pos, pusat, 1.0);
    }
    const ray = new THREE.Raycaster();
    function kotakTarget(t) {
      const box = new THREE.Box3();
      if (t.jenis === 'alat' && objAlat.has(t.id)) {
        const a = w.alat.get(t.id);
        if (a && a.kotak) box.set(V(a.kotak.min), V(a.kotak.max));
        else box.setFromObject(objAlat.get(t.id).group);
        if (a && a.jenis === 'kolektor') box.set(V(a.kotak.min), V(a.kotak.max));
      } else if (t.jenis === 'port') {
        const c = R.cariPort(w, t.id);
        if (!c.err) { const p = V(c.p.pos); box.setFromCenterAndSize(p, new THREE.Vector3(0.6, 0.6, 0.6)); }
      } else if (t.jenis === 'pipa' && hasil.links[t.id]) {
        for (const p of hasil.links[t.id].garis) box.expandByPoint(V(p));
      }
      if (box.isEmpty()) box.setFromCenterAndSize(pusat, new THREE.Vector3(1, 1, 1));
      return box;
    }
    function penghalang() {
      const out = [];
      if (!st.xray) out.push(...ruang.children.filter((x) => x.isMesh && x.name !== 'lambung' && !x.userData.grating && x.name !== 'lampu' && x.name !== 'gading'));
      for (const ob of objAlat.values()) out.push(...ob.meshes);
      return out;
    }
    /** 16 kandidat (8 arah × 2 jarak); nilai = titik sampel yang terlihat, minus jarak dari kamera sebelumnya. */
    function pilihSudut(t) {
      const box = kotakTarget(t), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      const rad = Math.max(0.6, size.length() / 2);
      const fov = camera.fov * Math.PI / 180, aspect = camera.aspect || 1;
      const fit = rad / Math.sin(Math.min(fov, fov * aspect) / 2) * 1.15;
      const sampel = [c.clone()];
      for (const sx of [-0.35, 0.35]) for (const sy of [-0.35, 0.35]) sampel.push(c.clone().add(new THREE.Vector3(size.x * sx, size.y * sy, size.z * (sx * sy > 0 ? 0.35 : -0.35))));
      const occ = penghalang().filter((m) => m.userData.alat !== t.id);
      const kandidat = [];
      for (const az of [0, 90, 180, 270]) for (const el of [22, 52]) for (const k of [1.0, 1.7]) {
        const a = az * Math.PI / 180 + 0.6, e = el * Math.PI / 180;
        const dir = new THREE.Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
        const pos = c.clone().addScaledVector(dir, Math.max(2.2, fit * k));
        let lihat = 0;
        for (const s of sampel) {
          const d = s.clone().sub(pos), l = d.length();
          ray.set(pos, d.normalize()); ray.far = l - 0.05;
          const hit = ray.intersectObjects(occ, false).filter((h) => !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.3));
          if (!hit.length) lihat++;
        }
        const skor = lihat / sampel.length - 0.02 * pos.distanceTo(camera.position) / 10 - (k > 1 ? 0.04 : 0);
        kandidat.push({pos, skor, lihat: lihat / sampel.length, az, el, k});
      }
      kandidat.sort((p, q) => q.skor - p.skor);
      return {c, best: kandidat[0], kandidat};
    }

    // ------------------------------------------------------------------ label & anotasi (DOM)
    const lapisLabel = o.lapisLabel, lapisAnotasi = o.lapisAnotasi;
    const labelEl = new Map();
    const PRIOR = ['mesin-induk', 'generator-1', 'generator-2', 'pompa-air-laut-1', 'cooler-lo', 'cooler-jw', 'kompresor-1', 'botol-angin-1', 'purifier-lo', 'tangki-ekspansi', 'saringan-1', 'sc-rendah', 'sc-tinggi', 'ob-kanan', 'ob-kiri', 'pompa-air-laut-2', 'pompa-air-tawar-1', 'pompa-lo-1', 'filter-lo', 'katup-termostatik', 'kompresor-2', 'botol-angin-2', 'pompa-air-tawar-2', 'pompa-lo-2', 'saringan-2', 'tangki-sump-lo'];
    function namaPendek(a) { return (a.slot ? a.slot.nama : a.nama).replace(/ \(.*\)$/, ''); }
    const _v = new THREE.Vector3();
    function layar(p) {
      _v.copy(p).project(camera);
      const r = o.kanvas.getBoundingClientRect();
      return {x: (_v.x * 0.5 + 0.5) * r.width, y: (-_v.y * 0.5 + 0.5) * r.height, dalam: _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05};
    }
    function perbaruiLabel() {
      if (!lapisLabel) return;
      const tampil = st.label && !st.tur;
      const dipakai = [];
      const daftar = PRIOR.filter((id) => w.alat.has(id) && (!st.sistem || (w.alat.get(id).sistem || []).includes(st.sistem)));
      const batas = mobile ? 5 : 14;
      let n = 0;
      for (const id of PRIOR) {
        let el = labelEl.get(id);
        const on = tampil && daftar.includes(id) && n < batas;
        if (!on) { if (el) el.style.display = 'none'; continue; }
        const a = w.alat.get(id), box = a.kotak;
        if (!box) continue;
        const p = new THREE.Vector3((box.min[0] + box.max[0]) / 2, box.max[1] + 0.25, (box.min[2] + box.max[2]) / 2);
        const s = layar(p);
        if (!el) { el = document.createElement('div'); el.className = 'km-label'; lapisLabel.appendChild(el); labelEl.set(id, el); }
        el.textContent = namaPendek(a);
        el.style.display = 'block';
        const wl = el.offsetWidth || 90, hl = 24;
        const rect = {x: s.x - wl / 2, y: s.y - hl, w: wl, h: hl};
        const tabrak = dipakai.some((q) => rect.x < q.x + q.w + 4 && rect.x + rect.w + 4 > q.x && rect.y < q.y + q.h + 2 && rect.y + rect.h + 2 > q.y);
        if (!s.dalam || tabrak) { el.style.display = 'none'; continue; }
        dipakai.push(rect); n++;
        el.style.display = 'block'; el.style.transform = `translate(${Math.round(rect.x)}px, ${Math.round(rect.y)}px)`;
      }
    }

    // ------------------------------------------------------------------ tur per sistem
    function turMulai(sysId) {
      const sys = data.sistem.find((s) => s.id === sysId) || data.sistem[0];
      st.sistem = sys.id; st.tur = {sistem: sys.id, i: 0, langkah: sys.tur || []};
      terapkanTampilan();
      turKe(0);
    }
    function turKe(i) {
      if (!st.tur) return;
      const L2 = st.tur.langkah;
      st.tur.i = Math.max(0, Math.min(L2.length - 1, i));
      const lk = L2[st.tur.i];
      const s = pilihSudut(lk.target);
      st.tur.pilihan = {az: s.best.az, el: s.best.el, jarak: +s.best.pos.distanceTo(s.c).toFixed(2), terlihat: s.best.lihat, kandidat: s.kandidat.length};
      st.tur.titik = s.c.clone();
      sorot(lk.target.jenis === 'alat' ? lk.target.id : (lk.target.jenis === 'port' ? lk.target.id.split('.')[0] : null));
      terbang(s.best.pos, s.c, 1.2);
      emit('tur', {sistem: st.tur.sistem, i: st.tur.i, n: L2.length, teks: lk.teks, target: lk.target, nama: namaTarget(lk.target), pilihan: st.tur.pilihan});
    }
    function namaTarget(t) {
      if (t.jenis === 'alat') return namaPendek(w.alat.get(t.id));
      if (t.jenis === 'port') { const [a, p] = t.id.split('.'); return namaPendek(w.alat.get(a)) + ' · ' + p.replace(/_/g, ' '); }
      if (t.jenis === 'pipa') return (hasil.links[t.id] || {}).label || t.id;
      return '';
    }
    function turTutup() { st.tur = null; sorot(null); if (lapisAnotasi) lapisAnotasi.innerHTML = ''; emit('tur', null); }
    let anotasi = null;
    function perbaruiAnotasi() {
      if (!lapisAnotasi) return;
      if (!st.tur || !st.tur.titik || !st.label) { if (anotasi) { anotasi.wrap.style.display = 'none'; } return; }
      if (!anotasi) {
        const wrap = document.createElement('div'); wrap.className = 'km-anotasi';
        wrap.innerHTML = '<svg class="km-leader"><defs><marker id="km-ujung" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L9 5L1 9z"/></marker></defs><line marker-end="url(#km-ujung)"/></svg><div class="km-kartu"><div class="km-no"></div><div class="km-teks"></div></div>';
        lapisAnotasi.appendChild(wrap);
        anotasi = {wrap, svg: wrap.querySelector('svg'), line: wrap.querySelector('line'), kartu: wrap.querySelector('.km-kartu'), no: wrap.querySelector('.km-no'), teks: wrap.querySelector('.km-teks')};
      }
      const lk = st.tur.langkah[st.tur.i], s = layar(st.tur.titik);
      anotasi.no.textContent = `${st.tur.i + 1}/${st.tur.langkah.length} · ${namaTarget(lk.target)}`;
      anotasi.teks.textContent = lk.teks;
      if (!s.dalam) { anotasi.wrap.style.display = 'none'; return; }
      anotasi.wrap.style.display = 'block';
      const r = o.kanvas.getBoundingClientRect();
      const kw = Math.min(mobile ? 230 : 280, r.width - 24), kh = anotasi.kartu.offsetHeight || 60;
      // tempatkan kartu di sisi ruang kosong terjauh dari target, tidak menutupi target
      let kx = s.x < r.width / 2 ? Math.min(r.width - kw - 12, s.x + 70) : Math.max(12, s.x - kw - 70);
      let ky = s.y < r.height * 0.45 ? s.y + 60 : s.y - kh - 60;
      ky = Math.max(12, Math.min(r.height - kh - (mobile ? 140 : 110), ky));
      anotasi.kartu.style.width = kw + 'px';
      anotasi.kartu.style.transform = `translate(${Math.round(kx)}px, ${Math.round(ky)}px)`;
      const ax = kx + (s.x > kx + kw ? kw : s.x < kx ? 0 : kw / 2), ay = ky + (s.y > ky + kh ? kh : s.y < ky ? 0 : kh / 2);
      const dx = s.x - ax, dy = s.y - ay, dl = Math.hypot(dx, dy) || 1;
      anotasi.line.setAttribute('x1', ax); anotasi.line.setAttribute('y1', ay);
      anotasi.line.setAttribute('x2', s.x - dx / dl * 10); anotasi.line.setAttribute('y2', s.y - dy / dl * 10);
      anotasi.svg.setAttribute('width', r.width); anotasi.svg.setAttribute('height', r.height);
    }

    // ------------------------------------------------------------------ pilih (ketuk)
    let turun = null;
    o.kanvas.addEventListener('pointerdown', (e) => { turun = {x: e.clientX, y: e.clientY}; });
    o.kanvas.addEventListener('pointerup', (e) => {
      if (!turun || Math.hypot(e.clientX - turun.x, e.clientY - turun.y) > 6) return;
      const r = o.kanvas.getBoundingClientRect();
      const m = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(m, camera); ray.far = 200;
      const hits = ray.intersectObjects(pickables, false).filter((h) => !(h.object.material.transparent && h.object.material.opacity < 0.2));
      if (!hits.length) { sorot(null); emit('pilih', null); return; }
      const h = hits[0];
      if (h.object.userData.sistem) {
        const li = h.object.geometry.attributes.linkIndex.getX(h.face.a), id = h.object.userData.ids[Math.round(li)];
        emit('pilih', infoPipa(id));
      } else if (h.object.userData.alat) { sorot(h.object.userData.alat); emit('pilih', infoAlat(h.object.userData.alat)); }
    });
    function infoPipa(id) {
      if (id.startsWith('kol:')) { const k = hasil.kolektor[id.slice(4)]; return {jenis: 'pipa', id, nama: k.nama, sistem: k.sistem, media: NAMA_MEDIA[k.medium], dn: k.dn, status: 'kolektor'}; }
      const l = hasil.links[id];
      return {jenis: 'pipa', id, nama: l.label || id, sistem: [l.sistem], media: NAMA_MEDIA[l.medium], dn: l.dn, panjang_m: l.panjang_m, dari: l.dari, ke: l.ke, status: l.status};
    }
    function infoAlat(id) {
      const a = w.alat.get(id);
      const ports = [...a.port.values()].map((p) => {
        const ref = id + '.' + p.id, l = Object.values(hasil.links).find((x) => x.dari === ref || x.ke === ref);
        return {id: p.id, dn: p.dn, link: l ? l.id : null, label: l ? l.label : null, status: l ? l.status : (p.fase === 2 ? 'fase 2' : 'belum disambung'), sistem: p.sistem || (l && l.sistem) || null};
      });
      const out = {jenis: 'alat', id, nama: a.slot ? a.slot.nama : a.nama, sistem: a.sistem || [], ports};
      if (a.kartu) {
        out.kartu = {id: a.kartu.id, nama: a.kartu.nama, status: STATUS[a.kartu.status] || a.kartu.status, basis: a.kartu.basis, catatan: a.kartu.catatan || null};
        out.slot = a.slot.id;
        out.kandidat = Object.values(data.kartu).filter((k) => (k.peran || []).includes(a.slot.peran)).map((k) => ({id: k.id, nama: k.nama, status: STATUS[k.status] || k.status, aktif: k.id === a.kartu.id}));
      }
      return out;
    }

    // ------------------------------------------------------------------ tukar slot
    async function tukar(slotId, kartuId) {
      const lama = isi[slotId];
      if (!data.kartu[kartuId]) throw new Error('kartu tidak ada: ' + kartuId);
      isi[slotId] = kartuId;
      const sebelum = hasil;
      await rakit(new Set([slotId]));
      const terdampak = Object.values(hasil.links).filter((l) => l.dari.startsWith(slotId + '.') || l.ke.startsWith(slotId + '.'));
      const berubah = Object.values(hasil.links).filter((l) => sebelum.links[l.id] && JSON.stringify(sebelum.links[l.id].titik) !== JSON.stringify(l.titik)).map((l) => l.id);
      const card = data.kartu[kartuId], dasar = data.kartu[data.konfigurasi.isi[slotId]];
      const uk = (k) => [0, 1, 2].map((i) => +(k.kotak.max[i] - k.kotak.min[i]).toFixed(2));
      const laporan = {slot: slotId, dari: lama, ke: kartuId, nama: card.nama, status: STATUS[card.status] || card.status,
        ukuran: uk(card), ukuran_standar: uk(dasar),
        pipa: terdampak.map((l) => ({id: l.id, label: l.label, status: l.status, alasan: l.alasan || null})),
        dirutekan_ulang: berubah, putus: terdampak.filter((l) => l.status === 'putus').length, ringkasan: hasil.ringkasan, catatan: card.catatan || null};
      emit('tukar', laporan);
      return laporan;
    }

    // ------------------------------------------------------------------ loop
    function ukur() {
      const r = o.kanvas.parentElement.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix();
    }
    root.addEventListener('resize', ukur);
    let last = performance.now(), frames = 0;
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (anim) {
        anim.t = Math.min(1, anim.t + dt / anim.d);
        const e = anim.t < 0.5 ? 2 * anim.t * anim.t : 1 - Math.pow(-2 * anim.t + 2, 2) / 2;
        camera.position.lerpVectors(anim.p0, anim.p1, e); controls.target.lerpVectors(anim.t0, anim.t1, e);
        if (anim.t >= 1) anim = null;
      }
      controls.update();
      if (flow && flow.group.visible) flow.update(dt);
      if (st.sorot && objAlat.has(st.sorot)) {
        const k = 0.5 + 0.5 * Math.sin(now / 260);
        for (const m of objAlat.get(st.sorot).mats) if (m.emissive && !m.userData.tempa) m.emissive.copy(C('#0d4f49')).multiplyScalar(0.6 + k * 0.8);
      }
      renderer.render(scene, camera);
      perbaruiLabel(); perbaruiAnotasi();
      frames++;
      requestAnimationFrame(loop);
    }

    await rakit(null);
    ukur();
    sudut('3/4', true);
    requestAnimationFrame(loop);

    const api = {
      on(n, f) { (ev[n] = ev[n] || []).push(f); },
      sistem: data.sistem.map((s) => ({id: s.id, nama: s.nama, media: s.media, warna: CAT[s.media], namaMedia: NAMA_MEDIA[s.media], langkah: (s.tur || []).length, varian: s.varian})),
      setSistem(id) { st.sistem = id || null; terapkanTampilan(); },
      setXray(on) { st.xray = !!on; terapkanTampilan(); },
      setLabel(on) { st.label = !!on; },
      setAlir(on) { st.alir = !!on; terapkanTampilan(); },
      sudut,
      tur: {mulai: turMulai, ke: turKe, maju: () => st.tur && turKe(st.tur.i + 1), mundur: () => st.tur && turKe(st.tur.i - 1), tutup: turTutup},
      slot() { return data.ga.slot.map((s) => ({id: s.id, nama: s.nama, peran: s.peran, isi: isi[s.id], namaIsi: (data.kartu[isi[s.id]] || {}).nama,
        kandidat: Object.values(data.kartu).filter((k) => (k.peran || []).includes(s.peran)).map((k) => ({id: k.id, nama: k.nama, status: STATUS[k.status] || k.status}))})); },
      tukar,
      kembalikan: async () => { for (const k of Object.keys(isi)) isi[k] = data.konfigurasi.isi[k]; await rakit(null); emit('tukar', null); },
      info: infoAlat,
      fokus(id) { const s = pilihSudut({jenis: 'alat', id}); sorot(id); terbang(s.best.pos, s.c, 1.0); },
      status: () => ({sistem: st.sistem, xray: st.xray, label: st.label, alir: st.alir, tur: st.tur ? {sistem: st.tur.sistem, i: st.tur.i, pilihan: st.tur.pilihan} : null,
        ringkasan: hasil.ringkasan, frames, kalori: renderer.info.render, isi: Object.assign({}, isi), flow: flow ? {aktif: flow.group.visible, links: flow.links().length, warnings: flow.warnings || []} : null}),
      rute: () => hasil,
      NAMA_MEDIA, CAT,
    };
    return api;
  }

  root.KamarMesinDunia = {mulai, versi: '1.0.0'};
})(typeof globalThis !== 'undefined' ? globalThis : this);
