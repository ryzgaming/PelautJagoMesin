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


# Sample the exact route points used by the viewer, not a second hard-coded route.
# This is a source-SDF sampling gate, not a proof of clearance in the simplified
# baked triangles, all procedural parts, continuous motion or an OEM tolerance.
import json
import subprocess
import math

binding = ROOT / "apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js"
routes = json.loads(subprocess.check_output(
    ["node", "-e", "require(process.argv[1]);process.stdout.write(JSON.stringify(globalThis.TempaReviewBindings.pipeRoutes()));", str(binding)],
    text=True,
))["links"]
assert set(routes) == {"suction_demo", "discharge_demo"}
report = {}
for name, link in routes.items():
    assert link["status"] == "partial" and link["geometry_basis"] == "UNVERIFIED"
    previous = None
    cloud = []
    sample_radius = None
    for span in link["spans"]:
        points = np.asarray(span["points"], dtype=float)
        radius = span["radius_m"]
        assert radius == .008 and span["polyline"] is True
        if previous is not None:
            assert np.linalg.norm(points[0]-previous) < 1e-9, (name, "span discontinuity")
        previous = points[-1]
        for a,b in zip(points[:-1],points[1:]):
            delta = b-a
            length = np.linalg.norm(delta)
            assert length > 0
            unit = delta/length
            normal = np.cross(unit, [0,0,1])
            if np.linalg.norm(normal)<1e-8:
                normal = np.cross(unit, [1,0,0])
            normal /= np.linalg.norm(normal)
            binormal = np.cross(unit,normal)
            # Check center and two concentric rings; 2 mm axial sampling and
            # 16 angles. Include a 2 mm visualization margin outside the ribbon.
            step_count = max(1, math.ceil(length/.002))
            centers = np.linspace(a,b,step_count+1)
            cloud.extend(centers)
            for rr in (radius*.5, radius+.002):
                for theta in np.arange(16)*2*np.pi/16:
                    cloud.extend(centers+rr*(normal*np.cos(theta)+binormal*np.sin(theta)))
    p = np.asarray(cloud, dtype=np.float32)
    x,y,z = p.T
    if name == "suction_demo":
        cavity = np.minimum(m.suction_cav(x,y,z),m.casing_cav(x,y,z))
        solid = np.minimum(m.suction_pipe(x,y,z),m.casing(x,y,z))
        # Gasket bore in the JS detail source is .051 m; the annulus does not
        # obstruct the sampled path at the flange. The impeller is intentionally
        # not crossed; keep the route upstream of its minimum x (-.066).
        at_gasket = (x>=-.128)&(x<=-.125)
        assert np.all(np.hypot(y[at_gasket]-m.HS,z[at_gasket]) < .051)
        assert np.max(x)<-.066
    else:
        cavity = m.discharge_cav(x,y,z)
        solid = m.discharge_pipe(x,y,z)
        # JS builder's fixed-open disc: cylinder radius .0395, thickness .006,
        # axis X, y center DY0+.128+.021+.023. Never infer its state from the
        # old gland-packing simulator or claim this is an operating valve model.
        valve_y = m.DY0+.128+.021+.023
        disc_sdf = m.cyl2(np.hypot(y-valve_y,z),x,.0395,-.003,.003)
        solid = np.minimum(solid,disc_sdf)
        assert p[:,0].min()>.003
    assert np.all(np.isfinite(cavity)) and np.all(np.isfinite(solid)), name
    assert np.max(cavity)<-.001, (name, "cavity sample outside", float(np.max(cavity)))
    assert np.min(solid)>.001, (name, "solid clearance sample", float(np.min(solid)))
    report[name] = {"samples":len(p), "min_sampled_solid_distance_m":round(float(np.min(solid)),6),
                    "max_sampled_cavity_sdf_m":round(float(np.max(cavity)),6)}
print("SHINKO_PIPE_ROUTE_SDF_SAMPLES " + json.dumps(report,sort_keys=True))

# Offline candidate regression. Do not activate this route in the viewer: the
# baked mesh and procedural hardware/rotor connection still need actual QA.
from audit_shinko_nozzle_joint import audit_bridge
print("SHINKO_VOLUTE_BRIDGE_CANDIDATE " + json.dumps(audit_bridge(), sort_keys=True))
