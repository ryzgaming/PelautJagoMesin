#!/usr/bin/env python3
"""Prepare a PRIVATE surface-revision candidate from the exact active Shinko owner source.

Run with a legitimate owner-exported model-review JSON or the original R04 gzip.
This tool never fetches credentials, changes the database, uploads, or publishes.
It invokes the canonical Tempa bake, not a second material/bake implementation.
Structural preservation is not visual QA or proof of OEM accuracy.
"""
import argparse
import base64
import copy
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import struct
import subprocess
import sys

REPO = Path(__file__).resolve().parents[2]
PRODUCT = "shinko-gj-sim"
COMPOSER = REPO / "apps/alur-workflow/src/features/publisher/review-runtime/assemble.ts"
TEMPA = REPO / ".agents/skills/tempa/scripts/realisme_glb.py"
MAX_INPUT = 16 * 1024 * 1024
MAX_GLB = 128 * 1024 * 1024


def sha(data):
    return hashlib.sha256(data).hexdigest()


def source_spec():
    # Read the active pinned source once; do not duplicate hashes in revision code.
    pattern = (r"'shinko-gj-sim':\{title:'Shinko GJ 80-25',gzip:'([0-9a-f]{64})',"
               r"html:'([0-9a-f]{64})',bytes:(\d+)\}")
    match = re.search(pattern, COMPOSER.read_text(encoding="utf-8"))
    if not match:
        raise ValueError("Active source manifest changed; audit the adapter first.")
    return {"gzip": match[1], "html": match[2], "bytes": int(match[3])}


def gunzip_limited(packed, limit):
    with gzip.GzipFile(fileobj=io.BytesIO(packed)) as z:
        raw = z.read(limit + 1)
    if len(raw) > limit:
        raise ValueError("Decompressed asset exceeds its limit.")
    return raw


def parse_glb(raw):
    if len(raw) < 20 or struct.unpack_from("<4sII", raw) != (b"glTF", 2, len(raw)):
        raise ValueError("Invalid GLB 2.0 header.")
    chunks = {}
    pos = 12
    while pos < len(raw):
        if pos + 8 > len(raw):
            raise ValueError("Truncated GLB chunk.")
        size, typ = struct.unpack_from("<II", raw, pos)
        pos += 8
        if size % 4 or pos + size > len(raw) or typ in chunks:
            raise ValueError("Invalid GLB chunk.")
        chunks[typ] = raw[pos:pos + size]
        pos += size
    if set(chunks) != {0x4E4F534A, 0x004E4942}:
        raise ValueError("Only self-contained JSON/BIN GLB is supported.")
    doc = json.loads(chunks[0x4E4F534A])
    binary = chunks[0x004E4942]
    if len(doc.get("buffers", [])) != 1 or "uri" in doc["buffers"][0]:
        raise ValueError("External/multiple buffers are not supported.")
    if not 0 <= len(binary) - doc["buffers"][0]["byteLength"] <= 3:
        raise ValueError("Invalid BIN length.")
    if any("uri" in image for image in doc.get("images", [])):
        raise ValueError("External image source requires separate audit.")
    return doc, binary


def extract_source(source, spec):
    if len(source) > MAX_INPUT:
        raise ValueError("Source file exceeds input limit.")
    if source.startswith(b"\x1f\x8b"):
        packed = source
    else:
        envelope = json.loads(source)
        if envelope.get("gzipSha256") != spec["gzip"]:
            raise ValueError("Envelope does not match active manifest.")
        packed = base64.b64decode(envelope["data"], validate=True)
    if sha(packed) != spec["gzip"]:
        raise ValueError("Compressed source hash mismatch.")
    html = gunzip_limited(packed, spec["bytes"])
    if len(html) != spec["bytes"] or sha(html) != spec["html"]:
        raise ValueError("Uncompressed source hash/size mismatch.")
    text = html.decode("utf-8")
    payloads = re.findall(r'<script type="application/json" id="payload">([\s\S]*?)</script>', text)
    if len(payloads) != 1:
        raise ValueError("Expected exactly one canonical payload.")
    payload = json.loads(payloads[0])
    if payload.get("id") != PRODUCT or not isinstance(payload.get("catalog", {}).get("parts"), list):
        raise ValueError("Not the expected Shinko source.")
    glb = gunzip_limited(base64.b64decode(payload["glb"], validate=True), MAX_GLB)
    doc, _ = parse_glb(glb)
    if any("_AUX" in p.get("attributes", {}) for m in doc["meshes"] for p in m["primitives"]):
        raise ValueError("Source is already a Tempa revision; use the original.")
    return glb, payload["catalog"]["parts"]


def verify_surface_only(original, revised):
    old, old_bin = parse_glb(original)
    new, new_bin = parse_glb(revised)
    clean = copy.deepcopy(new)
    if not new_bin.startswith(old_bin):
        raise ValueError("Original binary data changed.")
    for key in ("accessors", "bufferViews"):
        if new[key][:len(old[key])] != old[key]:
            raise ValueError("Original " + key + " changed.")
        clean[key] = clean[key][:len(old[key])]
    clean["buffers"][0]["byteLength"] = old["buffers"][0]["byteLength"]
    if len(new["meshes"]) != len(old["meshes"]) or len(new["nodes"]) != len(old["nodes"]):
        raise ValueError("Mesh or node count changed.")
    aux_ids, views = set(), set()
    for index, (before, after) in enumerate(zip(old["meshes"], clean["meshes"])):
        if len(after["primitives"]) != len(before["primitives"]):
            raise ValueError("Primitive count changed.")
        for pa, pb in zip(before["primitives"], after["primitives"]):
            aux = pb["attributes"].pop("_AUX", None)
            if aux is None:
                if pa.get("mode", 4) == 4:
                    raise ValueError("Triangle primitive lacks Tempa AUX.")
                continue
            if (type(aux) is not int or not len(old["accessors"]) <= aux < len(new["accessors"])
                    or aux in aux_ids):
                raise ValueError("AUX accessor is not unique/appended.")
            aux_ids.add(aux)
            a = new["accessors"][aux]
            pos = old["accessors"][pa["attributes"]["POSITION"]]
            if (a["type"], a["componentType"], a.get("normalized"), a["count"]) != ("VEC4", 5121, True, pos["count"]):
                raise ValueError("Invalid AUX layout.")
            vi = a["bufferView"]
            if type(vi) is not int or not len(old["bufferViews"]) <= vi < len(new["bufferViews"]) or vi in views:
                raise ValueError("AUX buffer view is not unique/appended.")
            views.add(vi)
            view = new["bufferViews"][vi]
            start, size = view.get("byteOffset", 0), view["byteLength"]
            if view["buffer"] != 0 or start < len(old_bin) or size != 4*a["count"] or start+size > len(new_bin):
                raise ValueError("Invalid AUX buffer range.")
            ex = pb.get("extras", {})
            preset = ex.pop("tempa_preset", None)
            if not isinstance(preset, str) or not preset:
                raise ValueError("Missing material preset.")
            if "extras" not in pa and not ex:
                pb.pop("extras", None)
    if not aux_ids or len(aux_ids) != len(new["accessors"])-len(old["accessors"]) or len(views) != len(new["bufferViews"])-len(old["bufferViews"]):
        raise ValueError("Unexpected appended data or no baked AUX.")
    for before, after in zip(old["nodes"], clean["nodes"]):
        ex = after.get("extras", {})
        if "preset" in ex and "preset" not in before.get("extras", {}):
            ex.pop("preset")
        if "extras" not in before and not ex:
            after.pop("extras", None)
    ex = clean.get("extras", {})
    tempa = ex.pop("tempa", None)
    if not isinstance(tempa, dict) or tempa.get("sumber", {}).get("sha256") != sha(original):
        raise ValueError("Tempa metadata does not bind the original GLB.")
    if "extras" not in old and not ex:
        clean.pop("extras", None)
    if clean != old:
        raise ValueError("Original GLB JSON changed beyond the Tempa additions.")
    return {"geometry_and_original_attributes": "PASS",
            "node_transform_material_animation_preserved": "PASS",
            "aux_primitives": len(aux_ids), "nodes": len(old["nodes"]),
            "meshes": len(old["meshes"]), "animation_clips": len(old.get("animations", [])),
            "original_glb_sha256": sha(original), "candidate_glb_sha256": sha(revised),
            "visual_qa": "UNVERIFIED", "oem_accuracy": "UNVERIFIED"}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--source", required=True, type=Path, help="Private owner export of model-review response (JSON or gzip).")
    ap.add_argument("--workspace", required=True, type=Path, help="New empty PRIVATE folder outside checkout.")
    ap.add_argument("--bake", action="store_true", help="Run canonical Tempa realisme_glb.py after verified extraction.")
    ap.add_argument("--samples", type=int, default=1000000, help="Tempa sample count; record actual value, not OEM accuracy.")
    args = ap.parse_args()
    work = args.workspace.resolve()
    if work.is_relative_to(REPO) or (work.exists() and any(work.iterdir())):
        ap.error("Use a new empty private workspace outside the repository.")
    if not 100000 <= args.samples <= 3000000:
        ap.error("Sample budget must be between 100000 and 3000000.")
    if args.source.stat().st_size > MAX_INPUT:
        ap.error("Source too large.")
    spec = source_spec()
    glb, parts = extract_source(args.source.read_bytes(), spec)
    work.mkdir(parents=True, exist_ok=True, mode=0o700)
    (work / "baseline.glb").write_bytes(glb)
    # The source GLB is only part of the viewer: R05/R06 runtime-generated details
    # must be retained by the integrator; do not replace the whole current model.
    definition = {"jenis": "impor-glb", "id": "shinko-gj-80-25-surface",
                  "judul": "Shinko GJ 80-25 — kandidat Tempa",
                  "sumber": "baseline.glb", "ao": {"skala": "auto", "sampel": args.samples, "lantai": True},
                  "potong": {"n": [0, 0, 1], "w": None}, "peta": []}
    config = work / "shinko.impor.json"
    config.write_text(json.dumps(definition, indent=2, ensure_ascii=False), encoding="utf-8")
    receipt = {"product": PRODUCT, "source": spec, "baseline_glb_sha256": sha(glb),
               "catalog_rows": len(parts), "status": "SOURCE_VERIFIED",
               "candidate": None, "independent_qa": "UNVERIFIED", "published": False,
               "limits": ["Offline surface revision only; no geometry/BOM/route claims.",
                          "R05/R06 generated runtime details are not in the source GLB.",
                          "TempaMaterial integration, comparisons and independent QA remain required."]}
    (work / "receipt.json").write_text(json.dumps(receipt, indent=2), encoding="utf-8")
    if args.bake:
        out = work / "out"
        subprocess.run([sys.executable, str(TEMPA), str(config), "--out", str(out)], check=True)
        candidate = out / (definition["id"] + ".glb")
        if not candidate.is_file() or candidate.stat().st_size > MAX_GLB * 2:
            raise ValueError("Tempa output missing or excessive.")
        receipt["candidate"] = verify_surface_only(glb, candidate.read_bytes())
        receipt["status"] = "SURFACE_CANDIDATE_STRUCTURAL_CHECKED"
        (work / "receipt.json").write_text(json.dumps(receipt, indent=2), encoding="utf-8")
    print(json.dumps(receipt, indent=2))


if __name__ == "__main__":
    main()
