"""Modeled System 1 bypass and LO cooler makeup to the existing HT impeller eye."""
import math,bpy
from mathutils import Vector
from ht_outlet import blender,sweep,curve_path,cylcut

def build_pump_return(bport,add,section,cap_axis,paint,metal,seal):
    rx,hy,ztee=-2.311,1.146,.045
    ti,to=.030,.036
    def register(o,c,label,axis=None,shell=True):
        return add(o,c,label,axis or [0,0,1],shell,'front',
                   'System 1 mixing relationship per D01 p253–254. Socket/route locations and diameters fit teaching geometry.')
    def tube(id,pts,ri,ro,component,label):
        return register(sweep(id,[(p,ri,ro) for p in pts],paint,28),component,label)
    a=curve_path([bport,(bport[0],1.268,bport[2]),(rx,hy,.334),
                  (rx,hy,.235),(rx,hy,.102)],.056)
    tube('FLOW-HT-BYPASS-RETURN',a,ti,to,'COOL-HT-THERMOSTAT','Pipa resirkulasi termostat B')
    def solid(a,b,r):
        a,b=blender(a),blender(b)
        bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=(b-a).length,location=(a+b)/2)
        o=bpy.context.object;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
        return o
    def boolean(o,tool,op):
        bpy.context.view_layer.objects.active=o
        m=o.modifiers.new(op,'BOOLEAN');m.operation=op;m.solver='EXACT';m.object=tool
        bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(tool,do_unlink=True)
    first,last=.102,-.020
    lt_start=rx-.062
    tee=solid((rx,hy,first),(rx,hy,last),to)
    boolean(tee,solid((lt_start,hy,ztee),(rx,hy,ztee),.020),'UNION')
    boolean(tee,solid((rx,hy,first+.005),(rx,hy,last-.005),ti),'DIFFERENCE')
    boolean(tee,solid((lt_start-.005,hy,ztee),(rx,hy,ztee),.014),'DIFFERENCE')
    tee.name='FLOW-HT-PUMP-MIXING-TEE';tee.data.name=tee.name;tee.data.materials.append(paint)
    register(tee,'COOL-HT-PUMP','Tee pencampur balik B dan air LT keluar pendingin oli')
    # This is the water outlet at LOC port 2, distinct from the diagonally
    # paired oil ports on the service plate.
    makeup=curve_path([(-2.65,.94,-.10),(-2.65,.94,.004),(-2.65,1.018,ztee),
                       (-2.65,hy,ztee),(-2.551,hy,ztee),(lt_start,hy,ztee)],.042)
    tube('FLOW-HT-LOC-MAKEUP',makeup,.014,.020,'COOL-HT-PUMP',
         'Air LT keluar pendingin oli menuju isap pompa HT')
    py,pz=1.020,-.260
    pstn=[(-2.356,.00001,.044),(-2.353,.00001,.049),(-2.348,.030,.052),
          (-2.346,.045,.052),(-2.273,.045,.052),(-2.273,.045,.069),
          (-2.270,.044,.069),(-2.269,.044,.067)]
    chamber=register(section('FLOW-HT-PUMP-SUCTION-ELBOW',0,(rx,py,pz),pstn,paint,64),
                     'COOL-HT-PUMP','Rumah siku isap pompa HT · masuk aksial mengitari poros')
    cap_axis(chamber)
    cylcut(chamber,(rx,py+.035,pz),(rx,py+.058,pz),to,40,'UNION')
    cylcut(chamber,(rx,py+.075,pz),(rx,py+.025,pz),ti,40)
    suction=curve_path([(rx,hy,last),(rx,hy,pz),(rx,py+.058,pz)],.055)
    ob=sweep('FLOW-HT-PUMP-SUCTION-PIPE',[(p,ti,to)for p in suction],paint,40)
    register(ob,'COOL-HT-PUMP','Pipa campuran termostatik ke mata isap pompa')
    # The four fasteners enter the existing pressure cover. Hole depths and
    # bolt circle are teaching estimates; bolt ends stop before the impeller.
    for i in range(4):
        theta=(i+.5)*math.tau/4
        y=py+.061*math.cos(theta);z=pz+.061*math.sin(theta)
        cylcut(chamber,(-2.282,y,z),(-2.266,y,z),.0039,20)
        ob=section('FLOW-HT-PUMP-SUCTION-BOLT-%02d'%(i+1),0,(0,y,z),[
          (-2.280,.00001,.0060),(-2.279,.00001,.0066),
          (-2.273,.00001,.0066),(-2.273,.00001,.00345),
          (-2.264,.00001,.00345),(-2.263,.00001,.0030)],metal,6)
        cap_axis(ob);register(ob,'COOL-HT-PUMP','Baut sambungan isap pompa '+str(i+1),[-1,0,0],False)
    register(section('FLOW-HT-PUMP-COVER-SEAL',0,(rx,py,pz),
              [(-2.261,.084,.098),(-2.260,.084,.098)],seal,56),
             'COOL-HT-PUMP','Gasket penutup pompa HT',[-1,0,0],False)
    register(section('FLOW-HT-PUMP-REAR-SEAL-PLATE',0,(rx,py,pz),
                [(-2.180,.0123,.099),(-2.175,.0123,.099),(-2.172,.013,.095)],paint,48),
             'COOL-HT-PUMP','Pelat belakang pompa HT di sisi poros',[1,0,0])
    return dict(bypass=a,makeup=makeup,tee_in=[rx,hy,first],tee_axis=[rx,hy,ztee],
                tee_out=[rx,hy,last],tee_makeup=[lt_start,hy,ztee],
                suction=suction,
                eye_line=[[rx,py+.058,pz],[rx,py+.028,pz],[-2.268,py+.028,pz],
                          [-2.256,py+.028,pz],[-2.238,py+.028,pz]])
