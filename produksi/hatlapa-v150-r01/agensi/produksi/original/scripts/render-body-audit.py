import bpy,json,math
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
materials={}
for item in json.load(open(__import__('os').environ['GEOMETRY'])):
 key=tuple(item['color'])+(item['metallic'],item['roughness'])
 if key not in materials:
  mat=bpy.data.materials.new('Material');mat.diffuse_color=(*item['color'],1);mat.use_nodes=True
  bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(*item['color'],1);bsdf.inputs['Metallic'].default_value=item['metallic'];bsdf.inputs['Roughness'].default_value=item['roughness'];materials[key]=mat
 mesh=bpy.data.meshes.new(item['name']);mesh.from_pydata(item['vertices'],[],item['faces']);mesh.materials.append(materials[key]);mesh.update()
 obj=bpy.data.objects.new(item['name'],mesh);bpy.context.collection.objects.link(obj)
 for polygon in mesh.polygons:polygon.use_smooth=True
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0));floor=bpy.context.object
mat=bpy.data.materials.new('Floor');mat.diffuse_color=(.055,.075,.095,1);floor.data.materials.append(mat)
for location,power,size in [((-4,-5,9),1800,6),((5,-1,6),1200,5),((0,6,8),1600,4)]:
 bpy.ops.object.light_add(type='AREA',location=location);light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=size;light.rotation_euler=(Vector((0,0,2))-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(10,-11,6.5));camera=bpy.context.object;camera.rotation_euler=(Vector((.1,2.5,2.1))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=8.9
scene=bpy.context.scene;scene.camera=camera;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_x=1100;scene.render.resolution_y=850;scene.render.resolution_percentage=100;scene.world.color=(.2,.2,.2);scene.render.filepath=__import__('os').environ['OUTPUT']+'/perspective.png';bpy.ops.render.render(write_still=True)

for location,name in [((0,-14,2.2),'front'),((14,2.3,2.2),'side')]:
 camera.location=location
 camera.rotation_euler=(Vector((0,2.3,2.2))-camera.location).to_track_quat('-Z','Y').to_euler()
 camera.data.ortho_scale=9.0
 scene.render.resolution_x=1000
 scene.render.resolution_y=700
 scene.cycles.samples=24
 scene.render.filepath=__import__('os').environ['OUTPUT']+'/'+name+'.png'
 bpy.ops.render.render(write_still=True)

for mat in materials.values():
 bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(.32,.34,.35,1);bsdf.inputs['Metallic'].default_value=.05;bsdf.inputs['Roughness'].default_value=.7
for location,target,scale,name in [((10,-11,6.5),(.1,2.5,2.1),8.9,'neutral'),((-10,-11,6.5),(.1,2.5,2.1),8.9,'left-neutral'),((7,-6,4.5),(0,.8,1.9),4.6,'body-neutral')]:
 camera.location=location;camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=scale;scene.render.resolution_x=1100;scene.render.resolution_y=850;scene.render.filepath=__import__('os').environ['OUTPUT']+'/'+name+'.png';bpy.ops.render.render(write_still=True)
