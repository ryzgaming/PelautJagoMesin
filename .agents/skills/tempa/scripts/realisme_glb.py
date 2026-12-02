#!/usr/bin/env python3
"""Tempa · realisme GLB: REVISI model yang sudah ada (GLB dari Blender atau alat lain) tanpa mengubah bentuknya.

Menambahkan ke setiap primitive atribut `_AUX` = [ao, kasar, mesin, potong] (u8 ternormalisasi) dan preset
material Tempa, lalu menulis GLB baru. Node, nama, transform, UV, material asli, tekstur dan animasi tetap
utuh, jadi viewer lama tetap bisa membuka hasilnya; viewer yang memakai TempaMaterial mendapat bayangan
celah, kotoran di sudut, variasi cat dan pantulan yang diredam di celah.

Pakai:
    python3 realisme_glb.py <id>.impor.json [--out DIR] [--riwayat 5]

Definisi <id>.impor.json (dibuat `tempa.py impor`):
    {"jenis": "impor-glb", "id": "...", "judul": "...", "sumber": "<path GLB relatif ke file ini>",
     "ao": {"skala": "auto", "sampel": 3000000, "lantai": true},
     "potong": {"n": [0, 0, 1], "w": null},
     "peta": [{"cocok": "(?i)bolt|nut|washer", "preset": "baja_seng", "zona": null}]}
`peta` dicocokkan ke nama node, mesh dan material (aturan pertama yang cocok menang). Tanpa aturan,
preset diturunkan dari material asli: metalness >= 0.45 -> logam, selain itu cat; warna asli dipertahankan.

Kebutuhan: numpy, scipy (ikut terpasang bersama scikit-image).
"""
import argparse
import json
import os
import re
import struct
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from riwayat import arsipkan, info_sumber, sha256  # noqa: E402

try:
    from scipy.spatial import cKDTree
except ImportError as e:  # pragma: no cover
    sys.exit(f'Butuh scipy: pip install scipy ({e})')

AO_D = np.array([0.004, 0.010, 0.020, 0.034, 0.055])   # sama dengan bake.py (meter, sebelum skala)
AO_W = np.array([0.10, 0.20, 0.25, 0.25, 0.20])
COMP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
JSON_T, BIN_T = 0x4E4F534A, 0x004E4942


# ------------------------------------------------------------------ GLB baca/tulis
def baca_glb(path):
    with open(path, 'rb') as f:
        b = f.read()
    if b.startswith(b'version https://git-lfs'):
        sys.exit(f'{path} masih pointer Git LFS. Jalankan: git lfs pull --include="{os.path.relpath(path)}"')
    if b[:4] != b'glTF':
        sys.exit(f'{path} bukan GLB (glTF biner). Ekspor ulang sebagai .glb dari Blender/alat asal.')
    total = struct.unpack('<I', b[8:12])[0]
    off, doc, bin_ = 12, None, bytearray()
    while off < total:
        ln, typ = struct.unpack('<II', b[off:off + 8])
        if typ == JSON_T:
            doc = json.loads(b[off + 8:off + 8 + ln])
        elif typ == BIN_T:
            bin_ = bytearray(b[off + 8:off + 8 + ln])
        off += 8 + ln
    req = set(doc.get('extensionsRequired', []))
    if req & {'KHR_draco_mesh_compression', 'EXT_meshopt_compression', 'KHR_mesh_quantization'}:
        sys.exit(f'GLB memakai kompresi {sorted(req)}; ekspor ulang tanpa kompresi untuk direvisi Tempa.')
    if any('uri' in bf for bf in doc.get('buffers', [])):
        sys.exit('GLB merujuk buffer eksternal; ekspor ulang sebagai satu berkas .glb.')
    return doc, bin_


def tulis_glb(path, doc, bin_):
    while len(bin_) % 4:
        bin_.append(0)
    doc['buffers'][0]['byteLength'] = len(bin_)
    js = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
    js += b' ' * ((4 - len(js) % 4) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack('<II', len(js), JSON_T))
        f.write(js)
        f.write(struct.pack('<II', len(bin_), BIN_T))
        f.write(bin_)


def accessor(doc, bin_, i, as_float=True):
    a = doc['accessors'][i]
    if 'sparse' in a:
        raise ValueError(f'accessor {i} sparse belum didukung')
    dt = np.dtype(COMP[a['componentType']])
    nc, n = NCOMP[a['type']], a['count']
    if 'bufferView' not in a:
        arr = np.zeros((n, nc), dt)
    else:
        bv = doc['bufferViews'][a['bufferView']]
        start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = bv.get('byteStride') or dt.itemsize * nc
        arr = np.ndarray((n, nc), dt, buffer=bin_, offset=start, strides=(stride, dt.itemsize)).copy()
    if not as_float:
        return arr
    out = arr.astype(np.float64)
    if a.get('normalized') and dt.kind in 'iu':
        out /= float(np.iinfo(dt).max)
    return out


def tambah_aux(doc, bin_, aux):
    while len(bin_) % 4:
        bin_.append(0)
    off = len(bin_)
    bin_.extend(aux.tobytes())
    doc['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': int(aux.nbytes), 'target': 34962})
    doc['accessors'].append({'bufferView': len(doc['bufferViews']) - 1, 'componentType': 5121, 'normalized': True,
                             'count': int(len(aux)), 'type': 'VEC4'})
    return len(doc['accessors']) - 1


# ------------------------------------------------------------------ geometri
def mat_node(nd):
    if 'matrix' in nd:
        return np.array(nd['matrix'], np.float64).reshape(4, 4).T
    x, y, z, w = nd.get('rotation', [0, 0, 0, 1])
    r = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    m = np.eye(4)
    m[:3, :3] = r * np.array(nd.get('scale', [1, 1, 1]), np.float64)[None, :]
    m[:3, 3] = nd.get('translation', [0, 0, 0])
    return m


def instansi(doc):
    """(node, mesh, matriks dunia) untuk setiap node bermesh di scene utama."""
    hasil = []

    def jalan(i, induk):
        nd = doc['nodes'][i]
        m = induk @ mat_node(nd)
        if 'mesh' in nd:
            hasil.append((i, nd['mesh'], m))
        for c in nd.get('children', []):
            jalan(c, m)

    for i in doc['scenes'][doc.get('scene', 0)]['nodes']:
        jalan(i, np.eye(4))
    return hasil


def normal_vertex(v, fc):
    n = np.zeros_like(v)
    fn = np.cross(v[fc[:, 1]] - v[fc[:, 0]], v[fc[:, 2]] - v[fc[:, 0]])
    for k in range(3):
        np.add.at(n, fc[:, k], fn)
    ln = np.linalg.norm(n, axis=1, keepdims=True)
    return n / np.maximum(ln, 1e-12)


def ratakan(val, fc, iters=3):
    """Perataan Laplacian sederhana di mesh (sama seperti bake.py)."""
    n = len(val)
    a = np.concatenate([fc[:, 0], fc[:, 1], fc[:, 2], fc[:, 1], fc[:, 2], fc[:, 0]])
    b = np.concatenate([fc[:, 1], fc[:, 2], fc[:, 0], fc[:, 0], fc[:, 1], fc[:, 2]])
    deg = np.bincount(a, minlength=n).astype(np.float64)
    for _ in range(iters):
        s = np.bincount(a, weights=val[b], minlength=n)
        val = 0.5 * val + 0.5 * np.where(deg > 0, s / np.maximum(deg, 1), val)
    return val


# ------------------------------------------------------------------ preset
def lin_ke_hex(c):
    out = []
    for x in c[:3]:
        x = min(max(float(x), 0.0), 1.0)
        s = x * 12.92 if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
        out.append(round(s * 255))
    return '#%02x%02x%02x' % tuple(out)


def slug(s):
    return re.sub(r'[^a-z0-9]+', '_', (s or '').lower()).strip('_')[:40] or 'tanpa_nama'


def preset_dari_material(i, m, bersama):
    pbr = m.get('pbrMetallicRoughness', {})
    metal = float(pbr.get('metallicFactor', 1.0))
    rough = float(pbr.get('roughnessFactor', 1.0))
    logam = metal >= 0.45
    p = dict(bersama['baja_tahan_karat' if logam else 'cat_mesin'])
    p.update({'warna': lin_ke_hex(pbr.get('baseColorFactor', [1, 1, 1, 1])), 'rough': round(min(max(rough, 0.05), 1.0), 3),
              'metal': round(metal, 3), 'asal_material': m.get('name', f'material {i}')})
    if not logam and rough > 0.75:
        p['cc'] = 0.0  # permukaan sangat kasar (karet, gasket): tanpa lapisan bening
    return f'm{i:02d}_{slug(m.get("name"))}', p


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('definisi', help='<id>.impor.json')
    ap.add_argument('--out', default='', help='folder keluaran (bawaan: out/ di samping definisi)')
    ap.add_argument('--riwayat', type=int, default=5)
    args = ap.parse_args()
    t0 = time.time()
    dpath = os.path.abspath(args.definisi)
    with open(dpath, encoding='utf-8') as f:
        d = json.load(f)
    mid = d['id']
    src = os.path.normpath(os.path.join(os.path.dirname(dpath), d['sumber']))
    out = args.out or os.path.join(os.path.dirname(dpath), 'out')
    os.makedirs(out, exist_ok=True)
    gi = os.path.join(out, '.gitignore')
    if not os.path.exists(gi):
        with open(gi, 'w', encoding='utf-8') as f:
            f.write('*\n')
    with open(os.path.join(HERE, '..', 'references', 'preset-material.json'), encoding='utf-8') as f:
        bersama = json.load(f)['preset']

    print('membaca', src, flush=True)
    doc, bin_ = baca_glb(src)
    for m in doc['meshes']:
        for p in m['primitives']:
            if '_AUX' in p['attributes']:
                sys.exit('GLB sumber sudah berisi _AUX (hasil Tempa). Arahkan "sumber" ke GLB asli.')

    # --- kumpulkan primitive dalam koordinat dunia
    prims = {}   # (mesh, prim) -> data lokal
    kepunyaan = {}  # (mesh, prim) -> nama node pertama
    inst = instansi(doc)
    for ni, mi, mw in inst:
        for pi, p in enumerate(doc['meshes'][mi]['primitives']):
            key = (mi, pi)
            kepunyaan.setdefault(key, doc['nodes'][ni].get('name') or f'node{ni}')
            if key in prims or p.get('mode', 4) != 4:
                continue
            v = accessor(doc, bin_, p['attributes']['POSITION'])
            fc = (accessor(doc, bin_, p['indices'], as_float=False).reshape(-1, 3).astype(np.int64)
                  if 'indices' in p else np.arange(len(v)).reshape(-1, 3))
            n = (accessor(doc, bin_, p['attributes']['NORMAL']) if 'NORMAL' in p['attributes'] else normal_vertex(v, fc))
            prims[key] = {'v': v, 'n': n, 'fc': fc, 'ao': np.zeros(len(v)), 'cnt': 0}
    dunia = []
    for ni, mi, mw in inst:
        for pi, _ in enumerate(doc['meshes'][mi]['primitives']):
            pr = prims.get((mi, pi))
            if pr is None:
                continue
            r3 = mw[:3, :3]
            vw = pr['v'] @ r3.T + mw[:3, 3]
            nw = pr['n'] @ np.linalg.inv(r3)
            nw /= np.maximum(np.linalg.norm(nw, axis=1, keepdims=True), 1e-12)
            dunia.append(((mi, pi), vw, nw, pr['fc']))
    if not dunia:
        sys.exit('Tidak ada mesh segitiga di scene utama GLB.')
    allv = np.concatenate([x[1] for x in dunia])
    lo, hi = allv.min(0), allv.max(0)
    diag = float(np.linalg.norm(hi - lo))

    # --- sampel permukaan (berbobot luas) untuk jarak terdekat
    tri = np.concatenate([x[1][x[3]] for x in dunia])                     # (T, 3, 3)
    area = 0.5 * np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
    A = float(area.sum())
    cfg = d.get('ao', {})
    skala_diag = float(np.clip(diag / 1.6, 0.6, 8.0))
    # sampel cukup rapat agar jarak AO terkecil >= 2,5x jarak antar-sampel; dibatasi demi RAM PC biasa
    perlu = A * (2.5 / (AO_D[0] * skala_diag)) ** 2
    N = int(cfg['sampel']) if str(cfg.get('sampel', 'auto')) != 'auto' else int(np.clip(perlu, 1_000_000, 6_000_000))
    rng = np.random.default_rng(7)
    pick = rng.choice(len(tri), size=N, p=area / A)
    r1, r2 = np.sqrt(rng.random(N)), rng.random(N)
    t = tri[pick]
    samp = (1 - r1)[:, None] * t[:, 0] + (r1 * (1 - r2))[:, None] * t[:, 1] + (r1 * r2)[:, None] * t[:, 2]
    samp = np.concatenate([samp, allv]).astype(np.float32)
    jarak_sampel = float(np.sqrt(A / N))
    skala = cfg.get('skala', 'auto')
    skala = skala_diag if skala == 'auto' else float(skala)
    skala = max(skala, 2.5 * jarak_sampel / AO_D[0])
    dists = AO_D * skala
    print(f'{len(dunia)} primitive, {len(allv)} vertex, {len(tri)} segitiga, luas {A:.2f}, diag {diag:.2f}; '
          f'sampel {N} (jarak ±{jarak_sampel * 1000:.1f} mm), AO {np.round(dists * 1000, 1).tolist()} mm', flush=True)
    del tri, t
    tree = cKDTree(samp)
    lantai = bool(cfg.get('lantai', True))

    # --- AO per vertex (dunia), dirata-rata bila satu mesh dipakai beberapa node
    for key, vw, nw, fc in dunia:
        occ = np.zeros(len(vw))
        for dd, w in zip(dists, AO_W):
            q = vw + nw * dd
            dist, _ = tree.query(q, k=1, workers=-1)
            if lantai:
                dist = np.minimum(dist, np.maximum(q[:, 1] - lo[1], 0.0))
            occ += w * np.clip((dd - dist) / dd, 0, 1)
        prims[key]['ao'] += np.clip(1 - occ, 0, 1) ** 1.25
        prims[key]['cnt'] += 1
    print(f'AO selesai ({time.time() - t0:.1f} s)', flush=True)

    # --- preset: aturan peta > material asli
    aturan = [(re.compile(r['cocok']), r) for r in d.get('peta', [])]
    dipakai, ringkas = {}, {}
    mat_preset = {}
    for i, m in enumerate(doc.get('materials', [])):
        mat_preset[i] = preset_dari_material(i, m, bersama)
    for key, pr in prims.items():
        mi, pi = key
        p = doc['meshes'][mi]['primitives'][pi]
        mat = doc.get('materials', [])[p['material']] if 'material' in p else {}
        nama = ' '.join(filter(None, [kepunyaan.get(key), doc['meshes'][mi].get('name'), mat.get('name')]))
        zona = None
        pname, pobj = mat_preset.get(p.get('material'), ('cat_mesin', dict(bersama['cat_mesin'])))
        for rx, r in aturan:
            if rx.search(nama):
                if isinstance(r.get('preset'), dict):
                    pname, pobj = 'aturan_' + slug(r['cocok']), r['preset']
                elif r.get('preset'):
                    pname, pobj = r['preset'], bersama[r['preset']]
                zona = r.get('zona')
                break
        dipakai[pname] = pobj
        ringkas[pname] = ringkas.get(pname, 0) + 1
        ao = ratakan(pr['ao'] / max(pr['cnt'], 1), pr['fc'], 3)
        aux = np.zeros((len(ao), 4), np.uint8)
        aux[:, 0] = np.round(np.clip(ao, 0, 1) * 255)
        if zona == 'kasar':
            aux[:, 1] = 255
        elif zona == 'mesin':
            aux[:, 2] = 255
        p['attributes']['_AUX'] = tambah_aux(doc, bin_, aux)
        p.setdefault('extras', {})['tempa_preset'] = pname

    for ni, mi, _ in inst:   # node -> preset primitive pertama (dibaca GLTFLoader sebagai userData)
        p0 = doc['meshes'][mi]['primitives'][0]
        if 'extras' in p0:
            doc['nodes'][ni].setdefault('extras', {})['preset'] = p0['extras']['tempa_preset']
    pot = d.get('potong') or {}
    tengah = (lo + hi) / 2
    n_pot = pot.get('n', [0, 0, 1])
    w_pot = pot.get('w')
    if w_pot is None:
        w_pot = -float(np.dot(n_pot, tengah))
    doc.setdefault('extras', {})['tempa'] = {
        'id': mid, 'judul': d.get('judul', mid), 'aux': ['ao', 'kasar', 'mesin', 'potong'], 'preset': dipakai,
        'cut_plane': [n_pot, w_pot], 'jenis': 'impor-glb',
        'sumber': {'berkas': os.path.basename(src), 'sha256': sha256(src)},
    }

    sebelumnya = arsipkan(out, mid, args.riwayat)
    if sebelumnya:
        print(f'versi lama disimpan: riwayat/{sebelumnya}', flush=True)
    fn = os.path.join(out, mid + '.glb')
    tulis_glb(fn, doc, bin_)
    rep = {'mesin': mid, 'judul': d.get('judul', mid), 'jenis': 'impor-glb', 'durasi_s': round(time.time() - t0, 1),
           'waktu': time.strftime('%Y-%m-%d %H:%M:%S'), 'versi_sebelumnya': sebelumnya,
           'sumber': dict(info_sumber(dpath), glb=os.path.relpath(src, os.path.dirname(dpath)), glb_sha256=sha256(src)),
           'statistik': {'primitive': len(prims), 'vertex': int(len(allv)), 'luas_m2': round(A, 3), 'diag_m': round(diag, 3),
                         'sampel': N, 'jarak_sampel_mm': round(jarak_sampel * 1000, 2), 'ao_mm': np.round(dists * 1000, 1).tolist()},
           'preset_dipakai': ringkas,
           'keluaran': {os.path.basename(fn): {'bytes': os.path.getsize(fn), 'sha256': sha256(fn)}},
           'catatan': 'Bentuk tidak diubah; hanya atribut _AUX dan extras preset yang ditambahkan. Status bukti mengikuti paket sumber.'}
    with open(os.path.join(out, mid + '.laporan.json'), 'w', encoding='utf-8') as f:
        json.dump(rep, f, indent=1, ensure_ascii=False)
    print(f'glb: {fn} ({os.path.getsize(fn)} byte)\nselesai dalam {rep["durasi_s"]} s', flush=True)


if __name__ == '__main__':
    main()
