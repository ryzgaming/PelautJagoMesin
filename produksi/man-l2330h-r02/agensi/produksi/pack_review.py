#!/usr/bin/env python3
"""Package authorized MAN data for the existing private review store.

No HTML, renderer fork, database credentials, or catalogue mutation. Raw geometry
stays in the owner's staging directory; only manifest metadata belongs in Git.
"""
import argparse
import gzip
import hashlib
import json
from pathlib import Path, PurePosixPath

MAX_RAW = 12 * 1024 * 1024
MAX_GZIP = 8 * 1024 * 1024
MAX_TOTAL_RAW = 40 * 1024 * 1024
MAX_TOTAL_GZIP = 12 * 1024 * 1024


def digest(data):
    return hashlib.sha256(data).hexdigest()


def safe_relative(value):
    if not isinstance(value, str) or not value or "\\" in value:
        raise ValueError("Invalid model path")
    p = PurePosixPath(value)
    if p.is_absolute() or any(x in ("", ".", "..") for x in value.split("/")):
        raise ValueError("Model path must stay inside its package")
    return value


def package(model_dir, vendor_dir, output):
    model_dir, vendor_dir, output = map(Path, (model_dir, vendor_dir, output))
    model_dir = model_dir.resolve()
    document = json.loads((model_dir / "manifest.json").read_text())
    if document.get("id") != "man-l2330h":
        raise ValueError("Wrong machine identity")
    refs, blobs = {}, {}
    pending = {}

    def add(data, kind):
        raw_sha = digest(data)
        if raw_sha in blobs:
            if blobs[raw_sha]["type"] != kind:
                raise ValueError("One blob has incompatible types")
            return raw_sha
        packed = gzip.compress(data, compresslevel=9, mtime=0)
        if not 0 < len(data) <= MAX_RAW or not 16 <= len(packed) <= MAX_GZIP:
            raise ValueError("Asset exceeds measured transport budget")
        blobs[raw_sha] = {"gzipSha256": digest(packed), "bytes": len(data),
                          "gzipBytes": len(packed), "type": kind}
        pending[raw_sha] = packed
        return raw_sha

    paths = {"manifest.json", *document.get("assets", {}).values()}
    # These fields can reference extra data outside the generic asset inventory.
    for key in ("inventory", "motion", "motionChannels", "tour", "materials"):
        if isinstance(document.get(key), str):
            paths.add(document[key])
    paths.update(v for v in document.get("effects", {}).values() if isinstance(v, str))
    for entry in document.get("sceneAssets", []):
        paths.update(entry[k] for k in ("url", "inventory", "replacements") if k in entry)
    for path in sorted(paths):
        safe_relative(path)
        source = (model_dir / path).resolve()
        if not source.is_relative_to(model_dir):
            raise ValueError("Symlink escapes model package")
        kind = {".json": "json", ".glb": "glb"}.get(source.suffix)
        if not kind:
            raise ValueError("Model folder contains unsupported runtime data: " + path)
        data = source.read_bytes()
        expected = document.get("integrity", {}).get(path)
        if path != "manifest.json" and expected != digest(data):
            raise ValueError("Missing/stale asset checksum: " + path)
        if kind == "json":
            json.loads(data)
        elif data[:4] != b"glTF":
            raise ValueError("Not a GLB: " + path)
        refs[path] = add(data, kind)
    renderer = {}
    for key, filename in (("three", "three.min.js"), ("orbit", "OrbitControls.js"), ("gltf", "GLTFLoader.js")):
        renderer[key] = add((vendor_dir / filename).read_bytes(), "javascript")
    totals = {"rawBytes": sum(x["bytes"] for x in blobs.values()),
              "gzipBytes": sum(x["gzipBytes"] for x in blobs.values())}
    if totals["rawBytes"] > MAX_TOTAL_RAW or totals["gzipBytes"] > MAX_TOTAL_GZIP:
        raise ValueError("Aggregate asset budget exceeded")
    manifest = {"schema": 1, "id": "man-l2330h-r02", "productId": "man-l2330h",
                "revision": document.get("revision", "R02 kandidat"), "entry": "manifest.json",
                "status": "review-not-catalog", "qa": "UNVERIFIED", "catalogApproval": None,
                "refs": refs, "blobs": blobs, "renderer": renderer,
                "componentCount": document.get("componentCount"),
                "componentCountUnit": document.get("componentCountUnit"),
                "totals": totals}
    output.mkdir(parents=True, exist_ok=True)
    blob_dir = output / "blobs"
    blob_dir.mkdir(exist_ok=True)
    for raw_sha, packed in pending.items():
        target = blob_dir / (blobs[raw_sha]["gzipSha256"] + ".gz")
        if target.exists():
            if target.read_bytes() != packed:
                raise ValueError("Existing content-addressed file is corrupt")
        else:
            target.write_bytes(packed)
    encoded = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()
    (output / "manifest.json").write_bytes(encoded)
    return {"manifestSha256": digest(encoded), "uniqueBlobs": len(blobs), **totals}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--model-dir", required=True)
    p.add_argument("--vendor-dir", required=True)
    p.add_argument("--out", required=True, help="Private directory outside the public repository")
    args = p.parse_args()
    repo = Path(__file__).resolve().parents[4]
    if Path(args.out).resolve().is_relative_to(repo):
        p.error("Packed premium payload must remain outside the public repository")
    print(json.dumps(package(args.model_dir, args.vendor_dir, args.out), indent=2))
