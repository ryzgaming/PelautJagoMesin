# New mechanical interiors. Exact architecture documented where cited; unmeasured geometry illustrative.
def rotmeta(origin,axis,channel):
 return {'type':'rotate','origin':origin,'axis':axis,'channel':channel,'ratio':None,'status':'ILLUSTRATIVE','conditions':['cranking','running']}
def bladed(id,center,axis,radius,length,count,mat,sweep=.55):
 # One mesh hub + curved finite-thickness blades. Count is display only.
 hub=ring(id,0,radius*.36,length,center,mat,axis,n=32);verts=[];faces=[]
 for blade in range(count):
  for k in range(5):
   r=radius*(.32+.68*k/4);ang=blade*math.tau/count+sweep*(k/4)**1.4
   for axial in [-length/2,length/2]:
    u=r*math.cos(ang+axial/length*.12);v=r*math.sin(ang+axial/length*.12)
    q=(axial,u,v) if axis=='x' else ((u,axial,v) if axis=='y' else(u,v,axial))
    verts.append(tuple(center[i]+q[i] for i in range(3)))
  for k in range(4):a=blade*10+k*2;faces.append((a,a+1,a+3,a+2))
 o=mesh(id+'-blades',verts,faces,mat);m=o.modifiers.new('Estimated blade thickness','SOLIDIFY');m.thickness=.0015;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
 return union_objects([hub,o],id)
# Turbo single shaft, two wheels and two plain bearing bushes.
replacements.extend(['SM_tc_M130_2','SM_tc_M131_3','SM_tc_M132_4','SM_tc_M133_5','SM_tc_M134_6'])
axis=[0,0,1];origin=[-2.46,2.24,-.18]
for suffix,z,r,l,num,sw in [('TURBINE',-.325,.100,.030,13,.5),('COMPRESSOR',-.035,.115,.025,12,-.7)]:
 record(bladed('',(-2.46,2.24,z),'z',r,l,num,steel,sw),'INT-TURBO-'+suffix,'tc','M130' if suffix=='TURBINE' else 'M131',suffix.title()+' wheel · bentuk edukasi',['D01:p301'],status='ILLUSTRATIVE',motion=rotmeta(origin,axis,'turbo'),notes='TCR14-41x documented720/750rpm sixcylinder. Radialwheel existence documented; displaybladecount/profileunverified. Commonshaftspeed, no fabricatedRPMratio.')
record(ring('',0,.012,.320,origin,steel,'z',32),'INT-TURBO-SHAFT','tc','M132','Poros rotor turbo · satu poros',['D01:p301'],status='ESTIMATED',motion=rotmeta(origin,axis,'turbo'),notes='Turbine integralwithshaft documented. Separatedselectable displayobjects remainrigidlycoupled; dimensions inheritedestimate.')
for j,z in enumerate([-.23,-.13],1):
 record(ring('',.0125,.022,.035,(-2.46,2.24,z),bronze,'z',32),'INT-TURBO-BUSH-%d'%j,'tc','bearing','Floating plain bearing bush %d'%j,['D01:p301'],status='ESTIMATED',notes='Two floatingplainbearingbushes documented. Dimensionsestimated; bearingouterfluidrotation not simulated.')
record(ring('',.105,.133,.016,(-2.46,2.24,-.325),dark,'z'),'INT-TURBO-NOZZLE-RING','tc','nozzle-ring','Turbine nozzle ring',['D01:p301'],status='ILLUSTRATIVE',notes='Nozzle ring documented. Annularinterface shown, exact nozzle passages unknown; no invented throatcount.')
# Driven centrifugal HT pump core: rotor and shaft; exact blade count unknown.
record(bladed('',(-2.22,1.02,-.26),'x',.078,.028,7,bronze,.70),'INT-HT-IMPELLER','front','COOL-HT-PUMP-IMPELLER','Impeller pompa HT · bentuk edukasi',['D01:p253-254'],status='ILLUSTRATIVE',motion=rotmeta([-2.22,1.02,-.26],[1,0,0],'ht-pump'),notes='CentrifugalHTpump documentedSystem1.7displayblades/openimpeller illustrative; OEM bladecount/type/ratio/directionunknown.')
record(ring('',0,.012,.12,(-2.22,1.02,-.26),steel,'x',24),'INT-HT-SHAFT','front','COOL-HT-PUMP-SHAFT','Poros pompa HT',['D01:p253-254'],status='ILLUSTRATIVE',motion=rotmeta([-2.22,1.02,-.26],[1,0,0],'ht-pump'))
# Fuel rack teeth and per-pump spring-loaded linkage. Existing rack is combined static mesh.
replacements.append('SM_fuel_M76_33')
for i,x in enumerate(XC,1):
 bits=[box('',(x,1.452,.376),(.120,.014,.014),bronze,.0005)]
 for k in range(8):bits.append(box('',(x-.0525+k*.015,1.452,.36775),(.007,.014,.0025),bronze,.0003))
 record(union_objects(bits,''),'INT-FUEL-RACK-%02d'%i,'fuel','M76','Rack bergigi pompa silinder %d'%i,['D01:p112'],status='ILLUSTRATIVE',notes='Rack gearedtoring documented;8displayteeth illustrative, module/backlashunknown. Travelto beassignedbyspecialist.')
 # Two physical linkage arms with spring in return path, not merely label.
 for j,(c,s) in enumerate([((x,1.497,.414),(.010,.066,.012)),((x,1.468,.395),(.010,.012,.060))]):
  record(box('',c,s,steel,.001),'INT-FUEL-LINK-%02d-%d'%(i,j),'fuel','FUEL-LINKAGE','Spring-loaded control linkage %d.%d'%(i,j),['D01:p112'],status='ILLUSTRATIVE',notes='Individualspringloadedlink documented; levergeometry/path estimated, calibrationunknown.')
 points=[]
 for k in range(97):
  t=k/96;a=t*math.tau*6;points.append((x+.005*math.cos(a),1.47+t*.036,.415+.005*math.sin(a)))
 cu=bpy.data.curves.new('linkspring','CURVE');cu.dimensions='3D';cu.bevel_depth=.0009;cu.bevel_resolution=2;sp=cu.splines.new('POLY');sp.points.add(len(points)-1)
 for pt,co in zip(sp.points,points):pt.co=(*B(co),1)
 o=bpy.data.objects.new('linkspring',cu);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o=bpy.context.object;o.data.materials.append(steel);o.select_set(False)
 record(o,'INT-FUEL-LINK-SPRING-%02d'%i,'fuel','FUEL-LINKAGE','Pegas linkage pompa %d'%i,['D01:p112'],status='ILLUSTRATIVE')
# Functional two-helical-cut plunger replaces raised decorative wire; cut surfaces are illustrative.
for old,bb in base_info.items():
 if not old.startswith('SM_fuel_M111_'):continue
 x=(bb[0][0]+bb[1][0])/2;top=bb[1][1];bottom=top-.160;verts=[];faces=[];nr=64;ny=60
 for iy in range(ny+1):
  y=bottom+.160*iy/ny
  for j in range(nr):
   a=j*math.tau/nr;r=.0095
   # two opposite helical spill edges cut into upper plunger.
   if y>top-.052:
    phase=(a+((top-y)/.052)*math.pi*1.4)%math.pi
    if phase<.42:r=.0075
   verts.append((x+r*math.cos(a),y,.34+r*math.sin(a)))
 for iy in range(ny):
  for j in range(nr):a=iy*nr+j;b=iy*nr+(j+1)%nr;faces.append((a,b,b+nr,a+nr))
 faces.append(tuple(range(nr-1,-1,-1)));faces.append(tuple(ny*nr+j for j in range(nr)))
 o=mesh('',verts,faces,steel);replacements.append(old)
 record(o,'INT-FUEL-PLUNGER-'+old.split('_')[-1],'fuel','M111','Plunger dengan dua alur heliks',['D01:p112'],status='ILLUSTRATIVE',motion_source=old[3:],notes='Twohelicalcutoffs documented; grooveangle/depth/timing estimated, not calibrated pump. Existing camlift retained fordemonstration.')
# Front HT pump: hollow casing and detachable cover reveal actual impeller/shaft.
replacements.append('SM_front_M91_1')
record(ring('',.084,.100,.080,(-2.22,1.02,-.26),dark,'x'),'INT-HT-CASING','front','COOL-HT-PUMP','Rumah pompa HT berongga',['D01:p253-254'],shell=True,status='ILLUSTRATIVE')
record(ring('',.016,.098,.008,(-2.265,1.02,-.26),steel,'x'),'INT-HT-COVER','front','COOL-HT-PUMP-COVER','Tutup pompa HT',['D01:p253-254'],shell=True,status='ILLUSTRATIVE')
# Keep external outlet continuous into casing as legacy estimate; no new floating ends.
record(ring('',.027,.035,.16,(-2.22,1.02,-.40),steel,'z',24),'INT-HT-PORT','front','COOL-HT-PUMP','Sambungan pompa HT',['D01:p253-254'],status='ILLUSTRATIVE',notes='Inheritedoutletdirection andpose estimated; openbore replaces solidstub, internalcastingunknown.')
# Remove unsupported built-on LT pump in chosen System1; LT loop remains external boundary.
replacements.append('SM_front_M92_2')
# Compressed-air TURBINE starter. No electric armature; separate clutch/gear/engagement components.
replacements.append('SM_front_M95_5')
sy,sz=.41,.418
record(ring('',.041,.050,.130,(.420,sy,sz),dark,'x',40),'INT-STARTER-CASING','front','M95','Rumah turbine air starter',['D01:p279-280'],status='ILLUSTRATIVE',shell=True)
record(bladed('',(.420,sy,sz),'x',.037,.032,17,steel,.5),'INT-STARTER-TURBINE','front','START-TURBINE','Rotor turbin udara starter',['D01:p279-280'],status='ILLUSTRATIVE',motion={'type':'rotate','origin':[.420,sy,sz],'axis':[1,0,0],'channel':'starter-turbine','ratio':None,'conditions':['cranking']},notes='Turbine starter documented;17displayblades and internaldesignunverified. No electricarmature.')
record(ring('',.031,.052,.052,(.515,sy,sz),dark,'x'),'INT-STARTER-GEARBOX-CASING','front','START-GEARBOX','Rumah gearbox starter',['D01:p279-280'],status='ILLUSTRATIVE',shell=True)
record(ring('',.013,.030,.024,(.515,sy,sz),bronze,'x'),'INT-STARTER-GEAR','front','START-GEARBOX','Elemen reduksi starter · skematis',['D01:p279-280'],status='ILLUSTRATIVE',motion={'type':'rotate','origin':[.515,sy,sz],'axis':[1,0,0],'channel':'starter-output','ratio':None,'conditions':['cranking']},notes='Gearboxexists documented; geararchitecture andratio unknown. Smoothreductionelement doesnotclaimactualgeartrain.')
record(ring('',.012,.026,.018,(.547,sy,sz),steel,'x'),'INT-STARTER-CLUTCH','front','START-CLUTCH','Safety clutch starter',['D01:p279-280'],status='ILLUSTRATIVE',motion={'type':'rotate','origin':[.547,sy,sz],'axis':[1,0,0],'channel':'starter-output','ratio':None,'conditions':['cranking']})
record(ring('',0,.012,.160,(.515,sy,sz),steel,'x',24),'INT-STARTER-SHAFT','front','START-SHAFT','Poros keluaran starter',['D01:p279-280'],status='ILLUSTRATIVE',motion={'type':'rotate','origin':[.515,sy,sz],'axis':[1,0,0],'channel':'starter-output','ratio':None,'conditions':['cranking']})
# Teeth are illustrative, no OEM count. Exact contact validation remains separate.
def gear(id,center,radius,width,teeth,mat,axis='x'):
 verts=[];faces=[];count=teeth*4
 for axial in [-width/2,width/2]:
  for j in range(count):
   a=j*math.tau/count;r=radius*(.83 if j%4 in [0,3] else 1);u=r*math.cos(a);v=r*math.sin(a);q=(axial,u,v) if axis=='x' else(u,axial,v);verts.append(tuple(center[k]+q[k] for k in range(3)))
 for j in range(count):faces.append((j,(j+1)%count,(j+1)%count+count,j+count))
 faces.extend([tuple(range(count-1,-1,-1)),tuple(range(count,2*count))]);return mesh(id,verts,faces,mat)
record(gear('',(.565,sy,sz),.060,.026,12,steel),'INT-STARTER-PINION','front','START-PINION','Pinion starter · bergerak ke ring gear',['D01:p279-280'],status='ILLUSTRATIVE',motion={'type':'starter-pinion','origin':[.565,sy,sz],'axis':[1,0,0],'travel_m':.065,'channel':'starter-output','ratio':None,'conditions':['engaging','cranking','disengaging']},notes='12displayteeth notOEM. Travel65mm estimated; ringgearbaseline smoothannulus so thisteachingcontact isnotverifiedgearmesh.')
record(revolve('',[(.013,-.006),(.034,-.006),(.034,-.003),(.0305,-.0025),(.0305,.0025),(.034,.003),(.034,.006),(.013,.006)],(.478,sy,sz),bronze,'x'),'INT-STARTER-ENGAGEMENT-PISTON','front','START-ENGAGEMENT','Piston aktuasi engagement',['D01:p279-280'],status='ILLUSTRATIVE',motion={'type':'translate','origin':[.478,sy,sz],'axis':[1,0,0],'travel_m':.020,'channel':'starter-engage','conditions':['engaging','cranking','disengaging']},notes='Airmovesengagementpiston documented;20mmdisplaytravel and linkageconversion illustrative.')
record(ring('',.031,.035,.004,(.478,sy,sz),rubber,'x'),'INT-STARTER-PISTON-SEAL','front','START-SEAL','Seal piston engagement · ilustrasi',['D01:p279-280'],status='ILLUSTRATIVE',motion={'type':'translate','origin':[.478,sy,sz],'axis':[1,0,0],'travel_m':.020,'channel':'starter-engage','conditions':['engaging','cranking','disengaging']})
# Hollow turbo shells, preserving historical envelopes. Actual volute passages unknown.
replacements.extend(['SM_tc_M80_0','SM_tc_M84_1'])
for id,ri,ro,l,z in [('TURBINE',.137,.15,.14,-.30),('BEARING',.025,.080,.10,-.18),('COMPRESSOR',.138,.180,.12,-.07)]:
 record(ring('',ri,ro,l,(-2.46,2.24,z),dark if id=='TURBINE' else steel,'z'),'INT-TURBO-HOUSING-'+id,'tc','M80',id.title()+' casing berongga',['D01:p301'],shell=True,status='ILLUSTRATIVE',notes='Outerhistoricalenvelope retained; annularteachingcasing showsinterior, actualvolute andgaspassagesunknown. Not a CFD orcast-design model.')
record(ring('',.175,.20,.16,(-2.46,2.24,.10),dark,'z'),'INT-TURBO-SILENCER-SHELL','tc','M84','Rumah intake silencer',['D01:p301'],shell=True,status='ILLUSTRATIVE')
record(ring('',.13,.175,.03,(-2.46,2.24,.005),steel,'z'),'INT-TURBO-INTAKE-THROAT','tc','M84','Sambungan intake ke kompresor',['D01:p301'],status='ILLUSTRATIVE')
# Pleated annular filter element independent of intake shell, illustrative repetition.
verts=[];faces=[];n=96
for z in [.025,.175]:
 for j in range(n):
  a=j*math.tau/n;r=.165 if j%2 else .147;verts.append((-2.46+r*math.cos(a),2.24+r*math.sin(a),z))
for j in range(n):faces.append((j,(j+1)%n,(j+1)%n+n,j+n))
o=mesh('',verts,faces,bronze);m=o.modifiers.new('Filter media thickness','SOLIDIFY');m.thickness=.001;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
record(o,'INT-TURBO-FILTER-ELEMENT','tc','FILTER-ELEMENT','Elemen filter intake · lipatan ilustrasi',['D01:p301'],status='ILLUSTRATIVE',notes='Filteredintakesilencer documented; pleatcount/materialgeometry illustrative.')
import bmesh
def involute_gear(id,center,rp,width,teeth,mat,phase=0):
 rb=rp*math.cos(math.radians(20));module=2*rp/teeth;ra=rp+module;rr=rp-1.25*module;backlash=.0006
 inv=lambda r:math.tan(math.acos(rb/r))-math.acos(rb/r)
 half=math.pi/(2*teeth)-backlash/(2*rp);invp=inv(rp);outline=[]
 for tooth in range(teeth):
  theta=tooth*math.tau/teeth+phase
  # Counterclockwise lowerflank root -> tip -> upperflank -> root.
  outline.append((rr,theta-half-invp))
  for k in range(7):
   r=rb+(ra-rb)*k/6;outline.append((r,theta-half-invp+inv(r)))
  outline.append((ra,theta+half+invp-inv(ra)))
  for k in range(6,-1,-1):
   r=rb+(ra-rb)*k/6;outline.append((r,theta+half+invp-inv(r)))
  outline.append((rr,theta+half+invp))
  end=(tooth+1)*math.tau/teeth+phase-half-invp
  for k in range(1,5):outline.append((rr,(theta+half+invp)+(end-(theta+half+invp))*k/5))
 verts=[(center[0]+t,center[1]+r*math.cos(a),center[2]+r*math.sin(a)) for t in [-width/2,width/2] for r,a in outline];n=len(outline);faces=[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)];faces += [tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 o=mesh(id,verts,faces,mat);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free();return o
# Gearwheel oil pump: distinct driven gears, shafts, relief stack, hollowcase andcover.
replacements.append('SM_front_M90_0')
for j,z in enumerate([.012,.068]):
 record(involute_gear('',(-2.20,.66,z),.028,.050,12,steel,phase=j*math.pi/12),'INT-OIL-PUMP-GEAR-%d'%j,'front','LUBE-PUMP-GEAR','Roda gigi pompa oli %d'%(j+1),['D01:p203-204'],status='ILLUSTRATIVE',motion={'type':'rotate','origin':[-2.20,.66,z],'axis':[1,0,0],'channel':'oil-pump-drive' if j==0 else 'oil-pump-idler','ratio':None,'conditions':['cranking','running']},notes='Gearwheelpump documented; displaytwogears12teeth each,20degreeinvolute,module4.6667mm,0.6mmbacklash andestimatedratio, not OEMgearcount.')
 record(ring('',0,.009,.09,(-2.20,.66,z),steel,'x',20),'INT-OIL-PUMP-SHAFT-%d'%j,'front','LUBE-PUMP-SHAFT','Poros pompa oli %d'%(j+1),['D01:p203-204'],status='ILLUSTRATIVE',motion={'type':'rotate','origin':[-2.20,.66,z],'axis':[1,0,0],'channel':'oil-pump-drive' if j==0 else 'oil-pump-idler','ratio':None,'conditions':['cranking','running']})
for tag,c,size in [('BACK',(-2.135,.66,.04),(.010,.160,.160)),('TOP',(-2.20,.735,.04),(.13,.010,.16)),('BOTTOM',(-2.20,.585,.04),(.13,.010,.16)),('LEFT',(-2.20,.66,-.035),(.13,.14,.010)),('RIGHT',(-2.20,.66,.115),(.13,.14,.010)),('COVER',(-2.265,.66,.04),(.010,.16,.16))]:
 record(box('',c,size,dark,.002),'INT-OIL-PUMP-CASE-'+tag,'front','M90','Rumah pompa oli · '+tag.lower(),['D01:p203-204'],shell=True,status='ILLUSTRATIVE')
record(ring('',.006,.012,.09,(-2.20,.710,.04),steel,'x',24),'INT-OIL-RELIEF-GUIDE','front','LUBE-RELIEF','Relief valve guide',['D01:p203-204'],status='ILLUSTRATIVE')
record(ring('',0,.005,.025,(-2.23,.710,.04),steel,'x',24),'INT-OIL-RELIEF-POPPET','front','LUBE-RELIEF','Poppet relief valve',['D01:p203-204'],status='ILLUSTRATIVE')
# Two independently openable filter chambers, one paper cartridge each, with central safety basket.
replacements.append('SM_front_M94_4')
for i,x in enumerate([-2.58,-2.38],1):
 record(ring('',.071,.080,.42,(x,.84,.36),dark),'INT-OIL-FILTER-CAN-%d'%i,'front','M94','Ruang filter oli %d'%i,['D01:p204'],shell=True,status='ILLUSTRATIVE',notes='Duplex chamber documented.1cartridge per chamber chosenamong documented1or2options; dimensions andarrangementestimated.')
 record(ring('',0,.09,.012,(x,1.056,.36),steel),'INT-OIL-FILTER-COVER-%d'%i,'front','M94','Tutup filter oli %d'%i,['D01:p204'],shell=True,status='ILLUSTRATIVE')
 record(ring('',0,.08,.010,(x,.625,.36),dark),'INT-OIL-FILTER-BASE-%d'%i,'front','M94','Dasar filter oli %d'%i,['D01:p204'],shell=True,status='ILLUSTRATIVE')
 verts=[];faces=[];n=80
 for y in [.66,1.02]:
  for j in range(n):a=j*math.tau/n;r=.059 if j%2 else .049;verts.append((x+r*math.cos(a),y,.36+r*math.sin(a)))
 for j in range(n):faces.append((j,(j+1)%n,(j+1)%n+n,j+n))
 o=mesh('',verts,faces,bronze);m=o.modifiers.new('Paper media display thickness','SOLIDIFY');m.thickness=.0008;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
 record(o,'INT-OIL-FILTER-CARTRIDGE-%d'%i,'front','LUBE-FILTER-CARTRIDGE','Cartridge kertas 10–15 µm · ruang %d'%i,['D01:p204'],status='ILLUSTRATIVE',notes='Paper10–15micron documented;80displaysegments notOEMpleatcount. Filterrating not geometricallyresolved at microns.')
 bits=[]
 for j in range(20):a=j*math.tau/20;bits.append(ring('',0,.0014,.355,(x+.023*math.cos(a),.84,.36+.023*math.sin(a)),steel,n=6))
 for j in range(13):bits.append(ring('',.022,.024,.002,(x,.665+j*.029,.36),steel,n=24))
 record(union_objects(bits,''),'INT-OIL-FILTER-SAFETY-%d'%i,'front','LUBE-FILTER-SAFETY','Central safety basket 60 µm · ruang %d'%i,['D01:p204'],status='ILLUSTRATIVE',notes='Central60micron safetymesh documented; openwiregrid deliberatelyexaggerated forlearning, not microscalegeometry.')
 for j,y in enumerate([.653,1.027]):record(ring('',.026,.065,.006,(x,y,.36),rubber),'INT-OIL-FILTER-SEAL-%d-%d'%(i,j),'front','LUBE-FILTER-SEAL','Seal cartridge %d.%d'%(i,j),['D01:p204'],status='ILLUSTRATIVE')
 record(ring('',0,.009,.014,(x,.612,.36),steel,n=6),'INT-OIL-FILTER-DRAIN-%d'%i,'front','LUBE-FILTER-DRAIN','Drain plug ruang %d'%i,['D01:p204'],status='ILLUSTRATIVE')
record(box('',(-2.48,.68,.36),(.08,.065,.06),bronze,.006),'INT-OIL-FILTER-CHANGEOVER','front','LUBE-FILTER-CHANGEOVER','Changeover duplex filter · skematis',['D01:p204'],status='ILLUSTRATIVE',notes='Changeoverfunction documented; ports/spoolarchitecture unknown. Not exactserviceprocedure.')
# Correct legacy solid structural parts by opening real mechanical interfaces.
import bmesh
def original_open(old,cuts):
 v,f=base_mesh[old];o=mesh('',v,f,dark);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free()
 for center,radius,length,axis in cuts:
  cut=ring('cut',0,radius,length,center,steel,axis,n=40);bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Functional bore educational clearance','BOOLEAN');mod.operation='DIFFERENCE';mod.object=cut;mod.solver='EXACT';bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
 replacements.append(old);return o
for i,x in enumerate(XC):
 big=base_info['SM_rod_P50604-003_'+str(i*8+3)];small=base_info['SM_rod_P50603-008_'+str(i*8+4)]
 bc=[(big[0][k]+big[1][k])/2 for k in range(3)];sc=[(small[0][k]+small[1][k])/2 for k in range(3)]
 for component,suffix,center,r in [('M30',i*8,sc,.0501),('M31',i*8+1,bc,.0931),('M32',i*8+2,bc,.0931)]:
  old='SM_rod_'+component+'_'+str(suffix)
  if component=='M30':
   u=(Vector(sc)-Vector(bc)).normalized();perp=Vector((0,-u.z,u.y));L=(Vector(sc)-Vector(bc)).length
   def beam(section,start,end):
    verts=[];faces=[];n=len(section)
    for t,scale in [(start,1),(end,.76)]:
     for xx,zz in section:verts.append(tuple(Vector(bc)+u*t+Vector((xx*scale,0,0))+perp*zz*scale))
    for k in range(n):faces.append((k,(k+1)%n,(k+1)%n+n,k+n))
    faces.extend([tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]);return mesh('',verts,faces,steel)
   section=[(-.022,-.031),(.022,-.031),(.022,-.022),(.007,-.022),(.007,.022),(.022,.022),(.022,.031),(-.022,.031),(-.022,.022),(-.007,.022),(-.007,-.022),(-.022,-.022)]
   shaft=beam(section,.140,L-.040);foot=beam([(-.025,-.095),(.025,-.095),(.025,.095),(-.025,.095)],.075,.175);eye=ring('',.0501,.062,.075,sc,steel,'x',48);o=union_objects([shaft,foot,eye],'');replacements.append(old)
  else:o=original_open(old,[(center,r,.20,'x')])
  record(o,'INT-ROD-%s-%02d'%(component,i+1),'rod',component,'Connecting rod %s silinder %d · bearing bore'%(component,i+1),['D01:p420'],motion_source=old[3:],notes='Borefitsretainedbearingwith0.1mmestimatedradialdisplayclearance; outerrodshapehistorical.890mmofficialoverallenvelope NOT usedaspincentrelength. Pincentres580mmremainlegacyestimate.')
# Head stem/guide/injector bores and lower valve-seat recesses, no claim of exact cast water passages.
for old,bb in base_info.items():
 if not old.startswith('SM_head_M40'):continue
 cuts=[]
 for x in XC:
  if not (bb[0][0]<x<bb[1][0]):continue
  cuts.append(((x,1.85,0),.028,.40,'y'))
  for dx,z in [(-.13,-.15),(.13,-.15),(-.13,.16),(.13,.16)]:cuts.append(((x+dx,1.85,z),.0175,.40,'y'))
  for dx in [-.062,.062]:
   for z in [-.055,.045]:
    cuts.append(((x+dx,1.85,z),.0125,.40,'y'))
    cuts.append(((x+dx,1.737,z),.0385,.047,'y'))
 o=original_open(old,cuts)
 record(o,'INT-HEAD-CAST-'+old.split('_')[-1],'head','M40','Cylinder head dengan valve/injector bores',['D01:p97','D01:p419'],shell=True,notes='Headpassageexistence documented/observed. Interfacebores fitinheritedguides/injector, castingpositions/dimensions illustrative; fullwaterjacket/gasportgeometry not reconstructed.')
replacements.extend(n for n in base_info if n.startswith('SM_head_M44_') or n.startswith('SM_head_P50501-003_'))
for i,x in enumerate(XC,1):
 for j,(dx,z) in enumerate([(dx,z) for dx in [-.062,.062] for z in [-.055,.045]],1):
  record(ring('',.0075,.012,.15,(x+dx,1.915,z),bronze),'INT-VALVE-GUIDE-%02d-%d'%(i,j),'head','M44','Valve guide berongga %d.%d'%(i,j),['D01:p97'],notes='Actualthroughbore fits7mmradialstem with0.5mmestimatedradialclearance; manufacturingclearanceunknown.')
 o=box('',(x,1.717,0),(.30,.004,.30),bronze,.0003);cut=ring('cut',0,.1125,.02,(x,1.717,0),steel,n=64);bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Bore opening','BOOLEAN');mod.operation='DIFFERENCE';mod.object=cut;bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
 record(o,'INT-HEAD-GASKET-%02d'%i,'head','P50501-003','Head gasket terbuka silinder %d'%i,['D01:p97'],notes='Nominal225mmboreopening replaces solidplate. Gasketoutershape andfluidportperforations unknown; no OEMpartnumberassigned.')
# Teaching tubesheets: actual holes coincide with tube ends, no floating tube outlets.
for k,z in enumerate([-.335,.175]):
 o=box('',(-2.66,1.46,z),(.53,.46,.010),steel,.001)
 for row in range(6):
  for col in range(6):
   c=(-2.89+col*.089,1.265+row*.076,z);cut=ring('tube-bore',0,.0111,.025,c,steel,'z',16);bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Tube hole matching display tube','BOOLEAN');m.operation='DIFFERENCE';m.object=cut;bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(cut,do_unlink=True)
 record(o,'INT-CAC-TUBESHEET-%d'%k,'tc','COOL-CAC-TUBESHEET','Tube sheet berpori · ilustrasi',['D01:p290'],status='ILLUSTRATIVE',notes='36displaybores mateactual36displaytubes. Tubesheet presence/designinferredfromtubeheat exchanger; dimensions/countNOTOEM. Straightpassheaderlayout iseducational.')
 # Thin header chamber side walls joining sheet and exterior removable endcover.
 zz=-.365 if k==0 else .205
 for tag,c,size in [('top',(-2.66,1.69,zz),(.53,.008,.05)),('bottom',(-2.66,1.23,zz),(.53,.008,.05)),('left',(-2.925,1.46,zz),(.008,.46,.05)),('right',(-2.395,1.46,zz),(.008,.46,.05))]:
  record(box('',c,size,dark,.0005),'INT-CAC-HEADER-%d-%s'%(k,tag),'tc','COOL-CAC-HEADER','Batas header air cooler · ilustrasi',['D01:p290'],shell=True,status='ILLUSTRATIVE',notes='Educationalheaderboundary only; actualOEMheaderpasses/baffles unknown.')
# Actual four port openings through every displayed oil plate.
for o in list(parts):
 if not o.name.startswith('INT-OIL-COOLER-PLATE-'):continue
 for xx in [-2.65,-2.44]:
  for yy in [.70,.94]:
   cut=ring('plateport',0,.014,.50,(xx,yy,-.28),steel,'z',24);bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Plate manifold hole','BOOLEAN');m.operation='DIFFERENCE';m.object=cut;bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(cut,do_unlink=True)
# Oil relief spring and adjustment seat: axis matches poppet, not a static solid cylinder.
points=[]
for k in range(81):
 t=k/80;a=t*math.tau*7;points.append((-2.218+t*.045,.710+.0038*math.cos(a),.04+.0038*math.sin(a)))
cu=bpy.data.curves.new('reliefspring','CURVE');cu.dimensions='3D';cu.bevel_depth=.0007;cu.bevel_resolution=2;sp=cu.splines.new('POLY');sp.points.add(len(points)-1)
for pt,co in zip(sp.points,points):pt.co=(*B(co),1)
o=bpy.data.objects.new('reliefspring',cu);bpy.context.collection.objects.link(o);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');o=bpy.context.object;o.data.materials.append(steel)
record(o,'INT-OIL-RELIEF-SPRING','front','LUBE-RELIEF','Pegas relief pompa oli',['D01:p203-204'],status='ILLUSTRATIVE',notes='Adjustablespringloadedrelief documented; wire/coilcount/calibrationunknown.')
record(ring('',0,.009,.006,(-2.166,.710,.04),steel,'x',6),'INT-OIL-RELIEF-ADJUST','front','LUBE-RELIEF','Penyetel relief oli',['D01:p203-204'],status='ILLUSTRATIVE')
# T thermostatic bypass, two elements visible in source figure; mechanism travel unverified.
replacements.append('SM_front_M98_8')
record(ring('',.025,.035,.09,(-2.61,1.11,-.26),bronze,'x'),'INT-OIL-THERMOSTAT-BODY','front','M98','Rumah katup termostatik oli',['D01:p204:Figure2'],shell=True,status='ILLUSTRATIVE')
record(ring('',.018,.024,.07,(-2.61,1.11,-.305),bronze,'z'),'INT-OIL-THERMOSTAT-BRANCH','front','M98','Cabang katup termostatik oli',['D01:p204:Figure2'],shell=True,status='ILLUSTRATIVE')
for j,x in enumerate([-2.63,-2.59],1):
 record(ring('',0,.012,.034,(x,1.11,-.26),steel,'y'),'INT-OIL-THERMOSTAT-ELEMENT-%d'%j,'front','LUBE-THERMOSTAT','Elemen termostatik oli %d'%j,['D01:p204:Figure2'],status='ILLUSTRATIVE',notes='Twoelements observedsourcefigure; capsuletravel/type andthermalcalibrationunknown. Staticuntilvalidatedmotionlaw.')
# Export actual endpoint candidates to fluid specialist; these are estimated model ports, not OEM coordinates.
(P/'ports.json').write_text(json.dumps({'status':'ILLUSTRATIVE_NOT_OEM','coordinate_system':'glTF Y-up metres','ports':[{'id':'CAC.LT.IN','position':[-2.66,1.46,-.415],'axis':[0,0,-1],'radius_m':.025},{'id':'CAC.LT.OUT','position':[-2.66,1.46,.255],'axis':[0,0,1],'radius_m':.025}]+[{'id':id,'position':[x,y,-.14],'axis':[0,0,1],'radius_m':.014} for id,x,y in [('LOC.OIL.IN',-2.65,.70),('LOC.OIL.OUT',-2.44,.94),('LOC.LT.IN',-2.44,.70),('LOC.LT.OUT',-2.65,.94)]]},indent=2))
# Injector needles independentlyselectable/movable; real nozzle/holder bores expose them.
replacements.extend(n for n in base_info if n.startswith('SM_fuel_M121_'))
for i,x in enumerate(XC,1):
 record(revolve('',[(0,1.712),(.0035,1.720),(.0035,1.810),(0,1.810)],(x,0,0),steel,n=24),'INT-INJECTOR-NEEDLE-%02d'%i,'fuel','M121','Jarum nosel silinder %d'%i,['D01:p112-113'],status='ILLUSTRATIVE',motion={'type':'injector-needle','origin':[x,1.76,0],'axis':[0,1,0],'channel':'injector-%d'%i,'travel_m':.0004,'conditions':['running']},notes='Needleexistence andinternalform fromlegacyeducationalreconstruction; exactMk3explodedreference unavailable.0.4mmdisplaylift/timing notOEM.')
for old,bb in base_info.items():
 if old.startswith('SM_fuel_M120_') or old.startswith('SM_fuel_P51402-178_'):
  cuts=[];radius=.0036 if '_M120_' in old else .0195
  for x in XC:
   if bb[0][0]<x<bb[1][0]:cuts.append(((x,1.90,0),radius,.50,'y'))
  o=original_open(old,cuts)
  record(o,'INT-INJECTOR-BORED-'+old.split('_')[-2]+'-'+old.split('_')[-1],'fuel','M120' if '_M120_' in old else 'P51402-178','Nozzle/holder berongga',['D01:p112-113'],shell=True,notes='Functionaldisplayborefitsretainedsleeve/needle. Exactneedleclearance/internalhydraulicpassages andsprayholes unverified; not injectioncalibration.')
# Source-supported intake/exhaust topology with explicitly estimated smooth galleries.
def subtract_cylinder_between(o,start,end,radius):
 a=Vector(B(start));b=Vector(B(end));d=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=radius,depth=d.length,location=(a+b)*.5);cut=bpy.context.object;cut.rotation_euler=d.to_track_quat('Z','Y').to_euler();bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Estimated gas gallery segment','BOOLEAN');m.operation='DIFFERENCE';m.object=cut;m.solver='EXACT';bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(cut,do_unlink=True)
def cut_gallery(o,points,radius):
 for a,b in zip(points,points[1:]):subtract_cylinder_between(o,a,b,radius)
 for c in points[1:-1]:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=radius,location=B(c));cut=bpy.context.object;bpy.context.view_layer.objects.active=o;m=o.modifiers.new('Estimated smooth gallery turn','BOOLEAN');m.operation='DIFFERENCE';m.object=cut;m.solver='EXACT';bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(cut,do_unlink=True)
for o in list(parts):
 if not o.name.startswith('INT-HEAD-CAST-'):continue
 bb=bounds(o)
 for x in XC:
  if not bb[0][0]<x<bb[1][0]:continue
  xi=x-.062;xe=x+.062
  cut_gallery(o,[(xi,1.81,-.205),(xi,1.79,-.13),(xi,1.785,.045)],.025)
  cut_gallery(o,[(xe,1.84,-.205),(xe,1.82,-.13),(xe,1.82,.045)],.025)
  for z in [-.055,.045]:
   subtract_cylinder_between(o,(xi,1.785,z),(xi,1.737,z),.025)
   subtract_cylinder_between(o,(xe,1.82,z),(xe,1.737,z),.025)
 for polygon in o.data.polygons:polygon.use_smooth=False
 next(p for p in inventory if p['id']==o.name)['notes']+=' Continuous intake/exhaust galleries topology supported D01p97, swept radius25mm paths estimated withfluidrouting specialist; waterjacket remainsunmodeled.'
for o in list(parts):
 if o.name=='INT-TURBO-HOUSING-TURBINE':subtract_cylinder_between(o,(-2.25,2.24,-.30),(-2.37,2.24,-.30),.055)
 if o.name=='INT-TURBO-HOUSING-COMPRESSOR':subtract_cylinder_between(o,(-2.46,2.00,-.07),(-2.46,2.15,-.07),.061)
# Valve seats accept retained valve heads rather than intersecting a solid rectangular annulus.
replacements.extend(n for n in base_info if n.startswith('SM_head_P50501-076_'))
for i,x in enumerate(XC,1):
 for j,(dx,z) in enumerate([(dx,z) for dx in [-.062,.062] for z in [-.055,.045]],1):
  record(revolve('',[(.0345,1.715),(.038,1.715),(.038,1.733),(.025,1.733)],(x+dx,0,z),steel,n=40),'INT-VALVE-SEAT-%02d-%d'%(i,j),'head','P50501-076','Valve seat %d.%d · clearance edukasi'%(i,j),['D01:p97'],notes='Taperedseat estimatedtofitretainedvalvehead; contactangle/lapping dimensionsunknown. No OEMpartnumberclaim.')
# Geometry-linked flow markers; empties carry no added counted component mesh.
def portmarker(id,position,axis,radius,carrier):
 o=bpy.data.objects.new(id,None);bpy.context.collection.objects.link(o);o.location=B(position);o['carrier']=carrier;o['bore_radius_m']=radius;o['status']='ESTIMATED';o['axis']=axis;port_markers.append(o)
for i,x in enumerate(XC,1):
 carrier='INT-HEAD-CAST-0' if i==3 else 'INT-HEAD-CAST-16'
 portmarker('PORT-HEAD-IN-%02d'%i,[x-.062,1.806,-.190],[0,0,-1],.025,carrier)
 portmarker('PORT-HEAD-EX-%02d'%i,[x+.062,1.836,-.190],[0,0,-1],.025,carrier)
for row in range(6):
 for col in range(6):
  i=row*6+col+1;x=-2.89+col*.089;y=1.265+row*.076
  portmarker('PORT-CAC-TUBE-%02d-IN'%i,[x,y,-.33],[0,0,-1],.009,'INT-CAC-TUBE-%02d'%i)
  portmarker('PORT-CAC-TUBE-%02d-OUT'%i,[x,y,.17],[0,0,1],.009,'INT-CAC-TUBE-%02d'%i)
# Each water-header perimeter is one hollow service frame, not four unrelated UI parts.
for k in [0,1]:
 prefix='INT-CAC-HEADER-%d-'%k;oldparts=[o for o in parts if o.name.startswith(prefix)];oldids=[o.name for o in oldparts]
 parts[:]=[o for o in parts if o not in oldparts];inventory[:]=[p for p in inventory if p['id'] not in oldids]
 o=union_objects(oldparts,'INT-CAC-HEADER-%d'%k)
 record(o,'INT-CAC-HEADER-%d'%k,'tc','COOL-CAC-HEADER','Header berongga air cooler %d · ilustrasi'%(k+1),['D01:p290'],shell=True,status='ILLUSTRATIVE',notes='Four-wallheaderperimeter grouped asonehollowserviceframe. Tubesheet andoutercover remainseparate. ActualOEMpasses/headerconstructionunknown.')
# Six heads remain independently selectable after opening the combined legacy static meshes.
oldheads=[o for o in parts if o.name.startswith('INT-HEAD-CAST-')];buckets=[([],[]) for _ in XC]
for old in oldheads:
 vertices=[G(old.matrix_world@v.co) for v in old.data.vertices]
 for face in old.data.polygons:
  coords=[vertices[i] for i in face.vertices];cx=sum(v[0] for v in coords)/len(coords);idx=min(range(6),key=lambda i:abs(XC[i]-cx));vv,ff=buckets[idx];start=len(vv);vv.extend(coords);ff.append(tuple(range(start,start+len(coords))))
oldids=[o.name for o in oldheads];parts[:]=[o for o in parts if o not in oldheads];inventory[:]=[p for p in inventory if p['id'] not in oldids]
for old in oldheads:bpy.data.objects.remove(old,do_unlink=True)
for i,(verts,faces) in enumerate(buckets,1):
 o=mesh('',verts,faces,dark);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free()
 for f in o.data.polygons:f.use_smooth=False
 record(o,'INT-HEAD-CAST-%02d'%i,'head','M40','Cylinder head silinder %d · passage terbuka'%i,['D01:p97','D01:p419'],shell=True,notes='Actualvalveguide/injector/studbores andcontinuousintake/exhaust galleries; topologyD01p97, 25mmradius/routeestimatedwithfluidspecialist. Waterjacket notmodeled; outershapehistorical, notexactOEMcasting.')
for o in port_markers:
 if o.name.startswith('PORT-HEAD-'):o['carrier']='INT-HEAD-CAST-'+o.name.split('-')[-1]
for i,x in enumerate(XC,1):
 for v,z in enumerate([-.055,.045]):
  portmarker('PORT_HEAD_INTAKE_%d_%d'%(i,v),[x-.077,1.737,z],[0,-1,0],.025,'INT-HEAD-CAST-%02d'%i)
  portmarker('PORT_HEAD_EXHAUST_%d_%d'%(i,v),[x+.077,1.737,z],[0,-1,0],.025,'INT-HEAD-CAST-%02d'%i)
portmarker('PORT_TURBINE_IN',[-2.31,2.24,-.30],[1,0,0],.055,'INT-TURBO-HOUSING-TURBINE')
# QA round1: pump body clearance. Preserve six legacy envelopes but model actual cavities.
replacements.extend(n for n in base_info if n.startswith('SM_fuel_P51401-374_'))
for i,x in enumerate(XC,1):
 pieces=[]
 for label,c,size in [('flange',(x,1.406,.34),(.095,.013,.110)),('body',(x,1.475,.34),(.072,.126,.072)),('head',(x,1.565,.34),(.085,.055,.085))]:pieces.append(box('',c,size,dark,.002))
 body=pieces[0]
 for addon in pieces[1:]:
  bpy.context.view_layer.objects.active=body;m=body.modifiers.new('Fused housing solids','BOOLEAN');m.operation='UNION';m.object=addon;m.solver='EXACT';bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(addon,do_unlink=True)
 subtract_cylinder_between(body,(x,1.38,.34),(x,1.63,.34),.0195)
 subtract_cylinder_between(body,(x,1.413,.34),(x,1.49,.34),.033)
 subtract_cylinder_between(body,(x,1.56,.34),(x,1.56,.41),.008)
 cut=box('rack-slot',(x,1.452,.379),(.135,.018,.070),steel,0);bpy.context.view_layer.objects.active=body;m=body.modifiers.new('Rack movement slot','BOOLEAN');m.operation='DIFFERENCE';m.object=cut;m.solver='EXACT';bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(cut,do_unlink=True)
 record(body,'INT-FUEL-PUMP-BODY-%02d'%i,'fuel','P51401-374','Rumah pompa injeksi silinder %d · berongga'%i,['D01:p112'],shell=True,notes='Legacyouterenvelopes preserved; barrelboreØ39mm,lowergear/rackchamberØ64mm andrackslot estimatedfromactualretainedinternals, not OEMpumpcasting.')
 record(ring('',.008,.013,.025,(x,1.56,.39),steel,'z',24),'INT-FUEL-PUMP-PORT-%02d'%i,'fuel','pump-port','Sambungan bahan bakar pompa %d'%i,['D01:p112'],status='ILLUSTRATIVE',notes='Historicalsidefitting retained withactual8mmbore; sourceportidentity/routingnotvalidated.')
 for j,(dx,dz) in enumerate([(-.028,-.028),(.028,-.028),(-.028,.028),(.028,.028)],1):
  record(ring('',0,.007,.010,(x+dx,1.597,.34+dz),steel,n=6),'INT-FUEL-PUMP-SCREW-%02d-%d'%(i,j),'fuel','pump-fastener','Baut tutup pompa %d.%d'%(i,j),['D01:p112'],status='ILLUSTRATIVE',notes='Fourfastenersfromhistoricalvisualmodel; OEMcountnotverified.')
# Per-injector instances: retain source geometry, split static multi-cylinder merges.
def split_to_cylinders(objs,prefix,component,label,refs,already_registered=False):
 buckets=[([],[]) for _ in XC]
 for old in objs:
  vertices=[G(old.matrix_world@v.co) for v in old.data.vertices]
  for face in old.data.polygons:
   co=[vertices[j] for j in face.vertices];cx=sum(v[0] for v in co)/len(co);idx=min(range(6),key=lambda j:abs(XC[j]-cx));vv,ff=buckets[idx];start=len(vv);vv.extend(co);ff.append(tuple(range(start,start+len(co))))
 if already_registered:
  ids=[o.name for o in objs];parts[:]=[o for o in parts if o not in objs];inventory[:]=[p for p in inventory if p['id'] not in ids]
 for old in objs:bpy.data.objects.remove(old,do_unlink=True)
 for i,(vv,ff) in enumerate(buckets,1):
  if not ff:continue
  o=mesh('',vv,ff,bronze if component=='M127' else rubber if component=='M73' else dark if component in ['M124','M72'] else steel)
  bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-7);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free()
  record(o,'%s-%02d'%(prefix,i),'fuel',component,label+' silinder %d'%i,refs,shell=component in ['M120','P51402-178','M127'],notes='Per-cylinderinstance splitwithoutreshaping inheritedgeometry; exactMk3explodedpartsbookunavailable. No OEMpartnumberclaim. Nozzle/holderalreadyboredtoneedle/sleeve clearances.')
  inventory[-1]['subassembly']='injector-%02d'%i
for component,label in [('M122','Pegas injektor'),('M123','Spindle injektor'),('M124','Sekrup penyetel injektor'),('M126','Nozzle retaining nut'),('M127','Sleeve injektor'),('M73','Seal bawah injektor'),('M70','Stud injektor'),('M71','Spacer injektor'),('M72','Mur injektor')]:
 oldnames=[n for n in base_info if n.startswith('SM_fuel_'+component+'_')];objects=[mesh(n,*base_mesh[n],steel) for n in oldnames];replacements.extend(oldnames);split_to_cylinders(objects,'INT-INJECTOR-'+component,component,label,['D01:p112-113'])
for component in ['M120','P51402-178']:
 objects=[o for o in parts if o.name.startswith('INT-INJECTOR-BORED-'+component+'-')];split_to_cylinders(objects,'INT-INJECTOR-'+component,component,'Nozzle berongga' if component=='M120' else 'Holder berongga',['D01:p112-113'],True)
for p in inventory:
 if p['id'].startswith('INT-INJECTOR-NEEDLE-'):p['subassembly']='injector-'+p['id'].split('-')[-1]
# Static pump internals split per-cylinder; dynamic followers retain exact source IDs.
for component,label in [('M110','Barrel pompa'),('M112','Control gear ring'),('M114','Spring seats pompa'),('M115','Delivery valve'),('M116','Delivery valve spring'),('M117','Delivery valve holder'),('M118','Impact plug screws'),('M77','Pengikat pompa')]:
 oldnames=[n for n in base_info if n.startswith('SM_fuel_'+component+'_')];objects=[mesh(n,*base_mesh[n],steel) for n in oldnames];replacements.extend(oldnames);split_to_cylinders(objects,'INT-FUEL-PUMP-'+component,component,label,['D01:p112'])
 for p in inventory:
  if p['id'].startswith('INT-FUEL-PUMP-'+component+'-'):p['subassembly']='fuel-pump-'+p['id'].split('-')[-1];p['shell']=component in ['M110','M117']
# Exact device maps; generated from authored cylinder assignment, never fuzzy runtime grouping.
subassemblies=[{'id':kind+'-%02d'%i,'name':label+' silinder %d'%i,'object_ids':[]} for kind,label in [('injector','Injektor'),('fuel-pump','Pompa injeksi')] for i in range(1,7)]
submap={s['id']:s for s in subassemblies}
for p,o in zip(inventory,parts):
 if p['group']!='fuel':continue
 if 'subassembly' not in p:
  bb=bounds(o);cx=(bb[0][0]+bb[1][0])/2;i=min(range(6),key=lambda k:abs(XC[k]-cx))+1;p['subassembly']='fuel-pump-%02d'%i
 p['subassembly_name']=submap[p['subassembly']]['name'];submap[p['subassembly']]['object_ids'].append(p['id'])
for name,bb in base_info.items():
 if name.startswith('SM_fuel_M113_') or name.startswith('SM_fuel_M74_'):
  cx=(bb[0][0]+bb[1][0])/2;i=min(range(6),key=lambda k:abs(XC[k]-cx))+1;submap['fuel-pump-%02d'%i]['object_ids'].append(name)
(P/'subassemblies.json').write_text(json.dumps({'schema_version':1,'scope':'exact injection device mapping','assemblies':subassemblies},indent=2))
# QA round1: conjugate teaching control gear/rack, clearance to real pump cavity.
for i,x in enumerate(XC,1):
 ids=['INT-FUEL-PUMP-M112-%02d'%i,'INT-FUEL-RACK-%02d'%i]
 old=[o for o in parts if o.name in ids];parts[:]=[o for o in parts if o not in old];inventory[:]=[p for p in inventory if p['id'] not in ids]
 for o in old:bpy.data.objects.remove(o,do_unlink=True)
 rp=.0265;module=2*rp/12;pitch=math.pi*module
 o=involute_gear('',(0,0,0),rp,.022,12,bronze)
 for v in o.data.vertices:
  q=G(v.co);v.co=B((x-q[1],1.452+q[0],.34+q[2]))
 subtract_cylinder_between(o,(x,1.43,.34),(x,1.475,.34),.019)
 record(o,ids[0],'fuel','M112','Control gear ring silinder %d · involute edukasi'%i,['D01:p112'],status='ILLUSTRATIVE',notes='Rack/gearringfunction documented;12tooth20deginvolute,pitchradius26.5mm,module4.4167mm fornonintersectingteachingpair, notOEMgearprofile/ratio. No cyclicrackoscillation.')
 inventory[-1]['subassembly']='fuel-pump-%02d'%i;inventory[-1]['subassembly_name']='Pompa injeksi silinder %d'%i
 body=box('',(x,1.452,.3793),(.12,.014,.014),bronze,.0003)
 for k in range(8):
  cx=x+(k-3.5)*pitch;ztip=.34+rp-module;zroot=.3724;half=pitch/4-.0003
  tiphalf=half-module*math.tan(math.radians(20));roothalf=half+(zroot-(.34+rp))*math.tan(math.radians(20))
  outline=[(cx-tiphalf,ztip),(cx+tiphalf,ztip),(cx+roothalf,zroot),(cx-roothalf,zroot)]
  vv=[(xx,y,zz) for y in [1.445,1.459] for xx,zz in outline];ff=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)];tooth=mesh('',vv,ff,bronze)
  bpy.context.view_layer.objects.active=body;m=body.modifiers.new('Fused rack tooth','BOOLEAN');m.operation='UNION';m.object=tooth;m.solver='EXACT';bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(tooth,do_unlink=True)
 record(body,ids[1],'fuel','M76','Rack bergigi silinder %d · pasangan involute'%i,['D01:p112'],status='ILLUSTRATIVE',notes='Eightdisplayrackteeth with20degreeslope andmatchingcircularpitch; clearanceforreferencepose. ActualOEMtravel/calibrationunknown.')
 inventory[-1]['subassembly']='fuel-pump-%02d'%i;inventory[-1]['subassembly_name']='Pompa injeksi silinder %d'%i
# Head gasket matching known model interfaces, estimated outer outline and clearances.
for i,x in enumerate(XC,1):
 id='INT-HEAD-GASKET-%02d'%i;old=next(o for o in parts if o.name==id);parts.remove(old);inventory[:]=[p for p in inventory if p['id']!=id];bpy.data.objects.remove(old,do_unlink=True)
 o=box('',(x,1.717,.005),(.34,.004,.39),bronze,.0003);subtract_cylinder_between(o,(x,1.70,0),(x,1.74,0),.1125)
 for dx,z in [(-.13,-.15),(.13,-.15),(-.13,.16),(.13,.16)]:subtract_cylinder_between(o,(x+dx,1.70,z),(x+dx,1.74,z),.0175)
 record(o,id,'head','P50501-003','Head gasket silinder %d · bore dan stud holes'%i,['D01:p97','D01:p419'],notes='Outer340×390mm followsmodelheadfootprint; bore225mmnominal; four35mmstudholes fitinherited34mmstuds. Pattern/clearanceestimated, OEMgasketpartunknown.')
# Port ownership is real glTF ancestry, not just an annotation.
bpy.context.view_layer.update()
for marker in port_markers:
 owner=bpy.data.objects.get(marker.get('carrier',''))
 if owner:
  world=marker.matrix_world.copy();marker.parent=owner;marker.matrix_world=world

# Bounded QA repair: same casting envelopes and documented estimated passages.
sys.path.insert(0,str(SOURCE))
from repair_interfaces import apply_repairs
apply_repairs(raw_heads=[value for name,value in base_mesh.items() if name.startswith("SM_head_M40_")])
