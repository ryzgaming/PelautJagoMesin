#!/usr/bin/env python3
"""Prepare traceable machine work; never runs agents or changes a catalog."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def read_json(path):
    return json.loads(path.read_text())


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')


def safe_path(base, relative):
    value = Path(relative)
    if value.is_absolute() or '..' in value.parts or '\\' in relative:
        raise ValueError('Unsafe resource path: ' + relative)
    result = (base / value).resolve()
    if not result.is_relative_to(base.resolve()):
        raise ValueError('Resource escapes its root: ' + relative)
    return result


def fingerprint(path):
    if not path.is_file():
        raise ValueError('Missing resource: ' + str(path))
    size = path.stat().st_size
    if size < 512:
        payload = path.read_bytes()
        if payload.startswith(b'version https://git-lfs.github.com/spec/v1'):
            found = re.fullmatch(rb'version https://git-lfs.github.com/spec/v1\noid sha256:([a-f0-9]{64})\nsize (\d+)\n?', payload)
            if not found:
                raise ValueError('Malformed LFS pointer: ' + str(path))
            return {'sha256': found[1].decode(), 'size': int(found[2])}, True
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return {'sha256': digest.hexdigest(), 'size': size}, False


def resource_files(manifest):
    resources = {}
    for resource in manifest['resources']:
        relative = resource['path']
        path = safe_path(ROOT, relative)
        if resource['kind'] == 'tree':
            if not path.is_dir():
                raise ValueError('Missing resource directory: ' + relative)
            paths = subprocess.check_output(
                ['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', relative],
                cwd=ROOT).decode().split('\0')
            paths = sorted(set(p for p in paths if p and '__pycache__' not in Path(p).parts and not p.endswith('.pyc')))
            if not paths:
                raise ValueError('Empty resource directory: ' + relative)
        elif resource['kind'] in ('file', 'bundle-index'):
            paths = [relative]
        else:
            raise ValueError('Unsupported resource kind: ' + resource['kind'])
        resources[resource['id']] = paths
        for name in paths:
            safe_path(ROOT, name)
    return resources


def snapshot():
    manifest = read_json(HERE / 'manifest.json')
    groups = resource_files(manifest)
    files = {name: fingerprint(safe_path(ROOT, name))[0]
             for name in sorted({p for paths in groups.values() for p in paths})}
    return {'schemaVersion': 1, 'studioVersion': manifest['version'],
            'manifestSha256': fingerprint(HERE / 'manifest.json')[0]['sha256'],
            'groups': groups, 'files': files}


def verify(deep=False):
    expected = read_json(HERE / 'resources.lock.json')
    current = snapshot()
    if current != expected:
        changed = sorted(p for p in set(current['files']) | set(expected['files'])
                         if current['files'].get(p) != expected['files'].get(p))
        raise ValueError('Studio resources changed; review and release a new lock. Files: ' + ', '.join(changed[:20]))
    pointers = [p for p in current['files'] if fingerprint(ROOT / p)[1]]
    manifest = read_json(HERE / 'manifest.json')
    baseline = ROOT / manifest['qualityReference']['package']
    bundle = baseline / 'MANIFEST-PAKET.json'
    count = None
    if not fingerprint(bundle)[1]:
        entries = read_json(bundle)['files']
        for item in entries:
            target = safe_path(baseline, item['path'])
            if not target.is_file():
                raise ValueError('Missing indexed baseline file: ' + item['path'])
        count = len(entries)
    if deep:
        subprocess.run([sys.executable, str(baseline / 'tools/verify.py'), '--all'], cwd=ROOT, check=True)
    return {'resourceStatus': 'PASS', 'studioVersion': current['studioVersion'],
            'canonicalFilesChecked': len(current['files']), 'lfsObjectIdentityOnly': pointers,
            'baselineIndexedFilesPresent': count, 'baselineBytesChecked': deep,
            'modelQuality': 'UNVERIFIED', 'agentsStarted': False,
            'note': 'File/hash verification is not geometry, visual QA, agent execution or catalog approval.'}


def prepare(machine, workspace, ai_model):
    verified = verify()
    manifest = read_json(HERE / 'manifest.json')
    presets = read_json(HERE / 'presets.json')['machines']
    preset = next((p for p in presets if p['id'] == machine), None)
    if preset is None:
        raise ValueError('Unknown machine preset: ' + machine)
    workspace = workspace.resolve()
    if workspace.is_relative_to(ROOT):
        raise ValueError('Use a private work directory outside the repository for research and raw inputs.')
    if workspace.exists() and (not workspace.is_dir() or any(workspace.iterdir())):
        raise ValueError('Workspace must be new or empty; existing work will not be overwritten.')
    if not ai_model.strip():
        raise ValueError('The actual AI model ID is required.')
    if preset['toolkitScaffold']:
        subprocess.run([sys.executable, str(ROOT / 'tools/gpt-production/toolkit.py'), 'init',
                        '--workspace', str(workspace), '--brand', preset['brand'],
                        '--model', preset['model'], '--ai-model', ai_model], cwd=ROOT, check=True)
    else:
        workspace.mkdir(parents=True, mode=0o700, exist_ok=True)
        for folder in ('doc', 'qa', 'review'):
            (workspace / folder).mkdir()
    commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT).decode().strip()
    dirty = bool(subprocess.check_output(['git', 'status', '--porcelain'], cwd=ROOT).strip())
    order = {'schemaVersion': 1, 'studioId': manifest['id'], 'studioVersion': manifest['version'],
             'studioResourceLockSha256': fingerprint(HERE / 'resources.lock.json')[0]['sha256'],
             'repositoryCommitAtPreparation': commit, 'workingTreeDirty': dirty,
             'sourceVerifiedAtPreparation': not dirty, 'machine': preset, 'aiModel': ai_model,
             'state': 'research', 'previousActiveModel': {'source': None, 'sha256': None},
             'candidate': {'revision': None, 'sha256': None, 'inlinePreviewUrl': None},
             'roles': [], 'qaVerdict': 'UNVERIFIED', 'ownerApproval': None,
             'catalogReplacementExecuted': False, 'oldPresentationRemoved': False,
             'next': 'Run actual researchers and independent QA. Confirm variant, source access and baseline before modeling.'}
    write_json(workspace / 'studio-order.json', order)
    write_json(workspace / 'engine-studio-resources.json', read_json(HERE / 'resources.lock.json'))
    (workspace / 'ENGINE-STUDIO-PROMPT.md').write_text(
        '# OrangMesin Engine Studio ' + manifest['version'] + '\n\n'
        'Mesin: ' + preset['name'] + '\nID katalog tetap: ' + machine + '\n\n'
        'Baca agensi/engine-studio/README.md, AGENTS.md, agensi/ADOPSI-AI.md dan tools/gpt-production/PROMPT-GPT.md di repo PelautJagoMesin. '
        'Gunakan resource lock yang disertakan. Verifikasi commit, perubahan lokal, alat, model AI aktual dan identitas/varian mesin. '
        'Jika sourceVerifiedAtPreparation bernilai false, commit persiapan belum menjamin seluruh file order dapat diambil; simpan/patok sumber sebelum handoff lintas AI. '
        'Audit sumber model aktif dan simpan baseline sebelum perubahan. Jalankan agen nyata per peran; daftar tugas belum membuktikan agen bekerja. '
        'Pisahkan pemodel luar, internal, integrator dan QA independen. Spesialis menetapkan bagian yang diharapkan berdasarkan sumber sebelum pemodelan. '
        'Yanmar R06 adalah acuan mutu/proses, bukan ukuran, bentuk atau PASS untuk mesin ini.\n\n'
        'Tampilkan kandidat langsung di Alur → Mesin → Model & versi → Preview. Tautan luar saja bukan hasil selesai. '
        'Bandingkan sebelum-sesudah desktop/HP dan enam sudut dengan sumber asli, serta fungsi internal, sambungan dan gerak. '
        'Tandai keterbatasan sumber/alat dan jangan memalsukan bukti.\n\n'
        'Versi lama tetap aktif sampai pemilik menyetujui revisi/hash kandidat ini. Setelah persetujuan yang tercatat, '
        'ganti model aktif pada ID produk yang sama, jaga harga/entitlement, lalu hapus versi lama dari daftar/penyajian aktif. '
        'Riwayat Git tetap untuk pemulihan. CLI prepare tidak menerbitkan, mengganti atau menghapus apa pun.\n\n'
        + ('' if preset['toolkitScaffold'] else 'Kontrak toolkit berorientasi diesel belum langsung berlaku. Mulai penelitian dan adaptasikan rencana/sistem/gate dengan pengujian sebelum produksi; jangan buat sistem atau GLB palsu agar checker lolos.\n'))
    return {'workspace': str(workspace), 'machine': machine, 'state': 'research',
            'studioVerified': verified['resourceStatus'], 'agentsStarted': False,
            'toolkitScaffoldCreated': preset['toolkitScaffold'], 'catalogChanged': False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('lock', help='Explicitly refresh resources.lock.json after reviewing a Studio release.')
    check = commands.add_parser('verify', help='Check resources; does not approve any machine.')
    check.add_argument('--deep', action='store_true', help='Also verify every Yanmar baseline byte (requires Git LFS binaries).')
    init = commands.add_parser('prepare', help='Prepare a new private order; no agents or catalog mutations.')
    init.add_argument('--machine', required=True)
    init.add_argument('--workspace', required=True, type=Path)
    init.add_argument('--ai-model', required=True)
    args = parser.parse_args()
    try:
        if args.command == 'lock':
            current = snapshot()
            write_json(HERE / 'resources.lock.json', current)
            result = {'status': 'LOCK_WRITTEN', 'studioVersion': current['studioVersion'], 'files': len(current['files']), 'modelQuality': 'UNVERIFIED'}
        elif args.command == 'verify':
            result = verify(args.deep)
        else:
            result = prepare(args.machine, args.workspace, args.ai_model)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as error:
        print(json.dumps({'status': 'BLOCKED', 'error': str(error)}, ensure_ascii=False), file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
