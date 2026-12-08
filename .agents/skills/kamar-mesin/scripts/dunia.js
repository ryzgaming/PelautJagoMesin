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
    renderer.toneMappingExposure = 1.0;
    const scene = new THREE.Scene();
    scene.background = C('#15191c');
    if (root.TempaStage && root.TempaStage.environment) {
      try { scene.environment = root.TempaStage.environment(THREE, renderer).texture; } catch (e) { /* lingkungan opsional */ }
    }
    const camera = new THREE.PerspectiveCamera(mobile ? 52 : 40, 1, 0.05, 160);
    const controls = new THREE.OrbitControls(camera, o.kanvas);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true;
    controls.minDistance = 1.0; controls.maxDistance = 120; controls.maxPolarAngle = Math.PI * 0.495;
    const pusat = new THREE.Vector3(L / 2, 4.5, 0);
    scene.add(new THREE.HemisphereLight(C('#e3ebee'), C('#3b4144'), 1.35));
    const key = new THREE.DirectionalLight(C('#fff6e8'), 2.3); key.position.set(L / 2 + 4, 26, 6);
    key.target.position.set(L / 2, 0, 0); scene.add(key); scene.add(key.target);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    key.castShadow = true; key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    Object.assign(key.shadow.camera, {left: -18, right: 18, top: 18, bottom: -18, near: 2, far: 60});
    key.shadow.bias = -0.0005; key.shadow.normalBias = 0.025; key.shadow.camera.updateProjectionMatrix();
    const fill = new THREE.DirectionalLight(C('#cfe2ff'), 0.7); fill.position.set(-6, 8, -10); scene.add(fill);

    // ------------------------------------------------------------------ alat bantu geometri
    const up = new THREE.Vector3(0, 1, 0);
    function matStd(hex, opt) {
      opt = opt || {};
      return new THREE.MeshStandardMaterial({color: C(hex), roughness: opt.rough ?? 0.55, metalness: opt.metal ?? 0.15,
        side: opt.side ?? THREE.FrontSide, envMapIntensity: opt.env ?? 0.9, transparent: !!opt.transparent, opacity: opt.opacity ?? 1,
        depthWrite: opt.depthWrite ?? true, emissive: opt.emissive ? C(opt.emissive) : undefined});
    }
    // ---- material Tempa untuk semua permukaan (preset dari references/preset-material.json)
    const PRE = (o.presetTempa && o.presetTempa.preset) || {};
    const ZONA = (o.presetTempa && o.presetTempa.zona_bawaan) || {raw: '#4f4c48', mach: '#aeb2b5', cut: '#b32a20'};
    const TM = root.TempaMaterial;
    function matT(preset, over, zona, side) {
      const p = Object.assign({}, PRE[preset] || {}, over || {});
      const m = TM ? TM.create(THREE, p, {zona: ZONA, kualitas: mobile ? 'hemat' : 'tinggi', env: 1.0, side})
        : matStd(p.warna || '#999999', {rough: p.rough, metal: p.metal, side});
      m.userData.zona = zona || [0, 0];
      return m;
    }
    function auxTetap(g, ao, zona) {
      const n = g.attributes.position.count, a = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { a[i * 4] = ao * 255; a[i * 4 + 1] = (zona ? zona[0] : 0) * 255; a[i * 4 + 2] = (zona ? zona[1] : 0) * 255; }
      g.setAttribute('aux', new THREE.BufferAttribute(a, 4, true));
      return g;
    }
    /** Kotak bertepi bulat (pola RoundedBoxGeometry three.js) di pusat (0,0,0). */
    function rboxGeo(w, h, d, r, seg) {
      r = Math.max(0.002, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
      const sg = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, sg, sg, sg), pos = g.attributes.position, nor = g.attributes.normal;
      const half = 0.5 / sg, bx = [w / 2 - r, h / 2 - r, d / 2 - r], v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i); n.copy(v);
        n.x -= Math.sign(n.x) * half; n.y -= Math.sign(n.y) * half; n.z -= Math.sign(n.z) * half; n.normalize();
        pos.setXYZ(i, bx[0] * Math.sign(v.x) + n.x * r, bx[1] * Math.sign(v.y) + n.y * r, bx[2] * Math.sign(v.z) + n.z * r);
        nor.setXYZ(i, n.x, n.y, n.z);
      }
      return g;
    }
    function gabung(items) {
      let nv = 0, ni = 0;
      for (const it of items) { nv += it.g.attributes.position.count; ni += it.g.index ? it.g.index.count : it.g.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni), aux = new Uint8Array(nv * 4);
      const v = new THREE.Vector3(), nm = new THREE.Matrix3();
      let vo = 0, io = 0;
      for (const it of items) {
        const p = it.g.attributes.position, n = it.g.attributes.normal;
        nm.getNormalMatrix(it.m);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(it.m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
        }
        const z = it.z || [0, 0];
        for (let i = 0; i < p.count; i++) { aux[(vo + i) * 4] = 255; aux[(vo + i) * 4 + 1] = z[0] * 255; aux[(vo + i) * 4 + 2] = z[1] * 255; }
        if (it.g.index) for (let i = 0; i < it.g.index.count; i++) idx[io + i] = it.g.index.getX(i) + vo;
        else for (let i = 0; i < p.count; i++) idx[io + i] = vo + i;
        vo += p.count; io += it.g.index ? it.g.index.count : p.count;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('aux', new THREE.BufferAttribute(aux, 4, true));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      g.userData.bakeAO = true;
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
      const tambah = (mat, g, m) => { if (!per.has(mat)) per.set(mat, []); per.get(mat).push({g, m, z: mat.userData.zona}); };
      const k = {
        box(mat, a, b, r) {
          const w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]), d = Math.abs(b[2] - a[2]);
          const c = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
          const rr = r ?? Math.min(0.035, Math.min(w, h, d) * 0.18);
          if (rr < 0.004) tambah(mat, GEO.box, new THREE.Matrix4().compose(c, new THREE.Quaternion(), new THREE.Vector3(w, h, d)));
          else tambah(mat, rboxGeo(w, h, d, rr, mobile ? 1 : 2), new THREE.Matrix4().makeTranslation(c.x, c.y, c.z));
          return k;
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
        raw(mat, g, m) { tambah(mat, g, m); return k; },
        flens(mat, c, n, r) { const N = V(n).normalize(); return k.cyl(mat, V(c).addScaledVector(N, -0.012).toArray(), V(c).addScaledVector(N, 0.012).toArray(), r, 18); },
        hasil(parent) {
          const meshes = [];
          for (const [mat, items] of per) {
            const mesh = new THREE.Mesh(gabung(items), mat);
            mesh.castShadow = !mat.transparent; mesh.receiveShadow = true;
            parent.add(mesh); meshes.push(mesh);
          }
          return meshes;
        },
      };
      return k;
    }

    // ------------------------------------------------------------------ ruang (lambung, lantai, flat, tangga)
    const ruang = new THREE.Group(); ruang.name = 'ruang'; scene.add(ruang);
    const matLambung = matT('cat_mesin', {warna: '#e6e6df', rough: 0.62, cc: 0.08, grime: 0.55, bump: 0.25, mottle: 0.05}, [0, 0], THREE.BackSide);
    const matRangka = matT('cat_mesin', {warna: '#d9dad3', rough: 0.6, cc: 0.05, grime: 0.6, bump: 0.25}, [0, 0]);
    const matTankTop = matT('cat_bed', {warna: '#5e6563', rough: 0.5, grime: 0.85, mottle: 0.08}, [0, 0], THREE.DoubleSide);
    const matLantai = matT('cat_mesin', {warna: '#4aa36a', rough: 0.55, metal: 0.15, cc: 0.12, grime: 0.45, bump: 0.3}, [0, 0], THREE.DoubleSide);
    const matGrating = matT('baja_seng', {grime: 0.35}, [0, 0], THREE.DoubleSide);
    const matRel = matT('cat_pelindung', null, [0, 0]);
    const matLampu = new THREE.MeshBasicMaterial({color: C('#f4fbff')});
    const lantaiMats = [matTankTop, matLantai, matGrating, matRangka];
    let texGrating = null;
    function matGratingUntuk(w, d) {
      if (!texGrating && root.document) {
        const cv = root.document.createElement('canvas'); cv.width = cv.height = 64;
        const g = cv.getContext('2d'); g.clearRect(0, 0, 64, 64); g.fillStyle = '#ffffff';
        for (let i = 0; i < 64; i += 16) { g.fillRect(i, 0, 3, 64); g.fillRect(0, i, 64, 2); }
        texGrating = new THREE.CanvasTexture(cv); texGrating.wrapS = texGrating.wrapT = THREE.RepeatWrapping; texGrating.anisotropy = 4;
      }
      const m = matT('baja_seng', {grime: 0.35}, [0, 0], THREE.DoubleSide);
      if (texGrating) { const t = texGrating.clone(); t.needsUpdate = true; t.repeat.set(w / 0.32, d / 0.32); m.alphaMap = t; m.alphaTest = 0.35; m.transparent = true; m.opacity = 0.85; m.depthWrite = false; }
      lantaiMats.push(m);
      return m;
    }
    // pola floor plate (checker plate) sebagai tekstur warna halus
    if (root.document) {
      const cv = root.document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d'); g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#ffffff'; g.strokeStyle = '#9a9a9a'; g.lineWidth = 2;
      for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) for (const [ox, oy, rot] of [[8, 8, 0.785], [24, 24, -0.785]]) {
        g.save(); g.translate(x + ox, y + oy); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, 9, 2.6, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
      }
      const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      if (!THREE.ColorManagement) t.encoding = THREE.sRGBEncoding;
      matLantai.map = t;
    }
    /** Grid datar (y tetap) dengan sel ukuran s; sel yang fungsi `pakai(x,z)` = false dilewati. uv dalam meter/0.6. */
    function gridDatar(x0, x1, z0, z1, y, s, pakai) {
      const nx = Math.max(1, Math.ceil((x1 - x0) / s)), nz = Math.max(1, Math.ceil((z1 - z0) / s));
      const pos = [], uv = [], idx = [];
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; pos.push(x, y, z); uv.push(x / 0.6, z / 0.6); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const cx = x0 + (x1 - x0) * (i + 0.5) / nx, cz = z0 + (z1 - z0) * (j + 0.5) / nz;
        if (pakai && !pakai(cx, cz)) continue;
        const a = i * (nz + 1) + j, b = a + nz + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals(); auxTetap(g, 1, [0, 0]); g.userData.bakeAO = true;
      return g;
    }
    {
      const DB = -ga.lambung.tebal_double_bottom_m, TOP = ga.lambung.tinggi_deckhead_m;
      const prof = [[0, DB], [ga.lambung.setengah_lebar_bawah_m, DB]];
      for (let i = 0; i <= 10; i++) { const y = ga.lambung.tinggi_bilga_m * i / 10; prof.push([R.setengahLebar(ga, y), y]); }
      prof.push([ga.lambung.setengah_lebar_atas_m, TOP]); prof.push([0, TOP]);
      const full = prof.concat(prof.slice(1, -1).reverse().map(([z, y]) => [-z, y]));
      // dinding + deckhead + dasar: grid sepanjang x (sel ±0,45 m) agar AO menempel di sudut
      const pos = [], idx = [], nx = Math.ceil(L / 0.45);
      const n = full.length;
      for (let e = 0; e < n; e++) {
        const A = full[e], B = full[(e + 1) % n], m = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.45));
        const base = pos.length / 3;
        for (let i = 0; i <= nx; i++) for (let j = 0; j <= m; j++) { const t = j / m; pos.push(L * i / nx, A[1] + (B[1] - A[1]) * t, A[0] + (B[0] - A[0]) * t); }
        for (let i = 0; i < nx; i++) for (let j = 0; j < m; j++) { const a0 = base + i * (m + 1) + j, b0 = a0 + m + 1; idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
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
      auxTetap(g, 1, [0, 0]); g.userData.bakeAO = true;
      const lambung = new THREE.Mesh(g, matLambung); lambung.name = 'lambung'; lambung.receiveShadow = true; ruang.add(lambung);
      // gading besar + pembujur sisi + balok deckhead: pita menghadap ke dalam (dinding dekat tetap terbuka dari luar)
      const fpos = [], fidx = [];
      const pita = (p0, p1, p2, p3, kanan) => { const b0 = fpos.length / 3; fpos.push(...p0, ...p1, ...p2, ...p3); fidx.push(...(kanan ? [b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2] : [b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3])); };
      const step = ga.gading.jarak_m * (ga.lambung.jarak_web_frame_gading || 4), dalam = 0.24;
      for (let x = step; x < L - 0.1; x += step) {
        for (let i = 0; i < full.length - 1; i++) {
          const A = full[i], B = full[i + 1];
          if ((Math.abs(A[0]) < 0.01 && Math.abs(B[0]) < 0.01) || (A[1] > TOP - 0.01 && B[1] > TOP - 0.01) || (A[1] < DB + 0.01 && B[1] < DB + 0.01)) continue;
          const sh = (q) => [q[0] - Math.sign(q[0]) * dalam, q[1]], ia = sh(A), ib = sh(B), kanan = (A[0] + B[0]) > 0;
          pita([x - 0.08, ia[1], ia[0]], [x + 0.08, ia[1], ia[0]], [x + 0.08, ib[1], ib[0]], [x - 0.08, ib[1], ib[0]], kanan);
          pita([x, A[1], A[0] * 0.999], [x, A[1], ia[0]], [x, B[1], ib[0]], [x, B[1], B[0] * 0.999], !kanan);
        }
      }
      for (const y of [3.6, 5.0, 8.0, 9.4, 12.0, 13.6]) for (const sg of [-1, 1]) {
        const z = sg * (ga.lambung.setengah_lebar_atas_m - 0.12);
        pita([0, y - 0.05, z], [L, y - 0.05, z], [L, y + 0.05, z], [0, y + 0.05, z], sg > 0);
      }
      // balok deckhead: pita datar menghadap ke bawah (tidak terlihat dari atas)
      for (let x = ga.gading.jarak_m * 2; x < L; x += ga.gading.jarak_m * 2) {
        const w0 = ga.lambung.setengah_lebar_atas_m - 0.25, y = TOP - 0.2, b0 = fpos.length / 3;
        fpos.push(x - 0.07, y, -w0, x + 0.07, y, -w0, x + 0.07, y, w0, x - 0.07, y, w0);
        fidx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
      }
      const fg0 = new THREE.BufferGeometry();
      fg0.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fg0.setIndex(fidx); fg0.computeVertexNormals();
      auxTetap(fg0, 1, [0, 0]); fg0.userData.bakeAO = true;
      const rangka = new THREE.Mesh(fg0, matRangka); rangka.name = 'gading'; rangka.receiveShadow = true; ruang.add(rangka);
      // tank top, floor plate dan geladak (grid hijau dicat, dengan bukaan); garis keselamatan kuning; railing kuning
      const tt = new THREE.Mesh(gridDatar(0.02, L - 0.02, -ga.lambung.setengah_lebar_bawah_m + 0.02, ga.lambung.setengah_lebar_bawah_m - 0.02, 0, 0.45), matTankTop);
      tt.name = 'tank-top'; tt.receiveShadow = true; ruang.add(tt);
      const lantaiDef = [{id: 'lantai', elevasi_m: ga.lantai.elevasi_m, x: [0.05, L - 0.05], z: [-20, 20], lubang: ga.lantai.lubang || []}].concat(ga.platform);
      const krel = Kit(), kgaris = Kit();
      const garisKuning = matT('cat_pelindung', {grime: 0.25, rough: 0.5}, [0, 0]);
      for (const pf of lantaiDef) {
        const y = pf.elevasi_m, hb = R.setengahLebar(ga, y) - 0.05, lub = pf.lubang || [];
        const dalamLub = (x, z, m) => lub.some((h) => x > h.x[0] - m && x < h.x[1] + m && z > h.z[0] - m && z < h.z[1] + m);
        const geo = gridDatar(pf.x[0], pf.x[1], Math.max(pf.z[0], -hb), Math.min(pf.z[1], hb), y, 0.4, (x, z) => !dalamLub(x, z, 0));
        const m = new THREE.Mesh(geo, matLantai); m.name = pf.id === 'lantai' ? 'floor-plate' : 'geladak:' + pf.id; m.receiveShadow = true; m.castShadow = pf.id !== 'lantai'; ruang.add(m);
        if (pf.id !== 'lantai') {
          const bawah = geo.clone(); bawah.translate(0, -0.03, 0); auxTetap(bawah, 0.7, [0, 0]);
          const mb = new THREE.Mesh(bawah, matRangka); mb.name = 'geladak-bawah:' + pf.id; ruang.add(mb);
        }
        for (const h of lub) {
          const x0 = h.x[0], x1 = h.x[1], z0 = Math.max(h.z[0], -hb), z1 = Math.min(h.z[1], hb);
          // garis kuning 0,1 m di tepi bukaan
          for (const [a, b, sisiG] of [[[x0 - 0.35, z0 - 0.35], [x1 + 0.35, z0 - 0.25], 'z0'], [[x0 - 0.35, z1 + 0.25], [x1 + 0.35, z1 + 0.35], 'z1'], [[x0 - 0.35, z0 - 0.35], [x0 - 0.25, z1 + 0.35], 'x0'], [[x1 + 0.25, z0 - 0.35], [x1 + 0.35, z1 + 0.35], 'x1']])
            if (h.buka_sisi !== sisiG) kgaris.box(garisKuning, [a[0], y + 0.004, a[1]], [b[0], y + 0.012, b[1]], 0.001);
          // railing di sekeliling bukaan (tiang tiap ±1,4 m, dua batang)
          const sisi = [[[x0, z0], [x1, z0], 'z0'], [[x1, z0], [x1, z1], 'x1'], [[x1, z1], [x0, z1], 'z1'], [[x0, z1], [x0, z0], 'x0']];
          for (const [a, b, sisiR] of sisi) {
            if (h.buka_sisi === sisiR) continue;
            const lenS = Math.hypot(b[0] - a[0], b[1] - a[1]); if (lenS < 0.5) continue;
            for (const yy of [0.55, 1.05]) krel.cyl(matRel, [a[0], y + yy, a[1]], [b[0], y + yy, b[1]], 0.024, 8);
            const n = Math.max(1, Math.round(lenS / 1.4));
            for (let i = 0; i <= n; i++) { const t = i / n; krel.cyl(matRel, [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, y + 1.08, a[1] + (b[1] - a[1]) * t], 0.026, 8); }
            krel.box(matRel, [Math.min(a[0], b[0]) - 0.01, y, Math.min(a[1], b[1]) - 0.01], [Math.max(a[0], b[0]) + 0.01, y + 0.1, Math.max(a[1], b[1]) + 0.01], 0.004);
          }
        }
        // garis jalur kuning sejajar dinding (inset 0,9 m)
        if (pf.id === 'lantai') for (const s of [-1, 1]) kgaris.box(garisKuning, [1.0, y + 0.004, s * (hb - 0.95) - 0.05], [L - 1.0, y + 0.012, s * (hb - 0.95) + 0.05], 0.001);
      }
      // tangga kapal: stringer, anak tangga grating, pegangan tangan kuning
      for (const t of ga.tangga || []) {
        const a2 = V(t.bawah), b2 = V(t.atas), w = t.lebar_m / 2, d = b2.clone().sub(a2), lenT = d.length();
        for (const s2 of [-w, w]) {
          krel.cyl(matRel, [a2.x, a2.y + 0.05, a2.z + s2], [b2.x, b2.y + 0.05, b2.z + s2], 0.05, 6);
          krel.cyl(matRel, [a2.x, a2.y + 0.95, a2.z + s2 * 1.05], [b2.x, b2.y + 0.95, b2.z + s2 * 1.05], 0.022, 8);
          for (const t2 of [0.1, 0.5, 0.9]) { const q = a2.clone().addScaledVector(d, t2); krel.cyl(matRel, [q.x, q.y + 0.05, q.z + s2], [q.x, q.y + 0.95, q.z + s2 * 1.05], 0.02, 6); }
        }
        const n2 = Math.round(lenT / 0.26);
        for (let i = 1; i < n2; i++) { const q = a2.clone().lerp(b2, i / n2); krel.box(matLantai, [q.x - 0.12, q.y - 0.02, q.z - w], [q.x + 0.12, q.y + 0.02, q.z + w], 0.006); }
      }
      krel.hasil(ruang); kgaris.hasil(ruang);
      // lampu neon di bawah deckhead dan di bawah tiap geladak
      const lpos = [], lidx = [];
      const lampu = (x0, x1, y, z0, z1) => { const b0 = lpos.length / 3; lpos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); lidx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); };
      for (let x = 2; x < L - 1.5; x += 3.2) for (const z of [-6.5, -3.2, 3.2, 6.5]) lampu(x - 0.6, x + 0.6, TOP - 0.3, z - 0.06, z + 0.06);
      for (const pf of ga.platform) for (let x = 1.6; x < L - 1.5; x += 3.6) for (const z of [-8.0, -6.0, 6.0, 8.0]) if (x > pf.x[0] && x < pf.x[1]) lampu(x - 0.55, x + 0.55, pf.elevasi_m - 0.12, z - 0.05, z + 0.05);
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lpos, 3)); lg.setIndex(lidx);
      const lm = new THREE.Mesh(lg, matLampu); lm.name = 'lampu'; ruang.add(lm);
      // dekorasi dinding (hanya terlihat bersama dinding di mode POV): pipa dan kabel sistem lain yang belum dimodelkan
      const kd = Kit(), pipaPutih = matT('cat_pipa', {warna: '#dcdcd4', grime: 0.5}, [0, 0]), pipaAbu = matT('cat_pipa', {warna: '#8e979b', grime: 0.55}, [0, 0]), kabel = matT('cat_bed', {warna: '#3e4447'}, [0, 0]);
      for (const sg of [-1, 1]) for (const [y, r, m] of [[2.7, 0.07, pipaPutih], [3.0, 0.05, pipaAbu], [4.9, 0.09, pipaPutih], [8.2, 0.06, pipaAbu], [8.5, 0.08, pipaPutih], [12.4, 0.07, pipaPutih], [12.8, 0.05, pipaAbu]]) {
        const z = sg * (R.setengahLebar(ga, y) - 0.35);
        kd.cyl(m, [0.3, y, z], [L - 0.3, y, z], r, 10);
        for (let x = 1.2; x < L; x += 2.4) kd.box(kabel, [x - 0.03, y - r - 0.02, z - sg * 0.02], [x + 0.03, y + r + 0.02, z + sg * 0.25], 0.004);
      }
      for (let x = 2.4; x < L - 1; x += 4.8) for (const sg of [-1, 1]) { const z = sg * (ga.lambung.setengah_lebar_atas_m - 0.5); kd.cyl(pipaAbu, [x, 3.0, z], [x, TOP - 0.4, z], 0.06, 10); }
      for (const z of [-4.8, 4.8]) { kd.box(kabel, [0.4, TOP - 0.55, z - 0.3], [L - 0.4, TOP - 0.5, z + 0.3], 0.004); }
      // panel listrik di geladak kedua, dinding belakang
      const panel = matT('cat_mesin', {warna: '#c9ccc8', grime: 0.3, cc: 0.15}, [0, 0]), layarP = matStd('#2f6f8f', {rough: 0.2, metal: 0, emissive: '#0c2d3a'});
      const y2 = (ga.platform[0] || {elevasi_m: 6.2}).elevasi_m;
      for (let z = -6.6; z <= 6.7; z += 0.85) { if (Math.abs(z) < 4.6) continue; kd.box(panel, [0.25, y2, z - 0.4], [0.85, y2 + 2.1, z + 0.4], 0.02); kd.box(layarP, [0.86, y2 + 1.3, z - 0.18], [0.88, y2 + 1.6, z + 0.18], 0.002); }
      const dinding = new THREE.Group(); dinding.name = 'dinding-dekor'; kd.hasil(dinding); ruang.add(dinding);
      // crane kamar mesin (girder kuning di bawah deckhead, di atas mesin induk)
      const kc = Kit(), kuningC = matT('cat_pelindung', {grime: 0.4}, [0, 0]);
      for (const sg of [-1, 1]) kc.box(kuningC, [2.0, TOP - 0.9, sg * 3.2 - 0.18], [22.0, TOP - 0.55, sg * 3.2 + 0.18], 0.02);
      kc.box(kuningC, [10.6, TOP - 1.35, -3.5], [11.3, TOP - 0.9, 3.5], 0.03);
      kc.box(kuningC, [10.45, TOP - 1.85, -0.5], [11.45, TOP - 1.35, 0.5], 0.03);
      kc.cyl(matT('baja_poros', null, [0, 1]), [10.95, TOP - 3.2, 0], [10.95, TOP - 1.85, 0], 0.02, 6);
      kc.box(kuningC, [10.75, TOP - 3.7, -0.22], [11.15, TOP - 3.2, 0.22], 0.05);
      kc.hasil(ruang);
    }

    // Tampilan: tanpa dinding saat ikhtisar (panggung gelap berkabut), dinding putih berpipa muncul di mode POV.
    const dindingObj = ['lambung', 'gading', 'lampu', 'dinding-dekor'].map((nm) => ruang.getObjectByName(nm)).filter(Boolean);
    const zonaAtap = []; let dindingOn = false;
    const setDinding = (on) => { dindingOn = !!on; for (const m of dindingObj) m.visible = on || o.ruang === 'tertutup'; for (const g of zonaAtap) g.visible = !!on; };
    setDinding(false);
    scene.fog = new THREE.Fog(scene.background.clone(), 44, 110);
    {
      const lantaiLuas = new THREE.Mesh(new THREE.CircleGeometry(90, 64), new THREE.MeshStandardMaterial({color: C('#1c2124'), roughness: 0.95, metalness: 0}));
      lantaiLuas.rotation.x = -Math.PI / 2; lantaiLuas.position.set(L / 2, -1.65, 0); lantaiLuas.receiveShadow = true; lantaiLuas.name = 'lantai-panggung';
      ruang.add(lantaiLuas);
    }

    // ------------------------------------------------------------------ peralatan
    const PAINT = (hex) => matT('cat_mesin', {warna: hex}, [0, 0]);
    const BAJA = () => matT('cat_bed', {warna: '#5c6366'}, [0, 0]);
    const LOGAM = () => matT('baja_poros', null, [0, 1]);
    const GELAP = () => matT('rumah_manometer', null, [0, 0]);
    const INS = () => matT('cat_mesin', {warna: '#d6d4cc', rough: 0.88, cc: 0, grime: 0.7, bump: 0.7, mottle: 0.08}, [0, 0]);
    const KUNING = () => matT('cat_pelindung', null, [0, 0]);
    const MERAH = () => matT('cat_merah', null, [0, 0]);
    const BAJA_TK = () => matT('baja_tahan_karat', null, [0, 1]);
    const BENTUK = {
      'diesel-inline'(k, c, b) {
        const p = PAINT(b.warna || '#8fa39a'), s = BAJA(), m = LOGAM(), ins = INS();
        const [x0, , z0] = c.kotak.min, [x1, y1, z1] = c.kotak.max, W = z1 - z0;
        k.box(s, [x0, 0, z0 + 0.05], [x1, 0.35, z1 - 0.05]);
        k.box(p, [x0 + 0.1, 0.35, -W * 0.42], [x1 - 0.4, 1.6, W * 0.42]);
        k.box(p, [x0 + 0.3, 1.6, -W * 0.35], [x1 - 0.7, 2.75, W * 0.35]);
        const n = b.silinder || 6, pitch = (x1 - x0 - 1.4) / n;
        for (let i = 0; i < n; i++) {
          const cx = x0 + 0.45 + pitch * (i + 0.5);
          k.box(p, [cx - pitch * 0.42, 2.75, -W * 0.28], [cx + pitch * 0.42, 3.15, W * 0.28]);
          k.box(PAINT('#74827b'), [cx - pitch * 0.3, 3.15, -W * 0.2], [cx + pitch * 0.3, 3.32, W * 0.2], 0.04);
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
        k.cyl(INS(), [x1 - 0.32, 2.55, 0], [x1 - 0.32, y1, 0], 0.15, 14);
        k.cyl(p, [x1 - 0.3, 0.7, 0.35], [x1 - 0.02, 0.7, 0.35], 0.16, 14);
      },
      'diesel-2tak'(k, c, b) {
        const p = PAINT(b.warna || '#a9d4b4'), pg = PAINT('#93c3a1'), s = BAJA(), m = LOGAM(), ins = INS(), kh = PAINT('#d3df84'), merah = MERAH(), kuning = KUNING(), hitam = PAINT('#262a2c'), tutup = PAINT('#71857a');
        const x0 = -5.2, x1 = 5.4, n = b.silinder || 6, pitch = (x1 - x0 - 0.8) / n;
        const cxs = Array.from({length: n}, (_, i) => x0 + 0.4 + pitch * (i + 0.5));
        k.box(s, [x0, 0, -2.3], [x1, 0.5, 2.3], 0.04);
        k.box(pg, [x0 + 0.1, 0.5, -2.1], [x1 - 0.1, 1.5, 2.1], 0.05);
        k.box(p, [x0 + 0.1, 1.5, -1.9], [x1 - 0.1, 5.0, 1.9], 0.06);
        for (let i = 0; i <= n; i++) { const xc = x0 + 0.4 + pitch * i; for (const sg of [-1, 1]) k.box(p, [xc - 0.11, 1.5, sg > 0 ? 1.85 : -2.05], [xc + 0.11, 5.0, sg > 0 ? 2.05 : -1.85], 0.03); }
        for (const cx of cxs) for (const sg of [-1, 1]) {
          const zf = sg * 1.9, zo = sg * 1.97;
          k.box(p, [cx - 0.55, 2.1, Math.min(zf, zo)], [cx + 0.55, 3.7, Math.max(zf, zo)], 0.05);
          for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2; k.cyl(m, [cx + Math.cos(a) * 0.5, 2.9 + Math.sin(a) * 0.72, zo], [cx + Math.cos(a) * 0.5, 2.9 + Math.sin(a) * 0.72, zo + sg * 0.04], 0.022, 6); }
          k.box(kuning, [cx - 0.12, 2.75, zo], [cx + 0.12, 3.05, zo + sg * 0.03], 0.01);
        }
        k.box(p, [x0 + 0.2, 5.0, -1.75], [x1 - 0.2, 7.6, 1.75], 0.06);
        k.cyl(p, [x0 + 0.2, 6.4, 2.25], [x1 - 0.2, 6.4, 2.25], 0.5, 22);
        for (const cx of cxs) {
          k.cyl(p, [cx, 6.2, 1.7], [cx, 6.2, 2.0], 0.2, 12);
          k.cyl(pg, [cx, 7.6, 0], [cx, 9.3, 0], 0.62, 22);
          k.cyl(tutup, [cx, 9.3, 0], [cx, 9.75, 0], 0.7, 24);
          k.cyl(kh, [cx, 9.75, 0], [cx, 10.7, 0], 0.32, 16);
          k.box(kh, [cx - 0.26, 10.7, -0.22], [cx + 0.26, 11.2, 0.22], 0.05);
          k.cyl(merah, [cx, 11.2, 0], [cx, 11.36, 0], 0.12, 12);
          for (const sg of [-1, 1]) k.cyl(merah, [cx + 0.38, 9.75, sg * 0.42], [cx + 0.38, 10.08, sg * 0.42], 0.075, 10);
          k.cyl(merah, [cx + 0.38, 9.95, -0.42], [cx + 0.1, 8.3, -1.95], 0.042, 8);
          k.cyl(kh, [cx - 0.12, 10.95, -0.22], [cx - 0.42, 8.3, -2.0], 0.036, 8);
          k.cyl(ins, [cx, 10.2, -0.28], [cx, 9.65, -1.65], 0.22, 14);
          k.box(kh, [cx - 0.3, 7.6, -2.3], [cx + 0.3, 8.3, -1.75], 0.04);
        }
        k.cyl(pg, [x0 + 0.4, 9.55, 0.95], [x1 - 0.4, 9.55, 0.95], 0.09, 12);
        k.cyl(pg, [3.6, 9.55, 0.95], [3.6, 9.6, 2.8], 0.08, 12);
        k.cyl(p, [0, 1.7, 2.1], [0, 1.7, 2.8], 0.07, 12);
        k.cyl(p, [-3.0, 5.6, 1.75], [-3.0, 5.6, 2.8], 0.08, 12);
        k.cyl(kh, [-1.0, 8.4, -1.75], [-1.0, 8.4, -2.8], 0.05, 10);
        k.cyl(ins, [x0, 9.5, -2.15], [x1 - 0.2, 9.5, -2.15], 0.6, 24);
        k.cyl(ins, [x0, 9.5, -2.15], [-5.7, 9.1, -0.7], 0.5, 18);
        // turbocharger di ujung belakang + uptake gas buang ke deckhead
        k.box(s, [-7.8, 6.2, -1.0], [-5.6, 8.0, 1.0], 0.05);
        k.cyl(ins, [-6.4, 9.0, 0], [-5.5, 9.0, 0], 0.85, 26);
        k.cyl(m, [-7.0, 9.0, 0], [-6.4, 9.0, 0], 0.95, 28);
        k.cyl(hitam, [-7.9, 9.0, 0], [-7.0, 9.0, 0], 0.9, 28);
        k.box(pg, [-7.4, 4.4, 0.9], [-5.6, 6.1, 2.6], 0.05);
        k.cyl(pg, [-5.6, 5.3, 1.8], [x0 + 0.2, 6.3, 2.2], 0.38, 16);
        k.cyl(ins, [-6.0, 9.7, 0], [-6.0, c.kotak.max[1], 0], 0.8, 28);
        for (const y of [11.4, 12.7, 13.9]) k.cyl(m, [-6.0, y, 0], [-6.0, y + 0.12, 0], 0.86, 28);
        // anak tangga belang kuning-hitam di antara tutup silinder, dari tepi geladak atas ke tutup
        for (let i = 0; i <= n; i++) {
          const xm = x0 + 0.4 + pitch * i;
          for (const sg of [-1, 1]) for (let j = 0; j < 5; j++) {
            const za = sg * (0.78 + j * 0.26), zb = sg * (0.78 + (j + 1) * 0.26);
            k.box(j % 2 ? hitam : kuning, [xm - 0.3, 10.6, Math.min(za, zb)], [xm + 0.3, 10.74, Math.max(za, zb)], 0.004);
          }
        }
      },
      'pompa-sentrifugal'(k, c, b) {
        const p = PAINT(b.warna || '#7d98a6'), s = BAJA(), m = LOGAM();
        k.box(s, [-0.62, 0, -0.22], [0.68, 0.08, 0.22]);
        k.cyl(p, [0.06, 0.4, 0], [0.66, 0.4, 0], 0.17, 18);
        k.box(s, [0.12, 0.08, -0.12], [0.6, 0.24, 0.12]);
        k.box(KUNING(), [-0.06, 0.3, -0.1], [0.06, 0.5, 0.1]);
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
        k.box(KUNING(), [-0.02, 0.28, -0.09], [0.1, 0.48, 0.09]);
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
        k.box(BAJA_TK(), [-0.09, h + 0.18, -0.07], [0.09, 1.65, 0.07]);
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
        k.box(MERAH(), [-0.02, 0.65, -0.18], [0.02, 0.69, 0.18]);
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
        for (const x of [-0.12, 0.12]) { k.cyl(m, [x, 2.22, 0], [x, 2.3, 0], 0.02, 8); k.tor(MERAH(), [x, 2.18, 0.1], [0, 0, 1], 0.05, 0.008); }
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
    async function grupTempa(path) {
      const pk = await paketTempa(path);
      if (!pk) return null;
      const pres = pk.header.preset || {}, zona = {raw: '#4f4c48', mach: '#aeb2b5', cut: '#b32a20'}, g = new THREE.Group();
      for (const nm of Object.keys(pk.meta)) {
        const e = pk.meta[nm];
        if (/_cut$/.test(nm) || nm === 'impeller') continue;
        const mat = root.TempaMaterial.create(THREE, Object.assign({}, pres[e.preset] || {}), {zona, kualitas: mobile ? 'hemat' : 'tinggi', env: 1.0});
        const mesh = new THREE.Mesh(pk[nm], mat); mesh.castShadow = true; mesh.receiveShadow = true;
        if (e.frame === 'local' && Array.isArray(e.origin)) mesh.position.set(e.origin[0], e.origin[1], e.origin[2]);
        g.add(mesh);
      }
      return g;
    }
    async function bangunTempa(card, grp) {
      const sedang = await grupTempa(card.bentuk.aset);
      if (!sedang) return false;
      const dekat = card.bentuk.aset_dekat ? await grupTempa(card.bentuk.aset_dekat) : null;
      const jauh = new THREE.Group();
      const k = Kit(); BENTUK['pompa-sentrifugal'](k, card, {warna: '#8fa5a0'}); k.hasil(jauh);
      const lod = new THREE.LOD();
      if (dekat) { lod.addLevel(dekat, 0); lod.addLevel(sedang, mobile ? 3.5 : 4.5); } else lod.addLevel(sedang, 0);
      lod.addLevel(jauh, mobile ? 9 : 13);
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
        if (b.jenis === 'primitif' && Array.isArray(b.prim)) {
          // bentuk kartu dalam DSL primitif zona (references/format-zona.md); kerangka lokal kartu, grp memegang pos/rot slot
          const k = Kit(), cache = new Map(), I = new THREE.Matrix4(), zf = {material: b.material || {}};
          for (const q of b.prim) primKe(k, q, I, (key) => matZonaDari(zf, cache, key), grp);
          k.hasil(grp); ok = true;
        }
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
        k.box(pnt, [mn[0] + 0.15, mx[1] - 0.3, mn[2] + 0.25], [mx[0] - 0.15, mx[1], mx[2] - 0.25], 0.12);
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
      if (!matPipa.has(sys)) { const m = matT('cat_pipa', {warna: CAT[media] || CAT.unknown, grime: 0.45}, [0, 0]); m.userData.asli = {opacity: 1, transparent: false, depthWrite: true}; matPipa.set(sys, m); }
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
        g.setIndex(b.idx); g.computeBoundingSphere(); auxTetap(g, 1, [0, 0]); g.userData.bakeAO = true;
        const mesh = new THREE.Mesh(g, matPipaUntuk(sys, b.media)); mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.name = 'pipa:' + sys; mesh.userData.sistem = sys; mesh.userData.ids = b.ids;
        pipaRoot.add(mesh); pickables.push(mesh);
        pipaSistem.set(sys, {mesh, ids: b.ids, media: b.media});
      }
      // flens (instanced)
      const fg = auxTetap(new THREE.CylinderGeometry(1, 1, 1, 18, 1), 0.82, [0, 0]);
      flensMesh = new THREE.InstancedMesh(fg, matT('cat_pipa', {warna: '#6c7478', grime: 0.5}, [0, 0]), flens.length);
      flensMesh.castShadow = true; flensMesh.receiveShadow = true;
      const q = new THREE.Quaternion(), M = new THREE.Matrix4();
      flens.forEach((f, i) => {
        q.setFromUnitVectors(up, f.d);
        const c = V(f.p).addScaledVector(f.d, f.tutup ? 0 : -0.014);
        M.compose(c, q, new THREE.Vector3(f.r, f.tutup ? 0.02 : 0.026, f.r));
        flensMesh.setMatrixAt(i, M);
      });
      flensMesh.name = 'flens'; pipaRoot.add(flensMesh);
      // baut flens: lingkar baut di antara diameter pipa dan diameter flens
      const baut = [];
      for (const f of flens) {
        if (f.tutup) continue;
        const rp = (f.r - 0.012) / 1.55, pcd = (rp + f.r) / 2, nb = f.r < 0.06 ? 4 : f.r < 0.12 ? 8 : 12;
        const u = Math.abs(f.d.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(f.d).normalize() : new THREE.Vector3(1, 0, 0).cross(f.d).normalize();
        const w2 = f.d.clone().cross(u);
        for (let i = 0; i < nb; i++) { const a = (i + 0.5) / nb * Math.PI * 2; baut.push({c: V(f.p).addScaledVector(f.d, -0.014).addScaledVector(u, Math.cos(a) * pcd).addScaledVector(w2, Math.sin(a) * pcd), d: f.d, r: Math.max(0.006, f.r * 0.09)}); }
      }
      const bg = auxTetap(new THREE.CylinderGeometry(1, 1, 1, 6, 1), 0.75, [0, 1]);
      const bautMesh = new THREE.InstancedMesh(bg, matT('baja_gelap', {grime: 0.5}, [0, 1]), Math.max(1, baut.length));
      baut.forEach((b2, i) => { q.setFromUnitVectors(up, b2.d); M.compose(b2.c, q, new THREE.Vector3(b2.r, 0.075, b2.r)); bautMesh.setMatrixAt(i, M); });
      bautMesh.count = baut.length; bautMesh.castShadow = true; bautMesh.name = 'baut'; pipaRoot.add(bautMesh);
      // katup
      const kk = Kit(), badan = matT('cat_pipa', {warna: '#4d5559', grime: 0.55}, [0.4, 0]), roda = MERAH();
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
      if (flow) { scene.remove(flow.group); flow.dispose(); flow = null; }
      if (!root.OrangMesinFlow) return;
      const f = R.aliran(w, hasil, {rasioPita: 0.42});
      try {
        flow = root.OrangMesinFlow.create(THREE, {routes: f.routes, scope: f.scope, mobile, ratedRpm: 1000, style: o.gaya || null, showEstimated: true});
        flow.group.visible = false;
        scene.add(flow.group);
      } catch (e) { console.warn('aliran tidak tersedia', e); flow = null; }
    }

    // ------------------------------------------------------------------ realisme: AO voxel (gaya Tempa) untuk ruang, peralatan dan pipa
    let infoAO = null;
    function bakeAO() {
      const t0 = performance.now();
      scene.updateMatrixWorld(true);
      const cs = mobile ? 0.14 : 0.1, o0 = [-0.6, -ga.lambung.tebal_double_bottom_m - 0.3, -ga.lambung.setengah_lebar_atas_m - 0.5];
      const nx = Math.ceil((L + 1.2) / cs), ny = Math.ceil((ga.lambung.tinggi_deckhead_m + ga.lambung.tebal_double_bottom_m + 0.8) / cs), nz = Math.ceil((2 * ga.lambung.setengah_lebar_atas_m + 1) / cs);
      const grid = new Uint8Array(nx * ny * nz);
      const id3 = (x, y, z) => { const i = Math.floor((x - o0[0]) / cs), j = Math.floor((y - o0[1]) / cs), k = Math.floor((z - o0[2]) / cs); return (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) ? -1 : (i * ny + j) * nz + k; };
      const occl = [], target = [];
      const diAliran = (x) => !!(flow && flow.group) && (x === flow.group || (x.parent ? diAliran(x.parent) : false));
      scene.traverse((m) => {
        if (!m.isMesh || m.isInstancedMesh || m.name === 'lampu' || m.userData.grating) return;
        const mat = m.material, asli = mat && mat.userData.asli;
        if (!mat || (mat.transparent && !(asli && !asli.transparent))) return;
        if (diAliran(m)) return;
        occl.push(m);
        if (m.geometry.userData.bakeAO && m.geometry.attributes.aux) target.push(m);
      });
      const A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3();
      for (const m of occl) {
        const pos = m.geometry.attributes.position, ix = m.geometry.index, mw = m.matrixWorld, nt = (ix ? ix.count : pos.count) / 3;
        for (let t = 0; t < nt; t++) {
          A.fromBufferAttribute(pos, ix ? ix.getX(t * 3) : t * 3).applyMatrix4(mw);
          B.fromBufferAttribute(pos, ix ? ix.getX(t * 3 + 1) : t * 3 + 1).applyMatrix4(mw);
          Cc.fromBufferAttribute(pos, ix ? ix.getX(t * 3 + 2) : t * 3 + 2).applyMatrix4(mw);
          const n = Math.max(1, Math.min(60, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(Cc), Cc.distanceTo(A)) / (cs * 0.8))));
          for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
            const u = i / n, v = j / n;
            const k = id3(A.x + (B.x - A.x) * u + (Cc.x - A.x) * v, A.y + (B.y - A.y) * u + (Cc.y - A.y) * v, A.z + (B.z - A.z) * u + (Cc.z - A.z) * v);
            if (k >= 0) grid[k] = 1;
          }
        }
      }
      const K = mobile ? 10 : 16, dirs = [];
      for (let i = 0; i < K; i++) { const y = 0.12 + 0.88 * (i + 0.5) / K, r = Math.sqrt(1 - y * y), ph = i * 2.399963; dirs.push([Math.cos(ph) * r, y, Math.sin(ph) * r]); }
      const maxD = 1.1, P = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), Bt = new THREE.Vector3(), nm = new THREE.Matrix3();
      let nv = 0;
      for (const m of target) {
        const g = m.geometry, pos = g.attributes.position, nor = g.attributes.normal, aux = g.attributes.aux, mw = m.matrixWorld;
        nm.getNormalMatrix(mw);
        const flip = m.material.side === THREE.BackSide ? -1 : 1;
        for (let v = 0; v < pos.count; v++) {
          P.fromBufferAttribute(pos, v).applyMatrix4(mw);
          N.fromBufferAttribute(nor, v).applyMatrix3(nm).normalize().multiplyScalar(flip);
          T.set(Math.abs(N.y) < 0.9 ? 0 : 1, Math.abs(N.y) < 0.9 ? 1 : 0, 0).cross(N).normalize(); Bt.crossVectors(N, T);
          const sx = P.x + N.x * cs * 1.7, sy = P.y + N.y * cs * 1.7, sz = P.z + N.z * cs * 1.7;
          let occ = 0;
          for (const d of dirs) {
            const dx = T.x * d[0] + N.x * d[1] + Bt.x * d[2], dy = T.y * d[0] + N.y * d[1] + Bt.y * d[2], dz = T.z * d[0] + N.z * d[1] + Bt.z * d[2];
            for (let t = cs; t <= maxD; t += cs) { const k = id3(sx + dx * t, sy + dy * t, sz + dz * t); if (k >= 0 && grid[k]) { occ += 1 - 0.65 * t / maxD; break; } }
          }
          aux.array[v * 4] = Math.round(Math.max(0.14, Math.pow(Math.max(0, 1 - occ / K), 1.35)) * 255);
        }
        aux.needsUpdate = true; nv += pos.count;
      }
      infoAO = {ms: Math.round(performance.now() - t0), voxel: cs, sel: grid.length, vertex: nv, mesh: target.length};
      return infoAO;
    }

    // tiang penyangga flat, dipasang setelah perutean: tiang yang menabrak peralatan atau pipa dilewati
    let tiangGrp = null, tiangPos = [];
    function bangunTiang() {
      if ((o.ruang || 'panggung') !== 'panggung') return;
      if (tiangGrp) ruang.remove(tiangGrp);
      tiangGrp = new THREE.Group(); tiangGrp.name = 'tiang'; tiangPos = [];
      const kt = Kit(), yF2 = ga.lantai.elevasi_m, bebas = 0.12, matTiang = matT('cat_bed', {warna: '#525a5d', grime: 0.5}, [0, 0]);
      const seg = [];
      for (const l of Object.values(hasil.links)) if (l.titik) for (let i = 0; i < l.titik.length - 1; i++) seg.push([l.titik[i], l.titik[i + 1], l.od_m / 2]);
      for (const k of Object.values(hasil.kolektor)) seg.push([k.garis[0], k.garis[1], k.od_m / 2]);
      const kena = (x, z, top) => {
        for (const a of w.alat.values()) { const kb = a.kotak; if (kb && x > kb.min[0] - 0.07 - bebas && x < kb.max[0] + 0.07 + bebas && z > kb.min[2] - 0.07 - bebas && z < kb.max[2] + 0.07 + bebas && kb.max[1] > yF2 && kb.min[1] < top) return true; }
        for (const [p0, p1, r] of seg) {
          const lo = [Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.min(p0[2], p1[2])], hi = [Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), Math.max(p0[2], p1[2])];
          const pad = r + 0.07 + bebas;
          if (x > lo[0] - pad && x < hi[0] + pad && z > lo[2] - pad && z < hi[2] + pad && hi[1] > yF2 && lo[1] < top) return true;
        }
        return false;
      };
      const tiang = (x, z, top) => { if (!kena(x, z, top)) tiangPos.push([x, z, yF2, top]) && kt.box(matTiang, [x - 0.06, yF2, z - 0.06], [x + 0.06, top, z + 0.06], 0.01); };
      // pilar di bawah tiap geladak: di sekeliling bukaan dan di sepanjang sisi luar, dari geladak di bawahnya
      const elev = [ga.lantai.elevasi_m, ...ga.platform.map((q) => q.elevasi_m)].sort((a, b) => a - b);
      for (const pf of ga.platform) {
        const top = pf.elevasi_m - 0.05, dasar = elev.filter((e) => e < pf.elevasi_m - 0.5).pop() ?? yF2;
        const tiangD = (x, z) => { if (!kena(x, z, top)) { tiangPos.push([x, z, dasar, top]); kt.box(matTiang, [x - 0.09, dasar, z - 0.09], [x + 0.09, top, z + 0.09], 0.012); } };
        for (const h of pf.lubang || []) {
          for (let x = h.x[0] - 0.25; x <= h.x[1] + 0.26; x += Math.max(2, (h.x[1] - h.x[0] + 0.5) / Math.round((h.x[1] - h.x[0]) / 3.5))) { tiangD(x, h.z[0] - 0.25); tiangD(x, h.z[1] + 0.25); }
        }
        const hb = R.setengahLebar(ga, pf.elevasi_m) - 0.6;
        for (let x = pf.x[0] + 1.0; x < pf.x[1] - 0.5; x += 4.0) { tiangD(x, Math.max(pf.z[0], -hb)); tiangD(x, Math.min(pf.z[1], hb)); }
      }
      kt.hasil(tiangGrp); ruang.add(tiangGrp);
    }

    // ------------------------------------------------------------------ zona (peralatan non-rute + ruang tertutup, tiap benda berkartu makna)
    const Z = root.KamarMesinZona;
    const zonaRoot = new THREE.Group(); zonaRoot.name = 'zona'; scene.add(zonaRoot);
    const objZona = new Map(); // 'zona/item' -> {zona, item, bb (dunia), pick}
    const zonaMats = new Set();
    const ZM_BAWAAN = {
      dinding: () => matT('cat_mesin', {warna: '#d8dbd6', rough: 0.6, cc: 0.08, grime: 0.35, bump: 0.2}, [0, 0], THREE.DoubleSide),
      insulasi: () => matT('baja_seng', {warna: '#c9cdd0', rough: 0.45, grime: 0.4}, [0, 0]),
      hitam: () => matT('cat_bed', {warna: '#2a2d2f', grime: 0.3}, [0, 0]),
      putih: () => matT('cat_mesin', {warna: '#eceee9', grime: 0.25}, [0, 0]),
      kuning_bahaya: () => matT('cat_pelindung', null, [0, 0]),
    };
    let matKaca = null;
    const kacaMat = () => matKaca || (matKaca = new THREE.MeshPhysicalMaterial({color: C('#bcd6dd'), roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide}));
    function matZonaDari(z, cache, key) {
      if (cache.has(key)) return cache.get(key);
      let m;
      const d = (z.material || {})[key];
      if (d) { const o2 = Object.assign({}, d); delete o2.preset; m = matT(d.preset, o2, [0, 0]); }
      else if (ZM_BAWAAN[key]) m = ZM_BAWAAN[key]();
      else m = matT('cat_mesin', {warna: '#a9b4b0'}, [0, 0]);
      cache.set(key, m); zonaMats.add(m);
      return m;
    }
    const texCache = new Map();
    function texTeks(teks, warna, warnaTeks, w, h) {
      const kunci = [teks, warna, warnaTeks, w, h].join('|');
      if (texCache.has(kunci)) return texCache.get(kunci);
      const cv = document.createElement('canvas'), sk = 256 / Math.max(w, h);
      cv.width = Math.max(32, Math.round(w * sk)); cv.height = Math.max(16, Math.round(h * sk));
      const g = cv.getContext('2d');
      g.fillStyle = warna || '#f2f2ee'; g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = Math.max(2, cv.height * 0.05); g.strokeRect(1, 1, cv.width - 2, cv.height - 2);
      g.fillStyle = warnaTeks || '#16201c'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = cv.height * 0.55; g.font = `600 ${fs}px sans-serif`;
      while (g.measureText(teks).width > cv.width * 0.9 && fs > 6) { fs *= 0.9; g.font = `600 ${fs}px sans-serif`; }
      g.fillText(teks, cv.width / 2, cv.height / 2 + fs * 0.04);
      const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; if (!THREE.ColorManagement) t.encoding = THREE.sRGBEncoding;
      texCache.set(kunci, t); return t;
    }
    function texLayar(jenis) {
      const kunci = 'layar|' + jenis;
      if (texCache.has(kunci)) return texCache.get(kunci);
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160;
      const g = cv.getContext('2d'); g.fillStyle = '#0d1b22'; g.fillRect(0, 0, 256, 160);
      if (jenis === 'mimic') {
        g.strokeStyle = '#4fc3a1'; g.lineWidth = 3;
        for (let i = 0; i < 5; i++) { g.strokeRect(18 + i * 46, 40 + (i % 2) * 40, 30, 26); g.beginPath(); g.moveTo(48 + i * 46, 53 + (i % 2) * 40); g.lineTo(64 + i * 46, 53 + ((i + 1) % 2) * 40); g.stroke(); }
        g.fillStyle = '#e8c547'; g.fillRect(12, 12, 90, 10);
      } else if (jenis === 'grafik') {
        g.strokeStyle = '#7fb8ff'; g.lineWidth = 2; g.beginPath();
        for (let x = 0; x < 256; x += 8) g.lineTo(x, 100 - Math.sin(x / 22) * 26 - (x % 40) / 5);
        g.stroke(); g.fillStyle = '#9be37a'; for (let i = 0; i < 8; i++) g.fillRect(16 + i * 30, 130 - (i * 7) % 30, 18, 20 + (i * 7) % 30);
      } else if (jenis === 'kamera') {
        g.fillStyle = '#26343a'; for (let i = 0; i < 4; i++) g.fillRect(8 + (i % 2) * 124, 8 + (i >> 1) * 76, 116, 68);
        g.fillStyle = '#56676d'; for (let i = 0; i < 4; i++) g.fillRect(30 + (i % 2) * 124, 40 + (i >> 1) * 76, 70, 20);
      } else {
        g.fillStyle = '#1c2c34'; g.fillRect(0, 0, 256, 20); g.fillStyle = '#e9edf0'; g.font = '12px sans-serif';
        for (let i = 0; i < 9; i++) { g.fillStyle = i === 2 ? '#ff5a4f' : i === 5 ? '#f2c14e' : '#8fd18b'; g.fillRect(10, 30 + i * 14, 8, 8); g.fillStyle = '#cfd8dc'; g.fillRect(26, 31 + i * 14, 120 + (i * 37) % 90, 6); }
      }
      const t = new THREE.CanvasTexture(cv); if (!THREE.ColorManagement) t.encoding = THREE.sRGBEncoding;
      texCache.set(kunci, t); return t;
    }
    const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
    /** Satu primitif zona ke Kit (k.raw) dengan matriks item M (rot_y + pos dunia). Benda khusus (kaca, papan, layar, lampu) jadi mesh terpisah di grp. */
    function primKe(k, q, M, matDari, grp) {
      const tx = (p) => V(p).applyMatrix4(M);
      const mm = (local) => new THREE.Matrix4().multiplyMatrices(M, local);
      switch (q.p) {
        case 'kotak': case 'grating': {
          const a = q.a, b = q.b, w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]), d = Math.abs(b[2] - a[2]);
          if (w < 1e-4 || h < 1e-4 || d < 1e-4) return;
          const c = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
          if (q.p === 'grating') {
            const mg = matGratingUntuk(Math.max(w, 0.3), Math.max(d, 0.3));
            const ms = new THREE.Mesh(new THREE.BoxGeometry(w, Math.max(h, 0.03), d), mg); ms.applyMatrix4(mm(new THREE.Matrix4().makeTranslation(c.x, c.y, c.z))); ms.userData.grating = true; grp.add(ms); return;
          }
          const rr = Math.min(q.r ?? 0.03, Math.min(w, h, d) * 0.45, Math.min(0.03, Math.min(w, h, d) * 0.18) * (q.r === undefined ? 1 : 99));
          const g = rr < 0.004 ? GEO.box : rboxGeo(w, h, d, rr, mobile ? 1 : 2);
          k.raw(matDari(q.m), g, mm(rr < 0.004 ? new THREE.Matrix4().compose(c, _q.set(0, 0, 0, 1), new THREE.Vector3(w, h, d)) : new THREE.Matrix4().makeTranslation(c.x, c.y, c.z)));
          return;
        }
        case 'silinder': {
          const A = V(q.a), B = V(q.b), dd = B.clone().sub(A), l = dd.length(); if (l < 1e-5) return;
          const qq = new THREE.Quaternion().setFromUnitVectors(up, dd.normalize());
          const seg = q.seg || (q.r > 0.25 ? (mobile ? 20 : 28) : q.r > 0.08 ? (mobile ? 14 : 18) : 10);
          const g = q.r2 !== undefined ? new THREE.CylinderGeometry(q.r2, q.r, 1, seg, 1) : GEO.cyl(seg);
          k.raw(matDari(q.m), g, mm(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), qq, new THREE.Vector3(q.r2 !== undefined ? 1 : q.r, l, q.r2 !== undefined ? 1 : q.r))));
          return;
        }
        case 'bola': k.raw(matDari(q.m), GEO.sph(q.r > 0.2 ? 20 : 12), mm(new THREE.Matrix4().compose(V(q.c), _q.set(0, 0, 0, 1), new THREE.Vector3(q.r, q.r * (q.sy || 1), q.r)))); return;
        case 'cincin': {
          const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), V(q.sumbu || [0, 0, 1]).normalize());
          k.raw(matDari(q.m), new THREE.TorusGeometry(q.R, q.t || 0.02, 6, mobile ? 14 : 22), mm(new THREE.Matrix4().compose(V(q.c), qq, new THREE.Vector3(1, 1, 1)))); return;
        }
        case 'flens': {
          const N = V(q.n || [0, 1, 0]).normalize(), c = V(q.c);
          primKe(k, {p: 'silinder', a: c.clone().addScaledVector(N, -0.014).toArray(), b: c.clone().addScaledVector(N, 0.014).toArray(), r: q.r, m: q.m, seg: 18}, M, matDari, grp); return;
        }
        case 'pipa': {
          const t = q.titik, r = q.r || 0.03;
          for (let i = 0; i < t.length - 1; i++) primKe(k, {p: 'silinder', a: t[i], b: t[i + 1], r, m: q.m}, M, matDari, grp);
          for (let i = 1; i < t.length - 1; i++) primKe(k, {p: 'bola', c: t[i], r: r * 1.04, m: q.m}, M, matDari, grp);
          if (q.flens) for (const [i, j] of [[0, 1], [t.length - 1, t.length - 2]]) {
            const n = V(t[i]).sub(V(t[j])).normalize();
            primKe(k, {p: 'flens', c: V(t[i]).addScaledVector(n, -0.02).toArray(), n: n.toArray(), r: r * 1.7, m: q.m}, M, matDari, grp);
          }
          return;
        }
        case 'pagar': {
          const t = q.titik, h = q.tinggi || 1.0, m = q.m ? matDari(q.m) : matRel;
          for (let i = 0; i < t.length - 1; i++) {
            const a = t[i], b = t[i + 1], len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(len / 1.2));
            for (const yy of [h * 0.5, h]) k.raw(m, GEO.cyl(8), mm(silMat([a[0], a[1] + yy, a[2]], [b[0], b[1] + yy, b[2]], 0.022)));
            for (let j = 0; j <= n; j++) { const u = j / n, p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; k.raw(m, GEO.cyl(8), mm(silMat(p, [p[0], p[1] + h, p[2]], 0.024))); }
          }
          return;
        }
        case 'kaca': {
          const a = q.a, b = q.b, c = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
          const ms = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.004, Math.abs(b[0] - a[0])), Math.max(0.004, Math.abs(b[1] - a[1])), Math.max(0.004, Math.abs(b[2] - a[2]))), kacaMat());
          ms.applyMatrix4(mm(new THREE.Matrix4().makeTranslation(c.x, c.y, c.z))); ms.renderOrder = 2; grp.add(ms); return;
        }
        case 'papan': case 'layar': {
          const N = V(q.n || [1, 0, 0]).normalize(), w = q.w || 0.4, h = q.h || 0.15;
          const mat = q.p === 'papan' ? new THREE.MeshStandardMaterial({map: texTeks(String(q.teks || ''), q.warna, q.warna_teks, w, h), roughness: 0.55, metalness: 0.05})
            : new THREE.MeshStandardMaterial({map: texLayar(q.jenis || 'alarm'), emissiveMap: texLayar(q.jenis || 'alarm'), emissive: C('#ffffff'), emissiveIntensity: 0.85, roughness: 0.25});
          const ms = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
          const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), N);
          ms.applyMatrix4(mm(new THREE.Matrix4().compose(V(q.c).addScaledVector(N, 0.004), qq, new THREE.Vector3(1, 1, 1))));
          zonaMats.add(mat); mat.userData.asli = {opacity: 1, transparent: false, depthWrite: true}; grp.add(ms); return;
        }
        case 'lampu': {
          const mat = new THREE.MeshBasicMaterial({color: C(q.warna || '#7dff8a')}); mat.userData.asli = {opacity: 1, transparent: false, depthWrite: true}; zonaMats.add(mat);
          const ms = new THREE.Mesh(GEO.sph(10), mat); ms.applyMatrix4(mm(new THREE.Matrix4().compose(V(q.c), _q.set(0, 0, 0, 1), _s.setScalar(q.r || 0.025)))); grp.add(ms); return;
        }
      }
    }
    function silMat(a, b, r) {
      const A = V(a), B = V(b), d = B.clone().sub(A), l = d.length() || 1e-4;
      return new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(r, l, r));
    }
    /** Dinding ruang tertutup: dipecah di sekitar pintu/jendela; kaca + kusen di jendela, daun pintu baja terbuka 90°. */
    function bangunDinding(z, o0, k, matDari, grp) {
      for (const d of (z.ruang && z.ruang.dinding) || []) {
        const A = [d.dari[0] + o0[0], o0[1], d.dari[1] + o0[2]], B = [d.ke[0] + o0[0], o0[1], d.ke[1] + o0[2]];
        const len = Math.hypot(B[0] - A[0], B[2] - A[2]); if (len < 0.05) continue;
        const ux = (B[0] - A[0]) / len, uz = (B[2] - A[2]) / len, t2 = (d.tebal || 0.06) / 2, H = d.tinggi || 2.5, m = matDari(d.m || 'dinding');
        const P = (t, y) => [A[0] + ux * t, A[1] + y, A[2] + uz * t];
        const kotak = (t0, t1, y0, y1, mat, tb) => {
          if (t1 - t0 < 0.01 || y1 - y0 < 0.01) return;
          const p0 = P(t0, y0), p1 = P(t1, y1), tt = tb ?? t2;
          const a = [Math.min(p0[0], p1[0]) - Math.abs(uz) * tt, y0 + A[1], Math.min(p0[2], p1[2]) - Math.abs(ux) * tt];
          const b = [Math.max(p0[0], p1[0]) + Math.abs(uz) * tt, y1 + A[1], Math.max(p0[2], p1[2]) + Math.abs(ux) * tt];
          k.box(mat, a, b, 0.006);
        };
        const buk = (d.bukaan || []).map((b) => ({jenis: b.jenis, t0: b.t0, t1: b.t1, y0: b.y0 ?? (b.jenis === 'pintu' ? 0 : 1.1), y1: b.y1 ?? (b.jenis === 'pintu' ? 2.0 : 1.9)})).sort((p, q) => p.t0 - q.t0);
        let t = 0;
        const kusen = matDari('hitam');
        for (const b of buk) {
          kotak(t, b.t0, 0, H, m);
          kotak(b.t0, b.t1, b.y1, H, m);
          if (b.y0 > 0) kotak(b.t0, b.t1, 0, b.y0, m);
          // kusen
          kotak(b.t0 - 0.04, b.t0, b.y0, b.y1, kusen, t2 + 0.015); kotak(b.t1, b.t1 + 0.04, b.y0, b.y1, kusen, t2 + 0.015);
          kotak(b.t0 - 0.04, b.t1 + 0.04, b.y1, b.y1 + 0.04, kusen, t2 + 0.015);
          if (b.jenis === 'jendela') {
            kotak(b.t0 - 0.04, b.t1 + 0.04, b.y0 - 0.04, b.y0, kusen, t2 + 0.015);
            const p0 = P(b.t0, b.y0), p1 = P(b.t1, b.y1);
            const gl = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.006, Math.abs(p1[0] - p0[0])), b.y1 - b.y0, Math.max(0.006, Math.abs(p1[2] - p0[2]))), kacaMat());
            gl.position.set((p0[0] + p1[0]) / 2, A[1] + (b.y0 + b.y1) / 2, (p0[2] + p1[2]) / 2); gl.renderOrder = 2; grp.add(gl);
          } else {
            // daun pintu baja terbuka 90° ke arah normal kiri dinding
            const nx = -uz, nz = ux, w = b.t1 - b.t0, h0 = P(b.t0, 0);
            const a = [h0[0] - 0.025 * Math.abs(ux), A[1] + 0.02, h0[2] - 0.025 * Math.abs(uz)];
            const e = [h0[0] + nx * w, A[1] + b.y1 - 0.03, h0[2] + nz * w];
            k.box(matDari(d.m_pintu || 'pintu_baja'), [Math.min(a[0], e[0]), a[1], Math.min(a[2], e[2])], [Math.max(a[0] + 0.05 * Math.abs(ux), e[0]), e[1], Math.max(a[2] + 0.05 * Math.abs(uz), e[2])], 0.01);
          }
          t = b.t1;
        }
        kotak(t, len, 0, H, m);
        // ambang/coaming kecil di bawah dinding
        kotak(0, len, 0, 0.08, matDari('hitam'), t2 + 0.01);
      }
      if (z.ruang && z.ruang.atap) {
        const W = z.area.x[1] - z.area.x[0], D = z.area.z[1] - z.area.z[0], H = z.area.tinggi_m;
        const kt = Kit(); kt.box(matDari('putih'), [o0[0], o0[1] + H - 0.05, o0[2]], [o0[0] + W, o0[1] + H, o0[2] + D], 0.004);
        const g = new THREE.Group(); g.name = 'atap:' + z.id; kt.hasil(g); g.visible = dindingOn; grp.add(g); zonaAtap.push(g);
      }
    }
    ZM_BAWAAN.pintu_baja = () => matT('cat_mesin', {warna: '#c8cec9', grime: 0.3}, [0, 0]);
    function bangunZona() {
      while (zonaRoot.children.length) zonaRoot.remove(zonaRoot.children[0]);
      for (const ms of [...pickables]) if (ms.userData.zonaItem) pickables.splice(pickables.indexOf(ms), 1);
      objZona.clear(); zonaAtap.length = 0;
      const pickMat = new THREE.MeshBasicMaterial({visible: false});
      for (const pen of ga.zona || []) {
        const z = (data.zona || {})[pen.id]; if (!z || !Z) continue;
        const o0 = Z.asal(ga, z, pen), cache = new Map(), matDari = (key) => matZonaDari(z, cache, key);
        const grp = new THREE.Group(); grp.name = 'zona:' + z.id;
        const k = Kit();
        bangunDinding(z, o0, k, matDari, grp);
        for (const it of z.item) {
          const prims = Z.primItem(z, it); if (!prims) continue;
          const M = new THREE.Matrix4().compose(new THREE.Vector3(it.pos[0] + o0[0], it.pos[1] + o0[1], it.pos[2] + o0[2]), new THREE.Quaternion().setFromAxisAngle(up, (it.rot_y || 0) * Math.PI / 180), new THREE.Vector3(1, 1, 1));
          for (const q of prims) primKe(k, q, M, matDari, grp);
          const bb = Z.bbItem(z, it); if (!bb) continue;
          const mn = [bb.min[0] + o0[0], bb.min[1] + o0[1], bb.min[2] + o0[2]], mx = [bb.max[0] + o0[0], bb.max[1] + o0[1], bb.max[2] + o0[2]];
          const pick = new THREE.Mesh(GEO.box, pickMat);
          pick.position.set((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2); pick.scale.set(Math.max(0.05, mx[0] - mn[0]), Math.max(0.05, mx[1] - mn[1]), Math.max(0.05, mx[2] - mn[2]));
          const key = z.id + '/' + it.id; pick.userData.zonaItem = key; pick.name = 'pick:' + key;
          grp.add(pick); pickables.push(pick);
          objZona.set(key, {zona: z, item: it, bb: {min: mn, max: mx}, pick});
        }
        k.hasil(grp);
        grp.traverse((x) => { if (x.isMesh && x.material && !x.userData.zonaItem) { zonaMats.add(x.material); if (!x.material.userData.asli) x.material.userData.asli = {opacity: x.material.opacity, transparent: x.material.transparent, depthWrite: x.material.depthWrite}; x.userData.zona = z.id; } });
        zonaRoot.add(grp);
      }
    }
    // garis sorot kotak untuk benda zona (bahan zona digabung per material, jadi sorot memakai kerangka)
    const sorotZona = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({color: C('#3fe0c5'), transparent: true, opacity: 0.95, depthTest: false}));
    sorotZona.visible = false; sorotZona.renderOrder = 5; scene.add(sorotZona);
    function sorotItemZona(key) {
      const ob = key && objZona.get(key);
      if (!ob) { sorotZona.visible = false; return; }
      const {min, max} = ob.bb;
      sorotZona.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
      sorotZona.scale.set(max[0] - min[0] + 0.06, max[1] - min[1] + 0.06, max[2] - min[2] + 0.06); sorotZona.visible = true;
    }
    function infoZona(key) {
      const ob = objZona.get(key); if (!ob) return null;
      const z = ob.zona, it = ob.item;
      return {jenis: 'zona', id: key, nama: it.nama, tag: it.tag || null, zona: {id: z.id, nama: z.nama}, kategori: it.kategori || null, kartu: it.kartu, basis: it.basis,
        sumber: (it.sumber || []).map((s) => (z.sumber || []).find((q) => q.id === s)).filter(Boolean)};
    }
    function rintanganZona() {
      const out = [];
      if (!Z) return out;
      for (const pen of ga.zona || []) { const z = (data.zona || {})[pen.id]; if (z) out.push(...Z.kotakDunia(ga, z, pen)); }
      return out;
    }

    // ------------------------------------------------------------------ status dunia
    let w = null, hasil = null;
    async function rakit(ubahSlot) {
      w = R.dunia({ga, kartu: data.kartu, sistem: data.sistem, isi, rintangan: rintanganZona()});
      hasil = R.rutekan(w);
      if (!objZona.size) bangunZona();
      for (const a of w.alat.values()) {
        if (a.jenis === 'zona') continue;
        if (ubahSlot && objAlat.has(a.id) && !ubahSlot.has(a.id)) { objAlat.get(a.id).alat = a; continue; }
        hapusAlat(a.id);
        await bangunAlat(a);
      }
      bangunPipa();
      bangunAliran();
      bangunTiang();
      bangunPeta();
      bakeAO();
      terapkanTampilan();
      if (st.tur) turKe(st.tur.i);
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
      for (const m of zonaMats) if (m !== matKaca) setOpasitas(m, st.xray ? 0.2 : (sys ? 0.3 : 1));
      for (const g of zonaAtap) g.visible = dindingOn && !st.xray;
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
      sorotItemZona(null);
      if (st.sorot && objAlat.has(st.sorot)) for (const m of objAlat.get(st.sorot).mats) { if (m.emissive) m.emissive.setRGB(0, 0, 0); if (m.userData.tempa && root.TempaMaterial) root.TempaMaterial.setHighlight(m, 0, 0, 0); }
      st.sorot = id;
      if (id && objAlat.has(id)) for (const m of objAlat.get(id).mats) { if (m.emissive) m.emissive.copy(C('#0d4f49')); if (m.userData.tempa && root.TempaMaterial) root.TempaMaterial.setHighlight(m, 0.01, 0.06, 0.05); }
    }

    // ------------------------------------------------------------------ kamera: preset, animasi, pemilihan sudut
    let anim = null, sudutAktif = null, kotakIkhtisar = null;
    controls.addEventListener('start', () => { sudutAktif = null; });
    function terbang(pos, target, detik) {
      anim = {p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), t: 0, d: detik ?? 1.1};
    }
    const SUDUT = {
      '3/4': [-0.55, 0.62, 0.78], depan: [1, 0.35, 0.02], belakang: [-1, 0.35, 0.02], kanan: [0.02, 0.4, 1], kiri: [0.02, 0.4, -1], atas: [0.001, 1, 0.12],
    };
    function sudutKotak(box) {
      const out = [];
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) out.push(new THREE.Vector3(x, y, z));
      return out;
    }
    function kotakRuangTampil() {
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3();
      // Fit the existing visible world, excluding the photographic stage floor
      // and invisible selection boxes. Geometry and placement stay unchanged.
      for (const group of [ruang, alatRoot, pipaRoot, zonaRoot]) group.traverseVisible((m) => {
        if (!m.isMesh || m.isInstancedMesh || m.name === 'lantai-panggung' || m.userData.zonaItem) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        if (m.geometry.boundingBox) box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
      });
      return box;
    }
    function sudut(nama, instan) {
      if (pov.aktif) { keluarPOV(); instan = true; }
      sudutAktif = nama;
      const d = V(SUDUT[nama] || SUDUT['3/4']).normalize();
      kotakIkhtisar = kotakRuangTampil();
      kotakIkhtisar.getCenter(pusat);
      const kanan = up.clone().cross(d).normalize(), atas = d.clone().cross(kanan).normalize();
      const r = o.kanvas.getBoundingClientRect(), tanV = Math.tan(camera.fov * Math.PI / 360), tanH = tanV * camera.aspect;
      const marginX = 0.9, marginY = Math.max(0.35, 1 - 200 / Math.max(1, r.height));
      let jarak = 2;
      for (const p of sudutKotak(kotakIkhtisar)) {
        p.sub(pusat);
        jarak = Math.max(jarak, p.dot(d) + Math.abs(p.dot(kanan)) / (tanH * marginX), p.dot(d) + Math.abs(p.dot(atas)) / (tanV * marginY));
      }
      jarak += 0.25;
      const diagonal = kotakIkhtisar.getSize(new THREE.Vector3()).length();
      camera.far = Math.max(160, jarak + diagonal * 2); camera.updateProjectionMatrix();
      // Keep distant portrait framing from disappearing into the stage fog.
      scene.fog.near = Math.max(44, jarak + diagonal); scene.fog.far = scene.fog.near + 66;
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
      } else if (t.jenis === 'pipa' && hasil.links[t.id] && hasil.links[t.id].garis) {
        for (const p of hasil.links[t.id].garis) box.expandByPoint(V(p));
      }
      return box.isEmpty() ? null : box;
    }
    function penghalang() {
      const out = [];
      if (!st.xray) ruang.traverseVisible((x) => { if (x.isMesh && !['lambung', 'lampu', 'gading', 'lantai-panggung'].includes(x.name) && !x.userData.grating) out.push(x); });
      for (const ob of objAlat.values()) out.push(...ob.meshes);
      zonaRoot.traverseVisible((x) => { if (x.isMesh && !x.userData.zonaItem) out.push(x); });
      return out;
    }
    /** 48 candidates, including low angles for equipment below an upper deck. */
    function pilihSudut(t) {
      const box = kotakTarget(t);
      if (!box) return {c:null, best:null, kandidat:[]};
      const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      const rad = Math.max(0.6, size.length() / 2);
      const fov = camera.fov * Math.PI / 180, aspect = camera.aspect || 1;
      const fit = rad / Math.sin(Math.min(fov / 2, Math.atan(Math.tan(fov / 2) * aspect))) * 1.15;
      const sampel = [c.clone()];
      for (const sx of [-0.35, 0.35]) for (const sy of [-0.35, 0.35]) sampel.push(c.clone().add(new THREE.Vector3(size.x * sx, size.y * sy, size.z * (sx * sy > 0 ? 0.35 : -0.35))));
      const owner = t.jenis === 'port' ? t.id.split('.')[0] : t.id;
      const occ = penghalang().filter((m) => m.userData.alat !== owner);
      const plafon = ga.platform.map((p) => p.elevasi_m).filter((y) => y > box.max.y + 0.2).sort((a,b) => a-b)[0];
      const kandidat = [];
      for (const az of [0, 45, 90, 135, 180, 225, 270, 315]) for (const el of [8, 22, 52]) for (const k of [1.0, 1.7]) {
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
        const skor = lihat / sampel.length - 0.02 * pos.distanceTo(camera.position) / 10 - (k > 1 ? 0.04 : 0) - (plafon !== undefined && pos.y > plafon - 0.25 ? 0.3 : 0);
        kandidat.push({pos, skor, lihat: lihat / sampel.length, az, el, k});
      }
      kandidat.sort((p, q) => q.skor - p.skor);
      return {c, best: kandidat[0], kandidat};
    }

    // ------------------------------------------------------------------ label & anotasi (DOM)
    const lapisLabel = o.lapisLabel, lapisAnotasi = o.lapisAnotasi;
    const labelEl = new Map();
    const PRIOR = ['mesin-induk', 'generator-1', 'generator-2', 'generator-3', 'pompa-air-laut-1', 'cooler-lo', 'cooler-jw', 'kompresor-1', 'botol-angin-1', 'purifier-lo', 'tangki-ekspansi', 'saringan-1', 'sc-rendah', 'sc-tinggi', 'ob-kanan', 'ob-kiri', 'pompa-air-laut-2', 'pompa-air-tawar-1', 'pompa-lo-1', 'filter-lo', 'katup-termostatik', 'kompresor-2', 'botol-angin-2', 'pompa-air-tawar-2', 'pompa-lo-2', 'saringan-2', 'tangki-sump-lo'];
    function namaPendek(a) { return a ? (a.slot ? a.slot.nama : a.nama).replace(/ \(.*\)$/, '') : 'Alat tidak tersedia'; }
    const _v = new THREE.Vector3();
    function layar(p) {
      _v.copy(p).project(camera);
      const r = o.kanvas.getBoundingClientRect();
      return {x: (_v.x * 0.5 + 0.5) * r.width, y: (-_v.y * 0.5 + 0.5) * r.height, dalam: _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05};
    }
    function perbaruiLabel() {
      if (!lapisLabel) return;
      const tampil = st.label && !st.tur;
      const dipakai = [], calon = [];
      for (const id of PRIOR) {
        if (!w.alat.has(id)) continue;
        const a = w.alat.get(id), box = a.kotak;
        if (!box || (st.sistem && !(a.sistem || []).includes(st.sistem))) continue;
        calon.push({id, teks: namaPendek(a), p: new THREE.Vector3((box.min[0] + box.max[0]) / 2, box.max[1] + 0.25, (box.min[2] + box.max[2]) / 2), jauh: mobile ? 9 : 13});
      }
      if (!st.sistem) {
        if (!pov.aktif) for (const pen of ga.zona || []) {
          const z = (data.zona || {})[pen.id]; if (!z) continue;
          const o0 = Z.asal(ga, z, pen), ar = z.area;
          calon.push({id: 'zona:' + z.id, teks: z.nama, zona: true, p: new THREE.Vector3(o0[0] + (ar.x[1] - ar.x[0]) / 2, o0[1] + Math.min(2.4, ar.tinggi_m * 0.6), o0[2] + (ar.z[1] - ar.z[0]) / 2), jauh: 999});
        }
        else for (const [key, ob] of objZona) {
          if (!['mesin', 'panel', 'tangki', 'keselamatan'].includes(ob.item.kategori) || ob.item.label === false) continue;
          const {min, max} = ob.bb;
          calon.push({id: 'zi:' + key, teks: ob.item.nama, p: new THREE.Vector3((min[0] + max[0]) / 2, max[1] + 0.2, (min[2] + max[2]) / 2), jauh: mobile ? 5 : 7});
        }
      }
      if (pov.aktif) calon.sort((p, q) => p.p.distanceTo(camera.position) - q.p.distanceTo(camera.position));
      const batas = mobile ? 6 : 16, aktif = new Set();
      let n = 0;
      for (const c of calon) {
        if (!tampil || n >= batas) break;
        if (pov.aktif && c.p.distanceTo(camera.position) > c.jauh) continue;
        const s = layar(c.p);
        if (!s.dalam) continue;
        let el = labelEl.get(c.id);
        if (!el) { el = document.createElement('div'); el.className = 'km-label' + (c.zona ? ' km-label-zona' : ''); lapisLabel.appendChild(el); labelEl.set(c.id, el); }
        el.textContent = c.teks;
        el.style.display = 'block';
        const wl = el.offsetWidth || 90, hl = 24;
        const r = o.kanvas.getBoundingClientRect();
        if (wl > r.width - 16) { el.style.display = 'none'; continue; }
        const rect = {x: Math.max(8, Math.min(r.width - wl - 8, s.x - wl / 2)), y: Math.max(54, Math.min(r.height - 106, s.y - hl)), w: wl, h: hl};
        if (dipakai.some((q) => rect.x < q.x + q.w + 4 && rect.x + rect.w + 4 > q.x && rect.y < q.y + q.h + 2 && rect.y + rect.h + 2 > q.y)) { el.style.display = 'none'; continue; }
        dipakai.push(rect); n++; aktif.add(c.id);
        el.style.transform = `translate(${Math.round(rect.x)}px, ${Math.round(rect.y)}px)`;
      }
      for (const [id, el] of labelEl) if (!aktif.has(id)) el.style.display = 'none';
    }

    // ------------------------------------------------------------------ tur per sistem
    function turMulai(sysId) {
      sudutAktif = null;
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
      const targetBox = lk && kotakTarget(lk.target);
      if (!targetBox) {
        if (st.xrayOtomatis) { st.xray=false; st.xrayOtomatis=false; terapkanTampilan(); }
        st.tur.titik = null;
        if (anotasi) anotasi.wrap.style.display = 'none';
        st.tur.pilihan = {tersedia:false, kandidat:0, terlihat:0, alasan:'Target tidak tersedia pada konfigurasi ini'};
        sorot(null);
        emit('tur', {sistem:st.tur.sistem, i:st.tur.i, n:L2.length, teks:lk ? lk.teks : '', target:lk ? lk.target : null, nama:lk ? namaTarget(lk.target) : 'Tidak ada langkah', tersedia:false, pilihan:st.tur.pilihan});
        return;
      }
      // target di bawah floor plate (sea chest, tangki double bottom): X-ray otomatis selama langkah ini
      const bawahLantai = targetBox.max.y < ga.lantai.elevasi_m - 0.05;
      if (bawahLantai && !st.xray) { st.xray = true; st.xrayOtomatis = true; terapkanTampilan(); }
      else if (!bawahLantai && st.xrayOtomatis) { st.xray = false; st.xrayOtomatis = false; terapkanTampilan(); }
      if (pov.aktif) {
        const b = pilihBerdiri(lk.target);
        st.tur.titik = b.c.clone();
        st.tur.pilihan = b.best ? {az: b.best.az, el: 0, jarak: +b.best.pos.distanceTo(b.c).toFixed(2), terlihat: b.best.lihat, kandidat: b.kandidat, level: b.best.lv} : {kandidat: b.kandidat, terlihat: 0};
        sorot(lk.target.jenis === 'alat' ? lk.target.id : (lk.target.jenis === 'port' ? lk.target.id.split('.')[0] : null));
        if (b.best) { pov.level = b.best.lv; jalanKe(b.best.pos, b.c, 1.6); }
        emit('tur', {sistem: st.tur.sistem, i: st.tur.i, n: L2.length, teks: lk.teks, target: lk.target, nama: namaTarget(lk.target), pilihan: st.tur.pilihan});
        return;
      }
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
    function turTutup() { if (st.xrayOtomatis) { st.xray = false; st.xrayOtomatis = false; terapkanTampilan(); } st.tur = null; sorot(null); if (lapisAnotasi) lapisAnotasi.innerHTML = ''; anotasi = null; emit('tur', null); }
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
      } else if (h.object.userData.zonaItem) { sorot(null); sorotItemZona(h.object.userData.zonaItem); emit('pilih', infoZona(h.object.userData.zonaItem)); }
      else if (h.object.userData.alat) { sorot(h.object.userData.alat); emit('pilih', infoAlat(h.object.userData.alat)); }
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
      const out = {jenis: 'alat', id, nama: a.slot ? a.slot.nama : a.nama, sistem: a.sistem || [], ports, makna: (a.slot || a.def || {}).makna || null};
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

    // ------------------------------------------------------------------ mode POV (sudut pandang orang di kamar mesin)
    // Kamera setinggi mata, menoleh dengan geser, berjalan dengan joystick/WASD, tidak menembus mesin, pipa, tiang
    // atau sumur mesin. Peta jalan per level (lantai + flat) dibangun dari kotak peralatan dan rute pipa.
    const MATA = 1.62, BADAN = 0.3, CS_PETA = 0.1;
    const pov = {aktif: false, pos: new THREE.Vector3(), yaw: -Math.PI / 2, pitch: -0.08, level: 'lantai', gerak: [0, 0], kunci: new Set(), anim: null};
    let peta = null;
    function bangunPeta() {
      const hbPeta = ga.lambung.setengah_lebar_atas_m + 0.2, nx = Math.ceil(L / CS_PETA), z0 = -hbPeta, nz = Math.ceil(2 * hbPeta / CS_PETA);
      const lubang = ga.lantai.lubang || [];
      const level = [{id: 'lantai', y: ga.lantai.elevasi_m, area: (x, z) => x > 0.35 && x < L - 0.35 && Math.abs(z) < R.setengahLebar(ga, ga.lantai.elevasi_m + 1) - 0.4 && !lubang.some((h) => x > h.x[0] - 0.25 && x < h.x[1] + 0.25 && z > h.z[0] - 0.25 && z < h.z[1] + 0.25)}]
        .concat(ga.platform.map((pf) => ({id: pf.id, y: pf.elevasi_m, area: (x, z) => x > pf.x[0] + 0.4 && x < pf.x[1] - 0.4 && z > pf.z[0] + 0.4 && z < pf.z[1] - 0.4
          && Math.abs(z) < R.setengahLebar(ga, pf.elevasi_m + 1) - 0.45 && !(pf.lubang || []).some((h) => x > h.x[0] - 0.3 && x < h.x[1] + 0.3 && z > h.z[0] - 0.3 && z < h.z[1] + 0.3)})));
      const seg = [];
      for (const l of Object.values(hasil.links)) if (l.titik) for (let i = 0; i < l.titik.length - 1; i++) seg.push([l.titik[i], l.titik[i + 1], l.od_m / 2]);
      for (const k of Object.values(hasil.kolektor)) seg.push([k.garis[0], k.garis[1], k.od_m / 2]);
      peta = {nx, nz, z0, level: {}};
      for (const lv of level) {
        const g = new Uint8Array(nx * nz), y0 = lv.y + 0.08, y1 = lv.y + 1.75;
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g[i * nz + j] = lv.area((i + 0.5) * CS_PETA, z0 + (j + 0.5) * CS_PETA) ? 1 : 0;
        const blok = (x0, x1, za, zb) => {
          for (let i = Math.max(0, Math.floor(x0 / CS_PETA)); i <= Math.min(nx - 1, Math.floor(x1 / CS_PETA)); i++)
            for (let j = Math.max(0, Math.floor((za - z0) / CS_PETA)); j <= Math.min(nz - 1, Math.floor((zb - z0) / CS_PETA)); j++) g[i * nz + j] = 0;
        };
        for (const a of w.alat.values()) { const kb = a.kotak; if (kb && kb.max[1] > y0 && kb.min[1] < y1) blok(kb.min[0] - BADAN, kb.max[0] + BADAN, kb.min[2] - BADAN, kb.max[2] + BADAN); }
        for (const [p0, p1, r] of seg) if (Math.max(p0[1], p1[1]) + r > y0 && Math.min(p0[1], p1[1]) - r < y1) blok(Math.min(p0[0], p1[0]) - r - BADAN, Math.max(p0[0], p1[0]) + r + BADAN, Math.min(p0[2], p1[2]) - r - BADAN, Math.max(p0[2], p1[2]) + r + BADAN);
        for (const [x, z, yb, yt] of tiangPos) if (yt > y0 && yb < y1) blok(x - 0.06 - BADAN, x + 0.06 + BADAN, z - 0.06 - BADAN, z + 0.06 + BADAN);
        for (const t of ga.tangga || []) {
          const a2 = t.bawah, b2 = t.atas, w2 = t.lebar_m / 2 + 0.05;
          if (Math.max(a2[1], b2[1]) > y0 && Math.min(a2[1], b2[1]) < y1) { const sx = Math.abs(b2[0] - a2[0]) > Math.abs(b2[2] - a2[2]); blok(Math.min(a2[0], b2[0]) - (sx ? 0 : w2), Math.max(a2[0], b2[0]) + (sx ? 0 : w2), Math.min(a2[2], b2[2]) - (sx ? w2 : 0), Math.max(a2[2], b2[2]) + (sx ? w2 : 0)); }
        }
        peta.level[lv.id] = {y: lv.y, g};
      }
    }
    function bebasDi(lv, x, z) {
      const p = peta && peta.level[lv]; if (!p) return false;
      const i = Math.floor(x / CS_PETA), j = Math.floor((z - peta.z0) / CS_PETA);
      return i >= 0 && j >= 0 && i < peta.nx && j < peta.nz && p.g[i * peta.nz + j] === 1;
    }
    function terdekatBebas(lv, x, z, maks) {
      if (bebasDi(lv, x, z)) return [x, z];
      for (let r = CS_PETA; r <= (maks || 6); r += CS_PETA) for (let k = 0; k < 24; k++) {
        const a = k / 24 * Math.PI * 2, xx = x + Math.cos(a) * r, zz = z + Math.sin(a) * r;
        if (bebasDi(lv, xx, zz)) return [xx, zz];
      }
      return null;
    }
    function aturKameraPOV() {
      camera.position.copy(pov.pos);
      camera.rotation.order = 'YXZ'; camera.rotation.set(pov.pitch, pov.yaw, 0);
    }
    function tingkatY(lv) { return (peta.level[lv] || peta.level.lantai).y + MATA; }
    function arahKe(dari, ke) { const d = ke.clone().sub(dari); return {yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z))}; }
    function masukPOV(x, z, lv, lihat) {
      sudutAktif = null; scene.fog.near = 44; scene.fog.far = 110;
      const p = terdekatBebas(lv || 'lantai', x, z, 8) || [x, z];
      pov.level = lv || 'lantai'; pov.pos.set(p[0], tingkatY(pov.level), p[1]);
      if (lihat) { const a = arahKe(pov.pos, lihat); pov.yaw = a.yaw; pov.pitch = Math.max(-0.9, Math.min(0.5, a.pitch)); }
      pov.aktif = true; controls.enabled = false; anim = null; pov.anim = null; setDinding(true);
      camera.fov = mobile ? 68 : 62; camera.updateProjectionMatrix();
      aturKameraPOV(); emit('mode', {mode: 'pov', level: pov.level});
    }
    function keluarPOV() {
      pov.aktif = false; controls.enabled = true; setDinding(false);
      camera.fov = mobile ? 52 : 40; camera.updateProjectionMatrix();
      emit('mode', {mode: 'orbit'});
    }
    function langkahPOV(dt, dtA) {
      if (pov.anim) {
        const a = pov.anim; a.t = Math.min(1, a.t + (dtA || dt) / a.d);
        const e = a.t < 0.5 ? 2 * a.t * a.t : 1 - Math.pow(-2 * a.t + 2, 2) / 2;
        pov.pos.lerpVectors(a.p0, a.p1, e);
        let dy = a.yaw1 - a.yaw0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        pov.yaw = a.yaw0 + dy * e; pov.pitch = a.pitch0 + (a.pitch1 - a.pitch0) * e;
        if (a.t >= 1) { pov.anim = null; if (pov.antrian && pov.antrian.length) { const sk = pov.antrian.shift(); jalanKe(sk.pos, sk.lihat, sk.d); } }
        aturKameraPOV(); return;
      }
      let f = -pov.gerak[1], s = pov.gerak[0];
      const K = pov.kunci;
      if (K.has('w') || K.has('arrowup')) f += 1; if (K.has('s') || K.has('arrowdown')) f -= 1;
      if (K.has('d') || K.has('arrowright')) s += 1; if (K.has('a') || K.has('arrowleft')) s -= 1;
      if (K.has('q')) pov.yaw += dt * 1.6; if (K.has('e')) pov.yaw -= dt * 1.6;
      const v = (K.has('shift') ? 2.6 : 1.5) * dt, m = Math.hypot(f, s);
      if (m > 0.01) {
        const k = Math.min(1, m) / m, fx = -Math.sin(pov.yaw), fz = -Math.cos(pov.yaw), rx = Math.cos(pov.yaw), rz = -Math.sin(pov.yaw);
        const dx = (fx * f + rx * s) * k * v, dz = (fz * f + rz * s) * k * v;
        if (bebasDi(pov.level, pov.pos.x + dx, pov.pos.z + dz)) { pov.pos.x += dx; pov.pos.z += dz; }
        else if (bebasDi(pov.level, pov.pos.x + dx, pov.pos.z)) pov.pos.x += dx;
        else if (bebasDi(pov.level, pov.pos.x, pov.pos.z + dz)) pov.pos.z += dz;
      }
      pov.pos.y = tingkatY(pov.level);
      aturKameraPOV();
    }
    function jalanKe(pos, lihat, detik) {
      const a = arahKe(pos, lihat);
      pov.anim = {p0: pov.pos.clone(), p1: pos.clone(), yaw0: pov.yaw, yaw1: a.yaw, pitch0: pov.pitch, pitch1: Math.max(-1.0, Math.min(0.6, a.pitch)), t: 0, d: detik ?? 1.4};
    }
    /** Pilih titik berdiri: 16 arah × 3 jarak × level lantai/flat; nilai = titik sampel terlihat dari mata. */
    function pilihBerdiri(t) {
      const box = kotakTarget(t);
      if (!box) return {c:null, best:null, kandidat:0};
      const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      const sampel = [c.clone(), c.clone().add(new THREE.Vector3(0, size.y * 0.35, 0)), c.clone().add(new THREE.Vector3(size.x * 0.3, 0, 0)), c.clone().add(new THREE.Vector3(-size.x * 0.3, 0, size.z * 0.3))];
      const owner = t.jenis === 'port' ? t.id.split('.')[0] : t.id;
      const occ = penghalang().filter((m) => m.userData.alat !== owner);
      const rad = Math.max(0.5, Math.hypot(size.x, size.z) / 2);
      const kand = [];
      // berdiri di geladak tempat peralatan itu berada (geladak tertinggi yang tidak di atas dasarnya)
      const dasarY = box.min.y + 0.5;
      const urutLv = Object.keys(peta.level).sort((a, b2) => peta.level[a].y - peta.level[b2].y);
      const lvTarget = urutLv.filter((lv) => peta.level[lv].y <= dasarY).pop() || urutLv[0];
      for (const lv of [lvTarget]) {
        const y = tingkatY(lv);
        for (const jr of [1.6, 2.6, 3.8]) for (let k = 0; k < 16; k++) {
          const a = k / 16 * Math.PI * 2, x = c.x + Math.cos(a) * (rad + jr), z = c.z + Math.sin(a) * (rad + jr);
          if (!bebasDi(lv, x, z)) continue;
          const pos = new THREE.Vector3(x, y, z);
          let lihat = 0;
          for (const sp of sampel) {
            const d = sp.clone().sub(pos), l = d.length();
            ray.set(pos, d.normalize()); ray.far = l - 0.05;
            const hit = ray.intersectObjects(occ, false).filter((h) => !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.3));
            if (!hit.length) lihat++;
          }
          const skor = lihat / sampel.length - 0.015 * pos.distanceTo(pov.pos) - 0.04 * jr - 0;
          kand.push({pos, skor, lihat: lihat / sampel.length, lv, jr, az: k * 22.5});
        }
      }
      kand.sort((p, q) => q.skor - p.skor);
      return {c, best: kand[0], kandidat: kand.length};
    }
    function pindahLevel() {
      if (!pov.aktif || !peta) return null;
      const yNow = peta.level[pov.level].y;
      let best = null;
      for (const t of ga.tangga || []) for (const [dari, ke] of [[t.bawah, t.atas], [t.atas, t.bawah]]) {
        if (Math.abs(dari[1] - yNow) > 0.2) continue;
        const d = Math.hypot(dari[0] - pov.pos.x, dari[2] - pov.pos.z);
        if (!best || d < best.d) best = {d, ke, dari};
      }
      if (!best) return null;
      let tujuan = null;
      for (const [lv, info] of Object.entries(peta.level)) {
        if (Math.abs(info.y - best.ke[1]) > 0.2) continue;
        const p = terdekatBebas(lv, best.ke[0], best.ke[2], 4);
        if (p) { const d = Math.hypot(p[0] - best.ke[0], p[1] - best.ke[2]); if (!tujuan || d < tujuan.d) tujuan = {lv, p, d}; }
      }
      if (!tujuan) return null;
      // jalan ke kaki tangga, menapaki tangga, lalu melangkah ke geladak tujuan
      const mulaiT = new THREE.Vector3(best.dari[0], best.dari[1] + MATA, best.dari[2]), ujungT = new THREE.Vector3(best.ke[0], best.ke[1] + MATA, best.ke[2]);
      const pos = new THREE.Vector3(tujuan.p[0], tingkatY(tujuan.lv), tujuan.p[1]);
      const arahT = ujungT.clone().sub(mulaiT);
      pov.antrian = [
        {pos: mulaiT, lihat: ujungT, d: Math.max(0.6, pov.pos.distanceTo(mulaiT) / 1.6)},
        {pos: ujungT, lihat: ujungT.clone().add(arahT.clone().setY(0).normalize().multiplyScalar(3)).add(new THREE.Vector3(0, -0.6, 0)), d: Math.max(1.4, arahT.length() / 1.3)},
        {pos, lihat: pos.clone().add(new THREE.Vector3(pos.x - ujungT.x, -0.4, pos.z - ujungT.z).normalize().multiplyScalar(3)), d: 0.6},
      ];
      const sk = pov.antrian.shift(); jalanKe(sk.pos, sk.lihat, sk.d);
      pov.level = tujuan.lv;
      emit('mode', {mode: 'pov', level: pov.level, naik: tujuan.lv !== 'lantai'});
      return pov.level;
    }
    // menoleh dengan geser (satu jari / mouse), ketuk tetap memilih
    let geser = null;
    o.kanvas.addEventListener('pointerdown', (e) => { if (pov.aktif && !geser) { geser = {id: e.pointerId, x: e.clientX, y: e.clientY}; } });
    o.kanvas.addEventListener('pointermove', (e) => {
      if (!pov.aktif || !geser || e.pointerId !== geser.id) return;
      const k = mobile ? 0.0055 : 0.0042;
      pov.yaw += (e.clientX - geser.x) * k; pov.pitch = Math.max(-1.25, Math.min(1.1, pov.pitch + (e.clientY - geser.y) * k));
      geser.x = e.clientX; geser.y = e.clientY; pov.anim = null;
    });
    const lepas = (e) => { if (geser && e.pointerId === geser.id) geser = null; };
    o.kanvas.addEventListener('pointerup', lepas); o.kanvas.addEventListener('pointercancel', lepas);
    root.addEventListener('keydown', (e) => { if (pov.aktif && !/input|textarea/i.test((e.target && e.target.tagName) || '')) pov.kunci.add(e.key.toLowerCase()); });
    root.addEventListener('keyup', (e) => pov.kunci.delete(e.key.toLowerCase()));
    root.addEventListener('blur', () => pov.kunci.clear());

    // ------------------------------------------------------------------ loop
    function ukur() {
      const r = o.kanvas.parentElement.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix();
      if (!pov.aktif && sudutAktif) sudut(sudutAktif, true);
    }
    root.addEventListener('resize', ukur);
    let last = performance.now(), frames = 0;
    function loop(now) {
      const dtA = Math.min(0.5, (now - last) / 1000), dt = Math.min(0.05, dtA); last = now;
      if (anim) {
        anim.t = Math.min(1, anim.t + dtA / anim.d);
        const e = anim.t < 0.5 ? 2 * anim.t * anim.t : 1 - Math.pow(-2 * anim.t + 2, 2) / 2;
        camera.position.lerpVectors(anim.p0, anim.p1, e); controls.target.lerpVectors(anim.t0, anim.t1, e);
        if (anim.t >= 1) anim = null;
      }
      if (pov.aktif) langkahPOV(dt, dtA); else controls.update();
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
    if ((o.mode || 'pov') === 'pov') masukPOV(20.4, -3.4, 'geladak-3', new THREE.Vector3(11.0, 10.4, 0.2));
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
      fokus(id) {
        sudutAktif = null;
        sorot(id);
        if (pov.aktif) { const b = pilihBerdiri({jenis: 'alat', id}); if (b.best) { pov.level = b.best.lv; jalanKe(b.best.pos, b.c, 1.4); } return; }
        const s = pilihSudut({jenis: 'alat', id}); if (s.best) terbang(s.best.pos, s.c, 1.0);
      },
      mode(m, opsi2) {
        if (m === 'pov') { const t = opsi2 && opsi2.lihat ? new THREE.Vector3(opsi2.lihat.x, opsi2.lihat.y, opsi2.lihat.z) : new THREE.Vector3(11.0, 10.4, 0.2); masukPOV(opsi2 && opsi2.x !== undefined ? opsi2.x : 20.4, opsi2 && opsi2.z !== undefined ? opsi2.z : -3.4, (opsi2 && opsi2.level) || 'geladak-3', t); }
        else sudut((opsi2 && opsi2.sudut) || '3/4', true);
      },
      gerak(x, y) { pov.gerak[0] = x; pov.gerak[1] = y; },
      pindahLevel,
      pov: () => ({aktif: pov.aktif, level: pov.level, pos: pov.pos.toArray().map((v) => +v.toFixed(2)), yaw: +pov.yaw.toFixed(3)}),
      kamera(p, t) { if (pov.aktif) keluarPOV(); sudutAktif = null; anim = null; camera.position.set(p[0], p[1], p[2]); controls.target.set(t[0], t[1], t[2]); controls.update(); },
      kameraStatus() {
        const titik = sudutAktif && kotakIkhtisar ? sudutKotak(kotakIkhtisar).map(p => p.project(camera).toArray()) : [];
        return {pos: camera.position.toArray(), target: controls.target.toArray(), animating: !!anim || !!pov.anim, overview: sudutAktif, aspect: camera.aspect, fov: camera.fov,
          framing: {corners: titik, inside: titik.length > 0 && titik.every(p => Math.abs(p[0]) <= 1 && Math.abs(p[1]) <= 1 && p[2] >= -1 && p[2] <= 1)}};
      },
      zona: () => (ga.zona || []).map((pen) => { const z = (data.zona || {})[pen.id]; return z ? {id: z.id, nama: z.nama, lantai: z.lantai, asal: Z.asal(ga, z, pen), area: z.area, item: z.item.length} : {id: pen.id, kosong: true}; }),
      infoZona,
      status: () => ({mode: pov.aktif ? 'pov' : 'orbit', level: pov.level, sistem: st.sistem, xray: st.xray, label: st.label, alir: st.alir, tur: st.tur ? {sistem: st.tur.sistem, i: st.tur.i, pilihan: st.tur.pilihan} : null,
        ringkasan: hasil.ringkasan, frames, ao: infoAO, kalori: renderer.info.render, isi: Object.assign({}, isi), flow: flow ? {aktif: flow.group.visible, links: flow.links().length, warnings: flow.warnings || []} : null}),
      rute: () => hasil,
      NAMA_MEDIA, CAT,
    };
    return api;
  }

  root.KamarMesinDunia = {mulai, versi: '1.0.0'};
})(typeof globalThis !== 'undefined' ? globalThis : this);
