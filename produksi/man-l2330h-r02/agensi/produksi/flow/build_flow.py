"""Teaching flow carriers. Topology follows D01; route shape/diameters remain estimated."""
import bpy, math, json, pathlib, argparse, sys, hashlib
from mathutils import Vector
S=pathlib.Path(__file__).resolve().parent
ap=argparse.ArgumentParser();ap.add_argument('--output',required=True);ap.add_argument('--baseline',required=True)
a=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
O=pathlib.Path(a.output);O.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def B(p):return Vector((p[0],-p[2],p[1]))
def material(name,col,metal=.35):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*col,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=.45;return m
paint=material('Estimated pale green flow castings',(.19,.35,.265));metal=material('Estimated exhaust insulation',(.38,.41,.42),.1)
parts=[];inv=[];ports={}
def tube(name,points,ri,ro,mat=paint,n=24):
 pp=[Vector(x) for x in points];vv=[];faces=[];previous_u=None
 for k,p in enumerate(pp):
  if k==0:t=(pp[1]-p).normalized()
  elif k==len(pp)-1:t=(p-pp[k-1]).normalized()
  else:t=((p-pp[k-1]).normalized()+(pp[k+1]-p).normalized()).normalized()
  if previous_u is None:
   ref=Vector((1,0,0)) if abs(t.x)<.9 else Vector((0,1,0));u=(ref-t*ref.dot(t)).normalized()
  else:u=(previous_u-t*previous_u.dot(t)).normalized()
  previous_u=u;v=t.cross(u).normalized()
  for r in [ri,ro]:
   for j in range(n):vv.append(B(p+(u*math.cos(j*math.tau/n)+v*math.sin(j*math.tau/n))*r))
 for k in range(len(pp)-1):
  for layer in [0,1]:
   for j in range(n):
    q=[k*2*n+layer*n+j,k*2*n+layer*n+(j+1)%n,(k+1)*2*n+layer*n+(j+1)%n,(k+1)*2*n+layer*n+j]
    faces.append(q if layer else q[::-1])
 for k in [0,len(pp)-1]:
  for j in range(n):faces.append([k*2*n+j,k*2*n+(j+1)%n,k*2*n+n+(j+1)%n,k*2*n+n+j][::1 if k==0 else -1])
 me=bpy.data.meshes.new(name);me.from_pydata(vv,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
 # Recalculate winding after constructing inner and outer walls.
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');o.select_set(False)
 return o

def record(o,component,label,refs,points=None,ri=None):
 parts.append(o);inv.append({'id':o.name,'group':'head' if component=='M48' else 'tc','component':component,'name':label,'shell':True,'status':'ESTIMATED','source_refs':refs,'flow_carrier':True,'motion':'static','explosion':{'axis':[0,0,-1],'offset_m':.3},'basis':'Source-supported topology; educational estimated shape/radius and inherited datum, not OEM casting geometry.'})
 if points:
  for suffix,p in [('IN',points[0]),('OUT',points[-1])]:
   e=bpy.data.objects.new(o.name+'-PORT-'+suffix,None);bpy.context.collection.objects.link(e);e.parent=o;e.location=B(p);e.empty_display_type='PLAIN_AXES';e.empty_display_size=.025
   ports[e.name]={'anchor':e.name,'owner':o.name,'position':list(p),'radius_m':ri}
 return o
XC=[-1.615,-1.245,-.875,-.505,-.135,.235]
paths={}
# Continuous hollow duct from cooler +X outlet to receiver -X inlet. All coordinates estimated.
p=[[-2.32,1.46,-.08],[-2.25,1.46,-.08],[-2.18,1.44,-.14],[-2.10,1.39,-.31],[-2.02,1.36,-.405],[-1.865,1.36,-.405]]
record(tube('FLOW-CAC-RECEIVER-DUCT',p,.065,.073),'AIR-DUCT','Saluran air cooler ke receiver · bentuk estimasi',['D01:p97','D01:p290'],p,.065);paths['cac_receiver']=p
# Hollow inlet bends, preserving original nominal location but not their solid-box shape.
for i,x in enumerate(XC,1):
 xx=x-.062;p=[[xx,1.50,-.295],[xx,1.55,-.25],[xx,1.68,-.245],[xx,1.76,-.24],[xx,1.806,-.190]]
 record(tube('FLOW-INLET-BEND-%02d'%i,p,.035,.043),'M48','Inlet bend silinder %d · rongga nyata, bentuk estimasi'%i,['D01:p97'],p,.035);paths['intake_%d'%i]=p
# Exhaust receiver is a true hollow pipe. Branch apertures are cut into its front wall.
p=[[-1.99,1.96,-.45],[.37,1.96,-.45]]
man=record(tube('FLOW-EXHAUST-RECEIVER',p,.15,.19,metal,48),'M82','Exhaust receiver berongga · bentuk estimasi',['D01:p97','D01:p290'],p,.15);paths['exhaust_receiver']=p
for i,x in enumerate(XC,1):
 xx=x+.062
 # Bore only near wall, do not remove opposite side.
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.030,depth=.14,location=B((xx,1.96,-.29)));cut=bpy.context.object;cut.rotation_euler[0]=math.pi/2
 bpy.context.view_layer.objects.active=man;m=man.modifiers.new('Open branch aperture %d'%i,'BOOLEAN');m.operation='DIFFERENCE';m.solver='EXACT';m.object=cut;bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(cut,do_unlink=True)
 p=[[xx,1.836,-.190],[xx,1.836,-.225],[xx,1.96,-.225],[xx,1.96,-.32]]
 record(tube('FLOW-EXHAUST-BRANCH-%02d'%i,p,.025,.030,metal,32),'M83','Penghubung gas buang silinder %d · rongga estimasi'%i,['D01:p97'],p,.025);paths['exhaust_%d'%i]=p
# Exhaust manifold outlet connects to turbine inlet opening created by internal modeler.
p=[[-1.998,1.96,-.45],[-2.05,1.96,-.45],[-2.10,2.02,-.42],[-2.16,2.14,-.32],[-2.24,2.24,-.30],[-2.31,2.24,-.30]]
record(tube('FLOW-EXHAUST-TURBO-DUCT',p,.052,.062,metal),'M82','Saluran manifold ke turbin · bentuk estimasi',['D01:p301'],p,.052);paths['exhaust_turbo']=p
# Outlet endplate seals the manifold annulus around the smaller turbo duct.
p=[[-1.99,1.96,-.45],[-1.998,1.96,-.45]]
record(tube('FLOW-EXHAUST-OUTLET-PLATE',p,.052,.19,metal,48),'M82','Pelat ujung manifold dengan bore outlet · estimasi',['D01:p97'],p,.052);paths['exhaust_outlet_plate']=p
# End cap on far end of receiver, explicit physical closure.
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.19,depth=.008,location=B((.374,1.96,-.45)));o=bpy.context.object;o.name='FLOW-EXHAUST-END-CAP';o.rotation_euler[1]=math.pi/2;o.data.materials.append(metal);record(o,'M82','Penutup ujung manifold · estimasi',['D01:p97'])
# HT collector assembled from the engine System 1 functional reference.
sys.path.insert(0,str(S))
from ht_outlet import build as build_ht_outlet
build_ht_outlet(parts, inv, ports, paths, paint, metal, material)
# Original aggregate IDs replacing solid flow carriers.
import struct
raw=pathlib.Path(a.baseline).read_bytes();lng=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+lng]);old=[n['name'] for n in doc['nodes'] if n.get('name','').startswith(('SM_head_M48_','SM_tc_M83_','SM_tc_M82_'))]
old.extend(['SM_head_M50_14','SM_head_M50_31','SM_head_P50501-184_15','SM_head_P50501-184_32'])
for d,o in zip(inv,parts):
 bpy.context.view_layer.update();v=[o.matrix_world@x.co for x in o.data.vertices];g=[(q.x,q.z,-q.y) for q in v];d['bounds_m']={'min':[min(p[k] for p in g) for k in range(3)],'max':[max(p[k] for p in g) for k in range(3)]};d['triangle_count']=sum(len(f.vertices)-2 for f in o.data.polygons)
(O/'inventory.json').write_text(json.dumps({'parts':inv},indent=2));(O/'replacements.json').write_text(json.dumps({'replaceNodeIds':old},indent=2));(O/'ports.json').write_text(json.dumps({'ports':ports,'paths':paths,'status':'ESTIMATED_GEOMETRY'},indent=2))
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=str(O/'flow-patch.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False);bpy.ops.wm.save_as_mainfile(filepath=str(O/'flow-master.blend'))
(O/'summary.json').write_text(json.dumps({'parts':len(parts),'triangles':sum(x['triangle_count'] for x in inv),'sha256':hashlib.sha256((O/'flow-patch.glb').read_bytes()).hexdigest(),'status':'await independent geometry/routing QA'},indent=2))
