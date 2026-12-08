"""Sample the rest of the two castings and the liner-seal region after GLB splice."""
from pathlib import Path
import bpy, math, sys, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
X=(-1.615,-1.245,-.875,-.505,-.135,.235)
a,b,o=map(Path,sys.argv[sys.argv.index('--')+1:])
def checks(path):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(path))
    dg=bpy.context.evaluated_depsgraph_get();v=[]
    for i,x in enumerate(X,1):
        h=BVHTree.FromObject(bpy.data.objects[f'INT-HEAD-CAST-{i:02}'],dg);res=[]
        # Exclude the 125–133 mm teaching land envelope and one millimeter guard.
        for rad in [.02,.05,.08,.104,.117,.123,.135,.143,.151,.158,.169]:
            for k in range(96):
                t=(k+.293)*math.tau/96
                y=rad*math.sin(t);px=x+rad*math.cos(t)
                for z,d in [(1.70,1),(1.95,-1)]:
                    p,_,_,_=h.ray_cast(Vector((px,y,z)),Vector((0,0,d)),.3)
                    res.append(p.z if p is not None else None)
        v.append(res)
    return v
before,after=checks(a),checks(b)
max_delta=max(abs(v-w) for x,y in zip(before,after) for v,w in zip(x,y) if v is not None and w is not None)
new_hits=sum((v is None)!=(w is None) for x,y in zip(before,after) for v,w in zip(x,y))
assert max_delta<5e-6 and new_hits==0,(max_delta,new_hits)
o.write_text(json.dumps({'tested':'sampled exterior vertical rays outside radial land','rays':sum(map(len,before)),
       'max_shift_mm':max_delta*1000,'hit_state_changes':new_hits,
       'limit':'not a proof of gallery continuity or of production dimensions'},indent=2)+'\n')
print(o.read_text())
