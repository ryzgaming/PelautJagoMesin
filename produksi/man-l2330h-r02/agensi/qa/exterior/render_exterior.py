import bpy, json, math, os, sys, argparse, hashlib
from pathlib import Path
from mathutils import Vector
parser=argparse.ArgumentParser();parser.add_argument('--workdir',type=Path,required=True);parser.add_argument('--input',type=Path,help='Optional replacement master Blend');parser.add_argument('--output',type=Path,required=True);parser.add_argument('--skip-before',action='store_true')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
P=args.workdir/'model/patches/exterior';O=args.output;O.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(Path(args.input) if args.input else P/'exterior-master.blend'))
scene=bpy.context.scene
parts=json.load(open(P/'inventory.json'))['parts'];repl=json.load(open(P/'replacements.json'))['replaceNodeIds'];new=[bpy.data.objects[p['id']] for p in parts]
objs=[o for o in scene.objects if o.type=='MESH'];stored={o.name:list(o.data.materials) for o in objs}
def mat(n,c,metal,rough):
 m=bpy.data.materials.new(n);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;return m
neutral=mat('QA neutral',(.45,.47,.49),.0,.56);paint=mat('Matched neutral pale green',(.19,.35,.265),.08,.32)
scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=False
scene.render.resolution_x=1000;scene.render.resolution_y=750;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=0
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.24,.26,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
center=Vector((0,-.015,1.22))
for name,loc,power,size in [('key',(-3,-5,7),850,5),('fill',(4,4,5),600,4),('rim',(-4,4,6),650,3)]:
 l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=center+Vector(loc);o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('EXTERIOR_QA_CAMERA');cam=bpy.data.objects.new('EXTERIOR_QA_CAMERA',c);scene.collection.objects.link(cam);scene.camera=cam;c.type='ORTHO';c.ortho_scale=7.0092;c.clip_start=.01;c.clip_end=100
views={'front': {'position': [-11.867236137390137, -0.014999985694885254, 3.0000855922698975], 'target': [0.0, -0.014999985694885254, 1.2200000286102295], 'orthographic_scale': 7.009200096130371}, 'rear': {'position': [11.867236137390137, -0.014999985694885254, 3.0000855922698975], 'target': [0.0, -0.014999985694885254, 1.2200000286102295], 'orthographic_scale': 7.009200096130371}, 'service': {'position': [0.0, -12.000028610229492, 1.8192514181137085], 'target': [0.0, -0.014999985694885254, 1.2200000286102295], 'orthographic_scale': 7.009200096130371}, 'exhaust': {'position': [0.0, 11.970027923583984, 1.8192514181137085], 'target': [0.0, -0.014999985694885254, 1.2200000286102295], 'orthographic_scale': 7.009200096130371}, 'top': {'position': [0.0, -0.016199985519051552, 13.220000267028809], 'target': [0.0, -0.014999985694885254, 1.2200000286102295], 'orthographic_scale': 7.009200096130371}, 'isometric': {'position': [-7.709911346435547, -7.724911212921143, 6.231442451477051], 'target': [0.0, -0.014999985694885254, 1.2200000286102295], 'orthographic_scale': 7.009200096130371}}
def pose(name):
 v=views[name];cam.location=v['position'];cam.rotation_euler=(Vector(v['target'])-cam.location).to_track_quat('-Z','Y').to_euler();c.ortho_scale=v['orthographic_scale']
def mode(after):
 for ob in new:ob.hide_render=not after
 for n in repl:bpy.data.objects[n].hide_render=after
 # Old hidden injection equipment shells now visible; before is full imported geometry.
def render(name):scene.render.filepath=str(O/(name+'.png'));bpy.ops.render.render(write_still=True)
for ob in objs:
 for j in range(len(ob.data.materials)):ob.data.materials[j]=neutral
if not args.skip_before:
 mode(False);pose('isometric');render('before-isometric-neutral');pose('service');render('before-service-neutral')
mode(True)
for name in views:pose(name);render(name+'-neutral')
# Fair appearance comparison uses same paint/lighting on both versions.
for ob in objs:
 for j,m in enumerate(stored[ob.name]):
  if m and m.use_nodes:
   bs=m.node_tree.nodes.get('Principled BSDF');col=bs.inputs['Base Color'].default_value if bs else [0,0,0,1]
   ob.data.materials[j]=paint if col[1]>col[0]*1.1 and col[1]>col[2]*1.1 else m
pose('isometric')
if not args.skip_before:mode(False);render('before-isometric-presentation')
mode(True);render('isometric-presentation')
cam.location=(-3.2,-5.5,3.5);target=Vector((-.7,-.17,1.58));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();c.ortho_scale=3.25;render('service-detail-presentation')
json.dump(dict(patch_sha256=hashlib.sha256((P/'exterior-patch.glb').read_bytes()).hexdigest(),renderer='Cycles CPU',samples=64,denoised=False,resolution=[1000,750],view_transform='AgX',exposure=0,views=views,comparison='Exact same cameras and neutral/presentation palette. Before is imported Site GLB; geometry source unchanged.',palette_override='Only green-dominant paint, same mapping before/after',scope='Exterior patch only; parallel internal patch not included.'),open(O/'render-settings.json','w'),indent=2)
bpy.ops.wm.save_as_mainfile(filepath=str(O/'exterior-review-scene.blend'))
