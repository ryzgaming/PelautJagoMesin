"""Sample piston envelopes and rotating dipper against exported casting triangles.
This finite sampling is not continuous collision proof or a manufacturing tolerance.
Run with Blender Python. Numerical sign epsilon is only a floating-point guard.
"""
import json,math,hashlib
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT=Path(__file__).resolve().parents[1]
p=ROOT/'dist/assets/hatlapa-casting.js';text=p.read_text();data=json.loads(text.split('window.HATLAPA_CASTING=',1)[1].rstrip(';\n'))
vertices=[data['positions'][i:i+3] for i in range(0,len(data['positions']),3)]
faces=[data['indices'][i:i+3] for i in range(0,len(data['indices']),3)]
bvh=BVHTree.FromPolygons(vertices,faces,all_triangles=True)
failures=[];count=0;nearest_clearance=float('inf')
def check(point,part,angle):
    global count,nearest_clearance
    point=Vector(point);loc,normal,index,distance=bvh.find_nearest(point)
    signed=(point-loc).dot(normal)
    count+=1;nearest_clearance=min(nearest_clearance,distance)
    if signed < -1e-6 and distance>1e-6:
        if len(failures)<10:failures.append({'part':part,'angle':angle,'point':list(point),'depth':distance})
for degrees in range(360):
    a=math.radians(degrees);r=.38;L=1.25
    for name,bank,z,bore in [('LP',math.pi/4,-.55,.5),('HP',-math.pi/4,-.95,.2083333333)]:
        pr=r*math.cos(a+bank);d=pr+math.sqrt(L*L-r*r+pr*pr)
        for h in [-.155,-.08,.11,.19,.345]:
            for k in range(48):
                radial=bore*math.cos(k/48*2*math.pi);zz=z+bore*math.sin(k/48*2*math.pi)
                x=radial*math.cos(bank)-(d+h)*math.sin(bank)
                y=1.7+radial*math.sin(bank)+(d+h)*math.cos(bank)
                check((x,y,zz),name,degrees)
    for x in [-.03,.03]:
        for y in [-.74,-.42]:
            for z in [-.025,.025]:
                check((x*math.cos(-a)-y*math.sin(-a),1.7+x*math.sin(-a)+y*math.cos(-a),-.75+z),'dipper',degrees)
report={'casting_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'samples':count,'failures':failures,'minimum_sample_distance_model_units':nearest_clearance,'method':'nearest triangle normal sign on closed oriented casting; finite samples; epsilon 1e-6 model units','status':'FAIL' if failures else 'PASS_SAMPLED_ONLY'}
(ROOT/'docs/audit/evidence/presisi-body/clearance.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
assert not failures,'Sampled mechanism penetrates casting'
