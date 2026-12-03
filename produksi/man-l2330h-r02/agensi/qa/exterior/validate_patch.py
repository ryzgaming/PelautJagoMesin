import json,struct,hashlib,os,argparse
from pathlib import Path
import numpy as np
parser=argparse.ArgumentParser();parser.add_argument('--workdir',type=Path,required=True);parser.add_argument('--baseline',type=Path,required=True);parser.add_argument('--output',type=Path,required=True);args=parser.parse_args()
D=args.workdir/'model/patches/exterior';BASE=args.baseline;O=args.output;O.mkdir(parents=True,exist_ok=True)

def glb(p):
 b=p.read_bytes();jl=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+jl]);off=20+jl;bl=struct.unpack_from('<I',b,off)[0];return j,b[off+8:off+8+bl]
def local(n):
 if 'matrix'in n:return np.array(n['matrix']).reshape(4,4).T
 x,y,z,w=n.get('rotation',[0,0,0,1]);r=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 m=np.eye(4);m[:3,:3]=r@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
j,b=glb(D/'exterior-patch.glb');base,_=glb(BASE);inv=json.load(open(D/'inventory.json'))['parts'];rep=json.load(open(D/'replacements.json'))['replaceNodeIds'];names=[n['name']for n in j['nodes']];oldnames={n.get('name')for n in base['nodes']};parts={p['id']:p for p in inv};issues=[];tri=0;checked=[]
ports=json.load(open(D/'ports.json'))['ports'];markers={p['marker']:p for p in ports}
assert len(names)==len(set(names))==len(parts)+len(markers)
assert set(names)==set(parts)|set(markers)
assert not(set(names)&oldnames)
assert set(rep)<=oldnames
assert {n.split('_')[2] for n in rep}<={p['component']for p in inv}, 'Removed component lacks replacement'

def scan(i,parent):
 global tri
 n=j['nodes'][i];m=parent@local(n)
 if n['name'] in markers:
  error=float(abs(m[:3,3]-np.array(markers[n['name']]['point'])).max())
  if error>1e-5:issues.append(dict(id=n['name'],marker_position_error_m=error))
 if 'mesh'in n:
  pp=[]
  for prim in j['meshes'][n['mesh']]['primitives']:
   a=j['accessors'][prim['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);p=np.ndarray((a['count'],3),dtype='<f4',buffer=b,offset=offset,strides=(v.get('byteStride',12),4));pp.append((np.c_[p,np.ones(len(p))]@m.T)[:,:3]);tri+=j['accessors'][prim['indices']]['count']//3
  p=np.concatenate(pp);bb=np.array([p.min(0),p.max(0)]);err=float(abs(bb-np.array(parts[n['name']]['bounds_gltf'])).max());checked.append(dict(id=n['name'],max_bound_error_m=err))
  if err>1e-5:issues.append(dict(id=n['name'],error_m=err))
 for c in n.get('children',[]):scan(c,m)
for i in j['scenes'][j.get('scene',0)]['nodes']:scan(i,np.eye(4))
res=dict(status='PASS'if not issues else'FAIL',parts=len(parts),port_markers=len(markers),triangles=tri,replace_nodes=len(rep),max_roundtrip_bound_error_m=max(x['max_bound_error_m']for x in checked),issues=issues,baseline_sha256=hashlib.sha256(BASE.read_bytes()).hexdigest(),patch_sha256=hashlib.sha256((D/'exterior-patch.glb').read_bytes()).hexdigest(),limits='Checks identity, coordinate roundtrip, topology report and counts; not OEM dimensional certification or collision validation of entire engine.')
json.dump(res,open(O/'validation.json','w'),indent=2);print(json.dumps(res,indent=2))
assert not issues
assert tri==sum(p['triangles']for p in inv)
