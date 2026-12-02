/* Tempa · lab viewer. Mesin satu berkas di mesin/<id>.js memanggil TempaLab.start(def).
 * Viewer ini alat kerja/QA untuk menilai realisme, bukan runtime produksi. Produksi tetap memakai
 * runtime tunggal repo; hasil bake masuk lewat GLB + TempaMaterial (lihat SKILL.md).
 * Butuh global THREE (r128 milik repo atau lebih baru) dan THREE.OrbitControls.
 */
(function (root) {
  'use strict';
  const PI = Math.PI;
  const $ = (s) => document.querySelector(s);

  function srgbTex(THREE, t) {
    if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    else t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // ---------------------------------------------------------------- geometri
  function makeGeo(THREE) {
    const withAux = (g, ao) => TempaMaterial.withAux(THREE, g, ao);
    const ni = (g) => (g.index ? g.toNonIndexed() : g);
    function merge(list) {
      const gs = list.map(ni);
      const names = ['position', 'normal', 'uv'];
      const out = new THREE.BufferGeometry();
      for (const n of names) {
        const parts = gs.map((g) => g.attributes[n]);
        if (parts.some((a) => !a)) continue;
        const size = parts[0].itemSize;
        const total = parts.reduce((s, a) => s + a.count * size, 0);
        const arr = new Float32Array(total);
        let o = 0;
        for (const a of parts) { arr.set(a.array.subarray(0, a.count * size), o); o += a.count * size; }
        out.setAttribute(n, new THREE.BufferAttribute(arr, size));
      }
      return out;
    }
    // profil (r, x) diputar terhadap sumbu X; normal terpisah per segmen agar tepi tetap tajam
    function revolve(prof, segs) {
      segs = segs || 48;
      const pos = [], nor = [], uv = [], idx = [];
      let base = 0, vacc = 0;
      for (let i = 0; i < prof.length - 1; i++) {
        const r0 = prof[i][0], x0 = prof[i][1], r1 = prof[i + 1][0], x1 = prof[i + 1][1];
        const dr = r1 - r0, dx = x1 - x0, L = Math.hypot(dr, dx);
        if (L < 1e-7) continue;
        const nx = -dr / L, nr = dx / L;
        for (let j = 0; j <= segs; j++) {
          const a = (j / segs) * PI * 2, c = Math.cos(a), s = Math.sin(a);
          pos.push(x0, r0 * c, r0 * s, x1, r1 * c, r1 * s);
          nor.push(nx, nr * c, nr * s, nx, nr * c, nr * s);
          uv.push(j / segs, vacc, j / segs, vacc + L);
        }
        for (let j = 0; j < segs; j++) {
          const a = base + j * 2, b = a + 1, cc = a + 3, d = a + 2;
          idx.push(a, cc, b, a, d, cc);
        }
        base += (segs + 1) * 2;
        vacc += L;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return withAux(g);
    }
    function ring(r0, r1, x0, x1, segs, ch) {
      segs = segs || 48;
      const c = Math.min(ch === undefined ? 0.0004 : ch, (x1 - x0) / 3, (r1 - r0) / 3);
      if (r0 <= 0) return revolve([[0, x0], [r1 - c, x0], [r1, x0 + c], [r1, x1 - c], [r1 - c, x1], [0, x1]], segs);
      return revolve([[r0 + c, x0], [r1 - c, x0], [r1, x0 + c], [r1, x1 - c], [r1 - c, x1], [r0 + c, x1], [r0, x1 - c], [r0, x0 + c], [r0 + c, x0]], segs);
    }
    function hexPrism(af, h, bev) {
      bev = bev === undefined ? 0.0008 : bev;
      const R = af / Math.sqrt(3);
      const sh = new THREE.Shape();
      for (let i = 0; i < 6; i++) { const a = (i * PI) / 3 + PI / 6; const x = R * Math.cos(a), y = R * Math.sin(a); if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(h - 2 * bev, 0.0005), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.9, bevelSegments: 2, curveSegments: 1 });
      g.rotateX(-PI / 2);
      g.translate(0, bev, 0);
      g.computeVertexNormals();
      return g;
    }
    function cylY(r, h, segs) { const g = new THREE.CylinderGeometry(r, r, h, segs || 20, 1); g.translate(0, h / 2, 0); return g; }
    function boltGeom(af, hHead, rShank, len) {
      const sh = cylY(rShank, len, 16); sh.translate(0, -len + 0.0005, 0);
      return withAux(merge([hexPrism(af, hHead), sh]), 0.95);
    }
    function nutGeom(af, h, rStud, stick) {
      const tip = new THREE.CylinderGeometry(rStud * 0.8, rStud, rStud * 0.5, 16); tip.translate(0, h + stick + rStud * 0.25, 0);
      return withAux(merge([hexPrism(af, h), cylY(rStud, h + stick, 16), tip]), 0.95);
    }
    function washerGeom(r0, r1, t) { return withAux(ring(r0, r1, 0, t, 24).rotateZ(PI / 2), 0.95); }
    return { withAux, merge, revolve, ring, hexPrism, cylY, boltGeom, nutGeom, washerGeom, ni };
  }

  // ---------------------------------------------------------------- tekstur kanvas
  function canvasTex(THREE, w, h, draw, srgb) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb !== false) srgbTex(THREE, t);
    t.anisotropy = 8;
    return t;
  }
  function nameplate(THREE, lines, w, h) {
    const tex = canvasTex(THREE, 640, Math.round((640 * h) / w), (g, W, H) => {
      const lg = g.createLinearGradient(0, 0, W, H);
      lg.addColorStop(0, '#d9dcdc'); lg.addColorStop(0.5, '#c4c8c9'); lg.addColorStop(1, '#d2d5d5');
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
      g.globalAlpha = 0.08; g.fillStyle = '#000';
      for (let x = 0; x < W; x += 2) g.fillRect(x, 0, 1, H);
      g.globalAlpha = 1;
      g.strokeStyle = '#2b2f31'; g.lineWidth = 6; g.strokeRect(14, 14, W - 28, H - 28);
      g.fillStyle = '#1d2123'; g.textBaseline = 'middle';
      const lh = (H - 60) / lines.length;
      lines.forEach((ln, i) => {
        const y = 30 + lh * (i + 0.5);
        if (i === 0) { g.font = `700 ${Math.round(lh * 0.62)}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; g.textAlign = 'center'; g.fillText(ln, W / 2, y); }
        else {
          g.font = `600 ${Math.round(lh * 0.5)}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`;
          g.textAlign = 'left'; g.fillText(ln[0], 40, y);
          g.textAlign = 'right'; g.fillText(ln[1], W - 40, y);
          g.fillRect(W * 0.42, y + lh * 0.3, W * 0.5 - 40, 2);
        }
      });
      for (const [x, y] of [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]]) { g.beginPath(); g.arc(x, y, 9, 0, PI * 2); g.fillStyle = '#8d9293'; g.fill(); }
    });
    const m = new THREE.MeshPhysicalMaterial({ map: tex, metalness: 0.8, roughness: 0.38, envMapIntensity: 0.95 });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  }

  // ---------------------------------------------------------------- lantai pelat berlian
  function floorTextures(THREE) {
    const N = 512, cell = 64;
    const hc = document.createElement('canvas'); hc.width = hc.height = N;
    const g = hc.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    const lentil = (x, y, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      const lg = g.createRadialGradient(0, 0, 1, 0, 0, 26);
      lg.addColorStop(0, '#fff'); lg.addColorStop(0.75, '#bbb'); lg.addColorStop(1, '#000');
      g.fillStyle = lg; g.beginPath(); g.ellipse(0, 0, 25, 6.5, 0, 0, PI * 2); g.fill(); g.restore();
    };
    for (let j = -1; j <= N / cell; j++) for (let i = -1; i <= N / cell; i++) lentil(i * cell + cell / 2, j * cell + cell / 2, (i + j) % 2 === 0 ? PI / 4 : -PI / 4);
    const hd = g.getImageData(0, 0, N, N).data;
    const H = (x, y) => hd[((((y + N) % N) * N) + ((x + N) % N)) * 4] / 255;
    const nd = new Uint8Array(N * N * 4), rd = new Uint8Array(N * N * 4);
    const noise = TempaMaterial.noiseTexture(THREE).image.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * 2.2, dy = (H(x, y + 1) - H(x, y - 1)) * 2.2;
      const l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
      nd[i] = (-dx / l * 0.5 + 0.5) * 255; nd[i + 1] = (dy / l * 0.5 + 0.5) * 255; nd[i + 2] = (1 / l * 0.5 + 0.5) * 255; nd[i + 3] = 255;
      const f = noise[(((y >> 1) & 255) * 256 + ((x >> 1) & 255)) * 4 + 1] / 255;
      const r = 0.45 + 0.35 * f - 0.2 * H(x, y);
      rd[i] = rd[i + 1] = rd[i + 2] = Math.max(0, Math.min(255, r * 255)); rd[i + 3] = 255;
    }
    const mk = (d) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
    return { normal: mk(nd), rough: mk(rd) };
  }

  // ---------------------------------------------------------------- paket data dari bake.py
  async function fetchBytes(url, onProgress, guess) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('data ' + url + ' ' + res.status);
    const total = guess || Number(res.headers.get('Content-Length')) || 5e6;
    if (!res.body || !res.body.getReader) { const ab = await res.arrayBuffer(); onProgress(1); return new Uint8Array(ab); }
    const reader = res.body.getReader(), chunks = [];
    let got = 0;
    for (;;) { const r = await reader.read(); if (r.done) break; chunks.push(r.value); got += r.value.length; onProgress(Math.min(got / total, 0.99)); }
    const u8 = new Uint8Array(got); let o = 0;
    for (const c of chunks) { u8.set(c, o); o += c.length; }
    return u8;
  }
  function fromB64(str) {
    if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(str);
    const bin = atob(str), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function loadPack(THREE, url, onProgress, guess) {
    const man = JSON.parse(new TextDecoder().decode(await fetchBytes(url, onProgress, guess)));
    const z = fromB64(man.z);
    let u8;
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'));
      u8 = new Uint8Array(await new Response(ds).arrayBuffer());
    } else {
      throw new Error('Browser ini belum mendukung DecompressionStream');
    }
    if (u8.length !== man.bytes) throw new Error('ukuran paket tidak cocok');
    onProgress(1);
    const buf = u8.buffer;
    const out = { meta: {}, header: man };
    for (const e of man.meshes) {
      const qp = new Uint16Array(buf, e.pos, e.v * 3);
      const pos = new Float32Array(e.v * 3);
      const sp = [e.qmax[0] - e.qmin[0], e.qmax[1] - e.qmin[1], e.qmax[2] - e.qmin[2]];
      for (let i = 0; i < e.v; i++) for (let a = 0; a < 3; a++) pos[i * 3 + a] = e.qmin[a] + (qp[i * 3 + a] / 65535) * sp[a];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf, e.nrm, e.v * 4), 4), 3, 0, true));
      g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(buf, e.aux, e.v * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(e.i32 ? new Uint32Array(buf, e.idx, e.i) : new Uint16Array(buf, e.idx, e.i), 1));
      g.computeBoundingSphere();
      out[e.name] = g;
      out.meta[e.name] = e;
    }
    return out;
  }

  /** GLB dari bake.py --glb lewat GLTFLoader (jalur yang sama dengan runtime produksi r128).
   * Atribut _AUX dibaca GLTFLoader sebagai '_aux'; di sini diganti nama ke 'aux' (atau beri TempaMaterial { aux: '_aux' }). */
  async function loadGlb(THREE, url, onProgress) {
    if (!THREE.GLTFLoader) throw new Error('GLTFLoader belum dimuat');
    const gltf = await new Promise((ok, no) => new THREE.GLTFLoader().load(url, ok, (e) => { if (e.total) onProgress(Math.min(e.loaded / e.total, 0.99)); }, no));
    const ex = (gltf.userData && gltf.userData.tempa) || (gltf.parser && gltf.parser.json.extras && gltf.parser.json.extras.tempa) || {};
    const out = { meta: {}, header: Object.assign({ sumber: 'glb', asset: gltf.asset }, ex) };
    gltf.scenes.forEach((sc) => sc.traverse((o) => {
      if (!o.isMesh || out[o.name]) return;
      const ex = o.userData || {}, g = o.geometry;
      if (g.attributes._aux) { g.setAttribute('aux', g.attributes._aux); g.deleteAttribute('_aux'); }
      if (!g.attributes.aux) throw new Error('GLB tanpa atribut _AUX: ' + o.name);
      out[o.name] = g;
      out.meta[o.name] = { name: o.name, preset: ex.preset, frame: ex.frame || 'world', variant: ex.varian || 'full',
        origin: ex.frame === 'local' ? o.position.toArray() : [0, 0, 0] };
    }));
    onProgress(1);
    return out;
  }

  // ---------------------------------------------------------------- mulai
  async function start(def) {
    const THREE = root.THREE;
    def = Object.assign({ mesh: {}, bagian: {}, urai: {}, labels: [], catatanMode: {}, sembunyiRakitan: [] }, def);
    const wrap = $('#viewer'), canvas = $('#c');
    const base = new URL('.', document.baseURI);
    const P = await (await fetch(new URL('../references/preset-material.json', base))).json();
    const ENV = P.lingkungan;
    const coarse = matchMedia('(pointer:coarse)').matches;
    let quality = new URLSearchParams(location.search).get('kualitas') || (coarse ? 'hemat' : 'tinggi');

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    else renderer.outputEncoding = THREE.sRGBEncoding;
    if ('physicallyCorrectLights' in renderer) renderer.physicallyCorrectLights = true;
    const agx = !!THREE.AgXToneMapping;
    renderer.toneMapping = agx ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = agx ? ENV.eksposur_agx : ENV.eksposur_r128_aces;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.localClippingEnabled = true;

    const scene = new THREE.Scene();
    const C = (c) => TempaMaterial.warna(THREE, c);
    // Kabut dicampur SETELAH tone mapping/encoding: r128 memakai nilai warna apa adanya (sRGB),
    // three baru mengonversi warna kabut ke ruang keluaran sendiri. Jadi warna latar TIDAK dilinierkan.
    const BG = new THREE.Color(ENV.latar);
    scene.fog = new THREE.Fog(BG, ENV.kabut[0], ENV.kabut[1]);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: BG, side: THREE.BackSide, fog: true, depthWrite: false }));
    sky.renderOrder = -1;
    scene.add(sky);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 40);
    const controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 0.35; controls.maxDistance = 4.5;
    controls.maxPolarAngle = PI * 0.53; controls.screenSpacePanning = true;

    // lingkungan kamar mesin untuk pantulan (lampu tabung di plafon)
    {
      const s = new THREE.Scene();
      const room = new THREE.Mesh(new THREE.BoxGeometry(11, 4.6, 11), new THREE.MeshBasicMaterial({ color: C(0x343a40), side: THREE.BackSide }));
      room.position.y = 2.3; s.add(room);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ color: C(0x1b1e21) }));
      fl.rotation.x = -PI / 2; fl.position.y = 0.002; s.add(fl);
      const tube = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.98, 0.95).multiplyScalar(11) });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.1), tube); t.position.set(-2.6 + i * 1.75, 4.25, -2.6 + j * 2.6); s.add(t); }
      const warm = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.78, 0.52).multiplyScalar(1.5) }));
      warm.position.set(-1.2, 1.7, -5.45); s.add(warm);
      const cool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 0.75, 0.9).multiplyScalar(1.2) }));
      cool.position.set(5.45, 1.8, 1.0); cool.rotation.y = -PI / 2; s.add(cool);
      const dark = new THREE.MeshBasicMaterial({ color: C(0x15181a) });
      for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.6, 12), dark); p.position.set(-4.6 + i * 1.5, 2.3, 4.9 - (i % 2) * 0.5); s.add(p); }
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(s, 0.04).texture;
      pm.dispose();
      if ('environmentIntensity' in scene) scene.environmentIntensity = ENV.intensitas_lingkungan; // three baru
    }
    const sun = new THREE.DirectionalLight(C(ENV.matahari.warna), ENV.matahari.intensitas);
    sun.position.set(...ENV.matahari.posisi);
    sun.target.position.set(0.18, 0.3, 0.05);
    scene.add(sun, sun.target);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -1.05, right: 1.05, top: 1.0, bottom: -1.0, near: 0.5, far: 4.5 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3;
    const fill = new THREE.DirectionalLight(C(ENV.isi.warna), ENV.isi.intensitas);
    fill.position.set(...ENV.isi.posisi);
    scene.add(fill);

    // lantai
    let lantai = null;
    {
      const t = floorTextures(THREE);
      [t.normal, t.rough].forEach((x) => x.repeat.set(49, 49));
      const m = new THREE.MeshStandardMaterial({ color: C(0x5e6466), metalness: 0.6, roughness: 1.0, roughnessMap: t.rough, normalMap: t.normal, normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: ENV.intensitas_lingkungan });
      const f = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), m);
      f.rotation.x = -PI / 2; f.position.set(0.15, 0, 0); f.receiveShadow = true; scene.add(f);
      lantai = { mesh: f, tex: t };
      const sh = canvasTex(THREE, 256, 256, (g, W) => {
        const lg = g.createRadialGradient(W / 2, W / 2, 10, W / 2, W / 2, W / 2);
        lg.addColorStop(0, 'rgba(0,0,0,0.55)'); lg.addColorStop(0.55, 'rgba(0,0,0,0.35)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = lg; g.fillRect(0, 0, W, W);
      }, false);
      const cs = new THREE.Mesh(new THREE.PlaneGeometry(def.bayangan ? def.bayangan[0] : 1.25, def.bayangan ? def.bayangan[1] : 0.72), new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false }));
      cs.rotation.x = -PI / 2; cs.position.set(def.bayanganX ?? 0.41, 0.0015, 0); scene.add(cs);
      lantai.kontak = cs;
    }

    // ------------------------------------------------ registri material & objek
    const G = makeGeo(THREE);
    let potong = def.potong || { n: [0, 0, 1], w: 0 };
    const clipPlane = new THREE.Plane(new THREE.Vector3(...potong.n), potong.w);
    const mats = [];
    const matOpts = { zona: P.zona_bawaan, kualitas: quality, env: ENV.intensitas_lingkungan, potong };
    function mat(name, extra) {
      const p = Object.assign({}, P.preset[name], extra || {});
      if (!P.preset[name]) console.warn('Tempa: preset tidak dikenal', name);
      const m = TempaMaterial.create(THREE, p, matOpts);
      mats.push(m);
      return m;
    }
    function clipOf(baseMat) { const m = TempaMaterial.clipped(THREE, baseMat, clipPlane, matOpts); mats.push(m); return m; }

    const groups = {}, rotors = [], pickables = [], full = [], cut = [], hideInCut = [], instSets = [], cutMats = new Set();
    const meshByName = {}, rotorOf = {};
    function grp(name, parent) { if (groups[name]) return groups[name]; const g = new THREE.Group(); g.name = name; (parent || scene).add(g); groups[name] = g; return g; }
    function rotor(parent, origin) { const r = new THREE.Group(); r.position.set(...(origin || [0, 0, 0])); parent.add(r); rotors.push(r); return r; }
    function tag(obj, part) { obj.traverse((o) => { if (o.isMesh) { o.userData.part = part; pickables.push(o); } }); return obj; }
    function mesh(g, m, parent, part, shadow) {
      const o = new THREE.Mesh(g, m);
      o.castShadow = shadow !== false; o.receiveShadow = true;
      parent.add(o);
      if (part) tag(o, part);
      return o;
    }
    function both(fullObj, cutObj) { full.push(fullObj); cut.push(cutObj); cutObj.visible = false; }
    const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _s1 = new THREE.Vector3(1, 1, 1);
    function placeMatrix(p, dir, spin) {
      const d = new THREE.Vector3(...dir).normalize();
      _q.setFromUnitVectors(_up, d);
      _q.multiply(new THREE.Quaternion().setFromAxisAngle(_up, spin || 0));
      return new THREE.Matrix4().compose(new THREE.Vector3(...p), _q, _s1);
    }
    function addInst(parent, geom, m, places, cutAware) {
      const im = new THREE.InstancedMesh(geom, m, places.length);
      const baseM = places.map((pl) => placeMatrix(pl.p, pl.d, pl.spin));
      baseM.forEach((mm, i) => im.setMatrixAt(i, mm));
      im.castShadow = true; im.receiveShadow = true;
      parent.add(im);
      if (cutAware !== false) instSets.push({ im, base: baseM, places });
      return im;
    }
    // n baut pada lingkaran jari-jari r: sumbu 'x' (lingkaran di bidang YZ, pusat c=[x,y,z]) atau 'y'
    function polarPlaces(n, r, phase, axis, c, dir) {
      const out = [];
      for (let k = 0; k < n; k++) {
        const a = phase + (k * 2 * PI) / n;
        if (axis === 'x') out.push({ p: [c[0], c[1] + r * Math.cos(a), c[2] + r * Math.sin(a)], d: dir });
        else out.push({ p: [c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)], d: dir });
      }
      return out;
    }

    // ------------------------------------------------ UI
    const st = { mode: 'rakitan', running: false, speed: 0, spin: 0, quality, explodeT: 0, explodeTarget: 0 };
    const pct = $('#pct');
    $('#judul').textContent = def.judul;
    $('#catatan').textContent = def.catatan || '';

    // ------------------------------------------------ data (fon dulu: pelat nama digambar ke kanvas)
    try {
      if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('600 20px "Barlow Condensed"'), document.fonts.load('500 20px "Barlow"')]), new Promise((r) => setTimeout(r, 1200))]);
    } catch (e) { /* fon opsional, offline pakai fon sistem */ }
    // data relatif terhadap file definisi mesin (TempaLab.daftar mencatatnya), bukan terhadap lab.html
    const dasar = def.__dasar ? new URL(def.__dasar) : base;
    const qs = new URLSearchParams(location.search);
    const versi = qs.get('versi');      // revisi: muat versi lama dari out/riwayat/<versi>/
    const asli = qs.has('asli');        // revisi GLB: tampilkan GLB sumber dengan material aslinya
    const dataUrl = (rel) => {
      const u = new URL(rel, dasar);
      return versi ? new URL('riwayat/' + encodeURIComponent(versi) + '/' + u.pathname.split('/').pop(), new URL('.', u)) : u;
    };
    const packs = {};
    const fromGlb = qs.get('sumber') === 'glb';
    const glbUrl = def.data ? dataUrl(def.data.glb || def.data.penuh.replace(/\.json$/, '.glb')).href : null;
    async function ensurePack(which, onP) {
      if (fromGlb) which = 'glb';
      if (!packs[which]) {
        packs[which] = fromGlb ? await loadGlb(THREE, glbUrl, onP || (() => {}))
          : await loadPack(THREE, dataUrl(which === 'lite' ? def.data.lite : def.data.penuh).href, onP || (() => {}), 0);
      }
      return packs[which];
    }
    function gagalData(nama, e, saran) {
      $('#load').className = 'load err';
      $('#load').textContent = nama + ' belum ada atau gagal dibaca. ' + saran + ' (' + e.message + ')';
      throw e;
    }
    const partMat = {}, imporMats = [], imporHilite = {};
    let pack = { meta: {}, header: {} };
    if (def.impor) {
      // ---- REVISI MODEL YANG SUDAH ADA: GLB hasil realisme_glb.py (atau GLB asli untuk pembanding)
      const url = asli ? new URL(def.impor.asli, dasar).href : dataUrl(def.impor.glb).href;
      let gltf;
      try {
        gltf = await new Promise((ok, no) => new THREE.GLTFLoader().load(url, ok, (e) => { if (e.total) pct.textContent = Math.round((e.loaded / e.total) * 100) + '%'; }, no));
      } catch (e) {
        gagalData(url.split('/').pop(), e, asli ? 'Pastikan GLB sumber bukan pointer Git LFS (git lfs pull).' : 'Jalankan: python3 tempa.py buat ' + def.id);
      }
      const ex = (gltf.userData && gltf.userData.tempa) || {};
      Object.assign(P.preset, ex.preset || {});
      const root = gltf.scene;
      root.updateMatrixWorld(true);
      const b0 = new THREE.Box3().setFromObject(root), c0 = b0.getCenter(new THREE.Vector3());
      root.position.set(-c0.x, -b0.min.y, -c0.z); // berdiri di lantai, pusat di sumbu Y
      scene.add(root);
      root.updateMatrixWorld(true);
      if (!def.potong) {
        const cp = ex.cut_plane || [[0, 0, 1], -c0.z];
        const n = new THREE.Vector3(...cp[0]);
        potong = { n: cp[0], w: cp[1] - n.dot(root.position) };
      }
      clipPlane.set(new THREE.Vector3(...potong.n), potong.w);
      matOpts.potong = potong;
      // rakitan urai = node tingkat atas dikelompokkan menurut nama tanpa nomor urut (EXT-BLOCK-01 -> EXT-BLOCK)
      let top = root;
      while (top.children.length === 1 && top.children[0].children.length) top = top.children[0];
      const kunci = (o) => (o.name || 'bagian').replace(/([._ -]?\d+)+$/, '') || o.name || 'bagian';
      for (const child of top.children.slice()) {
        const k = kunci(child);
        let g = groups[k];
        if (!g) { g = new THREE.Group(); g.name = k; top.add(g); groups[k] = g; }
        g.add(child);
      }
      const box = new THREE.Box3().setFromObject(root), cM = box.getCenter(new THREE.Vector3());
      const R = box.getSize(new THREE.Vector3()).length() / 2;
      def.urai = {};
      for (const [k, g] of Object.entries(groups)) {
        const bg = new THREE.Box3().setFromObject(g);
        if (bg.isEmpty()) continue;
        const cg = bg.getCenter(new THREE.Vector3()), d = cg.clone().sub(cM);
        d.y *= 0.5;
        if (d.length() < 1e-6) d.set(0, 1, 0);
        d.normalize().multiplyScalar(R * 0.45);
        const a = top.worldToLocal(cg.clone()), b = top.worldToLocal(cg.clone().add(d));
        def.urai[k] = [b.x - a.x, b.y - a.y, b.z - a.z];
      }
      const matKey = {};
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        let g = o;
        while (g.parent && g.parent !== top) g = g.parent;
        const part = g.name;
        if (!def.bagian[part]) def.bagian[part] = { n: part, f: 'Rakitan dari model sumber (dikelompokkan menurut nama node).', m: '', e: def.catatan || 'Bentuk dari paket sumber; realisme Tempa adalah estimasi visual.', k: false, _n: 0 };
        def.bagian[part]._n++;
        if (!asli && o.geometry.attributes._aux) {
          const pname = (o.geometry.userData && o.geometry.userData.tempa_preset) || o.userData.preset || 'cat_mesin';
          const key = part + '|' + pname;
          let m = matKey[key];
          if (!m) {
            m = TempaMaterial.create(THREE, Object.assign({}, P.preset[pname] || P.preset.cat_mesin), Object.assign({}, matOpts, { aux: '_aux' }));
            matKey[key] = m; mats.push(m); imporMats.push(m);
            (imporHilite[part] = imporHilite[part] || []).push(m);
            if (!def.bagian[part].m.includes(pname)) def.bagian[part].m += (def.bagian[part].m ? ', ' : 'Preset: ') + pname;
          }
          if (o.material && o.material.map && !m.map) { m.map = o.material.map; m.needsUpdate = true; }
          o.material = m;
        } else if (o.material) {
          o.material.envMapIntensity = ENV.intensitas_lingkungan;
          imporMats.push(o.material);
        }
        tag(o, part);
      });
      for (const b of Object.values(def.bagian)) if (b._n) { b.f = 'Rakitan dari model sumber (' + b._n + ' objek, dikelompokkan menurut nama node).'; delete b._n; }
    } else {
      try {
        pack = await ensurePack(quality === 'tinggi' ? 'penuh' : 'lite', (f) => { pct.textContent = Math.round(f * 100) + '%'; });
      } catch (e) {
        gagalData('Paket ' + dataUrl(def.data.penuh).pathname.split('/').pop() + (versi ? ' versi ' + versi : ''), e, 'Buat dulu lewat panel Tempa atau: python3 tempa.py buat ' + def.id);
      }
    }

    // preset yang ikut dibake (termasuk PRESET_TAMBAHAN mesin) menimpa preset bersama
    Object.assign(P.preset, pack.header.preset || {});

    // mesh SDF: satu material per bagian (sorotan terpisah); varian _cut berbagi material bagian induk
    for (const name of Object.keys(pack.meta)) {
      const meta = pack.meta[name];
      const baseName = name.replace(/_cut$/, '');
      if (!partMat[baseName]) partMat[baseName] = mat(meta.preset);
      if (meta.variant === 'cut') cutMats.add(partMat[baseName]);
    }
    for (const name of Object.keys(pack.meta)) {
      if (name.endsWith('_cut')) continue;
      const meta = pack.meta[name];
      const info = def.mesh[name] || {};
      const parent = info.grup ? (groups[info.grup] || grp(info.grup)) : scene;
      const holder = meta.frame === 'local' ? (rotorOf[name] = rotor(parent, meta.origin)) : parent;
      const fm = mesh(pack[name], partMat[name], holder, info.bagian || name);
      meshByName[name] = [fm];
      if (pack[name + '_cut']) {
        const cm = mesh(pack[name + '_cut'], partMat[name], holder, info.bagian || name);
        meshByName[name + '_cut'] = [cm];
        both(fm, cm);
      } else if (info.sembunyiPotong) hideInCut.push(fm);
    }

    const ctx = { THREE, PI, scene, camera, renderer, G, mat, clipOf, grp, groups, rotor, rotors, tag, mesh, both, hideInCut,
      addInst, polarPlaces, placeMatrix, canvasTex: (w, h, d, s) => canvasTex(THREE, w, h, d, s), nameplate: (l, w, h) => nameplate(THREE, l, w, h),
      partMat, rotorOf, st, clipPlane, warna: C, aktif: wake, bayanganUlang: shadowDirty };
    const extra = def.build ? def.build(ctx) || {} : {};
    const HILITE = Object.assign({}, imporHilite, extra.hilite || {});
    for (const [name, m] of Object.entries(partMat)) {
      const part = (def.mesh[name] && def.mesh[name].bagian) || name;
      (HILITE[part] = HILITE[part] || []).includes(m) || HILITE[part].push(m);
    }

    // ------------------------------------------------ ukuran adegan (pompa 1 m sampai mesin induk beberapa meter)
    const kotak = new THREE.Box3();
    pickables.forEach((o) => { if (o.visible) kotak.expandByObject(o); });
    const pusat = kotak.getCenter(new THREE.Vector3()), ukuran = kotak.getSize(new THREE.Vector3());
    const jari = ukuran.length() / 2;
    function viewsOtomatis() {
      const D = (jari / Math.tan((30 * PI) / 360)) * 1.02, t = [pusat.x, pusat.y, pusat.z];
      const V = (x, y, z, k) => { const d = new THREE.Vector3(x, y, z).normalize().multiplyScalar(D * k); return { p: [pusat.x + d.x, pusat.y + d.y, pusat.z + d.z], t }; };
      return { rakitan: V(-0.45, 0.42, -0.79, 0.95), urai: Object.assign(V(-0.4, 0.55, -0.8, 1.35), { fit: 1.15 }), potongan: V(-0.25, 0.3, -0.92, 0.95) };
    }
    const VIEWS = def.views || viewsOtomatis();
    {
      const k = Math.max(1, jari / 1.0);
      if (k > 1.001 && (def.impor || !def.views)) { // mesin dengan views manual (mis. contoh pompa) tidak diubah
        const dv = new THREE.Vector3(...VIEWS.rakitan.p).distanceTo(new THREE.Vector3(...VIEWS.rakitan.t));
        scene.fog.near = Math.max(2.6, dv + 0.6 * jari);
        scene.fog.far = scene.fog.near + 3.6 * k;
        camera.far = 40 * k; camera.updateProjectionMatrix();
        controls.minDistance = 0.35 * k; controls.maxDistance = Math.max(4.5, dv * 2.4);
        sky.scale.setScalar(k);
        lantai.mesh.scale.setScalar(k);
        [lantai.tex.normal, lantai.tex.rough].forEach((x) => x.repeat.set(49 * k, 49 * k));
        sun.position.set(...ENV.matahari.posisi).multiplyScalar(k).add(pusat);
        const r = jari * 1.15;
        Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.2 * k, far: 6 * k + 2 * jari });
        sun.shadow.camera.updateProjectionMatrix();
        sun.shadow.normalBias = 0.012 * k;
      }
      if (def.impor) {
        sun.target.position.copy(pusat);
        lantai.mesh.position.set(pusat.x, 0, pusat.z);
        lantai.kontak.scale.set((ukuran.x * 1.12) / lantai.kontak.geometry.parameters.width, (ukuran.z * 1.5) / lantai.kontak.geometry.parameters.height, 1);
        lantai.kontak.position.set(pusat.x, 0.0015, pusat.z);
      }
    }

    // ------------------------------------------------ mode
    let camTween = null;
    function fitView(v) {
      const a = camera.aspect || 1.5;
      const k = (a < 1.4 ? Math.min(2.2, Math.pow(1.4 / a, 0.8)) : 1) * (a < 1 ? v.fit || 1 : 1);
      const t = new THREE.Vector3(...v.t), p = new THREE.Vector3(...v.p);
      return { p: t.clone().add(p.sub(t).multiplyScalar(k)), t };
    }
    function shadowDirty() { renderer.shadowMap.needsUpdate = true; wake(); }
    function applyCut(on) {
      shadowDirty();
      cutMats.forEach((m) => TempaMaterial.setCut(m, on));
      imporMats.forEach((m) => {   // model impor: potong dengan bidang klip (tanpa muka tutup)
        const want = on ? THREE.DoubleSide : THREE.FrontSide;
        if (m.side !== want || !!(m.clippingPlanes && m.clippingPlanes.length) !== on) {
          m.clippingPlanes = on ? [clipPlane] : []; m.clipShadows = on; m.side = want; m.needsUpdate = true;
        }
      });
      full.forEach((o) => { o.visible = !on; });
      cut.forEach((o) => { o.visible = on; });
      hideInCut.forEach((o) => { if (o) o.visible = !on; });
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      for (const s of instSets) {
        s.base.forEach((mm, i) => {
          const p = s.places[i].p;
          const d = potong.n[0] * p[0] + potong.n[1] * p[1] + potong.n[2] * p[2] + potong.w;
          s.im.setMatrixAt(i, on && d < -0.004 ? zero : mm);
        });
        s.im.instanceMatrix.needsUpdate = true;
      }
    }
    function setMode(m, fromUser) {
      st.mode = m;
      document.querySelectorAll('.modes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
      applyCut(m === 'potongan' || m === 'animasi');
      st.explodeTarget = m === 'urai' ? 1 : 0;
      st.running = m === 'animasi';
      if (m !== 'rakitan') def.sembunyiRakitan.forEach((n) => { if (groups[n]) groups[n].visible = true; });
      if (extra.onMode) extra.onMode(m);
      try { history.replaceState(null, '', location.pathname + location.search + '#' + m); } catch (e) { /* sandbox */ }
      $('#modeNote').textContent = def.catatanMode[m] || '';
      const v = fitView(VIEWS[m === 'animasi' ? 'potongan' : m]);
      if (fromUser !== false) camTween = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: v.p, t1: v.t };
      labelsOn = m === 'urai';
      $('#labels').hidden = !labelsOn;
      wake();
    }

    // ------------------------------------------------ label (mode urai)
    let labelsOn = false;
    const labelEls = [];
    for (const L of def.labels) {
      const b = document.createElement('button');
      b.className = 'tag' + (L.bawah ? ' below' : ''); b.type = 'button'; b.textContent = L.teks;
      if (L.minor) b.dataset.minor = '1';
      b.addEventListener('click', (e) => { e.stopPropagation(); select(L.bagian); });
      $('#labels').appendChild(b); labelEls.push(b);
    }
    const _p = new THREE.Vector3();
    function updateLabels() {
      if (!labelsOn) return;
      const w = wrap.clientWidth, h = wrap.clientHeight;
      def.labels.forEach((L, i) => {
        const g = groups[L.grup];
        _p.set(...L.pos); if (g) _p.add(g.position);
        _p.project(camera);
        const el = labelEls[i];
        const vis = _p.z < 1 && Math.abs(_p.x) < 1.05 && Math.abs(_p.y) < 1.05 && !(w < 520 && el.dataset.minor);
        el.style.display = vis ? '' : 'none';
        el.style.transform = `translate(${((_p.x + 1) / 2) * w}px, ${((1 - _p.y) / 2) * h}px) translate(-50%, ${L.bawah ? '9px' : 'calc(-100% - 9px)'})`;
      });
    }

    // ------------------------------------------------ pilih komponen
    let selected = null;
    function select(part) {
      if (selected) (HILITE[selected] || []).forEach((m) => TempaMaterial.setHighlight(m, 0, 0, 0));
      selected = part;
      const P2 = part && def.bagian[part];
      $('#info').hidden = !P2;
      if (P2) {
        $('#iName').textContent = P2.n; $('#iFunc').textContent = P2.f; $('#iMat').textContent = P2.m; $('#iEv').textContent = P2.e;
        $('#iBadge').textContent = P2.k ? 'Ada data katalog' : 'Estimasi'; $('#iBadge').className = 'badge ' + (P2.k ? 'k' : 'e');
      }
      document.querySelectorAll('#plist button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.part === part)));
      wake();
    }
    // daftar komponen (cara memilih tanpa mengetuk model)
    const plist = $('#plist'), pbtn = $('#pbtn');
    if (plist && pbtn) {
      for (const [k, P2] of Object.entries(def.bagian)) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = P2.n; b.dataset.part = k;
        b.addEventListener('click', () => select(k));
        plist.appendChild(b);
      }
      pbtn.addEventListener('click', () => { const open = plist.hidden; plist.hidden = !open; pbtn.setAttribute('aria-expanded', String(open)); });
    }
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let downAt = null;
    canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY, performance.now()]; });
    canvas.addEventListener('pointerup', (e) => {
      if (!downAt) return;
      const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]), dt = performance.now() - downAt[2];
      downAt = null;
      if (moved > 6 || dt > 450) return;
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const vis = pickables.filter((o) => { let v = o.visible; o.traverseAncestors((a) => { if (!a.visible) v = false; }); return v; });
      const isCut = st.mode === 'potongan' || st.mode === 'animasi';
      const hit = ray.intersectObjects(vis, false).find((h) => {
        const cp = h.object.material.clippingPlanes;
        return !(cp && cp.length && isCut && clipPlane.distanceToPoint(h.point) < -0.001);
      });
      select(hit ? hit.object.userData.part : null);
    });
    $('#iClose').addEventListener('click', () => select(null));

    // ------------------------------------------------ kualitas & resolusi
    let needs = 3;
    function wake() { needs = Math.max(needs, 2); }
    controls.addEventListener('change', wake);
    // THREE.Timer (three baru) bila ada; r128 memakai Clock
    const timer = THREE.Timer ? new THREE.Timer() : null, clock = timer ? null : new THREE.Clock();
    const DPRMAX = window.devicePixelRatio || 1;
    let curDPR = 0, motionScale = 1, ema = 1 / 60, govAt = 0, lastMove = 0, dragging = false;
    const snapD = (x) => Math.round(x * 20) / 20;
    const dprStatic = () => snapD(Math.min(DPRMAX, st.quality === 'tinggi' ? 2 : 1.5));
    const dprMotion = () => snapD(Math.max(0.5, Math.min(DPRMAX, st.quality === 'tinggi' ? 1.25 : 1.0) * motionScale));
    function setDPR(x) { if (x === curDPR) return; curDPR = x; renderer.setPixelRatio(x); renderer.setSize(wrap.clientWidth, wrap.clientHeight, false); }
    controls.addEventListener('start', () => { dragging = true; wake(); });
    controls.addEventListener('end', () => { dragging = false; });
    function resize() {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      renderer.setPixelRatio(curDPR || dprStatic());
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.fov = w < 520 ? 34 : 30; camera.updateProjectionMatrix();
      wake();
    }
    function applyQuality() {
      const sz = st.quality === 'tinggi' ? 2048 : 1024;
      if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
      mats.forEach((m) => TempaMaterial.setQuality(m, st.quality));
      $('#qbtn').textContent = st.quality === 'tinggi' ? 'Kualitas: tinggi' : 'Kualitas: hemat';
      motionScale = 1; curDPR = 0; setDPR(dprStatic()); resize(); shadowDirty();
    }
    function usePack(p) {
      for (const [name, arr] of Object.entries(meshByName)) if (p[name]) arr.forEach((o) => { o.geometry = p[name]; });
      shadowDirty();
    }
    $('#qbtn').addEventListener('click', async () => {
      st.quality = st.quality === 'tinggi' ? 'hemat' : 'tinggi';
      applyQuality();
      if (!def.impor) try { usePack(await ensurePack(st.quality === 'tinggi' ? 'penuh' : 'lite')); } catch (e) { /* tetap paket lama */ }
    });
    document.querySelectorAll('.modes button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    $('#reset').addEventListener('click', () => setMode(st.mode));
    window.addEventListener('keydown', (e) => { const k = { 1: 'rakitan', 2: 'urai', 3: 'potongan', 4: 'animasi' }[e.key]; if (k) setMode(k); });
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if ((VIEWS[h] || h === 'animasi') && h !== st.mode) setMode(h); });
    new ResizeObserver(resize).observe(wrap);

    // ------------------------------------------------ loop
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    let frames = 0, fpsT = performance.now();
    function frame(ts) {
      requestAnimationFrame(frame);
      if (timer) timer.update(ts);
      const rawDt = timer ? timer.getDelta() : clock.getDelta(), dt = Math.min(rawDt, 0.05);
      const t = timer ? timer.getElapsed() : clock.elapsedTime, now = performance.now();
      let active = false;
      if (camTween) {
        camTween.t = Math.min(1, camTween.t + dt / 0.9);
        const k = ease(camTween.t);
        camera.position.lerpVectors(camTween.p0, camTween.p1, k);
        controls.target.lerpVectors(camTween.t0, camTween.t1, k);
        if (camTween.t >= 1) camTween = null;
        active = true;
      }
      if (Math.abs(st.explodeT - st.explodeTarget) > 1e-4) {
        st.explodeT += Math.sign(st.explodeTarget - st.explodeT) * Math.min(Math.abs(st.explodeTarget - st.explodeT), dt / 0.85);
        const k = ease(st.explodeT);
        for (const [n, off] of Object.entries(def.urai)) if (groups[n]) groups[n].position.set(off[0] * k, off[1] * k, off[2] * k);
        active = true; shadowDirty();
      } else if (st.mode === 'rakitan') {
        // bagian yang tertutup rapat di posisi rakit (mis. impeller) tidak perlu digambar
        let hid = false;
        def.sembunyiRakitan.forEach((n) => { if (groups[n] && groups[n].visible) { groups[n].visible = false; hid = true; } });
        if (hid) shadowDirty();
      }
      const target = st.running ? 2 * PI * (def.putaranVisual || 0.9) : 0;
      st.speed += (target - st.speed) * Math.min(1, dt * 2.2);
      if (st.speed > 0.002) { st.spin += st.speed * dt; rotors.forEach((r) => { r.rotation.x = (def.arahPutar || -1) * st.spin; }); active = true; }
      if (extra.tick && extra.tick(dt, t, st)) active = true;
      if (selected) {
        const c = 0.05 + 0.07 * (0.5 + 0.5 * Math.sin(t * 4.2));
        (HILITE[selected] || []).forEach((m) => TempaMaterial.setHighlight(m, c, c * 0.8, c * 0.15));
        active = true;
      }
      const moved = controls.update();
      const moving = active || moved || dragging;
      if (moving) {
        if (now - lastMove < 200) ema = ema * 0.88 + Math.min(rawDt, 0.25) * 0.12;
        lastMove = now;
        if (now > govAt) { govAt = now + 350; if (ema > 1 / 28) motionScale = Math.max(0.45, motionScale * 0.82); else if (ema < 1 / 52) motionScale = Math.min(1, motionScale * 1.06); }
        setDPR(dprMotion());
      } else if (curDPR !== dprStatic() && now - lastMove > 220) { setDPR(dprStatic()); needs = Math.max(needs, 1); }
      if (moving || needs > 0) {
        renderer.render(scene, camera);
        frames++;
        updateLabels();
        needs = Math.max(0, needs - 1);
      }
      if (now - fpsT > 1000) { root.__fps = (frames * 1000) / (now - fpsT); frames = 0; fpsT = now; }
    }

    applyQuality();
    resize();
    const h0 = location.hash.slice(1);
    const m0 = VIEWS[h0] || h0 === 'animasi' ? h0 : 'rakitan';
    setMode(m0, false);
    { const v = fitView(VIEWS[m0 === 'animasi' ? 'potongan' : m0]); camera.position.copy(v.p); controls.target.copy(v.t); }
    renderer.compile(scene, camera);
    $('#load').hidden = true;
    wrap.classList.add('ready');
    shadowDirty();
    if (st.quality !== 'tinggi' && !def.impor) ensurePack('penuh').catch(() => {});
    let gpu = null;
    try { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { /* tidak tersedia */ }
    // API untuk QA otomatis (tempa.py cek) dan agen lain
    root.__tempa = {
      siap: true, mode: (m) => setMode(m), pilih: (p) => select(p),
      view: (p, t, fit) => {
        camTween = null;
        const v = fit ? fitView({ p, t }) : { p: new THREE.Vector3(...p), t: new THREE.Vector3(...t) };
        camera.position.copy(v.p); controls.target.copy(v.t); wake();
      },
      tenang: () => !camTween && Math.abs(st.explodeT - st.explodeTarget) < 1e-4 && !st.running && needs === 0 &&
        curDPR === dprStatic() && performance.now() - lastMove > 250,
      sudut: () => def.sudutQA || null,
      sudutBawaan: () => {
        const box = new THREE.Box3();
        pickables.forEach((o) => { if (o.visible) box.expandByObject(o); });
        const c = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() / 2;
        const D = (R / Math.tan((camera.fov * PI) / 360)) * 1.05, t = [c.x, c.y, c.z];
        const P = (x, y, z) => ({ p: [c.x + x * D, c.y + y * D, c.z + z * D], t });
        return { depan: P(-1, 0.12, 0), belakang: P(1, 0.12, 0), kiri: P(0, 0.12, -1), kanan: P(0, 0.12, 1), atas: P(0, 1, -0.001), tigaperempat: P(-0.45, 0.45, -0.77) };
      },
      info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, dpr: renderer.getPixelRatio(), q: st.quality, three: THREE.REVISION, gpu,
        sumber: def.impor ? (asli ? 'glb asli' : 'glb impor + Tempa') : fromGlb ? 'glb' : 'paket', versi: versi || 'terbaru' }),
    };
    frame();
  }

  /** Definisi lab untuk revisi model yang sudah ada (<id>.impor.json dari tempa.py impor). */
  function defImpor(j, url) {
    return {
      id: j.id, judul: j.judul || j.id, catatan: j.catatan || 'Revisi model yang sudah ada: bentuk dari sumber, realisme dari Tempa.',
      impor: { glb: 'out/' + j.id + '.glb', asli: j.sumber }, potong: j.potong && j.potong.w != null ? j.potong : null,
      views: j.views || null, sudutQA: j.sudutQA || null, __dasar: new URL('.', url).href,
      catatanMode: {
        rakitan: 'Model sumber dengan realisme Tempa (bayangan celah, kotoran, variasi cat). Bentuk tidak diubah.',
        urai: 'Rakitan dikelompokkan menurut nama node dan ditarik menjauhi pusat.',
        potongan: 'Bidang potong melalui pusat model (tanpa muka tutup merah pada model impor).',
        animasi: 'Model impor belum punya data gerak di lab.',
      },
    };
  }

  const mesin = {};
  function daftar(def) {
    const cs = typeof document !== 'undefined' && document.currentScript;
    if (cs && cs.src && !def.__dasar) def.__dasar = new URL('.', cs.src).href;
    mesin[def.id] = def;
    TempaLab.terakhir = def;
  }
  root.TempaLab = { start, loadPack, loadGlb, makeGeo, daftar, defImpor, mesin };
})(typeof window !== 'undefined' ? window : globalThis);
