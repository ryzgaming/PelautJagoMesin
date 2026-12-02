/* Tempa · material realistis mesin untuk three.js (r128 milik repo sampai versi terbaru).
 *
 * TempaMaterial.create(THREE, preset, { zona, aux, kualitas }) -> MeshPhysicalMaterial yang ditambal:
 *   - atribut vertex `aux` (Uint8 x4, ternormalisasi): [AO, besi cor kasar, muka mesin, potong]
 *     dari bake.py. GLB memberi nama `_aux` (GLTFLoader menurunkan huruf) -> berikan { aux: '_aux' }.
 *   - AO menggelapkan cahaya tidak langsung + pantulan (specular occlusion) dan jadi kotoran/oli di celah.
 *   - zona: cat (bawaan), besi cor kasar (rongga basah), logam mesin (flens/dudukan), muka potong merah.
 *   - tekstur noise triplanar tanpa UV: bintik cat, kekasaran bervariasi, bump halus.
 *   - muka potong dideteksi di shader dari bidang potong (lebih tajam dari interpolasi vertex).
 * Semua geometri yang memakai material ini WAJIB punya atribut aux; pakai TempaMaterial.withAux().
 */
(function (root) {
  'use strict';

  let NOISE = null;
  function hash(x, y, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(u, v, P, seed) {
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const X0 = ((x0 % P) + P) % P, Y0 = ((y0 % P) + P) % P, X1 = (X0 + 1) % P, Y1 = (Y0 + 1) % P;
    const a = hash(X0, Y0, seed), b = hash(X1, Y0, seed), c = hash(X0, Y1, seed), d = hash(X1, Y1, seed);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  function fbm(x, y, N, P, oct, seed) {
    let s = 0, amp = 0.5, norm = 0, p = P;
    for (let o = 0; o < oct; o++) { s += amp * vnoise((x / N) * p, (y / N) * p, p, seed + o * 17); norm += amp; amp *= 0.5; p *= 2; }
    return s / norm;
  }
  /** Tekstur noise RGBA 256² yang berulang: R halus (bump), G sedang (kekasaran), B bercak (kotoran). */
  function noiseTexture(THREE) {
    if (NOISE) return NOISE;
    const N = 256, data = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      data[i] = 255 * fbm(x, y, N, 32, 3, 1);
      data[i + 1] = 255 * fbm(x, y, N, 8, 4, 7);
      data[i + 2] = 255 * Math.min(1, Math.max(0, (fbm(x, y, N, 4, 4, 13) - 0.3) * 1.8));
      data[i + 3] = 255;
    }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    NOISE = t;
    return t;
  }

  /** Tambahkan atribut aux konstan (AO tetap, zona cat) pada geometri buatan viewer. */
  function withAux(THREE, g, ao) {
    const n = g.attributes.position.count;
    const a = new Uint8Array(n * 4);
    const v = Math.round((ao === undefined ? 1 : ao) * 255);
    for (let i = 0; i < n; i++) a[i * 4] = v;
    g.setAttribute('aux', new THREE.BufferAttribute(a, 4, true));
    return g;
  }

  function hex(c, fallback) {
    if (typeof c === 'number') return c;
    if (typeof c === 'string') return parseInt(c.replace('#', ''), 16);
    return fallback;
  }

  /** Warna hex sRGB -> THREE.Color di ruang kerja linear, sama di r128 dan three baru.
   * three >= r152 mengonversi hex otomatis (ColorManagement); r128 tidak, jadi dikonversi di sini.
   * Tanpa ini cat yang sama tampak jauh lebih pucat di r128. */
  function warna(THREE, c, fallback) {
    const col = new THREE.Color(hex(c, fallback === undefined ? 0xffffff : fallback));
    const cm = THREE.ColorManagement;
    const managed = !!cm && (cm.enabled === true || cm.legacyMode === false);
    if (!managed && col.convertSRGBToLinear) col.convertSRGBToLinear();
    return col;
  }

  // Nama variabel shader berbeda antara r128 (GeometricContext) dan three.js baru.
  function dialect(THREE) {
    const C = THREE.ShaderChunk;
    const ao = C.aomap_fragment || '';
    const lp = C.lights_physical_fragment || '';
    const legacyGeo = ao.indexOf('geometry.normal') >= 0;
    return {
      geoN: legacyGeo ? 'geometry.normal' : 'geometryNormal',
      geoV: legacyGeo ? 'geometry.viewDir' : 'geometryViewDir',
      rough: ao.indexOf('specularRoughness') >= 0 ? 'material.specularRoughness' : 'material.roughness',
      // r128: "#ifdef CLEARCOAT" (USE_CLEARCOATMAP juga ada, jadi cocokkan baris ifdef-nya persis)
      ccDef: /#ifdef\s+USE_CLEARCOAT\s/.test(lp) ? 'USE_CLEARCOAT' : 'CLEARCOAT',
      ccIndirect: ao.indexOf('clearcoatSpecularIndirect') >= 0,
    };
  }

  /**
   * @param THREE    namespace three.js
   * @param p        preset dari references/preset-material.json (warna, rough, metal, cc, ccr, grime, bump,
   *                 mottle, rvar, spangle, raw, mach, cut, env)
   * @param opt      { zona: {raw, mach, cut}, aux: 'aux'|'_aux', kualitas: 'tinggi'|'hemat', side, env,
   *                   potong: { n: [0,0,1], w: 0 } }  (bidang potong frame objek; sisi n·p+w >= 0 dipertahankan)
   */
  function create(THREE, p, opt) {
    p = p || {};
    opt = opt || {};
    const D = dialect(THREE);
    const z = opt.zona || {};
    const auxName = opt.aux || 'aux';
    const m = new THREE.MeshPhysicalMaterial({
      color: warna(THREE, p.warna, 0x9cb0a6), roughness: p.rough ?? 0.42, metalness: p.metal ?? 0,
      clearcoat: opt.kualitas === 'hemat' ? 0 : (p.cc ?? 0), clearcoatRoughness: p.ccr ?? 0.3,
      side: opt.side ?? THREE.FrontSide, envMapIntensity: opt.env ?? p.env ?? 1.0,
    });
    const cutN = (opt.potong && opt.potong.n) || [0, 0, 1];
    const u = {
      uNoise: { value: noiseTexture(THREE) },
      uRaw: { value: warna(THREE, p.raw || z.raw, 0x4f4c48) },
      uMach: { value: warna(THREE, p.mach || z.mach, 0xaeb2b5) },
      uCut: { value: warna(THREE, p.cut || z.cut, 0xb32a20) },
      uGrime: { value: p.grime ?? 0.55 }, uBump: { value: p.bump ?? 1.0 }, uMottle: { value: p.mottle ?? 0.07 },
      uHi: { value: new THREE.Color(0, 0, 0) }, uSpangle: { value: p.spangle ?? 0.0 }, uRVar: { value: p.rvar ?? 0.3 },
      uCutOn: { value: 0 }, uCutN: { value: new THREE.Vector3(cutN[0], cutN[1], cutN[2]) },
      uCutW: { value: (opt.potong && opt.potong.w) || 0 },
    };
    m.userData.tempa = { u: u, preset: p, cc: p.cc ?? 0 };
    m.extensions = { derivatives: true }; // WebGL1: dFdx untuk bump; WebGL2 mengabaikannya
    if (opt.kualitas === 'hemat') m.defines = Object.assign(m.defines || {}, { LOWQ: '' });
    m.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, m.userData.tempa.u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 ' + auxName + ';\nvarying vec4 vAux;\nvarying vec3 vOP;\nvarying vec3 vON;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux = ' + auxName + '; vOP = position; vON = normal;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform sampler2D uNoise; uniform vec3 uRaw; uniform vec3 uMach; uniform vec3 uCut;
uniform float uGrime; uniform float uBump; uniform float uMottle; uniform vec3 uHi; uniform float uSpangle;
uniform float uRVar; uniform float uCutOn; uniform vec3 uCutN; uniform float uCutW;
varying vec4 vAux; varying vec3 vOP; varying vec3 vON;
vec4 triS(vec3 p, vec3 n, float sc){ vec3 w = pow(abs(normalize(n)), vec3(4.0)); w /= (w.x+w.y+w.z+1e-5);
  return texture2D(uNoise, p.yz*sc)*w.x + texture2D(uNoise, p.zx*sc)*w.y + texture2D(uNoise, p.xy*sc)*w.z; }
vec3 tempaBump(vec3 sp, vec3 sn, vec2 dH, float fd){
  vec3 sx = normalize(dFdx(sp)); vec3 sy = normalize(dFdy(sp));
  vec3 R1 = cross(sy, sn); vec3 R2 = cross(sn, sx); float det = dot(sx, R1)*fd;
  vec3 gr = sign(det)*(dH.x*R1 + dH.y*R2); return normalize(abs(det)*sn - gr); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef LOWQ
vec4 nzL = triS(vOP, vON, 2.4); vec4 nzF = nzL;
#else
vec4 nzF = triS(vOP, vON, 14.0); vec4 nzL = triS(vOP, vON, 2.4);
#endif
float cutD = dot(uCutN, vOP) + uCutW;
float wCut = uCutOn*(1.0-step(0.0016, abs(cutD)))*smoothstep(0.72, 0.92, dot(normalize(vON), -uCutN));
float wMach = vAux.z*(1.0-wCut); float wRaw = max(vAux.y*(1.0-wCut-wMach), 0.0);
float wPaint = max(1.0 - wCut - wMach - wRaw, 0.0);
float aoV = vAux.x;
float grime = smoothstep(0.12, 0.75, 1.0-aoV)*(0.35+0.9*nzL.b)*uGrime;
vec3 pc = diffuseColor.rgb*(1.0 + uMottle*(nzL.g-0.5)*2.0);
pc = mix(pc, pc*vec3(0.46,0.42,0.35), grime);
pc *= mix(1.0, 0.72+0.56*nzF.g, uSpangle);
vec3 rc = uRaw*(0.7+0.6*nzF.g)*(0.85+0.3*nzL.b);
vec3 mc = uMach*(0.92+0.16*nzF.b);
diffuseColor.rgb = pc*wPaint + rc*wRaw + mc*wMach + uCut*(0.9+0.2*nzF.g)*wCut;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor*(1.0+uRVar*(nzL.g-0.5)*2.0) + grime*0.22, 0.05, 1.0)*wPaint + (0.74+0.16*nzF.r)*wRaw + (0.24+0.12*nzF.g)*wMach + 0.52*wCut;`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = metalnessFactor*wPaint + 0.35*wRaw + 1.0*wMach;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifndef LOWQ
{ float hb = nzF.r*(wPaint + 1.5*wRaw + 0.1*wMach + 0.25*wCut);
  vec2 dH = vec2(dFdx(hb), dFdy(hb))*uBump; normal = tempaBump(-vViewPosition, normal, dH, faceDirection); }
#endif`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uHi;')
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef ${D.ccDef}
material.clearcoat *= wPaint;
#endif`)
        .replace('#include <aomap_fragment>', `{
  float ambientOcclusion = mix(1.0, aoV, 0.92);
  reflectedLight.indirectDiffuse *= ambientOcclusion;
  ${D.ccIndirect ? '#if defined( USE_CLEARCOAT )\n  clearcoatSpecularIndirect *= ambientOcclusion;\n  #endif' : ''}
  float dotNV2 = saturate( dot( ${D.geoN}, ${D.geoV} ) );
  reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV2, ambientOcclusion, ${D.rough} );
}`);
    };
    m.customProgramCacheKey = function () { return 'tempa-1-' + auxName; };
    return m;
  }

  /** Kembaran material yang dipotong bidang (untuk bagian buatan viewer di mode potongan). */
  function clipped(THREE, base, plane, opt) {
    const t = base.userData.tempa;
    const m = create(THREE, t.preset, Object.assign({}, opt || {}, { side: THREE.DoubleSide }));
    m.userData.tempa.u = t.u; // berbagi uniform: sorotan & mode potong ikut induknya
    m.clippingPlanes = [plane];
    return m;
  }

  function setCut(m, on) { m.userData.tempa.u.uCutOn.value = on ? 1 : 0; }
  function setHighlight(m, r, g, b) { m.userData.tempa.u.uHi.value.setRGB(r, g, b); }
  function setQuality(m, q) {
    const t = m.userData.tempa;
    const low = q !== 'tinggi';
    const want = low ? 0 : t.cc;
    const has = !!(m.defines && 'LOWQ' in m.defines);
    if (m.clearcoat !== want || has !== low) {
      m.clearcoat = want;
      m.defines = m.defines || {};
      if (low) m.defines.LOWQ = ''; else delete m.defines.LOWQ;
      m.needsUpdate = true;
    }
  }

  root.TempaMaterial = { create: create, clipped: clipped, withAux: withAux, noiseTexture: noiseTexture, warna: warna,
    setCut: setCut, setHighlight: setHighlight, setQuality: setQuality, dialect: dialect };
})(typeof window !== 'undefined' ? window : globalThis);
