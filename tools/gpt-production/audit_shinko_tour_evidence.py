#!/usr/bin/env python3
"""Offline integrity checks for actual Shinko smoke ZIP; not independent visual QA."""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
from zipfile import ZipFile
from PIL import Image, ImageChops

STEPS = ('motor', 'coupling', 'suction', 'impeller', 'volute', 'discharge')
ROUTES = {2: 'suction_demo', 5: 'discharge_demo'}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def pixels(a, b):
    require(a.size == b.size, 'crop size differs')
    r, g, b = ImageChops.difference(a, b).split()
    peak = ImageChops.lighter(ImageChops.lighter(r, g), b)
    hist = peak.histogram()
    return dict(size=list(a.size), changed_gt_0=sum(hist[1:]),
                changed_gt_8=sum(hist[9:]), changed_gt_24=sum(hist[25:]),
                max_channel_delta=max(i for i, n in enumerate(hist) if n),
                bounds=list(peak.getbbox()) if peak.getbbox() else None)


def contrast_diagnostics(on, off):
    """Per-pixel sRGB contrast diagnostic of controlled flow toggles only.

    Not a WCAG test, human-visibility gate, or route-specific segmentation.
    """
    if on.mode != 'RGB' or off.mode != 'RGB' or on.size != off.size:
        raise ValueError('contrast diagnostic requires matching RGB images')
    def linear(v):
        x = v / 255
        return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4
    lut = [linear(i) for i in range(256)]
    def luminance(rgb):
        r, g, b = rgb
        return .2126 * lut[r] + .7152 * lut[g] + .0722 * lut[b]
    ratios, luma_deltas = [], []
    for a, b in zip(on.getdata(), off.getdata()):
        if a == b:
            continue
        x, y = luminance(a), luminance(b)
        ratios.append((max(x, y) + .05) / (min(x, y) + .05))
        luma_deltas.append(abs(sum(w * (u-v) for w, u, v in zip((.2126,.7152,.0722), a, b))))
    if not ratios:
        raise ValueError('no changed pixels for contrast diagnostic')
    def percentile(values, q):
        return sorted(values)[max(0, math.ceil(len(values) * q) - 1)]
    n = len(ratios)
    return dict(changed_pixels=n,
                median_linear_luminance_ratio=round(percentile(ratios,.5),4),
                p90_linear_luminance_ratio=round(percentile(ratios,.9),4),
                ratio_ge_1_5_pixels=sum(v >= 1.5 for v in ratios),
                ratio_ge_2_pixels=sum(v >= 2 for v in ratios),
                median_display_luma_delta=round(percentile(luma_deltas,.5),4),
                display_luma_delta_ge_16_pixels=sum(v >= 16 for v in luma_deltas),
                scope='all changed pixels in same-pose cut-flow crop; thresholds descriptive only')


def audit(path, sha256):
    with path.open('rb') as stream:
        actual = hashlib.file_digest(stream, 'sha256').hexdigest()
    require(actual == sha256.lower(), 'artifact SHA-256 mismatch')
    rows, flows = [], []
    with ZipFile(path) as z:
        require(len(z.namelist()) == len(set(z.namelist())), 'duplicate ZIP entry')
        def data(name):
            return json.loads(z.read(name + '.json'))
        def png(name):
            return Image.open(io.BytesIO(z.read(name + '.png'))).convert('RGB')
        for prefix, viewport, indices in [('1180x720', (1180, 720), range(6)),
                                           ('390x844', (390, 844), range(6)),
                                           ('800x600-fallback', (800, 600), [2])]:
            base = data(prefix)
            require(not base['errors'] and base['probe']['framing']['allInFrame'], prefix + ': base errors/framing')
            require((base['layout']['width'], base['layout']['height']) == viewport, prefix + ': viewport')
            for suffix in ('', '-xray-70', '-xray-flow-70'):
                require(png(prefix + suffix).size == viewport, prefix + suffix + ': image viewport')
            for i in indices:
                stem = f'{prefix}-tour-{i+1}'
                d = data(stem)
                require(png(stem).size == viewport, stem + ': image viewport')
                require(d['step'] == 'tempa-' + STEPS[i] and d['index'] == i, stem + ': wrong step')
                render = d['rendered']
                require(render['index'] == i and render['elapsed'] == i*6+2 and not render['playing'], stem + ': wrong pose')
                w, h = render['stage']
                require(w == viewport[0] and 0 < h <= viewport[1], stem + ': stage size')
                require(len(d['candidates']) == 16, stem + ': missing candidates')
                pick = d['selected']
                require(pick is not None, stem + ': no selected candidate')
                matches = [c for c in d['candidates'] if all(c[k] == pick[k] for k in ('az','el','zoom'))]
                require(len(matches) == 1 and not matches[0]['cameraInside'], stem + ': camera selection')
                c = matches[0]
                label = d['label']
                require(label is not None and label['step'] == d['step'], stem + ': missing/mismatched label')
                require(label['stage'] == render['stage'], stem + ': stale label stage')
                require(len(label['copy']) <= 84 and 0 < len(label['copy'].split()) <= 12, stem + ': label length')
                x, y, lw, lh = label['rect']
                require(lw > 0 and lh > 0 and 0 <= x <= w-lw and 0 <= y <= h-lh, stem + ': label clipped')
                ax, ay = label['anchor']; sx, sy = label['leaderStart']
                require(all(0 <= px <= w and 0 <= py <= h for px, py in ((ax,ay),(sx,sy))), stem + ': leader clipped')
                require(math.isclose(math.hypot(ax-sx, ay-sy), label['leaderLength'], abs_tol=.01) and label['leaderLength'] >= 49, stem + ': leader length')
                if i in ROUTES:
                    require(label['anchorKind'] == 'route' and label['route'] == ROUTES[i], stem + ': wrong flow anchor')
                else:
                    require(label['anchorKind'] == 'part', stem + ': wrong part anchor')
                rows.append(dict(step=stem, context_sample_fraction=c['contextVisible'], route_sample_fraction=c['routeVisible']))
                if i in ROUTES and prefix != '800x600-fallback':
                    f = stem + '-flow'
                    on, off, restored = [png(f + '-' + s) for s in ('on','off','restored')]
                    saved = data(f)
                    delta, repeat = pixels(on, off), pixels(on, restored)
                    require(delta == saved['flow_on_off'] and repeat == saved['repeat_noise_on_on'], f + ': pixel report mismatch')
                    require(repeat['changed_gt_0'] == 0, f + ': uncontrolled repeat')
                    require(delta['changed_gt_0'] > 0, f + ': no rendered difference')
                    contrast = contrast_diagnostics(on, off)
                    require(contrast['changed_pixels'] == delta['changed_gt_0'], f + ': contrast mask mismatch')
                    flows.append(dict(step=f, changed_gt_8=delta['changed_gt_8'], repeat_noise=repeat['changed_gt_0'], contrast=contrast))
    return dict(status='PASS', artifact_sha256=actual, recorded_steps=rows, controlled_cut_flow_pairs=flows,
                xray_flow_pixel_control='UNVERIFIED: STOP and PAUSE images are not a controlled same-pose pair',
                limitations='Integrity/recorded geometry only; context samples are not full-machine framing; no proof of flow direction, contrast, OEM accuracy, live access or independent QA.')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('zip', type=Path)
    p.add_argument('--sha256', required=True, help='Expected digest from GitHub artifact metadata')
    args = p.parse_args()
    print(json.dumps(audit(args.zip, args.sha256), indent=2))
