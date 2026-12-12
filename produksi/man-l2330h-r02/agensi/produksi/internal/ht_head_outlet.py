"""System 1 educational outlet sockets. World axes in glTF metres."""
import bpy
from mathutils import Vector


def _cut(obj, x, z1, z2, radius, end_head):
    center = (x, -(z1 + z2) / 2, 1.90)
    if end_head:
        center=(x + .170 + (z1+z2)/2 - .200,-.105,1.90)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=radius, depth=z2-z1, location=center)
    tool = bpy.context.object
    tool.rotation_euler[0] = -1.5707963267948966
    if end_head:
        tool.rotation_euler = (0,1.5707963267948966,0)
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new('Local HT outlet socket', 'BOOLEAN')
    modifier.operation, modifier.solver, modifier.object = 'DIFFERENCE', 'EXACT', tool
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def apply_ht_head_outlets(objects):
    for i, center in enumerate([-1.615, -1.245, -.875, -.505, -.135, .235], 1):
        obj = objects['INT-HEAD-CAST-%02d' % i]
        _cut(obj, center if i==6 else center+.089, .154, .214, .0145, i==6)
        _cut(obj, center if i==6 else center+.089, .189, .214, .0222, i==6)

    # Legacy cover previously exposed only the shaft. Open the annular
    # suction eye in the cover and four blind tapped attachment seats.
    import math
    cover=objects['INT-HT-COVER']
    def cover_hole(x1,x2,y,z,radius,count):
        bpy.ops.mesh.primitive_cylinder_add(vertices=count,radius=radius,depth=x2-x1,location=((x1+x2)/2,-z,y))
        cutter=bpy.context.object;cutter.rotation_euler[1]=math.pi/2
        bpy.context.view_layer.objects.active=cover
        mod=cover.modifiers.new('Suction cover bore','BOOLEAN')
        mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cutter
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(cutter,do_unlink=True)
    cover_hole(-2.275,-2.254,1.020,-.260,.0442,64)
    for i in range(4):
        theta=(i+.5)*math.tau/4
        cover_hole(-2.274,-2.2625,1.020+.061*math.cos(theta),-.260+.061*math.sin(theta),.0037,24)
    # Preserve the radial discharge datum while opening the closed legacy ring
    # wall and trimming the overlong inward stub before the blade envelope.
    casing=objects['INT-HT-CASING']
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=.027,depth=.054,location=(-2.22,.349,1.020))
    cutter=bpy.context.object;cutter.rotation_euler[0]=-math.pi/2
    bpy.context.view_layer.objects.active=casing
    mod=casing.modifiers.new('Radial discharge opening','BOOLEAN')
    mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cutter
    bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cutter,do_unlink=True)
    outlet=objects['INT-HT-PORT'];inv=outlet.matrix_world.inverted()
    for vert in outlet.data.vertices:
        p=outlet.matrix_world@vert.co
        if -p.y < -.321:continue
        yy=(p.z-1.02)/.100
        theta=math.tau-math.acos(max(-1,min(1,yy)))
        a=math.floor(theta*40/math.tau)*math.tau/40;b=a+math.tau/40
        f=(yy-math.cos(a))/(math.cos(b)-math.cos(a))
        p.y=.260-.100*((1-f)*math.sin(a)+f*math.sin(b))
        vert.co=inv@p
    outlet.data.update()

def describe_outlets(rows):
    details={
        'INT-HT-COVER':'Axial suction eye open around existing shaft; four local attachment seats fitted. ',
        'INT-HT-CASING':'Local through-wall opening to existing radial discharge. ',
        'INT-HT-PORT':'Outer datum preserved; inboard radial nozzle coped to pump casing surface. '}
    for row in rows:
        detail=details.get(row['id'])
        if row['id'].startswith('INT-HEAD-CAST-'):
            detail='Local HT outlet socket only; upstream cast water jackets and their OEM contours remain unresolved. '
        if detail:
            row['notes']=row.get('notes','')+' '+detail
