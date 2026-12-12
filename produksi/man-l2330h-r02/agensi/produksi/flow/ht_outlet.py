"""Illustrative MAN System 1 outlet collector, in glTF world metres. Blender 4.3."""
import math
import bpy
import bmesh
from mathutils import Vector

CYLINDERS = [-1.615, -1.245, -.875, -.505, -.135, .235]
Y, Z, R, BORE = 2.426, .261, .047, .040
X0, X1 = -1.84, .497
RI, RO = .0145, .019
REFS = ['D01:PDF253–254 System 1 common head outlet to HT thermostat',
        'D01:PDF421 spare-parts listing P50501-184 cooling water connection O-ring',
        'P01:official Mk3 CGI, top pipe/front downleg and fittings',
        'P20:STX/MAN family photograph; exact variant unknown']


def blender(p):
    return Vector((p[0], -p[2], p[1]))


def mesh(name, points, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata([blender(p) for p in points], [], faces)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def sweep(name, stations, mat, sides=24, end_y=None):
    """Annular transported rings with optional fishmouth at the final station."""
    vertices, faces, prev = [], [], None
    for k, (center, ri, ro) in enumerate(stations):
        p = Vector(center)
        before = p - Vector(stations[max(k-1, 0)][0])
        after = Vector(stations[min(k+1, len(stations)-1)][0]) - p
        tangent = (before.normalized() + after.normalized()).normalized()
        if prev is None:
            prev = Vector((0, 0, 1)) if abs(tangent.z) < .8 else Vector((1, 0, 0))
        u = (prev - tangent * prev.dot(tangent)).normalized()
        v = tangent.cross(u)
        prev = u
        for rad in (ri, ro):
            for j in range(sides):
                ang = j * math.tau / sides
                q = p + rad*(u*math.cos(ang) + v*math.sin(ang))
                if end_y is not None and k == len(stations)-1:
                    q.y = end_y(q.z)
                vertices.append(q)
    for k in range(len(stations)-1):
        for layer in (0, 1):
            i = (k*2 + layer)*sides
            for j in range(sides):
                b = (j+1)%sides
                faces.append((i+j, i+b, i+b+2*sides, i+j+2*sides))
    for k in (0, len(stations)-1):
        i = k*2*sides
        for j in range(sides):
            b = (j+1)%sides
            faces.append((i+j, i+b, i+b+sides, i+j+sides))
    o = mesh(name, vertices, faces, mat)
    for face in list(o.data.polygons)[:(len(stations)-1)*2*sides]:
        face.use_smooth = sides >= 16
    return o


def curve_path(corners, radius):
    """Circular fillets with shared-straight setbacks; return actual centerline."""
    v=[Vector(p) for p in corners]
    cornerspec=[]
    for a,mid,b in zip(v,v[1:],v[2:]):
        d0=(mid-a).normalized();d1=(b-mid).normalized()
        ang=math.acos(max(-1,min(1,d0.dot(d1))))
        cornerspec.append([ang, radius*math.tan(ang*.5)])
    for i,(a,b) in enumerate(zip(v,v[1:])):
        ids=[j for j in (i-1,i)if 0<=j<len(cornerspec)]
        total=sum(cornerspec[j][1]for j in ids)
        factor=min(1,(b-a).length*.96/total)if total else 1
        for j in ids:cornerspec[j][1]*=factor
    pts=[v[0]]
    for (a,mid,b),(ang,trim) in zip(zip(v,v[1:],v[2:]),cornerspec):
        if ang<.001:continue
        d0=(mid-a).normalized();d1=(b-mid).normalized()
        axis=d0.cross(d1).normalized()
        left=mid-d0*trim
        rad=trim/math.tan(ang/2)
        center=left+axis.cross(d0)*rad
        radial=left-center
        steps=max(2,math.ceil(ang/.185))
        pts.append(left)
        for j in range(1,steps+1):
            t=ang*j/steps
            pts.append(center+radial*math.cos(t)+axis.cross(radial)*math.sin(t))
    pts.append(v[-1])
    return [list(p) for p in pts]


def cylcut(obj, a, b, radius, count=40, operation='DIFFERENCE'):
    p, q = blender(a), blender(b)
    d = q-p
    bpy.ops.mesh.primitive_cylinder_add(vertices=count, radius=radius, depth=d.length, location=(p+q)*.5)
    tool = bpy.context.object
    tool.rotation_euler = d.to_track_quat('Z','Y').to_euler()
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new('Machined opening', 'BOOLEAN')
    mod.operation, mod.solver, mod.object = operation, 'EXACT', tool
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def build(parts, inv, ports, paths, paint, hardware, material):
    seal = material('Estimated compressed HT seal', (.070,.077,.071), .02)
    def add(obj, component, label, axis=None, shell=True, group='head', notes=''):
        parts.append(obj)
        inv.append(dict(id=obj.name, group=group, component=component, name=label, shell=shell,
                        status='ESTIMATED', source_refs=REFS, motion='static', flow_carrier=shell,
                        explosion={'axis':axis or [0,1,0], 'offset_m':.30},
                        basis='Educational System 1 outlet subset. Shape, dimensions, local placement and hardware arrangement estimated. '+notes))
        return obj

    def port(name, obj, point, radius):
        marker = bpy.data.objects.new(name, None)
        bpy.context.collection.objects.link(marker)
        marker.parent = obj
        marker.location = blender(point)
        marker.empty_display_size = .012
        ports[name] = {'anchor':name, 'owner':obj.name, 'position':list(point), 'radius_m':radius}

    def section(name, axis, center, levels, mat=paint, sides=24):
        stations=[]
        for pos,ri,ro in levels:
            p=list(center)
            p[axis]=pos
            stations.append((p,ri,ro))
        return sweep(name,stations,mat,sides)

    main = add(section('FLOW-HT-OUTLET-HEADER',0,(0,Y,Z),
                       [(X0,BORE,R),(X1,BORE,R)],sides=96),'COOL-HT-OUTLET',
               'Kolektor air HT bersama · enam kepala silinder')
    # Cast bosses provide planar mating faces. Fuse each boss into the shell
    # before cutting its communicating bore through the lower wall.
    compact_routes={}
    for i,x in enumerate(CYLINDERS,1):
        key='%02d'%i
        xx, xr = x+.089, x+.184
        # The aft head's X-outward port clears the actual rear injection shield.
        # The other five use their +Z service faces. Both placements estimated.
        axis, face, p = (2,.200,(xx,1.90,0)) if i<6 else (0,x+.170,(0,1.90,.105))
        xr = xr if i<6 else .463
        def axial_levels(seq):
            return [(face+v-.200,ri,ro) for v,ri,ro in seq]
        def at(pos):
            result=list(p);result[axis]=face+pos-.200;return result
        adapter=add(section('FLOW-HT-HEAD-ADAPTER-'+key,axis,p,
                  axial_levels([(.189,RI,.0220),(.192,RI,.0220),(.193,RI,.0197),(.197,RI,.0197),
                   (.198,RI,.0220),(.200,RI,.0220),(.201,RI,.026),(.204,RI,.026),
                   (.206,RI,.0275),(.214,RI,.0275),(.218,RI,.022),(.224,RI,RO)])),
                   'M50','Nipel keluar air HT dari kepala '+str(i), [1,0,0] if i==6 else [0,0,1])
        # A squeezed O-ring in the counterbored socket, retained independently.
        levels=[]
        for j in range(9):
            z=.1931+.0038*j/8
            thickness=.00123*math.sqrt(max(.0001,1-((z-.195)/.0019)**2))
            levels.append((z,.02094-thickness,.02094+thickness))
        add(section('FLOW-HT-HEAD-ORING-'+key,axis,p,axial_levels(levels),seal,20), 'P50501-184',
            'O-ring sambungan air pendingin kepala '+str(i),[1,0,0] if i==6 else [0,0,1],False)
        lower=[at(.224),(xx,1.90,Z),(xr,1.90,Z)] if i<6 else [
            at(.224),(xr,1.90,.105),(xr,1.90,Z)]
        line=curve_path([*lower,(xr,2.345,Z)],.024)
        add(sweep('FLOW-HT-HEAD-RISER-'+key,[(q,RI,RO)for q in line],paint),
            'M50','Cabang balik air HT kepala '+str(i))
        add(section('FLOW-HT-HEAD-UNION-'+key,1,(xr,0,Z),
                    [(2.345,RI,RO),(2.347,RI,.024),(2.349,RI,.027),
                     (2.355,RI,.027),(2.357,RI,.024),(2.358,RI,RO)],hardware,8),
            'COOL-HT-OUTLET','Mur sambungan cabang '+str(i))
        add(section('FLOW-HT-HEADER-SOCKET-'+key,1,(xr,0,Z),[
             (2.358,RI,RO),(2.361,RI,RO),(2.365,RI,.022),(2.369,RI,.0235)]),
            'COOL-HT-OUTLET','Dudukan cabang kolektor '+str(i))
        cylcut(main,(xr,2.369,Z),(xr,2.398,Z),.0235,40,'UNION')
        cylcut(main,(xr,2.355,Z),(xr,Y-.014,Z),RI,40)
        port('PORT_HT_HEAD_OUT_'+key,adapter,at(.189),RI)
        compact_routes[key]=dict(head=at(.160),adapter=at(.189),
            riser=line,union=[(xr,2.345,Z),(xr,2.358,Z)],socket=[(xr,2.358,Z),(xr,2.369,Z)],
            header_in=(xr,2.369,Z),header_axis=(xr,Y,Z))

    # Independent removable flange pairs with real bolt holes, gasket and
    # through studs. Flanges keep their own end faces for exploded inspection.
    def flange_pair(tag, at, axis, bore, root_radius, label):
        side=Vector(axis).normalized()
        center=Vector(at)
        u=Vector((0,1,0)) if abs(side.y)<.90 else Vector((1,0,0))
        v=side.cross(u).normalized()
        outer, pcd, hole=root_radius+.027,root_radius+.014,.0041
        def q(z):return center+side*z
        def levels(name, rows, mat=paint):
            return sweep(name,[(q(d),bore,ro)for d,ro in rows],mat,36)
        hw=[]
        for d,suffix in [(-1,'A'),(1,'B')]:
            profile=[(d*.014,root_radius),(d*.010,root_radius+.004),
                            (d*.010,outer-.0015),(d*.0085,outer),
                            (d*.0015,outer),(d*.0008,outer-.0007)]
            if d>0: profile.reverse()
            ob=add(levels('FLOW-HT-'+tag+'-FLANGE-'+suffix,profile),'COOL-HT-OUTLET',
                   'Flensa '+label+' '+suffix,list(side*d))
            hw.append(ob)
        g=add(levels('FLOW-HT-'+tag+'-GASKET',[(-.0008,root_radius+.005),
                   (.0008,root_radius+.005)],seal), 'COOL-HT-OUTLET','Gasket '+label,list(side))
        for k in range(6):
            ang=(k+.5)*math.tau/6
            h=center+pcd*(math.cos(ang)*u+math.sin(ang)*v)
            for ob in hw:cylcut(ob,h-side*.017,h+side*.017,hole,20)
            # One welded shank/head profile: six flats on the head, smaller
            # continuous shank through the hole (bolt thread pitch unmeasured).
            shaft=add(sweep('FLOW-HT-'+tag+'-BOLT-%02d'%(k+1),
                 [(h+d*side,.00001,rr) for d,rr in [(-.016,.0060),(-.0156,.0068),
                   (-.010,.0068),(-.010,.0036),(.013,.0036),(.014,.0030)]],hardware,6),
                 'COOL-HT-OUTLET','Baut sambungan '+label+' '+str(k+1),list(side),False)
            # Close the minute axial core of the bolt in generated geometry below.
            solidify_axis(shaft)
            nut=add(sweep('FLOW-HT-'+tag+'-NUT-%02d'%(k+1),
                 [(h+d*side,.0041,rr)for d,rr in[(.010,.0060),(.0104,.0068),
                 (.0134,.0068),(.014,.0060)]],hardware,6),'COOL-HT-OUTLET',
                 'Mur sambungan '+label+' '+str(k+1),list(side),False)
        return [q(-.014),q(-.0008),q(.0008),q(.014)]

    def solidify_axis(obj):
        # Collapse the tiny central rings to stations, removing degenerate faces.
        bm=bmesh.new();bm.from_mesh(obj.data)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000025)
        bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=.000015)
        bm.to_mesh(obj.data);bm.free();obj.data.update()

    f=flange_pair('FRONT', (X0-.014,Y,Z), (1,0,0),BORE,R,'siku depan')
    cap=add(section('FLOW-HT-HEADER-ENDCAP',0,(0,Y,Z),
                    [(X1,.00001,R),(X1+.002,.00001,R+.002),
                     (X1+.007,.00001,R+.002),(X1+.010,.00001,R-.001)]),
            'COOL-HT-OUTLET','Tutup buntu ujung kolektor', [1,0,0], False)
    solidify_axis(cap)
    # Sweep front run down from the overhead collector and back into a
    # flange interface, matching the visible dropped front run, not an OEM layout.
    elbow=curve_path([f[0],(-2.105,Y,Z),(-2.186,Y,.375),
       (-2.186,1.460,.375),(-2.280,1.460,.375)],.068)
    lead=add(sweep('FLOW-HT-FRONT-DOWNLEG',[(q,BORE,R)for q in elbow],paint,36),
             'COOL-HT-OUTLET','Pipa balik HT depan menuju termostat',[0,0,1])
    end=Vector(elbow[-1])
    fl=flange_pair('RETURN',end-Vector((.014,0,0)),(1,0,0),BORE,R,'batas balik HT')
    p=fl[0];end2=p-Vector((.033,0,0))
    stub=add(sweep('FLOW-HT-THERMOSTAT-INTERFACE',[(p,BORE,R),(end2,BORE,R)],paint),
             'COOL-HT-OUTLET','Nipel A masuk katup termostatik HT',[0,0,1],
             notes='Pipe flow ends at the physical receiving thermostat A inlet. Thermal modulation and the entire vessel system remain unverified.')
    port('PORT_HT_RETURN_TO_THERMOSTAT',stub,end2,BORE)
    from ht_valve_return import build_receiver
    receiving=build_receiver(end2,add,section,solidify_axis,port,paint,hardware,seal)
    # Marker on the suction elbow face where water enters the existing pump cover.
    eye=receiving['pump']['eye_line']
    pump_in=[-2.269,eye[1][1],eye[1][2]]
    port('PORT_HT_PUMP_SUCTION',bpy.data.objects['FLOW-HT-PUMP-SUCTION-ELBOW'],pump_in,.003)
    port('PORT_HT_COMMON_G2_RETURN',bpy.data.objects['FLOW-HT-LT-G2-INTERFACE'],receiving['G2_interface'],.034)
    # Values are serialized by the calling flow generator into the normal port file.
    paths['ht_outlet']={'branches':compact_routes,'front_joint':[list(q) for q in reversed(f)],
                         'downleg':elbow,'return_joint':[list(q)for q in reversed(fl)],
                         'terminal':[list(p),list(end2)],'receiving':receiving}
