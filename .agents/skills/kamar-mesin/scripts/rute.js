/*
 * KamarMesinRute — merakit dunia kamar mesin dari data (GA, kartu sambungan, sistem, konfigurasi slot)
 * lalu merutekan pipa ortogonal port → port. Deterministik; jalan di Node dan browser (three.js tidak diperlukan).
 *
 *   const w = KamarMesinRute.dunia({ga, kartu, sistem, isi});
 *   const r = KamarMesinRute.rutekan(w);            // {links, kolektor, ringkasan}
 *   const f = KamarMesinRute.aliran(w, r);           // payload {routes, scope} untuk OrangMesinFlow
 *
 * Aturan: pipa mendatar hanya di lajur GA, menembus floor plate/flat hanya tegak, bebas dari kotak peralatan
 * dan pipa lain (jarak bebas), di dalam lambung. Biaya = panjang + belokan + penetrasi. Rute yang tidak menemukan
 * jalur bebas tetap dikeluarkan dengan status "bentrok" dan daftar penyebabnya — jangan disembunyikan.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KamarMesinRute = factory();
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSI = '1.0.0';
  const OD_MM = {15: 21.3, 20: 26.9, 25: 33.7, 32: 42.4, 40: 48.3, 50: 60.3, 65: 76.1, 80: 88.9, 100: 114.3,
    125: 139.7, 150: 168.3, 200: 219.1, 250: 273.0, 300: 323.9, 350: 355.6};
  const od = (dn) => (OD_MM[dn] || dn * 1.12) / 1000;
  const SISI = {atas: [0, 1, 0], bawah: [0, -1, 0], kiri: [0, 0, -1], kanan: [0, 0, 1], depan: [1, 0, 0], belakang: [-1, 0, 0]};
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = (a) => Math.sqrt(dot(a, a));
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const round3 = (p) => p.map(r6);

  function rotY(p, deg) {
    const t = (deg || 0) * Math.PI / 180;
    const c = Math.round(Math.cos(t) * 1e9) / 1e9, s = Math.round(Math.sin(t) * 1e9) / 1e9;
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  }
  const xform = (p, inst) => add(rotY(p, inst.rot_y), inst.pos);
  function boxXform(k, inst) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const x of [k.min[0], k.max[0]]) for (const y of [k.min[1], k.max[1]]) for (const z of [k.min[2], k.max[2]]) {
      const q = xform([x, y, z], inst);
      for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], q[i]); max[i] = Math.max(max[i], q[i]); }
    }
    return {min: round3(min), max: round3(max)};
  }

  /** Setengah lebar lambung pada ketinggian y (bilga seperempat elips). */
  function setengahLebar(ga, y) {
    const L = ga.lambung, b0 = L.setengah_lebar_bawah_m, b1 = L.setengah_lebar_atas_m, h = L.tinggi_bilga_m;
    if (y >= h) return b1;
    if (y <= 0) return b0;
    const t = (h - y) / h;
    return b0 + (b1 - b0) * Math.sqrt(Math.max(0, 1 - t * t));
  }

  function kolektor(t) {
    const r = od(t.dn) / 2, ax = t.sumbu === 'z' ? 2 : 0;
    const at = (u) => (ax === 0 ? [u, t.y, t.z] : [t.x, t.y, u]);
    const a = at(t.dari), b = at(t.ke), dir = ax === 0 ? [1, 0, 0] : [0, 0, 1];
    const port = new Map();
    for (const tap of t.tap || []) {
      let pos, n;
      if (tap.sisi === 'ujung-dari') { pos = a; n = mul(dir, -1); }
      else if (tap.sisi === 'ujung-ke') { pos = b; n = dir; }
      else {
        n = SISI[tap.sisi];
        if (!n) throw new Error(`kolektor ${t.id}: sisi tap tidak dikenal ${tap.sisi}`);
        pos = add(at(ax === 0 ? tap.x : tap.z), mul(n, r));
      }
      port.set(tap.id, {id: tap.id, owner: t.id, pos: round3(pos), normal: n, dn: t.dn, od: od(t.dn)});
    }
    const min = [Math.min(a[0], b[0]) - (ax ? r : 0), t.y - r, Math.min(a[2], b[2]) - (ax ? 0 : r)];
    const max = [Math.max(a[0], b[0]) + (ax ? r : 0), t.y + r, Math.max(a[2], b[2]) + (ax ? 0 : r)];
    const arah = t.aliran === 'ke-dari' ? [b, a] : [a, b];
    return {id: t.id, jenis: 'kolektor', nama: t.nama, sistem: t.sistem || [], media: t.media, dn: t.dn, od: od(t.dn),
      kotak: {min: round3(min), max: round3(max)}, port, garis: arah.map(round3), def: t};
  }

  function overboardKotak(ga, p) {
    const d = mul(p.normal, -1), r = od(p.dn) / 2 + 0.06;
    let q = p.pos;
    for (let i = 0; i < 60 && Math.abs(q[2]) < setengahLebar(ga, q[1]) && q[0] > 0 && q[0] < ga.lambung.panjang_m; i++) q = add(q, mul(d, 0.02));
    const min = [], max = [];
    for (let i = 0; i < 3; i++) { min[i] = Math.min(p.pos[i], q[i]) - r; max[i] = Math.max(p.pos[i], q[i]) + r; }
    return {min: round3(min), max: round3(max), ujung: round3(q)};
  }

  /** Rakit dunia: peralatan tetap + isi slot dari kartu, port dalam koordinat dunia, daftar link. */
  function dunia(data) {
    const {ga, kartu, sistem, isi} = data;
    const alat = new Map(), masalah = [];
    for (const t of ga.tetap) {
      if (t.jenis === 'kolektor') { alat.set(t.id, kolektor(t)); continue; }
      const port = new Map();
      for (const p of t.port || []) port.set(p.id, {id: p.id, owner: t.id, pos: p.pos, normal: p.normal, dn: p.dn, od: od(p.dn)});
      let kotak = t.kotak ? {min: t.kotak.min, max: t.kotak.max} : null, ujung = null;
      if (t.jenis === 'overboard') { const o = overboardKotak(ga, t.port[0]); kotak = {min: o.min, max: o.max}; ujung = o.ujung; }
      const a = {id: t.id, jenis: t.jenis, nama: t.nama, sistem: t.sistem || [], kotak, port, def: t, ujung};
      if (t.poros) {
        const r = t.poros.diameter_m / 2, p0 = t.poros.dari, p1 = t.poros.ke;
        a.poros = {min: [Math.min(p0[0], p1[0]), p0[1] - r, p0[2] - r], max: [Math.max(p0[0], p1[0]), p0[1] + r, p0[2] + r]};
      }
      alat.set(t.id, a);
    }
    for (const s of ga.slot) {
      const kid = isi[s.id], k = kartu[kid];
      if (!k) { masalah.push(`slot ${s.id}: kartu ${kid} tidak ada`); alat.set(s.id, {id: s.id, jenis: 'slot-kosong', nama: s.nama, slot: s, port: new Map(), kotak: null}); continue; }
      if (!(k.peran || []).includes(s.peran)) masalah.push(`slot ${s.id}: kartu ${kid} tidak berperan ${s.peran}`);
      const port = new Map();
      for (const p of k.port || []) port.set(p.id, {id: p.id, owner: s.id, pos: round3(xform(p.pos, s)), normal: round3(rotY(p.normal, s.rot_y)),
        dn: p.dn, od: od(p.dn), sistem: p.sistem, fase: p.fase, basis: p.basis});
      alat.set(s.id, {id: s.id, jenis: 'slot', nama: s.nama, slot: s, kartu: k, kotak: boxXform(k.kotak, s), port, sistem: []});
    }
    // rintangan non-rute (peralatan zona, dinding ruang tertutup): ikut dihindari router
    for (const zb of data.rintangan || []) alat.set(zb.id, {id: zb.id, jenis: 'zona', nama: zb.id, kotak: {min: zb.min, max: zb.max}, port: new Map(), sistem: []});
    const links = [];
    for (const sys of sistem) for (const l of sys.link) {
      links.push(Object.assign({}, l, {sistem: sys.id, medium: l.media || sys.media}));
      for (const end of [l.dari, l.ke]) { const a = alat.get(end.split('.')[0]); if (a && a.sistem && !a.sistem.includes(sys.id)) a.sistem.push(sys.id); }
    }
    for (const sys of sistem) for (const kid of sys.kolektor || []) { const a = alat.get(kid); if (a && !a.sistem.includes(sys.id)) a.sistem.push(sys.id); }
    return {ga, alat, links, sistem, isi, masalah};
  }

  function cariPort(w, ref) {
    const [aid, pid] = ref.split('.');
    const a = w.alat.get(aid);
    if (!a) return {err: `alat ${aid} tidak ada`};
    const p = a.port.get(pid);
    if (!p) return {err: `port ${pid} tidak ada pada ${a.kartu ? 'kartu ' + a.kartu.id : aid}`};
    return {p, a};
  }

  // ---------------------------------------------------------------- geometri tabrakan
  function segBox(a, b, mn, mx, pad) {
    // segmen sejajar sumbu (atau umum, via slab) melawan AABB yang diperbesar pad
    let t0 = 0, t1 = 1;
    for (let i = 0; i < 3; i++) {
      const d = b[i] - a[i], lo = mn[i] - pad, hi = mx[i] + pad;
      if (Math.abs(d) < 1e-12) { if (a[i] < lo || a[i] > hi) return false; continue; }
      let u0 = (lo - a[i]) / d, u1 = (hi - a[i]) / d;
      if (u0 > u1) { const t = u0; u0 = u1; u1 = t; }
      t0 = Math.max(t0, u0); t1 = Math.min(t1, u1);
      if (t0 > t1) return false;
    }
    return true;
  }
  function segSegDist(p1, q1, p2, q2) {
    const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
    const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
    let s, t;
    if (a <= 1e-12 && e <= 1e-12) return len(r);
    if (a <= 1e-12) { s = 0; t = Math.min(1, Math.max(0, f / e)); }
    else {
      const c = dot(d1, r);
      if (e <= 1e-12) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
      else {
        const b = dot(d1, d2), den = a * e - b * b;
        s = den !== 0 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
        else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
      }
    }
    return len(sub(add(p1, mul(d1, s)), add(p2, mul(d2, t))));
  }
  const inBox = (p, mn, mx, pad) => p[0] > mn[0] - pad && p[0] < mx[0] + pad && p[1] > mn[1] - pad && p[1] < mx[1] + pad && p[2] > mn[2] - pad && p[2] < mx[2] + pad;

  function sederhanakan(pts) {
    const out = [];
    for (const p of pts) { if (!out.length || len(sub(p, out[out.length - 1])) > 1e-6) out.push(p); }
    let ubah = true;
    while (ubah && out.length > 2) {
      ubah = false;
      for (let i = 1; i < out.length - 1; i++) {
        const d1 = norm(sub(out[i], out[i - 1])), d2 = norm(sub(out[i + 1], out[i]));
        // Only merge collinear segments travelling in the same direction.
        // Collapsing a reversal erases the physical outward port stub.
        if (Math.abs(dot(d1, d2) - 1) < 1e-9) { out.splice(i, 1); ubah = true; break; }
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- perutean
  function rutekan(w, opsi) {
    opsi = Object.assign({jarakBebas: 0.04, jarakPipa: 0.03, biayaBelok: 0.5, biayaTembus: 2.0}, opsi || {});
    const ga = w.ga, lj = ga.lajur, L = ga.lambung.panjang_m;
    const lantaiY = ga.lantai.elevasi_m, larang = lj.larangan_horizontal || [], [yMin, yMax] = lj.batas_y || [0.2, 7.3];
    const obst = [];
    for (const a of w.alat.values()) {
      if (a.kotak && a.kotak.max[1] > 0.02) obst.push({id: a.id, min: a.kotak.min, max: a.kotak.max});
      if (a.poros) obst.push({id: a.id, min: a.poros.min, max: a.poros.max});
    }
    const lubang = ga.lantai.lubang || [];
    const diLubang = (x, z) => lubang.some((h) => x > h.x[0] && x < h.x[1] && z > h.z[0] && z < h.z[1]);
    const lanes = [...lj.bawah, ...lj.atas, ...(lj.flat || [])];
    const korX = (ga.koridor && ga.koridor.x) || [], korZ = (ga.koridor && ga.koridor.z) || [];
    const routed = [], hasil = {}, ringkasan = {ok: 0, bentrok: 0, putus: 0, panjang_m: 0};
    const okY = (y) => y >= yMin && y <= yMax && !larang.some(([a, b]) => y > a && y < b);
    const dalamLambung = (p, m) => p[0] >= 0.15 && p[0] <= L - 0.15 && Math.abs(p[2]) <= setengahLebar(ga, p[1]) - m;

    function stub(p, owner, r) {
      const pad = r + opsi.jarakBebas + 0.02;
      let t = Math.max(0.15, 1.2 * p.od), q = add(p.pos, mul(p.normal, t));
      const boxes = [owner && owner.kotak].filter(Boolean);
      if (owner && owner.poros) boxes.push(owner.poros);
      for (let i = 0; i < 200 && boxes.some((b) => inBox(q, b.min, b.max, pad)); i++) { t += 0.02; q = add(p.pos, mul(p.normal, t)); }
      return round3(q);
    }

    function nilai(pts, r, ownA, ownB, berhenti) {
      let tabrak = 0, belok = 0, tembus = 0, panjang = 0;
      const sebab = [];
      const n = pts.length - 1;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[i + 1], d = sub(b, a), l = len(d);
        panjang += l;
        if (i > 0 && i < n) belok++;
        const stubSeg = i === 0 || i === n - 1;
        const tegak = Math.abs(d[1]) > 1e-9 && Math.abs(d[0]) < 1e-9 && Math.abs(d[2]) < 1e-9;
        if (!stubSeg && !tegak && !okY(a[1])) { tabrak++; sebab.push({jenis: 'lajur', y: r6(a[1])}); if (berhenti) return {tabrak}; }
        if (!stubSeg) {
          const m = r + 0.12;
          if (!dalamLambung(a, m) || !dalamLambung(b, m) || (tegak && !dalamLambung([a[0], Math.min(a[1], b[1]), a[2]], m))) {
            tabrak++; sebab.push({jenis: 'lambung'}); if (berhenti) return {tabrak};
          }
        }
        if (tegak) {
          const y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
          if (y0 < lantaiY && y1 > lantaiY && !diLubang(a[0], a[2])) tembus++;
          for (const pf of ga.platform) if (y0 < pf.elevasi_m && y1 > pf.elevasi_m && a[0] > pf.x[0] && a[0] < pf.x[1] && a[2] > pf.z[0] && a[2] < pf.z[1]) tembus++;
        }
        const pad = r + opsi.jarakBebas;
        for (const o of obst) {
          if ((i === 0 && o.id === ownA) || (i === n - 1 && o.id === ownB)) continue;
          if (segBox(a, b, o.min, o.max, pad)) { tabrak++; sebab.push({jenis: 'alat', dengan: o.id}); if (berhenti) return {tabrak}; }
        }
        for (const q of routed) {
          if (segSegDist(a, b, q.a, q.b) < r + q.r + opsi.jarakPipa) {
            tabrak++; sebab.push({jenis: 'pipa', dengan: q.link}); if (berhenti) return {tabrak};
          }
        }
      }
      return {tabrak, belok, tembus, panjang, sebab};
    }

    // Sambungan pendek (paling kaku, biasanya tegak lurus ke kolektor) dirutekan dulu; pipa panjang menyesuaikan.
    const jarakPort = (l) => {
      const A = cariPort(w, l.dari), B = cariPort(w, l.ke);
      if (A.err || B.err) return Infinity;
      const d = sub(A.p.pos, B.p.pos);
      return Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]);
    };
    const urut = w.links.map((l) => ({l, d: jarakPort(l)})).sort((p, q) => (p.d - q.d) || (q.l.dn - p.l.dn) || (p.l.id < q.l.id ? -1 : p.l.id > q.l.id ? 1 : 0)).map((x) => x.l);
    const segmen = new Map(); // linkId -> segmen terpasang
    const pasang = (id, pts, r) => { const arr = []; for (let i = 0; i < pts.length - 1; i++) arr.push({link: id, a: pts[i], b: pts[i + 1], r}); segmen.set(id, arr); };
    const segarkan = () => { routed.length = 0; for (const arr of segmen.values()) routed.push(...arr); };

    function rute1(link) {
      const A = cariPort(w, link.dari), B = cariPort(w, link.ke);
      const dasar = {id: link.id, sistem: link.sistem, medium: link.medium, dn: link.dn, od_m: r6(od(link.dn)), dari: link.dari, ke: link.ke, label: link.label || ''};
      if (A.err || B.err) return Object.assign(dasar, {status: 'putus', alasan: A.err || B.err});
      const r = od(link.dn) / 2;
      const S0 = A.p.pos, E0 = B.p.pos, S1 = stub(A.p, A.a, r), E1 = stub(B.p, B.a, r);
      const ys = new Set([...lanes, S1[1], E1[1]].map(r6));
      const zs = new Set([S1[2], E1[2], ...korZ].map(r6)), xs = new Set([S1[0], E1[0], ...korX].map(r6));
      // Local bypasses around endpoint envelopes let a pipe approach the
      // outward stub from the side instead of crossing its own generator or
      // purifier body. Coordinates remain derived from existing envelopes.
      const clearance = r + opsi.jarakBebas + .12;
      for (const a of [A.a,B.a]) if (a && a.kotak) {
        xs.add(r6(a.kotak.min[0]-clearance)); xs.add(r6(a.kotak.max[0]+clearance));
        zs.add(r6(a.kotak.min[2]-clearance)); zs.add(r6(a.kotak.max[2]+clearance));
      }
      const kand = [];
      // Facing, collinear ports closer than the two clearance stubs need one
      // direct spool. The endpoint-normal checks below still apply; this cannot
      // turn a reversed port departure into a successful route.
      if (sub(E0,S0).filter((v)=>Math.abs(v)>1e-6).length === 1) kand.push([S0,E0]);
      for (const y of ys) {
        if (!okY(y) && y !== S1[1] && y !== E1[1]) continue;
        const up = [S1[0], y, S1[2]], dn = [E1[0], y, E1[2]];
        kand.push([S0, S1, up, [E1[0], y, S1[2]], dn, E1, E0]);
        kand.push([S0, S1, up, [S1[0], y, E1[2]], dn, E1, E0]);
        for (const zc of zs) kand.push([S0, S1, up, [S1[0], y, zc], [E1[0], y, zc], dn, E1, E0]);
        for (const xc of xs) kand.push([S0, S1, up, [xc, y, S1[2]], [xc, y, E1[2]], dn, E1, E0]);
        // Vertical-facing ports sometimes need a lateral departure before
        // changing elevation. Keep both outward stubs while trying the same
        // existing GA corridors; no equipment/port data are moved.
        for (const xc of xs) kand.push([S0, S1, [xc, S1[1], S1[2]], [xc, y, S1[2]], [xc, y, E1[2]], [xc, E1[1], E1[2]], E1, E0]);
        for (const zc of zs) kand.push([S0, S1, [S1[0], S1[1], zc], [S1[0], y, zc], [E1[0], y, zc], [E1[0], E1[1], zc], E1, E0]);
        for (const xc of xs) {
          kand.push([S0,S1,up,[xc,y,S1[2]],[xc,y,E1[2]],[xc,E1[1],E1[2]],E1,E0]);
          kand.push([S0,S1,[xc,S1[1],S1[2]],[xc,y,S1[2]],[xc,y,E1[2]],dn,E1,E0]);
        }
        for (const zc of zs) {
          kand.push([S0,S1,up,[S1[0],y,zc],[E1[0],y,zc],[E1[0],E1[1],zc],E1,E0]);
          kand.push([S0,S1,[S1[0],S1[1],zc],[S1[0],y,zc],[E1[0],y,zc],dn,E1,E0]);
        }
      }
      const unik = new Map();
      for (const k of kand) {
        const pts = sederhanakan(k.map(round3));
        const first = norm(sub(pts[1], pts[0])), last = norm(sub(pts[pts.length-2], pts[pts.length-1]));
        const invalidStub = dot(first, A.p.normal) < 1-1e-6 || dot(last, B.p.normal) < 1-1e-6 ||
          (pts.length > 2 && (dot(first, norm(sub(pts[2], pts[1]))) < -1+1e-6 || dot(last, norm(sub(pts[pts.length-3], pts[pts.length-2]))) < -1+1e-6));
        const key = pts.map((p) => p.join(',')).join(';');
        if (unik.has(key)) continue;
        let pl = 0;
        for (let i = 0; i < pts.length - 1; i++) pl += len(sub(pts[i + 1], pts[i]));
        unik.set(key, {pts, invalidStub, biaya: pl + opsi.biayaBelok * Math.max(0, pts.length - 2)});
      }
      const daftar = [...unik.values()].sort((p, q) => p.biaya - q.biaya || (p.pts.length - q.pts.length));
      let pilih = null, terbaik = null;
      for (const c of daftar) {
        if (c.invalidStub) continue;
        if (pilih && c.biaya > pilih.biaya + 1e-9) break; // kandidat berikutnya pasti lebih mahal
        if (nilai(c.pts, r, A.a.id, B.a.id, true).tabrak) continue;
        const full = nilai(c.pts, r, A.a.id, B.a.id, false);
        const biaya = full.panjang + opsi.biayaBelok * full.belok + opsi.biayaTembus * full.tembus;
        if (!pilih || biaya < pilih.biaya - 1e-9) pilih = {pts: c.pts, v: full, biaya};
      }
      if (!pilih) {
        for (const c of daftar.slice(0, 400)) {
          const full = nilai(c.pts, r, A.a.id, B.a.id, false);
          if (c.invalidStub) { full.tabrak++; full.sebab.unshift({jenis:'stub-terbalik'}); }
          const biaya = full.panjang + opsi.biayaBelok * full.belok + 100 * full.tabrak;
          if (!terbaik || biaya < terbaik.biaya) terbaik = {pts: c.pts, v: full, biaya};
        }
      }
      const got = pilih || terbaik;
      const garis = lengkung(got.pts, od(link.dn));
      const out = Object.assign(dasar, {
        status: pilih ? 'ok' : 'bentrok', titik: got.pts.map(round3), garis, panjang_m: r6(panjangGaris(garis)),
        belokan: got.v.belok, penetrasi: got.v.tembus, katup: (link.katup || []).map((k) => katupDi(garis, k)), _r: r,
      });
      if (!pilih) out.bentrok = got.v.sebab.slice(0, 12);
      return out;
    }

    for (const link of urut) {
      const h = rute1(link);
      hasil[link.id] = h;
      if (h.titik) { pasang(link.id, h.titik, h._r); segarkan(); }
    }
    // Cabut-dan-rutekan-ulang: pipa yang bentrok dipasang lebih dulu, penghalangnya dirutekan lagi.
    const byId = new Map(w.links.map((l) => [l.id, l]));
    for (let putaran = 0; putaran < 6; putaran++) {
      const gagal = Object.values(hasil).filter((h) => h.status === 'bentrok');
      if (!gagal.length) break;
      let maju = false;
      for (const g of gagal) {
        if (hasil[g.id].status !== 'bentrok') continue;
        const penghalang = [...new Set((g.bentrok || []).filter((b) => b.jenis === 'pipa').map((b) => b.dengan))];
        if (!penghalang.length) continue;
        const simpanSeg = new Map(segmen), simpanHasil = Object.assign({}, hasil);
        for (const id of [g.id, ...penghalang]) segmen.delete(id);
        segarkan();
        const ulang = [g.id, ...penghalang], baru = {};
        let semua = true;
        for (const id of ulang) {
          const h = rute1(byId.get(id));
          baru[id] = h;
          if (h.status !== 'ok') { semua = false; break; }
          pasang(id, h.titik, h._r); segarkan();
        }
        if (semua) { Object.assign(hasil, baru); maju = true; }
        else { segmen.clear(); for (const [k, v] of simpanSeg) segmen.set(k, v); segarkan(); Object.assign(hasil, simpanHasil); }
      }
      if (!maju) break;
    }
    for (const h of Object.values(hasil)) {
      delete h._r;
      if (h.status === 'ok') delete h.bentrok;
      ringkasan[h.status]++;
      if (h.panjang_m) ringkasan.panjang_m += h.panjang_m;
    }
    const kol = {};
    for (const a of w.alat.values()) if (a.jenis === 'kolektor') kol[a.id] = {id: a.id, sistem: a.sistem, medium: a.media, dn: a.dn, od_m: r6(a.od), garis: a.garis, nama: a.nama};
    ringkasan.panjang_m = r6(ringkasan.panjang_m);
    ringkasan.link = Object.keys(hasil).length;
    // port aktif yang belum disambung (mis. sistem fase 2) — informasi, bukan galat
    const dipakai = new Set();
    for (const l of w.links) { dipakai.add(l.dari); dipakai.add(l.ke); }
    const bebas = [];
    for (const a of w.alat.values()) for (const p of a.port.values()) {
      const ref = a.id + '.' + p.id;
      if (!dipakai.has(ref)) bebas.push({port: ref, sistem: p.sistem || null, fase: p.fase || null});
    }
    const urutId = Object.keys(hasil).sort();
    const links = {};
    for (const id of urutId) links[id] = hasil[id];
    return {versi: VERSI, links, kolektor: kol, ringkasan, port_bebas: bebas};
  }

  function panjangGaris(g) { let s = 0; for (let i = 1; i < g.length; i++) s += len(sub(g[i], g[i - 1])); return s; }

  /** Sudut-sudut ortogonal → garis tengah dengan belokan radius panjang (1,5 × OD, dibatasi panjang segmen). */
  function lengkung(pts, OD) {
    if (pts.length < 3) return pts.map(round3);
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], a = sub(p, pts[i - 1]), b = sub(pts[i + 1], p);
      const la = len(a), lb = len(b), d1 = norm(a), d2 = norm(b);
      const R = Math.min(1.5 * OD, 0.45 * la, 0.45 * lb);
      if (R < 0.005) { out.push(p); continue; }
      const A = sub(p, mul(d1, R)), C = add(A, mul(d2, R));
      const n = 6;
      for (let k = 0; k <= n; k++) {
        const th = (k / n) * Math.PI / 2;
        out.push(add(add(C, mul(d2, -R * Math.cos(th))), mul(d1, R * Math.sin(th))));
      }
    }
    out.push(pts[pts.length - 1]);
    return out.map(round3);
  }

  function titikPada(garis, jarak) {
    let sisa = jarak;
    for (let i = 1; i < garis.length; i++) {
      const s = sub(garis[i], garis[i - 1]), l = len(s);
      if (sisa <= l || i === garis.length - 1) {
        const t = l > 0 ? Math.min(1, sisa / l) : 0;
        return {pos: round3(add(garis[i - 1], mul(s, t))), arah: round3(norm(s))};
      }
      sisa -= l;
    }
    return {pos: garis[0], arah: [1, 0, 0]};
  }
  function katupDi(garis, k) {
    const total = panjangGaris(garis), j = Math.min(total * 0.5, k.jarak_m || 0.35);
    const t = titikPada(garis, k.di === 'akhir' ? total - j : j);
    return {jenis: k.jenis, di: k.di, pos: t.pos, arah: t.arah};
  }

  /** Payload OrangMesinFlow (format routes.json + scope.json) dari hasil perutean. Semua rute ESTIMATED. */
  function aliran(w, hasil, opsi) {
    opsi = Object.assign({rasioPita: 0.36}, opsi || {});
    const links = {}, scopeLinks = {}, circuits = {};
    for (const sys of w.sistem) circuits[sys.id] = {medium: sys.media, name: sys.nama};
    const tambah = (id, sys, med, garis, odm) => {
      links[id] = {spans: [{points: garis, kind: 'visible', carrier: id}], polyline: true, medium: med,
        geometry_basis: 'ESTIMATED', status: 'estimated', radius_m: r6(odm * opsi.rasioPita)};
      scopeLinks[id] = {circuit: sys};
    };
    for (const l of Object.values(hasil.links)) if (l.garis && l.status !== 'putus') tambah(l.id, l.sistem, l.medium, l.garis, l.od_m);
    for (const k of Object.values(hasil.kolektor)) tambah('kol:' + k.id, k.sistem[0], k.medium, k.garis, k.od_m);
    return {routes: {revision: 'kamar-mesin@' + VERSI, links}, scope: {circuits, links: scopeLinks}};
  }

  return {VERSI, od, dunia, rutekan, aliran, setengahLebar, lengkung, rotY, xform, boxXform, cariPort};
});
