#!/usr/bin/env python3
"""Regenerate the owner's pinned CAT toolkit into private staging.

This runner changes only the old hard-coded output root. It does not run the
toolkit's historic QA finalizer or inherit its PASS claim. Blender stays local.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tarfile

ARCHIVE_SHA256 = '6728153b76d3def0d20e00a4486f5873b6d2e554280cc3dfedc57ed0c7b775d8'
PACKAGE = Path(__file__).resolve().parents[2]
REPO = PACKAGE.parents[1]

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive', type=Path, required=True)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--blender', default='/usr/bin/blender')
    args = parser.parse_args()
    archive, out = args.archive.resolve(), args.out.resolve()
    if out == REPO or REPO in out.parents:
        raise ValueError('Generated geometry must remain outside the repository')
    if sha(archive) != ARCHIVE_SHA256:
        raise ValueError('Unreviewed toolkit archive; source hash differs')
    source = out / 'source'
    source.mkdir(parents=True, exist_ok=True)
    with tarfile.open(archive) as tf:
        members = tf.getmembers()
        for member in members:
            path = Path(member.name)
            if path.is_absolute() or '..' in path.parts or not (member.isdir() or member.isfile()):
                raise ValueError('Unsafe archive member: ' + member.name)
        tf.extractall(source, filter='data')
    toolkit = source / 'toolkit-orang-mesin'
    work = out / 'build'
    for directory in ['scripts', 'logs', 'model/exterior', 'model/internal']:
        (work / directory).mkdir(parents=True, exist_ok=True)
    records = []
    for name, relative in [('exterior', 'skrip-exterior/build.py'), ('internal', 'skrip-internal/build_internal.py')]:
        original = toolkit / relative
        adapted = work / 'scripts' / (name + '.py')
        text = original.read_text()
        count = text.count('/tmp/claude-0/c3512')
        if count < 1:
            raise ValueError('Original output root missing: ' + relative)
        # Includes a source comment; no numeric, shape or pose definition changes.
        adapted.write_text(text.replace('/tmp/claude-0/c3512', str(work)))
        command = [args.blender, '-b', '--python-exit-code', '1', '--python', str(adapted)]
        log_path = work / 'logs' / (name + '.log')
        env = dict(os.environ, FIX='1')
        with log_path.open('w') as log:
            result = subprocess.run(command, stdout=log, stderr=subprocess.STDOUT, env=env)
        record = dict(stage=name, source=relative, sourceSha256=sha(original),
                      adaptedSha256=sha(adapted), outputRootReplacements=count,
                      exitCode=result.returncode, logSha256=sha(log_path))
        records.append(record)
        print(json.dumps(record), flush=True)
        if result.returncode:
            raise RuntimeError('Blender source build failed: ' + str(log_path))
    report = dict(schema=1, archiveSha256=ARCHIVE_SHA256, archiveMembers=len(members),
                  stages=records, historicQaInherited=False, geometryReview='UNVERIFIED',
                  ownerDecision='PENDING', publication='PENDING')
    (out / 'source-build.json').write_text(json.dumps(report, indent=2) + '\n')

if __name__ == '__main__':
    main()
