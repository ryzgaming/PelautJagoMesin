#!/usr/bin/env python3
"""Rekam bukti visual kamar mesin: 6 sudut (depan, belakang, kiri, kanan, atas, 3/4) desktop + HP, satu sistem
dengan aliran, X-ray, langkah tur, dan tukar slot. Menyajikan root repo di 127.0.0.1 (port acak) lalu memakai
Playwright/Chromium (WebGL SwiftShader). Keluaran: PNG per adegan, lembar-kontak.png, laporan.json.

    python3 .agents/skills/kamar-mesin/scripts/rekam.py [--paket produksi/kamar-mesin-r01] [--keluar <folder>]
    python3 .agents/skills/kamar-mesin/scripts/rekam.py --url file-bundel.html   # rekam berkas tunggal (artefak)
"""
import argparse, functools, http.server, json, os, socketserver, threading, time
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
SUDUT = ['3/4', 'depan', 'belakang', 'kiri', 'kanan', 'atas']


def server():
    class Diam(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Diam, directory=REPO)
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def adegan(page, keluar, nama, js, tunggu=1.6):
    if js:
        page.evaluate(js)
    page.wait_for_timeout(int(tunggu * 1000))
    path = os.path.join(keluar, nama + '.webp')
    tmp = os.path.join(keluar, nama + '.png')
    page.screenshot(path=tmp)
    from PIL import Image
    Image.open(tmp).convert('RGB').save(path, 'WEBP', quality=78, method=6)
    os.remove(tmp)
    st = page.evaluate('window.__kamar && window.__kamar.d ? window.__kamar.d.status() : null')
    return {'adegan': nama, 'png': os.path.relpath(path, REPO), 'status': st}


def rekam(url, keluar, viewport, label, hasil):
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = b.new_context(viewport=viewport, device_scale_factor=1, is_mobile=label == 'hp', has_touch=label == 'hp')
        page = ctx.new_page()
        err = []
        page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: err.append(str(e)))
        page.goto(url)
        page.wait_for_function('window.__kamar && (window.__kamar.siap || window.__kamar.galat)', timeout=120000)
        if not page.evaluate('window.__kamar.siap'):
            hasil.append({'viewport': label, 'galat': page.evaluate('window.__kamar.galat'), 'konsol': err})
            b.close(); return
        out = []
        out.append(adegan(page, keluar, f'{label}-pov-awal', None, 1.6))
        out.append(adegan(page, keluar, f'{label}-pov-jalan', "window.__kamar.d.mode('pov',{lihat:{x:20.4,y:12.2,z:5.0}}); window.__kamar.d.gerak(0,-1); setTimeout(()=>window.__kamar.d.gerak(0,0), 3000)", 3.6))
        out.append(adegan(page, keluar, f'{label}-pov-tangga', "window.__kamar.d.mode('pov'); window.__kamar.d.pindahLevel()", 10.0))
        out.append(adegan(page, keluar, f'{label}-pov-tur-air-laut-4', "window.__kamar.d.mode('pov'); window.__kamar.d.tur.mulai('air-laut'); window.__kamar.d.tur.ke(3)", 3.0))
        out.append(adegan(page, keluar, f'{label}-pov-tur-air-tawar-2', "window.__kamar.d.tur.mulai('air-tawar-jacket'); window.__kamar.d.tur.ke(1)", 3.0))
        page.evaluate("window.__kamar.d.tur.tutup(); window.__kamar.d.setSistem(null)")
        for s in SUDUT:
            out.append(adegan(page, keluar, f'{label}-sudut-{s.replace("/", "-")}', f"window.__kamar.d.sudut('{s}', true)", 1.2))
        out.append(adegan(page, keluar, f'{label}-sistem-air-laut', "window.__kamar.d.sudut('3/4', true); window.__kamar.d.setSistem('air-laut')", 2.4))
        out.append(adegan(page, keluar, f'{label}-xray-semua', "window.__kamar.d.setSistem(null); window.__kamar.d.setXray(true)", 1.4))
        out.append(adegan(page, keluar, f'{label}-tur-air-laut-4', "window.__kamar.d.setXray(false); window.__kamar.d.tur.mulai('air-laut'); window.__kamar.d.tur.ke(3)", 2.6))
        out.append(adegan(page, keluar, f'{label}-tur-air-tawar-2', "window.__kamar.d.tur.mulai('air-tawar-jacket'); window.__kamar.d.tur.ke(1)", 2.6))
        page.evaluate("window.__kamar.d.tur.tutup(); window.__kamar.d.setSistem(null)")
        out.append(adegan(page, keluar, f'{label}-tukar-pompa-generik', "window.__kamar.d.tukar('pompa-air-laut-1','pompa-sentrifugal-generik').then(()=>window.__kamar.d.fokus('pompa-air-laut-1'))", 2.6))
        out.append(adegan(page, keluar, f'{label}-tukar-yanmar', "window.__kamar.d.kembalikan().then(()=>window.__kamar.d.tukar('mesin-induk','yanmar-6aym-wet')).then(()=>window.__kamar.d.sudut('3/4'))", 2.6))
        page.evaluate("window.__kamar.d.kembalikan()")
        page.wait_for_timeout(600)
        hasil.append({'viewport': label, 'ukuran': viewport, 'adegan': out, 'konsol_error': err})
        b.close()


def lembar(keluar, berkas, nama='lembar-kontak.png'):
    from PIL import Image, ImageDraw
    ims = [Image.open(os.path.join(REPO, f)).convert('RGB') for f in berkas]
    tw = 420
    th = max(int(im.height * tw / im.width) for im in ims)
    cols = 4
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * tw, rows * (th + 18)), (20, 24, 28))
    d = ImageDraw.Draw(sheet)
    for i, (im, f) in enumerate(zip(ims, berkas)):
        t = im.resize((tw, int(im.height * tw / im.width)))
        x, y = (i % cols) * tw, (i // cols) * (th + 18)
        sheet.paste(t, (x, y + 18))
        d.text((x + 6, y + 3), os.path.basename(f), fill=(200, 210, 215))
    p = os.path.join(keluar, nama.replace('.png', '.webp'))
    sheet.save(p, 'WEBP', quality=80)
    return os.path.relpath(p, REPO)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--paket', default='produksi/kamar-mesin-r01')
    ap.add_argument('--keluar', default='')
    ap.add_argument('--url', default='', help='berkas HTML tunggal (mis. bundel artefak); jalur relatif root repo')
    a = ap.parse_args()
    keluar = os.path.join(REPO, a.keluar or os.path.join(a.paket, 'agensi', 'qa', 'r01', 'render'))
    os.makedirs(keluar, exist_ok=True)
    s = server()
    base = f'http://127.0.0.1:{s.server_address[1]}/'
    url = base + (a.url or f'{a.paket}/ui-workspace/index.html')
    hasil = []
    t0 = time.time()
    rekam(url, keluar, {'width': 1440, 'height': 900}, 'desktop', hasil)
    rekam(url, keluar, {'width': 390, 'height': 844}, 'hp', hasil)
    s.shutdown()
    berkas = [ad['png'] for h in hasil for ad in h.get('adegan', [])]
    lap = {'schema': 'kamar-mesin/rekam@1', 'url': url.replace(base, ''), 'detik': round(time.time() - t0, 1), 'hasil': hasil,
           'lembar_kontak': [lembar(keluar, [ad['png'] for ad in h.get('adegan', [])], 'lembar-' + h['viewport'] + '.png') for h in hasil if h.get('adegan')],
           'catatan': 'Render SwiftShader (tanpa GPU). Bukti ini dari pembuat; QA independen belum dijalankan.'}
    with open(os.path.join(keluar, 'laporan.json'), 'w') as fh:
        json.dump(lap, fh, indent=2, ensure_ascii=False)
    print(json.dumps({'adegan': len(berkas), 'error': {h['viewport']: h.get('konsol_error', h.get('galat')) for h in hasil}, 'lembar': lap['lembar_kontak']}, ensure_ascii=False)[:1500])


if __name__ == '__main__':
    main()
