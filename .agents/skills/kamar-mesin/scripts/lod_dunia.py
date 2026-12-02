#!/usr/bin/env python3
"""LOD dunia: paket Tempa (json) → paket ringan untuk kamar mesin, format paket sama (TempaModel.decodePack).

    python3 .agents/skills/kamar-mesin/scripts/lod_dunia.py <paket-tempa.json> <keluaran.json> \
        [--segitiga 16000] [--buang impeller] [--tanpa-potong]

Bentuk tidak diubah selain penyederhanaan (QEM, pyfqmr). AO dan zona material (aux) serta normal diambil dari
vertex asli terdekat agar tampilan Tempa tetap konsisten. Mesh potongan (_cut) dibuang karena dunia tidak memotong mesin.
"""
import argparse, base64, hashlib, json, os, sys, zlib
import numpy as np
from scipy.spatial import cKDTree
import pyfqmr

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.normpath(os.path.join(HERE, '..', '..', 'tempa', 'scripts')))
from bake import Pack  # noqa: E402

BIN = ('name', 'v', 'i', 'qmin', 'qmax', 'i32', 'pos', 'nrm', 'aux', 'idx')


def urai(blob, e):
    qp = np.frombuffer(bytes(blob[e['pos']:e['pos'] + e['v'] * 6]), np.uint16).reshape(-1, 3).astype(np.float64)
    mn, mx = np.array(e['qmin']), np.array(e['qmax'])
    v = mn + qp / 65535.0 * (mx - mn)
    n = np.frombuffer(bytes(blob[e['nrm']:e['nrm'] + e['v'] * 4]), np.int8).reshape(-1, 4)[:, :3].astype(np.float64) / 127.0
    a = np.frombuffer(bytes(blob[e['aux']:e['aux'] + e['v'] * 4]), np.uint8).reshape(-1, 4).astype(np.float64) / 255.0
    dt = np.uint32 if e['i32'] else np.uint16
    f = np.frombuffer(bytes(blob[e['idx']:e['idx'] + e['i'] * (4 if e['i32'] else 2)]), dt).reshape(-1, 3).astype(np.int64)
    return v, n, a, f


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('masuk'); ap.add_argument('keluar')
    ap.add_argument('--segitiga', type=int, default=16000)
    ap.add_argument('--buang', default='impeller', help='mesh yang dibuang, dipisah koma (bagian dalam yang tak terlihat)')
    a = ap.parse_args()
    src = open(a.masuk, 'rb').read()
    man = json.loads(src)
    pk = Pack.baca(a.masuk)
    buang = {x for x in a.buang.split(',') if x}
    pilih = [e for e in pk.manifest['meshes'] if not e['name'].endswith('_cut') and e['name'] not in buang]
    total = sum(e['i'] // 3 for e in pilih)
    rasio = min(1.0, a.segitiga / max(total, 1))
    out, lap = Pack(), []
    for e in pilih:
        v, n, ax, f = urai(pk.blob, e)
        target = max(160, int(round(len(f) * rasio)))
        s = pyfqmr.Simplify()
        s.setMesh(v.astype(np.float64), f.astype(np.int32))
        s.simplify_mesh(target_count=target, aggressiveness=7, preserve_border=False, max_iterations=200, verbose=False)
        v2, f2, _ = s.getMesh()
        _, idx = cKDTree(v).query(v2)
        n2 = n[idx]
        n2 /= np.maximum(np.linalg.norm(n2, axis=1, keepdims=True), 1e-9)
        a2 = ax[idx]
        meta = {k: val for k, val in e.items() if k not in BIN}
        out.add(e['name'], v2.astype(np.float32), f2.astype(np.int64), n2, a2[:, 0], a2[:, 1], a2[:, 2], a2[:, 3], meta)
        lap.append({'mesh': e['name'], 'segitiga_asal': len(f), 'segitiga': int(len(f2))})
    head = {k: man[k] for k in man if k not in ('meshes', 'bytes', 'zbytes', 'z')}
    head.update({'lod': 'dunia', 'sumber_sha256': hashlib.sha256(src).hexdigest(), 'rasio': round(rasio, 4)})
    n = out.write(a.keluar, head)
    print(json.dumps({'keluaran': a.keluar, 'bytes': n, 'segitiga': sum(x['segitiga'] for x in lap), 'mesh': lap}, ensure_ascii=False))


if __name__ == '__main__':
    main()
