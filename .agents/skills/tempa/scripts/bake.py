#!/usr/bin/env python3
"""Tempa · bake: mesin SDF menjadi mesh realistis: marching cubes -> simplifikasi -> proyeksi ke permukaan ->
normal dari gradien SDF -> AO (bayangan celah) -> zona material -> paket viewer (+ GLB opsional).

Pakai:
    python3 bake.py shinko_gj_80_25                 # paket penuh + lite ke scripts/out/
    python3 bake.py shinko_gj_80_25 --glb           # juga GLB untuk runtime/Blender
    python3 bake.py shinko_gj_80_25 --hanya casing  # iterasi cepat satu bagian

Keluaran (folder --out, bawaan scripts/out/, diabaikan Git):
    <id>.json / <id>-lite.json  paket viewer: manifest + biner terkompresi zlib dalam base64
    <id>.glb                    glTF 2.0: COLOR_0 = AO, _AUX = [ao, kasar, mesin, potong], scene 0 rakitan, scene 1 potongan
    <id>.laporan.json           jumlah segitiga/vertex, ukuran voxel, waktu, versi alat, SHA-256 keluaran

Kebutuhan: python3, numpy, scikit-image, pyfqmr (pip install numpy scikit-image pyfqmr).
"""
import argparse
import base64
import hashlib
import importlib
import importlib.util
import json
import os
import platform
import struct
import sys
import time
import zlib

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from sdf import Part, cut_by_plane  # noqa: E402
from riwayat import arsipkan, info_sumber  # noqa: E402

try:
    from skimage.measure import marching_cubes
    import pyfqmr
except ImportError as e:  # pragma: no cover
    sys.exit(f'Butuh scikit-image dan pyfqmr: pip install numpy scikit-image pyfqmr ({e})')

LITE = 0.55                 # rasio segitiga paket lite (HP) terhadap paket penuh
AO_D = np.array([0.004, 0.010, 0.020, 0.034, 0.055], np.float32)   # jarak sampel AO (m)
AO_W = np.array([0.10, 0.20, 0.25, 0.25, 0.20], np.float32)


# ---- evaluasi SDF ----------------------------------------------------------------------
def grid_eval(f, bmin, bmax, h, chunk=6):
    n = [int(np.ceil((bmax[i] - bmin[i]) / h)) + 1 for i in range(3)]
    xs = (bmin[0] + np.arange(n[0]) * h).astype(np.float32)
    ys = (bmin[1] + np.arange(n[1]) * h).astype(np.float32)
    zs = (bmin[2] + np.arange(n[2]) * h).astype(np.float32)
    vol = np.empty(n, np.float32)
    Y, Z = np.meshgrid(ys, zs, indexing='ij')
    for i0 in range(0, n[0], chunk):
        xi = xs[i0:i0 + chunk]
        k = len(xi)
        X = np.repeat(xi[:, None, None], n[1], 1).repeat(n[2], 2)
        vol[i0:i0 + k] = f(X, np.broadcast_to(Y, (k,) + Y.shape).copy(), np.broadcast_to(Z, (k,) + Z.shape).copy())
    for ax in range(3):  # tutup volume di tepi grid agar mesh selalu tertutup
        sl = [slice(None)] * 3
        for idx in (0, -1):
            sl[ax] = idx
            vol[tuple(sl)] = np.maximum(vol[tuple(sl)], h)
    return vol


def fpts(f, p):
    out = np.empty(len(p), np.float32)
    step = 400000
    for i in range(0, len(p), step):
        q = p[i:i + step]
        out[i:i + step] = f(q[:, 0], q[:, 1], q[:, 2])
    return out


def grad(f, p, eps):
    g = np.zeros_like(p)
    for a in range(3):
        e = np.zeros(3, np.float32)
        e[a] = eps
        g[:, a] = (fpts(f, p + e) - fpts(f, p - e)) / (2 * eps)
    return g


def mc_part(f, bmin, bmax, h):
    t0 = time.time()
    vol = grid_eval(f, bmin, bmax, h)
    v, fc, _, _ = marching_cubes(vol, 0.0, spacing=(h, h, h), allow_degenerate=False)
    v = (v + np.asarray(bmin)).astype(np.float32)
    fc = fc.astype(np.int32)
    # arah segitiga harus keluar benda (sama dengan gradien SDF)
    c = v[fc].mean(1)
    fn = np.cross(v[fc[:, 1]] - v[fc[:, 0]], v[fc[:, 2]] - v[fc[:, 0]])
    sel = np.random.default_rng(0).choice(len(fc), min(4000, len(fc)), replace=False)
    gs = grad(f, c[sel].astype(np.float32), h * 0.5)
    if (np.einsum('ij,ij->i', fn[sel], gs) < 0).mean() > 0.5:
        fc = fc[:, [0, 2, 1]]
    return v, fc, time.time() - t0


def finish(f, v, fc, h, target):
    """Simplifikasi QEM, proyeksikan vertex kembali ke permukaan, normal dari gradien SDF."""
    s = pyfqmr.Simplify()
    s.setMesh(v.astype(np.float64), fc)
    s.simplify_mesh(target_count=target, aggressiveness=6, preserve_border=False, verbose=0)
    v, fc, _ = s.getMesh()
    v = v.astype(np.float32)
    fc = fc.astype(np.int32)
    for _ in range(2):
        d = fpts(f, v)
        g = grad(f, v, h * 0.35)
        g2 = np.maximum((g * g).sum(1), 1e-8)
        stepv = (d / g2)[:, None] * g
        ln = np.linalg.norm(stepv, axis=1, keepdims=True)
        stepv *= np.minimum(1.0, (0.6 * h) / np.maximum(ln, 1e-9))
        v = v - stepv
    g = grad(f, v, h * 0.35)
    nrm = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
    return v, fc, nrm.astype(np.float32)


def planar_normals(vertices, faces, normals, planes, tolerance):
    """Split shading at machined rims while keeping both sides coincident."""
    triangles = vertices[faces]
    face_normals = np.cross(triangles[:, 1] - triangles[:, 0],
                            triangles[:, 2] - triangles[:, 0])
    lengths = np.linalg.norm(face_normals, axis=1)
    groups = np.zeros(len(faces), dtype=np.int32)
    directions = np.zeros((len(planes) + 1, 3), dtype=np.float32)
    for group, (axis, position, sign) in enumerate(planes, 1):
        near = np.all(np.abs(triangles[:, :, axis] - position) <= tolerance, axis=1)
        aligned = sign * face_normals[:, axis] > 0.97 * lengths
        groups[near & aligned] = group
        directions[group, axis] = sign

    # One copy per (source vertex, shading group), including shared bore edges.
    keys = faces.astype(np.int64) + groups[:, None] * len(vertices)
    unique, inverse = np.unique(keys, return_inverse=True)
    group, source = np.divmod(unique, len(vertices))
    result = normals[source]
    flat = group != 0
    result[flat] = directions[group[flat]]
    return vertices[source], inverse.reshape(faces.shape).astype(np.int32), result


def smooth_vals(val, fc, iters=3):
    for _ in range(iters):
        acc = np.zeros_like(val)
        cnt = np.zeros_like(val)
        for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
            np.add.at(acc, fc[:, a], val[fc[:, b]] + val[fc[:, c]])
            np.add.at(cnt, fc[:, a], 2.0)
        val = 0.5 * val + 0.5 * acc / np.maximum(cnt, 1)
    return val


def bake_ao(v, n, S, fc):
    """AO berbasis SDF: berapa banyak ruang kosong di sepanjang normal (celah = gelap)."""
    occ = np.zeros(len(v), np.float32)
    for d, w in zip(AO_D, AO_W):
        sd = fpts(S, v + n * d)
        occ += w * np.clip((d - sd) / d, 0, 1)
    ao = np.clip(1.0 - occ, 0, 1) ** 1.25
    return smooth_vals(ao.astype(np.float32), fc, 3)


# ---- adegan untuk AO -------------------------------------------------------------------
def world_sdf(p: Part):
    if p.frame == 'local':
        ox, oy, oz = p.origin
        return lambda x, y, z: p.sdf(x - ox, y - oy, z - oz)
    return p.sdf


def world_box(p: Part):
    a = np.asarray(p.bmin, np.float32)
    b = np.asarray(p.bmax, np.float32)
    if p.frame == 'local':
        o = np.asarray(p.origin, np.float32)
        a, b = a + o, b + o
    return a, b


def scene_fn(mod, kind):
    normal, offset = getattr(mod, 'CUT_PLANE', ((0.0, 0.0, 1.0), 0.0))
    floor_y = getattr(mod, 'FLOOR_Y', 0.0)
    items = []
    for p in mod.PARTS:
        g = world_sdf(p)
        if kind == 'cut':
            if not p.in_cut_scene:
                continue
            if p.cut:
                g = cut_by_plane(g, normal, offset)
        a, b = world_box(p)
        items.append((g, a - 0.07, b + 0.07))
    extra = getattr(mod, 'AO_EXTRA', None)

    def S(x, y, z):
        d = y - floor_y
        if extra is not None:
            d = np.minimum(d, extra(x, y, z))
        pts = np.stack([x, y, z], 1)
        for g, a, b in items:
            m = np.all((pts >= a) & (pts <= b), axis=1)
            if m.any():
                q = pts[m]
                d[m] = np.minimum(d[m], g(q[:, 0], q[:, 1], q[:, 2]))
        return d
    return S


def self_scene(p: Part):
    if p.self_extra is None:
        return p.sdf
    return lambda x, y, z: np.minimum(p.sdf(x, y, z), p.self_extra(x, y, z))


# ---- zona material -----------------------------------------------------------------------
def zones(p, f, v, n, h, iscut, plane):
    raw = np.zeros(len(v), np.float32)
    if p.cavity is not None:
        cav = p.cavity
        if p.frame == 'local':
            ox, oy, oz = p.origin
            cav = (lambda c: (lambda x, y, z: c(x + ox, y + oy, z + oz)))(p.cavity)
        raw = (np.clip(1.0 - np.abs(fpts(cav, v)) / (1.1 * h), 0, 1) > 0.35).astype(np.float32)
    mach = np.zeros(len(v), np.float32)
    if p.machined is not None:
        mach = p.machined(v[:, 0], v[:, 1], v[:, 2], n[:, 0], n[:, 1], n[:, 2]).astype(np.float32)
    cut = np.zeros(len(v), np.float32)
    if iscut:
        (nx, ny, nz), off = plane
        dist = v[:, 0] * nx + v[:, 1] * ny + v[:, 2] * nz + off
        facing = -(n[:, 0] * nx + n[:, 1] * ny + n[:, 2] * nz)
        cut = ((np.abs(dist) < 0.7 * h) & (facing > 0.85)).astype(np.float32)
        raw[cut > 0] = 0
        mach[cut > 0] = 0
    return raw, mach, cut


# ---- paket viewer ------------------------------------------------------------------------
class Pack:
    def __init__(self):
        self.manifest = {'meshes': []}
        self.blob = bytearray()

    def put(self, arr):
        while len(self.blob) % 4:
            self.blob.append(0)
        off = len(self.blob)
        self.blob.extend(arr.tobytes())
        return off

    def add(self, name, v, fc, nrm, ao, raw, mach, cut, meta):
        qmin = v.min(0)
        qmax = v.max(0)
        span = np.maximum(qmax - qmin, 1e-6)
        qp = np.round((v - qmin) / span * 65535).astype(np.uint16)
        qn = np.zeros((len(v), 4), np.int8)
        qn[:, :3] = np.round(np.clip(nrm, -1, 1) * 127).astype(np.int8)
        aux = aux_bytes(ao, raw, mach, cut)
        idx = fc.astype(np.uint16 if len(v) < 65536 else np.uint32)
        ent = {'name': name, 'v': int(len(v)), 'i': int(fc.size), 'qmin': qmin.tolist(), 'qmax': qmax.tolist(),
               'i32': bool(idx.dtype == np.uint32), **meta}
        ent['pos'] = self.put(qp)
        ent['nrm'] = self.put(qn)
        ent['aux'] = self.put(aux)
        ent['idx'] = self.put(idx)
        self.manifest['meshes'].append(ent)

    @staticmethod
    def baca(path):
        """Muat paket yang sudah ada (untuk bake sebagian: bagian lain disalin apa adanya)."""
        with open(path, encoding='utf-8') as fh:
            man = json.load(fh)
        p = Pack()
        p.blob = bytearray(zlib.decompress(base64.b64decode(man['z'])))
        p.manifest = {'meshes': man['meshes']}
        return p

    def salin(self, src, e):
        n = {'pos': e['v'] * 6, 'nrm': e['v'] * 4, 'aux': e['v'] * 4, 'idx': e['i'] * (4 if e['i32'] else 2)}
        ent = {k: v for k, v in e.items() if k not in n}
        for k in ('pos', 'nrm', 'aux', 'idx'):
            ent[k] = self.put(np.frombuffer(bytes(src.blob[e[k]:e[k] + n[k]]), np.uint8))
        self.manifest['meshes'].append(ent)

    def gabung(self, baru, hanya):
        """Paket lama + bagian `hanya` dari paket baru (urutan bagian dipertahankan)."""
        out, dipakai = Pack(), set()
        dasar = lambda nm: nm[:-4] if nm.endswith('_cut') else nm  # noqa: E731
        for e in self.manifest['meshes']:
            if dasar(e['name']) not in hanya:
                out.salin(self, e)
                continue
            for b in baru.manifest['meshes']:
                if b['name'] == e['name'] and b['name'] not in dipakai:
                    out.salin(baru, b)
                    dipakai.add(b['name'])
        for b in baru.manifest['meshes']:
            if b['name'] not in dipakai:
                out.salin(baru, b)
                dipakai.add(b['name'])
        return out

    def write(self, path, header):
        raw = bytes(self.blob)
        z = zlib.compress(raw, 9)
        man = dict(header, **self.manifest)
        man['bytes'] = len(raw)
        man['zbytes'] = len(z)
        man['z'] = base64.b64encode(z).decode('ascii')
        js = json.dumps(man, separators=(',', ':'))
        with open(path, 'w') as fh:
            fh.write(js)
        return len(js)


def aux_bytes(ao, raw, mach, cut):
    aux = np.zeros((len(ao), 4), np.uint8)
    for i, a in enumerate((ao, raw, mach, cut)):
        aux[:, i] = np.round(np.clip(a, 0, 1) * 255)
    return aux


# ---- GLB (glTF 2.0) ----------------------------------------------------------------------
def srgb_to_linear(hexstr):
    h = hexstr.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return out


def write_glb(path, entries, presets, scenes, generator, extras=None):
    """entries: list of dict(name, v, fc, n, aux, preset, origin, extras). extras: extras akar (mis. preset Tempa)."""
    bin_ = bytearray()
    views, accessors = [], []

    def view(data, target):
        while len(bin_) % 4:
            bin_.append(0)
        off = len(bin_)
        bin_.extend(data)
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data), 'target': target})
        return len(views) - 1

    def acc(view_i, ctype, count, typ, normalized=False, mn=None, mx=None):
        a = {'bufferView': view_i, 'componentType': ctype, 'count': int(count), 'type': typ}
        if normalized:
            a['normalized'] = True
        if mn is not None:
            a['min'], a['max'] = mn, mx
        accessors.append(a)
        return len(accessors) - 1

    mat_index, materials = {}, []
    for e in entries:
        pname = e['preset']
        if pname in mat_index:
            continue
        p = presets[pname]
        m = {'name': pname, 'pbrMetallicRoughness': {
            'baseColorFactor': srgb_to_linear(p['warna']) + [1.0],
            'metallicFactor': float(p.get('metal', 0.0)), 'roughnessFactor': float(p.get('rough', 0.5))},
            'extras': {'preset_realisme': pname}}
        if p.get('cc', 0) > 0:
            m['extensions'] = {'KHR_materials_clearcoat': {'clearcoatFactor': float(p['cc']),
                                                           'clearcoatRoughnessFactor': float(p.get('ccr', 0.3))}}
        mat_index[pname] = len(materials)
        materials.append(m)

    meshes, nodes = [], []
    for e in entries:
        v = e['v'].astype(np.float32)
        n = e['n'].astype(np.float32)
        aux = e['aux']
        col = np.zeros((len(v), 4), np.uint8)
        col[:, 0] = col[:, 1] = col[:, 2] = aux[:, 0]
        col[:, 3] = 255
        idx = e['fc'].reshape(-1)
        big = len(v) >= 65536
        idx = idx.astype(np.uint32 if big else np.uint16)
        attrs = {
            'POSITION': acc(view(v.tobytes(), 34962), 5126, len(v), 'VEC3', mn=v.min(0).tolist(), mx=v.max(0).tolist()),
            'NORMAL': acc(view(n.tobytes(), 34962), 5126, len(v), 'VEC3'),
            'COLOR_0': acc(view(col.tobytes(), 34962), 5121, len(v), 'VEC4', normalized=True),
            '_AUX': acc(view(aux.tobytes(), 34962), 5121, len(v), 'VEC4', normalized=True),
        }
        ind = acc(view(idx.tobytes(), 34963), 5125 if big else 5123, len(idx), 'SCALAR')
        meshes.append({'name': e['name'], 'primitives': [{'attributes': attrs, 'indices': ind,
                                                          'material': mat_index[e['preset']]}]})
        node = {'name': e['name'], 'mesh': len(meshes) - 1, 'extras': e.get('extras', {})}
        if any(abs(c) > 0 for c in e.get('origin', (0, 0, 0))):
            node['translation'] = [float(c) for c in e['origin']]
        nodes.append(node)

    name_to_node = {nd['name']: i for i, nd in enumerate(nodes)}
    gl_scenes = [{'name': s, 'nodes': [name_to_node[nm] for nm in names if nm in name_to_node]} for s, names in scenes]
    doc = {
        'asset': {'version': '2.0', 'generator': generator},
        'extensionsUsed': ['KHR_materials_clearcoat'] if any('extensions' in m for m in materials) else [],
        'scene': 0, 'scenes': gl_scenes, 'nodes': nodes, 'meshes': meshes, 'materials': materials,
        'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}],
    }
    if not doc['extensionsUsed']:
        del doc['extensionsUsed']
    if extras:
        doc['extras'] = extras
    js = json.dumps(doc, separators=(',', ':')).encode('utf-8')
    js += b' ' * ((4 - len(js) % 4) % 4)
    while len(bin_) % 4:
        bin_.append(0)
    total = 12 + 8 + len(js) + 8 + len(bin_)
    with open(path, 'wb') as fh:
        fh.write(struct.pack('<III', 0x46546C67, 2, total))
        fh.write(struct.pack('<II', len(js), 0x4E4F534A))
        fh.write(js)
        fh.write(struct.pack('<II', len(bin_), 0x004E4942))
        fh.write(bytes(bin_))


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def muat_mesin(nama):
    """Modul definisi mesin: nama di folder mesin/ atau path .py (mis. produksi/<mesin>/agensi/produksi/tempa/<id>.py)."""
    if nama.endswith('.py'):
        path = os.path.abspath(nama)
        spec = importlib.util.spec_from_file_location('tempa_mesin_' + os.path.splitext(os.path.basename(path))[0], path)
        mod = importlib.util.module_from_spec(spec)
        sys.path.insert(0, os.path.dirname(path))
        spec.loader.exec_module(mod)
        return mod
    return importlib.import_module('mesin.' + nama)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('mesin', help='nama modul di folder mesin/ (mis. shinko_gj_80_25) atau path file .py definisi mesin')
    ap.add_argument('--out', default='', help='folder keluaran (bawaan: scripts/out/, atau out/ di samping file .py)')
    ap.add_argument('--glb', action='store_true', help='tulis juga <id>.glb')
    ap.add_argument('--tanpa-lite', action='store_true', help='lewati paket lite (HP)')
    ap.add_argument('--hanya', default='', help='bagian dipisah koma: hanya bagian ini dibake ulang, sisanya disalin dari paket sebelumnya')
    ap.add_argument('--riwayat', type=int, default=5, help='jumlah versi lama yang disimpan di out/riwayat (0 = tanpa arsip)')
    args = ap.parse_args()

    mod = muat_mesin(args.mesin)
    if not args.out:
        args.out = os.path.join(os.path.dirname(os.path.abspath(args.mesin)), 'out') if args.mesin.endswith('.py') else os.path.join(HERE, 'out')
    os.makedirs(args.out, exist_ok=True)
    gi = os.path.join(args.out, '.gitignore')
    if not os.path.exists(gi):  # folder kerja: hasil terpilih dipindah integrator ke model/ dengan SHA-256
        with open(gi, 'w', encoding='utf-8') as f:
            f.write('*\n')
    with open(os.path.join(HERE, '..', 'references', 'preset-material.json'), encoding='utf-8') as f:
        presets = json.load(f)['preset']
    presets.update(getattr(mod, 'PRESET_TAMBAHAN', {}))  # preset khusus mesin (warna dari foto seri itu)
    only = {s for s in args.hanya.split(',') if s}
    plane = getattr(mod, 'CUT_PLANE', ((0.0, 0.0, 1.0), 0.0))
    packs = {'full': Pack()} if args.tanpa_lite else {'full': Pack(), 'lite': Pack()}
    glb_entries, report = [], []
    SF, SC = scene_fn(mod, 'full'), scene_fn(mod, 'cut')
    t_all = time.time()

    for p in mod.PARTS:
        if p.preset not in presets:
            sys.exit(f'Preset "{p.preset}" untuk {p.name} tidak ada di preset-material.json')
        if only and p.name not in only:
            continue
        variants = [(p.name, p.sdf, p.bmin, p.bmax, p.target, False)]
        if p.cut:
            (nx, ny, nz), off = plane
            bmin, bmax = list(p.bmin), list(p.bmax)
            axis = int(np.argmax(np.abs([nx, ny, nz])))
            if np.isclose(abs([nx, ny, nz][axis]), 1.0):
                lim = -off * np.sign([nx, ny, nz][axis])
                if [nx, ny, nz][axis] > 0:
                    bmin[axis] = max(bmin[axis], lim - 0.004)
                else:
                    bmax[axis] = min(bmax[axis], lim + 0.004)
            variants.append((p.name + '_cut', cut_by_plane(p.sdf, (nx, ny, nz), off), tuple(bmin), tuple(bmax),
                             p.cut_target or int(p.target * 0.62), True))
        for vname, f, bmin, bmax, target, iscut in variants:
            print(vname, flush=True)
            v0, f0, t_mc = mc_part(f, bmin, bmax, p.h)
            S = self_scene(p) if p.ao == 'self' else (SC if iscut else SF)
            meta = {'preset': p.preset, 'frame': p.frame, 'origin': list(p.origin), 'variant': 'cut' if iscut else 'full'}
            keep_detail = p.name in getattr(mod, 'KEEP_FULL_IN_LITE', ())
            for pk, pack in packs.items():
                if pk == 'lite' and keep_detail:
                    continue
                t = target if pk == 'full' else int(target * LITE)
                v, fc, n = finish(f, v0, f0, p.h, t)
                planes = list(getattr(mod, 'MACHINED_PLANES', {}).get(p.name, ()))
                if planes and iscut:
                    axis = int(np.argmax(np.abs(plane[0])))
                    direction = plane[0][axis]
                    if abs(direction) == 1:
                        planes.append((axis, -plane[1] / direction, -direction))
                if planes:
                    v, fc, n = planar_normals(v, fc, n, planes, p.h * 0.55)
                if p.frame == 'local' and p.ao == 'scene':
                    o = np.asarray(p.origin, np.float32)
                    ao = bake_ao(v + o, n, S, fc)
                else:
                    ao = bake_ao(v, n, S, fc)
                raw, mach, cut = zones(p, f, v, n, p.h, iscut, plane)
                pack.add(vname, v, fc, n, ao, raw, mach, cut, meta)
                if keep_detail and pk == 'full' and 'lite' in packs:
                    packs['lite'].add(vname, v, fc, n, ao, raw, mach, cut, meta)
                print(f'   {pk}: {len(fc)} segitiga, {len(v)} vertex', flush=True)
                if pk == 'full':
                    report.append({'mesh': vname, 'voxel_m': p.h, 'mc_s': round(t_mc, 2), 'segitiga': int(len(fc)),
                                   'vertex': int(len(v)), 'preset': p.preset})
                    if args.glb:
                        glb_entries.append({'name': vname, 'v': v, 'fc': fc, 'n': n,
                                            'aux': aux_bytes(ao, raw, mach, cut), 'preset': p.preset,
                                            'origin': p.origin if p.frame == 'local' else (0, 0, 0),
                                            'extras': {'bagian': p.name, 'varian': meta['variant'], 'frame': p.frame,
                                                       'preset': p.preset}})

    used = sorted({p.preset for p in mod.PARTS} | set(getattr(mod, 'PRESET_TAMBAHAN', {})))
    header = {'id': mod.ID, 'judul': getattr(mod, 'TITLE', mod.ID), 'cut_plane': [list(plane[0]), plane[1]],
              'aux': ['ao', 'kasar', 'mesin', 'potong'], 'preset': {k: presets[k] for k in used if k in presets}}
    outputs = {}
    nama = {pk: os.path.join(args.out, mod.ID + ('.json' if pk == 'full' else '-lite.json')) for pk in ('full', 'lite')}
    lama = {pk: Pack.baca(fn) for pk, fn in nama.items() if only and os.path.exists(fn)}
    if only and 'full' not in lama:
        sys.exit('Bake sebagian (--hanya) butuh paket penuh sebelumnya. Jalankan bake penuh dulu.')
    sebelumnya = arsipkan(args.out, mod.ID, args.riwayat)
    if sebelumnya:
        print(f'versi lama disimpan: riwayat/{sebelumnya}', flush=True)
    for pk in ('full', 'lite'):
        pack = packs.get(pk)
        if pack is None and pk in lama:
            pack = lama[pk]  # --hanya --tanpa-lite: paket HP lama dipertahankan (bagian yang direvisi belum ikut)
            print('peringatan: paket lite tidak dibake ulang; bagian yang direvisi masih versi lama di HP', flush=True)
        elif pack is not None and pk in lama:
            pack = lama[pk].gabung(pack, only)
        if pack is None:
            continue
        fn = nama[pk]
        size = pack.write(fn, header)
        outputs[os.path.basename(fn)] = {'bytes': size, 'sha256': sha256(fn)}
        print(f'{pk}: {fn} ({size} byte)', flush=True)
    if only and args.glb:
        print('GLB hanya dibuat dari bake penuh; jalankan lagi tanpa --hanya untuk GLB yang cocok', flush=True)
    if args.glb and glb_entries and not only:
        names_full = [e['name'] for e in glb_entries if not e['name'].endswith('_cut')]
        cut_parts = {p.name for p in mod.PARTS if p.cut}
        hidden = {p.name for p in mod.PARTS if not p.in_cut_scene}
        names_cut = [e['name'] for e in glb_entries
                     if e['name'].endswith('_cut') or (e['name'] not in cut_parts and e['name'] not in hidden)]
        fn = os.path.join(args.out, mod.ID + '.glb')
        write_glb(fn, glb_entries, presets, [('rakitan', names_full), ('potongan', names_cut)],
                  'OrangMesin Tempa bake.py', extras={'tempa': {k: header[k] for k in ('id', 'judul', 'cut_plane', 'aux', 'preset')}})
        outputs[os.path.basename(fn)] = {'bytes': os.path.getsize(fn), 'sha256': sha256(fn)}
        print(f'glb: {fn}', flush=True)

    import skimage
    rep = {'mesin': mod.ID, 'judul': getattr(mod, 'TITLE', ''), 'durasi_s': round(time.time() - t_all, 1),
           'alat': {'python': platform.python_version(), 'numpy': np.__version__, 'scikit-image': skimage.__version__,
                    'pyfqmr': getattr(pyfqmr, '__version__', '?')},
           'lite_rasio': LITE, 'mesh': report, 'keluaran': outputs,
           'waktu': time.strftime('%Y-%m-%d %H:%M:%S'), 'hanya': sorted(only) or None, 'versi_sebelumnya': sebelumnya,
           'sumber': info_sumber(mod.__file__, os.path.splitext(mod.__file__)[0] + '.js'),
           'catatan': 'Rekonstruksi visual; status bukti per bagian ada di modul mesin dan viewer.'}
    with open(os.path.join(args.out, mod.ID + '.laporan.json'), 'w') as fh:
        json.dump(rep, fh, indent=1, ensure_ascii=False)
    print('selesai dalam', rep['durasi_s'], 's')


if __name__ == '__main__':
    main()
