"""Preserved surface check: source-frame samples outside explicit cutter volumes."""
import bpy,json,sys,os,argparse,math
import numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
parser=argparse.ArgumentParser();parser.add_argument('--workdir',type=Path,required=True,help='Private job containing model/patches/exterior');parser.add_argument('--output',type=Path,required=True,help='QA output directory');args=parser.parse_args(sys.argv[sys.argv.index('--')+1:]if'--'in sys.argv else[]);p=args.workdir/'model/patches/exterior';O=args.output;O.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(p/'exterior-master.blend'));cut=json.load(open(p/'frame-cutters.json'))
old=bpy.data.objects[cut['frame_source']];new=bpy.data.objects[cut['frame_replacement']]
def verts(o):return[o.matrix_world@v.co for v in o.data.vertices]
def box(v):return[[min(x[k]for x in v)for k in range(3)],[max(x[k]for x in v)for k in range(3)]]
ov=verts(old);nv=verts(new);ob=box(ov);nb=box(nv);delta=max(abs(ob[i][j]-nb[i][j])for i in range(2)for j in range(3))
new.data.calc_loop_triangles();old.data.calc_loop_triangles();tree=BVHTree.FromPolygons(nv,[tuple(t.vertices)for t in new.data.loop_triangles],all_triangles=True)
new_tri=np.array([[list(nv[k]) for k in t.vertices]for t in new.data.loop_triangles],dtype=np.float64)
A=new_tri[:,0];B=new_tri[:,1];C=new_tri[:,2];E1=B-A;E2=C-A;N=np.cross(E1,E2);N2=np.einsum('ij,ij->i',N,N);valid=N2>1e-24
A=A[valid];B=B[valid];C=C[valid];E1=E1[valid];E2=E2[valid];N=N[valid];N2=N2[valid]
def distance64(point):
 rel=point-A;dn=np.einsum('ij,ij->i',rel,N);proj=rel-N*(dn/N2)[:,None]
 vv=np.einsum('ij,ij->i',np.cross(proj,E2),N)/N2;ww=np.einsum('ij,ij->i',np.cross(E1,proj),N)/N2
 inside=(vv>=0)&(ww>=0)&(vv+ww<=1);best=float(np.min((dn[inside]**2)/N2[inside]))if np.any(inside)else float('inf')
 for a,b in [(A,B),(B,C),(C,A)]:
  edge=b-a;ln=np.einsum('ij,ij->i',edge,edge);t=np.clip(np.einsum('ij,ij->i',point-a,edge)/ln,0,1);delta=point-a-edge*t[:,None];best=min(best,float(np.min(np.einsum('ij,ij->i',delta,delta))))
 return math.sqrt(best)
old_tree=BVHTree.FromPolygons(ov,[tuple(t.vertices)for t in old.data.loop_triangles],all_triangles=True)
def inside(v):
 q=(v.x,v.z,-v.y);c=cut['box']['center'];d=cut['box']['dimensions'];eps=1e-5
 if all(abs(q[k]-c[k])<=d[k]/2+eps for k in range(3)):return True
 for b in cut['bores']:
  k='xyz'.index(b['axis']);ax=[j for j in range(3)if j!=k]
  if abs(q[k]-b['center'][k])<=b['depth']/2+eps and sum((q[j]-b['center'][j])**2 for j in ax)<=(b['radius']+eps)**2:return True
 return False
# A baseline frame is overlapping closed primitives. Boolean union removes buried
# overlap faces; classify the actual union boundary using outward winding number.
tri=np.array([[list(ov[k]) for k in t.vertices]for t in old.data.loop_triangles])
def winding(pt):
 a=tri[:,0]-pt;b=tri[:,1]-pt;c=tri[:,2]-pt
 la=np.linalg.norm(a,axis=1);lb=np.linalg.norm(b,axis=1);lc=np.linalg.norm(c,axis=1)
 numer=np.einsum('ij,ij->i',a,np.cross(b,c))
 denom=la*lb*lc+np.einsum('ij,ij->i',a,b)*lc+np.einsum('ij,ij->i',b,c)*la+np.einsum('ij,ij->i',c,a)*lb
 return float(np.sum(2*np.arctan2(numer,denom))/(4*math.pi))
checked=0;distances=[];fail=[];buried=0;cutaway=0;all_distances=[];all_fail=[];self_bvh=[];new_bvh=[]
for t in tri:
 normal=np.cross(t[1]-t[0],t[2]-t[0]);length=np.linalg.norm(normal)
 if length<1e-12:continue
 normal/=length
 for bary in [(.3333333333,.3333333333,.3333333334),(.98,.01,.01),(.01,.98,.01),(.01,.01,.98)]:
  point=np.array(bary)@t;v=Vector(point)
  if inside(v):cutaway+=1;continue
  nearest=tree.find_nearest(v);new_bvh.append(nearest[3]if nearest else 999);self_bvh.append(old_tree.find_nearest(v)[3]);dist=distance64(point);all_distances.append(dist)
  if dist>1e-5:all_fail.append({'point_blender_m':list(v),'distance_m':dist})
  if abs(winding(point+normal*.0001))>.5:buried+=1;continue
  checked+=1;distances.append(dist)
  if dist>1e-5:fail.append({'point_blender_m':list(v),'distance_m':dist})
r={'status':'PASS'if not fail and not all_fail and delta<1e-5 else'FAIL','scope':'Four barycentric samples per original triangle outside cutter zones, excluding buried faces inside overlapping baseline solids by outward winding number. All original surfaces, including buried overlap faces, are also checked independently. Not proof over every continuous surface point.','distance_method':'Float64 exhaustive point-to-triangle distance (plane + edge clamping), 10 micrometre threshold; single precision BVH residual recorded separately','baseline_BVH_self_residual_max_m':max(self_bvh),'new_BVH_approximate_residual_max_m':max(new_bvh),'all_surface_samples_checked':len(all_distances),'all_surface_failed_samples':len(all_fail),'max_all_surface_distance_m':max(all_distances),'exterior_boundary_samples_checked':checked,'buried_overlap_samples_excluded':buried,'cutter_samples_excluded':cutaway,'failed_samples':len(fail),'max_outside_surface_distance_m':max(distances),'frame_bounds_change_m':delta,'failures':fail[:50],'units':'metres'};json.dump(r,open(O/'frame-preservation-check.json','w'),indent=2);print(json.dumps(r))
