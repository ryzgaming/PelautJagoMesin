#!/usr/bin/env python3
"""Emit one bounded SQL upload chunk for an already verified private MAN blob.

Run the SQL through the authorized Supabase connector. Never read a service key.
Pending rows cannot be requested by the website's blob-only endpoint. Finalize
only after both expected compressed size and checksum match. No product update.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path


def emit(directory, raw_sha, offset, chunk_size=24576):
    if len(raw_sha) != 64 or any(c not in '0123456789abcdef' for c in raw_sha):
        raise ValueError('Invalid SHA')
    directory = Path(directory)
    manifest = json.loads((directory / 'manifest.json').read_text())
    meta = manifest['blobs'][raw_sha]
    data = (directory / 'blobs' / (meta['gzipSha256'] + '.gz')).read_bytes()
    digest = lambda b: hashlib.sha256(b).hexdigest()
    if digest(data) != meta['gzipSha256'] or len(data) != meta['gzipBytes']:
        raise ValueError('Local compressed blob checksum mismatch')
    table = 'orangmesin_private.review_model_payloads'
    product = 'man-l2330h'
    pending = 'pending-blob-' + raw_sha
    final = 'blob-' + raw_sha
    if offset < 0 or offset > len(data) or chunk_size < 16 or chunk_size > 131072:
        raise ValueError('Invalid chunk range')
    if offset == len(data):
        return (f"update {table} set revision='{final}' where product_id='{product}' "
                f"and revision='{pending}' and model_sha='{raw_sha}' "
                f"and gzip_sha='{digest(data)}' and octet_length(payload)={len(data)} "
                "returning revision,model_sha,gzip_sha,octet_length(payload) as bytes;")
    part = data[offset:offset + chunk_size]
    expression = "decode('" + base64.b64encode(part).decode() + "','base64')"
    if offset == 0:
        return (f"insert into {table}(product_id,revision,model_sha,gzip_sha,payload) "
                f"values ('{product}','{pending}','{raw_sha}','{digest(part)}',{expression}) "
                "on conflict (product_id,revision) do nothing "
                "returning revision,gzip_sha,octet_length(payload) as bytes;")
    return (f"update {table} set payload=payload||{expression},"
            f"gzip_sha='{digest(data[:offset + len(part)])}' where product_id='{product}' "
            f"and revision='{pending}' and model_sha='{raw_sha}' "
            f"and octet_length(payload)={offset} and gzip_sha='{digest(data[:offset])}' "
            "returning revision,gzip_sha,octet_length(payload) as bytes;")


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--directory', required=True)
    p.add_argument('--raw-sha', required=True)
    p.add_argument('--offset', required=True, type=int)
    p.add_argument('--chunk-size', type=int, default=24576)
    a = p.parse_args()
    print(emit(a.directory, a.raw_sha, a.offset, a.chunk_size))
