"""New land for the Town: a floating rock that docks to the island, with two round pads to build on.
python3 land.py <out dir> south|far     south: pads side by side; far: pads one behind the other"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
OUT, WHICH = sys.argv[1], sys.argv[2]; NAME = 'land-' + WHICH
reset(); kit.rnd.seed(11 if WHICH == 'south' else 23)
far = WHICH == 'far'; RX, RY = (3.5, 5.6) if far else (5.7, 3.3); PADS = [(0, 2.7), (0, -2.7)] if far else [(-2.7, 0), (2.7, 0)]
GROUND, ROCK, ROCK_D, ROCK_L = (.51, .395, .27), (.42, .35, .34), (.30, .255, .28), (.53, .44, .38)
S = []; n = 30
ph = [rnd.uniform(0, 6.3) for _ in range(4)]
out = lambda a: 1 + .07 * math.sin(3 * a + ph[0]) + .05 * math.sin(5 * a + ph[1]) + .035 * math.sin(9 * a + ph[2])
pt = lambda a, k, z: Vector((RX * out(a) * k * math.cos(a), RY * out(a) * k * math.sin(a), z))
# the ground: a dusty top that dips a little to the rim
bm = bmesh.new(); rings = [[bm.verts.new(pt(2 * math.pi * i / n, k, z + (rnd.uniform(-.04, .04) if k > .3 else 0))) for i in range(n)] for k, z in ((1.0, -.22), (.93, -.02), (.7, 0), (.35, .02))]
for a, b in zip(rings, rings[1:]):
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
bm.faces.new(rings[-1]); S.append(finish(bm, 'plaza', GROUND, kind=.9, bevel=0))
# the cliff: courses of split slabs, each course a little further in, broken like the key art's crags
z = -.12; k = 1.02
for c, (h, dk) in enumerate(((.95, .03), (1.15, .13), (1.25, .19), (1.3, .22), (1.2, .2))):
    m = (15, 13, 11, 8, 5)[c]; o = rnd.uniform(0, 1)
    for i in range(m):
        a0, a1 = 2 * math.pi * (i + o + rnd.uniform(-.13, .13)) / m, 2 * math.pi * (i + 1 + o + rnd.uniform(-.08, .16)) / m; kk = k + rnd.uniform(-.05, .05); lo = z - h * rnd.uniform(.95, 1.35)
        bm = bmesh.new(); top, bot = [], []
        for t in (0, .5, 1):
            a = a0 + (a1 - a0) * t; b = 1.02 if t == .5 else 1
            top.append(bm.verts.new(pt(a, kk * b, z + rnd.uniform(-.10, .10)))); bot.append(bm.verts.new(pt(a, (kk - dk * .75) * b, lo)))
        ti, bi = bm.verts.new(pt((a0 + a1) / 2, max(.05, kk - .5), z)), bm.verts.new(pt((a0 + a1) / 2, max(.03, kk - dk - .4), lo))
        bm.faces.new(top + [ti]); bm.faces.new(bot[::-1] + [bi])
        for q in range(2): bm.faces.new((top[q], bot[q], bot[q + 1], top[q + 1]))
        bm.faces.new((top[2], bot[2], bi, ti)); bm.faces.new((ti, bi, bot[0], top[0]))
        S.append(finish(bm, 'slab', (ROCK, ROCK_D, ROCK_L)[(i * 5 + c) % 3] if c < 2 else ROCK_D, kind=1, bevel=.09, jitter=.09, worn=1.38))
    z -= h * .86; k -= dk
# boulders on the rim, away from the front so the pads stay in sight
for i in range(13):
    a = math.pi * (.05 + .9 * i / 12) + rnd.uniform(-.1, .1); s = rnd.uniform(.45, .95) * (1 if .15 < i / 12 < .85 else .8); p = pt(a, .97, -.1)
    if any((Vector(q) - p.xy).length < 1.95 for q in PADS) and s > .6: s = .5
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
    for v in bm.verts: v.co *= rnd.uniform(.72, 1.16); v.co.z = max(-.3, v.co.z)
    S.append(finish(bm, 'boulder', ROCK_L if i % 2 else ROCK, kind=1, bevel=.03, worn=1.12, M=T(p.x, p.y, p.z, rz=rnd.uniform(0, 6), s=(s, s * .8, s * rnd.uniform(.8, 1.35))), jitter=.08))
# two building pads: small rune plots of the island's own kind
for px_, py_ in PADS:
    m = 14
    for i in range(m): S.append(wedge('curb', 1.72, 2.12, 2 * math.pi * i / m + .02, 2 * math.pi * (i + 1) / m - .02, -.1, .17, STONE, n=3, M=T(px_, py_, 0), rough=.02, kind=1, bevel=.05, jitter=.08))
    S.append(revolve('bed', [(0, .09), (1.2, .09), (1.72, .08)], STONE_D, n=28, M=T(px_, py_, 0), cap=False, bevel=0, kind=1)); S.append(revolve('ring', [(1.05, .06), (1.05, .14), (1.2, .14), (1.2, .06)], BRASS, n=32, M=T(px_, py_, 0), cap=False, bevel=0))
# a lantern of the road, grass tufts, and rift crystal showing through the broken underside
lx, ly = (2.35, .2) if far else (0, 1.65)
S += [box('lp', .5, .5, .16, IRON, M=T(lx, ly, -.02), bevel=.04), box('lp', .34, .34, .12, BRASS, M=T(lx, ly, .14), bevel=.02), revolve('lt', [(.34, 0), (.30, .08), (.12, .26), (.05, .42), (0, .44)], IRON, n=4, M=T(lx, ly, .84, rz=math.pi / 4), bevel=.015)]
for q in range(4): a = math.pi / 4 + q * math.pi / 2; S.append(box('lb', .06, .06, .62, IRON, M=T(lx + .19 * math.cos(a), ly + .19 * math.sin(a), .25), bevel=0))
G = [box('g', .22, .22, .56, (1, 1, 1), M=T(lx, ly, .27), bevel=0, material='tech')]
C = []
for i in range(9):
    a = -math.pi / 2 + rnd.uniform(-1.25, 1.25); h = rnd.uniform(.7, 1.5); p = pt(a, rnd.uniform(.60, .80), -1.9 - rnd.uniform(0, 1.0))
    C.append(revolve('c', [(0, 0), (.17, .05), (.19, h * .65), (0, h)], (1, 1, 1), n=5, M=T(p.x, p.y, p.z, rx=2.1 + rnd.uniform(-.3, .3), rz=a + math.pi / 2 + rnd.uniform(-.4, .4)), bevel=0, material='crystal'))
for i in range(34):
    a = rnd.uniform(0, 6.283); p = pt(a, rnd.uniform(.72, .92), .0)
    if any((Vector(q) - p.xy).length < 2.2 for q in PADS): continue
    for j in range(3): S.append(revolve('tuft', [(.05, 0), (0, rnd.uniform(.22, .4))], (.36, .33, .16), n=3, M=T(p.x + rnd.uniform(-.12, .12), p.y + rnd.uniform(-.1, .1), -.03, rnd.uniform(-.4, .4), rnd.uniform(-.4, .4)), bevel=0))
join(S, 'plaza'); join(G, 'glow_tech'); join(C, 'glow_crystal')
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{NAME}.blend')
