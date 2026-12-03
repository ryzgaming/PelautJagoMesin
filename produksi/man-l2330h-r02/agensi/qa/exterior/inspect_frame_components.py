import bpy,bmesh,json,sys,argparse,os
from pathlib import Path
parser=argparse.ArgumentParser();parser.add_argument('--workdir',type=Path,required=True,help='Private job containing model/patches/exterior');parser.add_argument('--output',type=Path,required=True,help='QA output directory');args=parser.parse_args(sys.argv[sys.argv.index('--')+1:]if'--'in sys.argv else[]);p=args.workdir/'model/patches/exterior';O=args.output;O.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(p/'exterior-master.blend'));o=bpy.data.objects['SM_frame_M10_0'];bm=bmesh.new();bm.from_mesh(o.data)
def components(bm):
 todo=set(bm.verts);sets=[]
 while todo:
  seed=todo.pop();seen={seed};stack=[seed]
  while stack:
   v=stack.pop()
   for e in v.link_edges:
    w=e.other_vert(v)
    if w in todo:todo.remove(w);seen.add(w);stack.append(w)
  faces={f for v in seen for f in v.link_faces};edges={e for v in seen for e in v.link_edges};sets.append({'vertices':len(seen),'faces':len(faces),'nonmanifold_edges':sum(not e.is_manifold for e in edges),'bounds_local':[[min(v.co[k]for v in seen)for k in range(3)],[max(v.co[k]for v in seen)for k in range(3)]]})
 return sets
r={'raw':components(bm)};bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6);r['welded']=components(bm);json.dump(r,open(O/'frame-components.json','w'),indent=2);print(json.dumps({'raw':[(x['vertices'],x['faces'],x['nonmanifold_edges'])for x in r['raw']],'welded':[(x['vertices'],x['faces'],x['nonmanifold_edges'])for x in r['welded']]}))
