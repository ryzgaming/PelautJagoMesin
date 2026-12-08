#!/usr/bin/env python3
"""Pratinjau satu zona kamar mesin: 4 pandangan (2 sudut tinggi + 2 mata manusia) dan lembar kontak.
Dipakai spesialis zona untuk menilai bentuk sebelum menyerahkan; bukan pengganti QA independen.

    python3 .agents/skills/kamar-mesin/scripts/lihat-zona.py purifier [--keluar /tmp/zona-purifier] [--hp]
Keluaran: <keluar>/<zona>-1..4.png, <zona>-lembar.png; mencetak galat konsol (harus kosong).
"""
import argparse, functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('zona')
    ap.add_argument('--paket', default='produksi/kamar-mesin-r01')
    ap.add_argument('--keluar', default=None)
    ap.add_argument('--hp', action='store_true')
    a = ap.parse_args()
    keluar = a.keluar or f'/tmp/zona-{a.zona}'
    os.makedirs(keluar, exist_ok=True)

    class Diam(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x):
            pass
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Diam, directory=REPO))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_address[1]}/{a.paket}/ui-workspace/index.html'
    vp = {'width': 390, 'height': 780} if a.hp else {'width': 1280, 'height': 800}
    err, out = [], []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        page = b.new_context(viewport=vp, device_scale_factor=1).new_page()
        page.on('console', lambda m: err.append(m.text) if m.type == 'error' and '404' not in m.text else None)
        page.on('pageerror', lambda e: err.append(str(e)))
        page.goto(url)
        page.wait_for_function('window.__kamar && (window.__kamar.siap || window.__kamar.galat)', timeout=180000)
        if not page.evaluate('window.__kamar.siap'):
            print('GALAT MUAT:', page.evaluate('window.__kamar.galat'), err); return 2
        zs = page.evaluate('window.__kamar.d.zona()')
        z = next((q for q in zs if q['id'] == a.zona), None)
        if not z or z.get('kosong'):
            print('zona tidak ada/kosong:', a.zona, zs); return 2
        x0, y0, z0 = z['asal']; W = z['area']['x'][1] - z['area']['x'][0]; D = z['area']['z'][1] - z['area']['z'][0]; H = z['area']['tinggi_m']
        cx, cz = x0 + W / 2, z0 + D / 2
        page.evaluate("window.__kamar.d.setLabel(false)")
        # sisi dalam (ke centerline) dipakai untuk kamera supaya tidak menembus lambung
        sisi = -1 if cz > 0 else 1
        views = [
            ('tinggi-dalam', [cx - W * 0.55, y0 + H * 0.95 + 0.6, cz + sisi * (D * 0.5 + 3.2)], [cx, y0 + H * 0.3, cz]),
            ('tinggi-ujung', [x0 + W + 2.2 if x0 + W + 2.2 < 27.5 else x0 - 2.2, y0 + H * 0.95 + 0.4, cz + sisi * D * 0.25], [cx, y0 + H * 0.3, cz]),
            ('mata-1', [x0 + W * 0.15, y0 + 1.62, cz + sisi * (D * 0.5 - 0.5)], [cx + W * 0.2, y0 + 0.9, cz - sisi * D * 0.2]),
            ('mata-2', [x0 + W * 0.85, y0 + 1.62, cz + sisi * (D * 0.5 - 0.5)], [cx - W * 0.2, y0 + 0.9, cz - sisi * D * 0.2]),
        ]
        files = []
        for i, (nm, pos, tgt) in enumerate(views, 1):
            page.evaluate(f"window.__kamar.d.kamera({json.dumps(pos)}, {json.dumps(tgt)})")
            page.wait_for_timeout(1500)
            f = os.path.join(keluar, f'{a.zona}-{i}-{nm}.png'); page.screenshot(path=f); files.append(f)
        b.close()
    ims = [Image.open(f) for f in files]
    w, h = ims[0].size
    sheet = Image.new('RGB', (w * 2, h * 2))
    for i, im in enumerate(ims):
        sheet.paste(im, ((i % 2) * w, (i // 2) * h))
    sheet = sheet.resize((w, h))
    sp = os.path.join(keluar, f'{a.zona}-lembar.png'); sheet.save(sp)
    print(json.dumps({'zona': a.zona, 'lembar': sp, 'gambar': files, 'galat_konsol': err}, ensure_ascii=False, indent=1))
    return 2 if err else 0


if __name__ == '__main__':
    raise SystemExit(main())
