"""Focused self-check against preserved baseline head nuts; not whole-engine collision QA."""
import bpy,json,os,sys,argparse
from pathlib import Path
from mathutils.bvhtree import BVHTree
parser=argparse.ArgumentParser();parser.add_argument('--workdir',type=Path,required=True,help='Private job containing model/patches/exterior');parser.add_argument('--output',type=Path,required=True,help='QA output directory');args=parser.parse_args(sys.argv[sys.argv.index('--')+1:]if'--'in sys.argv else[]);p=args.workdir/'model/patches/exterior';O=args.output;O.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(p/'exterior-master.blend'))
def tree(ob):
 ob.data.calc_loop_triangles();return BVHTree.FromPolygons([ob.matrix_world@v.co for v in ob.data.vertices],[tuple(t.vertices)for t in ob.data.loop_triangles],all_triangles=True,epsilon=1e-7)
nuts=['SM_head_M42_2','SM_head_M42_19'];checks=[]
for i in range(1,7):
 for name in ['EXT_MAN_ROCKER_COAMING_C'+str(i),'EXT_MAN_COAMING_GASKET_C'+str(i)]:
  t=tree(bpy.data.objects[name])
  for nut in nuts:checks.append({'part':name,'retained_nut_mesh':nut,'intersecting_triangle_pairs':len(t.overlap(tree(bpy.data.objects[nut])))})
result={'status':'PASS'if all(c['intersecting_triangle_pairs']==0 for c in checks)else'FAIL','scope':'Six new coamings and their gaskets versus retained baseline head nuts only. Complete combined engine needs independent QA.','checks':checks};json.dump(result,open(O/'interface-check.json','w'),indent=2);print(json.dumps(result))
