"""Bounded 2026-12-03 QA repairs: intake gallery union and spring-seat recess.
No new OEM dimensions. Same estimated gallery topology, with overlapping cutters.
"""
import bpy,bmesh,math
from mathutils import Vector
B=lambda p:Vector((p[0],-p[2],p[1]))
def clean(obj):
    bm=bmesh.new();bm.from_mesh(obj.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free()
def cylinder(a,b,r):
    start,end=B(a),B(b);delta=end-start
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=delta.length,location=(start+end)*.5)
    obj=bpy.context.object;obj.rotation_euler=delta.to_track_quat('Z','Y').to_euler();return obj
def boolean(obj,cut,operation):
    bpy.context.view_layer.objects.active=obj
    mod=obj.modifiers.new('QA interface '+operation,'BOOLEAN');mod.operation=operation;mod.solver='EXACT';mod.object=cut
    bpy.ops.object.modifier_apply(modifier=mod.name)
def repair_head(obj,xc,raw_heads):
    # Rebuild only the casting from the unchanged baseline envelope, avoiding old internal caps.
    verts=[];faces=[]
    for points,polygons in raw_heads:
        for face in polygons:
            co=[points[k] for k in face]
            if abs(sum(v[0] for v in co)/len(co)-xc)>.18:continue
            start=len(verts);verts.extend(co);faces.append(tuple(range(start,start+len(co))))
    old_materials=list(obj.data.materials)
    data=bpy.data.meshes.new(obj.name+'-gallery-repair');data.from_pydata([B(p) for p in verts],[],faces);data.update();obj.data=data
    for mat in old_materials:obj.data.materials.append(mat)
    clean(obj)
    for kind,dx,yentry,yjoin in [('intake',-.062,1.81,1.785),('exhaust',.062,1.84,1.82)]:
        x=xc+dx;trunk=[(x,yentry,-.205),(x,1.79 if kind=='intake' else 1.82,-.13),(x,yjoin,.045)]
        segments=list(zip(trunk,trunk[1:]));joints=list(trunk)
        cutters=[]
        for z in [-.055,.045]:
            a=(x,yjoin,z);b=(x,1.737,z);segments.append((a,b));joints.extend([a,b])
            cutters.extend([cylinder((x,1.65,z),(x,2.05,z),.0125),cylinder((x,1.7135,z),(x,1.7605,z),.0385)])
        cutters.extend(cylinder(a,b,.025) for a,b in segments)
        for pt in dict.fromkeys(joints):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.025,location=B(pt));cutters.append(bpy.context.object)
        union=cutters[0]
        for extra in cutters[1:]:
            boolean(union,extra,'UNION');bpy.data.objects.remove(extra,do_unlink=True)
        clean(union);boolean(obj,union,'DIFFERENCE');bpy.data.objects.remove(union,do_unlink=True)
    for x,z,r in [(xc,0,.028)]+[(xc+dx,z,.0175) for dx,z in [(-.13,-.15),(.13,-.15),(-.13,.16),(.13,.16)]]:
        cut=cylinder((x,1.65,z),(x,2.05,z),r);boolean(obj,cut,'DIFFERENCE');bpy.data.objects.remove(cut,do_unlink=True)
    clean(obj)
    for f in obj.data.polygons:f.use_smooth=False
    return {'id':obj.name,'action':'same baseline casting envelope; connected 25mm gas-gallery unions, existing valve/injector/stud bores restored','source':'D01 p97 topology; dimensions remain illustrative'}
def repair_pump_seat(obj,seat,xc):
    clean(obj)
    # Lowest retained seat actual geometry gives the floor, not a guessed displacement.
    verts=[seat.matrix_world@v.co for v in seat.data.vertices]
    floor=min(p.z for p in verts)
    cut=cylinder((xc,floor,.34),(xc,1.414,.34),.0263)
    boolean(obj,cut,'DIFFERENCE');bpy.data.objects.remove(cut,do_unlink=True);clean(obj)
    return {'id':obj.name,'action':'lower spring seat recess','floor_y_m':floor,'recess_radius_m':.0263,'seat':seat.name,'basis':'Retained model seat envelope; estimated assembly clearance, not OEM machining dimension'}
def apply_repairs(objects=None,raw_heads=None):
    objects=objects or {o.name:o for o in bpy.context.scene.objects};rows=[]
    for i,xc in enumerate([-1.615,-1.245,-.875,-.505,-.135,.235],1):
        rows.append(repair_head(objects['INT-HEAD-CAST-%02d'%i],xc,raw_heads))
        rows.append(repair_pump_seat(objects['INT-FUEL-PUMP-BODY-%02d'%i],objects['INT-FUEL-PUMP-M114-%02d'%i],xc))
    return rows
