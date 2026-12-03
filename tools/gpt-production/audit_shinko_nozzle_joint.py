#!/usr/bin/env python3
"""Offline Shinko nozzle/flange candidate: analytic SDF only, no runtime changes.

Run from a checkout with NumPy: python tools/gpt-production/audit_shinko_nozzle_joint.py
The source geometry is an estimated reconstruction, not OEM geometry or CFD.
"""
import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = ROOT / '.agents/skills/tempa/scripts'
sys.path[:0] = [str(SCRIPTS), str(SCRIPTS / 'mesin')]
import shinko_gj_80_25 as m

RADIUS = .008
MARGIN = .002
STEP = .001


def sample(points):
    """Centres plus two rings; duplicate junction stations intentionally retained."""
    batches = []
    for a, b in zip(points[:-1], points[1:]):
        d = b - a
        length = np.linalg.norm(d)
        if length <= 0:
            raise ValueError('zero-length segment')
        u = d / length
        v = np.cross(u, np.eye(3)[np.argmin(np.abs(u))])
        v /= np.linalg.norm(v)
        w = np.cross(u, v)
        theta = np.arange(32) * 2 * np.pi / 32
        ring = np.cos(theta)[:, None] * v + np.sin(theta)[:, None] * w
        offsets = np.vstack([np.zeros((1, 3)), ring * RADIUS / 2, ring * (RADIUS + MARGIN)])
        centres = a + np.linspace(0, 1, int(np.ceil(length / STEP)) + 1)[:, None] * d
        batches.append((centres[:, None, :] + offsets).reshape(-1, 3))
    return np.concatenate(batches)


def sample_sphere(points):
    """Station spacing <= 0.75 mm; centre and two spherical shells.

    The 10 mm shell includes 2 mm visualization margin around the 8 mm
    ribbon. Spherical sampling also covers bends and endpoints; it remains
    discrete, not a continuous clearance proof.
    """
    offsets = [[0., 0., 0.]]
    for rad in ((RADIUS + MARGIN) / 2, RADIUS + MARGIN):
        for i in range(13):
            a = np.pi * i / 12
            n = 1 if i in (0, 12) else 32
            for b in np.arange(n) * 2 * np.pi / n:
                offsets.append([rad*np.cos(a), rad*np.sin(a)*np.cos(b),
                                rad*np.sin(a)*np.sin(b)])
    offsets = np.asarray(offsets)
    batches = []
    for a, b in zip(points[:-1], points[1:]):
        length = np.linalg.norm(b-a)
        if not np.isfinite(length) or length <= 0:
            raise ValueError('invalid segment')
        centres = np.linspace(a, b, int(np.ceil(length/.00075))+1)
        batches.append((centres[:, None, :] + offsets[None, :, :]).reshape(-1, 3))
    return np.concatenate(batches)


def inspect(points, sampler=sample):
    q = sampler(np.asarray(points, dtype=float))
    x, y, z = q.T
    rho = np.hypot(x, z)
    # Three actual carriers: casing, 3 mm gasket, discharge lower bore.
    before = y <= m.DY0
    joint = (y >= m.DY0) & (y <= m.DY0 + .003)
    after = y >= m.DY0 + .003
    casing, pipe = m.casing(x, y, z), m.discharge_pipe(x, y, z)
    cavity, outer = m.casing_cav(x, y, z), m.casing_ext(x, y, z)
    bore = m.discharge_cav(x, y, z)
    # JS ring: G.ring(.04,.067,0,.003).rotateZ(PI/2).translate(0,DY0,0).
    gasket = np.maximum.reduce([.04-rho, rho-.067, m.DY0-y, y-(m.DY0+.003)])
    values = [casing, pipe, gasket]
    if not all(np.all(np.isfinite(a)) for a in values + [cavity, outer, bore]):
        raise ValueError('nonfinite SDF')
    failures = {
        'casing_solid': casing <= 0,
        'pipe_solid': pipe <= 0,
        'gasket_solid': gasket <= 0,
        'outside_casing_cavity': before & (cavity >= 0),
        'outside_casing_envelope': before & (outer > 1e-8),
        'outside_joint_aperture': joint & (rho >= .04),
        'outside_lower_bore': after & (bore >= 0),
        'inside_nominal_impeller_radius': np.hypot(y-m.HS,z) <= m.R2,
    }
    counts = {k: int(np.count_nonzero(v)) for k, v in failures.items()}
    return dict(samples=len(q), region_samples=dict(casing=int(before.sum()), gasket=int(joint.sum()), lower_bore=int(after.sum())),
                failures=counts, min_casing_solid_mm=float(1000*casing.min()),
                min_pipe_solid_mm=float(1000*pipe.min()),
                min_gasket_aperture_mm=float(1000*(.04-rho[joint]).min()) if joint.any() else None,
                max_casing_cavity_mm=float(1000*cavity[before].max()) if before.any() else None,
                min_nominal_impeller_radial_gap_mm=float(1000*(np.hypot(y-m.HS,z)-m.R2).min()),
                status='FAIL' if any(counts.values()) or not all([before.any(),joint.any(),after.any()]) else 'PASS')


def check_source():
    binding = (ROOT / 'apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js').read_text()
    model_js = (SCRIPTS / 'mesin/shinko_gj_80_25.js').read_text()
    if "span('discharge','lower_bore',[[.021,.626,0],[.021,.733,0]])" not in binding or 'radius_m:.008' not in binding:
        raise ValueError('production route changed; re-audit')
    if 'G.ring(0.04, 0.067, 0, 0.003).rotateZ(PI / 2).translate(0, DY0, 0)' not in model_js:
        raise ValueError('gasket source changed; re-audit')
    if not np.isclose(m.DY0, .610):
        raise ValueError('flange datum changed; re-audit')



def audit_bridge():
    """Candidate volute-to-existing-discharge connection; never runtime data."""
    check_source()
    t = np.linspace(.65, 1, 25)[:, None]
    p0,p1,p2,p3 = map(np.asarray, (m.C0,m.C1,m.C2,m.C3))
    curve = (1-t)**3*p0 + 3*(1-t)**2*t*p1 + 3*(1-t)*t*t*p2+t**3*p3
    # Bypass the estimated tongue wall with a measured-clearance candidate.
    # These waypoints are a reconstruction, NOT a documented OEM flow line.
    points = np.vstack([[[0,.4175,.1225],[0,.45925,.1225],[0,.4885,.09]],
                        curve, [[.021,m.DY0,0],[.021,.626,0]]])
    candidate = inspect(points, sample_sphere)
    negative_points = points.copy()
    negative_points[-2:,0] = .071
    negative = inspect(negative_points, sample_sphere)
    if negative['status'] != 'FAIL' or not negative['failures']['outside_joint_aperture']:
        raise ValueError('bridge negative control escaped rejection')
    # 1 mm extra diagnostic distance beyond the sampled 2 mm ribbon margin.
    # This is an internal visual-routing threshold, not an OEM tolerance.
    if (candidate['status'] != 'PASS' or candidate['min_casing_solid_mm'] <= 1
        or candidate['min_pipe_solid_mm'] <= 1
        or candidate['min_gasket_aperture_mm'] <= 1
        or candidate['max_casing_cavity_mm'] >= -1
        or candidate['min_nominal_impeller_radial_gap_mm'] <= 1):
        raise ValueError('bridge candidate failed source SDF gate: '+json.dumps(candidate))
    return dict(scope='estimated casing and discharge source SDF, analytic gasket aperture and nominal impeller envelope; not baked mesh, procedural hardware, CFD, actual rotor passage or independent QA',
                radius_mm=8, outer_sample_radius_mm=10, max_station_spacing_mm=.75,
                offsets_per_station=709, points_m=points.tolist(),
                candidate=candidate, negative_offset=negative, animation_approved=False)


def audit():
    check_source()
    def route(t, x=.021):
        t = np.linspace(t, 1, 25)[:, None]
        p0,p1,p2,p3 = map(np.asarray, (m.C0,m.C1,m.C2,m.C3))
        curve = (1-t)**3*p0 + 3*(1-t)**2*t*p1 + 3*(1-t)*t*t*p2+t**3*p3
        return np.vstack([curve, [x,m.DY0,0], [x,.626,0]])
    candidate = inspect(route(.6))
    alternative = inspect(route(.8))
    negative = inspect(route(.6,.071))
    if negative['status'] != 'FAIL' or not negative['failures']['outside_joint_aperture']:
        raise ValueError('negative offset control escaped rejection')
    return dict(scope='sampled analytic SDF of casing and lower pipe, analytic gasket aperture and nominal impeller radius; not mesh, swept-volume, pressure or independent QA',
                radius_mm=8, outer_sample_radius_mm=10, max_station_spacing_mm=1,
                candidate_t06=candidate, alternative_t08=alternative, negative_offset=negative,
                animation_approved=False)


if __name__ == '__main__':
    result = audit()
    result['volute_bridge'] = audit_bridge()
    print(json.dumps(result, indent=2))
    sys.exit(0 if result['candidate_t06']['status'] == 'PASS' else 1)
