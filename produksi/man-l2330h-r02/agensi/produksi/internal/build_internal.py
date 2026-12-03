import bpy, math, json, pathlib, hashlib, argparse, sys
from mathutils import Vector
SOURCE=pathlib.Path(__file__).resolve().parent
ap=argparse.ArgumentParser();ap.add_argument('--output',required=True);ap.add_argument('--baseline','--base',dest='base',required=True)
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
P=pathlib.Path(args.output).resolve();P.mkdir(parents=True,exist_ok=True);BASE=pathlib.Path(args.base).resolve()
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(BASE))
base=list(bpy.context.scene.objects); replacements=[]; inventory=[]
def G(v): return (v[0],v[2],-v[1])
def B(v): return (v[0],-v[2],v[1])
def bounds(o):
 p=[G(o.matrix_world@v.co) for v in o.data.vertices];return ([min(v[i] for v in p) for i in range(3)],[max(v[i] for v in p) for i in range(3)])
base_info={o.name:bounds(o) for o in base if o.type=='MESH'}
base_mesh={o.name:([G(o.matrix_world@v.co) for v in o.data.vertices],[tuple(f.vertices) for f in o.data.polygons]) for o in base if o.type=='MESH'}
(P/'baseline-bounds.json').write_text(json.dumps(base_info,indent=2))
for o in base: bpy.data.objects.remove(o,do_unlink=True)
def material(name,color,metal=.7,rough=.3):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;s=m.node_tree.nodes.get('Principled BSDF');s.inputs['Base Color'].default_value=(*color,1);s.inputs['Metallic'].default_value=metal;s.inputs['Roughness'].default_value=rough;return m
steel=material('Machined steel illustrative',(.45,.48,.50));dark=material('Cast iron illustrative',(.14,.16,.17),.7,.38);bronze=material('Brass illustrative',(.48,.32,.13));rubber=material('Elastomer illustrative',(.03,.035,.04),0,.6)
parts=[];port_markers=[]
def record(o,id,group,component,name,refs,status='ESTIMATED',motion_source=None,shell=False,notes='Geometry estimated within historical model envelope; not OEM manufacturing data.',motion=None):
 o.name=id;o.data.name=id+'-geometry';parts.append(o);d=dict(id=id,group=group,component=component,name=name,shell=shell,status=status,source_refs=refs,notes=notes,oem_part_number=None)
 if motion_source:d['motion_source']=motion_source
 if motion:d['motion']=motion
 inventory.append(d);return o
# All custom vertices are authored in glTF world metres, converted to Blender on creation.
def mesh(id,verts,faces,mat):
 me=bpy.data.meshes.new(id);me.from_pydata([B(v) for v in verts],[],faces);me.update();import bmesh
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free();o=bpy.data.objects.new(id,me);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
 for f in me.polygons:f.use_smooth=True
 return o
def revolve(id,profile,center,mat,axis='y',n=48):
 verts=[];faces=[]
 for radius,t in profile:
  for j in range(n):
   a=2*math.pi*j/n;u=radius*math.cos(a);v=radius*math.sin(a)
   q=(u,t,v) if axis=='y' else ((t,u,v) if axis=='x' else (u,v,t))
   verts.append(tuple(center[k]+q[k] for k in range(3)))
 for i in range(len(profile)):
  ni=(i+1)%len(profile)
  for j in range(n):faces.append((i*n+j,i*n+(j+1)%n,ni*n+(j+1)%n,ni*n+j))
 return mesh(id,verts,faces,mat)
def ring(id,ri,ro,length,center,mat,axis='y',n=40):
 if ri>0:return revolve(id,[(ri,-length/2),(ro,-length/2),(ro,length/2),(ri,length/2)],center,mat,axis,n)
 verts=[];faces=[]
 for t in [-length/2,length/2]:
  for j in range(n):
   a=j*math.tau/n;u=ro*math.cos(a);v=ro*math.sin(a);q=(u,t,v) if axis=='y' else ((t,u,v) if axis=='x' else(u,v,t));verts.append(tuple(center[k]+q[k] for k in range(3)))
 for j in range(n):faces.append((j,(j+1)%n,(j+1)%n+n,j+n))
 faces.extend([tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]);o=mesh(id,verts,faces,mat)
 import bmesh
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free();return o

def box(id,center,size,mat,bevel=.001):
 bpy.ops.mesh.primitive_cube_add(size=1,location=B(center));o=bpy.context.object;o.name=id;o.dimensions=(size[0],size[2],size[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 if bevel:
  m=o.modifiers.new('Estimated highlight bevel','BEVEL');m.width=bevel;m.segments=2;bpy.ops.object.modifier_apply(modifier=m.name)
 return o
def union_objects(objects,id):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();o=objects[0];o.name=id;return o
# Replace combined liner mesh and incompatible oversized seals. Individual six hollow liners.
replacements.extend(n for n in base_info if n.startswith('SM_liner_'))
XC=[-1.615,-1.245,-.875,-.505,-.135,.235]
for i,x in enumerate(XC,1):
 top=1.715;bottom=top-.587
 profile=[(.1125,bottom),(.130,bottom),(.132,bottom+.008),(.132,bottom+.070),(.136,bottom+.072),(.136,bottom+.084),(.131,bottom+.086),(.131,bottom+.098),(.136,bottom+.100),(.136,bottom+.114),(.131,bottom+.116),(.131,top-.150),(.139,top-.142),(.139,top-.100),(.147,top-.095),(.147,top-.080),(.141,top-.076),(.141,top-.046),(.150,top-.040),(.150,top-.016),(.145,top-.008),(.145,top),(.116,top),(.116,top-.040),(.1125,top-.045)]
 record(revolve('',profile,(x,0,0),steel),'INT-LINER-%02d'%i,'liner','M37','Liner silinder %d · Ø300 × 587 mm'%i,['D01:p420'],notes='Top diameter300mm and overallheight587mm documented; bore225mm nominal. Stepped profile observed p420, intermediate radii/heights estimated. Position inherited, not OEM datum.')
 record(ring('',.1125,.116,.035,(x,1.697,0),dark),'INT-FLAME-%02d'%i,'liner','M38','Flame ring silinder %d'%i,['D01:p420'],notes='Visual teaching ring, bore225mm outer232mm estimated; seated in estimated232mm lineruppercounterbore. Reductionbelowmainbore notclaimed withoutOEMclearance.')
 for j,y in enumerate([bottom+.089,bottom+.121,top-.068],1):
  record(ring('',.131,.134,.006,(x,y,0),rubber),'INT-LINER-SEAL-%02d-%d'%(i,j),'liner','seal','Seal liner %d.%d'%(i,j),['D01:p420'],status='ILLUSTRATIVE',notes='Seal placement/count are educational estimates, not verified OEM count.')
# Replace piston crown/skirt separately using original sampled-motion binding.
for i,x in enumerate(XC):
 crown='SM_piston_M35_'+str(i*7);skirt='SM_piston_M35_'+str(i*7+1)
 a,b=base_info[crown];top=b[1];bottom=top-.300;split=top-.080
 replacements.extend([crown,skirt])
 pr=[(0,split),(.11225,split),(.11225,top-.067),(.1035,top-.066),(.1035,top-.054),(.11225,top-.053),(.11225,top-.041),(.104,top-.040),(.104,top-.030),(.11225,top-.029),(.11225,top-.021),(.104,top-.020),(.104,top-.010),(.11225,top-.009),(.108,top-.006),(.092,top),(.077,top-.005),(.056,top-.014),(.025,top-.019),(0,top-.017)]
 record(revolve('',pr,(x,0,0),steel),'INT-PISTON-CROWN-%02d'%(i+1),'piston','M35','Piston crown silinder %d'%(i+1),['D01:p419'],motion_source=crown[3:],notes='Nominal sourceØ225×300mm fullpiston. Displaydiameter224.5mm gives estimated0.25mm radial teaching clearance; not OEM clearance. Bowl/grooves visual estimates; maximum body height300mm.')
 o=ring('',.087,.110,.220,(x,bottom+.110,0),dark)
 # True transverse pin bore through hollow skirt, aligned with retained legacy wrist pin.
 pin='SM_piston_P50602-026_'+str(i*7+5)
 # pin bound can be located by x matching if suffix differs.
 candidates=[(n,bb) for n,bb in base_info.items() if n.startswith('SM_piston_P50602-026') and abs((bb[0][0]+bb[1][0])/2-x)<.01]
 py=(candidates[0][1][0][1]+candidates[0][1][1][1])/2 if candidates else top-.190
 cut=ring('cutter',0,.043,.30,(x,py,0),steel,axis='x')
 bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Open wrist pin bore','BOOLEAN');mod.operation='DIFFERENCE';mod.object=cut;mod.solver='EXACT';bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
 record(o,'INT-PISTON-SKIRT-%02d'%(i+1),'piston','M35','Hollow piston skirt silinder %d'%(i+1),['D01:p419'],motion_source=skirt[3:],notes='Open skirt and transverse pin opening observed p419; wall/bore estimated to fit inherited pin and rod. Fullpistonheight300mm, source nominal.')
# Charge-air cooler: educational finite tube array; exact OEM count unknown. All tubes selectable.
for row in range(6):
 for col in range(6):
  x=-2.89+col*.089;y=1.265+row*.076
  record(ring('',.009,.011,.50,(x,y,-.08),steel,'z',16),'INT-CAC-TUBE-%02d'%(row*6+col+1),'tc','COOL-CAC-CORE','Tabung inti air cooler · contoh %d'%(row*6+col+1),['D01:p290'],status='ILLUSTRATIVE',notes='Tube-type existence documented. Display36tubes only; OEMcount, diameter, passarrangement and actualtubegeometry unknown.')
# Tube-end support frames, not unperforated solid block in tube path.
for z in [-.337,.177]:
 for q,c,s in [('top',(-2.66,1.674,z),(.53,.016,.014)),('bottom',(-2.66,1.246,z),(.53,.016,.014)),('left',(-2.917,1.46,z),(.016,.428,.014)),('right',(-2.403,1.46,z),(.016,.428,.014))]:
  record(box('',c,s,steel,.001),'INT-CAC-FRAME-%s-%s'%(str(z),q),'tc','COOL-CAC-TUBESHEET','Rangka penyangga tabung · ilustrasi',['D01:p290'],status='ILLUSTRATIVE',notes='Open supportframe for teaching; not an OEM tubesheet design.')
# Downstream mist catcher separate chevron plates; placement geometric estimate.
for j in range(9):
 verts=[];faces=[];z=-.345+j*.06
 for k,(x,dz) in enumerate([(-2.395,0),(-2.385,.008),(-2.375,0)]):verts.extend([(x,1.28,z+dz),(x,1.64,z+dz)])
 for k in range(2):faces.append((k*2,k*2+1,k*2+3,k*2+2))
 o=mesh('',verts,faces,dark);sol=o.modifiers.new('Thin vane','SOLIDIFY');sol.thickness=.001;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=sol.name)
 record(o,'INT-CAC-MIST-%02d'%j,'tc','COOL-CAC-MIST','Mist catcher vane · ilustrasi',['D01:p290'],status='ILLUSTRATIVE',notes='Downstreammistcatcher documented; illustrative9vanes beyondtube bundle toward+Xoutlet. ActualOEMform/count unknown.')
# Oil cooler plate core with alternating corrugation, individual selectable plates.
for j in range(16):
 z=-.389+j*.014;verts=[];faces=[]
 for y in range(13):
  for x in range(9):
   xx=-2.685+x*.03625;yy=.642+y*.030
   zz=z+.0025*math.sin((x+y*(1 if j%2 else -1))*math.pi/2)
   verts.append((xx,yy,zz))
 for y in range(12):
  for x in range(8):a=y*9+x;faces.append((a,a+1,a+10,a+9))
 o=mesh('',verts,faces,steel);sol=o.modifiers.new('Plate thickness illustrative','SOLIDIFY');sol.thickness=.0012;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=sol.name)
 record(o,'INT-OIL-COOLER-PLATE-%02d'%j,'front','COOL-LOC-CORE','Pelat oil cooler · contoh %d'%(j+1),['D01:p256','D01:p253-254'],status='ILLUSTRATIVE',notes='Stainlessplate type documentedSystem2; transfer to selectedSystem1 inferred.16displayplates, corrugation/pitch/sealing unknownOEM.')
# Addons authored in a separate extension script as specialists finish.
ext=SOURCE/'systems_addons.py'
if ext.exists():exec(compile(ext.read_text(),str(ext),'exec'))
# Output actual inspectable metadata and export selected patches only.
sys.path.insert(0,str(SOURCE))
from readable_notes import readable_note
for part in inventory:part['notes']=readable_note(part)
for p,o in zip(inventory,parts):
 p['explosion']={'axis':[0,1,0] if p['group'] in ['liner','piston'] else [0,0,1], 'offset_m':.32 if p['group'] in ['liner','piston'] else .28}
 if p['component']=='M37': p['shell']=True
 if p['id'].startswith('INT-PISTON-SKIRT'):p['explosion']={'axis':[0,-1,0],'offset_m':.20}
 if p['id'].startswith('INT-LINER-SEAL'):p['explosion']={'axis':[0,-1,0],'offset_m':.12}
 if p['id'].startswith('INT-OIL-COOLER-PLATE'):p['explosion']={'axis':[0,0,1],'offset_m':.08+int(p['id'].split('-')[-1])*.018}
 if p['id'].startswith('INT-STARTER'):
  offsets={'INT-STARTER-CASING':-.35,'INT-STARTER-TURBINE':-.18,'INT-STARTER-GEARBOX-CASING':.25,'INT-STARTER-GEAR':.45,'INT-STARTER-CLUTCH':.65,'INT-STARTER-SHAFT':.85,'INT-STARTER-PINION':1.05,'INT-STARTER-ENGAGEMENT-PISTON':-.50,'INT-STARTER-PISTON-SEAL':-.62};v=offsets.get(p['id'],0);p['explosion']={'axis':[1 if v>=0 else -1,0,0],'offset_m':abs(v),'status':'ILLUSTRATIVE_SPREAD_NOT_SERVICE_TRAVEL'}
 if p['id'].startswith('INT-TURBO'):
  offsets={'INT-TURBO-HOUSING-TURBINE':-.72,'INT-TURBO-TURBINE':-.40,'INT-TURBO-NOZZLE-RING':-.55,'INT-TURBO-BUSH-1':-.10,'INT-TURBO-BUSH-2':.10,'INT-TURBO-SHAFT':0,'INT-TURBO-HOUSING-BEARING':-.25,'INT-TURBO-COMPRESSOR':.40,'INT-TURBO-HOUSING-COMPRESSOR':.60,'INT-TURBO-SILENCER-SHELL':1.0,'INT-TURBO-FILTER-ELEMENT':.8,'INT-TURBO-INTAKE-THROAT':.65};v=offsets.get(p['id'],0);p['explosion']={'axis':[0,0,1 if v>=0 else -1],'offset_m':abs(v)}
 if p['id'].startswith('INT-FLAME'):p['explosion']={'axis':[0,1,0],'offset_m':.55}
 if p['id'].startswith('INT-HEAD-CAST'):p['explosion']={'axis':[0,1,0],'offset_m':0}
 if p['id'].startswith('INT-VALVE-GUIDE'):p['explosion']={'axis':[0,1,0],'offset_m':.40}
 if p['id'].startswith('INT-VALVE-SEAT'):p['explosion']={'axis':[0,-1,0],'offset_m':.15}
 if p['id'].startswith('INT-HEAD-GASKET'):p['explosion']={'axis':[0,-1,0],'offset_m':.30}
 if p['id'].startswith('INT-CAC-TUBE-'):p['explosion']={'axis':[0,0,1],'offset_m':.15}
 if p['id'].startswith('INT-CAC-TUBESHEET'):p['explosion']={'axis':[0,0,-1 if p['id'].endswith('0') else 1],'offset_m':.35}
 if p['id'].startswith('INT-CAC-HEADER'):p['explosion']={'axis':[0,0,-1 if p['id'].endswith('0') else 1],'offset_m':.60}
 if p['id'].startswith('INT-INJECTOR-'):
  comp=p['component'];v={'M121':-.12,'M120':-.24,'M126':-.35,'M127':.50,'M122':.18,'M123':-.015,'M124':.55,'M73':-.44,'M70':.85,'M71':.35,'M72':.65}.get(comp,0)
  p['explosion']={'axis':[0,1 if v>=0 else -1,0],'offset_m':abs(v)}
  if comp=='P51402-178':p['explosion']={'axis':[1,0,0],'offset_m':.12}
 if p['id'].startswith('INT-FUEL-PUMP-'):
  comp=p['component'];v={'M110':.12,'M112':-.20,'M114':-.30,'M115':.24,'M116':.30,'M117':.40,'M118':.10,'M77':-.15,'pump-fastener':.20}.get(comp,0)
  p['explosion']={'axis':[0,1 if v>=0 else -1,0],'offset_m':abs(v)}
  if comp=='P51401-374':p['explosion']={'axis':[0,0,1],'offset_m':.18}
 if p['id'].startswith('INT-OIL-FILTER-COVER'):p['explosion']={'axis':[0,1,0],'offset_m':.30}
 if p['id'].startswith('INT-OIL-FILTER-CARTRIDGE'):p['explosion']={'axis':[0,1,0],'offset_m':.20}
 if p['id'].startswith('INT-OIL-FILTER-SAFETY'):p['explosion']={'axis':[0,1,0],'offset_m':.08}
 a,b=bounds(o);p['bounds_m']={'min':a,'max':b};p['triangle_count']=sum(len(f.vertices)-2 for f in o.data.polygons)
(P/'inventory.json').write_text(json.dumps({'schema_version':1,'coordinate_system':'glTF Y-up metres +Xflywheel','status':'DRAFT_UNVERIFIED','parts':inventory},indent=2))
(P/'replacements.json').write_text(json.dumps({'replaceNodeIds':sorted(set(replacements))},indent=2))
bpy.ops.object.select_all(action='DESELECT')
for o in parts+port_markers:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(P/'internal.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'internal.blend'))
(P/'build-summary.json').write_text(json.dumps({'parts':len(parts),'triangles':sum(p['triangle_count'] for p in inventory),'replacements':len(set(replacements)),'sha256':hashlib.sha256((P/'internal.glb').read_bytes()).hexdigest()},indent=2))
print('INTERNAL_BUILD',len(parts),'parts')
