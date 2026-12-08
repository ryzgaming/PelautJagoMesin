"""Teaching-only planar bearing land, bounded to the existing head underside."""
import math
import bpy,bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

RI,RO,TOP=.125,.133,1.715
N=96
def make_land(obj,x):
    assert obj.matrix_world.is_identity, obj.name
    # Weld exporter-created shading seams before Boolean operations.
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    old=sum(not e.is_manifold for e in bm.edges)
    bm.to_mesh(obj.data);bm.free()
    tree=BVHTree.FromObject(obj,bpy.context.evaluated_depsgraph_get())
    verts=[]; heights=[]
    # A round collar is sized to the model and joins the old irregular underside.
    # The added lower face is planar; the buried cap follows the existing head.
    for layer in range(4):
        ro=(RI,RO,RO,RI)[layer]
        for j in range(N):
            angle=j*math.tau/N;px=x+ro*math.cos(angle);py=ro*math.sin(angle)
            z=TOP
            if layer>=2:
                p,normal,_,_=tree.ray_cast(Vector((px,py,TOP-.0007)),Vector((0,0,1)),.026)
                if p is None:raise ValueError('No head surface near educational land')
                heights.append(p.z)
                z=p.z+.0012
            verts.append((px,py,z))
    if max(heights)>TOP+.020:raise ValueError('Bridge would extend past the bounded interface')
    faces=[(k*N+j,k*N+(j+1)%N,((k+1)%4)*N+(j+1)%N,((k+1)%4)*N+j) for k in range(4) for j in range(N)]
    mesh=bpy.data.meshes.new('estimated-head-land')
    mesh.from_pydata(verts,[],faces);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    land=bpy.data.objects.new('estimated-head-land',mesh);bpy.context.collection.objects.link(land)
    bpy.context.view_layer.objects.active=obj
    mod=obj.modifiers.new('Illustrative cylinder head mating face','BOOLEAN')
    mod.object=land; mod.operation='UNION'; mod.solver='EXACT'
    bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(land,do_unlink=True)
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    new=sum(not e.is_manifold for e in bm.edges)
    if new>old:raise ValueError(f'{obj.name}: edges with bad topology increased {old}->{new}')
    bm.to_mesh(obj.data);bm.free()
    return {'id':obj.name,'prior_nonmanifold_edges':old,'new_nonmanifold_edges':new,
            'max_local_fill_mm':(max(heights)-TOP)*1000}
