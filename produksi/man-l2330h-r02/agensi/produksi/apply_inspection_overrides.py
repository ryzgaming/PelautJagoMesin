#!/usr/bin/env python3
"""Classify MAN's outer support frame for X-ray, without editing historical data or geometry."""
import argparse
import hashlib
import json
from pathlib import Path

TARGET = 'SM_base_M1_0'


def apply(model_dir):
    root = Path(model_dir).resolve()
    manifest_path = root / 'manifest.json'
    manifest = json.loads(manifest_path.read_text())
    if manifest.get('id') != 'man-l2330h' or manifest.get('inventory') != 'inventory.json':
        raise ValueError('Only normalized MAN candidate inventory may be edited')
    inventory_path = root / 'inventory.json'
    baseline_path = root / 'baseline-inventory.json'
    if inventory_path.resolve() != root / 'inventory.json' or inventory_path.samefile(baseline_path):
        raise ValueError('Historical inventory must remain immutable')
    original_baseline = baseline_path.read_bytes()
    data = json.loads(inventory_path.read_text())
    targets = [n for n in data['nodes'] if n['id'] == TARGET]
    if len(targets) != 1 or targets[0].get('component') != 'M1' or targets[0].get('group') != 'base':
        raise ValueError('Expected outer support frame identity missing')
    targets[0].update(shell=True, inspection_role='outer-support-frame',
        inspection_basis='Display-only X-ray classification of the welded outer support frame. '
        'Normal view remains solid. This is not an OEM pressure-casing classification; '
        'other base parts and fasteners are unchanged.')
    raw = (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode()
    inventory_path.write_bytes(raw)
    manifest['integrity']['inventory.json'] = hashlib.sha256(raw).hexdigest()
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    if baseline_path.read_bytes() != original_baseline:
        raise ValueError('Historical inventory changed unexpectedly')
    return {'target': TARGET, 'inventorySha256': manifest['integrity']['inventory.json'],
            'geometryChanged': False, 'catalogChanged': False}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--model-dir', required=True)
    print(json.dumps(apply(parser.parse_args().model_dir), indent=2))
