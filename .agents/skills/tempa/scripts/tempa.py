#!/usr/bin/env python3
"""Tempa — penempa model mesin kapal yang realistis (skill Orang Mesin).

Tanpa argumen, Tempa membuka PANEL di browser: pilih mesin, tekan Tempa (bake), lihat 3D,
cek QA enam sudut, unduh GLB. Server lokal kecil berjalan di latar belakang dan berhenti
sendiri sekitar dua menit setelah panel ditutup. Windows: klik dua kali Tempa.bat.

Perintah untuk AI/otomasi (semua opsional):
  python3 tempa.py                          buka panel
  python3 tempa.py mesin                    daftar mesin + status paket
  python3 tempa.py buat <id> [--glb] [--tanpa-lite] [--hanya a,b]
  python3 tempa.py lihat <id> [--mode urai]
  python3 tempa.py cek <id> [--hp] [--three esm@0.170.0] [--cpu]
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
MESIN = HERE / 'mesin'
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
    """Folder definisi mesin: contoh di skill + paket produksi repo (produksi/<mesin>/agensi/produksi/tempa/)."""
    dirs = [(MESIN, OUT, 'contoh skill')]
    if ROOT != SKILL:
        for d in sorted(ROOT.glob('produksi/*/agensi/produksi/tempa')):
            if d.is_dir():
                dirs.append((d, d / 'out', 'produksi/' + d.parts[-4]))
    return dirs


def daftar_mesin():
    hasil, lab = [], url_path(HERE / 'lab.html')
    for folder, out, asal in folder_mesin():
        for f in sorted(folder.glob('*.py')):
            if f.name.startswith('_'):
                continue
            teks = f.read_text(encoding='utf-8', errors='replace')
            m_id = re.search(r"^ID\s*=\s*['\"]([^'\"]+)['\"]", teks, re.M)
            m_tt = re.search(r"^TITLE\s*=\s*['\"]([^'\"]+)['\"]", teks, re.M)
            mid = m_id.group(1) if m_id else f.stem
            js = f.with_suffix('.js')
            info = {'id': mid, 'modul': f.stem, 'judul': m_tt.group(1) if m_tt else mid, 'asal': asal,
                    'py': str(f), 'out': str(out), 'lab': js.is_file(),
                    'lab_url': lab + ('?mesin=' + quote(f.stem) if folder == MESIN else '?def=' + url_path(js)), 'berkas': {}}
            cand = {'penuh': out / f'{mid}.json', 'lite': out / f'{mid}-lite.json', 'glb': out / f'{mid}.glb',
                    'laporan': out / f'{mid}.laporan.json', 'qa': out / 'qa' / mid / 'lembar.png',
                    'qa_hp': out / 'qa' / f'{mid}-hp' / 'lembar.png'}
            for k, p in cand.items():
                if p.is_file():
                    st = p.stat()
                    info['berkas'][k] = {'url': url_path(p), 'byte': st.st_size, 'waktu': int(st.st_mtime)}
            hasil.append(info)
    return hasil


def cari_mesin(nama):
    ms = daftar_mesin()
    for m in ms:
        if nama in (m['id'], m['modul']):
            return m
    sys.exit(f'Mesin "{nama}" tidak ditemukan. Tersedia: ' + (', '.join(m['modul'] for m in ms) or '(kosong)'))


def perintah_bake(m, glb=False, tanpa_lite=False, hanya=''):
    cmd = [sys.executable, str(HERE / 'bake.py'), m['py'], '--out', m['out']]
    if glb:
        cmd.append('--glb')
    if tanpa_lite:
        cmd.append('--tanpa-lite')
    if hanya:
        cmd += ['--hanya', hanya]
    return cmd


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
                return self._json({'mesin': daftar_mesin(), 'repo': ROOT != SKILL, 'akar': str(ROOT), 'port': app.port})
            if method == 'GET' and name == 'status':
                return self._json(app.tugas.status())
            if method == 'GET' and name == 'siap':
                return self._json(cek_pustaka())
            if method == 'POST' and name == 'denyut':
                app.denyut = time.time()
                return self._json({'ok': True})
            if method == 'POST' and name == 'buat':
                m = self._mesin(data)
                app.tugas.start('buat', m['id'], [perintah_bake(m, glb=bool(data.get('glb')))])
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
        say(f'{m["modul"]:<24} {m["judul"]}  [{st}]  ({m["asal"]}){"" if m["lab"] else "  belum ada " + m["modul"] + ".js untuk lab"}')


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


def cmd_cek(args):
    """Render QA: enam sudut (depan, belakang, kiri, kanan, atas, 3/4) + urai + potongan, lembar kontak, laporan."""
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit('Cek QA butuh Playwright: python -m pip install playwright pillow && python -m playwright install chromium')
    m = cari_mesin(args.mesin)
    args.kualitas = args.kualitas or ('hemat' if args.hp else 'tinggi')
    if 'penuh' not in m['berkas'] and 'lite' not in m['berkas']:
        sys.exit(f'Paket {m["id"]} belum ada. Jalankan dulu: python3 tempa.py buat {m["modul"]}')
    app = None
    base = args.url
    if not base:
        app = mulai_server()
        threading.Thread(target=app.server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{app.port}'
    if args.glb and 'glb' not in m['berkas']:
        sys.exit(f'GLB {m["id"]} belum ada. Jalankan: python3 tempa.py buat {m["modul"]} --glb')
    tujuan = Path(m['out']) / 'qa' / (m['id'] + ('-hp' if args.hp else '') + ('-glb' if args.glb else ''))
    tujuan.mkdir(parents=True, exist_ok=True)
    q = f'{m["lab_url"]}&bersih&kualitas={args.kualitas}' + (f'&three={quote(args.three)}' if args.three else '') + ('&sumber=glb' if args.glb else '')
    pesan, gambar = [], []
    t0 = time.time()
    with sync_playwright() as pw:
        browser = buka_browser(pw, args.cpu)
        ctx = browser.new_context(**({'viewport': {'width': 390, 'height': 844}, 'device_scale_factor': 2, 'is_mobile': True, 'has_touch': True}
                                     if args.hp else {'viewport': {'width': 1600, 'height': 1000}, 'device_scale_factor': 1}))
        page = ctx.new_page()
        page.on('console', lambda msg: pesan.append({'jenis': msg.type, 'teks': msg.text}) if msg.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: pesan.append({'jenis': 'pageerror', 'teks': str(e)}))
        say('membuka', base + q)
        page.goto(base + q + '#rakitan', wait_until='load', timeout=120000)
        page.wait_for_function('window.__tempa && (window.__tempa.siap || window.__tempa.galat)', timeout=240000)
        galat = page.evaluate('window.__tempa.galat || null')
        if galat:
            sys.exit('Lab gagal dibuka: ' + galat)
        sudut = page.evaluate('window.__tempa.sudut() || window.__tempa.sudutBawaan()')
        tenang = 'window.__tempa.tenang()'

        def potret(nama):
            page.wait_for_function(tenang, timeout=60000, polling=100)
            page.wait_for_timeout(250)
            f = tujuan / f'{nama}.png'
            page.screenshot(path=str(f))
            gambar.append({'nama': nama, 'berkas': f.name, 'sha256': sha256(f)})
            say('  ', f.name)

        pilih = set(filter(None, args.sudut.split(','))) or None
        for nama in ('depan', 'belakang', 'kiri', 'kanan', 'atas', 'tigaperempat'):
            v = sudut.get(nama)
            if not v or (pilih and nama not in pilih):
                continue
            page.evaluate('([p, t]) => window.__tempa.view(p, t, true)', [v['p'], v['t']])
            potret(nama)
        for mode in ('urai', 'potongan'):
            if pilih and mode not in pilih:
                continue
            page.evaluate('(m) => window.__tempa.mode(m)', mode)
            page.wait_for_timeout(300)
            potret(mode)
        info = page.evaluate('window.__tempa.info()')
        browser.close()
    if app:
        app.server.shutdown()
    lembar = buat_lembar(tujuan, gambar, m, info)
    laporan = {'mesin': m['id'], 'judul': m['judul'], 'waktu': time.strftime('%Y-%m-%d %H:%M:%S'), 'durasi_s': round(time.time() - t0, 1),
               'perangkat': 'hp 390x844 @2x' if args.hp else 'desktop 1600x1000', 'kualitas': args.kualitas,
               'sumber': 'glb (GLTFLoader)' if args.glb else 'paket json',
               'three': args.three or 'r128 milik repo (cadangan CDN r128)', 'render': info, 'gambar': gambar,
               'lembar': lembar, 'konsol': pesan,
               'catatan': 'Render ini bahan QA independen (qa_visual_viewer). Bandingkan dengan foto referensi dari sudut yang sama; bukan bukti lulus QA.'}
    (tujuan / 'qa.json').write_text(json.dumps(laporan, ensure_ascii=False, indent=1), encoding='utf-8')
    galat_konsol = [p for p in pesan if p['jenis'] in ('error', 'pageerror')]
    say(f'QA tersimpan di {tujuan} ({len(gambar)} gambar, {len(galat_konsol)} galat konsol)')
    sys.exit(1 if galat_konsol else 0)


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
    p = sub.add_parser('siap', help='periksa / pasang pustaka')
    p.add_argument('--pasang', action='store_true')
    p.add_argument('--qa', action='store_true', help='sertakan alat QA (playwright, pillow, chromium)')
    args = ap.parse_args()
    {'mesin': cmd_mesin, 'buat': cmd_buat, 'lihat': cmd_lihat, 'cek': cmd_cek, 'siap': cmd_siap}.get(args.perintah, cmd_panel)(args)


if __name__ == '__main__':
    main()
