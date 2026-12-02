"""Perangkat SDF (signed distance field) untuk bentuk coran/mesin. Vektor numpy, satuan meter.

Nilai SDF: negatif di dalam benda, nol di permukaan, positif di luar. Semua fungsi menerima
array x, y, z yang bentuknya sama dan mengembalikan array jarak. Bentuk utuh disusun dengan
union/smooth-union (fillet otomatis), lalu dilubangi dengan sub() untuk rongga dan lubang baut.

Kerangka (frame) dan datum ditentukan oleh modul mesin di folder `mesin/`, bukan di sini.
"""
from dataclasses import dataclass, field
from typing import Callable, Optional, Tuple
import numpy as np

BIG = 10.0


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def sub(a, b, k=0.0):
    return smax(a, -b, k) if k > 0 else np.maximum(a, -b)


def box(px, py, pz, hx, hy, hz, r=0.0):
    qx = np.abs(px) - (hx - r)
    qy = np.abs(py) - (hy - r)
    qz = np.abs(pz) - (hz - r)
    out = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2)
    inn = np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0)
    return out + inn - r


def boxb(x, y, z, x0, x1, y0, y1, z0, z1, r=0.0):
    return box(x - (x0 + x1) / 2, y - (y0 + y1) / 2, z - (z0 + z1) / 2,
               (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, r)


def cyl(a, b, c, r, h0, h1, rr=0.0):
    """Capped cylinder: axial coordinate a in [h0,h1], radial from b,c (already centred)."""
    d_r = np.sqrt(b * b + c * c) - (r - rr)
    d_a = np.maximum((h0 + rr) - a, a - (h1 - rr))
    return (np.minimum(np.maximum(d_r, d_a), 0)
            + np.sqrt(np.maximum(d_r, 0) ** 2 + np.maximum(d_a, 0) ** 2) - rr)


def cyl2(rho, a, r, h0, h1, rr=0.0):
    d_r = rho - (r - rr)
    d_a = np.maximum((h0 + rr) - a, a - (h1 - rr))
    return (np.minimum(np.maximum(d_r, d_a), 0)
            + np.sqrt(np.maximum(d_r, 0) ** 2 + np.maximum(d_a, 0) ** 2) - rr)


def cone2(rho, a, a0, r0, a1, r1):
    """Capped cone in (rho, axial) half-plane, radius r0 at a0 and r1 at a1 (iq sdCappedCone)."""
    h = (a1 - a0) / 2.0
    qy = a - (a0 + a1) / 2.0
    qx = rho
    k1x, k1y = r1, h
    k2x, k2y = r1 - r0, 2.0 * h
    rsel = np.where(qy < 0, r0, r1)
    cax = qx - np.minimum(qx, rsel)
    cay = np.abs(qy) - h
    t = np.clip(((k1x - qx) * k2x + (k1y - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1)
    cbx = qx - k1x + k2x * t
    cby = qy - k1y + k2y * t
    s = np.where((cbx < 0) & (cay < 0), -1.0, 1.0)
    return s * np.sqrt(np.minimum(cax * cax + cay * cay, cbx * cbx + cby * cby))


def torus2(rho, a, R, r):
    return np.sqrt((rho - R) ** 2 + a * a) - r


def polar_holes(b, c, a, n, pcd_r, hole_r, a0, a1, phase=0.0):
    """n axial holes (along axis a) on a circle of radius pcd_r in the (b,c) plane."""
    ang = np.arctan2(c, b) - phase
    sector = 2 * np.pi / n
    ang = np.mod(ang + sector / 2, sector) - sector / 2
    rho = np.sqrt(b * b + c * c)
    lb = rho * np.cos(ang) - pcd_r
    lc = rho * np.sin(ang)
    return cyl(a, lb, lc, hole_r, a0, a1)


def tube_path(px, py, pz, pts, radii):
    """Distance to a chain of capsule segments with linearly varying radius."""
    d = np.full(px.shape, BIG, dtype=np.float32)
    for i in range(len(pts) - 1):
        ax, ay, az = pts[i]
        bx, by, bz = pts[i + 1]
        ra, rb = radii[i], radii[i + 1]
        bax, bay, baz = bx - ax, by - ay, bz - az
        l2 = bax * bax + bay * bay + baz * baz
        pax, pay, paz = px - ax, py - ay, pz - az
        t = np.clip((pax * bax + pay * bay + paz * baz) / l2, 0, 1)
        dx = pax - bax * t
        dy = pay - bay * t
        dz = paz - baz * t
        di = np.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t)
        d = np.minimum(d, di)
    return d


def bezier(p0, p1, p2, p3, n):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = map(np.asarray, (p0, p1, p2, p3))
    return ((1 - t) ** 3) * p0 + 3 * ((1 - t) ** 2) * t * p1 + 3 * (1 - t) * t * t * p2 + (t ** 3) * p3


def cut_by_plane(f, normal=(0.0, 0.0, 1.0), offset=0.0):
    """Potong benda dengan bidang: sisi yang dipertahankan adalah dot(normal, p) + offset >= 0."""
    nx, ny, nz = normal
    return lambda x, y, z: np.maximum(f(x, y, z), -(nx * x + ny * y + nz * z + offset))


@dataclass
class Part:
    """Satu bagian yang di-mesh dari SDF.

    name      : ID stabil (dipakai viewer, GLB dan laporan)
    sdf       : fungsi jarak bagian ini (frame dunia, atau frame lokal bila frame='local')
    bmin/bmax : kotak batas grid (meter, frame yang sama dengan sdf), beri ruang 3-6 mm
    h         : ukuran voxel (meter). Dinding tipis butuh h <= tebal/2.5
    target    : jumlah segitiga setelah simplifikasi (paket penuh)
    preset    : nama preset material di references/preset-material.json
    cavity    : SDF rongga basah (permukaan dalam diberi zona besi cor kasar)
    machined  : fungsi (x,y,z,nx,ny,nz)->bool untuk muka mesin (flens, dudukan)
    cut       : buat juga varian '<name>_cut' untuk mode potongan
    frame     : 'world' atau 'local' (bagian berputar; origin = posisi sumbu di dunia)
    ao        : 'scene' (AO dari seluruh rakitan) atau 'self' (AO dari dirinya sendiri)
    self_extra: SDF tambahan (frame lokal) untuk AO 'self', mis. poros yang menembus impeller
    in_cut_scene: False bila bagian disembunyikan di mode potongan (mis. tutup kopling)
    """
    name: str
    sdf: Callable
    bmin: Tuple[float, float, float]
    bmax: Tuple[float, float, float]
    h: float
    target: int
    preset: str
    cavity: Optional[Callable] = None
    machined: Optional[Callable] = None
    cut: bool = False
    cut_target: Optional[int] = None
    frame: str = 'world'
    origin: Tuple[float, float, float] = (0.0, 0.0, 0.0)
    ao: str = 'scene'
    self_extra: Optional[Callable] = None
    in_cut_scene: bool = True
    notes: dict = field(default_factory=dict)
