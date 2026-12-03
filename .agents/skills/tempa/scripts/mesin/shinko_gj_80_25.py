"""Shinko GJ 80-25 (pompa sentrifugal end-suction horizontal) — contoh mesin untuk Tempa.

STATUS BUKTI: rekonstruksi visual. Yang berasal dari cuplikan katalog Shinko seri GJ (CL-100D/CL-114B):
bore isap 100 mm, bore buang 80 mm, putaran searah jarum jam dilihat dari penggerak, kolom mechanical
seal, sleeve SUS304, rumah bantalan, sumbat drain, tutup kopling (pompa horizontal), bed 4 lubang 19 mm.
Rangka motor 132M dibaca dari tabel dimensi yang tata letaknya kurang jelas (perlu dicek).
Semua bentuk dan ukuran lain ESTIMASI: bentuk volute, flens buang di atas sumbu, diameter impeller kelas
250 mm (tafsiran kode "-25"), warna cat, material, pipa/katup/manometer instalasi contoh.

Frame dunia (meter): X = sumbu poros (pompa di -X, motor di +X), Y ke atas (lantai y = 0),
Z = sisi buang/belakang; kamera bawaan di sisi -Z. Mode potongan mempertahankan z >= 0.

Revisi B1 2026-12-02: mempertahankan datum, diameter bore, impeller dan antarmuka
rakitan. Memisahkan tutup/gasket terminal yang sebelumnya menyatu dengan coran motor;
memperbaiki batas grid coaming suction dan boss drain bed, serta ujung pipa buang
agar tidak dibentuk oleh clamp marching-cubes. Semua detail baru adalah ESTIMASI
rekonstruksi, bukan tambahan bukti OEM. Warna dasar mengikuti preset sumber.
"""
import numpy as np
from sdf import *

ID = 'shinko_gj_80_25'
TITLE = 'Pompa sentrifugal Shinko GJ 80-25 (rekonstruksi visual)'
HS = 0.34          # tinggi sumbu poros dari lantai (estimasi)
BED_TOP = 0.12     # tinggi permukaan bed (estimasi)
FLOOR_Y = 0.0
CUT_PLANE = ((0.0, 0.0, 1.0), 0.0)   # potongan: pertahankan z >= 0

# ---- hydraulic layout -------------------------------------------------------
R2 = 0.125      # impeller outer radius (class 250 impeller)
R3 = 0.132      # volute base circle
T = 0.010       # casing wall
r0, r1 = 0.010, 0.034   # volute section radius at tongue / throat
PHI_T = np.deg2rad(315.0)
BW = 0.024      # impeller chamber half width
Y_DF = 0.270    # discharge flange face above shaft centre

# shroud profile (impeller fluid-side front surface)
def x_in(rho):
    rr = np.clip(rho, 0.055, 0.125)
    return -0.011 - 0.037 * ((0.125 - rr) / 0.07) ** 1.6


def _polar(x, y, z):
    yr = y - HS
    rho = np.sqrt(yr * yr + z * z)
    phi = np.mod(np.arctan2(-z, yr), 2 * np.pi)
    return yr, rho, phi


def _volute(x, rho, phi):
    phip = np.mod(phi - PHI_T, 2 * np.pi)
    s = phip / (2 * np.pi)
    r = np.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * s)
    Rc = R3 + 0.6 * r
    dv = np.sqrt((rho - Rc) ** 2 + x * x)
    return dv, r, Rc, phip


Rc1 = R3 + 0.6 * r1
C0 = (0.0, HS + Rc1 * np.cos(PHI_T), -Rc1 * np.sin(PHI_T))
TAN = (0.0, -np.sin(PHI_T), -np.cos(PHI_T))
C1 = (0.0, C0[1] + 0.055 * TAN[1], C0[2] + 0.055 * TAN[2])
C3 = (0.0, HS + 0.255, 0.0)
C2 = (0.0, HS + 0.185, 0.0)
NOZ = bezier(C0, C1, C2, C3, 22)
NOZ_RE = np.linspace(r1 + T, 0.050, len(NOZ))
NOZ_RI = np.linspace(r1, 0.040, len(NOZ))
NOZ_I = np.vstack([NOZ, [[0.0, HS + 0.30, 0.0]]])
NOZ_RI2 = np.append(NOZ_RI, 0.040)


def casing_ext(x, y, z):
    yr, rho, phi = _polar(x, y, z)
    dv, r, Rc, phip = _volute(x, rho, phi)
    d = dv - (r + T)
    d = smin(d, cyl2(rho, x, R3 + T, -(BW + T), BW + T, 0.004), 0.02)
    d = smin(d, cone2(rho, x, -0.092, 0.066, -0.030, 0.142), 0.022)
    d = smin(d, cyl2(rho, x, 0.060, -0.112, -0.05), 0.014)
    # suction flange DN100 JIS10K (OD210, t18)
    d = smin(d, cyl2(rho, x, 0.105, -0.125, -0.107, 0.002), 0.006)
    # ribs on suction nozzle (top & bottom gussets)
    for sgn in (1.0, -1.0):
        ys = yr * sgn
        g = boxb(x, ys, z, -0.106, -0.03, 0.05, 0.15, -0.0045, 0.0045, 0.0015)
        ax, ay = -0.106, 0.064
        nx, ny = -0.735, 0.677
        g = np.maximum(g, (x - ax) * nx + (ys - ay) * ny)
        d = smin(d, g, 0.006)
    # discharge nozzle + flange DN80 (OD185, t18)
    d = smin(d, tube_path(x, y, z, NOZ, NOZ_RE), 0.02)
    d = smin(d, cyl(y - HS, x, z, 0.0925, Y_DF - 0.018, Y_DF, 0.002), 0.008)
    # back joint flange
    d = smin(d, cyl2(rho, x, 0.195, 0.030, 0.048, 0.002), 0.012)
    # feet
    for sz in (1.0, -1.0):
        pad = boxb(x, yr, z * sz, -0.036, 0.036, -0.22, -0.2, 0.068, 0.142, 0.003)
        web = boxb(x, yr, z * sz, -0.009, 0.009, -0.212, -0.15, 0.072, 0.138, 0.003)
        d = smin(d, smin(pad, web, 0.008), 0.02)
    # bosses: drain (bottom), gauge (front of discharge neck)
    d = smin(d, cyl(yr, x, z, 0.016, -0.207, -0.17, 0.002), 0.008)
    d = smin(d, cyl(z, x, yr - 0.215, 0.013, -0.068, -0.03, 0.0015), 0.008)
    # vent boss on volute crown (front side)
    d = smin(d, cyl(yr * 0.70711 - z * 0.70711, x, yr * 0.70711 + z * 0.70711, 0.012, 0.15, 0.186, 0.0015), 0.006)
    return d


def casing_cav(x, y, z):
    yr, rho, phi = _polar(x, y, z)
    dv, r, Rc, phip = _volute(x, rho, phi)
    c = dv - r
    # chamber: front wall follows impeller shroud, back open to cover
    xw = x_in(rho) - 0.009
    ch = np.maximum(np.maximum(xw - x, x - BW), rho - 0.134)
    ch = np.minimum(ch, cyl2(rho, x, 0.134, -0.012, BW))
    c = np.minimum(c, ch)
    c = np.minimum(c, cyl2(rho, x, 0.059, -0.066, -0.015))     # wear-ring bore
    c = np.minimum(c, cyl2(rho, x, 0.050, -0.14, -0.06))       # suction bore
    nz = tube_path(x, y, z, NOZ_I, NOZ_RI2)
    rw = Rc + r + 0.006
    nz = np.where(phip < np.pi / 2, np.maximum(nz, rw - rho), nz)  # tongue wall
    c = np.minimum(c, nz)
    c = np.minimum(c, cyl2(rho, x, 0.135, 0.0, 0.06))         # back opening
    c = np.minimum(c, cyl(yr, x, z, 0.0065, -0.25, -0.15))     # drain hole
    c = np.minimum(c, cyl(z, x, yr - 0.215, 0.0055, -0.09, 0.0))
    c = np.minimum(c, cyl(yr * 0.70711 - z * 0.70711, x, yr * 0.70711 + z * 0.70711, 0.005, 0.12, 0.2))
    return c


def casing_holes(x, y, z):
    yr, rho, phi = _polar(x, y, z)
    h = polar_holes(yr, z, x, 8, 0.0875, 0.0095, -0.14, -0.09, np.pi / 8)
    h = np.minimum(h, polar_holes(x, z, y - HS, 8, 0.075, 0.0095, Y_DF - 0.03, Y_DF + 0.01, np.pi / 8))
    h = np.minimum(h, polar_holes(yr, z, x, 10, 0.176, 0.0075, 0.034, 0.06, np.pi / 10))
    for sz in (1.0, -1.0):
        for hx in (-0.023, 0.023):
            h = np.minimum(h, cyl(yr, x - hx, z * sz - 0.105, 0.0068, -0.25, -0.19))
    return h


def casing(x, y, z):
    d = casing_ext(x, y, z)
    d = sub(d, casing_cav(x, y, z), 0.003)
    d = sub(d, casing_holes(x, y, z), 0.0015)
    return d


def casing_machined(x, y, z, nx, ny, nz):
    yr, rho, phi = _polar(x, y, z)
    m = (x < -0.1243) & (nx < -0.8)
    m |= (yr > Y_DF - 0.0007) & (ny > 0.8)
    # Rear joint flange mates the cover at x=.048, not the shoulder at .030.
    m |= (x > 0.0473) & (x < 0.0488) & (nx > 0.8) & (rho > 0.135)
    m |= (yr < -0.2193) & (ny < -0.8)
    m |= (yr < -0.2063) & (ny < -0.8) & (np.abs(z) < 0.03)
    m |= (z < -0.0673) & (nz < -0.8)
    return m


# ---- casing cover -------------------------------------------------------------
def cover(x, y, z):
    yr, rho, phi = _polar(x, y, z)
    d = cyl2(rho, x, 0.1345, 0.026, 0.049, 0.0015)
    d = np.minimum(d, cyl2(rho, x, 0.195, 0.048, 0.062, 0.0015))
    d = smin(d, cyl2(rho, x, 0.065, 0.055, 0.105, 0.002), 0.012)
    ang = np.arctan2(z, yr)
    for a in (np.pi / 4, 3 * np.pi / 4, -np.pi / 4, -3 * np.pi / 4):
        u = yr * np.cos(a) + z * np.sin(a)
        v = -yr * np.sin(a) + z * np.cos(a)
        rb = boxb(x, u, v, 0.055, 0.095, 0.05, 0.16, -0.005, 0.005, 0.002)
        rb = np.maximum(rb, (x - 0.095) + (u - 0.065) * 0.28)
        d = smin(d, rb, 0.006)
    cav = cyl2(rho, x, 0.042, 0.034, 0.12)
    cav = np.minimum(cav, cyl2(rho, x, 0.030, 0.0, 0.04))
    d = sub(d, cav, 0.002)
    holes = polar_holes(yr, z, x, 10, 0.176, 0.0075, 0.04, 0.07, np.pi / 10)
    holes = np.minimum(holes, polar_holes(yr, z, x, 4, 0.059, 0.005, 0.09, 0.11, np.pi / 4))
    d = sub(d, holes, 0.001)
    return d


def cover_cav(x, y, z):
    yr, rho, phi = _polar(x, y, z)
    cav = cyl2(rho, x, 0.042, 0.034, 0.12)
    return np.minimum(cav, cyl2(rho, x, 0.030, 0.0, 0.04))


def cover_machined(x, y, z, nx, ny, nz):
    yr, rho, phi = _polar(x, y, z)
    m = (x < 0.0263) & (nx < -0.8)
    m |= (np.abs(x - 0.048) < 0.0008) & (nx < -0.8) & (rho > 0.135)
    m |= (x > 0.1047) & (nx > 0.8)
    m |= (rho < 0.1352) & (rho > 0.1335) & (np.abs(nx) < 0.3) & (x < 0.049)
    return m


# ---- bearing bracket + housing + foot ------------------------------------------
def bracket(x, y, z):
    yr, rho, phi = _polar(x, y, z)
    d = cyl2(rho, x, 0.195, 0.062, 0.076, 0.0015)
    d = smin(d, cone2(rho, x, 0.074, 0.166, 0.118, 0.112), 0.01)
    d = smin(d, cyl2(rho, x, 0.112, 0.10, 0.205, 0.003), 0.01)
    d = smin(d, cone2(rho, x, 0.19, 0.112, 0.232, 0.078), 0.012)
    d = smin(d, cyl2(rho, x, 0.078, 0.215, 0.33, 0.002), 0.01)
    d = smin(d, cyl2(rho, x, 0.083, 0.321, 0.33, 0.0015), 0.004)
    # foot: longitudinal web, transverse web, pad
    f = boxb(x, yr, z, 0.212, 0.308, -0.215, -0.05, -0.0075, 0.0075, 0.002)
    f = smin(f, boxb(x, yr, z, 0.248, 0.272, -0.215, -0.05, -0.047, 0.047, 0.002), 0.008)
    f = smin(f, boxb(x, yr, z, 0.204, 0.316, -0.22, -0.204, -0.066, 0.066, 0.003), 0.012)
    d = smin(d, f, 0.016)
    d = smin(d, cyl(yr, x - 0.27, z, 0.011, 0.07, 0.089, 0.0015), 0.006)              # grease boss
    d = smin(d, boxb(x, yr, z, 0.222, 0.300, -0.029, 0.029, -0.083, -0.06, 0.003), 0.006)  # plate pad
    cav = cyl2(rho, x, 0.097, 0.05, 0.199)
    cav = np.minimum(cav, cyl2(rho, x, 0.046, 0.214, 0.35))
    cav = np.minimum(cav, cyl2(rho, x, 0.031, 0.19, 0.23))
    d = sub(d, cav, 0.002)
    win = np.minimum(boxb(x, yr, z, 0.09, 0.19, -0.058, 0.058, -0.25, -0.03, 0.02),
                     boxb(x, yr, z, 0.09, 0.19, -0.058, 0.058, 0.03, 0.25, 0.02))
    d = sub(d, win, 0.004)
    holes = polar_holes(yr, z, x, 10, 0.176, 0.0075, 0.05, 0.09, np.pi / 10)
    for hx in (0.222, 0.298):
        for hz in (-0.047, 0.047):
            holes = np.minimum(holes, cyl(yr, x - hx, z - hz, 0.0065, -0.25, -0.19))
    holes = np.minimum(holes, polar_holes(yr, z, x, 6, 0.06, 0.0035, 0.31, 0.34, np.pi / 6))
    d = sub(d, holes, 0.001)
    return d


def bracket_cav(x, y, z):
    yr, rho, phi = _polar(x, y, z)
    cav = cyl2(rho, x, 0.097, 0.05, 0.199)
    cav = np.minimum(cav, cyl2(rho, x, 0.046, 0.214, 0.35))
    return np.minimum(cav, cyl2(rho, x, 0.031, 0.19, 0.23))


def bracket_machined(x, y, z, nx, ny, nz):
    yr, rho, phi = _polar(x, y, z)
    m = (x < 0.0623) & (nx < -0.8)
    m |= (yr < -0.2193) & (ny < -0.8)
    m |= (z < -0.0827) & (nz < -0.8)
    m |= (x > 0.3297) & (nx > 0.8)
    m |= (yr > 0.0887) & (ny > 0.8)
    return m


# ---- impeller (LOCAL frame: origin on shaft axis at impeller centre) -------------
ZV = 6
BETA = np.deg2rad(24.0)


def impeller_local(x, yr, z):
    rho = np.sqrt(yr * yr + z * z)
    th = np.arctan2(-z, yr)
    d = cyl2(rho, x, R2, 0.011, 0.017, 0.0015)                       # back shroud
    hub = np.minimum(cone2(rho, x, -0.045, 0.024, -0.004, 0.034), cyl2(rho, x, 0.034, -0.01, 0.022, 0.002))
    d = smin(d, hub, 0.01)
    xi = x_in(rho)
    fs = np.abs(x - (xi - 0.0025)) - 0.0025
    fs = np.maximum(fs, np.maximum(0.054 - rho, rho - R2))
    d = np.minimum(d, fs)
    neck = np.maximum(np.abs(rho - 0.0535) - 0.0035, np.maximum(-0.062 - x, x + 0.044))
    d = smin(d, neck, 0.004)
    # vanes (backward curved log spiral, rotation sense = +phi)
    rr = np.maximum(rho, 1e-4)
    psi = th + (1.0 / np.tan(BETA)) * np.log(np.maximum(rr / 0.046, 1e-3))
    sec = 2 * np.pi / ZV
    u = np.mod(psi, sec)
    u = np.minimum(u, sec - u)
    dv = rr * u * np.sin(BETA) - 0.0024
    xlo = x_in(np.maximum(rho, 0.056))
    dv = np.maximum(dv, np.maximum(xlo - 0.001 - x, x - 0.0115))
    dv = np.maximum(dv, np.maximum(0.044 - rho, rho - (R2 - 0.0012)))
    d = smin(d, dv, 0.0025)
    bore = cyl2(rho, x, 0.0176, -0.08, 0.05)
    key = boxb(x, yr, z, -0.08, 0.05, 0.0, 0.0215, -0.005, 0.005)
    d = sub(d, np.minimum(bore, key), 0.0008)
    return d


# ---- motor 132M -----------------------------------------------------------------
def motor(x, y, z):
    yr, rho, phi = _polar(x, y, z)
    d = cyl2(rho, x, 0.106, 0.488, 0.868, 0.003)
    ang = np.arctan2(z, yr)
    nf = 44
    sec = 2 * np.pi / nf
    al = np.mod(ang + sec / 2, sec) - sec / 2
    u = rho * np.cos(al)
    v = rho * np.sin(al)
    fin = box(x - 0.68, u - 0.1135, v, 0.183, 0.0175, 0.0022, 0.0018)
    bottom = np.abs(np.abs(ang) - np.pi) < 0.62
    fin = np.where(bottom, BIG, fin)
    d = smin(d, fin, 0.004)
    # end shields
    d = smin(d, cyl2(rho, x, 0.119, 0.458, 0.497, 0.008), 0.006)
    d = smin(d, cyl2(rho, x, 0.046, 0.447, 0.462, 0.003), 0.008)
    d = smin(d, cyl2(rho, x, 0.119, 0.86, 0.893, 0.008), 0.006)
    # fan cowl shell + rolled lip
    cow = np.maximum(np.abs(rho - 0.1255) - 0.002, np.maximum(0.885 - x, x - 0.985))
    d = np.minimum(d, cow)
    d = np.minimum(d, torus2(rho, x - 0.985, 0.1255, 0.0032))
    # feet
    for sz in (1.0, -1.0):
        pad = boxb(x, yr, z * sz, 0.522, 0.752, -0.132, -0.114, 0.083, 0.134, 0.003)
        web = boxb(x, yr, z * sz, 0.53, 0.744, -0.122, -0.06, 0.06, 0.095, 0.004)
        d = smin(d, smin(pad, web, 0.01), 0.014)
    # Cast terminal housing only. Lid and gasket are independent physical meshes.
    tb = boxb(x, yr, z, 0.612, 0.738, 0.09, 0.168, -0.062, 0.062, 0.008)
    d = smin(d, tb, 0.008)
    d = smin(d, cyl(z, x - 0.675, yr - 0.13, 0.017, -0.086, -0.06, 0.002), 0.005)
    # eyebolt
    eb = np.sqrt((np.sqrt((x - 0.54) ** 2 + (yr - 0.168) ** 2) - 0.021) ** 2 + z * z) - 0.0062
    eb = np.minimum(eb, cyl(yr, x - 0.54, z, 0.0085, 0.1, 0.142))
    eb = np.minimum(eb, cyl(yr, x - 0.54, z, 0.016, 0.131, 0.139, 0.0015))
    d = smin(d, eb, 0.003)
    # nameplate pad
    d = smin(d, boxb(x, yr, z, 0.758, 0.852, -0.047, 0.047, -0.135, -0.09, 0.003), 0.006)
    holes = np.full(x.shape, BIG, dtype=np.float32)
    for hx in (0.547, 0.725):
        for hz in (-0.108, 0.108):
            holes = np.minimum(holes, cyl(yr, x - hx, z - hz, 0.0065, -0.2, -0.1))
    holes = np.minimum(holes, cyl(x, yr, z, 0.0195, 0.43, 0.47))
    d = sub(d, holes, 0.001)
    # Recess terminal housing above the motor frame; not a reconstructed wiring diagram.
    recess = boxb(x, yr, z, 0.622, 0.728, 0.115, 0.175, -0.050, 0.050, 0.004)
    d = sub(d, recess, 0.001)
    return d


def motor_terminal_gasket(x, y, z):
    # Thin joint visibly separates the removable cover from the cast housing.
    # Layout/thickness illustrative, not OEM; no invented electrical details.
    yr=y-HS
    outer = boxb(x, yr, z, 0.609, 0.741, 0.168, 0.170, -0.065, 0.065, 0.00045)
    inner = boxb(x, yr, z, 0.622, 0.728, 0.165, 0.174, -0.050, 0.050, 0.002)
    return sub(outer, inner)


def motor_terminal_lid(x, y, z):
    return boxb(x, y - HS, z, 0.606, 0.744, 0.170, 0.190, -0.068, 0.068, 0.003)


def motor_machined(x, y, z, nx, ny, nz):
    yr, rho, phi = _polar(x, y, z)
    m = (yr < -0.1313) & (ny < -0.8)
    m |= (x < 0.4473) & (nx < -0.8)
    m |= (z < -0.1347) & (nz < -0.8)
    return m


# ---- coupling guard (sheet steel) ------------------------------------------------
def guard(x, y, z):
    yr = y - HS
    top = np.sqrt(yr * yr + z * z) - 0.094
    side = np.abs(z) - 0.094
    s2 = np.where(yr >= 0, top, side)
    shell = np.abs(s2) - 0.0016
    shell = np.maximum(shell, np.maximum(-0.214 - yr, np.maximum(0.346 - x, x - 0.444)))
    inside = np.maximum(s2, -0.214 - yr)
    ends = np.minimum(np.abs(x - 0.3475) - 0.0016, np.abs(x - 0.4425) - 0.0016)
    ends = np.maximum(ends, inside)
    hole = np.where(x < 0.39, np.sqrt(yr * yr + z * z) - 0.03, np.sqrt(yr * yr + z * z) - 0.05)
    ends = np.maximum(ends, -hole)
    d = np.minimum(shell, ends)
    for sz in (1.0, -1.0):
        tab = boxb(x, yr, z * sz, 0.352, 0.438, -0.22, -0.2168, 0.0925, 0.12, 0.0008)
        d = np.minimum(d, tab)
    # stiffening bead along the crown
    bead = np.maximum(np.abs(np.sqrt(yr * yr + z * z) - 0.0955) - 0.0016, np.maximum(np.abs(z) - 0.012, -yr))
    bead = np.maximum(bead, np.maximum(0.35 - x, x - 0.44))
    d = np.minimum(d, bead)
    holes = np.full(x.shape, BIG, dtype=np.float32)
    for hx in (0.37, 0.42):
        for hz in (-0.108, 0.108):
            holes = np.minimum(holes, cyl(yr, x - hx, z - hz, 0.0045, -0.25, -0.2))
    return sub(d, holes)


# ---- common bed -----------------------------------------------------------------
BX0, BX1 = -0.045, 0.865


def bed(x, y, z):
    d = boxb(x, y, z, BX0, BX1, 0.0, BED_TOP, -0.20, 0.20, 0.004)
    rim_o = boxb(x, y, z, BX0, BX1, BED_TOP - 0.01, BED_TOP + 0.017, -0.20, 0.20, 0.004)
    rim_i = boxb(x, y, z, BX0 + 0.013, BX1 - 0.013, BED_TOP, BED_TOP + 0.05, -0.187, 0.187, 0.003)
    d = smin(d, sub(rim_o, rim_i, 0.002), 0.003)
    # base flange (bottom lip) for a fabricated look
    d = smin(d, boxb(x, y, z, BX0 - 0.012, BX1 + 0.012, 0.0, 0.014, -0.212, 0.212, 0.003), 0.004)
    xc = (BX0 + BX1) / 2
    for lx in (xc - 0.305, xc + 0.305):
        for sz in (1.0, -1.0):
            lug = boxb(x, y, z * sz, lx - 0.04, lx + 0.04, 0.0, 0.02, 0.19, 0.2325, 0.003)
            gus = boxb(x, y, z * sz, lx - 0.032, lx - 0.024, 0.0, 0.07, 0.19, 0.23, 0.0015)
            gus = np.maximum(gus, (y - 0.02) - (0.2325 - z * sz) * 1.2)
            gus2 = boxb(x, y, z * sz, lx + 0.024, lx + 0.032, 0.0, 0.07, 0.19, 0.23, 0.0015)
            gus2 = np.maximum(gus2, (y - 0.02) - (0.2325 - z * sz) * 1.2)
            d = smin(d, np.minimum(lug, np.minimum(gus, gus2)), 0.004)
    # motor riser rails
    for sz in (1.0, -1.0):
        d = smin(d, boxb(x, y, z * sz, 0.515, 0.762, BED_TOP - 0.005, HS - 0.132, 0.078, 0.138, 0.003), 0.006)
    # drain boss on the rim end
    d = smin(d, cyl(x, y - 0.06, z - 0.14, 0.014, BX0 - 0.02, BX0 + 0.005, 0.002), 0.004)
    holes = np.full(x.shape, BIG, dtype=np.float32)
    for lx in (xc - 0.305, xc + 0.305):
        for hz in (-0.2125, 0.2125):
            holes = np.minimum(holes, cyl(y, x - lx, z - hz, 0.0095, -0.05, 0.05))
    return sub(d, holes, 0.001)


# ---- installation pipework (galvanised) ------------------------------------------
def suction_pipe(x, y, z):
    yr = y - HS
    rho = np.sqrt(yr * yr + z * z)
    d = cyl2(rho, x, 0.105, -0.146, -0.128, 0.002)
    d = smin(d, cyl2(rho, x, 0.066, -0.162, -0.14, 0.002), 0.004)
    d = np.minimum(d, cyl2(rho, x, 0.0572, -0.362, -0.15))
    dx, dy = x + 0.362, y - (HS - 0.15)
    q = np.sqrt(dx * dx + dy * dy) - 0.15
    el = np.sqrt(q * q + z * z) - 0.0572
    el = np.maximum(el, np.maximum(dx, -dy))
    d = np.minimum(d, el)
    vr = np.sqrt((x + 0.512) ** 2 + z * z)
    d = np.minimum(d, cyl2(vr, y, 0.0572, -0.05, HS - 0.15))
    # weld beads
    d = np.minimum(d, torus2(rho, x + 0.362, 0.0572, 0.0042))
    d = np.minimum(d, torus2(vr, y - (HS - 0.15), 0.0572, 0.0042))
    d = np.minimum(d, torus2(rho, x + 0.1625, 0.0575, 0.0038))
    # deck penetration coaming
    d = np.minimum(d, sub(cyl2(vr, y, 0.082, -0.02, 0.03, 0.003), cyl2(vr, y, 0.064, -0.1, 0.1)))
    bore = np.minimum(cyl2(rho, x, 0.051, -0.37, -0.1), np.maximum(np.sqrt(q * q + z * z) - 0.051, np.maximum(dx - 0.01, -dy - 0.01)))
    bore = np.minimum(bore, cyl2(vr, y, 0.051, -0.2, HS - 0.14))
    d = sub(d, bore)
    d = sub(d, polar_holes(yr, z, x, 8, 0.0875, 0.0095, -0.16, -0.12, np.pi / 8))
    return d


def suction_cav(x, y, z):
    yr = y - HS
    rho = np.sqrt(yr * yr + z * z)
    dx, dy = x + 0.362, y - (HS - 0.15)
    q = np.sqrt(dx * dx + dy * dy) - 0.15
    vr = np.sqrt((x + 0.512) ** 2 + z * z)
    bore = np.minimum(cyl2(rho, x, 0.051, -0.37, -0.1), np.maximum(np.sqrt(q * q + z * z) - 0.051, np.maximum(dx - 0.01, -dy - 0.01)))
    return np.minimum(bore, cyl2(vr, y, 0.051, -0.2, HS - 0.14))


DY0 = HS + Y_DF  # discharge flange face (world y)
DISCHARGE_END = DY0 + 0.9  # preserve visible original installation length; explicit open annular end


def discharge_pipe(x, y, z):
    rho = np.sqrt(x * x + z * z)
    y0 = DY0 + 0.003
    d = cyl2(rho, y, 0.0925, y0, y0 + 0.018, 0.002)
    d = smin(d, cyl2(rho, y, 0.052, y0 + 0.012, y0 + 0.034, 0.002), 0.004)
    d = np.minimum(d, cyl2(rho, y, 0.0445, y0 + 0.02, y0 + 0.125))
    # flange below valve
    f2 = y0 + 0.125
    d = np.minimum(d, cyl2(rho, y, 0.0925, f2, f2 + 0.018, 0.002))
    d = smin(d, cyl2(rho, y, 0.052, f2 - 0.012, f2 + 0.004, 0.002), 0.004)
    # wafer butterfly valve body
    vb0 = f2 + 0.021
    body = cyl2(rho, y, 0.07, vb0, vb0 + 0.046, 0.004)
    neck = cyl(z, x, y - (vb0 + 0.023), 0.022, -0.125, -0.05, 0.002)
    neck = smin(neck, cyl(z, x, y - (vb0 + 0.023), 0.034, -0.128, -0.118, 0.002), 0.004)
    bot = cyl(z, x, y - (vb0 + 0.023), 0.016, 0.05, 0.088, 0.002)
    body = smin(body, smin(neck, bot, 0.001), 0.01)
    d = np.minimum(d, body)
    f3 = vb0 + 0.049
    d = np.minimum(d, cyl2(rho, y, 0.0925, f3, f3 + 0.018, 0.002))
    d = smin(d, cyl2(rho, y, 0.052, f3 + 0.012, f3 + 0.034, 0.002), 0.004)
    d = np.minimum(d, cyl2(rho, y, 0.0445, f3 + 0.02, DISCHARGE_END, 0.0006))
    d = np.minimum(d, torus2(rho, y - (y0 + 0.0345), 0.0447, 0.0036))
    d = np.minimum(d, torus2(rho, y - (f3 + 0.0345), 0.0447, 0.0036))
    d = np.minimum(d, torus2(rho, y - (f2 - 0.0125), 0.0447, 0.0036))
    d = sub(d, cyl2(rho, y, 0.04, y0 - 0.02, DY0 + 1.3))
    holes = polar_holes(x, z, y, 8, 0.075, 0.0095, y0 - 0.01, y0 + 0.03, np.pi / 8)
    holes = np.minimum(holes, polar_holes(x, z, y, 8, 0.075, 0.0095, f2 - 0.01, f3 + 0.03, np.pi / 8))
    d = sub(d, holes)
    return d


def suction_machined(x, y, z, nx, ny, nz):
    rho = np.sqrt((y-HS)**2 + z*z)
    return (np.abs(x + 0.128) < 0.001) & (nx > 0.8) & (rho > 0.052)


def discharge_machined(x, y, z, nx, ny, nz):
    rho = np.sqrt(x*x + z*z)
    return ((np.abs(y - (DY0+0.003)) < 0.001) & (ny < -0.8) & (rho > 0.041)) | ((np.abs(y-DISCHARGE_END)<0.001) & (ny>0.8) & (rho>0.04))


def discharge_cav(x, y, z):
    rho = np.sqrt(x * x + z * z)
    return cyl2(rho, y, 0.04, DY0 - 0.02, DY0 + 1.3)


# ---- simple stand-ins for the parts built in three.js (for AO only) ---------------
def stand_ins(x, y, z):
    yr = y - HS
    rho = np.sqrt(yr * yr + z * z)
    d = cyl2(rho, x, 0.02, -0.05, 0.392)
    d = np.minimum(d, cyl2(rho, x, 0.0625, 0.352, 0.436))
    d = np.minimum(d, cyl2(rho, x, 0.07, 0.33, 0.342))
    d = np.minimum(d, cyl2(rho, x, 0.075, 0.105, 0.117))
    d = np.minimum(d, cyl(z, x, yr - 0.215, 0.05, -0.135, -0.068))
    return d



# ---- daftar bagian untuk bake.py ---------------------------------------------------------
def _imp_self_extra(x, y, z):
    return np.sqrt(y * y + z * z) - 0.0175   # poros yang menembus hub impeller


PARTS = [
    Part('casing', casing, (-0.13, HS - 0.226, -0.212), (0.052, HS + 0.275, 0.212), 0.002, 52000, 'cat_mesin',
         cavity=casing_cav, machined=casing_machined, cut=True, cut_target=34000),
    Part('cover', cover, (0.022, HS - 0.2, -0.2), (0.11, HS + 0.2, 0.2), 0.0015, 16000, 'cat_mesin',
         cavity=cover_cav, machined=cover_machined, cut=True, cut_target=10000),
    Part('bracket', bracket, (0.058, HS - 0.224, -0.2), (0.336, HS + 0.2, 0.2), 0.002, 32000, 'cat_mesin',
         cavity=bracket_cav, machined=bracket_machined, cut=True, cut_target=20000),
    Part('motor', motor, (0.442, HS - 0.138, -0.14), (0.992, HS + 0.202, 0.14), 0.0015, 50000, 'cat_motor',
         machined=motor_machined),
    Part('motor_terminal_gasket', motor_terminal_gasket, (0.606, HS+0.165, -0.068), (0.744, HS+0.173, 0.068), 0.00065, 2400, 'gasket'),
    Part('motor_terminal_lid', motor_terminal_lid, (0.602, HS+0.166, -0.072), (0.748, HS+0.194, 0.072), 0.001, 6000, 'cat_motor'),
    Part('guard', guard, (0.343, HS - 0.222, -0.123), (0.447, HS + 0.1, 0.123), 0.001, 20000, 'cat_pelindung',
         in_cut_scene=False),
    Part('bed', bed, (-0.071, -0.005, -0.239), (0.884, 0.215, 0.239), 0.0018, 40000, 'cat_bed'),
    Part('suction', suction_pipe, (-0.601, -0.056, -0.112), (-0.122, HS + 0.112, 0.112), 0.002, 42000, 'cat_pipa',
         cavity=suction_cav, machined=suction_machined, cut=True, cut_target=26000),
    Part('discharge', discharge_pipe, (-0.10, DY0 - 0.003, -0.135), (0.10, DISCHARGE_END+0.006, 0.10), 0.002, 42000, 'cat_pipa',
         cavity=discharge_cav, machined=discharge_machined, cut=True, cut_target=26000),
    Part('impeller', impeller_local, (-0.066, -0.128, -0.128), (0.02, 0.128, 0.128), 0.001, 32000, 'perunggu',
         frame='local', origin=(0.0, HS, 0.0), ao='self', self_extra=_imp_self_extra),
]

# Bagian yang dibuat di viewer (poros, kopling, tutup bantalan, gland, manometer) diwakili
# bentuk sederhana agar ikut memberi bayangan celah (AO) pada bagian SDF di sekitarnya.
AO_EXTRA = stand_ins
