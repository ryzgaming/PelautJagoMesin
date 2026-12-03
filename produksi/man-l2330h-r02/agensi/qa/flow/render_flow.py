import bpy,pathlib,math,argparse,sys
from mathutils import Vector
parser=argparse.ArgumentParser();parser.add_argument('--workdir',type=pathlib.Path,required=True);parser.add_argument('--baseline',type=pathlib.Path,required=True);parser.add_argument('--output',type=pathlib.Path,required=True);args=parser.parse_args(sys.argv[sys.argv.index('--')+1:]if'--'in sys.argv else[]);R=args.workdir.resolve();O=args.output.resolve();O.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(args.baseline))
old=[]
for o in list(bpy.context.scene.objects):
 if o.type=='MESH' and o.name.startswith(('SM_head_M48_','SM_tc_M83_','SM_tc_M82_')):old.append(o)
 else:bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.import_scene.gltf(filepath=str(R/'model/patches/flow/flow-patch.glb'));new=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in old]
mat=bpy.data.materials.new('QA neutral');mat.diffuse_color=(.35,.38,.4,1);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.35,.38,.4,1);bs.inputs['Roughness'].default_value=.55
for o in old+new:o.data.materials.clear();o.data.materials.append(mat)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.resolution_x=1000;scene.render.resolution_y=750;scene.render.resolution_percentage=100;scene.world=bpy.data.worlds.new('QA World');scene.world.color=(.16,.16,.16)
def point(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for p,power,size in [((-2,-4,6),1300,4),((3,2,5),900,3),((-4,3,3),600,2)]:
 bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;point(o,(-.8,.15,1.8))
bpy.ops.object.camera_add(location=(-3.8,-4,4));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=3.7;point(cam,(-1.0,.2,1.75));scene.camera=cam
for name,shown in [('before-carriers-neutral',old),('after-carriers-neutral',new)]:
 for o in old+new:o.hide_render=o not in shown
 scene.render.filepath=str(O/(name+'.png'));bpy.ops.render.render(write_still=True)
for o in old+new:o.hide_render=o not in new
cam.location=(-2.9,-2.1,2.9);point(cam,(-1.1,.38,1.85));cam.data.ortho_scale=3.0;scene.render.filepath=str(O/'after-bores-neutral.png');bpy.ops.render.render(write_still=True)
