"""MAN exterior patch. Coordinates are authored in glTF Y-up metres, converted for Blender.
All dimensions without D01 dimension annotations are illustrative estimates, not OEM metrology.
Source model remains untouched. Run blender --background --python thisfile.py.
"""
import bpy, bmesh, math,json,os,hashlib,sys,argparse
from mathutils import Vector, Matrix
from pathlib import Path
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--baseline', '--base', dest='base', required=True)
parser.add_argument('--output', required=True)
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=Path(args.output).resolve(); BASE=Path(args.base).resolve()
OUT.mkdir(parents=True,exist_ok=True)
if not BASE.is_file():raise FileNotFoundError(f'Baseline missing: {BASE}; use --baseline')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(BASE))
base=list(bpy.context.scene.objects); patch=[]; parts=[]
REPLACE=['SM_frame_M12_4','SM_frame_M12_13','SM_frame_M14_8','SM_frame_M14_17','SM_head_M45_7','SM_head_M45_24','SM_head_M46_10','SM_head_M46_27','SM_head_P50510-075_9','SM_head_P50510-075_26','SM_head_M47_11','SM_head_M47_28','SM_fuel_M78_18','SM_fuel_M78_55','SM_tc_M81_12','SM_front_M93_3']
assert all(bpy.data.objects.get(n) for n in REPLACE),[n for n in REPLACE if not bpy.data.objects.get(n)]
def cv(p):return (p[0],-p[2],p[1])
def mat(name,c,metal=0,rough=.4):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
paint=mat('MAN reference green enamel (appearance estimated)',(.19,.35,.265),.08,.32)
steel=mat('Machined steel',(.45,.49,.51),.7,.3);alum=mat('Satin insulation sheet',(.53,.56,.57),.58,.42);dark=mat('Gasket elastomer',(.024,.03,.028),0,.7)
refs=['P01: official Mk3 promotional illustration (not photograph)','P20: family side photo; exact Mk3 unverified']
def reg(ob,id,group,component,name,shell=True,source=None,basis=None):
 ob.name=id;ob['instance_id']=id;ob['group']=group;ob['component']=component;ob['shell']=shell;ob['status']='ESTIMATED_GEOMETRY';ob['source_refs']=source or refs;ob['basis']=basis or 'Visible profile from source; dimensions fitted to existing datum. Not OEM dimensions.'
 patch.append(ob);parts.append(dict(id=id,group=group,component=component,name=name,shell=shell,status='ESTIMATED_GEOMETRY',source_refs=source or refs,basis=ob['basis'],motion='static'));return ob

def mesh(id,verts,faces,m,group,comp,label,shell=True,source=None,basis=None):
 me=bpy.data.meshes.new(id);me.from_pydata([cv(v) for v in verts],[],faces);me.update();bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free();ob=bpy.data.objects.new(id,me);bpy.context.collection.objects.link(ob);ob.data.materials.append(m);return reg(ob,id,group,comp,label,shell,source,basis)
def box(id,c,d,m,group,comp,label,bevel=0,shell=True,source=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=cv(c));ob=bpy.context.object;ob.dimensions=(d[0],d[2],d[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);ob.data.materials.append(m)
 if bevel:
  mod=ob.modifiers.new('cast edge allowance estimated','BEVEL');mod.width=bevel;mod.segments=3;bpy.context.view_layer.objects.active=ob;bpy.ops.object.modifier_apply(modifier=mod.name)
  mod=ob.modifiers.new('weighted surface normals','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=mod.name)
 return reg(ob,id,group,comp,label,shell,source)
def cyl(id,c,r,dep,m,group,comp,label,axis='y',n=24,shell=False):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=dep,location=cv(c));ob=bpy.context.object
 if axis=='z':ob.rotation_euler[0]=math.pi/2
 if axis=='x':ob.rotation_euler[1]=math.pi/2
 ob.data.materials.append(m)
 for p in ob.data.polygons:p.use_smooth=len(p.vertices)==4
 return reg(ob,id,group,comp,label,shell)
def roundloop(w,d,r,n=4):
 pts=[]
 for x,z,a in [(w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)]:
  for i in range(n+1):
   t=math.radians(a+i*90/n);pts.append((x+r*math.cos(t),z+r*math.sin(t)))
 return pts
# Ring shell can be removed to reveal internals; wall thickness is illustrative.
def shell_loft(id,cx,cz,levels,m,group,comp,label,thick=.008,cap=False):
 vs=[]; fs=[]; nn=20
 for h,w,d,r in levels:
  vs += [(cx+x,h,cz+z) for x,z in roundloop(w,d,r)]
 for li,(h,w,d,r) in enumerate(levels):
  if cap and li==len(levels)-1:h-=thick
  vs += [(cx+x,h,cz+z) for x,z in roundloop(w-2*thick,d-2*thick,max(.002,r-thick))]
 L=len(levels)
 for inner in [0,1]:
  off=inner*L*nn
  for j in range(L-1):
   for k in range(nn):
    f=(off+j*nn+k,off+j*nn+(k+1)%nn,off+(j+1)*nn+(k+1)%nn,off+(j+1)*nn+k);fs.append(f[::-1] if inner else f)
 for j in ([0] if cap else [0,L-1]):
  for k in range(nn):fs.append((j*nn+k,j*nn+(k+1)%nn,L*nn+j*nn+(k+1)%nn,L*nn+j*nn+k))
 if cap:fs.append(tuple((L-1)*nn+k for k in range(nn)));fs.append(tuple(L*nn+(L-1)*nn+k for k in reversed(range(nn))))
 ob=mesh(id,vs,fs,m,group,comp,label)
 return ob
xs=[-1.615,-1.245,-.875,-.505,-.135,.235]
# Lower crankcase service doors: recessed face, perimeter flange, relief bore.
for i,x in enumerate(xs,1):
 vs=[];fs=[]
 # rect loops in x/y with chamfered corners; front flange stays clear of retained relief valve
 for w,h,z in [(.334,.414,.49),(.334,.414,.514),(.280,.359,.514),(.254,.329,.501)]:
  vs += [(x+u,.83+v,z) for u,v in roundloop(w,h,.012)]
 for l in range(3):
  for k in range(20):fs.append((l*20+k,l*20+(k+1)%20,(l+1)*20+(k+1)%20,(l+1)*20+k))
 fs += [tuple(range(19,-1,-1)),tuple(range(60,80))]
 ob=mesh(f'EXT_MAN_DOOR_C{i}',vs,fs,paint,'frame','M12',f'Crankcase service door C{i}; recessed casting')
 # actual bore for existing relief assembly; ring retained from base.
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.035,depth=.12,location=cv((x,.83,.51)));cut=bpy.context.object;cut.rotation_euler[0]=math.pi/2;bpy.context.view_layer.objects.active=ob;mod=ob.modifiers.new('relief seat opening','BOOLEAN');mod.object=cut;mod.operation='DIFFERENCE';bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
 for j,(dx,dy) in enumerate([(-.147,-.184),(.147,-.184),(-.147,.184),(.147,.184)],1):
  cyl(f'EXT_MAN_DOOR_BOLT_C{i}_{j}',(x+dx,.83+dy,.521),.009,.014,steel,'frame','M14',f'Crankcase door corner bolt C{i}.{j}',axis='z',n=6,shell=False)
 # seal seam follows perimeter; no false OEM gasket section claim
 vs=[];fs=[]
 for w,h,z in [(.332,.412,.489),(.322,.402,.489),(.332,.412,.492),(.322,.402,.492)]:vs +=[(x+u,.83+v,z) for u,v in roundloop(w,h,.012)]
 for k in range(20):
  q=(k+1)%20
  fs.extend([(k,q,20+q,20+k),(40+k,60+k,60+q,40+q),(k,40+k,40+q,q),(20+k,20+q,60+q,60+k)])
 mesh(f'EXT_MAN_DOOR_GASKET_C{i}',vs,fs,dark,'frame','M12',f'Door perimeter seal C{i}',False,basis='Illustrative seal section; perimeter follows door, no OEM gasket dimension available.')
 # coaming and removable top, original clear envelope retained.
 shell_loft(f'EXT_MAN_ROCKER_COAMING_C{i}',x,.125,[(1.99,.212,.522,.025),(2.035,.214,.520,.025),(2.09,.287,.505,.035),(2.18,.287,.505,.035)],alum,'head','M45',f'Hollow rocker coaming C{i}')
 shell_loft(f'EXT_MAN_ROCKER_COVER_C{i}',x,.125,[(2.18,.310,.528,.028),(2.20,.310,.528,.028),(2.267,.279,.497,.035),(2.28,.251,.469,.04)],paint,'head','M46',f'Removable profiled rocker cover C{i}',cap=True)
 shell_loft(f'EXT_MAN_ROCKER_SEAL_C{i}',x,.125,[(2.178,.309,.527,.028),(2.183,.309,.527,.028)],dark,'head','P50510-075',f'Rocker cover perimeter seal C{i}',thick=.004)
 # central retaining screw and broad washer, observed P01, precise size unverified
 cyl(f'EXT_MAN_ROCKER_WASHER_C{i}',(x,2.284,.125),.025,.006,steel,'head','M47',f'Top cover washer C{i}',shell=True)
 cyl(f'EXT_MAN_ROCKER_FASTENER_C{i}',(x,2.299,.125),.012,.024,steel,'head','M47',f'Top cover fastener C{i}',n=6,shell=True)
 # Curved sheet enclosure spans injection compartment. Closed sheet not solid cube.
 profile=[(1.39,.435),(1.415,.465),(1.70,.465)]+[(1.70+.29*math.sin(k*math.pi/24),.465-.145*(1-math.cos(k*math.pi/24))) for k in range(1,13)]
 vs=[];fs=[]
 for edge in [-.184,.184]:
  for y,z in profile:vs.append((x+edge,y,z))
 for edge in [-.184,.184]:
  for y,z in profile:vs.append((x+edge,y,z-.004))
 N=len(profile)
 for j in range(N-1):fs.extend([(j,j+1,N+j+1,N+j),(2*N+j,3*N+j,3*N+j+1,2*N+j+1)])
 for s in [0,N]:
  for j in range(N-1):fs.append((s+j,s+2*N+j,s+2*N+j+1,s+j+1))
 fs.extend([(0,N,3*N,2*N),(N-1,3*N-1,4*N-1,2*N-1)])
 mesh(f'EXT_MAN_INJECTION_PANEL_C{i}',vs,fs,alum,'fuel','M78',f'Removable curved injection enclosure C{i}',source=refs+['D01 p112: fully enclosed injection equipment'],basis='P01 shows six panels. Curvature and thickness estimated to datum; full enclosure backed by D01. Shell hides for internal review.')
 # Four clamping star knobs, seen along seams of official illustration.
 for j,(dx,y,z) in enumerate([(-.151,1.425,.48),(.151,1.425,.48),(-.151,1.935,.39),(.151,1.935,.39)],1):
  vs=[];fs=[];N=30
  for zz in [z-.007,z+.007]:
   for k in range(N):
    t=2*math.pi*k/N;r=.022 if k%6 in [0,1,5] else .014;vs.append((x+dx+r*math.cos(t),y+r*math.sin(t),zz))
  for k in range(N):fs.append((k,(k+1)%N,N+(k+1)%N,N+k))
  fs.extend([tuple(reversed(range(N))),tuple(range(N,2*N))]);mesh(f'EXT_MAN_PANEL_CLAMP_C{i}_{j}',vs,fs,steel,'fuel','M78',f'Enclosure clamp C{i}.{j}',True)
# end closures make the injection equipment compartment closed in normal view
for n,x in [('FRONT',-1.799),('REAR',.419)]:
 vs=[(x,1.39,.215)]+[(x,y,z-.002) for y,z in profile]+[(x,1.99,.215)]
 ob=mesh('EXT_MAN_INJECTION_END_'+n,vs,[tuple(range(len(vs)))],alum,'fuel','M78','Injection enclosure end closure '+n)
 mod=ob.modifiers.new('sheet thickness estimated','SOLIDIFY');mod.thickness=.004;bpy.context.view_layer.objects.active=ob;bpy.ops.object.modifier_apply(modifier=mod.name)
box('EXT_MAN_INJECTION_FLOOR',(-.69,1.393,.324),(2.224,.006,.224),alum,'fuel','M78','Injection compartment lower catch tray',.001,source=['D01 p112: enclosed compartment and drain; exact tray shape unknown'])
# Horizontal frame-to-sump joint surfaces, external seam is visible in P01/P20.
for z,side in [(.524,'SERVICE'),(-.524,'EXHAUST')]:
 box('EXT_MAN_SUMP_FLANGE_'+side,(-.71,.565,z),(2.45,.018,.045),paint,'frame','M10','Sump joint flange '+side,.003)
 box('EXT_MAN_SUMP_SEAM_'+side,(-.71,.555,z),(2.43,.003,.043),dark,'frame','M10','Sump joint seam '+side,0,False)
# M81: hollow heat exchanger casing with removable end covers. Keep original duct axis and envelope.
rc=['D01 p290: compact tube cooler + outlet mist catcher','legacy M81 envelope; not OEM dimensions']
for name,c,d in [('TOP',(-2.66,1.721,-.08),(.62,.018,.62)),('BOTTOM',(-2.66,1.199,-.08),(.62,.018,.62)),('SERVICE',(-2.66,1.46,.221),(.62,.504,.018)),('EXHAUST',(-2.66,1.46,-.381),(.62,.504,.018))]:
 box('EXT_MAN_AIRCOOLER_'+name,c,d,paint,'tc','M81','Charge air cooler case '+name,.007,True,rc)
for n,x in [('FRONT',-2.965),('REAR',-2.355)]:
 box('EXT_MAN_AIRCOOLER_END_'+n,(x,1.46,-.08),(.026,.54,.62),paint,'tc','M81','Removable tube cooler end cover '+n,.015,True,rc)
 # perimeter lips; no nozzle invented
 for j,(y,z) in enumerate([(1.237,-.335),(1.237,.175),(1.683,-.335),(1.683,.175)]):cyl('EXT_MAN_AIRCOOLER_BOLT_'+n+str(j),(x+(-.018 if n=='FRONT' else .018),y,z),.01,.012,steel,'tc','M81','Illustrative end-cover fastener '+n+str(j),axis='x',n=6,shell=True)
# Retain original compressor-to-cooler inlet duct shape; hollow bore.
N=32;vs=[];fs=[]
for r,y in [(.07,1.73),(.07,2.06),(.061,1.73),(.061,2.06)]:
 vs += [(-2.46+r*math.cos(2*math.pi*k/N),y,-.07+r*math.sin(2*math.pi*k/N)) for k in range(N)]
for k in range(N):
 q=(k+1)%N;fs.extend([(k,q,N+q,N+k),(2*N+k,3*N+k,3*N+q,2*N+q),(k,2*N+k,2*N+q,q),(N+k,N+q,3*N+q,3*N+k)])
mesh('EXT_MAN_AIRCOOLER_DUCT',vs,fs,paint,'tc','M81','Hollow compressor discharge duct',True,rc)
# M93 plate cooler outer pressure plates only. Internal specialist supplies plate pack.
ro=['D01 p255-256: stainless steel plate oil cooler (System2 evidence transferred to System1)','legacy M93 envelope; fastener size/layout illustrative']
for name,z in [('SERVICE',-.14),('EXHAUST',-.42)]:
 box('EXT_MAN_OILCOOLER_PLATE_'+name,(-2.54,.82,z),(.38,.46,.02),paint,'front','M93','Oil cooler clamping plate '+name,.012,True,ro)
for j,(x,y) in enumerate([(-2.70,.62),(-2.38,.62),(-2.70,1.02),(-2.38,1.02)],1):
 cyl('EXT_MAN_OILCOOLER_TIE_'+str(j),(x,y,-.28),.006,.31,steel,'front','M93','Illustrative oil cooler tie rod '+str(j),axis='z',shell=False)
 cyl('EXT_MAN_OILCOOLER_NUT_'+str(j),(x,y,-.119),.011,.012,steel,'front','M93','Oil cooler cover nut '+str(j),axis='z',n=6,shell=True)
# Open real cooler inlet through top sheet, retaining existing duct datum.
ob=bpy.data.objects['EXT_MAN_AIRCOOLER_TOP']
bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.061,depth=.08,location=cv((-2.46,1.721,-.07)))
cut=bpy.context.object;bpy.context.view_layer.objects.active=ob
mod=ob.modifiers.new('actual inlet opening','BOOLEAN');mod.object=cut;mod.operation='DIFFERENCE'
bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
# Functional openings: explicit illustrative teaching ports coordinated with internal and flow specialists.
def bore(target,c,r,depth,axis):
 ob=bpy.data.objects[target];bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth,location=cv(c));cut=bpy.context.object
 if axis=='z':cut.rotation_euler[0]=math.pi/2
 if axis=='x':cut.rotation_euler[1]=math.pi/2
 bpy.context.view_layer.objects.active=ob;mod=ob.modifiers.new('functional through-port','BOOLEAN');mod.object=cut;mod.operation='DIFFERENCE';bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
def port_stub(id,c,lo,hi,r,axis,group,component,label):
 vs=[];fs=[];N=32
 for rr,a in [(r+.007,lo),(r+.007,hi),(r,lo),(r,hi)]:
  for k in range(N):
   t=2*math.pi*k/N;u,v=rr*math.cos(t),rr*math.sin(t)
   vs.append((a,c[1]+u,c[2]+v) if axis=='x' else (c[0]+u,c[1]+v,a))
 for k in range(N):
  q=(k+1)%N;fs.extend([(k,q,N+q,N+k),(2*N+k,3*N+k,3*N+q,2*N+q),(k,2*N+k,2*N+q,q),(N+k,N+q,3*N+q,3*N+k)])
 return mesh(id,vs,fs,paint,group,component,label,True,['D01 p255-256 or p290 functional exchanger topology; port dimensions and location ILLUSTRATIVE'],basis='Teaching port explicitly coordinated with tube/plate cores and flow carriers; OEM nozzle positions unknown.')
def drop_parts(ids):
 global patch,parts
 patch=[o for o in patch if o.name not in ids];parts=[p for p in parts if p['id'] not in ids]
 for id in ids:bpy.data.objects.remove(bpy.data.objects[id],do_unlink=True)
def rectangular_shell_x(id,x0,x1,cy,cz,h,d,t,r,group,component,label):
 vs=[];fs=[];N=20
 for x,hh,dd,rr in [(x0,h,d,r),(x1,h,d,r),(x0,h-2*t,d-2*t,max(.003,r-t)),(x1,h-2*t,d-2*t,max(.003,r-t))]:
  vs.extend((x,cy+u,cz+v)for u,v in roundloop(hh,dd,rr))
 for k in range(N):
  q=(k+1)%N;fs.extend([(k,q,N+q,N+k),(2*N+k,3*N+k,3*N+q,2*N+q),(k,2*N+k,2*N+q,q),(N+k,N+q,3*N+q,3*N+k)])
 return mesh(id,vs,fs,paint,group,component,label,True,['D01 functional charge-air path; legacy envelope; casing profile and wall thickness estimated'],basis='Real closed-wall hollow casing, not solid proxy. Removable end covers and functional ports are separate.')
drop_parts(['EXT_MAN_AIRCOOLER_'+n for n in ['TOP','BOTTOM','SERVICE','EXHAUST']])
rectangular_shell_x('EXT_MAN_AIRCOOLER_BODY',-2.97,-2.35,1.46,-.08,.54,.62,.018,.02,'tc','M81','Hollow charge air cooler body')
bore('EXT_MAN_AIRCOOLER_BODY',(-2.46,1.721,-.07),.061,.10,'y')
for side,z,lo,hi in [('SERVICE',.221,.212,.255),('EXHAUST',-.381,-.415,-.372)]:
 bore('EXT_MAN_AIRCOOLER_BODY',(-2.66,1.46,z),.025,.1,'z')
 port_stub('EXT_MAN_AIRCOOLER_WATER_'+side,(-2.66,1.46,z),lo,hi,.025,'z','tc','M81','Open water header port '+side)
for i,(x,y) in enumerate([(-2.65,.70),(-2.65,.94),(-2.44,.70),(-2.44,.94)],1):
 bore('EXT_MAN_OILCOOLER_PLATE_SERVICE',(x,y,-.14),.014,.08,'z')
 port_stub('EXT_MAN_OILCOOLER_PORT_'+str(i),(x,y,-.14),-.15,-.10,.014,'z','front','M93','Oil cooler service manifold port '+str(i))
bore('EXT_MAN_AIRCOOLER_END_REAR',(-2.355,1.46,-.08),.085,.1,'x')
port_stub('EXT_MAN_AIRCOOLER_AIR_OUTLET',(-2.355,1.46,-.08),-2.368,-2.32,.085,'x','tc','M81','Open charge-air discharge connection')
# Common charge-air receiver: six walls and real inlet/outlet openings replace old solid box.
REPLACE.append('SM_frame_M11_3')
receiver_refs=['D01 p290 charge air cooler to engine functional path','Legacy M11 receiver envelope; all receiver nozzle dimensions/locations estimated']
for name,c,d in [('FRONT',(-1.836,1.36,-.405),(.008,.4,.17)),('REAR',(.416,1.36,-.405),(.008,.4,.17)),('TOP',(-.71,1.556,-.405),(2.244,.008,.17)),('BOTTOM',(-.71,1.164,-.405),(2.244,.008,.17)),('SERVICE',(-.71,1.36,-.324),(2.244,.384,.008)),('EXHAUST',(-.71,1.36,-.486),(2.244,.384,.008))]:
 box('EXT_MAN_AIRRECEIVER_'+name,c,d,paint,'frame','M11','Hollow charge air receiver wall '+name,0,True,receiver_refs)
drop_parts(['EXT_MAN_AIRRECEIVER_'+n for n in ['TOP','BOTTOM','SERVICE','EXHAUST']])
rectangular_shell_x('EXT_MAN_AIRRECEIVER_BODY',-1.84,.42,1.36,-.405,.4,.17,.008,.012,'frame','M11','Hollow common charge air receiver')
bore('EXT_MAN_AIRRECEIVER_FRONT',(-1.836,1.36,-.405),.07,.08,'x')
port_stub('EXT_MAN_AIRRECEIVER_INLET',(-1.836,1.36,-.405),-1.865,-1.828,.07,'x','frame','M11','Open charge-air receiver inlet')
for i,x in enumerate(xs,1):
 bore('EXT_MAN_AIRRECEIVER_BODY',(x-.062,1.50,-.324),.04,.08,'z')
 port_stub('EXT_MAN_AIRRECEIVER_OUT_C'+str(i),(x-.062,1.50,-.324),-.328,-.295,.04,'z','frame','M11','Open cylinder air supply connection C'+str(i))
json.dump({'coordinate_system':'glTF Y-up metres +X flywheel','status':'ILLUSTRATIVE_POSITION; NOT OEM nozzle coordinates','ports':[{'id':'AIRCOOLER_WATER_SERVICE','node':'EXT_MAN_AIRCOOLER_WATER_SERVICE','point':[-2.66,1.46,.255],'axis':[0,0,1],'radius_m':.025},{'id':'AIRCOOLER_WATER_EXHAUST','node':'EXT_MAN_AIRCOOLER_WATER_EXHAUST','point':[-2.66,1.46,-.415],'axis':[0,0,-1],'radius_m':.025},{'id':'AIRCOOLER_AIR_IN','node':'EXT_MAN_AIRCOOLER_DUCT','point':[-2.46,2.06,-.07],'axis':[0,1,0],'radius_m':.061},{'id':'AIRCOOLER_AIR_OUT','node':'EXT_MAN_AIRCOOLER_AIR_OUTLET','point':[-2.32,1.46,-.08],'axis':[1,0,0],'radius_m':.085},{'id':'AIRRECEIVER_IN','node':'EXT_MAN_AIRRECEIVER_INLET','point':[-1.865,1.36,-.405],'axis':[-1,0,0],'radius_m':.07}]+[{'id':'AIRRECEIVER_OUT_C'+str(i),'node':'EXT_MAN_AIRRECEIVER_OUT_C'+str(i),'point':[x-.062,1.50,-.295],'axis':[0,0,1],'radius_m':.04}for i,x in enumerate(xs,1)]+[{'id':'OILCOOLER_PORT_'+str(i),'node':'EXT_MAN_OILCOOLER_PORT_'+str(i),'point':[x,y,-.10],'axis':[0,0,1],'radius_m':.014}for i,(x,y)in enumerate([(-2.65,.70),(-2.65,.94),(-2.44,.70),(-2.44,.94)],1)]},open(OUT/'ports.json','w'),indent=2)

# Clearance reliefs are driven by retained nut geometry, not claimed OEM contours.
REPLACE.extend(['SM_head_P50510-026_8','SM_head_P50510-026_25'])
for i,x in enumerate(xs,1):
 gasket=f'EXT_MAN_COAMING_GASKET_C{i}'
 shell_loft(gasket,x,.125,[(1.987,.214,.524,.025),(1.991,.214,.524,.025)],dark,'head','P50510-026',f'Coaming foot gasket with clearance reliefs C{i}',thick=.009)
 for dx,z in [(-.13,-.15),(.13,-.15),(-.13,.16),(.13,.16)]:
  for target in [f'EXT_MAN_ROCKER_COAMING_C{i}',gasket]:bore(target,(x+dx,2.005,z),.036,.07,'y')
 for part in parts:
  if part['id'] in [gasket,f'EXT_MAN_ROCKER_COAMING_C{i}']:
   part['basis']+=' Local clearance reliefs estimated against retained 32mm-radius head nuts; not an OEM casting contour.'

# Targeted receiver/branch cuts are applied to original closed primitives separately.
# This preserves unrelated bevel triangles and avoids destructive global self-union.
original_frame=bpy.data.objects['SM_frame_M10_0']
frame_cuts={'frame_source':'SM_frame_M10_0','frame_replacement':'EXT_MAN_FRAME_OPENINGS','status':'ESTIMATED_DISPLAY_FIT_NOT_OEM_CLEARANCE','box':{'center':[-.71,1.36,-.405],'dimensions':[2.244,.384,.154]},'bores':[{'center':[-1.84,1.36,-.405],'radius':.079,'depth':.18,'axis':'x'}]+[b for x in xs for b in [{'center':[x-.062,1.50,-.32],'radius':.048,'depth':.14,'axis':'z'},{'center':[x-.062,1.61,-.2475],'radius':.047,'depth':.22,'axis':'y'}]]}
def cavity_box(target,c,d):
 ob=bpy.data.objects[target];bpy.ops.mesh.primitive_cube_add(size=1,location=cv(c));cut=bpy.context.object;cut.dimensions=(d[0],d[2],d[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 bpy.context.view_layer.objects.active=ob;mod=ob.modifiers.new('receiver cavity','BOOLEAN');mod.object=cut;mod.operation='DIFFERENCE';mod.solver='EXACT';mod.use_self=False;bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
def cutter_bbox(c,d):return [[c[k]-d[k]/2 for k in range(3)],[c[k]+d[k]/2 for k in range(3)]]
def overlaps(a,b):return all(a[0][k]<b[1][k]-1e-8 and a[1][k]>b[0][k]+1e-8 for k in range(3))
bm=bmesh.new();bm.from_mesh(original_frame.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.verts.index_update();bm.faces.index_update()
todo=set(bm.verts);components=[]
while todo:
 seed=min(todo,key=lambda v:v.index);todo.remove(seed);seen={seed};stack=[seed]
 while stack:
  v=stack.pop()
  for edge in v.link_edges:
   other=edge.other_vert(v)
   if other in todo:todo.remove(other);seen.add(other);stack.append(other)
 vv=sorted(seen,key=lambda v:v.index);ff=sorted({f for v in vv for f in v.link_faces},key=lambda f:f.index);ii={v:i for i,v in enumerate(vv)}
 components.append(([tuple(v.co)for v in vv],[tuple(ii[v]for v in f.verts)for f in ff]))
components.sort(key=lambda c:tuple(min(v[k]for v in c[0])for k in range(3)))
bm.free();combined_verts=[];combined_faces=[];component_report=[]
for ci,(vv,ff)in enumerate(components):
 me=bpy.data.meshes.new(f'frame_primitive_{ci:02d}');me.from_pydata(vv,[],ff);me.update();ob=bpy.data.objects.new(me.name,me);bpy.context.collection.objects.link(ob);ob.matrix_world=original_frame.matrix_world.copy()
 world=[ob.matrix_world@Vector(v)for v in vv];native=[(v.x,v.z,-v.y)for v in world];bb=[[min(v[k]for v in native)for k in range(3)],[max(v[k]for v in native)for k in range(3)]];applied=[]
 boxcut=frame_cuts['box']
 if overlaps(bb,cutter_bbox(boxcut['center'],boxcut['dimensions'])):cavity_box(ob.name,boxcut['center'],boxcut['dimensions']);applied.append('receiver_cavity')
 for bi,cut in enumerate(frame_cuts['bores']):
  dim=[cut['radius']*2]*3;dim['xyz'.index(cut['axis'])]=cut['depth']
  if overlaps(bb,cutter_bbox(cut['center'],dim)):bore(ob.name,cut['center'],cut['radius'],cut['depth'],cut['axis']);applied.append('bore_'+str(bi))
 # Cleanup each independent primitive; never weld or union separate source solids.
 if applied:
  partbm=bmesh.new();partbm.from_mesh(ob.data);bmesh.ops.remove_doubles(partbm,verts=list(partbm.verts),dist=1e-6);bmesh.ops.recalc_face_normals(partbm,faces=list(partbm.faces));partbm.to_mesh(ob.data);partbm.free()
 start=len(combined_verts);combined_verts.extend(tuple(v.co)for v in ob.data.vertices);combined_faces.extend(tuple(start+i for i in f.vertices)for f in ob.data.polygons)
 component_report.append({'primitive':ci,'original_vertices':len(vv),'original_faces':len(ff),'cutters_applied':applied,'unchanged':not applied,'bounds_gltf':bb})
 bpy.data.objects.remove(ob,do_unlink=True)
me=bpy.data.meshes.new('frame_preserved_primitives');me.from_pydata(combined_verts,[],combined_faces);me.update();frame=bpy.data.objects.new('EXT_MAN_FRAME_OPENINGS',me);bpy.context.collection.objects.link(frame);frame.matrix_world=original_frame.matrix_world.copy();frame.data.materials.append(paint)
reg(frame,'EXT_MAN_FRAME_OPENINGS','frame','M10','Engine frame with receiver and intake clearance passages',True,['D01 p97 integrated receiver cross section','Preserved legacy frame primitives; cutter envelope coordinated with physical flow branches'],basis='Each original closed primitive is cut only when intersecting an explicit cutter. Untouched primitives preserve their original surfaces; no global union. Display-fit clearances are estimated, not OEM tolerances.')
REPLACE.append('SM_frame_M10_0');json.dump(frame_cuts,open(OUT/'frame-cutters.json','w'),indent=2);json.dump({'method':'Original welded closed primitives; independent cuts; concatenation without union','components':component_report},open(OUT/'frame-component-cut-report.json','w'),indent=2)

# Per-part inspection directions in native glTF coordinate system.
for p,ob in zip(parts,patch):
 p['axis']=[0,1,0] if p['group']=='head' else ([-1,0,0] if 'AIRCOOLER' in p['id'] else [0,0,1])
 p['offset_m']=.16 if p['group']=='head' else .24
 if any(t in p['id'] for t in ['FASTENER','WASHER','CLAMP','_BOLT_','_NUT_']):p['shell']=False;ob['shell']=False
 ob['axis']=p['axis'];ob['offset_m']=p['offset_m']
# Clamp seating correction derived from frozen b8c4 panel facets; mesh buffers remain unchanged.
# Recompute these variant-specific transforms if the six injection panel profiles change.
CLAMP_FIT_NATIVE_MATRICES = {'EXT_MAN_PANEL_CLAMP_C1_1': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C1_2': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C1_3': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C1_4': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C2_1': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C2_2': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C2_3': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C2_4': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C3_1': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C3_2': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C3_3': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C3_4': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C4_1': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C4_2': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C4_3': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C4_4': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C5_1': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C5_2': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C5_3': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C5_4': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C6_1': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C6_2': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.0,
                              1.0,
                              0.0,
                              0.0,
                              0.0,
                              -0.007999986410140991,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C6_3': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0],
 'EXT_MAN_PANEL_CLAMP_C6_4': [1.0,
                              0.0,
                              0.0,
                              0.0,
                              0.0,
                              0.8006516825051768,
                              -0.5991301054876391,
                              0.0,
                              0.0,
                              0.5991301054876391,
                              0.8006516825051768,
                              0.0,
                              0.0,
                              0.15627217209281086,
                              1.2572502711277596,
                              1.0]}
clamp_coordinate_conversion=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
for clamp_id, values in CLAMP_FIT_NATIVE_MATRICES.items():
 ob=bpy.data.objects[clamp_id]
 native_matrix=Matrix([values[k::4] for k in range(4)])
 ob.matrix_world=clamp_coordinate_conversion@native_matrix@clamp_coordinate_conversion.inverted()@ob.matrix_world
for part in parts:
 if part['id'] in CLAMP_FIT_NATIVE_MATRICES:
  part['placement_basis']='Back cap tangent to actual exported panel facet at original X/Y anchor; nominal zero-gap mating contact, not OEM clamp orientation specification.'

# Recalculate consistent outward surface normals and verify closed wall solids.
geometry_audit=[]
for ob in patch:
 bm=bmesh.new();bm.from_mesh(ob.data)
 if ob.name!='EXT_MAN_FRAME_OPENINGS':bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 geometry_audit.append(dict(id=ob.name,vertices=len(bm.verts),edges=len(bm.edges),nonmanifold_edges=sum(not e.is_manifold for e in bm.edges),signed_volume_m3=bm.calc_volume(signed=True)*abs(ob.matrix_world.to_3x3().determinant())))
 bm.to_mesh(ob.data);bm.free();ob.data.update()
json.dump({'parts':geometry_audit},open(OUT/'geometry-audit.json','w'),indent=2)
# Named child anchors travel with their actual physical carrier in exploded inspection.
ports_document=json.load(open(OUT/'ports.json'));markers=[]
for port in ports_document['ports']:
 name='PORT_'+port['id'];carrier=bpy.data.objects[port['node']]
 marker=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(marker);marker.parent=carrier
 marker.matrix_basis=carrier.matrix_world.inverted() @ Matrix.Translation(Vector(cv(port['point'])))
 marker['role']='fluid_port';marker['axis_gltf']=port['axis'];marker['radius_m']=port['radius_m'];marker['status']='ILLUSTRATIVE_POSITION'
 port['marker']=name;markers.append(marker)
json.dump(ports_document,open(OUT/'ports.json','w'),indent=2)
# Export ONLY authored patch.
for ob in bpy.context.scene.objects:ob.select_set(False)
for ob in patch+markers:ob.select_set(True)
bpy.context.view_layer.objects.active=patch[0]
bpy.ops.export_scene.gltf(filepath=str(OUT/'exterior-patch.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True)
# Numerical QA: manifold flag for each authored object, bounds and triangle budget.
for p,ob in zip(parts,patch):
 ob.data.calc_loop_triangles();p['triangles']=len(ob.data.loop_triangles);pp=[ob.matrix_world@v.co for v in ob.data.vertices];p['bounds_gltf']=[[min(v[k] for v in pp) for k in (0,2,1)],[max(v[k] for v in pp) for k in (0,2,1)]];p['bounds_gltf'][0][2],p['bounds_gltf'][1][2]=-p['bounds_gltf'][1][2],-p['bounds_gltf'][0][2]
json.dump({'parts':parts},open(OUT/'inventory.json','w'),indent=2);json.dump({'replaceNodeIds':REPLACE},open(OUT/'replacements.json','w'),indent=2)
for n in REPLACE:bpy.data.objects[n].hide_render=True;bpy.data.objects[n].hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'exterior-master.blend'))
print('PATCH_COMPLETE',len(parts),sum(p['triangles'] for p in parts),hashlib.sha256((OUT/'exterior-patch.glb').read_bytes()).hexdigest())
