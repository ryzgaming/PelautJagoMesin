"""Tempa · riwayat versi hasil bake (dipakai bake.py dan realisme_glb.py).

Sebelum hasil baru ditulis, hasil lama dipindah ke out/riwayat/<waktu>/ supaya revisi bisa dibandingkan
(`tempa.py banding`) dan dikembalikan. Folder out/ adalah folder kerja yang diabaikan Git; hasil terpilih
tetap diserahkan ke integrator dengan SHA-256.
"""
import hashlib
import os
import shutil
import subprocess
import time

BERKAS = ('{id}.json', '{id}-lite.json', '{id}.glb', '{id}.laporan.json')


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def arsipkan(out, mid, simpan=5):
    """Pindahkan hasil lama <mid> ke out/riwayat/<waktu>/; simpan `simpan` versi terakhir. Kembalikan label atau None."""
    ada = [os.path.join(out, b.format(id=mid)) for b in BERKAS]
    ada = [p for p in ada if os.path.exists(p)]
    if not ada or simpan <= 0:
        return None
    label = time.strftime('%Y%m%d-%H%M%S', time.localtime(os.path.getmtime(ada[0])))
    akar = os.path.join(out, 'riwayat')
    tujuan, n = os.path.join(akar, label), 2
    while os.path.exists(tujuan):
        tujuan, n = os.path.join(akar, f'{label}-{n}'), n + 1
    os.makedirs(tujuan)
    for p in ada:
        shutil.move(p, os.path.join(tujuan, os.path.basename(p)))
    versi = sorted(d for d in os.listdir(akar) if os.path.isdir(os.path.join(akar, d)) and _milik(akar, d, mid))
    for lama in versi[:-simpan]:
        shutil.rmtree(os.path.join(akar, lama), ignore_errors=True)
    return os.path.basename(tujuan)


def _milik(akar, d, mid):
    return any(os.path.exists(os.path.join(akar, d, b.format(id=mid))) for b in BERKAS)


def daftar(out, mid):
    """Versi lama mesin `mid` (terbaru dulu): label, waktu, berkas."""
    akar = os.path.join(out, 'riwayat')
    if not os.path.isdir(akar):
        return []
    hasil = []
    for d in sorted(os.listdir(akar), reverse=True):
        p = os.path.join(akar, d)
        if os.path.isdir(p) and _milik(akar, d, mid):
            hasil.append({'label': d, 'berkas': sorted(os.listdir(p))})
    return hasil


def info_sumber(*paths):
    """Hash file definisi + commit Git, supaya setiap hasil bisa ditelusuri ke sumbernya."""
    info = {}
    for p in paths:
        if p and os.path.exists(p):
            info[os.path.basename(p)] = sha256(p)
    d = os.path.dirname(os.path.abspath(paths[0])) if paths and paths[0] else os.getcwd()
    try:
        info['git'] = subprocess.run(['git', '-C', d, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True, timeout=5).stdout.strip() or None
        kotor = subprocess.run(['git', '-C', d, 'status', '--porcelain', '--', *[p for p in paths if p]], capture_output=True, text=True, timeout=5).stdout.strip()
        info['git_berubah'] = bool(kotor)
    except (OSError, subprocess.SubprocessError):
        pass
    return info
