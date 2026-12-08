#!/usr/bin/env python3
"""Generate a bounded R03 MAN liner/seal source candidate without editing R02.

This is a SOURCE revision, not an OEM-verified GLB, a ready model, or a new
viewer. Run a real Blender build and independent collision/visual QA privately.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parents[4]
R02 = ROOT / "produksi/man-l2330h-r02/agensi/produksi/internal"
SOURCE_BLOB = "f64b89aaebb2b5a8c0b0376ba25ffb5271ab8500"
HELPERS = ("systems_addons.py", "repair_interfaces.py", "readable_notes.py", "cac_header_fit.py")

# The geometry is illustrative. The existing top seal is fully inside the
# upper liner's 141 mm radius land: its radius only reaches 134 mm.
# Provide a narrow 138 mm groove and a separate 138..144 mm annular seal.
# Keep nominal liner bore, piston clearance, 6 liner placements, and lower
# two seal parameters exactly as they were.
OUTER_OLD = "(.141,top-.076),(.141,top-.046)"
OUTER_NEW = (
    "(.141,top-.076),(.141,top-.074),(.138,top-.073),"
    "(.138,top-.063),(.141,top-.062),(.141,top-.046)"
)
SEAL_OLD = "  record(ring('',.131,.134,.006,(x,y,0),rubber),'INT-LINER-SEAL-"
SEAL_NEW = (
    "  seal_ri,seal_ro=(.138,.144) if j==3 else (.131,.134)\n"
    "  record(ring('',seal_ri,seal_ro,.006,(x,y,0),rubber),'INT-LINER-SEAL-"
)


def git_blob_sha(payload):
    header = ("blob %d\0" % len(payload)).encode("ascii")
    return hashlib.sha1(header + payload).hexdigest()


def radius_at(profile, y, top):
    stop = next(i for i, (_, level) in enumerate(profile) if abs(level-top) < 1e-9)
    for (r0, y0), (r1, y1) in zip(profile[:stop], profile[1:stop+1]):
        if min(y0, y1)-1e-10 <= y <= max(y0, y1)+1e-10:
            if abs(y1-y0) < 1e-12:
                return max(r0, r1)
            return r0 + (r1-r0)*(y-y0)/(y1-y0)
    raise ValueError("Seal height is outside liner outer profile")


def outer_profile(source):
    match = re.search(r"(?m)^ profile=(\[[^\n]+\])$", source)
    if not match:
        raise ValueError("MAN source liner profile unavailable")
    # Exact input is pinned by Git blob identity and only top/bottom are visible.
    top = 1.715
    bottom = top - .587
    return eval(match.group(1), {"__builtins__": {}}, {"top": top, "bottom": bottom})


def revise(payload):
    if git_blob_sha(payload) != SOURCE_BLOB:
        raise ValueError("R02 generator blob changed; refuse unreviewed geometry patch")
    source = payload.decode("utf-8")
    for old in (OUTER_OLD, SEAL_OLD):
        if source.count(old) != 1:
            raise ValueError("Expected MAN liner section changed or duplicated")
    if source.count("for i,x in enumerate(XC,1):") != 1:
        raise ValueError("Six-liner source loop changed")
    before = outer_profile(source)
    corrected = source.replace(OUTER_OLD, OUTER_NEW).replace(SEAL_OLD, SEAL_NEW)
    after = outer_profile(corrected)
    top, bottom = 1.715, 1.715-.587
    old_upper = radius_at(before, top-.068, top)
    new_upper = radius_at(after, top-.068, top)
    for y in (bottom+.089, bottom+.121):
        if abs(radius_at(before, y, top)-radius_at(after, y, top)) > 1e-12:
            raise ValueError("Lower liner seal seats unexpectedly changed")
    for y in (top-.071, top-.068, top-.065):
        if abs(radius_at(after, y, top)-.138) > 1e-9:
            raise ValueError("Upper O-ring is not seated on constant-radius groove")
    if not (old_upper-.134 > .0069 and abs(new_upper-.138) < 1e-9
            and .138-.1125 > .025 and .144 > .141 and .144 < .147):
        raise ValueError("Upper seal groove/liner wall/outer shoulder QA failed")
    if corrected.count("seal_ri,seal_ro=(.138,.144) if j==3 else (.131,.134)") != 1:
        raise ValueError("Liner seal selection not inserted uniquely")
    if corrected.count("XC=[-1.615,-1.245,-.875,-.505,-.135,.235]") != 1:
        raise ValueError("Cylinder datum changed; cannot claim six equal repairs")
    return corrected.encode("utf-8"), {
        "revision": "R03_SOURCE_CANDIDATE", "qa": "ANALYTICAL_PREFLIGHT_ONLY",
        "affectedInstances": 6, "topSealInstances": 6,
        "sourceGitBlob": SOURCE_BLOB,
        "sourceSha256": hashlib.sha256(payload).hexdigest(),
        "candidateSourceSha256": hashlib.sha256(corrected.encode("utf-8")).hexdigest(),
        "upperOldLinerOuterRadius_m": old_upper,
        "upperOldSealOuterRadius_m": .134,
        "upperOldSealBurial_m": old_upper-.134,
        "upperNewGrooveRadius_m": new_upper,
        "upperNewSealInnerRadius_m": .138,
        "upperNewSealOuterRadius_m": .144,
        "upperNewProtrusionAboveLand_m": .144-.141,
        "upperRemainingWall_m": .138-.1125,
        "nominalBoreRadius_m": .1125,
        "upperSealWidth_m": .006,
        "unknown": ["OEM seal count/dimensions", "jacket mating clearance",
                    "mesh Boolean intersections", "3D rendered appearance", "physical unit"],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", type=Path, default=R02/"build_internal.py")
    ap.add_argument("--check", action="store_true", help="Pure analytic QA; no writes")
    ap.add_argument("--output", type=Path, help="New PRIVATE directory for a Blender source candidate")
    args = ap.parse_args()
    if not args.check and args.output is None:
        ap.error("Specify --check or --output; no implicit writes")
    patched, report = revise(args.source.read_bytes())
    if args.output is not None:
        out = args.output.expanduser().resolve()
        if out.exists() or out.is_relative_to(ROOT) or out == R02:
            raise ValueError("Output must be a new private folder OUTSIDE the public repository")
        # Copy required module dependencies without editing the frozen R02 source.
        modules = [(p, (R02/p).read_bytes()) for p in HELPERS]
        out.mkdir(parents=True)
        (out/"build_internal.py").write_bytes(patched)
        for name, data in modules:
            (out/name).write_bytes(data)
        report["helperSha256"] = {
            name: hashlib.sha256(data).hexdigest() for name, data in modules
        }
        report["privateSourceFolder"] = str(out)
        (out/"R03-PROVENANCE.json").write_text(json.dumps(report, indent=2)+"\n")
    print(json.dumps(report, sort_keys=True))


if __name__ == "__main__":
    main()
