/* Shared geometry helpers and decoder extracted from Tempa's original lab.
 * Reconstruction uses the exact SDF pack + canonical per-machine detail builder.
 * No lab UI, extra rendering loop, or alternate website. */
(function(root){
 'use strict';
 const PI=Math.PI;
 const TempaMaterial=root.TempaMaterial;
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


  function fromB64(str) {
    if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(str);
    const bin = atob(str), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function decodePack(THREE, man, onProgress=()=>{}) {
    if(!man||man.id!=='shinko_gj_80_25'&&typeof man.id!=='string'||!Array.isArray(man.meshes)||man.meshes.length>1000||!Number.isSafeInteger(man.bytes)||man.bytes<=0||man.bytes>64*1024*1024||typeof man.z!=='string'||man.z.length>24*1024*1024)throw Error('Paket Tempa tidak valid');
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
      if(!/^[a-zA-Z0-9_-]+$/.test(e.name)||Object.hasOwn(out,e.name)||!Number.isSafeInteger(e.v)||e.v<=0||!Number.isSafeInteger(e.i)||e.i<=0||e.i%3||![e.qmin,e.qmax,e.origin].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)))throw Error('Metadata mesh Tempa tidak valid');
      for(const [key,bytes] of [['pos',e.v*6],['nrm',e.v*4],['aux',e.v*4],['idx',e.i*(e.i32?4:2)]])if(!Number.isSafeInteger(e[key])||e[key]<0||e[key]%4||e[key]+bytes>buf.byteLength)throw Error('Rentang mesh Tempa tidak valid');
      const qp = new Uint16Array(buf, e.pos, e.v * 3);
      const pos = new Float32Array(e.v * 3);
      const sp = [e.qmax[0] - e.qmin[0], e.qmax[1] - e.qmin[1], e.qmax[2] - e.qmin[2]];
      for (let i = 0; i < e.v; i++) for (let a = 0; a < 3; a++) pos[i * 3 + a] = e.qmin[a] + (qp[i * 3 + a] / 65535) * sp[a];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf, e.nrm, e.v * 4), 4), 3, 0, true));
      g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(buf, e.aux, e.v * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(e.i32 ? new Uint32Array(buf, e.idx, e.i) : new Uint16Array(buf, e.idx, e.i), 1));
      const ix=g.index.array;for(let i=0;i<ix.length;i++)if(ix[i]>=e.v)throw Error('Indeks mesh di luar vertex');
      g.computeBoundingSphere();
      out[e.name] = g;
      out.meta[e.name] = e;
    }
    return out;
  }


 function buildReconstruction(THREE,modelRoot,def,pack,presets,ENV,quality,camera,renderer){
    const scene=modelRoot,C=c=>TempaMaterial.warna(THREE,c),P={preset:{...presets,...pack.header.preset},zona_bawaan:{raw:'#4f4c48',mach:'#aeb2b5',cut:'#b32a20'}};
    const st={mode:'rakitan',running:false,speed:0,spin:0,quality,explodeT:0,explodeTarget:0};
    const wake=()=>{},shadowDirty=()=>{renderer.shadowMap.needsUpdate=true;};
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


    const partMat={};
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
      partMat, rotorOf, st, clipPlane, warna: C, aktif: wake, bayanganUlang: shadowDirty, visualOnly: true };
    const extra = def.build ? def.build(ctx) || {} : {};

    function applyCut(on) {
      shadowDirty();
      cutMats.forEach((m) => TempaMaterial.setCut(m, on));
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

    const coreBounds=new THREE.Box3();
    modelRoot.updateMatrixWorld(true);
    for(const [name,objects] of Object.entries(meshByName))if(!name.endsWith('_cut'))for(const o of objects)coreBounds.expandByObject(o);
    function setMode(mode,spread=1){
      const fraction=Math.max(0,Math.min(1,Number.isFinite(spread)?spread:1));
      if(!['rakitan','urai','potongan'].includes(mode))throw Error('Mode tidak valid');
      st.mode=mode;applyCut(mode==='potongan');
      for(const [name,g] of Object.entries(groups)){const d=def.urai[name]||[0,0,0];g.position.set(...(mode==='urai'?d.map(v=>v*fraction):[0,0,0]));g.visible=mode!=='rakitan'||!def.sembunyiRakitan.includes(name);}
      modelRoot.updateMatrixWorld(true);shadowDirty();
    }
    setMode('rakitan');
    return {groups,rotors,pickables,partMat,coreBounds,setMode,st,materials:mats,meshByName,extra};
 }
 const machines={};
 function daftar(def){if(!def?.id||machines[def.id])throw Error('Definisi Tempa duplikat/tidak valid');machines[def.id]=def;}
 root.TempaModel={makeGeo,canvasTex,nameplate,decodePack,buildReconstruction,machines,daftar};
 if(!root.TempaLab)root.TempaLab={daftar};
})(typeof window!=='undefined'?window:globalThis);
