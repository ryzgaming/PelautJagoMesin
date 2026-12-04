"""Original educational blockout, not OEM CAD. SI metres, +Z up, +X along bank."""
import bpy, math, json, os
from mathutils import Vector
from pathlib import Path
D=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.unit_settings.system='METRIC'
S.render.engine='CYCLES'; S.cycles.samples=32; S.cycles.use_denoising=False
S.world=bpy.data.worlds.new('Studio'); S.world.use_nodes=True
S.world.node_tree.nodes['Background'].inputs[0].default_value=(.12,.17,.23,1)
S.world.node_tree.nodes['Background'].inputs[1].default_value=.36
S.view_settings.view_transform='AgX'
def mat(name,color,metal=.22):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=.37
 return m
teal=mat('Cast · estimated',(.08,.23,.25)); lining=mat('Liner · visual',(.3,.38,.43),.65); pale=mat('Piston · visual',(.67,.73,.76),.69); gold=mat('Section / ring contrast',(.63,.37,.12),.56); dark=mat('Crankcase and frame',(.055,.084,.11)); red=mat('Exhaust valve visual cue',(.52,.16,.105)); blue=mat('Intake valve visual cue',(.095,.32,.51)); graphite=mat('Studio mat',(.022,.034,.052),.05)
def own(o,n,m):
 o.name=n;o.data.materials.append(m);return o
def box(n,m,at,size):
 bpy.ops.mesh.primitive_cube_add(size=1,location=at);o=own(bpy.context.object,n,m);o.dimensions=size
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 return o
def cyl(n,m,at,r,h,axis='z',v=24):
 bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=h,location=at);o=own(bpy.context.object,n,m)
 if axis=='x': o.rotation_euler.y=math.pi/2
 for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
 return o
def sector(n,m,at,r0,r1,h,slices=32):
 # Half-section; retains positive Y side. Diametral face rendered in gold.
 V=[];F=[]
 for i in range(slices+1):
  a=math.pi*i/slices;c,s=math.cos(a),math.sin(a)
  V.extend([(r*c,r*s,z) for r,z in [(r1,-h/2),(r1,h/2),(r0,-h/2),(r0,h/2)]])
 for i in range(slices):
  a=4*i;b=a+4
  F.extend([(a,b,b+1,a+1),(a+3,b+3,b+2,a+2),(a+1,b+1,b+3,a+3),(a+2,b+2,b,a)])
 F.extend([(0,1,3,2),(4*slices,4*slices+2,4*slices+3,4*slices+1)])
 me=bpy.data.meshes.new(n);me.from_pydata(V,[],F);me.update()
 o=bpy.data.objects.new(n,me);S.collection.objects.link(o);o.location=at;me.materials.append(m);me.materials.append(gold)
 for p in me.polygons:
  if p.index>=4*slices:p.material_index=1
  elif p.index%4 in (0,1):p.use_smooth=True
 return o
bore=.210; stroke=.320; r=stroke/2; rod=.475; z0=.42; pitch=.39
fixed=[]; dynamic=[]; cut=[]
def keep(*items):fixed.extend(items)
keep(box('bedplate',dark,(0,0,.12),(2.64,.79,.24)),box('rear-crankcase',teal,(0,.29,.57),(2.63,.21,.80)),box('head-deck-rear',teal,(0,.27,1.14),(2.63,.18,.20)),cyl('main-shaft-fixed-coaxial-display',lining,(0,0,z0),.049,2.75,'x'))
for j in range(7):
 keep(box(f'web-{j+1}',dark,((j-3)*pitch,.17,.46),(.048,.28,.43)))
for i in range(6):
 x=(i-2.5)*pitch;n=f'C{i+1:02}'
 keep(sector(n+'-liner-210-mm',lining,(x,0,.983),bore/2,.135,.52),sector(n+'-lower-flange',teal,(x,0,.75),.109,.161,.074),sector(n+'-upper-flange',teal,(x,0,1.226),.106,.167,.045),box(n+'-head-section',teal,(x,.095,1.335),(.326,.19,.187)),box(n+'-rocker-cover',teal,(x,.072,1.475),(.298,.215,.11)))
 for k,xx in enumerate([-.079,.079]):
  for l,yy in enumerate([.029,.088]):
   keep(cyl(f'{n}-valve-{k}-{l}',blue if k==0 else red,(x+xx,yy,1.336),.009,.163,v=14),cyl(f'{n}-valve-disc-{k}-{l}',blue if k==0 else red,(x+xx,yy,1.259),.022,.012,v=14))
 p=cyl(n+'-piston',pale,(x,0,1),.101,.124)
 ring1=cyl(n+'-compression-ring-visual-A',gold,(x,0,1),.103,.010)
 ring2=cyl(n+'-compression-ring-visual-B',gold,(x,0,1),.103,.008)
 pin=cyl(n+'-wrist-pin',dark,(x,0,1),.022,.221,'x',v=16)
 conn=box(n+'-connecting-rod',lining,(x,0,1),(.059,.045,rod))
 crank=cyl(n+'-crank-pin',gold,(x,0,z0),.043,.135,'x',v=16)
 crankweb=box(n+'-crank-web',lining,(x-.078,0,z0),(.047,.112,.183))
 dynamic.extend([p,ring1,ring2,pin,conn,crank,crankweb])
 # Conventional mechanical phase pairs for an illustrative inline six; no OEM firing order asserted.
 phase=[0,2,4,4,2,0][i]*math.pi/3
 for f in range(1,122,2):
  a=phase+4*math.pi*(f-1)/120
  y=r*math.sin(a); z=z0+r*math.cos(a); zz=z+math.sqrt(rod*rod-y*y)
  for o,h in ((p,.067),(ring1,.112),(ring2,.091),(pin,0)):
   o.location=(x,0,zz+h);o.keyframe_insert(data_path='location',frame=f,group=n)
  crank.location=(x,y,z);crank.keyframe_insert(data_path='location',frame=f,group=n)
  crankweb.location=(x-.078,y*.5,(z0+z)*.5);crankweb.rotation_euler.x=-a;crankweb.keyframe_insert(data_path='location',frame=f,group=n);crankweb.keyframe_insert(data_path='rotation_euler',frame=f,group=n)
  conn.location=(x,y/2,(z+zz)/2);conn.rotation_mode='QUATERNION';conn.rotation_quaternion=Vector((0,-y,zz-z)).to_track_quat('Z','Y');conn.keyframe_insert(data_path='location',frame=f,group=n);conn.keyframe_insert(data_path='rotation_quaternion',frame=f,group=n)
 for o in dynamic[-7:]:
  ac=o.animation_data.action;ac.name=n+'__'+o.name
  for fc in ac.fcurves:
   for kf in fc.keyframe_points:kf.interpolation='LINEAR'
S.frame_start=1;S.frame_end=121;S.render.fps=30;S.frame_set(17)
# Store animation as aligned NLA strips so glTF exporter emits a single clip.
for o in dynamic:
 d=o.animation_data; a=d.action;d.action=None
 tr=d.nla_tracks.new();tr.name='Siklus-720-edukasi';tr.strips.new(a.name,1,a)
S.frame_set(17)
for ob in bpy.context.selected_objects:ob.select_set(False)
for ob in fixed+dynamic:ob.select_set(True)
bpy.context.view_layer.objects.active=fixed[0]
bpy.ops.export_scene.gltf(filepath=str(D/'HiMSEN-6H21-32-R00.glb'),export_format='GLB',use_selection=True,export_nla_strips=True,export_frame_range=True,export_animations=True)
# Auto-assess the actual GLB on every candidate build. Drafts retain their failure
# evidence; explicit review gates (--strict) block promotion. Do not infer OEM fit.
from runpy import run_path
gate_path=D.parent/'qa'/'auto'
if not gate_path.exists():gate_path=D/'auto-qa'
qa=run_path(str(gate_path/'review.py'))
blob=(D/'HiMSEN-6H21-32-R00.glb').read_bytes()
checks=qa['report'](blob,json.loads((gate_path/'references.json').read_text()),gate_path.resolve())
(D/'audit-auto.json').write_text(json.dumps(checks,indent=2)+'\n')
print('HiMSEN AUTO-QA:',checks['gate'],checks['totals'])
if os.environ.get('HIMSEN_STRICT_QA')=='1' and checks['gate']!='PASS':
    # Blender returns a nonzero process code with --python-exit-code 2.
    raise RuntimeError('HiMSEN review gate blocked. See audit-auto.json.')

ground=box('studio-floor',graphite,(0,0,-.055),(200,200,.07));ground.hide_select=True
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(n,at,power,clr,size,p):
 data=bpy.data.lights.new(n,'AREA');data.energy=power;data.color=clr;data.shape='DISK';data.size=size
 o=bpy.data.objects.new(n,data);S.collection.objects.link(o);o.location=at;aim(o,p)
area('key',(-2,-3,5),600,(.78,.89,1),4,(0,0,.7))
area('rim',(1.7,2,3),680,(.44,.76,1),3,(0,0,.6))
area('fill',(1.7,-2,2),180,(1,.76,.54),2,(0,0,.8))
def view(name,at,target,scale,w,h):
 cam=bpy.data.objects.get('Camera')
 if not cam:
  c=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',c);S.collection.objects.link(cam)
 cam.location=at;aim(cam,target);cam.data.type='ORTHO';cam.data.ortho_scale=scale;S.camera=cam
 S.render.resolution_x=w;S.render.resolution_y=h;S.render.resolution_percentage=100
 S.render.filepath=str(D/name)
view('wide.png',(2.4,-5,2.72),(0,0,.76),3.14,1000,620)
bpy.ops.wm.save_as_mainfile(filepath=str(D/'HiMSEN-6H21-32-R00.blend'))
bpy.ops.render.render(write_still=True)
view('detail.png',(.65,-4,1.58),(.2,0,.84),1.45,680,730)
bpy.ops.render.render(write_still=True)
