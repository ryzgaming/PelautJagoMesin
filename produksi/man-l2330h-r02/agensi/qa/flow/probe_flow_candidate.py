import bpy,json,pathlib,sys,math,hashlib,argparse
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
parser=argparse.ArgumentParser();parser.add_argument('--workdir',type=pathlib.Path,required=True);parser.add_argument('--baseline',type=pathlib.Path,required=True);parser.add_argument('--output',type=pathlib.Path,required=True);args=parser.parse_args(sys.argv[sys.argv.index('--')+1:]if'--'in sys.argv else[]);R=args.workdir.resolve();OUT=args.output.resolve();OUT.mkdir(parents=True,exist_ok=True)
B=lambda p:Vector((p[0],-p[2],p[1]))
bpy.ops.wm.read_factory_settings(use_empty=True)
base=args.baseline;baseline_hash=hashlib.sha256(base.read_bytes()).hexdigest();bpy.ops.import_scene.gltf(filepath=str(base))
paths=[]; imported_hashes={}
for name,fn in [('exterior','exterior-patch.glb'),('internal','internal.glb'),('flow','flow-patch.glb')]:
 d=R/'model/patches'/name
 ids=json.loads((d/'replacements.json').read_text())['replaceNodeIds']
 for o in list(bpy.context.scene.objects):
  if o.name in ids:bpy.data.objects.remove(o,do_unlink=True)
 source=d/fn; imported_hashes[str(source.relative_to(R))]=hashlib.sha256(source.read_bytes()).hexdigest()
 bpy.ops.import_scene.gltf(filepath=str(source));paths.append(source)
bpy.context.view_layer.update();objects={o.name:o for o in bpy.context.scene.objects};solids={}
for o in objects.values():
 if o.type=='MESH':
  pp=[o.matrix_world@v.co for v in o.data.vertices];lo=Vector(tuple(min(p[i] for p in pp) for i in range(3)));hi=Vector(tuple(max(p[i] for p in pp) for i in range(3)))
  solids[o.name]=(lo,hi,BVHTree.FromPolygons(pp,[tuple(f.vertices) for f in o.data.polygons]))
routes=json.loads((R/'model/flow/routes.json').read_text());results={};missing=[];ports={}
for id,d in routes['ports'].items():
 a=objects.get(d['anchor']);owner=objects.get(d['owner']);status='UNVERIFIED'
 if not a or not owner:missing.append({'port':id,'anchor':d['anchor'],'owner':d['owner']})
 else:
  err=(a.matrix_world.translation-B(d['position_m'])).length;par=a.parent
  while par and par!=owner:par=par.parent
  status='PASS' if err<.0001 and par==owner else 'FAIL';ports[id]={'status':status,'error_m':err,'proper_owner':par==owner}
moving_valve_ids={n for e in routes['links'].values() for n in e.get('valve_condition',{}).get('object_ids',[])}
for id,d in routes['links'].items():
 crossings=[];outside=[];no=[];radial=[];inside=[]
 for s,span in enumerate(d['spans']):
  box=solids.get(span['carrier']);points=[B(p) for p in span['points']]
  if not box:no.append(span['carrier'])
  for k,(a,b) in enumerate(zip(points,points[1:])):
   if box and any(any(p[i]<box[0][i]-.0001 or p[i]>box[1][i]+.0001 for i in range(3)) for p in (a,b)):outside.append([s,k,span['carrier']])
   direction=b-a;length=direction.length
   if length<1e-9:continue
   direction.normalize();low=Vector(tuple(min(a[i],b[i]) for i in range(3)));high=Vector(tuple(max(a[i],b[i]) for i in range(3)))
   for name,(lo,hi,tree) in solids.items():
    if all(lo[i]<=high[i] and low[i]<=hi[i] for i in range(3)):
     hit=tree.ray_cast(a+direction*1e-6,direction,length-2e-6)
     if hit[0] is not None:crossings.append({'span':s,'segment':k,'mesh':name,'point':[hit[0].x,hit[0].z,-hit[0].y]})
   if box:
    ray=Vector((.873,.379,.311)).normalized()
    for j in range(1,6):
     point=a.lerp(b,j/6);origin=point;hits=0
     for attempt in range(100):
      hit=box[2].ray_cast(origin,ray,100)
      if hit[0] is None:break
      hits+=1;origin=hit[0]+ray*1e-5
     if hits%2:inside.append({'span':s,'segment':k,'sample':j,'carrier':span['carrier'],'point':[point.x,point.z,-point.y],'parity_hits':hits})
   radius=span.get('radius_m',d.get('radius_m',.003))
   for name,(lo,hi,tree) in solids.items():
    if name in moving_valve_ids:continue # only the exact moving bodies checked at active poses below
    if all(lo[i]-radius<=high[i] and low[i]<=hi[i]+radius for i in range(3)):
     closest=min((tree.find_nearest(a.lerp(b,j/40))[3] for j in range(41)),default=999)
     if closest < radius-1e-5:radial.append({'span':s,'segment':k,'mesh':name,'distance_m':closest,'radius_m':radius})
 results[id]={'crossings':crossings,'outside_carrier':outside,'missing_carrier':no,'sampled_radial_wall_violations':radial,'sampled_inside_carrier_material':inside}
report={'revision':'r02','scope':'Self-check, not independent QA. Actual triangle centerlines, sampled radial clearance and sampled active valve poses; not continuous proof.','models':{str(p.relative_to(R)):hashlib.sha256(p.read_bytes()).hexdigest() for p in paths},'routes_sha256':hashlib.sha256((R/'model/flow/routes.json').read_bytes()).hexdigest(),'missing_ports':missing,'ports':ports,'links':results}
motion=json.loads((R/'qa/baseline-motion-720.json').read_text());index={v['id']:i for i,v in enumerate(motion['nodes'])}
def matrix(a):return Matrix(tuple(tuple(a[c*4+r] for c in range(4)) for r in range(4)))
basis=Matrix.Rotation(math.pi/2,4,'X');active={}
for lid,edge in routes['links'].items():
 cond=edge.get('valve_condition')
 if not cond:continue
 cases=[];center=cond['lift_law']['center_deg']
 for beta in [center-70,center,center+70]:
  degree=(cond['phase_deg']+beta)%720;frame=motion['frames'][round(degree/5)];trees={}
  for objid in cond['object_ids']:
   obj=objects[objid];i=index[objid.replace('SM_','',1)];delta=basis@matrix(frame['matrices'][i])@matrix(motion['rest'][i]).inverted()@basis.inverted()
   verts=[delta@obj.matrix_world@v.co for v in obj.data.vertices];trees[objid]=BVHTree.FromPolygons(verts,[tuple(f.vertices) for f in obj.data.polygons])
  hits=[];minimum=999
  for span in edge['spans']:
   if not span['carrier'].startswith('INT-HEAD'):continue
   ps=[B(p) for p in span['points']]
   for a,b in zip(ps,ps[1:]):
    direction=b-a;length=direction.length
    if length<1e-9:continue
    direction.normalize()
    for name,tree in trees.items():
     if tree.ray_cast(a+direction*1e-6,direction,length-2e-6)[0] is not None:hits.append(name)
     for k in range(41):
      closest=tree.find_nearest(a.lerp(b,k/40))
      if closest[0] is not None:minimum=min(minimum,closest[3])
  cases.append({'crank_deg':degree,'local_beta_deg':beta,'lift_m':.0221*math.cos(math.pi*(beta-center)/240)**2,'centerline_crossings':hits,'sampled_min_distance_to_valve_m':minimum,'ribbon_radius_m':.003,'sampled_clearance_status':'PASS' if not hits and minimum>=.003 else 'FAIL'})
 active[lid]=cases
report['baseline']={'path':str(base),'sha256':baseline_hash,'basis':'historical source, not current production byte-identity'}
report['input_hashes_before_import']=imported_hashes
report['inputs_stable_during_probe']=baseline_hash==hashlib.sha256(base.read_bytes()).hexdigest() and all(imported_hashes[str(p.relative_to(R))]==hashlib.sha256(p.read_bytes()).hexdigest() for p in paths)
report['active_valve_pose_samples']=active
report['active_pose_limitation']='Three actual sampled mechanism poses per branch,41points/segment against matching moving valve bodies. Not continuous collision proof or full radial passage inspection.'
report['checks_summary']={'missing_ports':len(missing),'invalid_ports':sum(p['status']!='PASS' for p in ports.values()),'outside_carrier_spans':sum(len(v['outside_carrier']) for v in results.values()),'missing_carrier_spans':sum(len(v['missing_carrier']) for v in results.values()),'static_nonvalve_centerline_crossings':sum(c['mesh'] not in moving_valve_ids for v in results.values() for c in v['crossings']),'sampled_static_radial_wall_violations':sum(len(v['sampled_radial_wall_violations']) for v in results.values()),'sampled_inside_carrier_material':sum(len(v['sampled_inside_carrier_material']) for v in results.values()),'active_valve_cases':sum(len(v) for v in active.values()),'active_valve_failures':sum(v['sampled_clearance_status']!='PASS' for vs in active.values() for v in vs)}
report['self_check_status']='PASS_SAMPLED_SCOPE_ONLY' if report['inputs_stable_during_probe'] and not any(v for k,v in report['checks_summary'].items() if k!='active_valve_cases') else 'FAIL'
(OUT/'self-probe.json').write_text(json.dumps(report,indent=2));print('FLOW_PROBE',len(missing),'missingports',sum(p['status']!='PASS' for p in ports.values()),'invalidports',sum(bool(x['crossings']) for x in results.values()),'crossinglinks',sum(bool(x['outside_carrier']) for x in results.values()),'outside',sum(bool(x['missing_carrier']) for x in results.values()),'missingcarrierlinks')
# Diagnostics source scene saved for coordinator/independent QA.
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'flow-candidate-scene.blend'))
