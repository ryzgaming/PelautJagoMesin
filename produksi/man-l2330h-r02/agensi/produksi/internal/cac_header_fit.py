"""Illustrative MAN CAC water header: seat a single closed frame between sheet and casing.

The two endpoints are the existing model's tubesheet water faces and casing's
interior water-stub ports. D01:p290 identifies the exchanger type; it supplies
no numeric header dimensions. Preserve positions of all tubes, ports and the
historical object origin used by animation and exploded views.
"""
import bpy
from mathutils import Vector


def author_header(index, mat):
    sheet, inner_wall = [(-.340, -.372), (.180, .212)][index]
    low, high = sorted((sheet, inner_wall))
    xc, yc = -2.66, 1.46
    pivot = Vector((xc, -[-.365, .205][index], 1.69))
    # Eight-sided rectangular loops clip the four little overlap corners that
    # used to result from joining four intersecting boxes. The 8 mm frame
    # matches the predecessor perimeter apart from those corner overlaps.
    def loop(hw, hh, z, clipped):
        corners = [(-hw+clipped, -hh), (hw-clipped, -hh), (hw, -hh+clipped),
                   (hw, hh-clipped), (hw-clipped, hh), (-hw+clipped, hh),
                   (-hw, hh-clipped), (-hw, -hh+clipped)]
        return [Vector((xc+x,-z,yc+y))-pivot for x,y in corners]
    # A narrow chamfer follows both lips. Their flat end planes are the two
    # intended model mating surfaces, with an open water chamber through both.
    chamfer = .0005
    loops = [loop(.269-chamfer,.234-chamfer,low,.004),
             loop(.269,.234,low+chamfer,.004),
             loop(.269,.234,high-chamfer,.004),
             loop(.269-chamfer,.234-chamfer,high,.004),
             loop(.261+chamfer,.226+chamfer,high,.002),
             loop(.261,.226,high-chamfer,.002),
             loop(.261,.226,low+chamfer,.002),
             loop(.261+chamfer,.226+chamfer,low,.002)]
    faces = []
    for layer in range(len(loops)):
        next_layer = (layer+1)%len(loops)
        for side in range(8):
            nxt = (side+1)%8
            faces.append((8*layer+side, 8*layer+nxt, 8*next_layer+nxt, 8*next_layer+side))
    name = 'INT-CAC-HEADER-%d' % index
    mesh = bpy.data.meshes.new(name+'-geometry')
    mesh.from_pydata([v for ring in loops for v in ring],[],faces)
    mesh.update()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = pivot
    return obj
