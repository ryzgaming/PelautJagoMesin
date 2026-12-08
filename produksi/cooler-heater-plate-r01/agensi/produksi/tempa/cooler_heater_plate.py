"""Tempa A — generic gasketed plate-and-frame exchanger.
Reference: owner photo for appearance; Alfa Laval explains type principles.
Every numeric input is an educational estimate, NOT manufacturer data.
X stack axis, Y up, Z transverse; cut plane keeps Z >= 0.
"""
from pathlib import Path
import json
import numpy as np
from sdf import *
ID = 'cooler_heater_plate'
TITLE = 'Plate Heat Exchanger'
CUT_PLANE = ((0.,0.,1.),0.)
DESIGN = json.loads((Path(__file__).resolve().parents[3]/'model/assets/design.json').read_text())
D=DESIGN['dimensions']
PORTS=[(p['y'],p['z']) for p in DESIGN['ports']]
N=D['plateCount']; PITCH=D['pitch']; HALF=D['plateThickness']/2
FRONT=-.048; REAR=FRONT+.013+(N-1)*PITCH+HALF+.003
PRESET_TAMBAHAN={'hx_blue':{'warna':'#244e80','rough':.43,'metal':0.,'cc':.16,'ccr':.35,'grime':.25,'bump':.13,'mottle':.025,'rvar':.14}}

# Existing bake hook: split shading normals at source planar surfaces. This
# preserves every source SDF/dimension and avoids interpolating curved bore/rim
# normals over broad flat triangles. The hook name is not an OEM finish claim.
MACHINED_PLANES={
 'frame':[(0,FRONT-.055,-1),(0,FRONT,1),(1,.10,-1),(1,1.14,1),(2,-.32,-1),(2,.32,1)],
 'pressure':[(0,REAR,-1),(0,REAR+.05,1),(1,.10,-1),(1,1.14,1),(2,-.32,-1),(2,.32,1)],
 'ports':[(0,FRONT-.154,-1),(0,FRONT-.13,1),(0,FRONT-.055,1)],
}

def holes(x,y,z,r,a,b):
    d=np.full_like(x,BIG)
    for cy,cz in PORTS: d=np.minimum(d,cyl(x,y-cy,z-cz,r,a,b))
    return d

def tie_holes(x,y,z,a,b):
    d=np.full_like(x,BIG)
    for cy in (.22,.45,.68,.91):
        for cz in (-.302,.302): d=np.minimum(d,cyl(x,y-cy,z-cz,.012,a,b))
    return d

def frame(x,y,z):
    outer=boxb(x,y,z,FRONT-.055,FRONT,.10,1.14,-.32,.32,.006)
    return sub(sub(outer,holes(x,y,z,D['portRadius'],FRONT-.08,FRONT+.01)),tie_holes(x,y,z,FRONT-.065,FRONT+.01))

def pressure(x,y,z):
    return sub(boxb(x,y,z,REAR,REAR+.05,.10,1.14,-.32,.32,.006),tie_holes(x,y,z,REAR-.01,REAR+.06))

def nozzle(x,y,z):
    d=np.full_like(x,BIG)
    for cy,cz in PORTS:
        rho=np.hypot(y-cy,z-cz)
        # Neck and flange have an open, continuous bore.
        outer=smin(cyl2(rho,x,.079,FRONT-.13,FRONT-.055,.003),
                   cyl2(rho,x,.104,FRONT-.154,FRONT-.13,.002),.008)
        outer=sub(outer,cyl2(rho,x,D['portRadius'],FRONT-.16,FRONT-.04))
        outer=sub(outer,polar_holes(y-cy,z-cz,x,8,.089,.0065,FRONT-.16,FRONT-.125,np.pi/8))
        d=np.minimum(d,outer)
    return d

def nozzle_cavity(x,y,z):
    return holes(x,y,z,D['portRadius'],FRONT-.16,FRONT-.04)

def feet(x,y,z):
    d=np.full_like(x,BIG)
    for xx in (FRONT-.03,REAR+.025):
        for zz in (-.22,.22):
            pad=boxb(x,y,z,xx-.065,xx+.065,0,.022,zz-.075,zz+.075,.004)
            web=boxb(x,y,z,xx-.026,xx+.026,.018,.13,zz-.035,zz+.035,.004)
            d=np.minimum(d,smin(pad,web,.009))
    return d

def support(x,y,z):
    return boxb(x,y,z,.40,.465,.03,1.17,-.055,.055,.005)

def carrying(x,y,z):
    return boxb(x,y,z,FRONT-.012,.465,1.01,1.065,-.025,.025,.003)

def guiding(x,y,z):
    return boxb(x,y,z,FRONT-.012,.465,.155,.190,-.025,.025,.003)

def plate_at(cx,sign):
    def field(x,y,z):
        # Corrugated mid-surface with a flat port neighborhood. Alternating
        # handedness gives visible chevrons; not a certified channel geometry.
        fade=np.clip((.25-np.abs(z))/.05,0,1)*np.clip((.39-np.abs(y-.61))/.045,0,1)
        for py,pz in PORTS:
            fade=fade*np.clip((np.hypot(y-py,z-pz)-.080)/.035,0,1)
        wave=sign*.0018*np.sin((y-.61+.65*np.abs(z))*2*np.pi/.052)*fade
        d=np.maximum(np.abs(x-cx-wave)-HALF,boxb(x*0,y,z,-1,1,.20,1.02,-.27,.27,.012))
        return sub(d,holes(x,y,z,D['portRadius']+.004,cx-.012,cx+.012))
    return field

# A channel admits the pair on one side of the plate. The other pair
# continues through the manifold, isolated by two annular seals.
# No OEM gasket pattern or pressure qualification is implied.
PORT_SEAL_INNER=D['portRadius']+.004
PORT_SEAL_OUTER=.075

def port_seals(x,y,z,a,b,indices):
    d=np.full_like(x,BIG)
    for i in indices:
        cy,cz=PORTS[i]
        rho=np.hypot(y-cy,z-cz)
        ring=sub(cyl2(rho,x,PORT_SEAL_OUTER,a,b),
                 cyl2(rho,x,PORT_SEAL_INNER,a-.004,b+.004))
        d=np.minimum(d,ring)
    return d

def end_seal_at(a,b):
    def field(x,y,z):
        return port_seals(x,y,z,a,b,range(4))
    return field

def gasket_at(cx,channel_index):
    def field(x,y,z):
        outer=boxb(x,y,z,cx-(PITCH-2*HALF)/2,cx+(PITCH-2*HALF)/2,.208,1.012,-.258,.258,.004)
        inner=boxb(x,y,z,cx-.009,cx+.009,.219,1.001,-.247,.247,.003)
        h=(PITCH-2*HALF)/2
        isolated=(2,3) if channel_index%2==0 else (0,1)
        return np.minimum(sub(outer,inner),port_seals(x,y,z,cx-h,cx+h,isolated))
    return field

PARTS=[
 Part('frame',frame,(FRONT-.062,.09,-.33),(FRONT+.007,1.15,.33),.003,18000,'hx_blue',cut=True,cut_target=11000),
 Part('pressure',pressure,(REAR-.007,.09,-.33),(REAR+.058,1.15,.33),.003,14000,'hx_blue',cut=True,cut_target=8500),
 Part('ports',nozzle,(FRONT-.161,.187,-.284),(FRONT-.048,1.033,.284),.0028,22000,'baja_tahan_karat',cavity=nozzle_cavity,cut=True,cut_target=13000),
 Part('feet',feet,(-.15,-.006,-.31),(.31,.14,.31),.003,9000,'hx_blue'),
 Part('support',support,(.394,.024,-.061),(.471,1.176,.061),.003,5000,'hx_blue'),
 Part('carrying',carrying,(FRONT-.018,1.004,-.031),(.471,1.071,.031),.0025,3500,'baja_seng'),
 Part('guiding',guiding,(FRONT-.018,.149,-.031),(.471,.196,.031),.0025,3500,'baja_seng'),
]
for i in range(N):
    cx=FRONT+.013+i*PITCH
    PARTS.append(Part(f'plate_{i+1:02}',plate_at(cx,1 if i%2==0 else -1),
        (cx-.008,.194,-.276),(cx+.008,1.026,.276),.00165,9000,'baja_tahan_karat',ao='self',cut=True,cut_target=5000))
    if i<N-1:
        gx=cx+PITCH/2
        PARTS.append(Part(f'gasket_{i+1:02}',gasket_at(gx,i),(gx-.009,.202,-.264),(gx+.009,1.018,.264),.0015,5000,'gasket',ao='self',cut=True,cut_target=3000))

# The fixed frame and blind pressure plate terminate the port manifolds.
# Rings span the existing axial gaps; they do not create another flow channel.
for name,a,b,h in [
    ('gasket_end_front',FRONT,FRONT+.013-HALF,.0015),
    ('gasket_end_rear',REAR-.003,REAR,.001)]:
    PARTS.append(Part(name,end_seal_at(a,b),(a-3*h,.217,-.253),
        (b+3*h,1.003,.253),h,5500,'gasket',ao='self',cut=True,cut_target=3200))
