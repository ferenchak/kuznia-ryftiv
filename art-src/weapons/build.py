# Riftforge class weapons, authored in Blender (bpy 5.x). Rerun:  python3 art-src/weapons/build.py
# Writes raw GLBs to /tmp/weapons-raw, then compresses them with gltf-transform (meshopt) into public/models/weapons/
# and writes public/models/weapons/weapons.json ({id: {tip, sup?, nock?, str?, length, tris, parts}}).
# Every weapon is in the game's weapon frame (see src/weapons3d.ts): one unit = one arm length, the grip at the
# origin, +Z forward (barrel, blade, shaft), +Y up. Materials are named by role (metal, brass, leather, rune, steel,
# glass, string): the game swaps them for its per-tier materials, so the rune colour and Legendary gilding follow tier.
import os, sys, json, math, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix
from lib import (reset, mk, T, R, S, lathe, torus, band, wrap, prof, box, tube, seg_box, merge, trace, disc, dome,
                 apply_all, join, tris, PARTS, G2B, PI, _catmull)
from bake import bake

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = '/tmp/weapons-raw'
OUT = os.path.join(ROOT, 'public', 'models', 'weapons')
os.makedirs(RAW, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
P8 = PI / 8


def rbox(sx, sy, sz, mat, M, bev=None, seg=2):
    return mk('box', box(sx, sy, sz), mat, M, bev=bev if bev is not None else min(sx, sy, sz) * 0.3, seg=seg)


def rune_trace(path, n, w=0.014, h=0.008, pad=0.013):
    return mk('trace', trace(path, w, h, n, pad=pad), 'rune', bev=0.0, wn=False)


# =====================================================================================================  rifle
def rifle():
    D = T(0, 0.13, 0.03)  # design frame -> grip at the origin
    def at(x, y, z): return (D @ Vector((x, y, z, 1))).to_3d()
    # stock: a thick skeletal butt, leather cheek rest and butt pad, a brass spine plate, rune inlay
    mk('stock', prof([(-0.70, -0.20), (-0.60, -0.21), (-0.36, -0.12), (-0.20, -0.05), (-0.20, 0.11), (-0.32, 0.13), (-0.62, 0.115), (-0.70, 0.095)], 0.11), 'metal', D, bev=0.02, seg=3)
    mk('butt', prof([(-0.745, -0.215), (-0.69, -0.215), (-0.69, 0.105), (-0.745, 0.095)], 0.125), 'leather', D, bev=0.016, seg=2)
    rbox(0.09, 0.03, 0.26, 'leather', D @ T(0, 0.13, -0.47) @ R('X', 2.5), bev=0.012)
    rbox(0.07, 0.022, 0.36, 'brass', D @ T(0, -0.16, -0.5) @ R('X', -21), bev=0.008)
    for s in (1, -1):
        rune_trace([at(s * 0.057, -0.06, -0.6), at(s * 0.057, -0.06, -0.46), at(s * 0.057, 0.02, -0.38), at(s * 0.057, 0.02, -0.25)], (s, 0, 0))
    # receiver: chunky block, brass trim along the top edges, rune circuitry down both sides
    mk('recv', prof([(-0.22, -0.065), (0.52, -0.065), (0.57, -0.02), (0.57, 0.13), (0.51, 0.185), (-0.12, 0.185), (-0.22, 0.12)], 0.15), 'metal', D, bev=0.022, seg=3)
    for s in (1, -1):
        mk('trim', seg_box(at(s * 0.074, 0.155, -0.1), at(s * 0.074, 0.155, 0.47), 0.022, 0.012, (s, 0, 0)), 'brass', bev=0.004, seg=1)
        rune_trace([at(s * 0.077, 0.085, -0.15), at(s * 0.077, 0.085, 0.04), at(s * 0.077, 0.03, 0.1), at(s * 0.077, 0.03, 0.3), at(s * 0.077, 0.085, 0.36), at(s * 0.077, 0.085, 0.48)], (s, 0, 0))
        rune_trace([at(s * 0.077, -0.02, -0.12), at(s * 0.077, -0.02, 0.0)], (s, 0, 0), pad=0.011)
    # sight rail and rear sight
    rbox(0.06, 0.035, 0.34, 'brass', D @ T(0, 0.2, 0.17), bev=0.01)
    rbox(0.075, 0.075, 0.055, 'brass', D @ T(0, 0.23, 0.0), bev=0.014)
    # pistol grip (leather) with a brass cap, trigger guard and trigger
    mk('grip', prof([(-0.085, -0.05), (0.07, -0.05), (0.04, -0.14), (0.02, -0.31), (-0.12, -0.31), (-0.115, -0.14)], 0.1), 'leather', D, bev=0.018, seg=3)
    mk('gcap', prof([(-0.13, -0.295), (0.03, -0.295), (0.035, -0.335), (-0.135, -0.335)], 0.108), 'brass', D, bev=0.01)
    mk('guard', tube([at(0, -0.06, 0.21), at(0, -0.14, 0.19), at(0, -0.16, 0.12), at(0, -0.13, 0.05)], 0.012, 0.012, n=10, sides=6), 'brass', bev=0)
    mk('trig', prof([(0.1, -0.06), (0.13, -0.06), (0.115, -0.13), (0.095, -0.125)], 0.022), 'brass', D, bev=0.006)
    # curved magazine, brass well collar and base plate, a glowing charge window on each side
    mk('mag', prof([(0.21, -0.05), (0.34, -0.05), (0.36, -0.15), (0.39, -0.26), (0.43, -0.37), (0.28, -0.41), (0.245, -0.29), (0.225, -0.17)], 0.09), 'metal', D, bev=0.016, seg=3)
    rbox(0.11, 0.04, 0.17, 'brass', D @ T(0, -0.07, 0.28), bev=0.012)
    mk('mbase', prof([(0.265, -0.395), (0.44, -0.355), (0.455, -0.395), (0.275, -0.44)], 0.104), 'brass', D, bev=0.012)
    for s in (1, -1):
        mk('mwin', seg_box(at(s * 0.046, -0.11, 0.285), at(s * 0.046, -0.3, 0.33), 0.028, 0.008, (s, 0, 0)), 'rune', bev=0, wn=False)
    # octagonal barrel shroud with two engraved brass bands, a rune vent on top and three cyan slits each side
    Y = 0.07
    mk('shroud', lathe([(0, 0.52), (0.07, 0.52), (0.092, 0.55), (0.092, 0.64), (0.082, 0.66), (0.082, 1.0), (0.092, 1.02), (0.092, 1.08), (0.066, 1.12), (0, 1.12)], 8, phase=P8), 'metal', D @ T(0, Y, 0), bev=0.008)
    for z0 in (0.57, 1.02):
        mk('band', band(0.1, z0, z0 + 0.062, seg=8, phase=P8), 'brass', D @ T(0, Y, 0), bev=0.004)
    rbox(0.056, 0.016, 0.33, 'brass', D @ T(0, Y + 0.077, 0.83), bev=0.005, seg=1)
    rbox(0.028, 0.012, 0.29, 'rune', D @ T(0, Y + 0.088, 0.83), bev=0.0)
    for s in (1, -1):
        for z in (0.73, 0.83, 0.93):
            rbox(0.012, 0.03, 0.065, 'rune', D @ T(s * 0.075, Y, z) @ R('X', 28), bev=0.0)
    # barrel, muzzle brake with side ports and a rune ring, front sight post
    mk('barrel', lathe([(0, 1.1), (0.034, 1.1), (0.031, 1.32), (0, 1.32)], 10), 'metal', D @ T(0, Y, 0), bev=0.004)
    mk('brake', lathe([(0, 1.3), (0.05, 1.3), (0.06, 1.33), (0.06, 1.42), (0.046, 1.45), (0.03, 1.45), (0, 1.44)], 8, phase=P8), 'brass', D @ T(0, Y, 0), bev=0.006)
    for s in (1, -1):
        for z in (1.365, 1.405):
            rbox(0.02, 0.07, 0.022, 'metal', D @ T(s * 0.052, Y, z), bev=0.004, seg=1)
    mk('mring', torus(0.054, 0.008, 16, 6), 'rune', D @ T(0, Y, 1.31), bev=0, wn=False)
    rbox(0.022, 0.06, 0.032, 'brass', D @ T(0, Y + 0.115, 1.05), bev=0.006)
    return dict(tip=list(at(0, Y, 1.47)), sup=list(at(0, 0.0, 0.78)))


# =====================================================================================================  pistol
def pistol():
    D = T(0, 0.12, 0.07)
    def at(x, y, z): return (D @ Vector((x, y, z, 1))).to_3d()
    mk('slide', prof([(-0.12, 0.0), (0.5, 0.0), (0.535, 0.03), (0.535, 0.12), (0.5, 0.155), (-0.08, 0.155), (-0.12, 0.11)], 0.1), 'metal', D, bev=0.018, seg=3)
    mk('frame', prof([(-0.1, 0.005), (0.45, 0.005), (0.45, -0.035), (0.14, -0.05), (-0.1, -0.045)], 0.088), 'metal', D, bev=0.012)
    mk('grip', prof([(-0.095, -0.02), (0.1, -0.02), (0.045, -0.09), (0.005, -0.26), (-0.145, -0.26), (-0.125, -0.05)], 0.09), 'leather', D, bev=0.016, seg=3)
    mk('gcap', prof([(-0.155, -0.245), (0.012, -0.245), (0.017, -0.29), (-0.16, -0.29)], 0.098), 'brass', D, bev=0.01)
    mk('guard', tube([at(0, -0.03, 0.2), at(0, -0.095, 0.18), at(0, -0.105, 0.1), at(0, -0.07, 0.05)], 0.011, 0.011, n=10, sides=6), 'brass', bev=0)
    mk('trig', prof([(0.08, -0.04), (0.11, -0.04), (0.095, -0.1), (0.075, -0.095)], 0.02), 'brass', D, bev=0.005)
    Y = 0.075
    mk('comp', lathe([(0, 0.5), (0.048, 0.5), (0.054, 0.53), (0.054, 0.6), (0.04, 0.625), (0.024, 0.625), (0, 0.615)], 8, phase=P8), 'brass', D @ T(0, Y, 0), bev=0.006)
    mk('cring', torus(0.054, 0.008, 16, 6), 'rune', D @ T(0, Y, 0.565), bev=0, wn=False)
    for s in (1, -1):
        rune_trace([at(s * 0.052, 0.11, -0.06), at(s * 0.052, 0.11, 0.1), at(s * 0.052, 0.065, 0.15), at(s * 0.052, 0.065, 0.42)], (s, 0, 0), w=0.013)
        # rune eye on the grip, ringed in brass
        mk('eye', disc(at(s * 0.046, -0.15, -0.065), 0.024, 0.01, (s, 0, 0), seg=10), 'rune', bev=0, wn=False)
        mk('eyer', torus(0.03, 0.007, 12, 5), 'brass', D @ T(s * 0.046, -0.15, -0.065) @ R('Y', 90), bev=0, wn=False)
        for z in (-0.04, -0.015, 0.01):
            rbox(0.008, 0.07, 0.012, 'brass', D @ T(s * 0.051, 0.075, z), bev=0.0)
    rbox(0.06, 0.035, 0.04, 'brass', D @ T(0, 0.17, -0.05), bev=0.01)
    rbox(0.022, 0.03, 0.03, 'brass', D @ T(0, 0.17, 0.46), bev=0.006)
    rbox(0.04, 0.06, 0.045, 'brass', D @ T(0, 0.15, -0.13) @ R('X', 35), bev=0.01)
    return dict(tip=list(at(0, Y, 0.63)))


# =====================================================================================================  hammer
def hammer():
    mk('haft', lathe([(0, -0.4), (0.04, -0.4), (0.044, 0.0), (0.04, 1.32), (0, 1.32)], 8, phase=P8), 'metal', bev=0.006)
    mk('wrap', wrap(0.053, -0.25, 0.41, pitch=0.05, depth=0.011), 'leather', bev=0)
    mk('wrap2', wrap(0.051, 0.45, 0.71, pitch=0.05, depth=0.01), 'leather', bev=0)
    for z0, z1 in ((-0.31, -0.24), (0.4, 0.46), (0.7, 0.76)):
        mk('band', band(0.059, z0, z1, seg=12), 'brass', bev=0.003)
    mk('pommel', lathe([(0, -0.58), (0.03, -0.57), (0.068, -0.5), (0.074, -0.44), (0.05, -0.38), (0.042, -0.3), (0, -0.3)], 8, phase=P8), 'brass', bev=0.008)
    mk('pring', lathe([(0.06, -0.475), (0.078, -0.47), (0.078, -0.445), (0.06, -0.44)], 8, phase=P8), 'rune', bev=0, wn=False)
    # langets down the haft, riveted, and the brass socket
    for i in range(4):
        a = i * 90 + 45
        rbox(0.02, 0.014, 0.36, 'metal', R('Z', a) @ T(0, 0.04, 1.2), bev=0.005, seg=1)
        mk('rivet', dome((0, 0, 0), 0.011, 0.007, (0, 1, 0), seg=6, rings=2), 'brass', R('Z', a) @ T(0, 0.047, 1.1), bev=0)
    mk('socket', lathe([(0, 1.26), (0.05, 1.26), (0.06, 1.3), (0.095, 1.4), (0.1, 1.43), (0, 1.43)], 8, phase=P8), 'brass', bev=0.008)
    # the head: octagonal, flared striking faces with a raised boss, engraved bands, a rune ring and cross glyphs
    H = T(0, 0, 1.6)
    mk('head', lathe([(0, -0.375), (0.13, -0.375), (0.14, -0.36), (0.195, -0.355), (0.218, -0.33), (0.218, -0.25), (0.165, -0.175), (0.148, -0.07), (0.148, 0.07), (0.165, 0.175),
                      (0.218, 0.25), (0.218, 0.33), (0.195, 0.355), (0.14, 0.36), (0.13, 0.375), (0, 0.375)], 8, axis='y', phase=P8), 'metal', H, bev=0.012, seg=2)
    for y0 in (-0.305, 0.245):
        mk('hband', band(0.232, y0, y0 + 0.06, seg=8, axis='y', phase=P8), 'brass', H, bev=0.004)
    mk('hring', lathe([(0.14, -0.03), (0.157, -0.026), (0.157, 0.026), (0.14, 0.03)], 8, axis='y', phase=P8), 'rune', H, bev=0, wn=False)
    ap = 0.148 * math.cos(P8)
    for n in ((1, 0, 0), (-1, 0, 0), (0, 0, -1)):
        c = Vector((0, 0, 1.6)) + Vector(n) * (ap + 0.002)
        rune_trace([c + Vector((0, -0.13, 0)), c + Vector((0, 0.13, 0))], n, w=0.016, pad=0.016)
    mk('spike', lathe([(0, 1.72), (0.085, 1.72), (0.072, 1.8), (0.038, 1.9), (0, 2.01)], 8, phase=P8), 'metal', bev=0.006)
    mk('scol', band(0.092, 1.735, 1.775, groove=False, seg=8, phase=P8), 'brass', bev=0.003)
    return dict(tip=[0, 0, 1.6], sup=[0, 0, 0.55])


# =====================================================================================================  sword
def blade():
    # lofted blade: lenticular section with a fuller down both faces, lying flat in X-Z (broad faces +-Y)
    st = [  # z, half width, half thickness, fuller half width, fuller depth
        (0.09, 0.088, 0.026, 0.004, 0.0), (0.18, 0.088, 0.026, 0.026, 0.009), (0.32, 0.104, 0.025, 0.036, 0.011),
        (0.62, 0.112, 0.023, 0.038, 0.011), (0.95, 0.108, 0.02, 0.034, 0.01), (1.14, 0.09, 0.017, 0.02, 0.007),
        (1.24, 0.07, 0.014, 0.004, 0.0), (1.36, 0.038, 0.01, 0.002, 0.0)]
    bm = bmesh.new()
    rings = []
    for z, hw, t, fw, fd in st:
        sec = [(hw, 0), (hw * 0.6, t * 0.82), (fw, t), (0, t - fd), (-fw, t), (-hw * 0.6, t * 0.82),
               (-hw, 0), (-hw * 0.6, -t * 0.82), (-fw, -t), (0, -t + fd), (fw, -t), (hw * 0.6, -t * 0.82)]
        rings.append([bm.verts.new((x, y, z)) for x, y in sec])
    rings.append([bm.verts.new((0, 0, 1.47))])
    from lib import _ring_faces
    _ring_faces(bm, rings)
    bm.faces.new(rings[0])
    mk('blade', bm, 'steel', bev=0.003, seg=1, ang=40)
    # rune fuller, broken into glyph runs, both faces
    for s in (1, -1):
        for z0, z1 in ((0.24, 0.42), (0.46, 0.66), (0.7, 0.9), (0.94, 1.08)):
            def yf(z):
                # fuller floor height along the blade (interpolated from the stations)
                for a, b in zip(st, st[1:]):
                    if a[0] <= z <= b[0]:
                        k = (z - a[0]) / (b[0] - a[0])
                        return (a[2] - a[4]) + k * ((b[2] - b[4]) - (a[2] - a[4]))
                return 0.012
            mk('rf', seg_box((0, s * yf(z0), z0), (0, s * yf(z1), z1), 0.034, 0.006, (0, s, 0)), 'rune', bev=0, wn=False)
            zc = z1 + 0.02
            mk('rt', seg_box((-0.02, s * yf(zc), zc), (0.02, s * yf(zc), zc), 0.008, 0.005, (0, s, 0)), 'rune', bev=0, wn=False)
    # crossguard: brass, arms sweeping forward to curled tips; metal centre block with a rune gem each face
    right = [(0.15, 0.0), (0.105, 0.08), (0.075, 0.16), (0.08, 0.25), (0.12, 0.3), (0.16, 0.335), (0.115, 0.365), (0.05, 0.33), (0.0, 0.24), (-0.005, 0.12), (-0.02, 0.0)]
    poly = right[:-1] + [right[-1]] + [(z, -x) for z, x in reversed(right[1:-1])]
    mk('guard', prof(poly, 0.075, plane='top'), 'brass', bev=0.014, seg=2)
    rbox(0.15, 0.095, 0.12, 'metal', T(0, 0, 0.045), bev=0.024, seg=3)
    for s in (1, -1):
        mk('gem', dome((0, s * 0.047, 0.05), 0.03, 0.016, (0, s, 0), seg=6, rings=2), 'rune', bev=0, wn=False)
        mk('gemr', torus(0.034, 0.006, 12, 5), 'brass', T(0, s * 0.048, 0.05) @ R('X', 90), bev=0, wn=False)
    mk('wrap', wrap(0.045, -0.24, -0.005, pitch=0.04, depth=0.01), 'leather', bev=0)
    mk('ferr', band(0.052, -0.27, -0.22, seg=12), 'brass', bev=0.003)
    mk('pommel', lathe([(0, -0.4), (0.03, -0.395), (0.062, -0.36), (0.068, -0.32), (0.047, -0.27), (0, -0.27)], 8, phase=P8), 'brass', bev=0.008)
    mk('pring', lathe([(0.055, -0.338), (0.071, -0.334), (0.071, -0.312), (0.055, -0.308)], 8, phase=P8), 'rune', bev=0, wn=False)
    return dict(tip=[0, 0, 1.47])


# =====================================================================================================  shield
def shield():
    dp = [(0, 0.16), (0.2, 0.145), (0.36, 0.1), (0.47, 0.045), (0.495, 0.0)]
    def dz(r):
        for (r0, z0), (r1, z1) in zip(dp, dp[1:]):
            if r0 <= r <= r1:
                return z0 + (z1 - z0) * (r - r0) / (r1 - r0)
        return 0.0
    mk('dome', lathe(dp + [(0.495, -0.03), (0, -0.03)], 32), 'metal', bev=0.006)
    rim = [(0.47, -0.05), (0.505, -0.055), (0.538, -0.035), (0.548, -0.01), (0.54, 0.0), (0.548, 0.01), (0.538, 0.035), (0.505, 0.06), (0.475, 0.055), (0.462, 0.0)]
    mk('rim', lathe(rim, 40, closed=True), 'brass', bev=0.0)
    for i in range(12):
        a = 2 * PI * i / 12 + PI / 12
        mk('rivet', dome((0.507 * math.cos(a), 0.507 * math.sin(a), 0.055), 0.016, 0.011, (0, 0, 1), seg=6, rings=2), 'brass', bev=0)
    for i in range(4):
        a = PI / 4 + i * PI / 2
        c, s_ = math.cos(a), math.sin(a)
        pts = [(c * r, s_ * r, dz(r) + 0.006) for r in (0.12, 0.2, 0.28, 0.36, 0.42, 0.47)]
        mk('rib', tube(pts, 0.022, 0.018, n=12, sides=6), 'brass', bev=0)
        b = PI / 2 * i
        c, s_ = math.cos(b), math.sin(b)
        p0, p1 = Vector((c * 0.335, s_ * 0.335, dz(0.335) + 0.003)), Vector((c * 0.44, s_ * 0.44, dz(0.44) + 0.003))
        n = Vector((c, s_, 0)).cross(p1 - p0).cross(p1 - p0)
        n = -n if n.z < 0 else n
        mk('rrad', trace([p0, p1], 0.018, 0.008, n, pad=0.016), 'rune', bev=0, wn=False)
    mk('rring', torus(0.3, 0.016, 40, 6), 'rune', T(0, 0, dz(0.3) + 0.004), bev=0, wn=False)
    mk('boss', lathe([(0, 0.27), (0.045, 0.262), (0.09, 0.232), (0.123, 0.19), (0.135, 0.16), (0.13, 0.14), (0, 0.14)], 16), 'brass', bev=0.006)
    mk('bring', torus(0.14, 0.012, 24, 6), 'rune', T(0, 0, 0.152), bev=0, wn=False)
    mk('bgem', dome((0, 0, 0.258), 0.036, 0.022, (0, 0, 1), seg=6, rings=2), 'rune', bev=0, wn=False)
    for x in (-0.13, 0.13):
        rbox(0.08, 0.34, 0.022, 'leather', T(x, 0, -0.045), bev=0.008)
    rbox(0.32, 0.05, 0.03, 'brass', T(0, 0, -0.06), bev=0.01)
    return dict(tip=[0, 0, 0.25])


# =====================================================================================================  staff
def staff():
    mk('shaft', lathe([(0, -1.2), (0.03, -1.2), (0.034, 0.0), (0.03, 1.32), (0, 1.32)], 8, phase=P8), 'metal', bev=0.005)
    mk('wrap', wrap(0.042, -0.16, 0.24, pitch=0.045, depth=0.01), 'leather', bev=0)
    mk('wrap2', wrap(0.04, -0.62, -0.3, pitch=0.045, depth=0.01), 'leather', bev=0)
    for z0 in (-0.68, -0.31, -0.22, 0.235, 0.62, 1.0):
        mk('band', band(0.047, z0, z0 + 0.06, seg=12), 'brass', bev=0.003)
    for i in range(4):
        a = i * PI / 2
        n = (math.cos(a), math.sin(a), 0)
        r = 0.034
        for z0, z1 in ((0.32, 0.58), (0.7, 0.96)):
            rune_trace([(n[0] * r, n[1] * r, z0), (n[0] * r, n[1] * r, z1)], n, w=0.011, h=0.008, pad=0.011)
    mk('foot', lathe([(0, -1.36), (0.012, -1.36), (0.042, -1.27), (0.052, -1.2), (0.04, -1.13), (0, -1.13)], 8, phase=P8), 'brass', bev=0.006)
    mk('collar', lathe([(0, 1.26), (0.044, 1.26), (0.05, 1.3), (0.1, 1.42), (0.106, 1.46), (0.072, 1.48), (0, 1.48)], 6), 'brass', bev=0.008)
    mk('cring', torus(0.074, 0.01, 18, 6), 'rune', T(0, 0, 1.355), bev=0, wn=False)
    # the crystal (its own node, so the game can light it) in a cage of three brass prongs tied by a ring
    mk('crystal', lathe([(0, 1.42), (0.1, 1.55), (0.122, 1.72), (0.1, 1.82), (0, 2.03)], 6), 'rune', bev=0.004, seg=1, ang=20)
    for i in range(3):
        a = i * 120 + 30
        pts = [(0.085, 0, 1.43), (0.17, 0, 1.56), (0.18, 0, 1.75), (0.11, 0, 1.92), (0.035, 0, 2.02)]
        mk('prong', tube(pts, 0.024, 0.012, n=18, sides=6), 'brass', R('Z', a), bev=0)
    mk('ring', torus(0.172, 0.011, 30, 6), 'brass', T(0, 0, 1.62), bev=0)
    mk('cap', lathe([(0, 1.995), (0.042, 1.995), (0.048, 2.03), (0.02, 2.07), (0, 2.14)], 6), 'brass', bev=0.004)
    return dict(tip=[0, 0, 1.72], sup=[0, 0, -0.45])


# =====================================================================================================  injector
def injector():
    D = T(0, 0.12, 0.07)
    def at(x, y, z): return (D @ Vector((x, y, z, 1))).to_3d()
    Y = 0.07
    mk('grip', prof([(-0.09, -0.02), (0.08, -0.02), (0.03, -0.1), (0.01, -0.27), (-0.13, -0.27), (-0.11, -0.06)], 0.088), 'leather', D, bev=0.016, seg=3)
    mk('gcap', prof([(-0.14, -0.255), (0.02, -0.255), (0.025, -0.295), (-0.145, -0.295)], 0.096), 'brass', D, bev=0.01)
    mk('guard', tube([at(0, -0.02, 0.17), at(0, -0.085, 0.15), at(0, -0.095, 0.08), at(0, -0.06, 0.04)], 0.011, 0.011, n=10, sides=6), 'brass', bev=0)
    mk('trig', prof([(0.07, -0.03), (0.1, -0.03), (0.085, -0.09), (0.065, -0.085)], 0.02), 'brass', D, bev=0.005)
    B = D @ T(0, Y, 0)
    mk('rear', lathe([(0, -0.16), (0.06, -0.16), (0.084, -0.13), (0.088, 0.07), (0, 0.07)], 10), 'metal', B, bev=0.008)
    mk('window', lathe([(0.083, 0.06), (0.083, 0.28)], 12), 'glass', B, bev=0, wn=False)
    mk('core', lathe([(0, 0.065), (0.06, 0.065), (0.06, 0.275), (0, 0.275)], 10), 'rune', B, bev=0, wn=False)
    for a in (90, 210, 330):
        rbox(0.018, 0.018, 0.24, 'metal', B @ R('Z', a) @ T(0.082, 0, 0.17), bev=0.005, seg=1)
    mk('front', lathe([(0, 0.27), (0.088, 0.27), (0.088, 0.36), (0.072, 0.42), (0.05, 0.44), (0, 0.44)], 10), 'metal', B, bev=0.008)
    for z0 in (0.035, 0.265):
        mk('band', band(0.094, z0, z0 + 0.05, seg=12), 'brass', B, bev=0.003)
    mk('noz', lathe([(0, 0.43), (0.046, 0.43), (0.036, 0.52), (0.02, 0.565), (0, 0.565)], 10), 'brass', B, bev=0.004)
    mk('needle', lathe([(0, 0.55), (0.009, 0.55), (0.006, 0.69), (0, 0.74)], 6), 'steel', B, bev=0, wn=False)
    mk('rod', lathe([(0, -0.25), (0.018, -0.25), (0.018, -0.15), (0, -0.15)], 8), 'brass', B, bev=0.003)
    mk('knob', lathe([(0, -0.29), (0.052, -0.282), (0.058, -0.258), (0.042, -0.245), (0, -0.245)], 10), 'brass', B, bev=0.004)
    for s in (1, -1):
        rune_trace([at(s * 0.089, Y + 0.01, -0.12), at(s * 0.089, Y + 0.01, -0.03), at(s * 0.089, Y - 0.025, 0.0), at(s * 0.089, Y - 0.025, 0.03)], (s, 0, 0), w=0.012)
    # the flask: glass, glowing salve (material rune, tier-coloured), a brass cradle and stopper
    F = D @ T(0, Y + 0.08, 0.15)
    mk('flask', lathe([(0, 0.0), (0.075, 0.005), (0.102, 0.06), (0.092, 0.125), (0.046, 0.168), (0.037, 0.182), (0.037, 0.24), (0, 0.24)], 14, axis='y'), 'glass', F, bev=0, wn=False)
    mk('salve', lathe([(0, 0.01), (0.07, 0.014), (0.094, 0.06), (0.085, 0.108), (0, 0.108)], 14, axis='y'), 'rune', F, bev=0, wn=False)
    mk('cradle', lathe([(0.04, -0.02), (0.08, -0.016), (0.104, 0.03), (0.108, 0.05), (0.098, 0.05), (0.078, 0.012), (0.04, 0.004)], 14, axis='y', closed=True), 'brass', F, bev=0)
    mk('stopper', lathe([(0, 0.228), (0.046, 0.228), (0.05, 0.262), (0.032, 0.282), (0, 0.29)], 10, axis='y'), 'brass', F, bev=0.004)
    return dict(tip=list(at(0, Y, 0.74)))


# =====================================================================================================  bow
def bow():
    nock = Vector((0, 0.05, -0.1))
    for s in (1, -1):
        pts = [(0, s * y, z) for y, z in ((0.17, 0.0), (0.4, -0.025), (0.68, -0.105), (0.9, -0.19), (1.02, -0.17), (1.085, -0.08))]
        mk('limb', tube(pts, 0.034, 0.017, n=28, sides=10, rx=(0.064, 0.026), side_axis=(1, 0, 0)), 'metal', bev=0)
        # rune line down the belly (archer side) and the back of each limb
        C = _catmull(pts, 28)
        for face in (1, -1):
            path = []
            for k in range(3, 22):
                t = (C[k + 1] - C[k - 1]).normalized()
                N = Vector((1, 0, 0)).cross(t).normalized()
                f = k / 28
                ry = 0.034 + (0.017 - 0.034) * f
                path.append(C[k] + N * (ry + 0.002) * face * s)
            mk('lrune', tube(path, 0.004, 0.004, n=0, sides=6, rx=(0.014, 0.008), side_axis=(1, 0, 0), smooth_pts=False), 'rune', bev=0, wn=False)
        # brass tip sleeve with a string nock
        tp = [(0, s * y, z) for y, z in ((1.0, -0.18), (1.05, -0.14), (1.09, -0.07), (1.095, -0.04))]
        mk('tip', tube(tp, 0.022, 0.016, n=8, sides=10, rx=(0.034, 0.028), side_axis=(1, 0, 0)), 'brass', bev=0)
        # limb bolt: brass block with a rune pad on each side
        rbox(0.1, 0.07, 0.12, 'brass', T(0, s * 0.21, -0.005) @ R('X', s * 6), bev=0.016)
        for x in (1, -1):
            mk('pad', disc((x * 0.051, s * 0.21, -0.005), 0.02, 0.008, (x, 0, 0), seg=8), 'rune', bev=0, wn=False)
    # riser: a forged gunmetal spine, leather grip, arrow rest, rune circuitry on both faces
    mk('riser', prof([(0.02, -0.37), (0.085, -0.3), (0.115, -0.18), (0.075, -0.1), (0.065, 0.08), (0.115, 0.18), (0.09, 0.3), (0.025, 0.375),
                      (-0.04, 0.36), (-0.075, 0.26), (-0.085, 0.14), (-0.06, 0.1), (-0.06, -0.1), (-0.085, -0.14), (-0.075, -0.26), (-0.04, -0.36)], 0.08), 'metal', bev=0.016, seg=3)
    mk('grip', prof([(-0.09, -0.13), (0.075, -0.13), (0.082, -0.06), (0.075, 0.1), (-0.075, 0.115), (-0.105, 0.0)], 0.096), 'leather', bev=0.02, seg=3)
    for y in (-0.14, 0.12):
        rbox(0.104, 0.026, 0.17, 'brass', T(0, y, -0.005), bev=0.008)
    rbox(0.045, 0.022, 0.06, 'brass', T(0.05, 0.05, 0.05), bev=0.006)
    for x in (1, -1):
        for s in (1, -1):
            rune_trace([(x * 0.042, s * 0.15, 0.065), (x * 0.042, s * 0.24, 0.085), (x * 0.042, s * 0.31, 0.06)], (x, 0, 0), w=0.012, pad=0.011)
    # string: three rings (top tip, nock, bottom tip); the game moves the middle ring to draw it
    bm = bmesh.new()
    rings = []
    for c in ((0, 1.075, -0.1), tuple(nock), (0, -1.075, -0.1)):
        rings.append([bm.verts.new((c[0] + 0.008 * math.cos(2 * PI * i / 6), c[1], c[2] + 0.008 * math.sin(2 * PI * i / 6))) for i in range(6)])
    from lib import _ring_faces
    _ring_faces(bm, rings)
    string = mk('string', bm, 'string', bev=0, wn=False)
    # arrow, built with its nock at the origin pointing +Z, placed on the string
    arrow_parts = [
        mk('ashaft', lathe([(0, 0.0), (0.019, 0.0), (0.019, 0.96), (0, 0.96)], 6), 'metal', bev=0, wn=False),
        mk('ahead', lathe([(0, 0.93), (0.055, 0.98), (0.042, 1.04), (0, 1.18)], 4, phase=PI / 4), 'steel', bev=0.003, seg=1),
        mk('aband', band(0.024, 0.9, 0.94, groove=False, seg=6), 'brass', bev=0, wn=False),
        mk('anock', lathe([(0, -0.035), (0.024, -0.03), (0.024, 0.03), (0, 0.03)], 6), 'brass', bev=0, wn=False),
    ]
    for i in range(3):
        arrow_parts.append(mk('afl', prof([(0.05, 0.0), (0.26, 0.0), (0.22, 0.07), (0.07, 0.075)], 0.008), 'rune', R('Z', i * 120) @ R('Z', 90), bev=0, wn=False))
    return dict(tip=[0, 0.05, 0.12], nock=list(nock), str=[[0, 1.075, -0.1], [0, -1.075, -0.1]], _string=string, _arrow=arrow_parts)


# =====================================================================================================  crossbow
def crossbow():
    """v19: the Hunter's rune crossbow (most Hunter cards hold one). Held like the rifle: stock to the shoulder, the
    prod (limbs) across the front, a loaded bolt on the rail. Grip at the origin, +Z forward."""
    D = T(0, 0.12, 0.0)
    def at(x, y, z): return (D @ Vector((x, y, z, 1))).to_3d()
    # stock: skeletal butt with a leather pad and cheek rest, rune inlay along both sides
    mk('stock', prof([(-0.66, -0.17), (-0.56, -0.18), (-0.32, -0.1), (-0.16, -0.04), (-0.16, 0.08), (-0.3, 0.1), (-0.58, 0.09), (-0.66, 0.07)], 0.1), 'metal', D, bev=0.02, seg=3)
    mk('butt', prof([(-0.7, -0.185), (-0.65, -0.185), (-0.65, 0.08), (-0.7, 0.07)], 0.115), 'leather', D, bev=0.015, seg=2)
    rbox(0.085, 0.028, 0.24, 'leather', D @ T(0, 0.105, -0.44) @ R('X', 2.5), bev=0.011)
    for s in (1, -1):
        rune_trace([at(s * 0.052, -0.05, -0.56), at(s * 0.052, -0.05, -0.42), at(s * 0.052, 0.02, -0.34), at(s * 0.052, 0.02, -0.2)], (s, 0, 0))
    # tiller: a long gunmetal body with brass rails along the top, rune circuitry down both sides
    mk('tiller', prof([(-0.18, -0.06), (0.78, -0.05), (0.86, -0.01), (0.86, 0.07), (0.8, 0.1), (-0.1, 0.12), (-0.18, 0.08)], 0.12), 'metal', D, bev=0.02, seg=3)
    for s in (1, -1):
        mk('rail', seg_box(at(s * 0.045, 0.125, -0.05), at(s * 0.045, 0.125, 0.82), 0.022, 0.018, (0, 1, 0)), 'brass', bev=0.004, seg=1)
        rune_trace([at(s * 0.062, 0.04, -0.12), at(s * 0.062, 0.04, 0.1), at(s * 0.062, -0.005, 0.18), at(s * 0.062, -0.005, 0.5), at(s * 0.062, 0.04, 0.58), at(s * 0.062, 0.04, 0.78)], (s, 0, 0))
    # latch block (where the string rests), brass, with a rune eye on top
    rbox(0.14, 0.09, 0.13, 'brass', D @ T(0, 0.13, 0.3), bev=0.018)
    mk('eye', disc(at(0.072, 0.13, 0.3), 0.026, 0.008, (1, 0, 0), seg=10), 'rune', bev=0, wn=False)
    mk('eye', disc(at(-0.072, 0.13, 0.3), 0.026, 0.008, (-1, 0, 0), seg=10), 'rune', bev=0, wn=False)
    # pistol grip, trigger guard, trigger, a long brass trigger lever under the tiller
    mk('grip', prof([(-0.085, -0.05), (0.07, -0.05), (0.04, -0.14), (0.02, -0.3), (-0.12, -0.3), (-0.115, -0.14)], 0.095), 'leather', D, bev=0.018, seg=3)
    mk('gcap', prof([(-0.13, -0.285), (0.03, -0.285), (0.035, -0.325), (-0.135, -0.325)], 0.1), 'brass', D, bev=0.01)
    mk('guard', tube([at(0, -0.055, 0.2), at(0, -0.13, 0.18), at(0, -0.15, 0.11), at(0, -0.12, 0.05)], 0.012, 0.012, n=10, sides=6), 'brass', bev=0)
    mk('trig', prof([(0.1, -0.055), (0.13, -0.055), (0.115, -0.125), (0.095, -0.12)], 0.022), 'brass', D, bev=0.006)
    # fore-grip under the front of the tiller (the support hand), leather wrapped
    mk('fore', lathe([(0, 0.34), (0.045, 0.34), (0.05, 0.38), (0.05, 0.56), (0.045, 0.6), (0, 0.6)], 8, phase=P8), 'leather', D @ T(0, -0.07, 0), bev=0.006)
    # nose: prod mount block, brass collar, a stirrup loop at the front
    rbox(0.24, 0.17, 0.2, 'metal', D @ T(0, 0.05, 0.8), bev=0.035)
    rbox(0.22, 0.05, 0.05, 'brass', D @ T(0, 0.03, 0.72), bev=0.012)
    mk('stirrup', tube([at(-0.06, 0.03, 0.88), at(-0.085, 0.03, 0.98), at(0, 0.03, 1.03), at(0.085, 0.03, 0.98), at(0.06, 0.03, 0.88)], 0.014, 0.014, n=14, sides=6), 'brass', bev=0)
    # prod: two swept limbs across the front (along X), thick at the mount, brass tips, rune line along the front face
    Z0, Yp = 0.8, 0.07
    tips = []
    for s in (1, -1):
        pts = [(s * x, Yp, Z0 + dz) for x, dz in ((0.09, 0.0), (0.26, 0.0), (0.44, -0.04), (0.6, -0.11), (0.7, -0.19), (0.74, -0.25))]
        mk('limb', tube([at(*p) for p in pts], 0.064, 0.032, n=24, sides=8, rx=(0.044, 0.09), side_axis=(0, 1, 0)), 'metal', bev=0)
        C = _catmull([at(*p) for p in pts], 24)
        for face in (1, -1):  # a glowing rune line the full length of each limb, front and back
            path = [C[k] + Vector((0, 0, face * (0.048 - 0.022 * k / 24))) for k in range(1, 22)]
            mk('lrune', tube(path, 0.006, 0.005, n=0, sides=6, rx=(0.012, 0.022), side_axis=(0, 1, 0), smooth_pts=False), 'rune', bev=0, wn=False)
        tp = [at(s * x, Yp, Z0 + dz) for x, dz in ((0.68, -0.16), (0.73, -0.23), (0.75, -0.28))]
        mk('tip', tube(tp, 0.04, 0.03, n=6, sides=8), 'brass', bev=0)
        tips.append(at(s * 0.745, Yp, Z0 - 0.27))
    # string: from tip to the latch to tip (straight, cocked)
    latch = at(0, Yp + 0.06, 0.3)
    bm = bmesh.new(); rings = []
    for c in (tips[0], latch, tips[1]):
        rings.append([bm.verts.new((c[0], c[1] + 0.007 * math.cos(2 * PI * i / 6), c[2] + 0.007 * math.sin(2 * PI * i / 6))) for i in range(6)])
    from lib import _ring_faces
    _ring_faces(bm, rings)
    mk('string', bm, 'string', bev=0, wn=False)
    # the loaded bolt on the rail: steel head, rune fletching
    By = 0.205
    mk('bshaft', lathe([(0, 0.3), (0.018, 0.3), (0.018, 0.98), (0, 0.98)], 6), 'metal', D @ T(0, By, 0), bev=0, wn=False)
    mk('bhead', lathe([(0, 0.95), (0.045, 1.0), (0.034, 1.05), (0, 1.17)], 4, phase=PI / 4), 'steel', D @ T(0, By, 0), bev=0.003, seg=1)
    mk('bband', band(0.021, 0.92, 0.95, groove=False, seg=6), 'brass', D @ T(0, By, 0), bev=0, wn=False)
    for i in (-1, 1):
        mk('bfl', prof([(0.31, 0.0), (0.47, 0.0), (0.44, 0.055), (0.33, 0.06)], 0.007), 'rune', D @ T(0, By, 0) @ R('Z', 90 + i * 45), bev=0, wn=False)
    return dict(tip=list(at(0, By, 1.17)), sup=list(at(0, -0.07, 0.47)))


WEAPONS = dict(crossbow=crossbow, rifle=rifle, pistol=pistol, hammer=hammer, blade=blade, shield=shield, staff=staff, injector=injector, bow=bow)


def build(name):
    reset()
    info = WEAPONS[name]()
    string = info.pop('_string', None)
    arrow = info.pop('_arrow', None)
    crystal = [o for o in PARTS if o.name.startswith('crystal')]
    apply_all()
    special = set([string] if string else []) | set(arrow or []) | set(crystal)
    groups = {}
    for o in PARTS:
        if o in special:
            continue
        groups.setdefault(o.data.materials[0].name, []).append(o)
    out = []
    for m, obs in groups.items():
        out.append(join(obs, m))
    if crystal:
        out.append(join(crystal, 'crystal'))
    if string:
        string.name = 'string'
        out.append(string)
    if arrow:
        a = join(arrow, 'arrow')
        a.location = G2B @ Vector(info['nock'])
        out.append(a)
    bake(out, skip=[o for o in out if o and o.name.split('.')[0] in ('rune', 'crystal', 'glass', 'string')])  # glowing and clear parts need neither
    # clean every part: merge coincident verts (keeps custom normals), report triangles
    n = sum(tris(o) for o in out)
    zs = []
    for o in out:
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            zs.append(-w.y)  # game z
    info['length'] = round(max(zs) - min(zs), 4)
    info['tris'] = n
    info['parts'] = sorted(o.name for o in out)
    raw = os.path.join(RAW, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_apply=True, export_yup=True, use_selection=False,
                              export_texcoords=True, export_normals=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_cameras=False, export_lights=False)
    dst = os.path.join(OUT, name + '.glb')
    subprocess.run(['npx', '--yes', '@gltf-transform/cli@4', 'optimize', raw, dst, '--compress', 'meshopt', '--palette', 'false',
                    '--join', 'false', '--flatten', 'false', '--prune-attributes', 'false', '--instance', 'false', '--simplify', 'false', '--texture-compress', 'false'],
                   check=True, stdout=subprocess.DEVNULL)
    info['bytes'] = os.path.getsize(dst)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAW, name + '.blend'))
    return {k: ([round(x, 4) for x in v] if isinstance(v, list) and v and isinstance(v[0], float) else v) for k, v in info.items()}


if __name__ == '__main__':
    names = sys.argv[1:] or list(WEAPONS)
    jp = os.path.join(OUT, 'weapons.json')
    data = json.load(open(jp)) if os.path.exists(jp) else {}
    for nme in names:
        data[nme] = build(nme)
        print(nme, data[nme]['tris'], 'tris', data[nme]['bytes'], 'bytes', data[nme]['parts'])
    json.dump(data, open(jp, 'w'), indent=1)
