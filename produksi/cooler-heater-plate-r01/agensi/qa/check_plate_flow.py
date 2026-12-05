#!/usr/bin/env python3
"""Audit authored route samples against the real plate SDF source.

Scope: source datum/ports, topology, selected channel envelope, positive distance
from source solids, and tour target references. Not CFD, watertightness, full/lite
mesh clearance, visual QA, OEM accuracy, or an independent review verdict.
"""
import argparse
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import sys

import numpy as np

PACKAGE = Path(__file__).resolve().parents[2]
ROOT = PACKAGE.parents[1]
sys.path.insert(0, str(ROOT / '.agents/skills/tempa/scripts'))
SOURCE = PACKAGE / 'agensi/produksi/tempa/cooler_heater_plate.py'
spec = importlib.util.spec_from_file_location('plate_flow_source', SOURCE)
model = importlib.util.module_from_spec(spec)
spec.loader.exec_module(model)
assets = PACKAGE / 'model/assets'
route_path = assets / 'routes.json'
scope_path = assets / 'flow-scope.json'
tour_path = assets / 'tour.json'
routes = json.loads(route_path.read_text())
scope = json.loads(scope_path.read_text())
tour = json.loads(tour_path.read_text())
details_path = SOURCE.with_suffix('.js')
details = json.JSONDecoder().raw_decode(details_path.read_text().split('const def=', 1)[1])[0]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--report', type=Path, help='Write a hash-bound numerical evidence report')
args = parser.parse_args()

STEP = .001
MARGIN = .0008


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def sample_link(link):
    cloud = []
    centers_all = []
    last = None
    length = 0.
    for span in link['spans']:
        assert span['carrier'] in details['bagian'], span['carrier']
        assert span['polyline'] is True and span['kind'] == 'hidden'
        pts = np.asarray(span['points'], dtype=float)
        assert pts.ndim == 2 and pts.shape[1] == 3 and np.all(np.isfinite(pts))
        if last is not None:
            assert np.allclose(last, pts[0], rtol=0, atol=1e-9), 'Disconnected route spans'
        last = pts[-1]
        radius = float(span['radius_m'])
        assert 0 < radius < model.DESIGN['dimensions']['portRadius']
        for a,b in zip(pts[:-1],pts[1:]):
            delta=b-a
            distance=float(np.linalg.norm(delta))
            assert distance > 0
            length += distance
            axis=delta/distance
            u=np.cross(axis,[0.,0.,1.])
            if np.linalg.norm(u)<1e-8:
                u=np.cross(axis,[1.,0.,0.])
            u/=np.linalg.norm(u)
            v=np.cross(axis,u)
            centers=np.linspace(a,b,math.ceil(distance/STEP)+1)
            centers_all.append(centers)
            cloud.append(centers)
            for radius_test in (radius/2,radius+MARGIN):
                for theta in np.arange(16)*2*np.pi/16:
                    cloud.append(centers+radius_test*(u*np.cos(theta)+v*np.sin(theta)))
    return np.concatenate(cloud), np.concatenate(centers_all), length


def source_clearance(cloud):
    x,y,z=cloud.T
    clearance=np.full(len(x), np.inf)
    minima={}
    for part in model.PARTS:
        value=part.sdf(x,y,z)
        assert np.all(np.isfinite(value)), part.name
        minima[part.name]=float(np.min(value))
        clearance=np.minimum(clearance,value)
    return clearance, minima


assert model.FRONT == -.048, 'Source datum changed; regenerate and review routes.'
assert routes['modelId'] == scope['modelId'] == tour['modelId'] == model.ID
assert routes['revision'] == scope['revision'] == tour['revision']
assert set(routes['links']) == {'a_demo','b_demo'}
assert routes['status'] == 'PARTIAL_UNVERIFIED'
assert scope['review_status'] == tour['status'] == 'UNVERIFIED'
assert scope['owner_approval'] == scope['publication'] == 'PENDING'
assert routes['presentation']['startMode'] == 'rakitan'
assert set(routes['presentation']['xrayGroups']) <= set(details['bagian'])
part_names={part.name for part in model.PARTS}
assert set(scope['carrier_ids']) <= part_names
reports={}
controls=[]
for name,index,medium,pair in [('a_demo',0,'fresh_water',('A_IN','A_OUT')),
                             ('b_demo',1,'sea_water',('B_IN','B_OUT'))]:
    link=routes['links'][name]
    assert (link['from'],link['to']) == pair and link['medium'] == medium
    assert link['status']=='partial' and link['geometry_basis']=='UNVERIFIED'
    assert link['direction_basis']=='ILLUSTRATIVE'
    assert np.allclose(link['spans'][0]['points'][0],routes['ports'][pair[0]]['anchor'],rtol=0,atol=1e-9)
    assert np.allclose(link['spans'][-1]['points'][-1],routes['ports'][pair[1]]['anchor'],rtol=0,atol=1e-9)
    xyz,centerline,length=sample_link(link)
    clearance,minima=source_clearance(xyz)
    assert float(np.min(clearance))>0, (name,'source solid intersection',float(np.min(clearance)))
    x,y,z=xyz.T
    pc=model.FRONT+.013+index*model.PITCH
    # Only the chosen channel and its two source port manifolds are allowed.
    # The solids check above separately rejects corrugated surfaces and seals.
    in_channel=(x>=pc+model.HALF-.0018)&(x<=pc+model.PITCH-model.HALF+.0018)&(y>=.219)&(y<=1.001)&(np.abs(z)<=.247)
    in_manifold=np.zeros(len(x),dtype=bool)
    for port_id in pair:
        anchor=routes['ports'][port_id]['anchor']
        in_manifold|=(np.hypot(y-anchor[1],z-anchor[2])<model.D['portRadius'])&(x>=model.FRONT-.154-1e-9)&(x<=pc+model.PITCH/2+.0028+1e-9)
    assert np.all(in_channel|in_manifold), (name,'left selected channel/manifold envelope')
    # Two physical channels remain separate; the middle plate is not a shared
    # fluid volume. Preserve an adversarial control that must hit that plate.
    wrong=np.array([[pc+model.PITCH, .61, 0.]])
    negative,_=source_clearance(wrong)
    assert float(negative[0])<0, 'Negative control failed to intersect the separating plate'
    controls.append({'link':name,'control':'point moved into adjacent solid plate',
                     'source_sdf_m':float(negative[0]),'rejected':True})
    reports[name]={'sample_count':len(xyz),'centerline_samples':len(centerline),
                   'route_length_m':round(length,9),'span_count':len(link['spans']),
                   'min_sampled_source_solid_m':round(float(np.min(clearance)),9),
                   'nearest_parts':dict(sorted(minima.items(),key=lambda item:item[1])[:4]),
                   'selected_channel':f'channel_{index+1:02}','sample_status':'PASS'}

for step in tour['steps']:
    assert step['target'] in details['bagian']
    assert set(step['groups']+step['context']) <= set(details['bagian'])
    assert step['target'] in step['groups']
    assert len(step['label'])<=84 and len(step['label'].split())<=12
    assert step['mode']=='rakitan' and 0<step['xray']<=100
    assert step['evidence_status']=='ILLUSTRATIVE'
    if 'route' in step:
        assert step['route'] in routes['links']
        assert 0<=step['route_range'][0]<step['route_range'][1]<=1

report={'schemaVersion':1,'modelId':model.ID,'revision':routes['revision'],
        'scope':'source SDF route samples and data references only',
        'result':'PASS','overall_review_status':'UNVERIFIED',
        'method':{'spacing_m':STEP,'radial_samples_per_ring':16,
                  'radii':'center, visual_radius/2, visual_radius + audit margin',
                  'audit_margin_m':MARGIN,'acceptance':'positive signed distance from every source solid at sampled points',
                  'tolerance_basis':'numerical source clearance only; no OEM tolerance or continuous swept proof'},
        'sources_sha256':{str(p.relative_to(ROOT)):sha(p) for p in
                          [SOURCE,details_path,assets/'design.json',route_path,scope_path,tour_path,
                           Path(__file__),ROOT/'.agents/skills/tempa/scripts/sdf.py']},
        'routes':reports,'negative_controls':controls,'tour_steps_checked':len(tour['steps']),
        'limitations':['Discrete samples are not a proof of the complete continuous volume.',
                       'Checks use the analytic source, not simplified baked full/lite triangles.',
                       'No CFD, heat balance, watertightness, pressure rating or OEM validation.',
                       'Browser animation, independent visual QA and physical-phone performance are separate.']}
if args.report:
    args.report.parent.mkdir(parents=True,exist_ok=True)
    args.report.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print('PLATE_FLOW_SOURCE_SAMPLES '+json.dumps({'result':report['result'],'routes':reports,
      'tour_steps_checked':len(tour['steps']),'overall_review_status':'UNVERIFIED'},sort_keys=True))
