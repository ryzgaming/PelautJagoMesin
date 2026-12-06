"""Educational MAN R03 seal-interface delta. Requires pinned R02 GLB, Blender 4.3.2."""
import argparse, ast, hashlib, json, math, re, sys
from pathlib import Path
import bmesh, bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from head_land import make_land
from mathutils import Vector
PIN='4689e3a52fed8fe9b303fadd4d21c9ef26ef6ad7f4341f4b632cebfb7c561ca8'
SOURCE='f64b89aaebb2b5a8c0b0376ba25ffb5271ab8500'
XC=(-1.615,-1.245,-.875,-.505,-.135,.235)
TOP=1.715
RI,RO,FLOOR=.125,.133,1.711
APERTURE=.135
N=48

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def source_profile(path):
    raw=path.read_bytes()
    if hashlib.sha1(f"blob {len(raw)}\0".encode()+raw).hexdigest()!=SOURCE:
        raise ValueError("Unexpected R02 liner generator")
    term=ast.parse(re.search(r"(?m)^ profile=(\[[^\n]+\])$",raw.decode())[1],mode='eval').body
    def ev(n):
        if isinstance(n,ast.Constant) and isinstance(n.value,float):return n.value
        if isinstance(n,ast.Name) and n.id in {"top","bottom"}:return TOP if n.id=="top" else TOP-.587
        if isinstance(n,ast.BinOp) and isinstance(n.op,(ast.Add,ast.Sub)):
            return ev(n.left)+(1 if isinstance(n.op,ast.Add) else -1)*ev(n.right)
        raise ValueError("Unexpected liner profile term")
    original=[tuple(ev(c) for c in pt.elts) for pt in term.elts]
    index=original.index((.145,TOP))
    assert original[index+1]==(.116,TOP)
    return original[:index+1]+[(RO,TOP),(RO,FLOOR),(RI,FLOOR),(RI,TOP)]+original[index+1:]

def replace_revolved(obj,section,x):
    assert obj.matrix_world.is_identity, obj.name
    mats=list(obj.data.materials)
    vertices=[(x+r*math.cos(j*math.tau/N),r*math.sin(j*math.tau/N),y) for r,y in section for j in range(N)]
    m=len(section)
    faces=[(i*N+j,i*N+(j+1)%N,((i+1)%m)*N+(j+1)%N,((i+1)%m)*N+j) for i in range(m) for j in range(N)]
    data=bpy.data.meshes.new(obj.name+'-r03')
    data.from_pydata(vertices,[],faces);data.update()
    bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if not all(e.is_manifold for e in bm.edges):raise ValueError(obj.name+' not manifold')
    bm.to_mesh(data);bm.free()
    # Keep horizontal annular lands flat, and cylindrical wall normals continuous.
    for f in data.polygons:f.use_smooth=abs(f.normal.z)<.025
    for mat in mats:data.materials.append(mat)
    obj.data=data

def enlarge_gasket(obj,x):
    # The original approximate planar gasket occupies the proposed ring's space.
    # Open a concentric aperture, keeping pattern, placement and exterior intact.
    bm=bmesh.new();bm.from_mesh(obj.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free()
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=APERTURE,depth=.03,location=(x,0,TOP))
    cut=bpy.context.object
    bpy.context.view_layer.objects.active=obj
    mod=obj.modifiers.new('Illustrative seal clearance','BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cut
    bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--internal',type=Path,required=True)
    ap.add_argument('--r02-source',type=Path,required=True)
    ap.add_argument('--output',type=Path,required=True)
    a=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
    if sha(a.internal)!=PIN or a.output.exists():raise ValueError('Use pinned R02 internal and a new output directory')
    section=source_profile(a.r02_source)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(a.internal))
    bpy.context.view_layer.update()
    selected=[];land_records=[]
    for i,x in enumerate(XC,1):
        liner,ring,gasket=[bpy.data.objects[n] for n in (f'INT-LINER-{i:02}',f'INT-LINER-SEAL-{i:02}-3',f'INT-HEAD-GASKET-{i:02}')]
        replace_revolved(liner,section,x)
        # Polygon alignment deliberately matches the liner groove, not an OEM spec.
        replace_revolved(ring,[(RI,FLOOR),(RO,FLOOR),(RO,TOP),(RI,TOP)],x)
        ring.data.materials[0]=gasket.data.materials[0]  # visual distinction, not a material claim
        enlarge_gasket(gasket,x)
        head=bpy.data.objects[f'INT-HEAD-CAST-{i:02}']
        land_records.append(make_land(head,x))
        selected.extend([liner,ring,gasket,head])
    a.output.mkdir(mode=0o700,parents=False)
    bpy.ops.object.select_all(action='DESELECT')
    for o in selected:o.select_set(True)
    out=a.output/'liner-interface-delta.glb'
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
    (a.output/'build.json').write_text(json.dumps({'base_sha256':PIN,'delta_sha256':sha(out),'nodes':[o.name for o in selected],
       'scope':'six grooves, upper rings, gasket apertures and educational head contact lands',
       'status':'ILLUSTRATIVE_UNVERIFIED','head_face':land_records,'limits':'no serial-specific dimensions, material or operational clearances'},indent=2)+'\n')
if __name__=='__main__':main()
