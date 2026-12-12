"""Bounded MAN TCR static casing and SaCoSone fascia detail delta.
D01 p301/383-385 exact family functional basis; TCR official 2018 brochure shape;
P20 actual family photograph for installed context (Mk3 identity unverified).
All displayed dimensions fitted to inherited rotor/port datums, NOT OEM manufacturing dimensions.
"""
import bpy,bmesh,math,json,hashlib,argparse,sys
from pathlib import Path
from mathutils import Vector, Matrix
p=argparse.ArgumentParser();p.add_argument('--baseline',required=True);p.add_argument('--internal',required=True);p.add_argument('--exterior',required=True);p.add_argument('--output',required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);O=Path(a.output);O.mkdir(parents=True,exist_ok=True)
inputs={k:{'path':str(Path(getattr(a,k)).resolve()),'sha256':hashlib.sha256(Path(getattr(a,k)).read_bytes()).hexdigest()}for k in ['baseline','internal','exterior']}
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
B=lambda v:(v[0],-v[2],v[1]);G=lambda v:(v[0],v[2],-v[1]);parts=[];inventory=[]
def material(name,color,metal,rough):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;s=m.node_tree.nodes.get('Principled BSDF');s.inputs['Base Color'].default_value=(*color,1);s.inputs['Metallic'].default_value=metal;s.inputs['Roughness'].default_value=rough;return m
steel=material('Machined steel illustrative',(.45,.48,.50),.7,.35);cast=material('Cast iron illustrative',(.14,.16,.17),.35,.65);paint=material('MAN reference green enamel (appearance estimated)',(.19,.35,.265),0,.4);rubber=material('Elastomer illustrative',(.03,.035,.04),0,.65);glass=material('MAN control display dark glass illustrative',(.008,.018,.022),.1,.16);red=material('MAN emergency stop red polymer illustrative',(.48,.015,.01),0,.38);yellow=material('MAN emergency stop yellow collar illustrative',(.63,.48,.008),0,.45)
refsT=['D01:p301 TCR14-41x functional topology','TCR-official.pdf:p1-2 manufacturer2018 brochure; family casing/cutaway, not exact41x casting','P20 real family engine photo: installed context; Mk3 unverified']
refsP=['D01:p383-385 SaCoSone control/display and hardwired operation; panel front example other sizes','P01 official Mk3 CGI supplementary mounted control fascia','P20 legacy actual family instrument panel; not used as Mk3 gauge count']
def record(o,id,asset,component,name,shell=False,basis=None,refs=None):
 o.name=id;o.data.name=id+'-mesh';o['instance_id']=id;o['group']='tc'if asset=='internal' or component in ['M81','M80','M84']else'frame';o['component']=component;o['shell']=shell;o['status']='ESTIMATED';o['basis']=basis or 'Shape source-supported; dimensions fit inherited interface and are estimated, not OEM.';o['source_refs']=refs or refsT
 parts.append((asset,o));inventory.append({'id':id,'group':o['group'],'component':component,'name':name,'shell':shell,'status':'ESTIMATED','source_refs':refs or refsT,'basis':o['basis'],'motion':'static','explosion':{'axis':[0,0,1],'offset_m':.3},'asset':asset});return o
def mesh(v,f,m):
 me=bpy.data.meshes.new('authored');me.from_pydata([B(q)for q in v],[],f);me.update();bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-8);bmesh.ops.dissolve_degenerate(bm,dist=1e-8,edges=list(bm.edges));bmesh.ops.delete(bm,geom=[e for e in bm.edges if not e.link_faces],context='EDGES');bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free();o=bpy.data.objects.new('authored',me);bpy.context.collection.objects.link(o);o.data.materials.append(m);return o
def revolve(profile,c,m,axis='z',n=48):
 v=[];f=[]
 for rad,t,*shift in profile:
  dx=shift[0]if shift else 0
  for k in range(n):
   w=2*math.pi*k/n;u=rad*math.cos(w);z=rad*math.sin(w);q=(u+dx,z,t)if axis=='z'else ((u,t,z)if axis=='y'else(t,u,z));v.append(tuple(c[j]+q[j]for j in range(3)))
 for i in range(len(profile)):
  h=(i+1)%len(profile)
  for k in range(n):f.append((i*n+k,i*n+(k+1)%n,h*n+(k+1)%n,h*n+k))
 return mesh(v,f,m)
def ring(ri,ro,lo,hi,c,m,axis='z',n=48):return revolve([(ri,lo),(ro,lo),(ro,hi),(ri,hi)],c,m,axis,n)
def cylinder(c,r,h,m,axis='z',n=24):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=B(c));o=bpy.context.object
 if axis=='z':o.rotation_euler.x=math.pi/2
 elif axis=='x':o.rotation_euler.y=math.pi/2
 o.data.materials.append(m);return o
def box(c,d,m,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=B(c));o=bpy.context.object;o.dimensions=(d[0],d[2],d[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:bevelize(o,bevel,3)
 return o
def bevelize(o,width,segments=3):
 bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Estimated cast edge radius','BEVEL');m.width=width;m.segments=segments;m.limit_method='ANGLE';m.angle_limit=.52;bpy.ops.object.modifier_apply(modifier=m.name)
def topology(o,stage):
 bm=bmesh.new();bm.from_mesh(o.data);print('TOPO',stage,len(bm.verts),sum(not e.is_manifold for e in bm.edges));bm.free()
def boolean(o,c,op='DIFFERENCE'):
 center=sum((v.co for v in o.data.vertices),Vector())/len(o.data.vertices);o.data.transform(Matrix.Translation(-center));o.matrix_world=o.matrix_world@Matrix.Translation(center)
 bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Real mating aperture'if op=='DIFFERENCE'else'Joined casting neck','BOOLEAN');m.operation=op;m.solver='EXACT';m.object=c;bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(c,do_unlink=True);topology(o,op)
def bore(o,c,r,h,axis='z',n=40):boolean(o,cylinder(c,r,h,steel,axis,n))
def join(objs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();return objs[0]
# Turbine casing: rounded admission chamber, neck opening at unchanged X-facing port.
c=(-2.46,2.24,0)
turbine=revolve([(.0,-.37),(.149,-.37),(.154,-.365,-.005),(.166,-.345,-.017),(.17,-.315,-.021),(.166,-.282,-.017),(.145,-.255,-.005),(.080,-.235),(.080,-.23),(.0,-.23)],c,cast)
neck=cylinder((-2.355,2.24,-.30),.068,.09,cast,'x',48);boolean(turbine,neck,'UNION');boolean(turbine,revolve([(.0,-.371),(.137,-.371),(.137,-.285),(.09,-.26),(.025,-.245),(.025,-.229),(.0,-.229)],c,steel));bore(turbine,(-2.35,2.24,-.30),.055,.16,'x')
record(turbine,'INT-TURBO-HOUSING-TURBINE','internal','M80','Rumah masuk gas turbin · coran berongga',True,basis='Rounded chamber and admission neck follow TCR family topology; exact volute dimensions estimated. Rotor axis and turbine port(-2.31,2.24,-.30),R.055 unchanged.')
# Bearing casing has a waisted barrel, machined end lands and a through shaft bore.
bearing=revolve([(.025,-.23),(.080,-.23),(.080,-.222),(.077,-.218),(.065,-.209),(.060,-.198),(.060,-.162),(.065,-.151),(.077,-.142),(.080,-.138),(.080,-.13),(.025,-.13)],c,cast)
record(bearing,'INT-TURBO-HOUSING-BEARING','internal','M80','Rumah bantalan turbo · barrel dan dudukan',True)
# Compressor outer contour, enlarged inner recess around retained diffuser; one discharge only.
compressor=revolve([(.0,-.13),(.085,-.13),(.093,-.124),(.14,-.115),(.173,-.095),(.18,-.07),(.177,-.045),(.166,-.026),(.175,-.018),(.175,-.01),(.0,-.01)],c,steel)
# Elliptical cast neck clears the adjacent bellmouth while preserving circular downstream port.
def necksolid(rows):
 v=[];f=[];n=48
 for y,rx,rz in rows:
  v.extend([(-2.46+rx*math.cos(math.tau*k/n),y,-.07+rz*math.sin(math.tau*k/n))for k in range(n)])
 for j in range(len(rows)-1):
  for k in range(n):f.append((j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k))
 f.append(tuple(range(n-1,-1,-1)));f.append(tuple((len(rows)-1)*n+k for k in range(n)));return mesh(v,f,steel)
boolean(compressor,necksolid([(2.06,.070,.070),(2.062,.070,.057),(2.145,.070,.057)]),'UNION')
boolean(compressor,revolve([(.0,-.131),(.025,-.131),(.028,-.117),(.14,-.088),(.162,-.071),(.162,-.054),(.13,-.050),(.13,-.009),(.0,-.009)],c,steel))
boolean(compressor,necksolid([(2.059,.061,.061),(2.064,.061,.051),(2.175,.061,.051)]))
record(compressor,'INT-TURBO-HOUSING-COMPRESSOR','internal','M80','Rumah kompresor turbo · keluaran tunggal',True,basis='TCR rounded compressor chamber plus one discharge neck. Retained M138 diffuser gets radial clearance; single outletY2.060,R.061 unchanged. Internal air passage remains an educational estimate, not CFD geometry.')
# Intake bell-mouth changes the flat ring to a radiused approach while retaining axial datums.
throat=revolve([(.13,-.01),(.175,-.01),(.178,-.006),(.178,.009),(.175,.02),(.145,.02),(.14,.015),(.134,.006),(.13,0)],c,steel)
record(throat,'INT-TURBO-INTAKE-THROAT','internal','M84','Bell-mouth masuk kompresor',True)
# Radial intake silencer, not an open axial viewing hole. Open louver sectors feed retained filter.
# Boundary of occupied polar cells: no overlapping coplanar ring/rib solids.
angles=[];rib=[]
for j in range(12):
 a=math.tau*j/12;angles.extend([a-.035,a+.035]+[a+.035+(math.tau/12-.070)*k/5 for k in range(1,5)]);rib.extend([True,False,False,False,False,False])
N=len(angles);rr=[.132,.175,.20];zz=[.02,.025,.04,.16,.18];verts=[]
for z in zz:
 for r in rr:
  verts.extend([(-2.46+r*math.cos(t),2.24+r*math.sin(t),z)for t in angles])
vi=lambda k,r,z:(z*3+r)*N+(k%N)
def filled(k,r,z):
 if not(0<=r<2 and 0<=z<4):return False
 return z==0 or (r==1 and (z!=2 or rib[k%N]))
faces=[]
for z in range(4):
 for r in range(2):
  for k in range(N):
   if not filled(k,r,z):continue
   a,b,c,d=vi(k,r,z),vi(k+1,r,z),vi(k+1,r+1,z),vi(k,r+1,z);e,f,g,h=vi(k,r,z+1),vi(k+1,r,z+1),vi(k+1,r+1,z+1),vi(k,r+1,z+1)
   if not filled(k,r,z-1):faces.append((a,d,c,b))
   if not filled(k,r,z+1):faces.append((e,f,g,h))
   if not filled(k,r-1,z):faces.append((a,b,f,e))
   if not filled(k,r+1,z):faces.append((d,h,g,c))
   if not filled(k-1,r,z):faces.append((a,e,h,d))
   if not filled(k+1,r,z):faces.append((b,c,g,f))
silencer=mesh(verts,faces,steel)
silencer.data.transform(Matrix.Translation(-Vector(B((-2.46,2.24,0)))));silencer.location=Vector(B((-2.46,2.24,0)))
for j in range(8):
 t=math.tau*(j+.5)/8;bore(silencer,(-2.46+.19*math.cos(t),2.24+.19*math.sin(t),.177),.0032,.025,'z',16)
record(silencer,'INT-TURBO-SILENCER-SHELL','internal','M84','Rumah silencer dengan inlet radial',True,basis='Manufacturer TCR photo/cutaway supports closed front and radial silencer intake. Twelve open display sectors and wall dimensions estimated to retained filter envelope; not OEM louver count.')
c=(-2.46,2.24,0)
# Dished removable cover: separate selectable physical cap, with real fixing bores.
cap=revolve([(.0,.18),(.18,.18),(.20,.18),(.20,.188),(.18,.188),(.15,.192),(.08,.196),(.0,.197)],c,steel)
for j in range(8):
 t=math.tau*(j+.5)/8;bore(cap,(-2.46+.19*math.cos(t),2.24+.19*math.sin(t),.185),.0032,.025,'z',16)
record(cap,'EXT_MAN_TURBO_SILENCER_CAP','internal','M84','Tutup muka silencer turbo',True,basis='Closed circular front cover observed in official TCR product photograph. Dish, eight fasteners and dimensions estimated; separate cap permits inspection without permanent rotor exposure.')
for j in range(8):
 t=math.tau*(j+.5)/8;x=-2.46+.19*math.cos(t);y=2.24+.19*math.sin(t);stem=cylinder((x,y,.182),.003,.012,steel,n=12);head=cylinder((x,y,.191),.0055,.006,steel,n=6);o=join([stem,head]);bevelize(o,.0005,2);record(o,f'EXT_MAN_TURBO_CAP_BOLT_{j+1:02d}','internal','M84',f'Baut tutup silencer {j+1}',False)
# Replace only this exterior duct. Keep endpoints and lumen radius; visible mating flanges and cast radii.
duct=revolve([(.061,1.73),(.091,1.73),(.095,1.734),(.095,1.741),(.091,1.745),(.076,1.745),(.070,1.751),(.070,2.039),(.076,2.045),(.087,2.045),(.09,2.048),(.09,2.06),(.061,2.06)],(-2.46,0,-.07),paint,'y')
record(duct,'EXT_MAN_AIRCOOLER_DUCT','exterior','M81','Saluran discharge turbo ke air cooler · flens nyata',True,basis='Single compressor discharge to cooler documentedD01p301/p290; old centreline/endpoints/r.061 lumen retained. Rounded flange profile estimated.')
# Discharge seal: legacy off-seat O-ring excluded; fitted groove at the unchanged Y2.06 interface.
def seal_torus(minor):
 v=[];f=[];N=64;M=16
 for j in range(N):
  t=math.tau*j/N
  for k in range(M):
   u=math.tau*k/M;r=.065+minor*math.cos(u);v.append((-2.46+r*math.cos(t),2.059+minor*math.sin(u),-.07+r*math.sin(t)))
 for j in range(N):
  for k in range(M):f.append((j*M+k,((j+1)%N)*M+k,((j+1)%N)*M+(k+1)%M,j*M+(k+1)%M))
 return mesh(v,f,rubber)
boolean(compressor,ring(.06375,.06625,2.05775,2.06025,(-2.46,0,-.07),steel,'y',64));boolean(duct,ring(.06375,.06625,2.05775,2.06025,(-2.46,0,-.07),steel,'y',64))
record(seal_torus(.0012),'EXT_MAN_TURBO_DISCHARGE_SEAL','internal','M80','O-ring sambungan discharge turbo',False,basis='Replacement for mis-seated legacy SM_tc_P51202-110_11. Circular seal at retained discharge interface Y2.06, seated in real mating grooves; radius65mm, section1.2mm and rectangular groove2.5mm wide/deep are interface estimates, not OEM. No change to port bore radius61mm.')
# SaCoSone fascia. Larger source-supported functional arrangement, not a fake pressure gauge bank.
housing=box((.36,2.19,.44),(.28,.40,.06),steel,.006);boolean(housing,box((.36,2.19,.446),(.272,.392,.064),steel,.003));record(housing,'EXT_MAN_CONTROL_HOUSING','exterior','M19','Rumah unit kontrol lokal',True,refs=refsP,basis='D01 p383-385 control unit; dimensions280×400×60mm fitted estimate, not OEM panel drawing.')
# Peripheral gasket ring between cabinet and door, no overlapping solid slabs.
gasket=box((.36,2.19,.4705),(.276,.396,.001),rubber,.002);boolean(gasket,box((.36,2.19,.4705),(.266,.386,.004),steel,.002));record(gasket,'EXT_MAN_CONTROL_GASKET','exterior','M19','Gasket pintu panel',False,refs=refsP)
door=box((.36,2.19,.473),(.28,.40,.004),steel,.001)
boolean(door,box((.36,2.255,.473),(.215,.135,.02),steel,.007))
for x,r in [(.295,.012),(.355,.012),(.425,.018)]:bore(door,(x,2.075,.473),r,.02,'z',24)
record(door,'EXT_MAN_CONTROL_DOOR','exterior','M19','Pintu fasia unit kontrol',True,refs=refsP,basis='D01 control front schematic: display above two hardwired switches and emergency stop. Arrangement transferred as estimated family layout; not an exact Mk3 serial panel.')
bezel=box((.36,2.255,.480),(.225,.145,.01),rubber,.007);boolean(bezel,box((.36,2.255,.481),(.205,.125,.016),steel,.004));record(bezel,'EXT_MAN_CONTROL_DISPLAY_BEZEL','exterior','M19','Bingkai display kontrol',False,refs=refsP)
display=box((.36,2.255,.482),(.198,.118,.002),glass,.0005);record(display,'EXT_MAN_CONTROL_DISPLAY','exterior','M19','Display kontrol · nilai mengikuti simulasi',False,refs=refsP,basis='D01 display module is documented. Dark stopped screen has no fabricated readings; runtime may bind existing engine phase/rpm only.')
for i,x in enumerate([.295,.355],1):
 o=ring(.0063,.016,.475,.480,(x,2.075,0),rubber,n=32);record(o,f'EXT_MAN_CONTROL_SELECTOR_BEZEL_{i}','exterior','M19',f'Dudukan sakelar kontrol {i}',False,refs=refsP)
 o=cylinder((x,2.075,.481),.006,.012,steel,n=16);record(o,f'EXT_MAN_CONTROL_SELECTOR_SHAFT_{i}','exterior','M19',f'Poros sakelar kontrol {i}',False,refs=refsP)
 o=cylinder((x,2.075,.490),.010,.008,rubber,n=32);boolean(o,box((x,2.075,.492),(.007,.032,.008),rubber,.002),'UNION');bore(o,(x,2.075,.4865),.0063,.004,'z',24);record(o,f'EXT_MAN_CONTROL_SELECTOR_HANDLE_{i}','exterior','M19',f'Pegangan sakelar kontrol {i}',False,refs=refsP,basis='Two hardwired switches supported D01 p384 example. Exact switch mapping unverified; no functional labels invented.')
collar=ring(.0094,.024,.475,.479,(.425,2.075,0),yellow,n=40);record(collar,'EXT_MAN_CONTROL_ESTOP_COLLAR','exterior','M19','Cincin tombol stop darurat',False,refs=refsP)
shaft=cylinder((.425,2.075,.485),.009,.020,rubber,n=24);record(shaft,'EXT_MAN_CONTROL_ESTOP_SHAFT','exterior','M19','Batang tombol stop darurat',False,refs=refsP)
button=revolve([(.0,.491),(.014,.491),(.022,.495),(.024,.499),(.024,.503),(.021,.507),(.0,.508)],(.425,2.075,0),red,n=40);bore(button,(.425,2.075,.493),.0094,.006,'z',32);record(button,'EXT_MAN_CONTROL_ESTOP','exterior','M19','Tombol stop darurat',False,refs=refsP)
# Mechanical mounting uses retained M19 position, keeps cabinet clear of head/rail.
post=box((.42,1.585,.501),(.14,.030,.022),steel,.002);boolean(post,cylinder((.48,1.785,.51),.012,.39,steel,'y',24),'UNION');boolean(post,box((.48,1.980,.475),(.024,.020,.094),steel,.002),'UNION');record(post,'EXT_MAN_CONTROL_SUPPORT','exterior','M19','Tiang dudukan panel kontrol',False,refs=refsP)
for i,y in enumerate([2.08,2.30],1):
 o=box((.212,y,.467),(.016,.045,.020),steel,.003);record(o,f'EXT_MAN_CONTROL_HINGE_{i}','exterior','M19',f'Engsel pintu panel {i}',False,refs=refsP)
# Export delta assets. Preserve IDs; integration splices only these named nodes and adds new inventory.
audit=[]
for asset,o in parts:
 if o.name.startswith('INT-TURBO-') or o.name=='EXT_MAN_AIRCOOLER_DUCT':
  o.data.transform(o.matrix_world);o.matrix_world=Matrix.Identity(4)
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6);bmesh.ops.dissolve_degenerate(bm,dist=1e-9,edges=list(bm.edges));bmesh.ops.delete(bm,geom=[e for e in bm.edges if not e.link_faces],context='EDGES');bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);audit.append({'id':o.name,'nonmanifold_edges':sum(not e.is_manifold for e in bm.edges),'signed_volume_m3':bm.calc_volume(signed=True)*abs(o.matrix_world.determinant())});bm.free()
 for f in o.data.polygons:f.use_smooth=True
 o.data.set_sharp_from_angle(angle=.65);o.data.calc_loop_triangles();v=[G(o.matrix_world@p.co)for p in o.data.vertices];item=next(p for p in inventory if p['id']==o.name);item['triangles']=len(o.data.loop_triangles);item['bounds_gltf']=[[min(q[k]for q in v)for k in range(3)],[max(q[k]for q in v)for k in range(3)]]
for asset in ['internal','exterior']:
 bpy.ops.object.select_all(action='DESELECT')
 for aa,o in parts:o.select_set(aa==asset)
 bpy.ops.export_scene.gltf(filepath=str(O/f'{asset}-delta.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True)
json.dump({'parts':inventory},open(O/'inventory.json','w'),indent=2);json.dump({'input':inputs,'replace_existing_internal':[o.name for asset,o in parts if asset=='internal' and o.name.startswith('INT-')],'replace_existing_exterior':['EXT_MAN_AIRCOOLER_DUCT'],'replace_baseline':['SM_frame_M19_12','SM_tc_P51202-110_11'],'new_nodes':[o.name for asset,o in parts if not o.name.startswith('INT-') and o.name!='EXT_MAN_AIRCOOLER_DUCT'],'ports_unchanged':['PORT_TURBINE_IN','PORT_AIRCOOLER_AIR_IN'],'rotor_axis_unchanged':[-2.46,2.24,'Z'],'source_files':['D01-project-guide.pdf:p301,383-385','TCR-official.pdf:p1-2','P20.jpg','P01.jpg supplementary'],'limitations':['Exact TCR14-41x casting and panel dimensions unknown; this is fitted educational geometry','No fictitious OEM readings, rotor speed, or pressure values','Louver/bolt counts and cabinet layout estimated from family documentation']},open(O/'delta-contract.json','w'),indent=2);json.dump({'parts':audit},open(O/'geometry-audit.json','w'),indent=2)
bpy.ops.wm.save_as_mainfile(filepath=str(O/'details-master.blend'));print('DETAIL_COMPLETE',len(parts),sum(i['triangles']for i in inventory),[x for x in audit if x['nonmanifold_edges'] or x['signed_volume_m3']<=0])
