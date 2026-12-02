#!/usr/bin/env python3
"""Tempa — penempa model mesin kapal yang realistis (skill Orang Mesin).

Tanpa argumen, Tempa membuka PANEL di browser: pilih mesin, tekan Tempa (bake), lihat 3D,
cek QA enam sudut, unduh GLB. Server lokal kecil berjalan di latar belakang dan berhenti
sendiri sekitar dua menit setelah panel ditutup. Windows: klik dua kali Tempa.bat.

Perintah untuk AI/otomasi (semua opsional):
  python3 tempa.py                          buka panel
  python3 tempa.py mesin                    daftar mesin, jenis, versi tersimpan
  MESIN BARU
  python3 tempa.py baru <id> --judul "..." [--paket <nama-paket>] [--dari <mesin>]
  REVISI
  python3 tempa.py impor <file.glb> --id <id> [--paket <nama-paket>]   model yang sudah ada (GLB)
  python3 tempa.py buat <id> [--glb] [--hanya a,b]    bake; versi lama otomatis ke out/riwayat/
  python3 tempa.py banding <id> [--versi <label>]     render sebelum | sesudah dari kamera yang sama
  python3 tempa.py riwayat <id>                       daftar versi tersimpan
  MELIHAT DAN QA
  python3 tempa.py lihat <id> [--mode urai]
  python3 tempa.py cek <id> [--hp] [--glb] [--three esm@0.170.0] [--cpu]
  python3 tempa.py siap [--pasang] [--qa]   periksa / pasang pustaka Python

Hanya pustaka standar Python di file ini. Bake butuh numpy, scikit-image, pyfqmr;
cek QA butuh playwright (+ browser Chromium/Chrome/Edge) dan pillow.
"""
import argparse
import hashlib
import importlib.metadata as md
import importlib.util
import json
import os
import re
import secrets
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from collections import deque
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, urlparse

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent
OUT = HERE / 'out'
MESIN = HERE / 'mesin'              # contoh bawaan skill
LOKAL = HERE / 'mesin-lokal'        # latihan pribadi, tidak masuk Git
TEMPLAT = HERE / 'templat'
ID_RE = re.compile(r'^[a-z][a-z0-9_]{2,47}$')
MODES = ('rakitan', 'urai', 'potongan', 'animasi')
WAJIB = {'numpy': 'numpy', 'skimage': 'scikit-image', 'pyfqmr': 'pyfqmr'}
ALAT_QA = {'playwright': 'playwright', 'PIL': 'pillow'}
NO_WINDOW = getattr(subprocess, 'CREATE_NO_WINDOW', 0)


def repo_root():
    """Akar repo (tempat dist/assets/three.min.js) supaya lab memakai three milik repo; kalau tidak ada, folder skill."""
    for d in [HERE, *HERE.parents]:
        if (d / 'dist' / 'assets' / 'three.min.js').is_file():
            return d
    return SKILL


ROOT = repo_root()


def url_path(p):
    return '/' + quote(Path(p).resolve().relative_to(ROOT).as_posix())


def say(*a):
    if sys.stdout:
        print(*a, flush=True)


# ------------------------------------------------------------------ mesin & pustaka
def folder_mesin():
    """Folder definisi mesin: contoh skill, latihan lokal, dan paket produksi repo (produksi/<paket>/agensi/produksi/tempa/)."""
    dirs = [(MESIN, OUT, 'contoh skill'), (LOKAL, LOKAL / 'out', 'lokal (latihan)')]
    if ROOT != SKILL:
        for d in sorted(ROOT.glob('produksi/*/agensi/produksi/tempa')):
            if d.is_dir():
                dirs.append((d, d / 'out', 'produksi/' + d.parts[-4]))
    return dirs


def daftar_paket():
    """Paket produksi di repo; paket tanpa folder tempa adalah arsip beku (tidak boleh ditulisi)."""
    if ROOT == SKILL:
        return []
    return [{'nama': d.name, 'tempa': (d / 'agensi' / 'produksi' / 'tempa').is_dir()}
            for d in sorted((ROOT / 'produksi').glob('*')) if d.is_dir()]


def _berkas(out, mid):
    cand = {'penuh': out / f'{mid}.json', 'lite': out / f'{mid}-lite.json', 'glb': out / f'{mid}.glb',
            'laporan': out / f'{mid}.laporan.json', 'qa': out / 'qa' / mid / 'lembar.png',
            'qa_hp': out / 'qa' / f'{mid}-hp' / 'lembar.png', 'banding': out / 'qa' / f'{mid}-banding' / 'banding.png'}
    hasil = {}
    for k, p in cand.items():
        if p.is_file():
            st = p.stat()
            hasil[k] = {'url': url_path(p), 'byte': st.st_size, 'waktu': int(st.st_mtime)}
    return hasil


def daftar_mesin():
    from riwayat import daftar as daftar_riwayat
    hasil, lab = [], url_path(HERE / 'lab.html')
    for folder, out, asal in folder_mesin():
        if not folder.is_dir():
            continue
        for f in sorted(folder.glob('*.py')):
            if f.name.startswith('_'):
                continue
            teks = f.read_text(encoding='utf-8', errors='replace')
            m_id = re.search(r"^ID\s*=\s*['\"]([^'\"]+)['\"]", teks, re.M)
            m_tt = re.search(r"^TITLE\s*=\s*['\"]([^'\"]+)['\"]", teks, re.M)
            mid = m_id.group(1) if m_id else f.stem
            js = f.with_suffix('.js')
            hasil.append({'id': mid, 'modul': f.stem, 'jenis': 'sdf', 'judul': m_tt.group(1) if m_tt else mid, 'asal': asal,
                          'def': str(f), 'out': str(out), 'lab': js.is_file(),
                          'lab_url': lab + ('?mesin=' + quote(f.stem) if folder == MESIN else '?def=' + url_path(js)),
                          'berkas': _berkas(out, mid), 'riwayat': daftar_riwayat(str(out), mid)})
        for f in sorted(folder.glob('*.impor.json')):
            try:
                d = json.loads(f.read_text(encoding='utf-8'))
            except ValueError:
                continue
            mid = d.get('id') or f.name[:-len('.impor.json')]
            src = (f.parent / d.get('sumber', '')).resolve()
            hasil.append({'id': mid, 'modul': mid, 'jenis': 'impor', 'judul': d.get('judul', mid), 'asal': asal,
                          'def': str(f), 'out': str(out), 'lab': True, 'sumber': str(src), 'sumber_ada': _glb_nyata(src),
                          'lab_url': lab + '?impor=' + url_path(f),
                          'berkas': _berkas(out, mid), 'riwayat': daftar_riwayat(str(out), mid)})
    return hasil


def _glb_nyata(p):
    try:
        with open(p, 'rb') as f:
            return f.read(4) == b'glTF'
    except OSError:
        return False


def cari_mesin(nama):
    ms = daftar_mesin()
    for m in ms:
        if nama in (m['id'], m['modul']):
            return m
    sys.exit(f'Mesin "{nama}" tidak ditemukan. Tersedia: ' + (', '.join(m['modul'] for m in ms) or '(kosong)'))


def perintah_bake(m, glb=False, tanpa_lite=False, hanya=''):
    if m['jenis'] == 'impor':
        return [sys.executable, str(HERE / 'realisme_glb.py'), m['def'], '--out', m['out']]
    cmd = [sys.executable, str(HERE / 'bake.py'), m['def'], '--out', m['out']]
    if glb:
        cmd.append('--glb')
    if tanpa_lite:
        cmd.append('--tanpa-lite')
    if hanya:
        cmd += ['--hanya', hanya]
    return cmd


# ------------------------------------------------------------------ mesin baru & revisi GLB
def folder_tujuan(paket):
    """'' = latihan lokal; selain itu produksi/<paket>/agensi/produksi/tempa (paket baru atau paket Tempa yang sudah ada)."""
    if not paket or paket == 'lokal':
        LOKAL.mkdir(exist_ok=True)
        return LOKAL, LOKAL / 'out'
    if ROOT == SKILL:
        raise ValueError('Paket produksi hanya bisa dibuat di dalam repo PelautJagoMesin.')
    nama = paket.strip().strip('/')
    nama = nama[len('produksi/'):] if nama.startswith('produksi/') else nama
    if not re.fullmatch(r'[a-z0-9][a-z0-9._-]{1,80}', nama):
        raise ValueError('Nama paket hanya huruf kecil, angka, titik, minus, garis bawah (mis. yanmar-6aym-wet-r07).')
    pk = ROOT / 'produksi' / nama
    tujuan = pk / 'agensi' / 'produksi' / 'tempa'
    if pk.exists() and not tujuan.exists():
        raise ValueError(f'produksi/{nama} sudah ada dan merupakan arsip beku. Buat paket revisi baru, mis. {nama.rsplit("-r", 1)[0]}-rNN.')
    if not tujuan.exists():
        tujuan.mkdir(parents=True)
        (tujuan / 'README.md').write_text(
            f'# Definisi Tempa — paket {nama}\n\n'
            'Folder ini berisi definisi mesin Tempa (`<id>.py` + `<id>.js`, atau `<id>.impor.json` untuk revisi GLB).\n'
            'Hasil bake ada di `out/` (folder kerja, tidak ikut Git). Paket lengkap (`model/`, `runtime/`, `ui-workspace/`,\n'
            'manifest, SHA-256, `produksi/REGISTRY.json`) disusun koordinator dan integrator sesuai AGENTS.md.\n'
            'Panduan: `.agents/skills/tempa/SKILL.md`.\n', encoding='utf-8')
    return tujuan, tujuan / 'out'


def _pastikan_id_baru(mid):
    if not ID_RE.fullmatch(mid or ''):
        raise ValueError('ID mesin: huruf kecil/angka/garis bawah, 3-48 karakter, diawali huruf (mis. tanabe_h74_r02).')
    if any(m['id'] == mid or m['modul'] == mid for m in daftar_mesin()):
        raise ValueError(f'ID "{mid}" sudah dipakai mesin lain.')


def buat_baru(mid, judul, paket='', dari=''):
    """Mesin baru dari templat "dasar" atau turunan mesin Tempa yang sudah ada (--dari). Kembalikan path berkas."""
    _pastikan_id_baru(mid)
    judul = (judul or mid.replace('_', ' ')).strip()
    folder, out = folder_tujuan(paket)
    tanggal = time.strftime('%Y-%m-%d')
    rel = os.path.relpath(out, folder).replace(os.sep, '/')
    if not dari:
        pelat = re.sub(r'[^A-Z0-9 .-]', '', judul.upper())[:22] or 'MESIN'
        ganti = {'__ID__': mid, '__JUDUL__': judul.replace("'", '`'), '__TANGGAL__': tanggal, '__DATA__': rel, '__JUDUL_PELAT__': pelat}
        hasil = []
        for ext in ('.py', '.js'):
            teks = (TEMPLAT / f'dasar{ext}').read_text(encoding='utf-8')
            for k, v in ganti.items():
                teks = teks.replace(k, v)
            f = folder / f'{mid}{ext}'
            f.write_text(teks, encoding='utf-8')
            hasil.append(str(f))
        return hasil
    asal = next((m for m in daftar_mesin() if dari in (m['id'], m['modul'])), None)
    if not asal:
        raise ValueError(f'Mesin asal "{dari}" tidak ditemukan.')
    if asal['jenis'] == 'impor':
        d = json.loads(Path(asal['def']).read_text(encoding='utf-8'))
        d.update({'id': mid, 'judul': judul, 'sumber': os.path.relpath(asal['sumber'], folder).replace(os.sep, '/'),
                  'catatan': f'Turunan dari {asal["id"]} ({tanggal}).'})
        f = folder / f'{mid}.impor.json'
        f.write_text(json.dumps(d, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
        return [str(f)]
    py = Path(asal['def']).read_text(encoding='utf-8')
    py = re.sub(r"^ID\s*=.*$", f"ID = '{mid}'", py, count=1, flags=re.M)
    py = re.sub(r"^TITLE\s*=.*$", lambda _: f'TITLE = {judul!r}', py, count=1, flags=re.M)
    py = py.replace('"""', '"""' + f'TURUNAN dari {asal["id"]} ({tanggal}). Bukti di bawah milik mesin asal dan WAJIB diperiksa ulang;\n'
                    'sampai diperiksa, perlakukan semua ukuran sebagai ESTIMASI.\n\n', 1)
    hasil = [folder / f'{mid}.py']
    hasil[0].write_text(py, encoding='utf-8')
    js_asal = Path(asal['def']).with_suffix('.js')
    if js_asal.is_file():
        js = js_asal.read_text(encoding='utf-8')
        js = re.sub(r"id: '[^']*'", f"id: '{mid}'", js, count=1)
        js = re.sub(r"judul: '[^']*'", lambda _: 'judul: ' + json.dumps(judul, ensure_ascii=False), js, count=1)
        js = re.sub(r"catatan: '[^']*'", f"catatan: 'Turunan dari {asal['id']}; bukti belum diperiksa ulang.'", js, count=1)
        js = re.sub(r"data: \{[^}]*\}", f"data: {{ penuh: '{rel}/{mid}.json', lite: '{rel}/{mid}-lite.json' }}", js, count=1)
        js = re.sub(r"\bk: true\b", 'k: false', js)
        js = (f'/* TURUNAN dari {asal["id"]} ({tanggal}): teks komponen, pelat nama dan sudut QA masih milik mesin asal.\n'
              ' * Semua penanda katalog (k) direset ke false sampai bukti mesin ini diperiksa. */\n') + js
        hasil.append(folder / f'{mid}.js')
        hasil[1].write_text(js, encoding='utf-8')
    return [str(h) for h in hasil]


def buat_impor(glb, mid, judul='', paket=''):
    """Definisi revisi untuk model yang sudah ada (GLB). Bentuk tidak diubah; Tempa menambah realisme."""
    src = Path(glb)
    if not src.is_absolute():
        src = (ROOT / src) if (ROOT / src).exists() else src.resolve()
    if not src.is_file():
        raise ValueError(f'GLB tidak ditemukan: {glb}')
    if not _glb_nyata(src):
        raise ValueError(f'{src.name} bukan GLB atau masih pointer Git LFS (jalankan git lfs pull).')
    mid = mid or re.sub(r'[^a-z0-9_]+', '_', src.stem.lower()).strip('_')
    _pastikan_id_baru(mid)
    folder, _ = folder_tujuan(paket)
    d = {'jenis': 'impor-glb', 'id': mid, 'judul': judul or f'{src.stem} (revisi realisme Tempa)',
         'sumber': os.path.relpath(src, folder).replace(os.sep, '/'),
         'catatan': 'Revisi model yang sudah ada: bentuk dari sumber, realisme dari Tempa (estimasi visual).',
         'ao': {'skala': 'auto', 'sampel': 'auto', 'lantai': True}, 'potong': {'n': [0, 0, 1], 'w': None},
         'peta': []}
    f = folder / f'{mid}.impor.json'
    f.write_text(json.dumps(d, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    return [str(f)]


def versi(dist):
    try:
        return md.version(dist)
    except md.PackageNotFoundError:
        return None


def cek_pustaka():
    pustaka = {mod: (versi(dist) if importlib.util.find_spec(mod) else None) for mod, dist in {**WAJIB, **ALAT_QA}.items()}
    return {'python': sys.version.split()[0], 'pustaka': pustaka,
            'bake_siap': all(pustaka[m] for m in WAJIB), 'qa_siap': all(pustaka[m] for m in ALAT_QA)}


def perintah_pasang(qa=False):
    kurang = [dist for mod, dist in ({**WAJIB, **ALAT_QA} if qa else WAJIB).items() if not importlib.util.find_spec(mod)]
    if not kurang and not qa:
        return []
    in_venv = sys.prefix != getattr(sys, 'base_prefix', sys.prefix)
    cmds = []
    if kurang:
        cmds.append([sys.executable, '-m', 'pip', 'install', *([] if in_venv else ['--user']), *kurang])
    if qa:
        cmds.append([sys.executable, '-m', 'playwright', 'install', 'chromium'])
    return cmds


# ------------------------------------------------------------------ proses latar (bake / QA / pasang)
class Tugas:
    def __init__(self):
        self.lock = threading.Lock()
        self.proc = None
        self.jenis = self.mesin = None
        self.kode = None
        self.mulai = self.selesai = None
        self.log = deque(maxlen=600)

    def jalan(self):
        return self.proc is not None and self.proc.poll() is None

    def start(self, jenis, mesin, cmds):
        with self.lock:
            if self.jalan() or (self.mulai and not self.selesai):
                raise RuntimeError('Masih ada proses berjalan. Tunggu sampai selesai.')
            self.jenis, self.mesin, self.kode = jenis, mesin, None
            self.mulai, self.selesai = time.time(), None
            self.log.clear()
        threading.Thread(target=self._run, args=(cmds,), daemon=True).start()

    def _run(self, cmds):
        kode = 0
        env = {**os.environ, 'PYTHONUNBUFFERED': '1', 'PYTHONIOENCODING': 'utf-8'}
        for cmd in cmds:
            self.log.append('$ ' + ' '.join(Path(c).name if (i == 0 or os.path.isabs(str(c))) else str(c) for i, c in enumerate(cmd)))
            try:
                self.proc = subprocess.Popen(cmd, cwd=HERE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                                             encoding='utf-8', errors='replace', env=env, creationflags=NO_WINDOW)
                for line in self.proc.stdout:
                    self.log.append(line.rstrip())
                kode = self.proc.wait()
            except OSError as e:
                self.log.append(f'gagal menjalankan: {e}')
                kode = 1
            if kode:
                break
        self.kode = kode
        self.selesai = time.time()
        self.log.append('Selesai.' if kode == 0 else f'Gagal (kode {kode}).')

    def status(self):
        return {'jenis': self.jenis, 'mesin': self.mesin, 'jalan': bool(self.mulai and not self.selesai),
                'kode': self.kode, 'mulai': self.mulai, 'selesai': self.selesai, 'log': list(self.log)[-250:]}


# ------------------------------------------------------------------ server lokal
class App:
    def __init__(self, panel):
        self.token = secrets.token_urlsafe(18)
        self.tugas = Tugas()
        self.panel = panel
        self.dibuat = time.time()
        self.denyut = time.time()
        self.server = None
        self.port = None


class Handler(SimpleHTTPRequestHandler):
    server_version = 'Tempa/1'
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.glb': 'model/gltf-binary', '.js': 'text/javascript',
                      '.mjs': 'text/javascript', '.json': 'application/json', '.md': 'text/plain; charset=utf-8'}

    def log_message(self, *args):  # pythonw tidak punya stderr; log akses tidak dibutuhkan
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def _host_ok(self):
        # tolak DNS rebinding: hanya localhost yang boleh membaca isi repo lewat server ini
        host = (self.headers.get('Host') or '').rsplit(':', 1)[0].strip('[]').lower()
        if host in ('127.0.0.1', 'localhost', '::1'):
            return True
        self.send_error(403, 'Host tidak diizinkan')
        return False

    def _json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self._host_ok():
            return
        if self.path.startswith('/api/tempa/'):
            return self._api('GET')
        return super().do_GET()

    def do_HEAD(self):
        if self._host_ok():
            super().do_HEAD()

    def do_POST(self):
        if not self._host_ok():
            return
        if self.path.startswith('/api/tempa/'):
            return self._api('POST')
        self.send_error(405)

    def _api(self, method):
        app = self.server.app
        if self.headers.get('X-Tempa-Token') != app.token:
            return self._json({'galat': 'token tidak cocok; buka panel dari tautan yang dicetak Tempa'}, 403)
        name = urlparse(self.path).path.rsplit('/', 1)[-1]
        data = {}
        if method == 'POST':
            n = int(self.headers.get('Content-Length') or 0)
            if n:
                try:
                    data = json.loads(self.rfile.read(n).decode('utf-8'))
                except ValueError:
                    return self._json({'galat': 'JSON tidak valid'}, 400)
        try:
            if method == 'GET' and name == 'mesin':
                return self._json({'mesin': daftar_mesin(), 'paket': daftar_paket(), 'repo': ROOT != SKILL, 'akar': str(ROOT), 'port': app.port})
            if method == 'POST' and name == 'baru':
                return self._json({'ok': True, 'berkas': buat_baru(data.get('id', ''), data.get('judul', ''), data.get('paket', ''), data.get('dari', ''))})
            if method == 'POST' and name == 'impor':
                return self._json({'ok': True, 'berkas': buat_impor(data.get('glb', ''), data.get('id', ''), data.get('judul', ''), data.get('paket', ''))})
            if method == 'POST' and name == 'banding':
                m = self._mesin(data)
                cmd = [sys.executable, str(HERE / 'tempa.py'), 'banding', m['modul'], '--url', f'http://127.0.0.1:{app.port}']
                if data.get('versi'):
                    cmd += ['--versi', data['versi']]
                app.tugas.start('banding', m['id'], [cmd])
                return self._json({'ok': True})
            if method == 'GET' and name == 'status':
                return self._json(app.tugas.status())
            if method == 'GET' and name == 'siap':
                return self._json(cek_pustaka())
            if method == 'POST' and name == 'denyut':
                app.denyut = time.time()
                return self._json({'ok': True})
            if method == 'POST' and name == 'buat':
                m = self._mesin(data)
                app.tugas.start('buat', m['id'], [perintah_bake(m, glb=bool(data.get('glb')), hanya=str(data.get('hanya') or ''))])
                return self._json({'ok': True})
            if method == 'POST' and name == 'cek':
                m = self._mesin(data)
                cmd = [sys.executable, str(HERE / 'tempa.py'), 'cek', m['modul'], '--url', f'http://127.0.0.1:{app.port}']
                if data.get('hp'):
                    cmd.append('--hp')
                app.tugas.start('cek', m['id'], [cmd])
                return self._json({'ok': True})
            if method == 'POST' and name == 'pasang':
                cmds = perintah_pasang(qa=bool(data.get('qa')))
                if not cmds:
                    return self._json({'ok': True, 'pesan': 'Semua pustaka sudah ada.'})
                app.tugas.start('pasang', None, cmds)
                return self._json({'ok': True})
            if method == 'POST' and name == 'folder':
                tujuan = Path(self._mesin(data)['out']) if data.get('mesin') else OUT
                tujuan.mkdir(parents=True, exist_ok=True)
                buka_folder(tujuan)
                return self._json({'ok': True})
            if method == 'POST' and name == 'matikan':
                threading.Thread(target=app.server.shutdown, daemon=True).start()
                return self._json({'ok': True})
        except RuntimeError as e:
            return self._json({'galat': str(e)}, 409)
        except LookupError as e:
            return self._json({'galat': str(e)}, 404)
        except ValueError as e:
            return self._json({'galat': str(e)}, 400)
        return self._json({'galat': 'perintah tidak dikenal'}, 404)

    def _mesin(self, data):
        for m in daftar_mesin():
            if data.get('mesin') in (m['id'], m['modul']):
                return m
        raise LookupError('mesin tidak dikenal')


def buka_folder(p):
    try:
        if sys.platform.startswith('win'):
            os.startfile(str(p))  # noqa: S606 (folder hasil milik pengguna sendiri)
        elif sys.platform == 'darwin':
            subprocess.Popen(['open', str(p)])
        else:
            subprocess.Popen(['xdg-open', str(p)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except OSError:
        pass


def port_bebas(awal=8765, akhir=8799):
    for p in range(awal, akhir + 1):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(('127.0.0.1', p))
                return p
            except OSError:
                continue
    return 0


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        if isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):
            return  # browser membatalkan unduhan; bukan galat
        super().handle_error(request, client_address)


def mulai_server(panel=False):
    app = App(panel)
    srv = Server(('127.0.0.1', port_bebas()), partial(Handler, directory=str(ROOT)))
    srv.app = app
    app.server, app.port = srv, srv.server_address[1]
    return app


def penjaga(app, diam=120):
    """Hentikan server panel bila panel tidak mengirim denyut selama `diam` detik dan tidak ada proses."""
    while True:
        time.sleep(5)
        if app.tugas.status()['jalan']:
            app.denyut = time.time()
            continue
        if time.time() - app.denyut > diam:
            app.server.shutdown()
            return


# ------------------------------------------------------------------ perintah
def cmd_panel(args):
    app = mulai_server(panel=True)
    url = f'http://127.0.0.1:{app.port}{url_path(HERE / "panel.html")}#t={app.token}'
    say('Tempa berjalan di latar.\nPanel:', url, '\n(Tutup panel = server berhenti sendiri sekitar 2 menit kemudian. Ctrl+C untuk berhenti sekarang.)')
    if not args.tanpa_browser:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    threading.Thread(target=penjaga, args=(app,), daemon=True).start()
    try:
        app.server.serve_forever(poll_interval=0.5)
    except KeyboardInterrupt:
        pass
    finally:
        app.server.server_close()


def cmd_mesin(args):
    ms = daftar_mesin()
    if args.json:
        say(json.dumps(ms, ensure_ascii=False, indent=1))
        return
    for m in ms:
        b = m['berkas']
        st = ', '.join(f'{k} {v["byte"] / 1e6:.1f} MB' for k, v in b.items() if k in ('penuh', 'lite', 'glb')) or 'belum dibake'
        rv = f', {len(m["riwayat"])} versi lama' if m['riwayat'] else ''
        say(f'{m["modul"]:<24} {m["jenis"]:<5} {m["judul"]}  [{st}{rv}]  ({m["asal"]}){"" if m["lab"] else "  belum ada " + m["modul"] + ".js untuk lab"}')


def cmd_buat(args):
    m = cari_mesin(args.mesin)
    sys.exit(subprocess.call(perintah_bake(m, args.glb, args.tanpa_lite, args.hanya), cwd=HERE))


def cmd_lihat(args):
    m = cari_mesin(args.mesin)
    app = mulai_server()
    url = f'http://127.0.0.1:{app.port}{m["lab_url"]}#{args.mode}'
    say('Lab:', url, '\nCtrl+C untuk berhenti.')
    threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        app.server.serve_forever(poll_interval=0.5)
    except KeyboardInterrupt:
        pass
    finally:
        app.server.server_close()


def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def buka_browser(pw, cpu):
    args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    if cpu or (sys.platform.startswith('linux') and not os.environ.get('DISPLAY')):
        args.append('--use-angle=swiftshader')
    pilihan = []
    if os.environ.get('TEMPA_CHROME'):
        pilihan.append({'executable_path': os.environ['TEMPA_CHROME']})
    pilihan += [{}, {'channel': 'chrome'}, {'channel': 'msedge'}]
    galat = []
    for opt in pilihan:
        try:
            return pw.chromium.launch(args=args, **opt)
        except Exception as e:  # noqa: BLE001 - coba browser berikutnya
            galat.append(f'{opt or "chromium bawaan"}: {str(e).splitlines()[0]}')
    sys.exit('Tidak ada browser untuk QA. Jalankan: python -m playwright install chromium\n  ' + '\n  '.join(galat))


def _mulai_qa(args):
    try:
        from playwright.sync_api import sync_playwright  # noqa: F401
    except ImportError:
        sys.exit('Cek QA butuh Playwright: python -m pip install playwright pillow && python -m playwright install chromium')
    if args.url:
        return None, args.url
    app = mulai_server()
    threading.Thread(target=app.server.serve_forever, daemon=True).start()
    return app, f'http://127.0.0.1:{app.port}'


def render_qa(pw, base, m, tujuan, args, tambahan='', daftar=None):
    """Buka lab mesin `m`, render sudut + mode ke `tujuan`. Kembalikan (gambar, info, pesan)."""
    tujuan.mkdir(parents=True, exist_ok=True)
    q = (f'{m["lab_url"]}&bersih&kualitas={args.kualitas}' + (f'&three={quote(args.three)}' if args.three else '')
         + ('&sumber=glb' if getattr(args, 'glb', False) else '') + tambahan)
    pesan, gambar = [], []
    browser = buka_browser(pw, args.cpu)
    ctx = browser.new_context(**({'viewport': {'width': 390, 'height': 844}, 'device_scale_factor': 2, 'is_mobile': True, 'has_touch': True}
                                 if args.hp else {'viewport': {'width': 1600, 'height': 1000}, 'device_scale_factor': 1}))
    page = ctx.new_page()
    page.on('console', lambda msg: pesan.append({'jenis': msg.type, 'teks': msg.text}) if msg.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: pesan.append({'jenis': 'pageerror', 'teks': str(e)}))
    say('membuka', base + q)
    page.goto(base + q + '#rakitan', wait_until='load', timeout=180000)
    page.wait_for_function('window.__tempa && (window.__tempa.siap || window.__tempa.galat)', timeout=300000)
    galat = page.evaluate('window.__tempa.galat || null')
    if galat:
        browser.close()
        sys.exit('Lab gagal dibuka: ' + galat)
    sudut = page.evaluate('window.__tempa.sudut() || window.__tempa.sudutBawaan()')

    def potret(nama):
        page.wait_for_function('window.__tempa.tenang()', timeout=120000, polling=100)
        page.wait_for_timeout(250)
        f = tujuan / f'{nama}.png'
        page.screenshot(path=str(f), timeout=120000, animations='disabled')
        gambar.append({'nama': nama, 'berkas': f.name, 'sha256': sha256(f)})
        say('  ', f.name)

    pilih = set(daftar or filter(None, args.sudut.split(','))) or None
    for nama in ('depan', 'belakang', 'kiri', 'kanan', 'atas', 'tigaperempat'):
        v = sudut.get(nama)
        if v and (not pilih or nama in pilih):
            page.evaluate('([p, t]) => window.__tempa.view(p, t, true)', [v['p'], v['t']])
            potret(nama)
    for mode in ('urai', 'potongan'):
        if not pilih or mode in pilih:
            page.evaluate('(m) => window.__tempa.modeQA(m)', mode)
            page.wait_for_timeout(300)
            potret(mode)
    info = page.evaluate('window.__tempa.info()')
    browser.close()
    return gambar, info, pesan


def _cek_paket(m, glb=False):
    b = m['berkas']
    if m['jenis'] == 'impor' and 'glb' not in b:
        sys.exit(f'Hasil revisi {m["id"]} belum ada. Jalankan dulu: python3 tempa.py buat {m["modul"]}')
    if m['jenis'] == 'sdf' and 'penuh' not in b and 'lite' not in b:
        sys.exit(f'Paket {m["id"]} belum ada. Jalankan dulu: python3 tempa.py buat {m["modul"]}')
    if glb and m['jenis'] == 'sdf' and 'glb' not in b:
        sys.exit(f'GLB {m["id"]} belum ada. Jalankan: python3 tempa.py buat {m["modul"]} --glb')


def cmd_cek(args):
    """Render QA: enam sudut (depan, belakang, kiri, kanan, atas, 3/4) + urai + potongan, lembar kontak, laporan."""
    from playwright.sync_api import sync_playwright
    m = cari_mesin(args.mesin)
    args.kualitas = args.kualitas or ('hemat' if args.hp else 'tinggi')
    _cek_paket(m, args.glb)
    app, base = _mulai_qa(args)
    tujuan = Path(m['out']) / 'qa' / (m['id'] + ('-hp' if args.hp else '') + ('-glb' if args.glb else ''))
    t0 = time.time()
    with sync_playwright() as pw:
        gambar, info, pesan = render_qa(pw, base, m, tujuan, args)
    if app:
        app.server.shutdown()
    lembar = buat_lembar(tujuan, gambar, m, info)
    laporan = {'mesin': m['id'], 'judul': m['judul'], 'jenis': m['jenis'], 'waktu': time.strftime('%Y-%m-%d %H:%M:%S'),
               'durasi_s': round(time.time() - t0, 1), 'perangkat': 'hp 390x844 @2x' if args.hp else 'desktop 1600x1000',
               'kualitas': args.kualitas, 'three': args.three or 'r128 milik repo (cadangan CDN r128)', 'render': info,
               'gambar': gambar, 'lembar': lembar, 'konsol': pesan,
               'catatan': 'Render ini bahan QA independen (qa_visual_viewer). Bandingkan dengan foto referensi dari sudut yang sama; bukan bukti lulus QA.'}
    (tujuan / 'qa.json').write_text(json.dumps(laporan, ensure_ascii=False, indent=1), encoding='utf-8')
    galat_konsol = [p for p in pesan if p['jenis'] in ('error', 'pageerror')]
    say(f'QA tersimpan di {tujuan} ({len(gambar)} gambar, {len(galat_konsol)} galat konsol)')
    sys.exit(1 if galat_konsol else 0)


def cmd_banding(args):
    """Revisi: render SEBELUM dan SESUDAH dari kamera yang sama, lalu lembar berdampingan + ringkasan perubahan."""
    from playwright.sync_api import sync_playwright
    m = cari_mesin(args.mesin)
    args.kualitas = args.kualitas or ('hemat' if args.hp else 'tinggi')
    args.glb = False
    _cek_paket(m)
    if m['jenis'] == 'impor':
        if not m.get('sumber_ada'):
            sys.exit('GLB sumber tidak tersedia (pointer Git LFS?): ' + m.get('sumber', ''))
        sebelum_q, label_seb = '&asli', 'SEBELUM · GLB sumber, material asli'
    else:
        versi = args.versi or (m['riwayat'][0]['label'] if m['riwayat'] else '')
        if not versi:
            sys.exit('Belum ada versi lama. Setelah merevisi definisi, jalankan `tempa.py buat` lagi; versi sebelumnya otomatis tersimpan.')
        if not any(r['label'] == versi for r in m['riwayat']):
            sys.exit(f'Versi {versi} tidak ada. Tersedia: ' + ', '.join(r['label'] for r in m['riwayat']))
        sebelum_q, label_seb = '&versi=' + quote(versi), f'SEBELUM · versi {versi}'
    daftar = [x for x in (args.sudut or 'tigaperempat,depan,kanan,atas,potongan').split(',') if x]
    app, base = _mulai_qa(args)
    akar = Path(m['out']) / 'qa' / f'{m["id"]}-banding'
    t0 = time.time()
    with sync_playwright() as pw:
        g0, i0, p0 = render_qa(pw, base, m, akar / 'sebelum', args, sebelum_q, daftar)
        g1, i1, p1 = render_qa(pw, base, m, akar / 'sesudah', args, '', daftar)
    if app:
        app.server.shutdown()
    lembar = buat_banding(akar, g0, g1, label_seb, 'SESUDAH · hasil Tempa terbaru', m)
    ringkas = ringkasan_perubahan(m, None if m['jenis'] == 'impor' else sebelum_q.split('=', 1)[-1])
    laporan = {'mesin': m['id'], 'jenis': m['jenis'], 'waktu': time.strftime('%Y-%m-%d %H:%M:%S'), 'durasi_s': round(time.time() - t0, 1),
               'sebelum': {'label': label_seb, 'render': i0, 'gambar': g0}, 'sesudah': {'render': i1, 'gambar': g1},
               'perubahan': ringkas, 'lembar': lembar, 'konsol': p0 + p1,
               'catatan': 'Bahan penilaian revisi untuk koordinator dan qa_visual_viewer; bukan bukti lulus QA.'}
    (akar / 'banding.json').write_text(json.dumps(laporan, ensure_ascii=False, indent=1), encoding='utf-8')
    galat = [p for p in p0 + p1 if p['jenis'] in ('error', 'pageerror')]
    say(f'Banding tersimpan di {akar / "banding.png"} ({len(galat)} galat konsol)')
    for baris in ringkas.get('baris', []):
        say('  ', baris)
    sys.exit(1 if galat else 0)


def ringkasan_perubahan(m, versi):
    """Bandingkan laporan bake terbaru dengan versi lama: segitiga per bagian, ukuran, hash."""
    out = Path(m['out'])
    baru = out / f'{m["id"]}.laporan.json'
    if versi is None or not baru.is_file():
        return {'baris': ['Revisi GLB: bentuk sama, realisme Tempa ditambahkan (lihat laporan bake).']} if versi is None else {}
    lama = out / 'riwayat' / versi / f'{m["id"]}.laporan.json'
    if not lama.is_file():
        return {}
    a, b = (json.loads(f.read_text(encoding='utf-8')) for f in (lama, baru))
    seg = lambda r: {x.get('mesh', '?'): x.get('segitiga', 0) for x in r.get('mesh', [])}  # noqa: E731
    sa, sb = seg(a), seg(b)
    if b.get('hanya'):   # bake sebagian: bagian lain disalin dari versi lama
        sb = dict(sa, **sb)
    baris = []
    for k in sorted(set(sa) | set(sb)):
        if sa.get(k) != sb.get(k):
            baris.append(f'{k}: {sa.get(k, "-")} -> {sb.get(k, "-")} segitiga')
    ha, hb = a.get('sumber', {}), b.get('sumber', {})
    for k in sorted(set(ha) | set(hb)):
        if k.endswith(('.py', '.js')) and ha.get(k) != hb.get(k):
            baris.append(f'{k} berubah')
    return {'versi_lama': versi, 'baris': baris or ['Tidak ada perubahan jumlah segitiga atau berkas definisi.']}


def buat_banding(akar, g0, g1, label0, label1, m):
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        return None
    pasang = [(a, b) for a in g0 for b in g1 if a['nama'] == b['nama']]
    if not pasang:
        return None
    w = 640
    im0 = Image.open(akar / 'sebelum' / pasang[0][0]['berkas'])
    h = round(w * im0.height / im0.width)
    sheet = Image.new('RGB', (2 * w, 34 + len(pasang) * (h + 24)), (21, 25, 28))
    d = ImageDraw.Draw(sheet)
    d.text((10, 10), label0, fill=(255, 205, 120))
    d.text((w + 10, 10), label1, fill=(190, 240, 140))
    for i, (a, b) in enumerate(pasang):
        y = 34 + i * (h + 24)
        d.text((10, y + 4), a['nama'], fill=(231, 236, 234))
        sheet.paste(Image.open(akar / 'sebelum' / a['berkas']).convert('RGB').resize((w, h), Image.LANCZOS), (0, y + 22))
        sheet.paste(Image.open(akar / 'sesudah' / b['berkas']).convert('RGB').resize((w, h), Image.LANCZOS), (w, y + 22))
    f = akar / 'banding.png'
    sheet.save(f)
    return f.name


def cmd_riwayat(args):
    m = cari_mesin(args.mesin)
    if not m['riwayat']:
        say('Belum ada versi lama. Versi tersimpan otomatis setiap `tempa.py buat` dijalankan ulang.')
    for r in m['riwayat']:
        say(f'{r["label"]}  {", ".join(r["berkas"])}')


def cmd_baru(args):
    try:
        for f in buat_baru(args.id, args.judul, args.paket, args.dari):
            say('dibuat:', f)
    except ValueError as e:
        sys.exit(str(e))
    say(f'Lanjut: isi bukti di definisinya, lalu `python3 tempa.py buat {args.id}` dan `python3 tempa.py lihat {args.id}`.')


def cmd_impor(args):
    try:
        for f in buat_impor(args.glb, args.id, args.judul, args.paket):
            say('dibuat:', f)
    except ValueError as e:
        sys.exit(str(e))
    mid = args.id or Path(args.glb).stem.lower()
    say(f'Lanjut: `python3 tempa.py buat {mid}` (realisme), lalu `python3 tempa.py banding {mid}` (sebelum/sesudah).')


def buat_lembar(tujuan, gambar, m, info):
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        return None
    if not gambar:
        return None
    ims = [Image.open(tujuan / g['berkas']).convert('RGB') for g in gambar]
    w = 520
    h = round(w * ims[0].height / ims[0].width)
    cols = 3
    rows = (len(ims) + 1 + cols - 1) // cols
    sheet = Image.new('RGB', (cols * w, rows * (h + 26)), (21, 25, 28))
    d = ImageDraw.Draw(sheet)
    for i, (im, g) in enumerate(zip(ims, gambar)):
        x, y = (i % cols) * w, (i // cols) * (h + 26)
        sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y + 26))
        d.text((x + 8, y + 6), g['nama'], fill=(231, 236, 234))
    i = len(ims)
    x, y = (i % cols) * w, (i // cols) * (h + 26)
    teks = [m['judul'], m['id'], f'three r{info.get("three")} · {info.get("tris")} segitiga · {info.get("calls")} draw call',
            f'GPU: {str(info.get("gpu") or "-")[:60]}', time.strftime('%Y-%m-%d %H:%M'), 'Bahan QA independen, bukan bukti lulus.']
    for k, t in enumerate(teks):
        d.text((x + 12, y + 36 + k * 20), t, fill=(200, 210, 206))
    f = tujuan / 'lembar.png'
    sheet.save(f)
    return f.name


def cmd_siap(args):
    s = cek_pustaka()
    say('Python', s['python'])
    for mod, v in s['pustaka'].items():
        peran = 'bake' if mod in WAJIB else 'QA'
        say(f'  {mod:<11} {v or "BELUM ADA":<12} ({peran})')
    if args.pasang:
        for cmd in perintah_pasang(qa=args.qa):
            say('$', ' '.join(cmd))
            if subprocess.call(cmd):
                sys.exit('Pemasangan gagal. Di Linux dengan Python sistem, pakai venv: python3 -m venv .venv && .venv/bin/pip install numpy scikit-image pyfqmr')
        return
    if not s['bake_siap']:
        say('Pasang: python3 tempa.py siap --pasang   (alat QA juga: tambah --qa)')


def main():
    ap = argparse.ArgumentParser(prog='tempa', description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--tanpa-browser', action='store_true', help='panel: jangan buka browser otomatis')
    sub = ap.add_subparsers(dest='perintah')
    p = sub.add_parser('mesin', help='daftar mesin')
    p.add_argument('--json', action='store_true')
    p = sub.add_parser('buat', help='bake mesh, AO, zona material, paket viewer (+GLB)')
    p.add_argument('mesin')
    p.add_argument('--glb', action='store_true')
    p.add_argument('--tanpa-lite', action='store_true')
    p.add_argument('--hanya', default='')
    p = sub.add_parser('lihat', help='buka lab 3D')
    p.add_argument('mesin')
    p.add_argument('--mode', choices=MODES, default='rakitan')
    p = sub.add_parser('cek', help='render QA enam sudut + urai + potongan')
    p.add_argument('mesin')
    p.add_argument('--hp', action='store_true', help='viewport HP 390x844')
    p.add_argument('--three', default='', help='mis. esm@0.170.0 untuk uji three versi baru')
    p.add_argument('--kualitas', choices=('tinggi', 'hemat'), default=None, help='bawaan: tinggi (desktop), hemat (--hp)')
    p.add_argument('--cpu', action='store_true', help='paksa render CPU (SwiftShader)')
    p.add_argument('--url', default='', help='pakai server Tempa yang sudah berjalan')
    p.add_argument('--sudut', default='', help='hanya sebagian, mis. tigaperempat,potongan')
    p.add_argument('--glb', action='store_true', help='periksa GLB (jalur runtime produksi), bukan paket JSON')
    p = sub.add_parser('banding', help='revisi: render sebelum | sesudah dari kamera yang sama')
    p.add_argument('mesin')
    p.add_argument('--versi', default='', help='label versi lama (bawaan: versi tersimpan terbaru)')
    p.add_argument('--sudut', default='', help='bawaan: tigaperempat,depan,kanan,atas,potongan')
    p.add_argument('--hp', action='store_true')
    p.add_argument('--three', default='')
    p.add_argument('--kualitas', choices=('tinggi', 'hemat'), default=None)
    p.add_argument('--cpu', action='store_true')
    p.add_argument('--url', default='')
    p = sub.add_parser('riwayat', help='daftar versi tersimpan')
    p.add_argument('mesin')
    p = sub.add_parser('baru', help='mesin baru dari templat dasar atau turunan mesin lain')
    p.add_argument('id', help='ID mesin, mis. tanabe_h74_r02')
    p.add_argument('--judul', default='')
    p.add_argument('--paket', default='', help='nama paket produksi (folder produksi/<paket>); kosong = latihan lokal')
    p.add_argument('--dari', default='', help='salin dari mesin Tempa yang sudah ada (turunan/varian)')
    p = sub.add_parser('impor', help='revisi model yang sudah ada: daftarkan GLB sumber')
    p.add_argument('glb', help='path GLB (relatif ke akar repo atau absolut)')
    p.add_argument('--id', default='')
    p.add_argument('--judul', default='')
    p.add_argument('--paket', default='', help='paket revisi baru, mis. yanmar-6aym-wet-r07; kosong = latihan lokal')
    p = sub.add_parser('siap', help='periksa / pasang pustaka')
    p.add_argument('--pasang', action='store_true')
    p.add_argument('--qa', action='store_true', help='sertakan alat QA (playwright, pillow, chromium)')
    args = ap.parse_args()
    {'mesin': cmd_mesin, 'buat': cmd_buat, 'lihat': cmd_lihat, 'cek': cmd_cek, 'siap': cmd_siap, 'banding': cmd_banding,
     'riwayat': cmd_riwayat, 'baru': cmd_baru, 'impor': cmd_impor}.get(args.perintah, cmd_panel)(args)


if __name__ == '__main__':
    main()
