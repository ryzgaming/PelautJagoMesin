#!/usr/bin/env python3
"""Numerical B1 geometry checks before bake. Not OEM or visual QA."""
import sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = ROOT / ".agents/skills/tempa/scripts"
sys.path.insert(0, str(SCRIPTS))
from mesin import shinko_gj_80_25 as m

def distance(f, p):
    return float(f(*(np.array([a], dtype=np.float32) for a in p))[0])

parts = {p.name: p for p in m.PARTS}
assert len(parts) == len(m.PARTS)
assert {"motor_terminal_gasket", "motor_terminal_lid"} <= parts.keys()
# Cover at its own datum, gasket at the joint, cast housing below:
x, z = .68, .058
for y, expected in [(m.HS+.160, "motor"),(m.HS+.169, "motor_terminal_gasket"),(m.HS+.180, "motor_terminal_lid")]:
    hits = [name for name in ("motor","motor_terminal_gasket","motor_terminal_lid") if distance(parts[name].sdf,(x,y,z))<-.0001]
    assert hits == [expected], (y,hits,expected)
assert distance(m.motor,(.68,m.HS+.150,0.))>0, 'terminal recess must be open'
assert distance(m.motor_terminal_gasket,(.68,m.HS+.169,0.))>0, 'gasket must have an aperture'
# Coaming/boss were truncated by old grid; verify actual occupied samples are retained.
for name,p in [("suction",(-.588,.01,0)),("bed",(-.062,.06,.14))]:
    part=parts[name]
    assert distance(part.sdf,p)<0,(name,p,distance(part.sdf,p))
    assert all(lo+h<=v<=hi-h for lo,v,hi,h in zip(part.bmin,p,part.bmax,[part.h]*3)),(name,p)
# Pipe end is a true annulus, not an artificial closed plane from grid clamping.
y=m.DISCHARGE_END-.001
assert distance(m.discharge_pipe,(0,y,0))>0
assert distance(m.discharge_pipe,(.042,y,0))<0
assert distance(m.discharge_pipe,(.042,m.DISCHARGE_END+.003,0))>0
assert parts["discharge"].bmax[1]-m.DISCHARGE_END>=2*parts["discharge"].h
# Corrected machining predicates: contact faces but not adjacent radial wall.
def zone(f, p, n):
    return bool(f(*(np.array([a]) for a in (*p,*n)))[0])
assert zone(m.casing_machined,(.048,m.HS+.16,0),(1,0,0))
assert not zone(m.casing_machined,(.048,m.HS+.16,0),(0,1,0))
assert zone(m.cover_machined,(.048,m.HS+.16,0),(-1,0,0))
assert zone(m.suction_machined,(-.128,m.HS+.07,0),(1,0,0))
assert zone(m.discharge_machined,(.06,m.DY0+.003,0),(0,-1,0))
print("SHINKO_B1_NUMERICAL_PASS: terminal separation, grid clearance, open pipe end, machined faces; not OEM or visual QA")
