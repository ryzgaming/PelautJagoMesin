"""Blender exporter for the regenerated CAT source, with no remesh/decimation.

blender -b --python-exit-code 1 --python export_scene.py -- --stage <private dir>
The two original generators use different Blender coordinate conventions. This
export converts exterior B=(x,-z,y) back to datum Y-up; internal is already Y-up.
Corner normals, material indices, object IDs and installed matrices are retained.
The subsequent Node packager parses and emits native THREE.Object3D.toJSON.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import struct
import sys
import uuid

import bpy
from mathutils import Matrix, Vector

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--stage', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
stage = args.stage.resolve()
NS = uuid.UUID('70d978e6-cf28-4e0d-9dca-41a99c99080e')
uid = lambda name: str(uuid.uuid5(NS, name))
identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
flat_matrix = lambda m: [float(m[r][c]) for c in range(4) for r in range(4)]
digest_f32 = lambda values: hashlib.sha256(struct.pack('<' + 'f' * len(values), *values)).hexdigest()
digest_u32 = lambda values: hashlib.sha256(struct.pack('<' + 'I' * len(values), *values)).hexdigest()
write = lambda path, data: path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')

geometries, materials, groups, parts, snapshots = [], [], [], [], []
nodes, geometry_cache, material_cache = {}, {}, {}
global_min, global_max = [float('inf')] * 3, [-float('inf')] * 3
total_triangles, total_vertices = 0, 0

def export_material(material):
    name = material.name
    if name in material_cache:
        return material_cache[name]
    bs = material.node_tree.nodes.get('Principled BSDF') if material.node_tree else None
    color = list(bs.inputs['Base Color'].default_value if bs else material.diffuse_color)
    # Three r128 Material.toJSON represents a Color as an integer RGB value.
    channels = [max(0, min(255, int(float(v) * 255))) for v in color[:3]]
    data = dict(uuid=uid('material:' + name), type='MeshStandardMaterial', name=name,
                color=(channels[0] << 16) | (channels[1] << 8) | channels[2],
                metalness=float(bs.inputs['Metallic'].default_value if bs else material.metallic),
                roughness=float(bs.inputs['Roughness'].default_value if bs else material.roughness),
                opacity=float(color[3]), transparent=color[3] < 1, side=0,
                depthTest=True, depthWrite=True)
    materials.append(data)
    material_cache[name] = data['uuid']
    return data['uuid']

def export_geometry(mesh, basis, source_kind):
    key = source_kind + ':' + mesh.name
    if key in geometry_cache:
        return geometry_cache[key]
    mesh.calc_loop_triangles()
    positions, normals, indices, ranges, unique = [], [], [], [], {}
    # Blender triangulation retains source polygon material assignment. Adjacent
    # triangles remain in their original order, with a draw range per material run.
    for tri in mesh.loop_triangles:
        material_index = int(tri.material_index)
        if not ranges or ranges[-1]['materialIndex'] != material_index:
            ranges.append(dict(start=len(indices), count=0, materialIndex=material_index))
        for loop_id in tri.loops:
            vertex_id = mesh.loops[loop_id].vertex_index
            normal = basis @ mesh.corner_normals[loop_id].vector
            normal_tuple = tuple(float(v) for v in normal)
            vertex_key = (vertex_id, normal_tuple)
            if vertex_key not in unique:
                unique[vertex_key] = len(positions) // 3
                positions.extend(float(v) for v in basis @ mesh.vertices[vertex_id].co)
                normals.extend(normal_tuple)
            indices.append(unique[vertex_key])
            ranges[-1]['count'] += 1
    if not indices or not all(math.isfinite(v) for v in positions + normals):
        raise ValueError('Invalid geometry ' + key)
    data = dict(uuid=uid('geometry:' + key), type='BufferGeometry', name=key,
                data=dict(attributes=dict(
                    position=dict(itemSize=3, type='Float32Array', array=positions, normalized=False),
                    normal=dict(itemSize=3, type='Float32Array', array=normals, normalized=False)),
                    index=dict(type='Uint32Array', array=indices), groups=ranges))
    geometries.append(data)
    meta = dict(uuid=data['uuid'], vertices=len(positions) // 3, triangles=len(indices) // 3,
                positionSha256=digest_f32(positions), normalSha256=digest_f32(normals),
                indexUint32Sha256=digest_u32(indices))
    geometry_cache[key] = meta
    return meta

for source_kind in ['exterior', 'internal']:
    folder = stage / 'build/model' / source_kind
    bpy.ops.wm.open_mainfile(filepath=str(folder / (source_kind + '.blend')))
    source_inventory = json.loads((folder / ('inventory.json' if source_kind == 'exterior' else '_inv_raw.json')).read_text())
    rows = source_inventory['item'] if isinstance(source_inventory, dict) else source_inventory
    basis = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0))) if source_kind == 'exterior' else Matrix.Identity(3)
    basis4 = basis.to_4x4()
    meshes = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
    if set(meshes) != {r['id'] for r in rows}:
        raise ValueError('Source inventory/mesh mismatch for ' + source_kind)
    for row in rows:
        obj = meshes[row['id']]
        if obj.modifiers:
            raise ValueError('Unexpected unevaluated modifier: ' + obj.name)
        geometry = export_geometry(obj.data, basis, source_kind)
        node_materials = [export_material(m) for m in obj.data.materials]
        matrix = basis4 @ obj.matrix_world @ basis4.inverted()
        matrix_values = flat_matrix(matrix)
        group_id = 'CAT-' + source_kind.upper() + '-' + row['rakitan']
        is_shell = source_kind == 'exterior'
        if group_id not in nodes:
            nodes[group_id] = dict(uuid=uid('group:' + group_id), type='Group', name=group_id,
                                   matrix=identity, children=[])
            groups.append(dict(id=group_id, name=row['rakitan'], sourceSection=source_kind,
                               sourceKey=row['rakitan'], explode=[0, 0, 0], anchor=[0, 0, 0],
                               shell=is_shell, hidden=False, xray=is_shell,
                               explodeStatus='ILLUSTRATIVE_LAYOUT_NOT_SERVICE_PROCEDURE'))
        node = dict(uuid=uid('object:' + obj.name), type='Mesh', name=obj.name,
                    geometry=geometry['uuid'], material=node_materials if len(node_materials) > 1 else node_materials[0],
                    matrix=matrix_values, matrixAutoUpdate=False,
                    userData=dict(recovery=dict(sourceSection=source_kind, assembly=group_id,
                                               sourceId=obj.name, sourceReportedStatus=row['status'])))
        nodes[group_id]['children'].append(node)
        total_triangles += geometry['triangles']
        total_vertices += geometry['vertices']
        bounds = [basis4 @ obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
        low = [min(v[k] for v in bounds) for k in range(3)]
        high = [max(v[k] for v in bounds) for k in range(3)]
        global_min = [min(a, b) for a, b in zip(global_min, low)]
        global_max = [max(a, b) for a, b in zip(global_max, high)]
        description = ' '.join(str(row.get(k) or '') for k in ['alasan', 'catatan']).strip()
        parts.append(dict(id=obj.name, node=obj.name, assembly=group_id, name=row['nama'],
                          position=None, partNumber=None, quantity=None, quantityBasis=None,
                          sourceReportedQuantity=row.get('jumlah'), geometryInstances=1,
                          description=description or 'Bentuk dipulihkan dari generator toolkit pemilik.',
                          sourceReferences=row.get('sumber') or [], sourceStatus='REPORTED',
                          sourceReportedStatus=row['status'],
                          geometryStatus='ILLUSTRATIVE' if row['status'] == 'ILLUSTRATIVE' else 'ESTIMATED',
                          applicability='UNVERIFIED', oemReview='UNVERIFIED',
                          shell=is_shell, xray=is_shell, hidden=False, explode=[0, 0, 0],
                          sourceDimensions=row.get('ukuran_utama_m'),
                          sourceDimensionsReview='UNVERIFIED', modelBounds=dict(min=low, max=high)))
        snapshots.append(dict(node=obj.name, sourceSection=source_kind, geometry=geometry,
                              world=matrix_values, bounds=dict(min=low, max=high)))

# A separate display offset for each semantic assembly, derived from its bounds.
# It never changes the installed pose and is not a source service sequence.
center = [(a + b) / 2 for a, b in zip(global_min, global_max)]
diagonal = math.dist(global_min, global_max)
for group in groups:
    members = [p for p in parts if p['assembly'] == group['id']]
    low = [min(p['modelBounds']['min'][k] for p in members) for k in range(3)]
    high = [max(p['modelBounds']['max'][k] for p in members) for k in range(3)]
    anchor = [(a + b) / 2 for a, b in zip(low, high)]
    vector = [a - b for a, b in zip(anchor, center)]
    length = math.sqrt(sum(v * v for v in vector))
    if length < 1e-8:
        vector, length = [0, 1, 0], 1
    group['anchor'] = anchor
    group['explode'] = [v / length * diagonal * .35 for v in vector]

scene = dict(metadata=dict(version=4.5, type='Object', generator='Orang Mesin Blender source exporter'),
             geometries=geometries, materials=materials,
             object=dict(uuid=uid('root:cat-3512c-review'), type='Group', name='cat-3512c-review',
                         matrix=identity, children=list(nodes.values())))
write(stage / 'scene-blender.json', scene)
write(stage / 'inventory.json', dict(schema=1, groups=groups, parts=parts))
write(stage / 'source-geometry-snapshots.json', dict(schema=1, objects=snapshots))
report = dict(schema=1, blenderVersion=bpy.app.version_string,
              scope='Regenerated source geometry export; no OEM, collision, motion or visual verdict',
              counts=dict(assemblies=len(groups), meshes=len(parts), uniqueGeometries=len(geometries),
                          vertices=total_vertices, triangles=total_triangles),
              modelBounds=dict(min=global_min, max=global_max),
              coordinateConversion=dict(exterior='Blender (x,-z,y) to datum (x,y,z)', internal='identity, source already Y-up'),
              positions='Float32 source vertices; no remesh, simplification or quantization',
              normals='Blender evaluated corner normals retained per source triangulation',
              materialLimits='Color encoded as integer RGB matching Three r128 Material.toJSON precision; source material names and roughness/metalness retained',
              reviewStatus='UNVERIFIED')
write(stage / 'export-integrity.json', report)
print('CAT_SOURCE_EXPORTED ' + json.dumps(report, ensure_ascii=False), flush=True)
