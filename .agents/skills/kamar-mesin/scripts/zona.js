/*
 * Zona kamar mesin (kamar-mesin/zona@1): geometri kotak-batas, transformasi lokal→dunia, validasi.
 * UMD tanpa dependensi: dipakai cek-zona.mjs, bangun.mjs (rintangan router) dan dunia.js (render).
 * Rotasi rot_y derajat mengikuti three.js: +90 memutar +x lokal ke -z.
 */
(function (root) {
  'use strict';
  const PRIM = ['kotak', 'silinder', 'bola', 'cincin', 'pipa', 'flens', 'kaca', 'papan', 'layar', 'lampu', 'pagar', 'grating'];
  const PRESET = ['cat_mesin', 'cat_motor', 'cat_bed', 'cat_pelindung', 'cat_pipa', 'cat_baut', 'cat_merah', 'perunggu', 'kuningan', 'baja_seng',
    'baja_tahan_karat', 'baja_poros', 'baja_gelap', 'karet', 'rumah_manometer', 'gasket', 'plastik_kipas', 'keramik', 'sleeve_sus304', 'baja_seal', 'baja_bantalan', 'sumbat', 'karbon'];
  const MAT_BAWAAN = ['dinding', 'kaca', 'insulasi', 'hitam', 'putih', 'kuning_bahaya'];

  function rotY(p, deg) {
    const a = (deg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  }
  function tambah(bb, p, pad) {
    pad = pad || 0;
    for (let i = 0; i < 3; i++) { bb.min[i] = Math.min(bb.min[i], p[i] - pad); bb.max[i] = Math.max(bb.max[i], p[i] + pad); }
  }
  function bbKosong() { return {min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity]}; }
  /** Kotak-batas satu primitif dalam kerangka item (sebelum rot_y). */
  function bbPrim(q) {
    const bb = bbKosong();
    switch (q.p) {
      case 'kotak': case 'kaca': case 'grating': tambah(bb, q.a); tambah(bb, q.b); break;
      case 'silinder': {
        // kotak-batas tepat untuk silinder miring: perpanjangan tiap sumbu = r·sqrt(1 − d_i²)
        const r = Math.max(q.r || 0, q.r2 || 0), d = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
        const e = d.map((v) => r * Math.sqrt(Math.max(0, 1 - (v / L) * (v / L))));
        for (const p of [q.a, q.b]) { tambah(bb, [p[0] - e[0], p[1] - e[1], p[2] - e[2]]); tambah(bb, [p[0] + e[0], p[1] + e[1], p[2] + e[2]]); }
        break;
      }
      case 'bola': { const r = q.r || 0, sy = q.sy || 1; tambah(bb, [q.c[0] - r, q.c[1] - r * sy, q.c[2] - r]); tambah(bb, [q.c[0] + r, q.c[1] + r * sy, q.c[2] + r]); break; }
      case 'cincin': tambah(bb, q.c, (q.R || 0) + (q.t || 0)); break;
      case 'pipa': for (const t of q.titik || []) tambah(bb, t, (q.r || 0) * (q.flens ? 1.8 : 1)); break;
      case 'pagar': for (const t of q.titik || []) { tambah(bb, t, 0.03); tambah(bb, [t[0], t[1] + (q.tinggi || 1.0), t[2]], 0.03); } break;
      case 'flens': tambah(bb, q.c, q.r || 0); break;
      case 'papan': case 'layar': { const r = Math.max(q.w || 0, q.h || 0) / 2; tambah(bb, q.c, r); break; }
      case 'lampu': tambah(bb, q.c, q.r || 0.03); break;
      default: return null;
    }
    return bb;
  }
  function primItem(zona, it) {
    if (it.templat) return (zona.templat || {})[it.templat] || null;
    return it.bentuk || null;
  }
  /** Kotak-batas item dalam kerangka lokal zona (setelah rot_y dan pos). */
  function bbItem(zona, it) {
    const prims = primItem(zona, it);
    if (!prims) return null;
    const bb = bbKosong();
    for (const q of prims) {
      const b = bbPrim(q);
      if (!b) continue;
      for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) {
        const r = rotY([x, y, z], it.rot_y);
        tambah(bb, [r[0] + it.pos[0], r[1] + it.pos[1], r[2] + it.pos[2]]);
      }
    }
    return bb;
  }
  /** Asal zona di dunia: [x0, elevasi lantai, z0]. */
  function asal(ga, zona, pen) {
    const area = (pen && pen.area) || zona.area, lid = (pen && pen.lantai) || zona.lantai;
    let y = ga.lantai.elevasi_m;
    if (lid && lid !== 'lantai') { const p = (ga.platform || []).find((q) => q.id === lid); if (p) y = p.elevasi_m; }
    return [area.x[0], y, area.z[0]];
  }
  function keDunia(o, bb) { return {min: [bb.min[0] + o[0], bb.min[1] + o[1], bb.min[2] + o[2]], max: [bb.max[0] + o[0], bb.max[1] + o[1], bb.max[2] + o[2]]}; }
  /** Semua kotak-batas dunia (item + dinding) sebuah zona, untuk rintangan router dan QA. */
  function kotakDunia(ga, zona, pen) {
    const o = asal(ga, zona, pen), out = [];
    for (const it of zona.item || []) {
      const bb = bbItem(zona, it);
      // marka lantai/benda tipis dan item yang ditandai rintangan:false tidak menghalangi pipa
      if (!bb || it.rintangan === false || it.kategori === 'pipa' || bb.max[1] - bb.min[1] < 0.06) continue;
      out.push(Object.assign({id: zona.id + '/' + it.id}, keDunia(o, bb)));
    }
    for (const [i, d] of ((zona.ruang && zona.ruang.dinding) || []).entries()) {
      const t = (d.tebal || 0.06) / 2, bb = bbKosong();
      tambah(bb, [d.dari[0], 0, d.dari[1]], t); tambah(bb, [d.ke[0], d.tinggi || 2.5, d.ke[1]], t);
      out.push(Object.assign({id: zona.id + '/dinding-' + i, dinding: true}, keDunia(o, bb)));
    }
    return out;
  }
  function potong(a, b, tol) {
    for (let i = 0; i < 3; i++) if (a.max[i] - tol <= b.min[i] || b.max[i] - tol <= a.min[i]) return false;
    return true;
  }
  function kata(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  function kalimat(s) { return String(s || '').split(/[.!?](\s|$)/).filter((x) => x && x.trim().length > 2).length; }

  /** Validasi satu zona. keepOut: daftar {id,min,max} dunia dari GA (slot, tetap, zona lain). */
  function cek(zona, opsi) {
    opsi = opsi || {};
    const ga = opsi.ga, salah = [], peringatan = [];
    if (zona.schema !== 'kamar-mesin/zona@1') salah.push('schema harus kamar-mesin/zona@1');
    for (const k of ['id', 'nama', 'lantai', 'area', 'item']) if (zona[k] === undefined) salah.push('kunci wajib hilang: ' + k);
    if (salah.length) return {salah, peringatan, statistik: {}};
    const W = zona.area.x[1] - zona.area.x[0], D = zona.area.z[1] - zona.area.z[0], H = zona.area.tinggi_m || 4, Y0 = zona.area.dasar_m || 0;
    const mat = zona.material || {};
    for (const [k, v] of Object.entries(mat)) if (!PRESET.includes(v.preset)) salah.push(`material ${k}: preset ${v.preset} tidak dikenal`);
    const sumberId = new Set((zona.sumber || []).map((s) => s.id));
    const cekPrim = (q, di) => {
      if (!PRIM.includes(q.p)) { salah.push(`${di}: primitif "${q.p}" tidak dikenal`); return; }
      const m = q.m;
      if (m && !mat[m] && !MAT_BAWAAN.includes(m)) salah.push(`${di}: material "${m}" tidak dideklarasikan`);
      if (!m && !['kaca', 'papan', 'layar', 'lampu', 'pagar', 'grating'].includes(q.p)) salah.push(`${di}: primitif ${q.p} tanpa material`);
      if (q.p === 'papan' && String(q.teks || '').length > 28) salah.push(`${di}: teks papan > 28 karakter`);
      if (q.p === 'pipa' && (!q.titik || q.titik.length < 2)) salah.push(`${di}: pipa perlu ≥2 titik`);
      const b = bbPrim(q);
      if (b && b.min.some((v, i) => !Number.isFinite(v) || !Number.isFinite(b.max[i]))) salah.push(`${di}: koordinat tidak valid`);
    };
    for (const [tid, prims] of Object.entries(zona.templat || {})) prims.forEach((q, i) => cekPrim(q, `templat ${tid}[${i}]`));
    let nPrim = 0;
    const ids = new Set(), bbs = [];
    for (const it of zona.item) {
      const di = `item ${it.id}`;
      if (ids.has(it.id)) salah.push(`${di}: id ganda`);
      ids.add(it.id);
      if (!it.nama || it.nama.length > 60) salah.push(`${di}: nama wajib, ≤60 karakter`);
      if (!Array.isArray(it.pos) || it.pos.length !== 3) salah.push(`${di}: pos wajib [x,y,z]`);
      const prims = primItem(zona, it);
      if (!prims) { salah.push(`${di}: tidak ada bentuk/templat`); continue; }
      if (it.bentuk) it.bentuk.forEach((q, i) => cekPrim(q, `${di}.bentuk[${i}]`));
      nPrim += prims.length;
      const k = it.kartu || {};
      for (const f of ['fungsi', 'kenapa_di_sini', 'bila_gagal']) {
        if (!k[f] || String(k[f]).trim().length < 12) salah.push(`${di}: kartu.${f} wajib`);
        else if (kalimat(k[f]) > 2) peringatan.push(`${di}: kartu.${f} lebih dari 2 kalimat`);
      }
      if (!Array.isArray(k.tersambung) || !k.tersambung.length) salah.push(`${di}: kartu.tersambung minimal 1`);
      if (!['ESTIMATED', 'GENERIC_ONLY', 'DOCUMENTED'].includes(it.basis)) salah.push(`${di}: basis wajib ESTIMATED/GENERIC_ONLY/DOCUMENTED`);
      for (const s of it.sumber || []) if (!sumberId.has(s)) salah.push(`${di}: sumber ${s} tidak ada di daftar sumber`);
      const bb = bbItem(zona, it);
      if (!bb) continue;
      const tol = 0.02;
      if (bb.min[0] < -tol || bb.min[2] < -tol || bb.max[0] > W + tol || bb.max[2] > D + tol) salah.push(`${di}: keluar area (${bb.min.map((v) => v.toFixed(2))} .. ${bb.max.map((v) => v.toFixed(2))}; area ${W.toFixed(2)}×${D.toFixed(2)})`);
      if (bb.min[1] < Y0 - 0.05 || bb.max[1] > H + tol) salah.push(`${di}: tinggi keluar batas ${Y0}..${H} (${bb.min[1].toFixed(2)}..${bb.max[1].toFixed(2)})`);
      bbs.push({id: it.id, bb, item: it});
    }
    // tumpang tindih antaritem (kecuali yang ditandai boleh_menempel / pipa)
    for (let i = 0; i < bbs.length; i++) for (let j = i + 1; j < bbs.length; j++) {
      const A = bbs[i], B = bbs[j];
      const lentur = (A.item.kategori === 'pipa' || B.item.kategori === 'pipa' || (A.item.menempel || []).includes(B.id) || (B.item.menempel || []).includes(A.id));
      if (!lentur && potong(A.bb, B.bb, 0.03)) salah.push(`tumpang tindih: ${A.id} × ${B.id}`);
    }
    // keep-out GA (dunia)
    if (ga && opsi.keepOut) {
      const o = asal(ga, zona, opsi.penempatan);
      for (const A of bbs) {
        const w = keDunia(o, A.bb);
        for (const K of opsi.keepOut) if (potong(w, K, 0.02)) salah.push(`${A.id} menabrak keep-out ${K.id}`);
      }
    }
    if (nPrim > 3000) salah.push(`primitif ${nPrim} > 3000`);
    return {salah, peringatan, statistik: {item: zona.item.length, primitif: nPrim, area: `${W.toFixed(2)}×${D.toFixed(2)}×${H}`}};
  }

  /** Validasi bentuk primitif kartu sambungan (bentuk.jenis = 'primitif'): primitif sah, di dalam kotak kartu. */
  function cekKartu(k) {
    const salah = [], peringatan = [], b = k.bentuk || {};
    if (b.jenis !== 'primitif') return {salah, peringatan, statistik: {bentuk: b.jenis}};
    const mat = b.material || {};
    for (const [kk, v] of Object.entries(mat)) if (!PRESET.includes(v.preset)) salah.push(`material ${kk}: preset ${v.preset} tidak dikenal`);
    const bb = bbKosong();
    (b.prim || []).forEach((q, i) => {
      if (!PRIM.includes(q.p)) { salah.push(`prim[${i}]: "${q.p}" tidak dikenal`); return; }
      if (q.m && !mat[q.m] && !MAT_BAWAAN.includes(q.m)) salah.push(`prim[${i}]: material "${q.m}" tidak dideklarasikan`);
      const x = bbPrim(q); if (x) { tambah(bb, x.min); tambah(bb, x.max); }
    });
    const kt = k.kotak, tol = 0.06;
    for (let i = 0; i < 3; i++) if (bb.min[i] < kt.min[i] - tol || bb.max[i] > kt.max[i] + tol) salah.push(`bentuk keluar kotak kartu pada sumbu ${'xyz'[i]} (${bb.min[i].toFixed(2)}..${bb.max[i].toFixed(2)} vs ${kt.min[i]}..${kt.max[i]})`);
    for (const p of k.port || []) {
      let dekat = false;
      for (let i = 0; i < 3; i++) if (Math.abs(p.pos[i] - kt.min[i]) < 0.6 || Math.abs(p.pos[i] - kt.max[i]) < 0.6) dekat = true;
      if (!dekat) peringatan.push(`port ${p.id} jauh dari tepi kotak — pastikan flens berada di permukaan bentuk`);
    }
    if ((b.prim || []).length > 1500) salah.push('primitif > 1500');
    return {salah, peringatan, statistik: {primitif: (b.prim || []).length}};
  }

  root.KamarMesinZona = {cekKartu, VERSI: '1.0.0', PRIM, PRESET, MAT_BAWAAN, rotY, bbPrim, bbItem, primItem, asal, kotakDunia, cek, potong};
})(typeof globalThis !== 'undefined' ? globalThis : this);
