"""Run in Blender Python: inspect route samples against decoded viewer meshes.

blender -b --python-exit-code 1 --python <this-file> -- --report <json>
Uses the same quantized pack positions as the viewer, without changing the model.
Membership uses three-direction ray parity per solid after an AABB prefilter.
If Float32 BVH parity disagrees, a Float64 solid-angle winding check resolves
only a numerically integral outside/inside value; all other values fail closed.
This is a bounded sampled check, not a watertightness/continuous-volume proof.
"""
import argparse
import base64
import hashlib
import json
import math
from pathlib import Path
import sys
import zlib

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

PACKAGE=Path(__file__).resolve().parents[2]
ROOT=PACKAGE.parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--report',type=Path,required=True)
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
routes_path=PACKAGE/'model/assets/routes.json'
routes=json.loads(routes_path.read_text())
assert routes['modelId']=='cooler_heater_plate'
samples={}
for name,link in routes['links'].items():
    cloud=[]
    for span in link['spans']:
        pts=np.asarray(span['points'],float)
        for a,b in zip(pts[:-1],pts[1:]):
            d=b-a;length=np.linalg.norm(d);axis=d/length
            u=np.cross(axis,[0.,0.,1.])
            if np.linalg.norm(u)<1e-8: u=np.cross(axis,[1.,0.,0.])
            u/=np.linalg.norm(u);v=np.cross(axis,u)
            centers=np.linspace(a,b,math.ceil(length/.002)+1)
            cloud.append(centers)
            for theta in np.arange(16)*math.pi/8:
                cloud.append(centers+span['radius_m']*(u*math.cos(theta)+v*math.sin(theta)))
    samples[name]=np.concatenate(cloud)

def inside_solid(tree,point):
    votes=[]
    for direction in [(1.,.371,.517),(.219,1.,.473),(.457,.283,1.)]:
        ray=Vector(direction).normalized();origin=Vector(point);count=0
        for _ in range(200):
            hit,_,_,_=tree.ray_cast(origin,ray,10.)
            if hit is None:break
            count+=1;origin=hit+ray*1e-7
        else:
            return None
        votes.append(count%2)
    if len(set(votes))!=1:return None
    return bool(votes[0])

def winding_membership(triangles,point):
    a,b,c=(triangles-np.asarray(point,dtype=np.float64)).transpose(1,0,2)
    la,lb,lc=(np.linalg.norm(v,axis=1) for v in (a,b,c))
    determinant=np.einsum('ij,ij->i',a,np.cross(b,c))
    denominator=(la*lb*lc+np.einsum('ij,ij->i',a,b)*lc+
                 np.einsum('ij,ij->i',b,c)*la+np.einsum('ij,ij->i',c,a)*lb)
    winding=float(np.sum(2*np.arctan2(determinant,denominator))/(4*np.pi))
    roundoff=256*np.finfo(np.float64).eps*max(1,len(triangles))
    if abs(winding)<=roundoff:return False,winding,roundoff
    if abs(abs(winding)-1)<=roundoff:return True,winding,roundoff
    return None,winding,roundoff

packs={}
failures=[]
for quality,suffix in [('full',''),('lite','-lite')]:
    path=PACKAGE/f'agensi/produksi/tempa/out/cooler_heater_plate{suffix}.json'
    data=json.loads(path.read_text())
    blob=zlib.decompress(base64.b64decode(data['z']))
    vertices=[];faces=[];offset=0;triangle_parts=[];solids=[]
    for mesh in data['meshes']:
        if mesh['name'].endswith('_cut'):continue
        pos=np.frombuffer(blob,dtype='<u2',count=mesh['v']*3,offset=mesh['pos']).reshape(-1,3)
        qmin=np.asarray(mesh['qmin'],dtype=np.float32);qmax=np.asarray(mesh['qmax'],dtype=np.float32)
        xyz=(qmin+pos.astype(np.float32)/65535*(qmax-qmin)).astype(np.float32)
        xyz+=np.asarray(mesh.get('origin',[0,0,0]),dtype=np.float32)
        idx=np.frombuffer(blob,dtype='<u4' if mesh['i32'] else '<u2',count=mesh['i'],offset=mesh['idx']).reshape(-1,3)
        vertices.extend(xyz.tolist());faces.extend((idx.astype(np.int64)+offset).tolist())
        triangle_parts.extend([mesh['name']]*len(idx));offset+=len(xyz)
        solids.append((mesh['name'],xyz.min(0),xyz.max(0),BVHTree.FromPolygons(xyz.tolist(),idx.tolist(),all_triangles=True),xyz[idx].astype(np.float64)))
    tree=BVHTree.FromPolygons(vertices,faces,all_triangles=True)
    report={}
    for name,cloud in samples.items():
        minimum=float('inf');bad=[];nearest_part=None;inside_count=0;ambiguous_count=0;fallback=[]
        for point in cloud:
            hit,normal,index,distance=tree.find_nearest(Vector(point))
            assert hit is not None
            if distance<minimum:
                minimum=distance;nearest_part=triangle_parts[index]
            for part,lo,hi,solid_tree,triangles in solids:
                if np.any(point<lo) or np.any(point>hi):continue
                inside=inside_solid(solid_tree,point)
                if inside is None:
                    inside,winding,roundoff=winding_membership(triangles,point)
                    fallback.append({'part':part,'point':point.tolist(),'winding':winding,
                                     'numerical_roundoff_bound':roundoff,'inside':inside})
                if inside is None:ambiguous_count+=1
                elif inside:inside_count+=1
                if inside is not False and len(bad)<8:
                    bad.append({'point':point.tolist(),'part':part,'inside':inside})
        report[name]={'sample_count':len(cloud),'min_sampled_surface_distance_m':minimum,
                      'nearest_part':nearest_part,'sample_status':'FAIL' if bad else 'PASS',
                      'inside_count':inside_count,'ambiguous_count':ambiguous_count,
                      'parity_fallback_count':len(fallback),'winding_fallback':fallback,'first_failures':bad}
        if bad:failures.append(quality+':'+name)
    control=next(s for s in solids if s[0]=='plate_02')
    control_inside=inside_solid(control[3],[-.017,.61,0.])
    assert control_inside is True, 'Ray-parity negative control failed to detect a solid plate'
    winding_control,winding,_=winding_membership(control[4],[-.017,.61,0.])
    assert winding_control is True,'Solid-angle negative control failed to detect a solid plate'
    packs[quality]={'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'triangles':len(faces),
                    'route_samples':report,'negative_control_inside_plate':control_inside,
                    'negative_control_winding':winding}
result={'schemaVersion':1,'modelId':routes['modelId'],'revision':routes['revision'],
        'scope':'sampled visual-radius route surfaces against assembled SDF baked pack triangles',
        'result':'FAIL' if failures else 'PASS','overall_review_status':'UNVERIFIED',
        'routes_sha256':hashlib.sha256(routes_path.read_bytes()).hexdigest(),
        'checker_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        'method':{'station_spacing_m':.002,'radial_samples':16,
                  'radii':'center and actual visual radius; no additional mesh margin',
                  'membership':'three fixed non-axis ray parity votes per solid; disagreement checked with Float64 solid-angle winding; nonintegral winding fails closed',
                  'distance':'unsigned nearest triangle distance, not used as an inside/outside classifier',
                  'pose':'assembled'},
        'packs':packs,'limitations':[
            'Not a continuous swept-volume, mesh watertightness or fluid/thermal solver proof.',
            'Procedural tie bolt hardware is not in the SDF pack and is outside this checker.',
            'Ray parity requires closed geometry; this checker does not prove all mesh topology is watertight.',
            'Runtime flow TubeGeometry, transform/lifecycle and visual readability require separate checks.',
            'This check is performed by the route-data author, not independent QA.']}
args.report.parent.mkdir(parents=True,exist_ok=True)
args.report.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('PLATE_BAKED_MESH_ROUTE_SAMPLES '+json.dumps({'result':result['result'],
      'packs':{quality:{'sha256':p['sha256'],'routes':{name:{k:v for k,v in row.items() if k not in ('first_failures','winding_fallback')} for name,row in p['route_samples'].items()}} for quality,p in packs.items()}},sort_keys=True))
assert not failures, 'Baked mesh route samples failed: '+', '.join(failures)
