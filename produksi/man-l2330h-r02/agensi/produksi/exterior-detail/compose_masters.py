"""Preserve source masters, replacing only delta-owned objects. No glTF regeneration implied."""
import bpy,json,hashlib,argparse,sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--internal-master',required=True);p.add_argument('--exterior-master',required=True);p.add_argument('--delta',required=True);p.add_argument('--output',required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);D=Path(a.delta);O=Path(a.output);inv=json.load(open(D/'inventory.json'))['parts'];reports=[]
def digest(o):
 d={'matrix':[list(row)for row in o.matrix_world],'parent':o.parent.name if o.parent else None,'type':o.type}
 if o.type=='MESH':d.update(vertices=[list(v.co)for v in o.data.vertices],polygons=[list(p.vertices)for p in o.data.polygons])
 return hashlib.sha256(json.dumps(d,sort_keys=True).encode()).hexdigest()
for asset in ['internal','exterior']:
 source=Path(getattr(a,asset+'_master'));bpy.ops.wm.open_mainfile(filepath=str(source));bpy.context.view_layer.update();before={o.name:digest(o)for o in bpy.context.scene.objects};owned=[i['id']for i in inv if i['asset']==asset]
 children={o.name:(o.parent.name,o.matrix_parent_inverse.copy(),o.matrix_basis.copy())for o in bpy.context.scene.objects if o.parent and o.parent.name in owned and o.name not in owned}
 for id in owned:
  if id in bpy.data.objects:bpy.data.objects.remove(bpy.data.objects[id],do_unlink=True)
 with bpy.data.libraries.load(str(D/'details-master.blend'),link=False)as(src,dst):dst.objects=list(owned)
 for o in dst.objects:
  if o:bpy.context.collection.objects.link(o)
 for id,(parent,parent_inverse,basis) in children.items():
  o=bpy.data.objects[id];o.parent=bpy.data.objects[parent];o.matrix_parent_inverse=parent_inverse;o.matrix_basis=basis
 bpy.context.view_layer.update()
 after={o.name:digest(o)for o in bpy.context.scene.objects};untouched=set(before)-set(owned);bad=[id for id in untouched if before[id]!=after[id]];print('MASTER_DIFFERENCES',bad);assert not bad
 excluded=json.load(open(O/asset/'replacements.json'))['replaceNodeIds'];hidden=[]
 for id in excluded:
  o=bpy.data.objects.get(id)
  if o:o.hide_render=True;o.hide_viewport=True;o.hide_set(True);o['excluded_from_active_review']=True;hidden.append(id)
 dest=O/asset/(asset+'-combined.blend');bpy.ops.wm.save_as_mainfile(filepath=str(dest));reports.append({'asset':asset,'source_master_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'delta_master_sha256':hashlib.sha256((D/'details-master.blend').read_bytes()).hexdigest(),'combined_master_sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'excluded_source_reference_objects_hidden':hidden,'unchanged_objects':len(untouched),'unchanged_geometry_matrix_parent_exact':True,'delta_objects':owned,'note':'Editable bounded source composition; final GLB comes from byte-preserving compose_delta.py, not a full Blender re-export.'})
json.dump(reports,open(O/'master-preservation.json','w'),indent=2)
