"""Native Blender preflight for the public CI only. Synthetic test, not an OEM model."""
import bpy
import bmesh
import hashlib
import json
import math
import os
import struct
from pathlib import Path
from mathutils import Vector

OUT = Path(os.environ["OM_PREFLIGHT_OUTPUT"])
OUT.mkdir(parents=True, exist_ok=True)
assert bpy.app.version[:3] == (5, 2, 5), bpy.app.version_string
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'

def material(name, color, metal, rough):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    return m

# Fixed synthetic dimensions, deliberately unrelated to any commercial machine.
n = 64
outer, inner, length = 0.1, 0.08, 0.24
vertices = []
for radius, z in ((outer, 0), (outer, length), (inner, 0), (inner, length)):
    vertices.extend((radius*math.cos(2*math.pi*i/n), radius*math.sin(2*math.pi*i/n), z) for i in range(n))
faces = []
for i in range(n):
    j = (i+1)%n
    faces.extend(((i,j,n+j,n+i), (2*n+i,3*n+i,3*n+j,2*n+j),
                  (i,2*n+i,2*n+j,j), (n+i,n+j,3*n+j,3*n+i)))
mesh = bpy.data.meshes.new('CI_TubeWall_Mesh')
mesh.from_pydata(vertices, [], faces)
mesh.update()
assert not mesh.validate()
tube = bpy.data.objects.new('CI_TubeWall', mesh)
scene.collection.objects.link(tube)
tube['fixture'] = True
tube.data.materials.append(material('CI_PaintedMetal', (.065,.22,.25),0,.48))

def audit_mesh(obj, weld=False):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    if weld:
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-7)
    count = len(bm.faces)
    manifold = all(e.is_manifold for e in bm.edges)
    volume = bm.calc_volume(signed=True)
    bm.free()
    assert count > 0 and manifold and volume > 0, (obj.name,count,manifold,volume)
    return {'faces':count, 'manifold':manifold, 'volume_m3':volume}

audit = audit_mesh(tube)
assert abs(audit['volume_m3'] - math.pi*(outer**2-inner**2)*length)/(math.pi*(outer**2-inner**2)*length) < 0.01
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.045, depth=.27, location=(0,0,.12))
rotor = bpy.context.object
rotor.name = 'CI_Rotor'
rotor.data.materials.append(material('CI_MachinedSteel', (.32,.35,.38),1,.3))
rotor.rotation_mode = 'XYZ'
for frame, angle in [(1,0),(24,math.pi/2)]:
    rotor.rotation_euler.z = angle
    rotor.keyframe_insert(data_path='rotation_euler', frame=frame)
scene.frame_start, scene.frame_end = 1, 24
scene.frame_set(1)
before = rotor.matrix_world.copy()
scene.frame_set(24)
assert (rotor.matrix_world.to_3x3() @ Vector((1,0,0)) - Vector((0,1,0))).length < .0001
assert tube.matrix_world.to_translation().length < 1e-8
scene.frame_set(1)
assert (rotor.matrix_world.to_3x3() @ Vector((1,0,0)) - before.to_3x3() @ Vector((1,0,0))).length < .0001

def aim(obj, target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.56,-.74,.52))
cam=bpy.context.object
aim(cam,(0,0,.12))
cam.data.type='ORTHO'
cam.data.ortho_scale=.43
scene.camera=cam
for loc,energy,size in [((.4,-.55,.75),40,.55),((-.4,.25,.5),25,.4)]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    lamp=bpy.context.object
    lamp.data.energy=energy
    lamp.data.size=size
    aim(lamp,(0,0,.12))
scene.world=bpy.data.worlds.new('CI_Studio')
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.35
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=8
scene.render.resolution_x=320
scene.render.resolution_y=256
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(OUT/'fixture.png')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'fixture.blend'))
bpy.ops.render.render(write_still=True)
assert (OUT/'fixture.png').read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
bpy.ops.object.select_all(action='DESELECT')
tube.select_set(True)
rotor.select_set(True)
bpy.context.view_layer.objects.active=tube
glb=OUT/'fixture.glb'
assert 'FINISHED' in bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', use_selection=True, export_animations=True)
raw=glb.read_bytes()
magic,version,size=struct.unpack_from('<4sII',raw)
assert (magic,version,size)==(b'glTF',2,len(raw))
jlen,kind=struct.unpack_from('<II',raw,12)
assert kind==0x4e4f534a
doc=json.loads(raw[20:20+jlen])
assert doc.get('animations'), 'Missing native animation export'
bpy.ops.wm.read_factory_settings(use_empty=True)
assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(glb))
loaded=bpy.data.objects.get('CI_TubeWall')
assert loaded is not None and bpy.data.objects.get('CI_Rotor') is not None
roundtrip=audit_mesh(loaded,weld=True)
assert abs(roundtrip['volume_m3']-audit['volume_m3']) < 1e-7
result={
    'scope':'PUBLIC_SYNTHETIC_CI_ONLY',
    'blender':bpy.app.version_string,
    'renderer':'Cycles CPU',
    'tube':audit, 'roundtrip':roundtrip,
    'animation_clips':len(doc['animations']),
    'files':{p.name:{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in (OUT/'fixture.blend',glb,OUT/'fixture.png')},
    'machine_oem_qa':'UNVERIFIED', 'independent_agent_qa':'UNVERIFIED',
    'verdict':'NATIVE_BLENDER_PREFLIGHT_PASS'
}
(OUT/'report.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result))
