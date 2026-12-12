"""System 1 receiving thermostat and CAC outlet intersection, estimated physical layout."""
import math
from mathutils import Vector
from ht_outlet import sweep, cylcut, curve_path

def build_receiver(inlet, add, section, cap_axis, port, paint, metal, seal):
    xc,y,z=inlet[0]-.09,inlet[1],inlet[2]
    rad,inside=.071,.061
    center=(xc,y,z)
    x0, x1=xc-.098,inlet[0]
    def add_water(obj,label,component='COOL-HT-THERMOSTAT',shell=True,axis=None,notes=''):
        return add(obj,component,label,axis or [0,0,1],shell,'front',notes)
    main=add_water(section('FLOW-HT-THERMOSTAT-BODY',0,center,[
        (x0,.034,.042),(x0+.012,.034,.044),(xc-.063,.052,.063),
        (xc-.047,inside,rad),(xc+.047,inside,rad),(xc+.064,.050,.059),
        (x1-.011,.040,.048),(x1,.040,.047)],sides=64),
        'Rumah katup termostatik HT · A dari kepala, B resirkulasi, C ke G2',
        notes='D01 p253–254 establishes three-way A/B/C topology. Casing contour, access side and all dimensional/ported geometry are illustrative.')
    # D01 circuit B is a short, explicitly open model interface. The active HT
    # pump has a modeled discharge and no verified suction port for this return.
    cylcut(main,(xc,y+.049,z),(xc,y+.084,z),.040,40,'UNION')
    cylcut(main,(xc,y-.090,z),(xc,y-.039,z),.030,36)
    cylcut(main,(xc,y+.035,z),(xc,y+.093,z),.033,36)
    def barrel_y(qz,sign):
        # section on +X uses +Z as angular zero.
        dz=qz-z
        phi=math.acos(max(-1,min(1,dz/rad)));a=math.floor(phi*64/math.tau)*math.tau/64;b=a+math.tau/64
        f=(dz-rad*math.cos(a))/(rad*math.cos(b)-rad*math.cos(a))
        return y+sign*rad*((1-f)*math.sin(a)+f*math.sin(b))
    bypass=add_water(sweep('FLOW-HT-THERMOSTAT-B-PORT',[
        ((xc,y-.118,z),.030,.044),((xc,y-.113,z),.030,.044),
        ((xc,y-.109,z),.030,.0355),((xc,y-.088,z),.030,.0355),
        ((xc,y-.075,z),.030,.038)],paint,36,end_y=lambda a:barrel_y(a,-1)),
        'Port B katup HT · resirkulasi ke pompa','COOL-HT-THERMOSTAT',
        notes='Bypass returns via mixing tee to the modeled annular pump suction; exact serial-specific path unknown.')
    # Independent bonnet seals an actual hole. Its lower neck is coped to the
    # barrel and the compressed ring is on the flat upper seat.
    yt=y+.103
    seat=add_water(sweep('FLOW-HT-THERMOSTAT-BONNET-SEAT',[
        ((xc,yt,z),.033,.048),((xc,yt-.005,z),.033,.048),
        ((xc,yt-.012,z),.033,.040),((xc,y+.084,z),.033,.040)],paint,36), 'Dudukan tutup akses katup HT')
    add_water(section('FLOW-HT-THERMOSTAT-BONNET-SEAL',1,center,
                [(yt,.033,.045),(yt+.0018,.033,.045)],seal,32),
              'Seal tutup akses katup HT',shell=False)
    cover=add_water(section('FLOW-HT-THERMOSTAT-BONNET',1,center,
                    [(yt+.0018,.00001,.048),(yt+.008,.00001,.048),
                     (yt+.011,.00001,.042),(yt+.017,.00001,.036),
                     (yt+.020,.00001,.018)],paint,36),'Tutup akses katup HT',shell=False)
    cap_axis(cover)
    # Illustrative fixed-element silhouette. Source does not establish its
    # material, count, function by position, lift, or exact element technology.
    element=add_water(section('FLOW-HT-THERMOSTAT-ELEMENT',1,center,
        [(y-.021,.00001,.007),(y-.014,.00001,.011),(y+.020,.00001,.013),
         (y+.043,.00001,.009),(y+.055,.00001,.006),(yt+.0018,.00001,.006)],
         metal,24),'Elemen katup termostatik HT · ilustrasi statis','COOL-HT-THERMOSTAT-ELEMENT',
         False,notes='One static educational insert, not an OEM count, temperature calibration or actuator motion.')
    cap_axis(element)
    # Short C branch joins the actual existing CAC LT service-side outlet and
    # leaves as one common return towards G2. Do not infer the DN100 G2
    # flange pose from this component-scale interface.
    tx,ty,tz=-2.660,1.460,z
    tr,ti=.043,.034
    left,right=tx-.108,tx+.070
    tee=add_water(section('FLOW-HT-LT-RETURN-TEE',0,(tx,ty,tz),
        [(left,ti,tr),(right,ti,tr)],paint,64),'Tee saluran balik bersama HT–LT ke G2','COOL-HT-OUTLET')
    cylcut(tee,(tx,ty,tz-.072),(tx,ty,tz-.010),.025,40)
    # The LT nozzle comes from Z+.255; the tee wall uses a coped (-Z) inlet.
    # Rotate a Y-coped mesh to Z about the local center, preserving circular
    # profiles and positive winding. +X remains the longitudinal tee axis.
    # Build directly with an arc-trimmed last station via Blender Y/Z swap.
    from ht_outlet import mesh
    pts=[];faces=[];n=40
    sections=[(.255,.025,.033),(.265,.025,.033),(.270,.025,.030),
              (tz-.063,.025,.030),(tz-.043,.025,.032)]
    for k,(cz,ri,ro) in enumerate(sections):
        for radius in (ri,ro):
            for j in range(n):
                ang=j*math.tau/n
                dx,dy=radius*math.cos(ang),radius*math.sin(ang)
                actual=cz
                if k==len(sections)-1:
                    # Tee+X cross-section starts at Z-positive, then Y-negative.
                    # For the negative-Z side, sin(phi)=-dy/tr.
                    phi=math.acos(-1)-math.asin(-dy/tr)
                    a=math.floor(phi*64/math.tau)*math.tau/64;b=a+math.tau/64
                    f=(-dy/tr-math.sin(a))/(math.sin(b)-math.sin(a))
                    actual=tz+tr*((1-f)*math.cos(a)+f*math.cos(b))
                pts.append((tx+dx,ty+dy,actual))
    for k in range(len(sections)-1):
        for layer in (0,1):
            a=(2*k+layer)*n
            for j in range(n):
                b=(j+1)%n;faces.append((a+j,a+b,a+b+2*n,a+j+2*n))
    for k in (0,len(sections)-1):
        a=2*k*n
        for j in range(n):
            b=(j+1)%n;faces.append((a+j,a+b,a+b+n,a+j+n))
    lt=add_water(mesh('FLOW-HT-LT-CAC-RETURN-CONNECTOR',pts,faces,paint),
                 'Sambungan dari port LT air cooler ke tee balik','COOL-HT-OUTLET')
    for face in list(lt.data.polygons)[:(len(sections)-1)*2*n]:face.use_smooth=True
    pts=[[x0,y,z],[right,ty,tz]]
    add_water(sweep('FLOW-HT-THERMOSTAT-C-RETURN',[(p,ti,tr)for p in pts],paint,32),
              'Pipa C katup HT menuju tee balik air cooler','COOL-HT-OUTLET')
    end=add_water(section('FLOW-HT-LT-G2-INTERFACE',0,(0,ty,tz),
          [(left-.026,ti,tr+.007),(left-.020,ti,tr+.007),(left-.014,ti,tr),(left,ti,tr)],paint,40),
          'Batas pipa bersama menuju G2','COOL-HT-OUTLET',
          notes='Connection onwards to G2; this is not the unlocated vessel-side G2 DN100 flange.')
    from ht_pump_return import build_pump_return
    pump=build_pump_return((xc,y-.118,z),add,section,cap_axis,paint,metal,seal)
    return {'pump':pump,'A':list(inlet),'body_axis':[xc,y,z],'B':[xc,y-.118,z],
            'C':[x0,y,z],'C_line':pts,'tee_in':[right,ty,tz],'tee_axis':[tx,ty,tz],
            'CAC_LT_out':[tx,ty,.255],'G2_interface':[left-.026,ty,tz]}
