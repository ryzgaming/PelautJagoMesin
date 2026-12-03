#!/usr/bin/env python3
"""Numerical checks for both initial Tempa definitions. Not OEM/visual QA."""
import sys
from pathlib import Path
import importlib.util
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'.agents/skills/tempa/scripts'))
def load(pkg,name):
    p=ROOT/'produksi'/pkg/'agensi/produksi/tempa'/f'{name}.py'
    spec=importlib.util.spec_from_file_location(name,p)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
    return m
def sdf(f,p): return float(f(*(np.array([v],dtype=float) for v in p))[0])
p=load('cooler-heater-plate-r01','cooler_heater_plate')
s=load('cooler-heater-shell-tube-r01','cooler_heater_shell_tube')
for m in (p,s):
    assert len(m.PARTS)==len({x.name for x in m.PARTS})
    for part in m.PARTS:
        assert all(a<b for a,b in zip(part.bmin,part.bmax))
        assert part.h>0 and part.target>0
        center=[(a+b)/2 for a,b in zip(part.bmin,part.bmax)]
        assert np.isfinite(sdf(part.sdf,center))
for y,z in p.PORTS:
    assert sdf(p.frame,(p.FRONT-.027,y,z))>0
    assert sdf(p.nozzle,(p.FRONT-.10,y,z))>0
assert sdf(p.frame,(p.FRONT-.027,.61,0))<0
for y in (.22,.45,.68,.91):
    for z in (-.302,.302):
        assert sdf(p.frame,(p.FRONT-.027,y,z))>0
        assert sdf(p.pressure,(p.REAR+.025,y,z))>0
assert p.N==12 and p.PITCH>2*(p.HALF+.0018)
assert len(s.CENTERS)==37
for y,z in s.CENTERS:
    assert np.hypot(y-s.H,z)+s.TR<s.RI
    for side in (-1,1): assert sdf(s.sheet_at(side),(side*(s.L+.013),y,z))>0
shell_part=next(part for part in s.PARTS if part.name=='shell')
assert shell_part.bmin[1] < s.H-.246-2*shell_part.h
assert sdf(s.shell_body,(0,s.H,0))>0
assert sdf(s.shell_body,(0,s.H+s.R-.006,0))<0
for x in (-.69,.69): assert sdf(s.shell_body,(x,s.H+s.R+.045,0))>0
assert sdf(s.head_at(1),(1.24,s.H,0))>0
print("COOLER_HEATER_SOURCE_PASS: plate holes, spacing, shell/nozzle bores, tube sheet bores, 37 tube envelope; not visual QA")
