"""The Keep: a rift citadel standing on the brass dais of the painted arena, in three looks (levels 1-3, 4-6, 7-10).
Run: python3 keep.py <out dir> <1|2|3>   writes keep<n>.blend and keep<n>.json

Middle Ages: octagonal tiers with open pointed arches, pinnacles, flying buttresses, banners, two sentinels.
Space: an armillary of brass rings turning round the heart, and shards of the broken moon in orbit, one for each level.
Magic: the rift heart in its cage and its double afloat over the crown; runes on the bands.
Nothing is keyed here: src/plaza3d.ts moves the named parts (ring0-2, heart, shard0-9, sentinelL/R, spearL/R, banner).
Units: the arena's floor has radius 5, the dais 2; the camera looks from -Y at 38 degrees.
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

OUT, ST = sys.argv[1], int(sys.argv[2])
reset(); sc = bpy.context.scene; sc.render.fps = 30; sc.frame_start = 0; sc.frame_end = 1
rnd.seed(20 + ST)
S, WIN, TECH, RUNE = [], [], [], []
O8 = math.pi / 8
CLOTH = (.42, .16, .30)
face = lambda i: -math.pi / 2 + i * math.pi / 4
on = lambda a, r, z=0: T(r * math.cos(a), r * math.sin(a), z, rz=a + math.pi / 2)      # local -Y looks outward, X runs along the wall


def arch(w, h, spr, d0, d1, th, col, M, n, **k):
    """a pointed arch of voussoirs in the local XZ plane"""
    a, b = ogive(w, h, spr, n), ogive(w + th, h + th * 1.45, spr, n)
    for i in range(len(a) - 1):
        bm = bmesh.new(); q = [a[i], a[i + 1], b[i + 1], b[i]]
        f = [bm.verts.new((x, d0, z)) for x, z in q]; g = [bm.verts.new((x, d1, z)) for x, z in q]
        bm.faces.new(f); bm.faces.new(g[::-1])
        for j in range(4): bm.faces.new((f[j], f[(j + 1) % 4], g[(j + 1) % 4], g[j]))
        S.append(finish(bm, 'arch', col, M=M, **k))


def spandrel(hw, h, w, ah, spr, d0, d1, col, M):
    """the wall above and beside an arch: a slab with the arch cut out"""
    top = ogive(w, ah, spr, 5); m = len(top) // 2
    for side in (top[:m + 1], [(-x, z) for x, z in top[:m + 1]]):
        s = -1 if side is not None and side[0][0] < 0 else 1; bm = bmesh.new(); pts = side + [(0, h), (s * hw, h), (s * hw, 0)]
        f = [bm.verts.new((x, d0, z)) for x, z in pts]; g = [bm.verts.new((x, d1, z)) for x, z in pts]
        bm.faces.new(f); bm.faces.new(g[::-1])
        for j in range(len(pts)): i2 = (j + 1) % len(pts); bm.faces.new((f[j], f[i2], g[i2], g[j]))
        S.append(finish(bm, 'span', col, M=M, bevel=0, kind=1, jitter=.06))


def band(z, r, h=.24, runes=True):
    """a stone course with a brass lip; runes are cut into it and lit"""
    c = 1 / math.cos(O8)
    S.append(revolve('cornice', [((r - .3) * c, z), ((r + .10) * c, z + .02), ((r + .16) * c, z + h * .5), ((r + .16) * c, z + h), ((r - .3) * c, z + h)], STONE_W, n=8, M=T(rz=O8), kind=1, bevel=.035, cap=False))
    S.append(revolve('lip', [((r + .02) * c, z + h), ((r + .20) * c, z + h), ((r + .20) * c, z + h + .07), ((r + .02) * c, z + h + .07)], BRASS, n=8, M=T(rz=O8), bevel=.015, cap=False))
    if runes:
        for i in range(8):
            for x in (-.22, 0, .22): RUNE.append(box('r', .035 + .05 * (x == 0), .02, h * .42, (1, 1, 1), M=on(face(i), r + .165, z + h * .52) @ T(x * r, 0, 0), bevel=0, material='tech'))


def pinnacle(M, s=1., h=1.):
    S.append(box('pin', .34 * s, .34 * s, .34 * h, STONE_D, M=M, bevel=.03, kind=1))
    S.append(revolve('gable', [(.27 * s, 0), (.27 * s, .06), (.18 * s, .12), (0, .86 * h)], STONE, n=4, M=M @ T(0, 0, .34 * h, rz=math.pi / 4), bevel=.02, kind=1))
    S.append(revolve('fin', [(0, -.1), (.07 * s, 0), (0, .13)], BRASS, n=6, M=M @ T(0, 0, 1.22 * h), bevel=0))


def tier(z, r, h, windows):
    """one octagonal storey of apothem r: corner piers and eight pointed bays, open or glazed"""
    hw = r * math.tan(O8); t = .24; w = hw - .15; ah = h - .28 - w * .25; spr = ah - w * 1.55
    for i in range(8):
        a = face(i); M = on(a, r, z)
        spandrel(hw, h, w, ah, spr, 0, t, STONE_D if i % 2 else STONE, M)
        arch(w, ah, spr, -.07, .10, .085, STONE_W, M, 4, kind=1, bevel=.02, jitter=.08)
        arch(w - .045, ah - .05, spr, -.02, .12, .045, BRASS, M, 5, bevel=0, jitter=0)
        c = a + O8; P = on(c, r / math.cos(O8) - .02, z)
        S.append(box('pier', .26, .30, h, STONE_W if i % 2 else STONE, M=P, bevel=.035, kind=1))
        S.append(box('pierb', .36, .40, .20, STONE_W, M=P, bevel=.035, kind=1)); S.append(box('pierc', .34, .38, .13, BRASS, M=P @ T(0, 0, h * .62), bevel=.025))
        if windows:
            bm = bmesh.new(); bm.faces.new([bm.verts.new((x, .10, q)) for x, q in ogive(w, ah, spr, 5)]); WIN.append(finish(bm, 'glow_w', (1, 1, 1), M=M, bevel=0, material='window'))
            S.append(box('mull', .055, .06, ah * .93, IRON_D, M=M @ T(0, .07), bevel=0))
            for q in (.33, .62): S.append(box('tran', w * 1.9, .05, .045, IRON_D, M=M @ T(0, .07, ah * q), bevel=0))
            S.append(box('sill', hw * 1.7, .2, .12, STONE_W, M=M @ T(0, -.06, -.02), bevel=.03, kind=1))


def dome(z, r, h, n=8):
    p = [(r, 0), (r * .95, h * .30), (r * .78, h * .60), (r * .50, h * .86), (r * .26, h)]
    S.append(revolve('dome', p, IRON, n=24, M=T(0, 0, z), bevel=0, cap=False, kind=.25))
    for i in range(n):
        a = O8 + 2 * math.pi * i / n; S.append(tube('rib', [((q + .02) * math.cos(a), (q + .02) * math.sin(a), zz) for q, zz in p], .05, BRASS, n=5, M=T(0, 0, z), bevel=0, flat=(1, .8)))


def crystal(name, h, r, M=None, n=6):
    return revolve(name, [(0, -h * .5), (r * .72, -h * .22), (r, h * .10), (r * .62, h * .33), (0, h * .5)], (1, 1, 1), n=n, M=M, bevel=0, material='crystal')


def claws(z, r, h):
    """four brass horns that hold the crown's heart without touching it"""
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2; c, s = math.cos(a), math.sin(a)
        S.append(tube('claw', [(q * c, q * s, z + zz) for q, zz in ((r * .5, 0), (r * 1.0, h * .22), (r * 1.12, h * .55), (r * .82, h * .85), (r * .60, h))], [.10, .11, .085, .055, .012], BRASS, n=7, bevel=0))
        TECH.append(box('ct', .05, .03, h * .2, (1, 1, 1), M=T(r * 1.20 * c, r * 1.20 * s, z + h * .42, rz=a + math.pi / 2), bevel=0, material='tech'))


# ---------- the plinth on the dais ----------
c8 = 1 / math.cos(O8)
S.append(revolve('plinth', [(0, 0), (2.10 * c8, 0), (2.10 * c8, .24), (0, .24)], STONE, n=8, M=T(rz=O8), kind=1, bevel=.06))
S.append(revolve('plinth2', [(0, .24), (1.84 * c8, .24), (1.84 * c8, .50), (0, .50)], STONE_W, n=8, M=T(rz=O8), kind=1, bevel=.05))
S.append(revolve('inlay', [(1.60 * c8, .50), (1.74 * c8, .50), (1.74 * c8, .535), (1.60 * c8, .535)], BRASS, n=8, M=T(rz=O8), bevel=0, cap=False))
for i, (y, zz) in enumerate(((-2.28, .12), (-2.12, .25), (-1.98, .375))): S.append(box('step', 1.25 - i * .1, .30, zz, STONE_W, M=T(0, y, 0), kind=1, bevel=.03))
for i in range(8):
    for x in (-.5, .5):
        if i: RUNE.append(box('r', .10, .02, .09, (1, 1, 1), M=on(face(i), 2.105, .08) @ T(x, 0, 0), bevel=0, material='rune'))
z = .5
R = {1: (1.36,), 2: (1.42, 1.02), 3: (1.48, 1.10, .74)}[ST]; H = {1: (2.05,), 2: (2.05, 2.0), 3: (2.05, 2.05, 1.65)}[ST]

# ---------- tiers ----------
tops = []
for k, (r, h) in enumerate(zip(R, H)):
    tier(z, r, h, k > 0); z += h; band(z, r); z += .31; tops.append(z)
    if k + 1 < len(R):            # a terrace with a parapet and pinnacles, where the next storey steps back
        S.append(revolve('deck', [(0, z - .06), (r * c8, z - .06), (r * c8, z), (0, z)], STONE_D, n=8, M=T(rz=O8), kind=1, bevel=0))
        nr = R[k + 1]; S.append(revolve('skirt', [((r + .02) * c8, z), (nr * c8 + .06, z + .30), (nr * c8 - .1, z + .30)], IRON, n=8, M=T(rz=O8), bevel=0, cap=False, kind=.25))
        for i in range(8): S.append(tube('hip', [((r + .03) * c8 * math.cos(face(i) + O8), (r + .03) * c8 * math.sin(face(i) + O8), z + .02), ((nr * c8 + .07) * math.cos(face(i) + O8), (nr * c8 + .07) * math.sin(face(i) + O8), z + .32)], .045, BRASS, n=5, bevel=0))
        z += .30
    s = 1 if k == 0 else .8
    for i in range(8): pinnacle(on(face(i) + O8, (r + .02) * c8, tops[-1] - .02), .82 * s, (.80 if len(R) == 1 else .95) * s)

# ---------- crown ----------
dome(z, R[-1] * .98, {1: .80, 2: .78, 3: .95}[ST]); z += {1: .80, 2: .78, 3: .95}[ST]
S.append(revolve('collar', [(R[-1] * .34, -.05), (R[-1] * .42, 0), (R[-1] * .42, .16), (R[-1] * .30, .2), (0, .2)], BRASS, n=16, M=T(0, 0, z), bevel=.02, cap=False)); z += .18
CH = {1: 1.0, 2: 1.15, 3: 1.35}[ST]; claws(z, {1: .52, 2: .56, 3: .62}[ST], CH)
HEART = z + CH * .92
hearts = [crystal('heart', {1: .95, 2: 1.15, 3: 1.45}[ST], {1: .27, 2: .32, 3: .40}[ST])]
heart = hearts[0]; heart.name = 'heart'; heart.location = (0, 0, HEART)

# the heart in its cage on the ground floor, seen through the arches
CORE = .92          # low, so the camera sees it under the front arch
S.append(revolve('altar', [(0, .5), (.66, .5), (.66, .57), (.48, .62), (.44, .66), (0, .66)], BRASS, n=12, bevel=.02, cap=False))
core = crystal('core', 1.15, .40); core.name = 'core'; core.location = (0, 0, CORE + .16)
S.append(revolve('void', [(R[0] * .5, .51), (R[0] * .5, .511)], (.08, .06, .10), n=16, bevel=0, cap=False))

# ---------- turrets and flying buttresses ----------
if ST > 1:
    TH_ = 2.35 if ST == 2 else 3.05; TR = 2.42
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2; M = on(a, TR, 0)
        S.append(box('tb', .74, .74, .42, STONE_W, M=M, bevel=.05, kind=1)); S.append(box('ts', .54, .54, TH_, STONE_D, M=M @ T(0, 0, .42), taper=.92, bevel=.045, kind=1))
        for sd in range(4):
            Q = M @ T(rz=sd * math.pi / 2) @ T(0, -.262, 1.05)
            bm = bmesh.new(); bm.faces.new([bm.verts.new((x, 0, q)) for x, q in ogive(.11, .72, .5, 3)]); WIN.append(finish(bm, 'glow_w', (1, 1, 1), M=Q, bevel=0, material='window'))
            arch(.11, .72, .5, -.03, .03, .05, BRASS, Q, 3, bevel=0, jitter=0)
        S.append(box('tc', .66, .66, .15, STONE_W, M=M @ T(0, 0, .42 + TH_), bevel=.035, kind=1)); S.append(box('tl', .60, .60, .07, BRASS, M=M @ T(0, 0, .57 + TH_), bevel=.015))
        S.append(revolve('troof', [(.42, 0), (.40, .10), (.24, .58), (.10, 1.10), (0, 1.42)], IRON, n=4, M=M @ T(0, 0, .64 + TH_, rz=math.pi / 4), bevel=.03, kind=.25)); S.append(revolve('fin', [(0, -.12), (.09, 0), (0, .24)], BRASS, n=6, M=M @ T(0, 0, 2.08 + TH_), bevel=0))
        # the flyer leaps from the turret to the second storey
        x0, x1 = TR - .22, R[1] * c8 * .97 + .06; z0, z1 = .42 + TH_ - .55, tops[0] + {2: 1.15, 3: 1.35}[ST]; pts = []
        for q in range(7):
            t = q / 6; pts.append(((x0 + (x1 - x0) * t) * math.cos(a), (x0 + (x1 - x0) * t) * math.sin(a), z0 + (z1 - z0) * math.sin(t * math.pi / 2)))
        S.append(tube('flyer', pts, .13, STONE, n=6, bevel=0, kind=1, flat=(.8, 1.15))); S.append(tube('fly2', [(x, y, q + .15) for x, y, q in pts], .045, BRASS, n=5, bevel=0))

# ---------- banners: a cloth with two shape keys, a quarter wave apart, so the runtime can roll a wave down it ----------
def cloth(M, w, h, z):
    V, Fc = [], []; nx, nz = 4, 8
    for i in range(nz + 1):
        for j in range(nx + 1):
            u, v = j / nx - .5, i / nz; tail = -.16 * (1 - abs(u) * 2) if i == nz else 0; V.append(M @ Vector((u * w, -.05, z - v * h - tail)))
    for i in range(nz):
        for j in range(nx): a = i * (nx + 1) + j; Fc.append((a, a + nx + 1, a + nx + 2, a + 1))
    return V, Fc, [(i / nz) for i in range(nz + 1) for _ in range(nx + 1)], M
B = []
bz = tops[0] - .38
for a in ((face(-1), face(1)) if ST == 1 else (face(-1), face(1))):
    M = on(a, R[0] + .13, 0); B.append(cloth(M, .50, 1.18, bz)); S.append(tube('pole', [M @ Vector((-.33, -.06, bz + .02)), M @ Vector((.33, -.06, bz + .02))], .035, BRASS, n=6, bevel=0))
V, Fc, D, N_ = [], [], [], []
for v, f, d, M in B:
    k = len(V); V += v; Fc += [tuple(q + k for q in t) for t in f]; D += d; N_ += [M.to_3x3() @ Vector((0, -1, 0))] * len(v)
me = bpy.data.meshes.new('banner'); me.from_pydata(V, [], Fc); me.update(); at = me.color_attributes.new('alb', 'FLOAT_COLOR', 'CORNER')
for p in me.polygons:
    p.use_smooth = True; row = (min(p.vertices) % 45) // 5; col = min(p.vertices) % 5
    c = (.74, .55, .28) if col in (0, 3) and row < 7 or row == 0 else CLOTH if row != 3 or col not in (1, 2) else (.72, .60, .44)
    for li in p.loop_indices: at.data[li].color = (*c, 0)
me.materials.append(mat('atlas')); ban = bpy.data.objects.new('banner', me); sc.collection.objects.link(ban); ban.shape_key_add(name='Basis')
for nm, ph in (('a', 0), ('b', math.pi / 2)):
    kb = ban.shape_key_add(name=nm)
    for i, v in enumerate(V): kb.data[i].co = v + N_[i] * (.13 * D[i] * math.sin(D[i] * 5.2 + ph))

# ---------- armillary rings ----------
RR = {1: (.98,), 2: (1.12, 1.36), 3: (1.32, 1.60, 1.90)}[ST]
for k, r in enumerate(RR):
    P = [tube('ring', [(r * math.cos(t), r * math.sin(t), 0) for t in (2 * math.pi * i / 44 for i in range(44))], .05 + .008 * ST, BRASS, n=6, bevel=0, closed=True, flat=(1.7, .8))]; G = []
    for i in range(12):
        a = 2 * math.pi * i / 12; M = T(r * math.cos(a), r * math.sin(a), 0, rz=a)
        if i % 6 == 0: P.append(revolve('knob', [(0, -.16), (.13, 0), (0, .16)], BRASS, n=8, M=M, bevel=0))
        elif i % 3 == 0: P.append(box('plate', .10, .30, .20, IRON, M=M @ T(0, 0, -.10), bevel=.025)); G.append(box('g', .115, .14, .08, (1, 1, 1), M=M @ T(0, 0, -.04), bevel=0, material='tech'))
        else: G.append(box('g', .115 + .02 * ST, .10, .035, (1, 1, 1), M=M @ T(0, 0, -.0175), bevel=0, material='tech'))
    o = join(P, f'ring{k}'); g = join(G, f'glow_ring{k}'); o.location = (0, 0, HEART); g.parent = o

# ---------- moon shards, one a level ----------
MOON = (.50, .50, .60)
for i in range(10):
    s = .17 + .05 * ((i * 7) % 5) / 4
    o = revolve('sh', [(0, -s * 1.5), (s * .7, -s * .7), (s, 0), (s * .8, s * .55), (0, s * .75)], MOON, n=6, M=T(rx=.3 * (i % 3 - 1), ry=.4 * (i % 2)), bevel=.02, kind=1, jitter=.1); o.name = f'shard{i}'
    g = box('g', s * .30, s * 1.95, s * .13, (1, 1, 1), M=T(rx=.7, rz=i), bevel=0, material='rune'); g.name = f'glow_shard{i}'; g.parent = o; o.location = (3.0, 0, 3 + i * .3)

# ---------- sentinels at the stair: a cloaked guard with a lit visor and a halberd ----------
def sentinel(side, x, y, base):
    P = [revolve('cloak', [(0, 0), (.27, 0), (.25, .30), (.19, .62), (.15, .82), (0, .84)], (.30, .27, .40), n=9, bevel=0, cap=False), revolve('tab', [(.262, .02), (.275, .03), (.27, .09), (.255, .10)], BRASS, n=9, bevel=0, cap=False),
         box('chest', .30, .22, .26, IRON, M=T(0, -.03, .60), bevel=.04), revolve('helm', [(.115, 0), (.135, .06), (.125, .17), (.07, .26), (0, .33)], IRON, n=9, M=T(0, -.01, .86), bevel=0), box('crest', .03, .20, .10, CLOTH, M=T(0, .02, 1.10), bevel=.01)]
    for q in (-1, 1): P.append(revolve('paul', [(.0, .10), (.10, .06), (.12, -.03), (.08, -.05)], BRASS, n=8, M=T(q * .19, -.02, .80), bevel=0, cap=False))
    P.append(tube('arm', [(side * .20, -.04, .76), (side * .29, -.13, .62), (side * .27, -.24, .60)], [.07, .065, .055], IRON, n=6, bevel=0))
    o = join(P, 'sentinel' + 'LR'[side > 0]); g = box('visor', .15, .03, .035, (1, 1, 1), M=T(0, -.135, .97), bevel=0, material='tech'); g.name = 'glow_visor' + 'LR'[side > 0]; g.parent = o
    h = [tube('haft', [(0, 0, -.60), (0, 0, 1.02)], .024, WOOD_D, n=5, bevel=0, kind=.5), revolve('tip', [(0, 0), (.055, .06), (0, .34)], IRON, n=4, M=T(0, 0, 1.0), bevel=0), box('axe', .24, .03, .22, IRON, M=T(side * .13, 0, .78), taper=.75, bevel=.01), box('axeb', .07, .05, .12, BRASS, M=T(0, 0, .84), bevel=.01)]
    s = join(h, 'spear' + 'LR'[side > 0]); s.parent = o; s.location = (side * .27, -.25, .60); o.location = (x, y, base); return o
GX = .98 if ST == 1 else .92
sentinel(-1, -GX, -1.93, .24); sentinel(1, GX, -1.93, .24)

plaza = join(S, 'plaza')
if WIN: join(WIN, 'glow_window')
join(TECH, 'glow_tech'); 
r_ = [o for o in RUNE if o.data.materials[0].name == 'rune']; t_ = [o for o in RUNE if o.data.materials[0].name == 'tech']
if r_: join(r_, 'glow_rune')
if t_: join(t_, 'glow_band')
sc['mov'] = ['banner', 'sentinelL', 'sentinelR', 'spearL', 'spearR'] + [f'ring{i}' for i in range(len(RR))] + [f'shard{i}' for i in range(10)]
sc['hang'] = [n for n in sc['mov'] if not n.startswith('sent')]
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/keep{ST}.blend')
json.dump({'kind': 'keep', 'frames': 360, 'fps': 30, 'view': {'w': 14.2, 'h': 14.2, 'up': 10.9, 'disc': 10}, 'heart': [0, 0, round(HEART, 3)], 'core': [0, 0, round(CORE + .16, 3)], 'orbit': [{1: 2.55, 2: 2.75, 3: 2.9}[ST], {1: 3.7, 2: 5.2, 3: 6.0}[ST]], 'top': round(HEART + RR[-1], 2)}, open(f'{OUT}/keep{ST}.json', 'w'))
print('keep', ST, 'heart', round(HEART, 2), 'tris', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sc.objects if o.type == 'MESH'))
