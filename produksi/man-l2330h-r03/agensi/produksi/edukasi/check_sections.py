"""Inspect actual exported sections and sample the R03 ring's mating surfaces."""
import bpy, hashlib,json, math,sys
from pathlib import Path
from mathutils import Vector
XC=(-1.615,-1.245,-.875,-.505,-.135,.235)
SRC,DST,OUT=map(Path,sys.argv[sys.argv.index('--')+1:])
def unique(values):return sorted({round(v,6) for v in values})
def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    bpy.context.view_layer.update()
def section(obj,plane):
    obj.data.calc_loop_triangles()
    # Section planes are deliberately oblique to avoid touching polygon vertices.
    world=[obj.matrix_world@v.co for v in obj.data.vertices]
    out=[]
    for tr in obj.data.loop_triangles:
        a=[world[i] for i in tr.vertices]; seg=[]
        for u,v in zip(a,a[1:]+a[:1]):
            pu,pv=u.y-plane,v.y-plane
            if pu*pv<0:
                w=u.lerp(v,pu/(pu-pv));seg.append([w.x,w.z])
        if len(seg)==2:out.append(seg)
    return out
def hit(obj,x,y,z,up=True):
    M=obj.matrix_world.inverted()
    p=Vector((x,y,z));d=Vector((0,0,1 if up else -1))
    yes,q,_,_=obj.ray_cast(M@p,(M.to_3x3()@d).normalized())
    return (obj.matrix_world@q).z if yes else None
def inspect(path,candidate):
    load(path); data=[]
    for i,x in enumerate(XC,1):
        group={k:bpy.data.objects[v] for k,v in {'liner':f'INT-LINER-{i:02}','ring':f'INT-LINER-SEAL-{i:02}-3','gasket':f'INT-HEAD-GASKET-{i:02}','head':f'INT-HEAD-CAST-{i:02}','flame':f'INT-FLAME-{i:02}'}.items()}
        row={'cylinder':i,'x_m':x,'sections':{k:section(v,.00077) for k,v in group.items()}}
        if candidate:
            gaps=[]; lands=[];occluded=0
            for k in range(96):
                a=(k+.40)*math.tau/96
                for r in [.126,.129,.132]:
                    px=x+r*math.cos(a);py=r*math.sin(a)
                    ring_top=hit(group['ring'],px,py,1.718,False);ring_bottom=hit(group['ring'],px,py,1.709)
                    groove=hit(group['liner'],px,py,1.716,False);head=hit(group['head'],px,py,1.7148)
                    assert ring_top is not None and ring_bottom is not None and groove is not None
                    assert abs(ring_top-1.715)<.00001
                    lands.append(abs(ring_bottom-groove))
                    occluded+=hit(group['gasket'],px,py,1.7148) is not None
                    if head is not None:gaps.append(head-ring_top)
            v=[group['liner'].matrix_world@a.co for a in group['liner'].data.vertices]
            baseline_bore=unique(math.hypot(a.x-x,a.y) for a in v if a.z<1.65 and math.hypot(a.x-x,a.y)<.114)
            assert baseline_bore==[.1125],baseline_bore
            assert max(lands)<.00001 and occluded==0
            assert min(gaps)>-.00001, min(gaps)
            row.update(samples=288, max_land_gap_mm=max(lands)*1000, min_head_gap_mm=min(gaps)*1000,
                max_head_gap_mm=max(gaps)*1000, gaps_above_0p1mm=sum(g>.0001 for g in gaps),
                missing_head_hits=288-len(gaps), bore_mm=225, gasket_obstructions=occluded)
        else:
            verts=[group['ring'].matrix_world@v.co for v in group['ring'].data.vertices]
            row['ring_top_m']=max(p.z for p in verts)
        data.append(row)
    return data
before=inspect(SRC,False); after=inspect(DST,True)
OUT.write_text(json.dumps({'r03_sha256':hashlib.sha256(DST.read_bytes()).hexdigest(),'before':before,'after':after}))
print(json.dumps([{k:v for k,v in row.items() if k!='sections'} for row in after],indent=2))
