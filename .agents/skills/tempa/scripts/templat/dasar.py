"""__JUDUL__ — definisi mesin Tempa (dibuat dari templat "dasar" pada __TANGGAL__).

STATUS BUKTI: BELUM ADA. Templat ini hanya contoh pola coran (rumah silinder bersirip, flens, boss
inspeksi, kaki, bed). Ganti setiap ukuran dengan bukti seri yang dibuat: foto/video, gambar potongan,
tabel dimensi pabrikan. Tulis di sini mana yang dari katalog (sebut sumbernya) dan mana yang ESTIMASI.

Frame dunia (meter): X = sumbu utama, Y ke atas (lantai y = 0), Z ke belakang; kamera bawaan di sisi -Z.
Mode potongan mempertahankan z >= 0 (CUT_PLANE). Langkah berikutnya: references/metode.md.
"""
import numpy as np
from sdf import *

ID = '__ID__'
TITLE = '__JUDUL__'
HS = 0.30           # tinggi sumbu dari lantai (ESTIMASI templat)
CUT_PLANE = ((0.0, 0.0, 1.0), 0.0)

L = 0.25            # setengah panjang rumah
R_BODY = 0.12       # jari-jari luar badan
T = 0.012           # tebal dinding
R_FL = 0.16         # jari-jari flens
T_FL = 0.02         # tebal flens


def _polar(x, y, z):
    yr = y - HS
    return yr, np.sqrt(yr * yr + z * z)


# ---- rumah (coran) --------------------------------------------------------------------
def rumah_luar(x, y, z):
    yr, rho = _polar(x, y, z)
    d = cyl2(rho, x, R_BODY, -L + T_FL, L - T_FL, 0.004)
    for s in (-1.0, 1.0):                                   # flens di kedua ujung, fillet 12 mm
        d = smin(d, cyl2(rho, x * s, R_FL, L - T_FL, L, 0.002), 0.012)
    ang = np.arctan2(z, yr)                                   # sirip melingkar (pengulangan sudut)
    sec = 2 * np.pi / 16
    al = np.mod(ang + sec / 2, sec) - sec / 2
    fin = box(x, rho * np.cos(al) - (R_BODY + 0.006), rho * np.sin(al), L - T_FL - 0.03, 0.008, 0.003, 0.002)
    fin = np.where((np.abs(np.abs(ang) - np.pi) < 0.6) | (np.abs(ang) < 0.3), BIG, fin)   # tanpa sirip di kaki/boss
    d = smin(d, fin, 0.004)
    d = smin(d, cyl(yr, x, z, 0.06, R_BODY - 0.02, R_BODY + 0.035, 0.003), 0.015)   # boss inspeksi atas
    for sz in (-1.0, 1.0):                                    # kaki: pad + web
        pad = boxb(x, yr, z * sz, -0.19, 0.19, -0.20, -0.182, 0.06, 0.15, 0.003)
        web = boxb(x, yr, z * sz, -0.17, 0.17, -0.19, -0.09, 0.07, 0.085, 0.003)
        d = smin(d, smin(pad, web, 0.008), 0.02)
    return d


def rumah_rongga(x, y, z):
    yr, rho = _polar(x, y, z)
    d = cyl2(rho, x, R_BODY - T, -L - 0.01, L + 0.01)
    return np.minimum(d, cyl(yr, x, z, 0.042, 0.0, R_BODY + 0.05))


def rumah(x, y, z):
    yr, rho = _polar(x, y, z)
    d = np.maximum(rumah_luar(x, y, z), -rumah_rongga(x, y, z))
    for s in (-1.0, 1.0):                                     # lubang baut flens
        d = np.maximum(d, -polar_holes(yr, z, x * s, 8, 0.14, 0.009, L - T_FL - 0.01, L + 0.01, np.pi / 8))
    d = np.maximum(d, -polar_holes(x, z, yr, 4, 0.05, 0.005, R_BODY, R_BODY + 0.04, np.pi / 4))
    for hx in (-0.15, 0.15):                                  # lubang baut kaki
        for sz in (-1.0, 1.0):
            d = np.maximum(d, -cyl(yr, x - hx, z * sz - 0.11, 0.008, -0.21, -0.17))
    return d


def rumah_mesin(x, y, z, nx, ny, nz):
    yr, rho = _polar(x, y, z)
    m = (np.abs(x) > L - 0.0008) & (np.abs(nx) > 0.85)      # muka flens
    m |= (yr > R_BODY + 0.0342) & (ny > 0.85)                 # dudukan tutup inspeksi
    m |= (yr < -0.1995) & (ny < -0.85)                        # telapak kaki
    return m


# ---- tutup inspeksi ---------------------------------------------------------------------
def tutup(x, y, z):
    yr, rho = _polar(x, y, z)
    d = cyl(yr, x, z, 0.066, R_BODY + 0.035, R_BODY + 0.047, 0.002)
    d = smin(d, cyl(yr, x, z, 0.025, R_BODY + 0.047, R_BODY + 0.06, 0.002), 0.006)   # pegangan
    return np.maximum(d, -polar_holes(x, z, yr, 4, 0.05, 0.005, R_BODY + 0.03, R_BODY + 0.05, np.pi / 4))


# ---- bed --------------------------------------------------------------------------------
def bed(x, y, z):
    d = boxb(x, y, z, -0.34, 0.34, 0.0, HS - 0.2, -0.2, 0.2, 0.006)
    d = np.maximum(d, -boxb(x, y, z, -0.30, 0.30, -0.01, HS - 0.215, -0.16, 0.16, 0.004))  # kantong terbuka di bawah
    for hx in (-0.29, 0.29):
        for hz in (-0.165, 0.165):
            d = np.maximum(d, -cyl(z - hz, y, x - hx, 0.01, -0.01, HS))
    return d


def stand_ins(x, y, z):
    """Baut/mur buatan viewer diwakili bentuk sederhana agar ikut memberi AO."""
    yr, rho = _polar(x, y, z)
    d = BIG
    for s in (-1.0, 1.0):
        d = np.minimum(d, cyl2(rho, x * s, 0.15, L, L + 0.012))
    return d


PARTS = [
    Part('rumah', rumah, (-L - 0.006, HS - 0.206, -0.2), (L + 0.006, HS + R_BODY + 0.04, 0.2), 0.0025, 40000,
         'cat_mesin', cavity=rumah_rongga, machined=rumah_mesin, cut=True, cut_target=26000),
    Part('tutup', tutup, (-0.07, HS + R_BODY + 0.03, -0.07), (0.07, HS + R_BODY + 0.064, 0.07), 0.0012, 6000,
         'cat_mesin', cut=True, cut_target=4000),
    Part('bed', bed, (-0.346, -0.004, -0.206), (0.346, HS - 0.196, 0.206), 0.003, 16000, 'cat_bed'),
]
AO_EXTRA = stand_ins

# Warna cat seri ini dari foto produk (ESTIMASI visual sampai ada bukti), contoh:
# PRESET_TAMBAHAN = {'cat___ID__': {'warna': '#6f8f7c', 'rough': 0.36, 'metal': 0.0, 'cc': 0.3, 'ccr': 0.25,
#                                   'grime': 0.45, 'bump': 0.16, 'mottle': 0.035, 'rvar': 0.2}}
