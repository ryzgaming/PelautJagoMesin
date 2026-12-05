#!/usr/bin/env python3
"""Emit one verified, content-addressed draft upload; never changes products.

The authorized database connector executes the SQL. This tool neither reads
credentials nor connects to a server. Existing hashes are immutable.
"""
import argparse
import base64
import gzip
import hashlib
import json
from pathlib import Path


def emit(directory, raw_sha, offset=None, chunk_size=524288):
    directory = Path(directory)
    manifest = json.loads((directory / 'upload-manifest.json').read_text())
    allowed = {'desmi-nslh-review', 'taiko-hd300b-review', 'mitsubishi-sjh-review',
               'cat-3512c-review', 'jwp-26-c80-review', 'kamar-mesin-review'}
    model = manifest['id']
    if model not in allowed or len(raw_sha) != 64 or any(c not in '0123456789abcdef' for c in raw_sha):
        raise ValueError('Invalid draft identity or checksum')
    meta = manifest['blobs'][raw_sha]
    packed = (directory / 'blobs' / (meta['gzipSha256'] + '.gz')).read_bytes()
    raw = gzip.decompress(packed)
    digest = lambda b: hashlib.sha256(b).hexdigest()
    if digest(packed) != meta['gzipSha256'] or len(packed) != meta['gzipBytes'] or digest(raw) != raw_sha or len(raw) != meta['bytes']:
        raise ValueError('Private payload integrity failure')
    json.loads(raw)
    table = 'orangmesin_private.draft_review_payloads'
    cols = 'model_id,model_sha,gzip_sha,raw_bytes,octet_length(payload) as gzip_bytes'
    if offset is not None:
        if offset < 0 or offset > len(packed) or not 16 <= chunk_size <= 524288:
            raise ValueError('Invalid chunk range')
        pending = 'pending-' + model
        if offset == len(packed):
            return (f"update {table} set model_id='{model}' where model_id='{pending}' "
                    f"and model_sha='{raw_sha}' and gzip_sha='{digest(packed)}' and octet_length(payload)={len(packed)} "
                    f"and not exists(select 1 from {table} where model_id='{model}' and model_sha='{raw_sha}') returning {cols};")
        part = packed[offset:offset + chunk_size]
        expression = "decode('" + base64.b64encode(part).decode() + "','base64')"
        if offset == 0:
            return (f"insert into {table}(model_id,model_sha,gzip_sha,raw_bytes,payload) values "
                    f"('{pending}','{raw_sha}','{digest(part)}',{len(raw)},{expression}) "
                    f"on conflict (model_id,model_sha) do nothing returning {cols};")
        return (f"update {table} set payload=payload||{expression},gzip_sha='{digest(packed[:offset+len(part)])}' "
                f"where model_id='{pending}' and model_sha='{raw_sha}' and octet_length(payload)={offset} "
                f"and gzip_sha='{digest(packed[:offset])}' returning {cols};")
    encoded = base64.b64encode(packed).decode()
    if len(packed) > 524288:
        raise ValueError('Use bounded --offset chunks for this payload')
    return (f"with added as (insert into {table}(model_id,model_sha,gzip_sha,raw_bytes,payload) "
            f"values ('{model}','{raw_sha}','{meta['gzipSha256']}',{len(raw)},decode('{encoded}','base64')) "
            f"on conflict (model_id,model_sha) do nothing returning {cols}) "
            f"select * from added union all select {cols} from {table} "
            f"where model_id='{model}' and model_sha='{raw_sha}' and gzip_sha='{meta['gzipSha256']}' "
            f"and raw_bytes={len(raw)} and octet_length(payload)={len(packed)} and not exists(select 1 from added);")


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('directory')
    p.add_argument('raw_sha')
    p.add_argument('--offset',type=int)
    p.add_argument('--chunk-size',type=int,default=524288)
    a = p.parse_args()
    print(emit(a.directory, a.raw_sha, a.offset, a.chunk_size))
