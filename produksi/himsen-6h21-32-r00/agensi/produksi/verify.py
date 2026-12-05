import collections,struct,json,hashlib,math
from pathlib import Path
p=Path(__file__).parent/'HiMSEN-6H21-32-R00.glb'; b=p.read_bytes()
magic,ver,size,n,kind=struct.unpack_from('<4sIIII',b)
assert (magic,ver,size,kind)==(b'glTF',2,len(b),0x4e4f534a)
j=json.loads(b[20:20+n]); binary=memoryview(b)[28+n:]
def acc(i):
 a=j['accessors'][i]; assert a['componentType']==5126
 v=j['bufferViews'][a['bufferView']]; off=v.get('byteOffset',0)+a.get('byteOffset',0)
 fmt='<'+{'SCALAR':'f','VEC3':'fff','VEC4':'ffff'}[a['type']]
 stride=v.get('byteStride',struct.calcsize(fmt))
 return [struct.unpack_from(fmt,binary,off+k*stride) for k in range(a['count'])]
assert len(j['animations'])==1
an=j['animations'][0]; assert an['name']=='Siklus-720-edukasi'
trs={}
for channel in an['channels']:
 target=channel['target']; name=j['nodes'][target['node']]['name']; paths=target['path']; sampler=an['samplers'][channel['sampler']]
 t=acc(sampler['input']); v=acc(sampler['output']); assert len(t)==len(v) and all(x<y for x,y in zip(t,t[1:]))
 assert all(map(math.isfinite,(x for p in v for x in p)))
 if paths=='translation':trs[name]=v
strokes=[]
for i in range(1,7):
 name=f'C{i:02}'
 assert any(x['name']==name+'-liner-210-mm' for x in j['nodes'])
 yy=[v[1] for v in trs[name+'-piston']]
 delta=(max(yy)-min(yy))*1000
 assert abs(delta-320)<.01
 assert yy[0]==yy[-1]
 strokes.append(round(delta,4))
tris=sum(j['accessors'][pr['indices']]['count']//3 for m in j['meshes'] for pr in m['primitives'])
assert tris<15000 and len(b)<700000
print(json.dumps({'status':'PASS','scope':'exported scene and kinematics only','bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'triangles':tris,'mesh_objects':len(j['meshes']),'animation_tracks':len(an['channels']),'piston_stroke_mm':strokes},indent=2))
