#!/usr/bin/env python3
"""Tempa B1 before/after evidence for the public-source SDF example, not the private R04."""
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = ROOT / ".agents/skills/tempa/scripts"
OUT = SCRIPTS / "out"
MID = "shinko_gj_80_25"
BASE = os.environ["OM_TEMPA_QA_BASE"]
if not re.fullmatch(r"[a-f0-9]{40}", BASE):
    raise SystemExit("Expected pinned base SHA.")
def run(*args):
    subprocess.run([sys.executable,*map(str,args)],cwd=SCRIPTS,check=True)
def git_show(path):
    return subprocess.check_output(["git","show",f"{BASE}:{path}"],cwd=ROOT)

# Clean CI checkout only. Never erase a worker's existing Tempa history.
if any((OUT / f"{MID}{suffix}").exists() for suffix in (".json","-lite.json",".glb",".laporan.json")):
    raise SystemExit("Use a fresh CI checkout for baseline comparison.")
with tempfile.TemporaryDirectory(prefix="shinko-base-") as temp:
    d=Path(temp)
    for suffix in (".py",".js"):
        path=f".agents/skills/tempa/scripts/mesin/{MID}{suffix}"
        (d/f"{MID}{suffix}").write_bytes(git_show(path))
    # Canonical baker uses the original definition, original source hashes and shared presets.
    run(SCRIPTS/"bake.py",d/f"{MID}.py","--out",OUT,"--riwayat","0")
    report=OUT/f"{MID}.laporan.json"
    data=json.loads(report.read_text());data["baseline_commit"]=BASE
    report.write_text(json.dumps(data,indent=2)+"\n")
run(ROOT/"tools/gpt-production/check_shinko_tempa_b1.py")
run(SCRIPTS/"tempa.py","buat",MID,"--glb")
# Both captures share the unchanged camera positions and lighting.
# The only detail-builder difference is lid screw attachment, with original fallback.
run(SCRIPTS/"tempa.py","banding",MID,"--cpu","--sudut","depan,belakang,kiri,kanan,atas,tigaperempat,urai,potongan")
run(SCRIPTS/"tempa.py","cek",MID,"--cpu")
run(SCRIPTS/"tempa.py","cek",MID,"--cpu","--hp")
run(SCRIPTS/"tempa.py","cek",MID,"--cpu","--glb","--sudut","tigaperempat,potongan")
print("Tempa B1 capture commands completed. Independent visual review remains UNVERIFIED.")
