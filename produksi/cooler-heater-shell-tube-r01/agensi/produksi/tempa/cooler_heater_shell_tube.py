"""Tempa A — horizontal fixed-tubesheet exchanger, straight one-pass tubes.
Owner photo is appearance evidence only; ASHRAE describes generic construction.
All dimensions, counts and materials are educational estimates.
X tube axis, Y up, Z transverse, cut plane keeps Z >= 0.
"""
from pathlib import Path
import json
import numpy as np
from sdf import *
ID = 'cooler_heater_shell_tube'
TITLE = 'Shell-and-Tube Cooler / Heater'
CUT_PLANE=((0.,0.,1.),0.)
DESIGN=json.loads((Path(__file__).resolve().parents[3]/'model/assets/design.json').read_text())
D=DESIGN['dimensions']
L=D['halfLength']; H=D['axisHeight']; R=D['shellOuterRadius']; RI=D['shellInnerRadius']
HEAD_SEAL_GAP=.005
# Further simplification collapses the narrow upper nozzle openings.
KEEP_FULL_IN_LITE = {"shell"}
# Axis, coordinate and outward sign of planar flange faces. Keep their
# normals independent from bolt bores, rounded rims and cut surfaces.
MACHINED_PLANES = {
    'shell': [(0, -L, -1), (0, L, 1), (1, H + R + .11, 1), (1, H + R + .085, -1)]
}
for side, name in [(-1, 'front'), (1, 'rear')]:
    MACHINED_PLANES['head_' + name] = [
        (0, side * (L + .027 + HEAD_SEAL_GAP), -side),
        (0, side * (L + .055), side),
        (0, side * 1.224, -side),
        (0, side * 1.25, side),
    ]

TR=D['tubeOuterRadius']; TI=D['tubeInnerRadius']; P=D['tubePitch']
CENTERS=[(H+P*(q+r/2),P*np.sqrt(3)*r/2) for q in range(-3,4) for r in range(-3,4) if abs(q+r)<=3]
PRESET_TAMBAHAN={'hx_gray':{'warna':'#707d84','rough':.48,'metal':0.,'cc':.12,'ccr':.4,'grime':.25,'bump':.10,'mottle':.022,'rvar':.13}}

def radial(y,z): return np.hypot(y-H,z)
def tubeholes(x,y,z,r,a,b):
    d=np.full_like(x,BIG)
    for cy,cz in CENTERS: d=np.minimum(d,cyl(x,y-cy,z-cz,r,a,b))
    return d

def shell_cav(x,y,z):
    d=cyl2(radial(y,z),x,RI,-L-.012,L+.012)
    for xx in (-.69,.69): d=np.minimum(d,cyl(y,x-xx,z,.048,H,H+R+.14))
    return d

def shell_body(x,y,z):
    rho=radial(y,z)
    d=cyl2(rho,x,R,-L,L,.003)
    for s in (-1,1): d=smin(d,cyl2(rho,x*s,.246,L-.036,L,.004),.007)
    for xx in (-.69,.69):
        nozzle=smin(cyl(y,x-xx,z,.061,H+R-.04,H+R+.11,.004),
                    cyl(y,x-xx,z,.091,H+R+.085,H+R+.11,.003),.008)
        d=smin(d,nozzle,.012)
        d=sub(d,polar_holes(x-xx,z,y,8,.076,.0065,H+R+.08,H+R+.12,np.pi/8))
    d=sub(d,shell_cav(x,y,z))
    for s in (-1,1): d=sub(d,polar_holes(y-H,z,x*s,12,.226,.0075,L-.045,L+.01,np.pi/12))
    return d

def sheet_at(s):
    def field(x,y,z):
        ax=x*s
        d=cyl2(radial(y,z),ax,.246,L,L+.027,.001)
        d=sub(d,tubeholes(x,y,z,TR+.0005,-1.3,1.3))
        return sub(d,polar_holes(y-H,z,ax,12,.226,.0075,L-.01,L+.04,np.pi/12))
    return field

def head_cav_at(s):
    def field(x,y,z):
        ax=x*s; rho=radial(y,z)
        return np.minimum(np.minimum(cyl2(rho,ax,RI,L+.018,L+.133),cone2(rho,ax,L+.12,RI,L+.245,.055)),
                          cyl2(rho,ax,.055,L+.22,1.29))
    return field

def head_at(s):
    def field(x,y,z):
        ax=x*s; rho=radial(y,z)
        d=smin(cyl2(rho,ax,.246,L+.027+HEAD_SEAL_GAP,L+.055,.004),
               cyl2(rho,ax,R,L+.05,L+.14,.003),.010)
        d=smin(d,cone2(rho,ax,L+.13,R,L+.25,.074),.006)
        d=smin(d,cyl2(rho,ax,.074,L+.24,1.25),.005)
        d=smin(d,cyl2(rho,ax,.104,1.224,1.25,.003),.006)
        d=sub(d,head_cav_at(s)(x,y,z))
        d=sub(d,polar_holes(y-H,z,ax,12,.226,.0075,L+.021,L+.06,np.pi/12))
        return sub(d,polar_holes(y-H,z,ax,8,.088,.0065,1.215,1.26,np.pi/8))
    return field

def head_seal_at(s):
    def field(x,y,z):
        ax=x*s
        rho=radial(y,z)
        a=L+.027; b=a+HEAD_SEAL_GAP
        return sub(cyl2(rho,ax,.212,a,b),cyl2(rho,ax,RI,a-.004,b+.004))
    return field

def baffle_at(xx,i):
    def field(x,y,z):
        d=cyl2(radial(y,z),x,RI-.003,xx-.004,xx+.004)
        # Alternate bottom and top windows; tube holes are real.
        d=np.maximum(d,(-1 if i%2==0 else 1)*(y-H)-D['baffleCut'])
        return sub(d,tubeholes(x,y,z,TR+.001,-1.3,1.3))
    return field

def saddles(x,y,z):
    d=np.full_like(x,BIG)
    for xx in (-.55,.55):
        pad=boxb(x,y,z,xx-.115,xx+.115,0,.026,-.24,.24,.005)
        web=boxb(x,y,z,xx-.065,xx+.065,.019,H-.035,-.22,.22,.006)
        web=sub(web,cyl2(radial(y,z),x,R-.0008,xx-.09,xx+.09))
        d=np.minimum(d,smin(pad,web,.008))
    return d

PARTS=[Part('shell',shell_body,(-L-.008,H-.256,-.256),(L+.008,H+R+.12,.256),.004,50000,'hx_gray',cavity=shell_cav,cut=True,cut_target=31000),
       Part('saddles',saddles,(-.67,-.007,-.25),(.67,H-.028,.25),.004,11000,'hx_gray')]
for s,name in [(-1,'front'),(1,'rear')]:
    a,b=sorted([s*(L-.007),s*(L+.034)])
    PARTS.append(Part('sheet_'+name,sheet_at(s),(a,H-.254,-.254),(b,H+.254,.254),.0025,17000,'baja_tahan_karat',cut=True,cut_target=10000))
    a,b=sorted([s*(L+.027-.005),s*(L+.027+HEAD_SEAL_GAP+.005)])
    PARTS.append(Part('seal_'+name,head_seal_at(s),(a,H-.219,-.219),
        (b,H+.219,.219),.0014,6000,'gasket',ao='self',cut=True,cut_target=3500))
    a,b=sorted([s*(L+.02),s*1.26])
    PARTS.append(Part('head_'+name,head_at(s),(a,H-.254,-.254),(b,H+.254,.254),.003,32000,'hx_gray',cavity=head_cav_at(s),cut=True,cut_target=19000))
for i,xx in enumerate(D['baffleX']):
    PARTS.append(Part(f'baffle_{i+1:02}',baffle_at(xx,i),(xx-.009,H-RI-.006,-RI-.006),(xx+.009,H+RI+.006,RI+.006),.002,10000,'baja_tahan_karat',ao='self',cut=True,cut_target=6500))
