"""The Furnace plaza: kiln, jib crane with a ladle, casting wheel, crank bellows and a smith at his anvil.
Run: python3 furnace.py <out dir> [preview]   (needs `pip install bpy`)

One 12 s loop at 30 fps, and everything in it has a cause:
  f0-150    the smith strikes once a second; the billet cools as he works; the crane goes to the spout and fills the ladle
  f150-306  he turns and holds the billet in the kiln's mouth until it is white again; the crane swings over and pours
  f306-360  back on the anvil, tongs settle, hammer up; the casting wheel steps one mould on, through the quench hood
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from smith import build_smith, animate_smith, SCALE, PIV

OUT = sys.argv[1]; F = 360
reset(); sc = bpy.context.scene; sc.render.fps = 30; sc.frame_start = 0; sc.frame_end = F
Z = .2                       # floor level
K = Vector((.5, 1.75, Z))    # kiln
P = Vector((-3.1, .75, Z))   # crane post
W = Vector((-2.55, -2.0, Z))  # casting wheel
ARM = 2.02
S, runes = runes_disc()

# ---------- kiln ----------
MW, MH, SPR = .74, 1.62, .75   # mouth half width, height, springing line
face = -math.pi / 2            # the mouth looks at the camera
z = 0
S += [revolve('plinth', [(0, 0), (2.02, 0), (2.02, .22), (0, .22)], STONE_W, n=28, M=T(*K), kind=1, bevel=.05)]
z = .22
R0 = 1.84
courses = [.44, .42, .44, .40, .40]
for c, h in enumerate(courses):
    n = 13; off = (c % 2) * math.pi / n; r = R0 - .075 * c
    for i in range(n):
        a, b = off + 2 * math.pi * i / n, off + 2 * math.pi * (i + 1) / n
        # stones that would close the mouth are cut back to its edge
        half = math.asin(min(1, (MW + .10) / r)); zm = z + h / 2
        if zm < MH + .15:
            rel = lambda q: (q - face + math.pi) % (2 * math.pi) - math.pi
            ra, rb = rel(a), rel(b)
            if ra > rb: ra -= 2 * math.pi
            if ra > -half and rb < half: continue
            if ra < half < rb: a = face + half
            elif ra < -half < rb: b = face - half
            if b - a < .06: continue
        S.append(wedge('stone', r - .42, r, a + .008, b - .008, z, z + h - .015, STONE_D if (i * 7 + c * 5) % 4 else STONE, n=3, M=T(K.x, K.y, K.z), rough=.0, slope=.07, kind=1, bevel=.045, jitter=.1))
    z += h
TOP = z
S.append(revolve('band', [(1.42, 0), (1.60, .02), (1.60, .2), (1.42, .24)], BRASS, n=28, M=T(K.x, K.y, K.z + TOP - .03), bevel=.03, cap=False))
# iron dome: eight plates with riveted brass ribs
dome = [(1.5, 0), (1.43, .30), (1.20, .60), (.88, .84), (.52, .98)]
S.append(revolve('dome', dome, IRON, n=24, M=T(K.x, K.y, K.z + TOP + .18), bevel=0, cap=False, kind=.25))
for i in range(8):
    a = math.pi / 8 + i * math.pi / 4
    for r_, z_ in ((1.47, .15), (1.32, .45), (1.05, .72)):
        for da in (-.13, .13): S.append(box('rivet', .06, .06, .05, BRASS, M=T(K.x + r_ * math.cos(a + da), K.y + r_ * math.sin(a + da), K.z + TOP + .18 + z_ - .01), bevel=0))
    S.append(tube('rib', [((r + .02) * math.cos(a), (r + .02) * math.sin(a), zz) for r, zz in dome], .055, BRASS, n=6, M=T(K.x, K.y, K.z + TOP + .18), bevel=0, flat=(1, .8)))
CZ = K.z + TOP + 1.2
S.append(revolve('collar', [(.62, 0), (.62, .16), (.5, .2), (.5, .0)], BRASS, n=20, M=T(K.x, K.y, CZ), bevel=.03, cap=False))
slots = [revolve('glow_slots', [(.38, 0), (.38, .5)], (1, 1, 1), n=14, M=T(K.x, K.y, CZ + .12), bevel=0, cap=False, material='slots')]
for i in range(9):
    a = 2 * math.pi * i / 9
    S.append(box('bar', .13, .11, .46, IRON_D, M=T(K.x, K.y, CZ + .14) @ T(.44 * math.cos(a), .44 * math.sin(a), 0, rz=a), bevel=.02))
S.append(revolve('collar2', [(0, .56), (.54, .56), (.6, .64), (.6, .76), (.46, .82), (0, .82)], BRASS, n=20, M=T(K.x, K.y, CZ), bevel=.025, cap=False))
pz = CZ + .8
bend = [(0, 0, 0), (0, 0, .34)] + [(.52 - .52 * math.cos(t), 0, .34 + .52 * math.sin(t)) for t in (math.pi / 2 * i / 5 for i in range(1, 6))] + [(.92, 0, .86)]
S.append(tube('pipe', bend, .36, IRON, n=16, M=T(K.x, K.y, pz, rz=.25), bevel=0, side=Vector((0, 1, 0))))
S.append(tube('lip', [(.86, 0, .86), (1.1, 0, .86)], .44, BRASS, n=16, M=T(K.x, K.y, pz, rz=.25), bevel=.04))
S.append(tube('hole', [(1.08, 0, .86), (1.112, 0, .86)], .33, (.06, .05, .07), n=16, M=T(K.x, K.y, pz, rz=.25), bevel=0))
S.append(tube('seam', [(-.0, 0, .2), (-.0, 0, .3)], .4, BRASS, n=16, M=T(K.x, K.y, pz), bevel=.02))
FLUE = (K.x + 1.15 * math.cos(.25), K.y + 1.15 * math.sin(.25), pz + .86)

# the mouth: a deep pointed arch of voussoirs with a brass inner order and a keystone, echoing the Keep's arches
MY = K.y - 1.86
def arch(w, h, spr, d0, d1, th, col, y, n, **k):
    a, b = ogive(w, h, spr, n), ogive(w + th, h + th * 1.45, spr, n); out = []
    for i in range(len(a) - 1):
        bm = bmesh.new(); q = [a[i], a[i + 1], b[i + 1], b[i]]
        f = [bm.verts.new((x, d0, zz)) for x, zz in q]; g = [bm.verts.new((x, d1, zz)) for x, zz in q]
        bm.faces.new(f); bm.faces.new(g[::-1])
        for j in range(4): bm.faces.new((f[j], f[(j + 1) % 4], g[(j + 1) % 4], g[j]))
        out.append(finish(bm, 'arch', col, M=T(K.x, y, K.z + .1), **k))
    return out
S += arch(MW + .09, MH + .1, SPR, -.16, .7, .30, STONE_W, MY, 4, kind=1, bevel=.045, jitter=.09)
S += arch(MW, MH, SPR, -.1, .5, .09, BRASS, MY, 7, bevel=.0, jitter=0)
S.append(box('key', .34, .34, .46, BRASS, M=T(K.x, MY - .04, K.z + MH + .16), taper=1.25, bevel=.05))
S.append(box('gem', .15, .08, .15, (.25, .85, .8), M=T(K.x, MY - .23, K.z + MH + .3, ry=math.pi / 4), bevel=.02))
for i in range(5):
    x = (i - 2) * .42
    S.append(box('sill', .40, .5, .20, STONE_W, M=T(K.x + x, MY - .22, Z), rough=.012, kind=1, bevel=.045, jitter=.08))
# inside: the back wall glows, with coals on the hearth
bm = bmesh.new(); og = ogive(MW, MH, SPR, 7); bm.faces.new([bm.verts.new((x, 0, zz)) for x, zz in og])
fire = finish(bm, 'glow_fire', (1, 1, 1), M=T(K.x, MY + .46, K.z + .1), bevel=0, material='fire')
coals = []
for i in range(26):
    a = rnd.uniform(-1, 1); s = rnd.uniform(.12, .22)
    coals.append(box('coal', s, s, s, (.2, .1, .08), M=T(K.x + a * .6, MY + rnd.uniform(.0, .42), K.z + .10 + (1 - abs(a)) * .1 + rnd.uniform(0, .08), *[rnd.uniform(0, 3) for _ in range(3)]), bevel=.0, material='coal'))
coal = join(coals, 'glow_coal')

# buttresses with gothic pinnacles
for ang in (-.42, math.pi + .42, .72, math.pi - .72):
    M = T(K.x + 1.93 * math.cos(ang), K.y + 1.93 * math.sin(ang), K.z, rz=ang)
    S.append(box('butt', .66, .62, .5, STONE, M=M, rough=.012, kind=1, bevel=.05))
    S.append(box('butt', .5, .5, 1.12, STONE_D, M=M @ T(-.04, 0, .5), taper=.9, kind=1, bevel=.045))
    S.append(box('butt', .58, .58, .16, STONE_W, M=M @ T(-.04, 0, 1.62), bevel=.04))
    S.append(box('niche', .04, .2, .55, IRON_D, M=M @ T(.215, 0, .78), bevel=.0))
    S.append(box('butt', .4, .4, .3, STONE_D, M=M @ T(-.04, 0, 1.78), bevel=.035, kind=1))
    S.append(revolve('spire', [(.29, 0), (.29, .07), (.2, .12), (0, .88)], STONE, n=4, M=M @ T(-.04, 0, 2.08, rz=math.pi / 4), bevel=.025))
    S.append(revolve('fin', [(0, -.1), (.075, .0), (0, .1)], BRASS, n=6, M=M @ T(-.04, 0, 2.99), bevel=0))

# the future and the magic: rift circuits let into the floor feed every machine, and an astrolabe ring of runes
# floats round the flue, turning slowly
def circuit(pts, w=.075):
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        v = Vector((x1 - x0, y1 - y0)); out.append(box('c', v.length + w, w, .012, (1, 1, 1), M=T((x0 + x1) / 2, (y0 + y1) / 2, Z + .003, rz=math.atan2(v.y, v.x)), bevel=0, material='circuit'))
    return out
CC = []
for pts in ([(-.35, -.5), (-.35, -1.2), (-.95, -1.8), (-1.5, -1.8)], [(-.12, -.5), (-.12, -1.35), (-.80, -2.03), (-1.5, -2.03)], [(1.5, -.35), (1.95, -.8), (1.95, -1.3)], [(1.72, -.25), (2.2, -.73), (2.2, -1.35)],
            [(.38, -.6), (.38, -2.62)], [(.62, -.6), (.62, -2.62)], [(-1.35, .9), (-2.0, .9), (-2.3, 1.2), (-2.3, 2.3)], [(-1.3, 1.15), (-1.9, 1.15), (-2.05, 1.3), (-2.05, 2.3)], [(2.45, .75), (3.1, .1), (3.1, -.3)]):
    CC += circuit(pts)
join(CC, 'glow_circuit')
HZ = K.z + TOP + 1.62
halo = [tube('halo', [(1.36 * math.cos(t), 1.36 * math.sin(t), 0) for t in (2 * math.pi * i / 40 for i in range(40))], .055, BRASS, n=6, bevel=0, closed=True, flat=(1.5, .8))]
hg = []
for i in range(10):
    a = 2 * math.pi * i / 10; M = T(1.36 * math.cos(a), 1.36 * math.sin(a), 0, rz=a)
    if i % 5 == 0: halo.append(box('hs', .2, .34, .26, BRASS, M=M @ T(0, 0, -.13), bevel=.04)); hg.append(box('hg', .05, .16, .12, (1, 1, 1), M=M @ T(.10, 0, -.06), bevel=0, material='tech'))
    else:
        hg.append(box('hg', .03, .20, .055, (1, 1, 1), M=M @ T(.02, 0, .12), bevel=0, material='tech')); hg.append(box('hg', .03, .055, .24, (1, 1, 1), M=M @ T(.02, .05 * (-1) ** i, .12), bevel=0, material='tech'))
for o in halo + hg: o.matrix_world = T(K.x, K.y, HZ)
halo = join(halo, 'halo'); hg = join(hg, 'glow_halo')
for o in (halo, hg):
    pivot(o, (0, 0, 0)); o.location = (K.x, K.y, HZ); o.rotation_mode = 'XYZ'

# ---------- tap spout ----------
SP = Vector((P.x + ARM * math.cos(-.21), P.y + ARM * math.sin(-.21), 0)); d = (SP - Vector((K.x, K.y, 0))).normalized()
sa = math.atan2(d.y, d.x); SZ = Z + 1.98
S.append(box('tap', .5, .62, .5, IRON, M=T(K.x + d.x * 1.78, K.y + d.y * 1.78, SZ - .3, rz=sa), bevel=.05))
S.append(tube('gutter', [(1.75, 0, 0), (2.22, 0, -.12)], .17, IRON_D, n=10, M=T(K.x, K.y, SZ, rz=sa), bevel=0, flat=(.8, 1)))
metal = [tube('m', [(1.78, 0, .1), (2.24, 0, -.02)], .1, (1, 1, 1), n=8, M=T(K.x, K.y, SZ, rz=sa), bevel=0, flat=(.5, 1), material='metal')]
tapglow = metal[0]; tapglow.name = 'glow_tap'

# ---------- anvil ----------
A = Vector((2.55, -1.85, Z))
S.append(revolve('stump', [(0, 0), (.47, 0), (.42, .3), (.43, .46), (0, .46)], WOOD_D, n=14, M=T(*A), kind=.5, bevel=.04))
S.append(revolve('hoop', [(.455, .09), (.475, .12), (.46, .22), (.44, .22)], IRON_D, n=14, M=T(*A), cap=False, bevel=0))
an = []
an.append(box('a', .56, .42, .14, IRON, M=T(A.x, A.y, A.z + .46), bevel=.03))
an.append(box('a', .34, .26, .16, IRON, M=T(A.x, A.y, A.z + .58), bevel=.03))
an.append(box('a', .78, .34, .2, IRON, M=T(A.x - .02, A.y, A.z + .72), bevel=.03, worn=1.9))
an.append(tube('a', [(.3, 0, .84), (.52, 0, .86), (.80, 0, .89)], [.13, .1, .02], IRON, n=9, M=T(*A), bevel=0))
an = join([S.pop(), S.pop()] + an, 'anvil'); an.data.transform(Matrix.Translation(PIV) @ Matrix.Diagonal((SCALE,) * 3 + (1,)) @ Matrix.Translation(-PIV)); S.append(an)
# quench barrel with tongs in it
B = Vector((3.62, -.50, Z))
S.append(revolve('barrel', [(.40, 0), (.47, .2), (.49, .42), (.47, .64), (.41, .84), (.35, .84), (.35, .72), (0, .72)], WOOD, n=14, M=T(*B), kind=.5, bevel=.02, cap=False))
for zz, r in ((.14, .462), (.62, .482)):
    S.append(revolve('hoop', [(r, 0), (r + .025, .03), (r + .015, .11), (r - .02, .11)], IRON_D, n=14, M=T(B.x, B.y, B.z + zz), cap=False, bevel=0))
S.append(tube('hilt', [(.1, .1, .5), (.3, .2, 1.35)], .04, WOOD, n=6, M=T(*B), bevel=0)); S.append(box('hilt', .3, .15, .15, IRON, M=T(B.x + .31, B.y + .2, B.z + 1.32, ry=.3), bevel=.02))

# ---------- rift ore, waiting ----------
O = Vector((-1.95, 2.95, Z)); ore = []
for i in range(9):
    a = rnd.uniform(0, 6.3); r = rnd.uniform(.1, .75)
    S.append(revolve('rock', [(0, 0), (.36, .02), (.42, .22), (.2, .42), (0, .45)], STONE_D, n=6, M=T(O.x + r * math.cos(a), O.y + r * math.sin(a), O.z - .02, rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), a, s=rnd.uniform(.7, 1.1)), kind=1, bevel=.03, jitter=.1))
for i in range(7):
    a = rnd.uniform(0, 6.3); r = rnd.uniform(0, .5); h = rnd.uniform(.5, .95)
    ore.append(revolve('c', [(0, 0), (.13, .05), (.15, h * .7), (0, h)], (1, 1, 1), n=5, M=T(O.x + r * math.cos(a), O.y + r * math.sin(a), O.z + .12, r * math.sin(a) * -.9, r * math.cos(a) * .9, a), bevel=0, material='crystal'))
join(ore, 'glow_ore')

# ---------- jib crane + ladle ----------
S.append(box('foot', .8, .8, .26, STONE_W, M=T(*P), kind=1, bevel=.06))
S.append(revolve('post', [(.2, .2), (.17, .5), (.15, 2.75), (0, 2.75)], WOOD_D, n=8, M=T(*P), kind=.5, bevel=.02, cap=False))
S.append(revolve('hoop', [(.2, .3), (.23, .34), (.23, .46), (.18, .5)], BRASS, n=10, M=T(*P), bevel=0, cap=False))
jz = Z + 3.0
J = [box('jib', ARM + .5, .17, .2, WOOD, M=T(P.x + ARM / 2 - .1, P.y, jz), kind=.5, bevel=.03), revolve('cap', [(0, -.32), (.24, -.32), (.24, .26), (.16, .34), (0, .5)], BRASS, n=10, M=T(P.x, P.y, jz), bevel=.02, cap=False),
     tube('brace', [(P.x + .05, P.y, jz - .9), (P.x + 1.05, P.y, jz + .02)], .07, WOOD_D, n=6, bevel=0, kind=.5), revolve('sleeve', [(.2, 0), (.22, .04), (.22, .16), (.2, .2)], IRON, n=10, M=T(P.x, P.y, jz - 1.0), bevel=0, cap=False),
     box('weight', .34, .34, .4, IRON_D, M=T(P.x - .5, P.y, jz - .3), bevel=.05),
     revolve('pulley', [(0, -.06), (.17, -.06), (.13, 0), (.17, .06), (0, .06)], BRASS, n=14, M=T(P.x + ARM, P.y, jz - .04, rx=math.pi / 2), bevel=0, cap=False)]
jib = pivot(join(J, 'jib'), (P.x, P.y, jz))
LZ = Z + 1.52                 # the ladle's trunnions
top = Vector((P.x + ARM, P.y, jz - .1)); L = []
drop = top.z - LZ
n = 6
for i in range(n):            # chain links, alternately turned
    zz = top.z - .1 - (drop - .72) * i / (n - 1)
    pts = [(.05 * math.cos(t), 0, .095 * math.sin(t)) for t in (2 * math.pi * j / 8 for j in range(8))]
    L.append(tube('link', pts, .022, IRON, n=5, M=T(top.x, top.y, zz, rz=(i % 2) * math.pi / 2 + .4), bevel=0, closed=True, side=Vector((0, 1, 0))))
bail = [(0, .36 * math.cos(t), .48 * math.sin(t)) for t in (math.pi * j / 10 for j in range(11))]
L.append(tube('bail', bail, .035, IRON, n=6, M=T(top.x, top.y, LZ), bevel=0, side=Vector((1, 0, 0))))
chain = pivot(join(L, 'chain'), top); chain.parent = jib; chain.location = top - jib.location
LB = [revolve('ladle', [(0, -.36), (.22, -.34), (.3, -.1), (.33, .2), (.27, .2), (.25, 0), (0, -.02)], IRON, n=16, M=T(top.x, top.y, LZ), bevel=.015, cap=False),
      revolve('lb', [(.315, -.02), (.35, .0), (.352, .08), (.32, .1)], BRASS, n=16, M=T(top.x, top.y, LZ), bevel=0, cap=False),
      tube('lip', [(.2, 0, .13), (.42, 0, .2)], .1, IRON, n=8, M=T(top.x, top.y, LZ), bevel=0, flat=(.5, 1)),
      tube('ax', [(0, -.4, 0), (0, .4, 0)], .05, BRASS, n=8, M=T(top.x, top.y, LZ), bevel=0)]
ladle = pivot(join(LB, 'ladle'), (top.x, top.y, LZ)); ladle.parent = chain; ladle.location = (0, 0, LZ - top.z)
lm = pivot(revolve('glow_ladle', [(0, .0), (.29, .0)], (1, 1, 1), n=16, M=T(top.x, top.y, LZ), bevel=0, cap=False, material='metal'), (top.x, top.y, LZ)); lm.parent = chain; lm.location = (0, 0, LZ - top.z)

# ---------- casting wheel: six moulds, one step a loop ----------
S.append(revolve('base', [(0, 0), (.5, 0), (.4, .3), (0, .3)], STONE_W, n=14, M=T(*W), kind=1, bevel=.04))
CW = [revolve('wheel', [(0, .3), (.98, .3), (1.02, .36), (1.02, .46), (.98, .5), (0, .5)], IRON, n=30, M=T(*W), bevel=.0, cap=False),
      revolve('rim', [(.93, .48), (.95, .55), (1.04, .55), (1.06, .47), (1.06, .36), (1.0, .33)], BRASS, n=30, M=T(*W), bevel=0, cap=False),
      revolve('hub', [(.26, .5), (.24, .62), (.1, .7), (0, .7)], BRASS, n=12, M=T(*W), bevel=.02, cap=False)]
ing = []
for i in range(6):
    a = math.pi / 2 - i * math.pi / 3; M = T(W.x, W.y, W.z + .48, rz=a) @ T(.62, 0, 0)
    for dx, dy, sx, sy in ((0, .165, .5, .07), (0, -.165, .5, .07), (.225, 0, .07, .28), (-.225, 0, .07, .28)):
        CW.append(box('mould', sx, sy, .16, IRON_D, M=M @ T(dx, dy), bevel=.018, worn=1.7))
    ing.append(box(f'glow_ingot{i}', .39, .27, .13, (1, 1, 1), M=M, taper=.86, bevel=.02, material=f'ingot{i}'))
wheel = pivot(join(CW, 'wheel'), W)
for o in ing: pivot(o, W); o.parent = wheel; o.location = (0, 0, 0)
# quench hood over the wheel's far-left side: moulds go in dull and come out empty
qa = math.pi * 1.5 - math.pi / 3 * 1 - .0
QH = T(W.x, W.y, W.z, rz=math.pi + .52)
S.append(tube('hood', [(.62, -.36, .52), (.62, -.30, .92), (.62, 0, 1.08), (.62, .30, .92), (.62, .36, .52)], .34, IRON, n=4, M=QH, bevel=.03, flat=(1, .16), side=Vector((1, 0, 0))))
S.append(tube('hoodp', [(.7, 0, 1.05), (.7, 0, 1.4)], .1, BRASS, n=10, M=QH, bevel=0))
for q in (-.36, .36): S.append(box('leg', .5, .1, .52, IRON_D, M=QH @ T(.68, q * 1.04, 0), bevel=.02))
HOOD = QH @ Vector((.7, 0, 1.42))

# ---------- bellows driven by a crank ----------
H = Vector((2.55, 1.35, Z + 1.0)); BL = 1.5     # hinge at the nozzle, boards run to +x
S.append(tube('nozzle', [(1.9, 1.45, Z + .95), (2.2, 1.40, Z + .98), (2.6, 1.35, Z + 1.0)], [.1, .13, .2], BRASS, n=12, bevel=0))
def board(name, z0, col=WOOD):
    bm = bmesh.new(); out = [(0, .16), (.5, .42), (1.0, .5), (1.38, .4), (1.5, .16)]; pts = out + [(x, -y) for x, y in reversed(out)]
    a = [bm.verts.new((x, y, z0)) for x, y in pts]; b = [bm.verts.new((x, y, z0 + .09)) for x, y in pts]
    bm.faces.new(a); bm.faces.new(b)
    for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((a[i], a[j], b[j], b[i]))
    return finish(bm, name, col, M=T(*H), kind=.5, bevel=.025)
S.append(board('low', -.09))
for x, y in ((.45, .3), (.45, -.3), (1.3, .3), (1.3, -.3)): S.append(box('bl', .13, .13, .93, WOOD_D, M=T(H.x + x, H.y + y, Z), kind=.5, bevel=.02))
tb = [board('top', 0), tube('strap', [(1.44, 0, .05), (1.72, 0, .05)], .05, IRON, n=6, M=T(*H), bevel=0)]
for x in (.45, .95): tb.append(box('slat', .1, .8 if x > .5 else .7, .06, BRASS, M=T(H.x + x, H.y, H.z + .08), bevel=.015))
topb = pivot(join(tb, 'bellowtop'), H)
# leather: five folds, lofted between the boards; a shape key opens it with the top board's angle (0.5 rad = 1)
def leather(ang):
    V = []; out = [(0, .15), (.5, .40), (1.0, .48), (1.36, .38), (1.47, .15)]; pts = out + [(x, -y) for x, y in reversed(out)]; m = 10
    for i in range(m + 1):
        t = i / m; puff = 1 + (.10 if i % 2 else -.07)
        for x, y in pts: V.append((H.x + (.05 + x * (puff if x > .2 else 1)) * math.cos(ang * t), H.y + y * puff, H.z + (.05 + x) * math.sin(ang * t) + .001 * i))
    return V, len(pts), m
V, np_, m = leather(.36)
me = bpy.data.meshes.new('leather'); me.from_pydata(V, [], [(i * np_ + j, i * np_ + (j + 1) % np_, (i + 1) * np_ + (j + 1) % np_, (i + 1) * np_ + j) for i in range(m) for j in range(np_)]); me.update()
at = me.color_attributes.new('alb', 'FLOAT_COLOR', 'CORNER')
for p in me.polygons:
    p.use_smooth = True
    for li in p.loop_indices: k = 2.0 if (me.loops[li].vertex_index // np_) % 2 else 1.2; at.data[li].color = (LEATHER[0] * k, LEATHER[1] * k, LEATHER[2] * k, 0)
me.materials.append(mat('atlas')); lea = bpy.data.objects.new('leather', me); sc.collection.objects.link(lea)
lea.shape_key_add(name='Basis')
for nm, an_ in (('open', .56), ('shut', .10)):
    kb = lea.shape_key_add(name=nm); vv = leather(an_)[0]
    for i, v in enumerate(vv): kb.data[i].co = v
topb.rotation_euler.y = -.36
# crank wheel, facing the camera, with its rod to the board's strap
C = Vector((H.x + 1.66, H.y - .30, Z + .62)); CR = .23; ROD = 1.1
S.append(box('stand', .3, .16, .66, STONE_D, M=T(C.x, C.y + .16, Z), kind=1, bevel=.04))
wr = [revolve('fly', [(.42, -.05), (.52, -.05), (.52, .05), (.42, .05), (.42, -.05)], BRASS, n=22, M=T(C.x, C.y, C.z, rx=math.pi / 2), bevel=0, cap=False), revolve('hub', [(0, -.09), (.1, -.09), (.1, .09), (0, .09)], IRON, n=10, M=T(C.x, C.y, C.z, rx=math.pi / 2), bevel=0, cap=False)]
for i in range(5): wr.append(box('spoke', .08, .06, .42, IRON, M=T(C.x, C.y, C.z, ry=2 * math.pi * i / 5 + .3), bevel=0))
wr.append(tube('pin', [(C.x, C.y + .05, C.z + CR), (C.x, C.y - .13, C.z + CR)], .055, BRASS, n=8, bevel=0))
fly = pivot(join(wr, 'fly'), C)
rod = pivot(join([box('rod', .075, .05, ROD, IRON, M=T(C.x, C.y - .1, C.z), bevel=.012), revolve('eye', [(0, -.05), (.09, -.05), (.09, .05), (0, .05)], BRASS, n=10, M=T(C.x, C.y - .1, C.z, rx=math.pi / 2), bevel=0, cap=False), revolve('eye', [(0, -.05), (.09, -.05), (.09, .05), (0, .05)], BRASS, n=10, M=T(C.x, C.y - .1, C.z + ROD, rx=math.pi / 2), bevel=0, cap=False)], 'rod'), (C.x, C.y - .1, C.z))

static = join(S, 'plaza')

# ---------- machine animation (sampled every frame, linear keys) ----------
def key(o, path, f, i=-1): o.keyframe_insert(path, index=i, frame=f)
sm = lambda t: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(max(0, min(1, t)))
seg = lambda f, a, b: sm((f - a) / (b - a))
A0, A1 = -.21, math.atan2(W.y + .62 - P.y, W.x - P.x)   # crane over the spout / over the mould
def jibang(f): return A0 + (A1 - A0) * (seg(f, 150, 196) - seg(f, 292, 340))
# the ladle hangs: a damped pendulum driven by the jib's swing, run twice so the loop closes
th = om = 0.; sway = {}
for lap in range(3):
    for f in range(F):
        for q in range(4):
            x = f + q / 4; acc = (jibang((x + .5) % F) - 2 * jibang(x % F) + jibang((x - .5) % F)) / (.5 / 30) ** 2 if 1 < x < F - 1 else 0
            om += (-9.0 * th - 1.5 * om - acc * ARM / 1.5 * .8) / 120; th += om / 120
        sway[f] = th
sway[F] = sway[0]
jib.rotation_mode = chain.rotation_mode = ladle.rotation_mode = wheel.rotation_mode = topb.rotation_mode = fly.rotation_mode = rod.rotation_mode = 'XYZ'
E0 = Vector((H.x + 1.66, 0, H.z + .05))
def board_for(ca):
    """top board angle whose strap end is one rod length above the crank pin"""
    px, pz_ = C.x + CR * math.sin(ca), C.z + CR * math.cos(ca); lo, hi = -.1, 1.2
    end = lambda a: (H.x + 1.66 * math.cos(a) - .05 * math.sin(a), H.z + 1.66 * math.sin(a) + .05 * math.cos(a))
    for _ in range(40):
        md = (lo + hi) / 2; x, zz = end(md)
        if math.hypot(x - px, zz - pz_) < ROD: lo = md
        else: hi = md
    return lo, (px, pz_), end(lo)
# the crank turns 7 times a loop and speeds up while the billet is in the fire
turn = lambda f: 2 * math.pi * 7 * (f / F + .035 * (math.sin(2 * math.pi * (f / F - .39)) + math.sin(2 * math.pi * .39)))
angs = []
for f in range(F + 1):
    jib.rotation_euler.z = jibang(f); key(jib, 'rotation_euler', f, 2)
    chain.rotation_euler.x = sway[f]; key(chain, 'rotation_euler', f, 0)
    tilt = 1.12 * (seg(f, 205, 232) - seg(f, 262, 284)); ladle.rotation_euler.y = tilt; key(ladle, 'rotation_euler', f, 1)
    full = .16 * (seg(f, 62, 140) - seg(f, 214, 262)); lm.location.z = LZ - top.z - .0 + full; lm.rotation_euler.y = tilt * .25; key(lm, 'location', f, 2); key(lm, 'rotation_euler', f, 1)
    for o in (halo, hg): o.rotation_euler = (.13, .05, math.pi * f / F); key(o, 'rotation_euler', f)
    s = seg(f, 322, 352); wheel.rotation_euler.z = -math.pi / 3 * (s + .035 * math.sin(math.pi * min(1, max(0, (f - 346) / 14))) * (1 if f > 346 else 0)); key(wheel, 'rotation_euler', f, 2)
    ca = turn(f); a, pin, e = board_for(ca); angs.append(a)
    fly.rotation_euler.y = ca; key(fly, 'rotation_euler', f, 1); topb.rotation_euler.y = -a; key(topb, 'rotation_euler', f, 1)
    rod.location = (pin[0], C.y - .1, pin[1]); rod.rotation_euler.y = math.atan2(e[0] - pin[0], e[1] - pin[1]); key(rod, 'location', f); key(rod, 'rotation_euler', f, 1)
    kb = lea.data.shape_keys.key_blocks; kb['open'].value = max(0, (a - .36) / .2); kb['shut'].value = max(0, (.36 - a) / .26)
    for n_ in ('open', 'shut'): kb[n_].keyframe_insert('value', frame=f)
print('bellows angle', min(angs), max(angs), 'jib', A0, A1, 'sway', max(map(abs, sway.values())))

arm, body, billet = build_smith()
track = animate_smith(arm, F)
arm.scale = (SCALE,) * 3; arm.location = PIV * (1 - SCALE) + Vector((0, 0, .02))
track['billet'] = [[round(v, 3) for v in PIV + (Vector(b) - PIV) * SCALE] for b in track['billet']]
import json
json.dump({'frames': F, 'fps': 30, 'mouth': [K.x, MY, K.z + .7], 'spout': [SP.x, SP.y, SZ - .1], 'pour': [W.x, W.y + .62, W.z + .6], 'flue': list(FLUE), 'hood': list(HOOD), 'anvil': [A.x, A.y, A.z + .97 * SCALE], 'turns': 7,
           'pump': [round(a, 3) for a in angs[::6]], **track}, open(f'{OUT}/furnace.json', 'w'))
sc.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/furnace.blend')
