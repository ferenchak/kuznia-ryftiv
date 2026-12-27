"""Trial corner of the base as one scene: a terraced slope, one street and three lots that take any of the three buildings.
python3 art-src/base3d/corner.py <out.png> <order, e.g. forge,hall,market>
Every lot is an irregular yard cut into the slope, level at its own height, with its door side on the street. A building brings
no ground of its own: only a footing that goes below the yard, so it can stand on any lot. Buildings are plain volumes until
their models exist; pass a folder of <name>.glb as the third argument to use models."""
# The story every object must fit: one ship fell here from the upper right and broke in two. The fore part lies on the crest, its reactor still
# runs; a channel takes the power to the ring at the head of the street (heroes leave for raids through it), down the street and to every
# door. The rear part lies lower on the same line: people cut metal from it, so roofs and walls are mended with plates. The crew's pods
# became homes, the glass dome is the town's garden, the boats moor at a jetty on the edge. Crystals and strange trees grow only where the
# reactor leaked. Every door has a path. Nothing hangs in the air without a reason.
import bpy, sys, math, random, os
from mathutils import Vector, noise
OUT, ORDER = sys.argv[1], sys.argv[2].split(','); GLB = sys.argv[3] if len(sys.argv) > 3 else ''
random.seed(7); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene

def mat(name, col, rough=.9, emit=0, bump=0, scale=6, col2=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    if bump or col2:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 8
        g = n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'], t.inputs['Vector'])
        if col2:
            r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
            r.color_ramp.elements[0].color = (*col, 1); r.color_ramp.elements[1].color = (*col2, 1); l.new(t.outputs['Fac'], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
        if bump: u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; l.new(t.outputs['Fac'], u.inputs['Height']); l.new(u.outputs[0], b.inputs['Normal'])
    return m
GRASS = mat('grass', (.10, .13, .035), bump=.6, scale=5, col2=(.20, .19, .07)); EARTH = mat('yard', (.30, .24, .16), bump=.5, scale=4, col2=(.42, .36, .27))
ROCK = mat('rock', (.12, .10, .08), bump=1, scale=3.4, col2=(.36, .32, .26)); STONE = mat('stone', (.27, .24, .19), bump=.8, scale=2.2, col2=(.47, .42, .34)); MOSS = mat('moss', (.13, .15, .06), bump=.9, scale=3, col2=(.40, .36, .28))
PATH = mat('path', (.13, .11, .08), bump=.8, scale=1.1, col2=(.31, .27, .21)); CYAN = mat('cyan', (.1, .8, .85), emit=3); LEAF = mat('leaf', (.05, .09, .03), bump=1, scale=9, col2=(.10, .14, .04)); WOOD = mat('wood', (.07, .042, .024), bump=.9, scale=7, col2=(.21, .135, .08))
SLATE = mat('slate', (.115, .12, .13), bump=.7, scale=1.6, col2=(.24, .23, .21)); RED = mat('red', (.42, .07, .04), bump=.5, scale=9); COPPER = mat('copper', (.42, .17, .08), rough=.45, bump=.3); FIRE = mat('fire', (1, .32, .05), emit=9); CREAM = mat('cream', (.75, .66, .5))

# x to the right, y away from the viewer, z up. A lot: the yard's outline, its height, the door's point and the way it looks
LOTS = [dict(p=[(-9.6, 4.4), (-4.2, 3.6), (-2.2, 4.8), (-2.6, 9.2), (-5.2, 10.4), (-9.2, 9.4)], z=5.2, c=(-5.9, 7.1), turn=8),
        dict(p=[(1.6, 2.0), (4.0, .8), (8.8, 1.6), (9.4, 5.6), (6.6, 7.2), (2.2, 6.4)], z=3.6, c=(5.5, 4.1), turn=-10),
        dict(p=[(-9.4, -5.8), (-4.6, -6.6), (-2.6, -4.6), (-2.4, -1.0), (-5.0, .4), (-9.0, -.6)], z=1.6, c=(-5.9, -3.1), turn=10),
        dict(p=[(-4.4, 12.6), (-1.6, 11.4), (2.4, 11.4), (5.0, 12.8), (5.4, 16.6), (2.6, 18.6), (-2.2, 18.6), (-4.8, 16.6)], z=7.9, c=(.3, 15.2), turn=0)]      # the Keep's, on the crest
CY, RX, RY = 2.4, 12.4, 16.6      # the island's middle and half-widths
STREET = [(1.6, -11.5, 0), (1.3, -8, .5), (.2, -5, 1.3), (-.9, -2, 2.0), (-.4, .8, 2.8), (.2, 3.4, 3.7), (-.8, 6.0, 4.7), (.3, 8.6, 5.7), (.35, 11.2, 7.3)]
def seg(px, py, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy))); return math.hypot(px - a[0] - t * dx, py - a[1] - t * dy), t
def metal(name, col, col2, rough=.42):
    m = mat(name, col, rough=rough, bump=.25, scale=2.6, col2=col2); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .75; return m
ALLOY = metal('alloy', (.045, .055, .075), (.13, .14, .165), .55); TIN = metal('tin', (.06, .075, .085), (.13, .10, .07), .78); BRASS = metal('brass', (.38, .24, .08), (.20, .13, .06), .38)
RIFT = mat('rift', (.02, .62, .80), emit=4.5); VOID = mat('void', (.30, .06, .95), emit=4.5)
def crystal_mat(name, a, b):
    m = mat(name, a, rough=.12, scale=1.6, col2=b); q = m.node_tree.nodes['Principled BSDF']; q.inputs['Emission Color'].default_value = (*b, 1); q.inputs['Emission Strength'].default_value = .38; return m
CRYSTAL = [crystal_mat('cr1', (.02, .30, .42), (.05, .75, .90)), crystal_mat('cr2', (.07, .04, .17), (.26, .16, .50))]
SPENT = mat('spent', (.02, .07, .08), rough=.3); DULL = mat('dull', (.10, .075, .05), rough=.7, bump=.3, col2=(.17, .12, .07)); DIM = mat('dim', (.02, .45, .58), emit=1.4)
def curve(P, n=10):
    o = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(n):
            t = k / n; o.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(3)))
    return o + [P[-1]]
WAY = curve(STREET)
def street(x, y):
    best = (99, 0)
    for a, b in zip(WAY, WAY[1:]):
        d, t = seg(x, y, a, b)
        if d < best[0]: best = (d, a[2] + (b[2] - a[2]) * t)
    return best
def inside(x, y, P):
    r = False
    for (x1, y1), (x2, y2) in zip(P, P[1:] + P[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: r = not r
    return r
def edge(x, y, P): return min(seg(x, y, a, b)[0] for a, b in zip(P, P[1:] + P[:1]))
# The spring under the Keep cools the reactor and runs round the Forge, under the jetty and over the edge
BROOK = [(4.0, 11.75, 5.75), (4.15, 10.4, 5.6), (4.75, 9.1, 5.35), (6.1, 8.25, 5.0), (8.0, 7.75, 4.6), (9.7, 6.7, 4.15), (10.3, 4.4, 3.6), (10.35, 1.6, 3.1), (10.1, -1.2, 2.6), (9.7, -3.3, 2.1), (9.35, -4.8, 1.75)]
def brook(x, y):
    best = (99, 0)
    for a, b in zip(BROOK, BROOK[1:]):
        d, t = seg(x, y, a, b)
        if d < best[0]: best = (d, a[2] + (b[2] - a[2]) * t)
    return best
SHELF = (-6.5, 12.0, 6.0)      # level ground for the ring
STEP = 1.05      # the slope was cut into terraces of this height
def terrace(h):
    k = h / STEP; i = math.floor(k); f = k - i; return (i + .28 * f + .72 * min(1, max(0, (f - .86) / .1))) * STEP
def ground(x, y):
    """height and what lies there: 0 grass, 1 yard, 2 street, 3 rock"""
    n = noise.fractal(Vector((x * .22, y * .22, 3)), 1, 2, 4); base = (y + 11.5) * .285 + n * .7 ; base = terrace(base) + .1 * noise.noise(Vector((x * 1.4, y * 1.4, 0)))
    d, sz = street(x, y); w = .92
    if d < w: return sz + .02 * noise.noise(Vector((x * 5, y * 5, 1))), 2
    for L in LOTS:
        if inside(x, y, L['p']): return L['z'] + .04 * noise.noise(Vector((x * 2, y * 2, 5))), 1
    e = min((edge(x, y, L['p']), L['z']) for L in LOTS)
    if e[0] < 1.6: k = e[0] / 1.6; k = k * k * (3 - 2 * k); base = e[1] * (1 - k) + base * k
    if d < w + 1.4: k = (d - w) / 1.4; k = k * k * (3 - 2 * k); base = sz * (1 - k) + base * k
    q = math.dist((x, y), SHELF[:2])
    if q < 3.1 and e[0] > .2: k = min(1, max(0, (q - 2.3) / .8)); base = SHELF[2] * (1 - k) + base * k
    b_, bz = brook(x, y)
    if b_ < 1.1: k = min(1, max(0, (b_ - .42) / .6)); base = (bz - .3) * (1 - k) + base * k
    r = math.hypot(x / RX, (y - CY) / RY); rim = r + .06 * noise.noise(Vector((x * .5, y * .5, 9)))
    bare = noise.noise(Vector((x * .33, y * .33, 21)))
    if bare > .2 and e[0] > .5 and d > w + .8 and brook(x, y)[0] > 1.2 and math.dist((x, y), SHELF[:2]) > 3: base += (bare - .2) * 1.6 * abs(noise.fractal(Vector((x, y, 8)), 1, 2, 5)); kind = 3
    else: kind = 0
    fx = 7.4 + (y - 1) * .05
    if (y < -4.6 or y > 7.9) and abs(x - fx) < 2.4 and d > w + .6 and e[0] > .4:
        k = 1 - abs(x - fx) / 2.4; base -= .45 * k; kind = 3 if k > .35 else kind
    if rim > .9: q = min(1, (rim - .9) / .05); base -= (rim - .9) ** 1.3 * 46 + q * 1.4 * abs(noise.fractal(Vector((x * .9, y * .9, 4)), 1, 2, 5)); return base, 3
    return base, kind

N = 220 if os.environ.get('BAKE') else 300; R = 14.0; V, F, M = [], [], []
for j in range(N + 1):
    for i in range(N + 1): x, y = -R + 2 * R * i / N, -14.6 + 34.6 * j / N; h, k = ground(x, y); V.append((x, y, h)); M.append(k)
for j in range(N):
    for i in range(N):
        a = j * (N + 1) + i; q = (a, a + 1, a + N + 2, a + N + 1)
        if min(V[t][2] for t in q) > -9: F.append(q)
me = bpy.data.meshes.new('land'); me.from_pydata(V, [], F); land = bpy.data.objects.new('land', me); S.collection.objects.link(land)
for m in (GRASS, EARTH, EARTH, ROCK): me.materials.append(m)
for p in me.polygons:
    kinds = [M[v] for v in p.vertices]; zs = [V[v][2] for v in p.vertices]; p.material_index = 3 if max(zs) - min(zs) > .16 else max(set(kinds), key=kinds.count); p.use_smooth = True

LITE = bool(os.environ.get('BAKE'))      # for a phone: no bevels, fewer and larger leaves, everything in the same places
def join(name, verts, faces, m, bev=0):
    e = bpy.data.meshes.new(name); e.from_pydata(verts, [], faces); o = bpy.data.objects.new(name, e); e.materials.append(m); S.collection.objects.link(o)
    if bev and not LITE: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 1
    return o
BOX = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
class Stones:
    def __init__(s): s.v, s.f = [], []
    def add(s, c, size, a=0, wob=.06, up=0):
        b = len(s.v); ca, sa = math.cos(a), math.sin(a)
        for ix in (-1, 1):
            for iy in (-1, 1):
                for iz in (-1, 1):
                    x, y, z = [q * d / 2 * (1 + random.uniform(-wob, wob)) for q, d in zip((ix, iy, iz), size)]; s.v.append((c[0] + x * ca - y * sa, c[1] + x * sa + y * ca, c[2] + z + x * up))
        s.f += [tuple(b + i for i in q) for q in BOX]
HOUSES = [(3.7, -4.6, -28, 1.7, 2.2), (6.7, -3.6, 12, 1.5, 1.9), (3.9, -8.2, -24, 1.6, 2.3), (-6.7, 2.0, 40, 1.5, 2.0), (-3.4, 2.1, 24, 1.45, 1.8), (-4.9, -9.0, 30, 1.6, 2.0)]
LANES = [[(-6.5, 11.2), (-5.4, 10.8), (-3.2, 10.6), (-1.6, 9.6), (.2, 9.0)], [(.3, -1.3), (3.2, -1.2), (6.4, -.9), (9.6, -1.2)], [(1.2, -9.9), (3.6, -10.6), (6.0, -9.6)]]      # to the jetty, to the wreck
ROUND = {1: [(6.9, -4.55), (5.6, -4.75), (5.15, -3.2), (5.0, -1.1)], 3: [(-5.95, 1.05), (-4.9, .95), (-4.1, .5), (-3.2, .2), (-2.1, .1), (-1.0, -.3)], 4: [(-2.95, 1.1), (-2.65, .15)]}      # doors whose way must go round a neighbour
for i_, (x, y, t_, w_, d_) in enumerate(HOUSES):      # from every door to the street or to a lane
    if i_ in ROUND: LANES.append(ROUND[i_]); continue
    a_ = math.radians(t_); q = d_ / 2 + .4; a = (x + math.sin(a_) * q, y - math.cos(a_) * q); P_ = [w[:2] for w in WAY] + [(u[0] + (v[0] - u[0]) * k / 8, u[1] + (v[1] - u[1]) * k / 8) for L_ in LANES[:3] for u, v in zip(L_, L_[1:]) for k in range(9)]
    P_ = [q for q in P_ if not any(inside(*q, L['p']) for L in LOTS)]; b = min(P_, key=lambda q: math.dist(q, a) + max(0, q[1] - a[1]) * .6); LANES.append([a, b])
def lane_gap(x, y): return min(seg(x, y, a, b)[0] for L_ in LANES for a, b in zip(L_, L_[1:]))
FEED = min(WAY, key=lambda w: abs(w[1] - 7.1))      # where the reactor's channel meets the street
END = -10.6      # the street ends at a barrier: new land will grow on from here
# cobbles of the street, its kerb and the line of light
cob, wall, line, hull = Stones(), Stones(), Stones(), Stones()
dist = 0
for a, b in zip(WAY, WAY[1:]):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); an = math.atan2(b[1] - a[1], b[0] - a[0]); nx, ny = -math.sin(an), math.cos(an); up = (b[2] - a[2]) / max(L, .01)
    for r in range(max(1, round(L / .2))):
        t = (r + .5) / max(1, round(L / .2)); c = [a[i] + (b[i] - a[i]) * t for i in range(3)]; dist += 1
        for q in range(9):
            o = (q - 4.25) * .212 + (.1 if dist % 2 else 0) + random.uniform(-.02, .02)
            if abs(o) < .16:
                if q == 4 and dist % 2: hull.add((c[0], c[1], c[2] + .035), (.39, .3, .13), an, .03, up)
                continue
            if random.random() > .05: cob.add((c[0] + nx * o, c[1] + ny * o, c[2] + .03 + random.uniform(-.02, .015)), (.18, .2, .13), an + random.uniform(-.09, .09), .16, up)
        if END + .2 < c[1] < 11 and noise.noise(Vector((c[0] * .8, c[1] * .8, 7))) > -.25: line.add((c[0], c[1], c[2] + .12), (.21, .036, .05), an, 0, up)
        for sgn in (-1, 1):
            x, y = c[0] + nx * 1.02 * sgn, c[1] + ny * 1.02 * sgn
            if lane_gap(x, y) > .55 and math.dist((x, y), (FEED[0] + 1.02, FEED[1])) > .55 and not any(inside(x + nx * sgn * .5, y + ny * sgn * .5, L_['p']) or edge(x, y, L_['p']) < .8 for L_ in LOTS): wall.add((x, y, c[2] + .16), (.24, .19, .34), an, .2, up)
pave = []
# retaining walls: only where the ground falls away from a yard; the street side stays open
for L in LOTS:
    P = L['p']
    for a, b in zip(P, P[1:] + P[:1]):
        n = max(1, round(math.dist(a, b) / .42)); an = math.atan2(b[1] - a[1], b[0] - a[0])
        for i in range(n):
            t = (i + .5) / n; x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; ox, oy = math.sin(an), -math.cos(an)
            if street(x, y)[0] < 1.9: continue
            out = ground(x + ox * 1.1, y + oy * 1.1)[0]; low = min(out, L['z']) - .5; top = max(L['z'] + .34, min(out, L['z'] + 1.2) + .1); z = low; row = 0
            while z < top: h = random.uniform(.2, .3); (hull if noise.noise(Vector((x * .55, y * .55, 31))) > .2 and row % 4 < 3 else wall).add((x + (.1 if row % 2 else -.1) * math.cos(an), y + (.1 if row % 2 else -.1) * math.sin(an), z + h / 2), (.42, .36, h), an, .1); z += h; row += 1
    # flagstones from the door to the street
    d0 = min(WAY, key=lambda w: math.dist(w[:2], L['c'])); 
    for i in range(26):
        t = i / 25; x, y = L['c'][0] + (d0[0] - L['c'][0]) * t, L['c'][1] + (d0[1] - L['c'][1]) * t; z0 = L['z'] if inside(x, y, P) else None
        if z0 is None: z0 = L['z'] + (d0[2] - L['z']) * min(1, max(0, (t - .55) / .3))
        if street(x, y)[0] > .1 and 3.0 < t * math.dist(L['c'], d0[:2]): hull.add((x, y, z0 + .06), (.36, .26, .1), math.atan2(d0[1] - L['c'][1], d0[0] - L['c'][0]), .03); line.add((x, y, z0 + .115), (.36, .035, .03), math.atan2(d0[1] - L['c'][1], d0[0] - L['c'][0]), 0)
        for q in range(-2, 3):
            if q and street(x, y + q * .34)[0] > .98: pave.append((x + random.uniform(-.05, .05), y + q * .34, z0 + .03))
for o, m, b in ((cob, PATH, .025), (wall, MOSS, .03), (line, RIFT, 0), (hull, ALLOY, .03)): join('stones', o.v, o.f, m, b)
# what grows between: every kind is one mesh, placed many times
def leafy(name, clumps, n, size, m, trunk=0):
    v, f = [], []
    for (cx, cy, cz, r) in clumps:
        for i in range(n):
            d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1) + .3)).normalized(); c = Vector((cx, cy, cz)) + Vector((d.x, d.y, d.z * .8)) * r * random.uniform(.7, 1.05)
            u = d.cross(Vector((random.random(), random.random(), random.random()))).normalized(); w = (d + Vector((random.gauss(0, .4), random.gauss(0, .4), random.gauss(0, .4)))).cross(u).normalized(); q = size * random.uniform(.6, 1.2); b = len(v)
            if LITE and i % 5 > (0 if name[0] == 't' else 1): continue
            q *= 1.5 if LITE else 1; v += [c - u * q * .5, c + w * q * .45, c + u * q * .7, c - w * q * .45]; f.append((b, b + 1, b + 2, b + 3))
    e = bpy.data.meshes.new(name); nl = len(f)
    if trunk:
        b = len(v); v += [Vector((math.cos(i * 1.047) * trunk * q, math.sin(i * 1.047) * trunk * q, z)) for z, q in ((-.3, 1.5), (clumps[0][2], .6)) for i in range(6)]; f += [(b + i, b + (i + 1) % 6, b + 6 + (i + 1) % 6, b + 6 + i) for i in range(6)]
    e.from_pydata(v, [], f); e.materials.append(m); e.materials.append(WOOD)
    for p in e.polygons: p.material_index = int(p.index >= nl)
    return e
def leaf(name, a, b): m = mat(name, a, rough=.7, scale=2.5, col2=b); return m
G1, G2, G3 = leaf('l1', (.07, .12, .025), (.17, .20, .04)), leaf('l2', (.05, .10, .035), (.11, .16, .05)), leaf('l3', (.20, .17, .03), (.12, .15, .03)); TUFT = leaf('tuft', (.12, .15, .035), (.26, .24, .08)); LILAC = leaf('lilac', (.30, .16, .42), (.42, .22, .40))
def crown(h, r): return [(0, 0, h, r)] + [(math.cos(i * 1.257 + h) * r * .75, math.sin(i * 1.257 + h) * r * .75, h - r * random.uniform(.1, .5), r * random.uniform(.55, .75)) for i in range(5)] + [(random.uniform(-.2, .2), 0, h + r * .7, r * .6)]
def fir(h): return [(0, 0, h * (.2 + .13 * i), .62 * (1 - i / 6.6)) for i in range(6)]
G4, G5 = leaf('l4', (.015, .09, .11), (.04, .20, .20)), leaf('l5', (.09, .04, .13), (.20, .09, .20))
TREES = [leafy('oak1', crown(1.5, .75), 420, .17, G1, .13), leafy('oak2', crown(1.2, .6), 420, .16, G3, .11), leafy('oak3', crown(1.7, .8), 420, .17, G2, .14), leafy('fir1', fir(2.8), 420, .16, G4, .1), leafy('fir2', fir(2.2), 420, .15, G2, .09), leafy('oak4', crown(1.5, .7), 420, .16, G5, .12), leafy('oak5', crown(1.3, .65), 420, .16, G4, .11)]
BUSH = [leafy('bush1', [(0, 0, .12, .33), (.28, .1, .08, .25)], 260, .12, G1), leafy('bush2', [(0, 0, .1, .28)], 260, .11, G3), leafy('bloom', [(0, 0, .1, .26), (.2, -.1, .06, .18)], 170, .09, LILAC)]
TUFTS = [leafy('t%d' % i, [(random.uniform(-.2, .2), random.uniform(-.2, .2), 0, .1) for _ in range(5)], 26, .11, TUFT) for i in range(3)]
def put(e, x, y, z, s, a=None): o = bpy.data.objects.new(e.name, e); o.location = (x, y, z); o.scale = (s,) * 3; o.rotation_euler = (0, 0, random.uniform(0, 6.28) if a is None else a); S.collection.objects.link(o); return o
def block(c, s, m, bev=.03): q = Stones(); q.add(c, s, 0, 0); return join('b', q.v, q.f, m, bev)
WARM = mat('warm', (1, .30, .03), emit=.9); PLASTER = mat('plaster', (.42, .35, .25), bump=.4, scale=6, col2=(.52, .45, .34))
def gable(w, d, z, h, m, over=.3):
    w, d = w / 2 + over, d / 2 + over; return join('r', [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z), (0, -d, z + h), (0, d, z + h)], [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5), (0, 3, 2, 1)], m)
def tube(x, y, z0, z1, rad, m): bpy.ops.mesh.primitive_cylinder_add(radius=rad, depth=z1 - z0, vertices=16, location=(x, y, (z0 + z1) / 2)); o = bpy.context.object; o.data.materials.append(m); return o
def ring(c, R_, t, m, tilt=(0, 0), face=False, arc=1.0, n=40):
    bpy.ops.mesh.primitive_torus_add(major_radius=R_, minor_radius=t, major_segments=n, minor_segments=8, location=c); o = bpy.context.object; o.rotation_euler = (math.pi / 2, 0, 0) if face else (tilt[0], tilt[1], 0); o.data.materials.append(m); return [o]
def flue(x, y, z): return [tube(x, y, z, z + 1.15, .13, ALLOY), tube(x, y, z + 1.1, z + 1.2, .18, BRASS)]
def dish(x, y, z, R_):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=R_, segments=20, ring_count=12, location=(0, 0, 0)); o = bpy.context.object; e = o.data; import bmesh; b = bmesh.new(); b.from_mesh(e); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > -R_ * .35], context='VERTS'); b.to_mesh(e); b.free()
    e.materials.append(BRASS); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .03; o.location = (x, y, z + .75 + R_ * .5); o.rotation_euler = (.75, .35, 0); return [tube(x, y, z - .2, z + .6, .04, ALLOY), o, tube(x, y - .1, z + .55, z + .95, .025, RIFT)]
def shard(c, h, rad, m, lean):
    v = []; 
    for z, k in ((-.25, .8), (h * .72, 1), (h, .0)): v += [(math.cos(i * 1.047) * rad * k, math.sin(i * 1.047) * rad * k, z) for i in range(6)]
    f = [(a + i, a + (i + 1) % 6, a + 6 + (i + 1) % 6, a + 6 + i) for a in (0, 6) for i in range(6)]; o = join('shard', v, f, m); o.location = c; o.rotation_euler = lean; return o
def cluster(x, y, z, s, kind, light=0):
    o = [shard((x + random.gauss(0, .13) * s, y + random.gauss(0, .13) * s, z), random.uniform(.5, 1.25) * s * (1.25 if i == 0 else .8), random.uniform(.08, .15) * s, CRYSTAL[kind], (random.gauss(0, .32), random.gauss(0, .32), random.random())) for i in range(7)]
    if light: d = bpy.data.lights.new('c', 'POINT'); d.energy = light; d.color = ((.1, .75, 1), (.45, .2, 1))[kind]; d.shadow_soft_size = .3; q = bpy.data.objects.new('c', d); q.location = (x, y - .3, z + .7 * s); S.collection.objects.link(q); o.append(q)
    return o
def house(x, y, turn, w=1.7, d=2.2, h=1.25, roof=1.25):
    """a small house of the town: stone foot, timber frame, laid slates"""
    z = ground(x, y)[0] - .3; kind = int(abs(x * 7)) % 3; STONED = kind == 1; o = [block((0, 0, -.2), (w + .16, d + .16, 1.1), MOSS), block((0, 0, h * .5 + .3), (w, d, h), MOSS if STONED else PLASTER)]; T = Stones(); K = Stones(); top = h + .3
    for sx in (-1, 1):
        for i in range(4): T.add((sx * w / 2, -d / 2 + d * i / 3, h * .5 + .3), (.11, .11, h + .05))
        T.add((sx * w / 2, 0, top), (.13, d + .3, .13)); T.add((sx * w / 2, 0, .75), (.1, d, .09))
    for sy in (-1, 1): T.add((0, sy * d / 2, top), (w + .3, .13, .13)); T.add((0, sy * d / 2, top + roof * .4), (.11, .1, roof * .9))
    L = math.hypot(w / 2 + .25, roof); n = round(L / .2)
    for sx in (-1, 1):
        for i in range(n):
            t = (i + .5) / n; k = round((d + .5) / .24)
            for j in range(k):
                b = len(K.v); K.add((0, 0, -.13 * math.sin(math.pi * (j + .5) / k) - random.uniform(0, .02)), (.30, .23, .05), 0, .16); q = math.atan2(roof, w / 2 + .25); cx, cz = sx * (w / 2 + .25) * t, top + roof * (1 - t) + .1
                for m in range(b, b + 8): X, Y, Z = K.v[m]; X -= 0; Z += .02 * (1 if X * sx > 0 else -1) + random.uniform(-.012, .012); K.v[m] = (cx + X * math.cos(q) + Z * math.sin(q) * sx, -d / 2 - .25 + (j + .5) * .24 + (.12 if i % 2 else 0) - .06 + Y, cz - X * math.sin(q) * sx + Z * math.cos(q))
    for sx in (-1, 1):      # window frames
        T.add((sx * w * .33, -d / 2 - .05, .95), (.04, .05, .36)); T.add((sx * w * .33, -d / 2 - .05, .95), (.3, .05, .04))
        for e_ in (-.19, .19): T.add((sx * w * .33, -d / 2 - .05, .95 + e_), (.32, .07, .05))
        for yy in (-.17, .17): T.add((sx * (w / 2 + .04), yy * d, .98), (.05, .04, .38)); T.add((sx * (w / 2 + .04), yy * d, .98), (.05, .28, .04)); T.add((sx * (w / 2 + .04), yy * d, .78), (.07, .34, .05))
    g = [(-w / 2, sy * d / 2, top) for sy in (-1, 1)] + [(w / 2, sy * d / 2, top) for sy in (-1, 1)] + [(0, sy * d / 2, top + roof) for sy in (-1, 1)]
    o += [join('g', g, [(0, 2, 4), (3, 1, 5), (0, 4, 5, 1), (2, 3, 5, 4)], PLASTER), join('t', T.v, T.f, WOOD, .015), join('k', K.v, K.f, TIN if kind == 1 else SLATE), *((block((w * .25, d * .22, top + roof * .8), (.36, .36, 1.1), MOSS),) if (x, y) not in (HOUSES[0][:2], HOUSES[3][:2]) else flue(w * .25, d * .22, top + roof * .5)), block((0, -d / 2 - .02, .74), (.42, .08, .8), WOOD)] + [block((0, -d / 2 - .22 - i * .2, .24 - i * .14), (.62, .22, .16), STONE) for i in range(3)]
    if kind != 2: o += [gable(.62, .5, 0, .3, SLATE, .08)]; o[-1].location = (0, -d / 2 - .25, 1.2); o += [block((q * .3, -d / 2 - .45, .75), (.06, .06, .95), WOOD, 0) for q in (-1, 1)]
    if kind != 1:
        q = block((w / 2 + .42, .15, 1.0), (.95, d * .62, .07), SLATE); q.rotation_euler = (0, .42, 0); o += [q, block((w / 2 + .35, .15, .45), (.6, d * .5, .75), WOOD)]
    o += [block((-w / 2 - .25, -d * .2 + i * .24, .45), (.22, .22, .3), WOOD) for i in range(2)]
    o += [block((sx * w * .33, -d / 2 - .01, .95), (.24, .06, .34), WARM, 0) for sx in (-1, 1)] + [block((sx * (w / 2 + .01), yy * d, .98), (.06, .26, .36), WARM, 0) for sx in (-1, 1) for yy in (-.17, .17)] + [block((0, -d / 2 - .01, top + .42), (.22, .06, .3), WARM, 0)]
    if (x, y) == HOUSES[1][:2]: o += dish(-w * .2, d * .3, top + roof * .8, .34)
    o += ring((0, -d / 2 - .06, top + .5), .24, .035, BRASS, face=True)
    e = bpy.data.objects.new('house', None); S.collection.objects.link(e)
    for q in o: q.parent = e
    e.location = (x, y, z); e.rotation_euler = (0, 0, math.radians(turn))
def lanes():
    q = Stones()
    for n_, L_ in enumerate(LANES):
        for a, b in zip(L_, L_[1:]):
            n = max(1, round(math.dist(a, b) / .3)); an = math.atan2(b[1] - a[1], b[0] - a[0])
            for i in range(n):
                for o in ((-.32, 0, .32) if n_ < 3 else (-.27, 0, .27)):
                    x, y = a[0] + (b[0] - a[0]) * (i + .5) / n - math.sin(an) * o, a[1] + (b[1] - a[1]) * (i + .5) / n + math.cos(an) * o
                    if street(x, y)[0] > .95 and not any(inside(x, y, L['p']) for L in LOTS): q.add((x + random.uniform(-.04, .04), y + random.uniform(-.04, .04), max(ground(x, y)[0], ground(x + .1, y + .1)[0]) + .02), (.27, .29, .14), an + random.uniform(-.2, .2), .14)
    join('lanes', q.v, q.f, PATH, .025)
lanes()
def terraces():
    """fieldstone walls along the steps of the slope, with a stair where a lane goes through"""
    q = Stones(); xs = [-12 + i * .37 for i in range(66)]
    for x in xs:
        y = -12.4
        while y < 18:
            if street(x, y)[0] > 1.35 and lane_gap(x, y) > .75 and brook(x, y)[0] > .8 and min(edge(x, y, L['p']) for L in LOTS) > .45 and not any(inside(x, y, L['p']) for L in LOTS) and math.hypot(x / RX, (y - CY) / RY) < .88 and min(math.dist((x, y), h[:2]) for h in HOUSES) > 1.45:
                a, b = ground(x, y - .12)[0], ground(x, y + .3)[0]
                if b - a > .34:
                    c1, c2 = [next((k for k in range(-9, 10) if ground(x + d, y - .12 + k * .1)[0] - a > .3 * (b - a)), 0) * .1 for d in (-.37, .37)]; an = math.atan2(c2 - c1, .74); z = a - .15; row = 0
                    while z < b + .16: h = random.uniform(.17, .26); q.add((x + (.09 if row % 2 else -.09), y + .02 + row * .025, z + h / 2), (.40, .34, h), an + random.uniform(-.05, .05), .13); z += h; row += 1
                    y += .5
            y += .1
    join('terrace', q.v, q.f, MOSS, .03)
terraces()
WATER = mat('water', (.05, .20, .24), rough=.12, scale=3, col2=(.16, .42, .46)); FOAM = mat('foam', (.55, .74, .78), rough=.6, scale=5, col2=(.88, .95, .96), emit=.12)
def water():
    v, f, P_ = [], [], []
    for a, b in zip(BROOK, BROOK[1:]):
        for i in range(8): P_.append(tuple(a[j] + (b[j] - a[j]) * i / 8 for j in range(3)))
    P_.append(BROOK[-1])
    for i, c in enumerate(P_):
        a, b = P_[max(0, i - 1)], P_[min(len(P_) - 1, i + 1)]; an = math.atan2(b[1] - a[1], b[0] - a[0]); w = (.62 if i < 6 else .46) + .06 * math.sin(i * 1.7); n_ = (-math.sin(an), math.cos(an)); v += [(c[0] + n_[0] * w * k, c[1] + n_[1] * w * k, c[2] - .08) for k in (-1, -.4, .4, 1)]
        if i: b0 = (i - 1) * 4; f += [(b0 + k, b0 + k + 1, b0 + k + 5, b0 + k + 4) for k in range(3)]
    join('water', v, f, WATER)
    q = Stones()      # stones along the banks
    for i, c in enumerate(P_[1:-3]):
        a, b = P_[i], P_[i + 2]; an = math.atan2(b[1] - a[1], b[0] - a[0])
        for sg in (-1, 1): r_ = .62 + random.uniform(0, .12); q.add((c[0] - math.sin(an) * r_ * sg, c[1] + math.cos(an) * r_ * sg, c[2] + .02), (random.uniform(.2, .36), random.uniform(.2, .3), random.uniform(.2, .34)), an + random.uniform(-.4, .4), .25)
    join('banks', q.v, q.f, MOSS, .04)
    def fall(x, y, z0, z1, w, dx, dy, spread=1.3, n=9):      # a sheet that thins into threads as it drops
        v, f = [], []; L_ = math.hypot(dx, dy); sx, sy = -dy / L_, dx / L_; m = 14
        for j in range(m + 1):
            t = j / m; out = .55 * t ** .5
            for i in range(n + 1): k = i / n * 2 - 1; g = .09 * math.sin(i * 2.1 + 1); v.append((x + sx * k * w * (1 + (spread - 1) * t) + dx / L_ * (out + g), y + sy * k * w * (1 + (spread - 1) * t) + dy / L_ * (out + g), z0 + (z1 - z0) * t))
        f = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n) if j < 7 or noise.noise(Vector((i * .9, j * .25, z0))) > -.28 + (j - 7) * .02 * (z0 - z1 > 5)]
        join('fall', v, f, FOAM)
    def cascade(x, y, z, w, dx, dy, end):      # the big one runs down the cliff, close to the rock, and widens
        n, v, f = 11, [], []; L_ = math.hypot(dx, dy); dx, dy = dx / L_, dy / L_; rows = []; far = 0
        while z > end and far < 9: rows.append((far, z)); far += .09 if z > -1 else .05; z = min(z - .03, max(z - .5, ground(x + dx * far, y + dy * far)[0] + .1))
        for j, (d_, h_) in enumerate(rows):
            for i in range(n + 1): k = i / n * 2 - 1; g = .07 * noise.noise(Vector((i * .8, h_ * .5, 3))); ww = w * (1 + .11 * j / 4); X, Y = x + dx * (d_ + g) - dy * k * ww, y + dy * (d_ + g) + dx * k * ww; v.append((X, Y, h_ + .14 * (1 - k * k) + g))
        f = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(len(rows) - 1) for i in range(n) if j < 6 or noise.noise(Vector((i * .85, j * .12, 8))) > -.33]
        join('fall', v, f, FOAM)
    k = LOTS[3]['z']; fall(4.0, 12.35, k - .35, BROOK[0][2] - .12, .55, 0, -1, 1.15)
    arch = Stones()
    for i in range(9): a = math.pi * i / 8; arch.add((4.0 + math.cos(a) * .62, 12.18, k - .55 + math.sin(a) * .55), (.3, .5, .26), 0, .12)
    join('arch', arch.v, arch.f, STONE, .03); o = block((4.0, 12.4, k - .5), (.95, .3, .7), SOOTY); 
    e = BROOK[-1]; cascade(e[0], e[1], e[2] - .02, .5, .62, -.78, -9)
    for i in range(16): rock_ = random.uniform(0, 6.28); q2 = put(PEB0, BROOK[0][0] + math.cos(rock_) * .75, BROOK[0][1] - .5 + math.sin(rock_) * .6, BROOK[0][2] - .05, random.uniform(.5, 1))
SOOTY = mat('dark', (.02, .02, .025))
def peb0(): q = Stones(); [q.add((random.gauss(0, .12), random.gauss(0, .12), .03), [random.uniform(.1, .26) for _ in range(3)], random.random() * 3, .3) for _ in range(3)]; o = join('peb', q.v, q.f, MOSS); e = o.data; bpy.data.objects.remove(o); return e
PEB0 = peb0(); water()
def steps():      # three broad steps under the ring
    q = Stones(); x0, y0, z0 = PORTAL[0], PORTAL[1], SHELF[2]
    for k in range(3):
        w, d = 5.2 - k * .55, 3.0 - k * .62; n = round(w / .5); m = round(d / .5)
        for i in range(n):
            for j in range(m): q.add((x0 - w / 2 + (i + .5) * w / n, y0 - d / 2 + (j + .5) * d / m - .15 + k * .08, z0 + .03 + k * .21), (w / n - .015, d / m - .015, .24), 0, .025)
    join('steps', q.v, q.f, STONE, .03)
GLASS = mat('glass', (.10, .34, .38), rough=.08); q_ = GLASS.node_tree.nodes['Principled BSDF']; q_.inputs['Alpha'].default_value = .30; q_.inputs['Emission Color'].default_value = (.05, .5, .55, 1); q_.inputs['Emission Strength'].default_value = .12
def hold(o, x, y, z, turn):
    e = bpy.data.objects.new('hold', None); S.collection.objects.link(e)
    for q in o: q.parent = e
    e.location = (x, y, z); e.rotation_euler = (0, 0, math.radians(turn)); return e
def pod(x, y, turn, *_):
    """an escape pod that became a home: hull on a stone foot, a timber porch at its hatch"""
    z = ground(x, y)[0] - .3; P, B = Stones(), Stones(); R_, LEN = 1.05, 2.7
    for j in range(5):
        for i in range(18):
            a = -.35 + (math.pi + .7) * (i + .5) / 18; b = len(P.v); P.add((0, 0, 0), (R_ * .222, .53, .08), 0, .02); g = random.uniform(0, .03)
            for m in range(b, b + 8): X, Y, Z = P.v[m]; P.v[m] = ((R_ + g + Z) * math.cos(a) - X * math.sin(a), -LEN / 2 + (j + .5) * .54 + Y, 1.25 + (R_ + g + Z) * math.sin(a) + X * math.cos(a))
    for j in range(6):
        for i in range(24):
            a = -.35 + (math.pi + .7) * (i + .5) / 24; b = len(B.v); B.add((0, 0, 0), (R_ * .18, .1, .13), 0, 0)
            for m in range(b, b + 8): X, Y, Z = B.v[m]; B.v[m] = ((R_ + .06 + Z) * math.cos(a) - X * math.sin(a), -LEN / 2 + j * .54 + Y, 1.25 + (R_ + .06 + Z) * math.sin(a) + X * math.cos(a))
    o = [join('p', P.v, P.f, TIN, .012), join('p', B.v, B.f, DULL, .01), block((0, 0, .25), (1.9, 2.6, 1.1), MOSS)]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=R_ - .02, segments=28, ring_count=14, location=(0, LEN / 2, 1.25)); q = bpy.context.object; q.scale = (1, .7, 1); q.data.materials.append(ALLOY); o.append(q)
    bpy.ops.mesh.primitive_cylinder_add(radius=R_ - .03, depth=.1, vertices=32, location=(0, -LEN / 2 + .05, 1.25), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(PLASTER); o.append(bpy.context.object)
    bpy.ops.mesh.primitive_cylinder_add(radius=.42, depth=.1, vertices=24, location=(0, -LEN / 2 - .03, 1.0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(WOOD); o.append(bpy.context.object)
    o += ring((0, -LEN / 2 - .06, 1.0), .46, .05, BRASS, face=True)
    for sx in (-1, 1): o += [block((sx * .7, -LEN / 2 - .02, 1.4), (.24, .05, .3), WARM, 0)] + ring((sx * .7, -LEN / 2 - .04, 1.4), .19, .03, WOOD, face=True) + [block((sx * .62, -LEN / 2 - .75, .75), (.08, .08, 1.5), WOOD)]
    g = gable(1.3, .8, 1.5, .4, SLATE, .12); g.location = (0, -LEN / 2 - .42, .1); o += [g] + [block((0, -LEN / 2 - .3 - i * .22, .3 - i * .14), (.8, .24, .16), STONE) for i in range(3)] + flue(.45, .7, 2.0); hold(o, x, y, z, turn).scale = (.87,) * 3
def dome(x, y, turn, *_):
    """a garden under glass on an old stone drum"""
    z = ground(x, y)[0] - .25; D = Stones(); R_ = 1.25
    for k in range(5):
        for i in range(22): a = (i + k % 2 * .5) / 22 * 6.283; D.add((math.cos(a) * R_, math.sin(a) * R_, k * .24), (.3, .37, .24), a, .08)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=R_ + .02, location=(0, 0, 1.08)); g = bpy.context.object; g.data.materials.append(GLASS); w_ = g.copy(); w_.data = g.data.copy(); S.collection.objects.link(w_); w_.data.materials.clear(); w_.data.materials.append(BRASS); m = w_.modifiers.new('w', 'WIREFRAME'); m.thickness = .07
    o = [join('d', D.v, D.f, MOSS, .025), g, w_, block((0, -R_ - .24, .62), (.52, .14, .95), WOOD), block((0, -R_ - .2, 1.18), (.85, .5, .12), WOOD), block((-.42, -R_ - .25, .95), (.14, .1, .2), WARM, 0), block((0, -R_ - .55, .16), (.7, .4, .16), STONE)] + ring((0, 0, 1.1), R_ + .05, .07, BRASS)
    for i in range(5): q = put(TREES[(3, 6, 5)[i % 3]], math.cos(i * 1.3) * .55 * (i > 0), math.sin(i * 1.3) * .55 * (i > 0), .75, .42 if i else .6); o.append(q)
    d = bpy.data.lights.new('g', 'POINT'); d.energy = 45; d.color = (.35, .9, .8); d.shadow_soft_size = .3; q = bpy.data.objects.new('g', d); q.location = (0, 0, 1.5); S.collection.objects.link(q); hold(o + [q], x, y, z, turn).scale = (.9,) * 3
for i, h_ in enumerate(HOUSES): (pod if i in (1, 5) else dome if i == 0 else house)(*h_)
def free(x, y, gap): return brook(x, y)[0] > .75 + gap and math.dist((x, y), SHELF[:2]) > 2.6 + gap and not (x > 9.2 and abs(y + 1.3) < 1.2) and street(x, y)[0] > 1.2 + gap and min(edge(x, y, L['p']) for L in LOTS) > .3 + gap and min(math.dist((x, y), q[:2]) for q in HOUSES) > 1.35 + gap and lane_gap(x, y) > .62 + max(0, gap) * .6
def pebble(i):
    q = Stones(); [q.add((random.gauss(0, .16), random.gauss(0, .16), .03), [random.uniform(.08, .3) for _ in range(3)], random.random() * 3, .4) for _ in range(6)]; o = join('peb', q.v, q.f, ROCK); e = o.data; bpy.data.objects.remove(o); return e
PEBBLE = [pebble(i) for i in range(3)]
def scatter(n, gap, fn):
    k = t = 0
    while k < n and t < n * 40:
        t += 1; x, y = random.uniform(-12, 12), random.uniform(-13, 18.6); h, g = ground(x, y)
        if g == 0 and free(x, y, gap): fn(k, x, y, h); k += 1
clear = [(9.6 + i * .7, -1.3 + j * .7) for i in range(-1, 5) for j in range(-3, 3)] + [(3.6 + i * .8, 7.6 + j * .8) for i in range(-3, 6) for j in range(-1, 4)] + [(7.6 + i * .8, -7.6 + j * .8) for i in range(-3, 4) for j in range(-4, 4)] + [(-.6 + i * .8, 6.2 + j * .8) for i in range(-3, 4) for j in range(6)] + [(-7.2 + i * .8, 10.4 + j * .8) for i in range(-3, 4) for j in range(5)]      # the wreck stays in sight
def tree(k, x, y, h):
    if any(math.dist((x, y), q) < 1.15 for q in clear) or any(abs(x - L['c'][0]) < 3.6 and 0 < L['c'][1] - y < 6 for L in LOTS): return
    clear.append((x, y)); put(TREES[(3, 5, 6)[k % 3] if min(math.dist((x, y), q) for q in ((3.6, 8.4), (7.6, -7.4))) < 3.4 else (0, 1, 2, 4)[k % 4]], x, y, h - .05, random.uniform(.65, 1.05))
def rock(k, x, y, h):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=random.uniform(.2, .55), location=(x, y, h)); o = bpy.context.object; o.scale = (1, .8, .75); o.data.materials.append(ROCK)
    R_ = o.data.vertices[0].co.length; cut = [(Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, .7))).normalized(), R_ * random.uniform(.55, .9)) for _ in range(11)]
    for v in o.data.vertices:
        for d, m in cut: v.co -= d * max(0, v.co.dot(d) - m)
        v.co *= 1 + .12 * noise.noise(v.co * 5 + Vector((k, 0, 0)))
scatter(110, .45, tree); scatter(20, .1, rock)
for i in range(90):
    t = i / 90 * 6.283 + random.uniform(-.03, .03); q = random.uniform(.88, .99); x, y = math.cos(t) * RX * q, CY + math.sin(t) * RY * q
    if street(x, y)[0] > 1.7 and min(edge(x, y, L['p']) for L in LOTS) > .8 and not any(inside(x, y, L['p']) for L in LOTS) and lane_gap(x, y) > .9 and not (x > 8.4 and abs(y + 1.3) < 1.7): rock(i + 50, x, y, ground(x, y)[0]); bpy.context.object.scale = (1.6, 1.4, 1.7)
k = 0
while k < 130:      # broken stone on the bare rock
    x, y = random.uniform(-11, 11), random.uniform(-12, 18); h, g = ground(x, y)
    if g == 3 and free(x, y, -.1): put(PEBBLE[k % 3], x, y, h, random.uniform(.5, 1.5)); k += 1
scatter(135, -.05, lambda k, x, y, h: put(BUSH[k % 7 % 3], x, y, h, random.uniform(.7, 1.3))); scatter(2600, -.2, lambda k, x, y, h: put(TUFTS[k % 3], x, y, h if k % 5 < 1 or not LITE else -90, random.uniform(.7, 1.4)))
def wreck(cx, cy, turn, R_, LEN, tilt, sink, whole=0, z=None):
    """a piece of the hull, half in the ground: ribs, torn plates, light still in the seams"""
    z = ground(cx, cy)[0] - sink if z is None else z; P, T2, B, G = Stones(), Stones(), Stones(), Stones(); N_ = 13; rows = round(LEN / .8)
    def rad(l): t = max(0, min(1.05, .5 - l / LEN)); return R_ * (1.08 - .62 * t ** 2.2)      # the nose narrows
    def plate(S_, a, l, rr, size, slope=0, wob=.03):
        b = len(S_.v); S_.add((0, 0, 0), size, 0, wob)
        for m in range(b, b + 8): X, Y, Z = S_.v[m]; Z -= Y * slope; ca, sa = math.cos(a), math.sin(a); S_.v[m] = (ca * (rr + Z) - sa * X, l + Y, sa * (rr + Z) + ca * X)
    for j in range(rows):
        l = -LEN / 2 + (j + .5) * .8; q = rad(l); sl = (rad(l - .4) - rad(l + .4)) / .8
        for i in range(N_):
            a = math.pi * (i + (.5 if j % 2 else .15)) / N_; torn = noise.noise(Vector((i * .42, j * .6, 5.1 + whole * 3))) - whole + .75 * (j / rows - .5)
            if torn < .13: plate(random.choice((P, P, P, T2)), a, l, q + random.uniform(0, .05), (math.pi * q / N_ * 1.1, .86, .07), sl, .07)
            elif torn < .2: plate(T2, a, l, q + .18, (math.pi * q / N_ * .7, .6, .05), sl - .5, .25)
    for j in range(rows + 1):      # ribs go on where the skin is gone
        l = -LEN / 2 + j * .8; q = rad(l)
        for i in range(30):
            if j or i not in (14, 15, 16, 17): plate(B, math.pi * (i + .5) / 30, l, q - .06, (math.pi * q / 30 * 1.15, .13, .22), 0)
    for j in range(rows * 3):
        l = -LEN / 2 + (j + .5) * .8 / 3
        if noise.noise(Vector((l * 1.1, 4, 4))) > -.12: plate(G, 1.25, l, rad(l) + .075, (.045, .27, .04), (rad(l - .2) - rad(l + .2)) / .4, 0)
    ca, sa = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    for i in range(0 if whole else 34):      # earth and broken stone thrown up around it
        l = random.uniform(-.55, .55) * LEN; X = random.choice((-1, 1)) * (rad(max(-LEN / 2, min(LEN / 2, l))) + random.uniform(-.1, .45)); x, y = cx + X * ca - l * sa, cy + X * sa + l * ca; rock(130 + i, x, y, ground(x, y)[0]); bpy.context.object.scale = (random.uniform(.5, 1.1),) * 3
    e = bpy.data.objects.new('wreck', None); S.collection.objects.link(e)
    for q, m in ((P, ALLOY), (T2, TIN), (B, BRASS), (G, RIFT)): join('w', q.v, q.f, (DIM if whole else SPENT) if m is RIFT else m, .012).parent = e
    e.location = (cx, cy, z); e.rotation_euler = (math.radians(tilt), 0, math.radians(turn))
wreck(7.9, -7.2, -160, 2.0, 5.4, -4, .5); wreck(7.6, 11.0, 152, 2.0, 6.0, -9, 0, .14, ground(5.9, 9.2)[0] - .1)
PORTAL = (SHELF[0], SHELF[1] + .4, SHELF[2] + .62)      # the ring stands on its own shelf left of the Keep, on three steps
def gate(y, R_=1.95):
    """a broken ring of the ancients over the street"""
    p = PORTAL; q, g = Stones(), Stones()
    for i in range(24):
        a = -.55 + i / 23 * (math.pi + 1.1); off = .0; lift = 0
        c = (p[0] + math.cos(a) * (R_ + off), p[1], p[2] + 1.75 + math.sin(a) * (R_ + off) + lift); b = len(q.v)
        for S_, sz, dd in ((q, (.36, .42, .34), 0), (g, (.24, .46, .05), -.05)):
            b = len(S_.v); S_.add((0, 0, 0), sz, 0, .05 if S_ is q else 0); ro = a - math.pi / 2 + (random.gauss(0, .25) if lift else 0)
            for m in range(b, b + 8): X, Y, Z = S_.v[m]; S_.v[m] = (c[0] + X * math.cos(ro) - Z * math.sin(ro), c[1] + Y, c[2] + X * math.sin(ro) + Z * math.cos(ro))
    join('gate', q.v, q.f, ALLOY, .04); join('gate', g.v, g.f, RIFT)
def rift_film(y, R_=1.72):
    m = bpy.data.materials.new('film'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); out = n.new('ShaderNodeOutputMaterial'); em = n.new('ShaderNodeEmission'); at = n.new('ShaderNodeVertexColor'); at.layer_name = 'c'; l.new(at.outputs[0], em.inputs[0]); em.inputs[1].default_value = 1.6; l.new(em.outputs[0], out.inputs[0])
    p = PORTAL; nr, na = (34, 96) if LITE else (60, 180); v = [(math.cos(i / na * 6.283) * R_ * j / nr, 0, math.sin(i / na * 6.283) * R_ * j / nr) for j in range(nr + 1) for i in range(na)]; o = join('film', v, [(j * na + i, j * na + (i + 1) % na, (j + 1) * na + (i + 1) % na, (j + 1) * na + i) for j in range(nr) for i in range(na)], m); at_ = o.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    for k in range(len(v)):
        q = (k // na) / nr; an = (k % na) / na * 6.283 + 5.5 * (1 - q) ** 1.4; arm = max(0, noise.fractal(Vector((math.cos(an) * 1.5 * (q + .25), math.sin(an) * 1.5 * (q + .25), q * 1.6)), 1, 2, 7) * .9 + .32 + .22 * math.cos(2 * an)); fade = 1 - max(0, (q - .86) / .14) ** 2; g = (arm ** 2 * (.25 + .75 * q) + .25 * q ** 6) * .62 * fade; st_ = 1.2 if random.random() > .9975 and .1 < q < .85 else 0
        at_.data[k].color = (.006 + .035 * arm + .03 * g + st_, .010 + .20 * g + .012 * arm + st_, .035 + .30 * g + .07 * arm + st_, 1)
    o.location = (p[0], p[1] + .02, p[2] + 1.75)
    d = bpy.data.lights.new('f', 'AREA'); d.energy = 70; d.size = 2.6; d.color = (.2, .7, 1); q = bpy.data.objects.new('f', d); q.location = (p[0], p[1] - .5, p[2] + 1.8); q.rotation_euler = (math.radians(60), 0, 0); S.collection.objects.link(q)
    for sx in (-1, 1): hold([block((0, 0, .35), (.95, 1.0, 1.5), STONE), block((0, 0, 1.15), (.75, .8, .16), BRASS), block((0, -.52, .5), (.07, .04, .9), RIFT, 0)], p[0] + sx * 1.82, p[1], p[2] - .1, 0)
rift_film(9.2); gate(9.2); steps()
def power(P_):      # the channel: plates in the ground with the light in them
    q, g = Stones(), Stones()
    for a, b in zip(P_, P_[1:]):
        n = max(1, round(math.dist(a, b) / .34)); an = math.atan2(b[1] - a[1], b[0] - a[0])
        for i in range(n): t = (i + .5) / n; x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; z = max(ground(x + u, y + v_)[0] for u in (-.12, .12) for v_ in (-.12, .12)); q.add((x, y, z + .06), (.37, .32, .16), an, .03); g.add((x, y, z + .15), (.35, .04, .05), an, 0)
    join('power', q.v, q.f, ALLOY, .02); join('power', g.v, g.f, RIFT)
def reactor(x, y):
    z = ground(x, y)[0]; o = [tube(0, 0, -.4, .35, .85, STONE), tube(0, 0, .35, .5, .7, BRASS), tube(0, 0, .5, 2.6, .34, DIM), tube(0, 0, 2.6, 2.8, .62, BRASS), tube(0, 0, 2.8, 3.1, .42, ALLOY)] + [tube(math.cos(i * 1.047) * .55, math.sin(i * 1.047) * .55, .4, 2.7, .07, ALLOY) for i in range(6)] + [q for k in range(3) for q in ring((0, 0, .95 + k * .6), .56, .05, BRASS)]
    d = bpy.data.lights.new('r', 'POINT'); d.energy = 160; d.color = (.12, .75, 1); d.shadow_soft_size = .4; q = bpy.data.objects.new('r', d); q.location = (-.9, -1.1, 1.4); S.collection.objects.link(q); hold(o + [q], x, y, z, 0)
reactor(3.75, 7.75); power([(3.2, 7.5), (1.9, 7.2), (FEED[0], FEED[1])]); power([(.2, 9.0), (-1.6, 9.6), (-3.2, 10.6), (-5.4, 10.8), (-6.5, 11.0)])
for L in LOTS:
    d0 = min(WAY, key=lambda w: math.dist(w[:2], L['c'])); q = 3.0 / math.dist(L['c'], d0[:2]); hold([block((0, 0, .1), (.6, .6, .3), STONE), block((0, 0, .6), (.32, .32, .8), ALLOY), block((0, -.17, .62), (.07, .03, .6), RIFT, 0), block((.17, 0, .62), (.03, .07, .6), RIFT, 0), block((0, 0, 1.05), (.42, .42, .12), BRASS), tube(0, 0, 1.1, 1.3, .1, DIM)], L['c'][0] + (d0[0] - L['c'][0]) * q, L['c'][1] + (d0[1] - L['c'][1]) * q, L['z'], 0)
e_ = min(WAY, key=lambda w: abs(w[1] - END))
hold([q for sx in (-1, 1) for q in (block((sx * 1.15, 0, .55), (.5, .5, 1.7), STONE), block((sx * 1.15, 0, 1.45), (.6, .6, .12), BRASS), block((sx * 1.15, -.02, 1.65), (.26, .26, .3), WARM, .02))] + [block((0, 0, h_), (1.9, .1, .16), WOOD) for h_ in (.45, .85)] + [block((x, 0, .6), (.12, .14, .8), WOOD) for x in (-.6, 0, .6)], e_[0], e_[1], e_[2], 4)
def salvage():      # the rear part is taken to pieces: a timber stage, a crane, plates sorted for the Forge
    z = ground(6.0, -9.2)[0]; o = []
    for X in (0, 1.5, 3.0):
        for Y in (0, 1.1): o.append(tube(X, Y, -1.2, 2.3, .055, WOOD))
    for Z in (1.0, 2.0): o += [block((1.5, .55, Z), (3.3, 1.25, .07), WOOD)] + [block((1.5, Y, Z + .45), (3.3, .05, .06), WOOD) for Y in (0,)]
    for k in range(7): o.append(block((-.35, .25, -.3 + k * .3), (.05, .45, .05), WOOD))
    o += [tube(-.35, .02, -.6, 1.9, .03, WOOD), tube(-.35, .48, -.6, 1.9, .03, WOOD), tube(3.0, .5, 2.0, 3.9, .07, WOOD)]; b = block((0, 0, 0), (2.0, .1, .1), WOOD); b.location = (2.2, .5, 3.8); b.rotation_euler = (0, .12, 0); o += [b, tube(1.3, .5, 2.75, 3.9, .015, WOOD), block((1.3, .5, 2.65), (.55, .4, .06), TIN)]
    hold(o, 5.7, -9.7, z, 16)
    for i, (x, y) in enumerate(((4.3, -10.0), (4.7, -9.3))):
        h = ground(x, y)[0]
        for k in range(5): q = block((0, 0, 0), (.75, .5, .06), TIN if (k + i) % 2 else ALLOY); q.location = (x, y, h + .08 + k * .075); q.rotation_euler = (0, 0, .3 + random.gauss(0, .12))
salvage()
def skiff(x, y, z, turn):
    o = []
    v, f = [], []; prof = [(-1.75, .04, .30), (-1.3, .34, .18), (-.6, .56, .06), (.3, .62, .02), (1.1, .5, .08), (1.5, .36, .16)]      # a boat's lines
    for Y, wd, keel in prof: v += [(wd * math.sin(t) , Y, 1.55 - (1.55 - 1.0 - keel) * math.cos(t)) for t in [(-1 + i / 4) * 1.5708 for i in range(9)]]
    f = [(j * 9 + i, j * 9 + i + 1, j * 9 + i + 10, j * 9 + i + 9) for j in range(5) for i in range(8)] + [tuple(45 + i for i in range(9))]; h_ = join('boat', v, f, TIN); q = h_.modifiers.new('s', 'SOLIDIFY'); q.thickness = .05; o.append(h_)
    dv = [(sx * wd * .96, Y, 1.5) for Y, wd, _ in prof for sx in (-1, 1)]; o.append(join('deck', dv, [(j * 2, j * 2 + 1, j * 2 + 3, j * 2 + 2) for j in range(5)], WOOD)); G = gable(.7, .9, 1.85, .28, SLATE, .06); G.location = (0, .75, 0); o += [G, block((0, .75, 1.68), (.7, .9, .4), WOOD), block((0, .28, 1.7), (.36, .05, .2), WARM, 0)] + [block((sx * .3, -.55, 1.56), (.26, .26, .2), WOOD) for sx in (-1, 1)] + [block((0, -1.05, 1.62), (.05, .9, .22), BRASS), block((0, 1.42, 1.9), (.06, .5, .8), ALLOY), block((0, 1.42, 2.2), (.08, .36, .05), DIM, 0)]
    for sx in (-1, 1): q = block((0, 0, 0), (.8, .5, .05), ALLOY); q.location = (sx * .85, .8, 1.25); q.rotation_euler = (0, sx * .35, 0); e_ = tube(sx * 1.2, .85, .95, 1.3, .2, BRASS); o += [q, e_, tube(sx * 1.2, .85, .9, .96, .17, RIFT)]
    d = bpy.data.lights.new('k', 'POINT'); d.energy = 3; d.color = (.1, .75, 1); d.shadow_soft_size = .3; q = bpy.data.objects.new('k', d); q.location = (0, .3, .7); S.collection.objects.link(q); hold(o + [q], x, y, z, turn)
def jetty(x0, y0, x1, y1):
    z = max(ground(x0, y0)[0], ground(x0 + .4, y0)[0]) + .12; L_ = math.dist((x0, y0), (x1, y1)); n = round(L_ / .24); o = [block((i * .24, 0, 0), (.21, random.uniform(1.25, 1.4), .07), WOOD) for i in range(n)] + [block((L_ / 2, sy * .5, -.12), (L_, .12, .16), WOOD) for sy in (-1, 1)]
    for i in range(5): o += [tube(.3 + i * (L_ - .5) / 4, sy * .62, -2.6, .75, .06, WOOD) for sy in (-1, 1)]
    for sy in (-1, 1): q = block((L_ * .42, sy * .62, .62), (L_ * .8, .035, .035), BRASS, 0); o.append(q)
    o += [block((L_ - .35, .35, .22), (.42, .42, .4), WOOD), block((L_ - .85, .4, .2), (.38, .38, .34), WOOD)]; q = tube(L_ - .15, -.55, 0, 1.5, .05, WOOD); o += [q, block((L_ - .15, -.55, 1.55), (.2, .2, .26), WARM, .02)]
    hold(o, x0, y0, z, math.degrees(math.atan2(y1 - y0, x1 - x0))); return z
def goods(x, y, z, n=3):      # crates and sacks, one load
    o = []
    for i in range(n): o.append(block((x + (i % 2) * .36 - .18, y + (i // 2) * .36 - .12, z + .15), (.31, .31, .3), WOOD, .02)); o.append(block((x + (i % 2) * .36 - .18, y + (i // 2) * .36 - .12, z + .15), (.33, .06, .32), BRASS, 0))
    return o
def awning(w, d, z):      # the Market's own stripes: whatever carries them trades for it
    n = 6; o = []
    for sx in (-1, 1):
        for i in range(n): q = block((0, 0, 0), (w * .56, d / n + .005, .04), RED if i % 2 else CREAM, 0); q.location = (sx * w * .25, -d / 2 + (i + .5) * d / n, z); q.rotation_euler = (0, sx * .42, 0); o.append(q)
    return o + [tube(sx * w * .45, sy * d * .45, z - .75, z - .1, .035, WOOD) for sx in (-1, 1) for sy in (-1, 1)]
HULL = mat('strakes', (.055, .035, .022), bump=1, scale=5, col2=(.17, .105, .06)); HAZE = mat('haze', (.10, .62, .85), emit=1.1); q_ = HAZE.node_tree.nodes['Principled BSDF']; q_.inputs['Alpha'].default_value = .22
def wake(x, y, z, n=3):      # soft exhaust: cones inside each other, densest at the engine
    o = []
    for i in range(n): L_ = 2.6 - i * .75; bpy.ops.mesh.primitive_cone_add(radius1=.20 - i * .04, radius2=0, depth=L_, vertices=20, location=(x, y + L_ / 2, z), rotation=(-1.5708, 0, 0)); q = bpy.context.object; q.data.materials.append(HAZE); o.append(q)
    return o
def barge(x, y, z, turn, k=1, sailing=False):
    prof = [(-2.3, .30, .26), (-1.8, .62, .12), (-.9, .78, .03), (.6, .80, .02), (1.6, .70, .06), (2.0, .55, .14)]; v = [(wd * math.sin(t), Y, 1.5 - (.62 - keel) * math.cos(t)) for Y, wd, keel in prof for t in [(-1 + i / 4) * 1.5708 for i in range(9)]]
    h_ = join('barge', v, [(j * 9 + i, j * 9 + i + 1, j * 9 + i + 10, j * 9 + i + 9) for j in range(5) for i in range(8)] + [tuple(45 + i for i in range(9)), tuple(range(8, -1, -1))], HULL); q = h_.modifiers.new('s', 'SOLIDIFY'); q.thickness = .06
    o = [h_, join('deck', [(sx * wd * .95, Y, 1.42) for Y, wd, _ in prof for sx in (-1, 1)], [(j * 2, j * 2 + 1, j * 2 + 3, j * 2 + 2) for j in range(5)], WOOD)] + awning(1.5, 1.7, 2.45) + goods(-.1, -.1, 1.44, 4) + goods(0, -1.4, 1.44, 2) + [block((0, 1.55, 1.75), (.8, .5, .6), ALLOY), block((0, 1.28, 1.85), (.4, .04, .2), WARM, 0), tube(0, -2.15, 1.45, 2.0, .04, WOOD), block((0, -2.15, 2.05), (.16, .16, .2), WARM, .02)]
    for sx in (-1, 1): o += [tube(sx * 1.02, 1.1, 1.0, 1.5, .24, BRASS), tube(sx * 1.02, 1.1, .92, 1.0, .2, RIFT), block((sx * .85, 1.1, 1.35), (.4, .3, .08), ALLOY)]
    for f_ in (.35, .7):      # strakes and iron bands along the hull
        for j in range(5):
            for sx in (-1, 1):
                a_, b_ = [Vector((sx * prof[k][0 + 1] * math.sin(math.acos(f_)) * 1.03, prof[k][0], 1.5 - (.62 - prof[k][2]) * f_ * 1.03)) for k in (j, j + 1)]; d_ = b_ - a_; q = block((0, 0, 0), (.05, d_.length + .03, .05), ALLOY if f_ > .5 else WOOD, 0); q.location = (a_ + b_) / 2; q.rotation_euler = d_.to_track_quat('Y', 'Z').to_euler(); o.append(q)
    if sailing: o += [q for sx in (-1, 1) for q in wake(sx * 1.02, 1.3, 1.1)]
    e = bpy.data.objects.new('sail' if sailing else 'moored', None); S.collection.objects.link(e)
    for q in o: q.parent = e
    e.location = (x, y, z); e.scale = (k,) * 3; e.rotation_euler = (0, 0, math.radians(turn))
def cart(cover=False, plates=False):      # two wheels, a bed, a handle
    o = [block((0, 0, .38), (.7, 1.0, .08), WOOD)] + [block((sx * .33, 0, .5), (.05, 1.0, .2), WOOD) for sx in (-1, 1)] + [block((sx * .25, -.8, .42), (.05, .7, .05), WOOD) for sx in (-1, 1)]
    for sx in (-1, 1): bpy.ops.mesh.primitive_cylinder_add(radius=.3, depth=.07, vertices=16, location=(sx * .42, .1, .3), rotation=(0, 1.5708, 0)); w = bpy.context.object; w.data.materials.append(BRASS); o.append(w)
    return o + ([block((random.uniform(-.1, .1), random.uniform(-.1, .1), .48 + i * .07), (.55, .8, .04), ALLOY) for i in range(5)] if plates else goods(0, 0, .42, 4))
def rack(blades):      # a stand; the finished blades lean on it
    return [tube(sx * .6, 0, 0, 1.05, .05, WOOD) for sx in (-1, 1)] + [block((0, 0, h_), (1.3, .08, .08), WOOD) for h_ in (.35, .95)] + [q for i in range(blades) for x in (-.45 + i * .9 / max(1, blades - 1),) for q in (block((x, -.1, .75), (.09, .03, .95), TIN, .01), block((x, -.1, .27), (.24, .06, .06), BRASS, .01), block((x, -.1, .14), (.05, .05, .2), WOOD, .01))]
STRAW = mat('straw', (.36, .24, .09), bump=.8, scale=9, col2=(.50, .36, .16))
def dummy():      # a post with a straw body and a shield, to hit
    return [tube(0, 0, 0, 1.5, .06, WOOD), tube(0, 0, .65, 1.25, .2, STRAW), block((0, 0, 1.12), (1.0, .08, .08), WOOD), tube(0, 0, 1.38, 1.65, .13, STRAW), block((-.42, -.08, 1.0), (.36, .06, .42), RED, .04), block((0, 0, .04), (.6, .6, .08), WOOD)]
def standard(h=3.4):      # a war banner on a pole, tall enough to read from afar
    return [tube(0, 0, 0, h, .06, WOOD), block((0, 0, .1), (.5, .5, .2), STONE), block((.42, 0, h - .1), (.95, .06, .06), BRASS), block((.45, 0, h - .85), (.8, .03, 1.4), RED, 0), *[block((.45, 0, h - .5 - i * .42), (.81, .036, .12), CREAM, 0) for i in range(3)], tube(0, 0, h, h + .22, .1, BRASS)]
STEEL = mat('steel', (.30, .33, .38), rough=.35)
def crest(y, z):      # a red shield over two swords, hilts up, points down: the sign of the Hall (a round one with long blades read as a windmill)
    o = []
    for sg in (-1, 1):
        e = bpy.data.objects.new('sword', None); S.collection.objects.link(e); e.rotation_euler = (0, sg * .62, 0); e.location = (0, y + .03 * sg, z); o.append(e)
        for q in (block((0, 0, -.2), (.2, .06, 1.9), STEEL, .02), block((0, 0, .8), (.72, .12, .15), BRASS, .02), block((0, 0, 1.02), (.13, .12, .34), WOOD, .02), block((0, 0, 1.24), (.24, .16, .2), BRASS, .03)): q.parent = e
    top = [(-.5, .62), (0, .54), (.5, .62)]; side = [(.5, .1), (.4, -.3), (.2, -.62), (0, -.82)]; heater = top + side + [(-a, b) for a, b in side[-2::-1]]
    for k, dep, m in ((1.28, .1, BRASS), (1.1, .16, RED)):
        n = len(heater); v = [(a * k, y - .1 - d, z + b * k) for d in (0, dep) for a, b in heater]
        me = bpy.data.meshes.new('shield'); me.from_pydata(v, [], [tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); me.materials.append(m); q = bpy.data.objects.new('shield', me); S.collection.objects.link(q); o.append(q)
    o += [block((0, y - .27, z + .3 - i * .34), (w, .04, .13), CREAM, 0) for i, w in enumerate((1.0, .9, .5))]
    return o
def group(o, x, y, turn, z=0):
    e = bpy.data.objects.new('g', None); S.collection.objects.link(e)
    for q in o: q.parent = e
    e.location = (x, y, z); e.rotation_euler = (0, 0, math.radians(turn)); return e
# The harbour is the Market's: barges under its stripes load here, go round the hill and away between the worlds
jz = jetty(9.5, -1.2, 13.0, -1.5); barge(11.3, -2.8, jz - 1.2, 84, .85); barge(11.5, .2, jz - 1.2, 98, .85)
barge(12.6, 11.6, 5.6, 165, 1, True); barge(8.9, 14.4, 7.0, 200, .6, True)
for x, y, t_ in ((5.4, -1.05, 95), (8.3, -1.35, 88)): group(cart(), x, y, t_, ground(x, y)[0] + .1)
for i, k in enumerate(range(6, len(WAY) - 14, 9)):
    a, b = WAY[k], WAY[k + 1]; an = math.atan2(b[1] - a[1], b[0] - a[0]); sg = -1 if i % 2 else 1; x, y = a[0] - math.sin(an) * 1.32 * sg, a[1] + math.cos(an) * 1.32 * sg; z = ground(x, y)[0]
    if min(edge(x, y, L['p']) for L in LOTS) > .5: hold([block((0, 0, .1), (.42, .42, .5), STONE), block((0, 0, .85), (.2, .2, 1.3), ALLOY), block((0, -.1, .95), (.06, .03, .8), RIFT, 0), block((0, 0, 1.52), (.28, .28, .08), BRASS)], x, y, z, math.degrees(an) + 90)
def floater(x, y, up, s, kind):
    h = ground(x, y)[0] + up; rock(77 + int(x * 9), x, y, h); o = bpy.context.object; o.scale = (2.2 * s, 1.9 * s, 1.5 * s); cluster(x, y, h + .45 * s, .8 * s, kind, 40 * s); put(BUSH[0], x + .3 * s, y - .2, h + .4 * s, .7 * s)
    for i in range(5): rock(90 + i, x + random.gauss(0, .9), y + random.gauss(0, .6), h - random.uniform(.5, 1.3)); bpy.context.object.scale = (.35, .3, .4)
for i, (x, y, k_, s_, li) in enumerate([(5.3, 7.55, 0, .7, 0), (2.7, 8.7, 0, .6, 0)]):
    h_ = ground(x, y)[0]; cluster(x, y, h_ - .22, s_, k_, li)
    for j in range(5): rock(200 + i * 5 + j, x + random.gauss(0, .38), y + random.gauss(0, .3), h_ - .05); bpy.context.object.scale = (.75, .7, .7)
# old flagstones in the yards, with earth and grass coming through
pav = Stones()
for c in pave: pav.add(c, (.34, .32, .12), random.uniform(-.2, .2), .15)
for L in LOTS:
    x = -10
    while x < 10:
        y = -7
        while y < 11:
            if inside(x, y, L['p']) and edge(x, y, L['p']) > .3 and noise.noise(Vector((x * .45, y * .45, 2))) > -.22: pav.add((x + random.uniform(-.04, .04), y + (.2 if round(x / .42) % 2 else 0), L['z'] + .04 + random.uniform(-.015, .015)), (.39, .37, .1), random.uniform(-.1, .1), .13)
            y += .4
        x += .42
    for i in range(70):
        t = random.random() * 6.28; x, y = L['c'][0] + math.cos(t) * random.uniform(2.6, 4.2), L['c'][1] + math.sin(t) * random.uniform(2.2, 3.4)
        if inside(x, y, L['p']) and street(x, y)[0] > 2: put(TUFTS[i % 3] if i % 5 else BUSH[i % 3], x, y, L['z'], random.uniform(.5, 1))
join('pav', pav.v, pav.f, STONE, .025)

def footing(w, d): return [block((random.uniform(-.1, .1), random.uniform(-.1, .1), -.3), (w + .5, d + .5, 1.0), STONE)]
def forge():
    o = footing(3.6, 3.2) + [block((0, 0, .9), (3.5, 3.1, 1.8), STONE), block((0, -1.56, .75), (1.2, .1, 1.1), FIRE), block((2.3, .1, .8), (1.3, 2.3, 1.5), WOOD)]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.75, location=(0, 0, 1.7)); q = bpy.context.object; q.scale = (1, .95, 1); q.data.materials.append(COPPER); o.append(q); o.append(block((.6, .7, 3.6), (.55, .55, 1.9), COPPER)); return o
def hall(): return footing(3.4, 4.4) + [block((0, 0, 1), (3.3, 4.3, 2), STONE), gable(3.3, 4.3, 2, 2.3, RED), block((0, -2.2, .7), (.9, .1, 1.4), WOOD), block((-1.1, -2.2, 1.1), (.35, .08, .6), FIRE), block((1.1, -2.2, 1.1), (.35, .08, .6), FIRE)]
def market():
    o = footing(4.2, 3) + [block((-.4, .9, .9), (3.4, 1.7, 1.8), STONE)]; r = gable(3.4, 1.7, 1.8, 1.1, SLATE); r.location = (-.4, .9, 0); o.append(r)
    for i in range(12): o.append(block((-2.0 + i * .36, -.75, 1.45 - 0), (.36, 1.9, .08), RED if i % 2 else CREAM)); o[-1].rotation_euler = (.0, 0, 0)
    return o + [block((x, -1.6, .7), (.12, .12, 1.4), WOOD) for x in (-2, -.6, .8, 2)] + [block((x, -.9, .3), (1.1, .7, .6), WOOD) for x in (-1.3, .1, 1.5)]
def keep():      # a stand-in until its model exists: a tall hall between towers, a ship's spire on top
    o = footing(7.0, 4.6) + [block((0, .4, 2.2), (4.4, 3.4, 4.4), STONE), gable(4.4, 3.4, 4.4, 2.2, SLATE), tube(0, .6, 0, 9.2, 1.0, STONE)]; bpy.ops.mesh.primitive_cone_add(radius1=1.25, radius2=0, depth=3.6, vertices=12, location=(0, .6, 11.0)); o.append(bpy.context.object); o[-1].data.materials.append(ALLOY)
    for sx in (-1, 1):
        for y, h in ((-1.5, 5.4), (2.1, 6.6)):
            o.append(tube(sx * 2.9, y, 0, h, .75, STONE)); bpy.ops.mesh.primitive_cone_add(radius1=.95, radius2=0, depth=2.4, vertices=12, location=(sx * 2.9, y, h + 1.2)); o.append(bpy.context.object); o[-1].data.materials.append(ALLOY)
    for q in o[1:]: q.scale = [k * f for k, f in zip(q.scale, (1, 1, .82))]; q.location.z *= .82
    return o + [block((0, -1.4, 1.1), (1.3, .3, 2.2), WOOD), block((0, -1.35, 3.3), (.9, .2, 1.3), WARM)] + [block((0, -1.9 - i * .3, .5 - i * .16), (2.0, .34, .2), STONE) for i in range(4)]
MAKE = dict(forge=forge, hall=hall, market=market, keep=keep)
# a model from Tripo: how wide it stands on a lot, the turn that brings its door to -y, and how deep its footing sinks into the yard
FIT = dict(forge=(5.9, -90, .3), hall=(7.0, -90, .3), market=(7.2, -90, .15), keep=(7.9, -90, .3))
TALL = dict(keep=1.25)      # the Keep is the crown of the island: drawn up a quarter taller than its model
SIZE = {}
def model(name, flip=False):
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, name + '.glb')); new = list(bpy.context.selected_objects); wide, turn, sink = FIT[name]
    for m in {q.material for o in new for q in o.material_slots}:      # painted fire, lamps and crystals give light: bright and strongly coloured texels only
        n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; t = next(q for q in n if q.type == 'TEX_IMAGE'); c = n.new('ShaderNodeSeparateColor'); l.new(t.outputs['Color'], c.inputs[0])
        def do(op, x, y):
            k = n.new('ShaderNodeMath'); k.operation = op
            for i, q in enumerate((x, y)):
                if hasattr(q, 'links'): l.new(q, k.inputs[i])
                else: k.inputs[i].default_value = q
            return k.outputs[0]
        R_, G_, B_ = c.outputs; hot = do('MULTIPLY', do('GREATER_THAN', R_, .55), do('MULTIPLY', do('GREATER_THAN', do('SUBTRACT', R_, B_), .45), do('GREATER_THAN', G_, .13))); ice = do('MULTIPLY', do('GREATER_THAN', B_, .5), do('GREATER_THAN', do('SUBTRACT', B_, R_), .3))
        l.new(t.outputs['Color'], b.inputs['Emission Color']); l.new(do('MULTIPLY', do('MAXIMUM', hot, ice), .8 if name == 'hall' else 1.8), b.inputs['Emission Strength'])
    h = bpy.data.objects.new(name + '-fit', None); S.collection.objects.link(h)
    for o in new:
        if not o.parent: o.parent = h
    h.rotation_euler = (0, 0, math.radians(turn)); bpy.context.view_layer.update()
    P = [o.matrix_world @ v.co for o in new if o.type == 'MESH' for v in o.data.vertices]
    lo, hi = [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]; k = wide / max(hi[0] - lo[0], hi[1] - lo[1])
    mir = -1 if flip else 1; kz = k * TALL.get(name, 1); h.scale = (k, k * mir, kz); h.location = (-(lo[0] + hi[0]) / 2 * k * mir, -(lo[1] + hi[1]) / 2 * k, -lo[2] * kz - sink); print('model', name, [round((b - a) * k, 2) for a, b in zip(lo, hi)]); SIZE[name] = [(hi[i] - lo[i]) * k for i in (0, 1)]; return [h]
BARREL = leaf('barrel', (.16, .08, .03), (.24, .13, .06)); COAL = mat('coal', (.015, .014, .013), bump=1, scale=5); SOOT = mat('soot', (.07, .055, .045), bump=.8, scale=2, col2=(.15, .12, .09)); ORE = mat('ore', (.05, .55, .65), emit=.7); FRUIT = [mat('f%d' % i, c, rough=.5) for i, c in enumerate([(.55, .08, .03), (.6, .3, .04), (.2, .32, .05)])]
def barrel(x, y, r=.2): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=r * 2.3, vertices=14, location=(x, y, r * 1.15)); o = bpy.context.object; o.data.materials.append(BARREL); return o
def lump(x, y, r, m): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=(x, y, r * .4)); o = bpy.context.object; o.rotation_euler = (random.random() * 6, random.random() * 6, 0); o.data.materials.append(m); return o
def patch(rx, ry, m):      # trodden ground around the walls, with a torn edge
    v = [(0, 0, .105)] + [(math.cos(i / 40 * 6.283) * rx * random.uniform(.88, 1.1), math.sin(i / 40 * 6.283) * ry * random.uniform(.88, 1.1), .09) for i in range(40)]; return join('patch', v, [(0, i + 1, (i + 1) % 40 + 1) for i in range(40)], m)
def lamp(x, y, z, power, r=.15): d = bpy.data.lights.new('l', 'POINT'); d.energy = power; d.color = (1, .45, .13); d.shadow_soft_size = r; o = bpy.data.objects.new('l', d); o.location = (x, y, z); S.collection.objects.link(o); return o
def yard(name):
    if name == 'keep': return [lamp(0, -4.2, 1.6, 220)]
    if name == 'forge': return [patch(3.1, 2.75, SOOT), lamp(0, -2.9, .9, 260), group(cart(plates=True), -2.2, -2.75, 60), group(rack(5), 2.9, -2.8, 12)] + [lump(-3.0 + random.gauss(0, .16), -1.7 + random.gauss(0, .2), random.uniform(.08, .2), COAL) for _ in range(22)]      # plates of the wreck come in, blades go out
    if name == 'hall':
        return [lamp(0, -4.2, 1.3, 90), group(rack(4), -2.5, -2.3, -20), *crest(-3.35, 3.35), *[q for sx in (-1, 1) for q in [group(standard(), sx * 1.75, -3.5, 0 if sx > 0 else 180)]], group(dummy(), 2.5, -2.2, 10), group(dummy(), 2.7, -.6, -15), barrel(-2.8, -1.0)]      # heroes train here before a raid
    o = [patch(3.1, 2.7, EARTH), lamp(-.6, -3.1, 1.6, 230)]
    o += [group(cart(), 2.4, -2.9, 50), group(goods(0, 0, 0, 4), -2.4, -2.9, 10)]
    for x, y in ((-2.4, -2.55), (-1.75, -2.8), (2.2, -2.6), (2.65, -2.1)):
        o += [block((x, y, .2), (.5, .4, .38), WOOD)]; m = random.choice(FRUIT)
        for _ in range(12): q = lump(x + random.uniform(-.18, .18), y + random.uniform(-.13, .13), .075, m); q.location.z = .42; o.append(q)
    return o + [barrel(2.9, -1.4), barrel(-2.9, -1.9, .22)]
for L, name in zip(LOTS, ORDER):
    if not name: continue      # an empty lot
    bpy.context.view_layer.update(); parts = model(name, name == 'forge' and L['c'][0] < 0) if GLB and os.path.exists(os.path.join(GLB, name + '.glb')) else MAKE[name]()
    parts += yard(name)
    e = bpy.data.objects.new(name, None); S.collection.objects.link(e)
    for p in parts:
        if not p.parent: p.parent = e
    # the door looks at the street, but stays turned to the viewer
    deep = .45 if name != 'forge' or L['c'][0] > 0 else .15      # room for its steps inside the wall
    e.location = (L['c'][0] + deep * .6, L['c'][1] + deep, L['z']); e.rotation_euler = (0, 0, math.radians(L['turn'] + (0 if name == 'keep' else 22 if L['c'][0] < 0 else -22))); bpy.context.view_layer.update()
    taken = []; box = SIZE.get(name, (5.9, 4.6)); M = e.matrix_world.inverted(); spot = [(L['p'][0][0] + i * .25, min(q[1] for q in L['p']) + j * .25) for i in range(-4, 44) for j in range(34)]
    for g in [q for q in e.children if q.type == 'EMPTY' and q.name[0] == 'g' and q.name[:2] in ('g', 'g.')]:      # a rack or a cart stands on the nearest free ground of this yard
        want = e.matrix_world @ g.location; ok = []
        for x, y in spot:
            l_ = M @ Vector((x, y, L['z']))
            if inside(x, y, L['p']) and edge(x, y, L['p']) > .55 and (abs(l_.x) > box[0] / 2 + .4 or abs(l_.y) > box[1] / 2 + .3) and not (abs(l_.x) < (1.9 if name == 'forge' else 1) and l_.y < 0) and street(x, y)[0] > 1.7 and all(math.dist((x, y), q) > 1.25 for q in taken): ok.append((math.dist((x, y), want[:2]), x, y))
        print('yard', name, len(ok), min(ok)[0] if ok else None)
        if ok: _, x, y = min(ok); taken.append((x, y)); q = M @ Vector((x, y, L['z'])); g.location = (q.x, q.y, 0)
        else: [bpy.data.objects.remove(q) for q in list(g.children)]
    bpy.context.view_layer.update()
    for p in list(e.children):      # nothing of a yard may stand on or beyond the wall
        if p.type == 'MESH' and p.name[:5] != 'patch':
            c = sum((p.matrix_world @ Vector(q) for q in p.bound_box), Vector()) / 8
            if not inside(c.x, c.y, L['p']) or edge(c.x, c.y, L['p']) < .3: bpy.data.objects.remove(p)

# one sun, cool sky
su = bpy.data.lights.new('sun', 'SUN'); su.energy = 6.6; su.color = (1, .70, .42); su.angle = .02; so = bpy.data.objects.new('sun', su); so.rotation_euler = (math.radians(52), 0, math.radians(-128)); so.rotation_euler = Vector((.80, .34, -.60)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(so)
W = bpy.data.worlds.new('w'); W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.33, .30, .74, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .75; S.world = W
cam = bpy.data.cameras.new('c'); cam.lens = float(os.environ.get('LENS', 86)); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co
a = math.radians(41); D = 62; aim = Vector([float(q) for q in os.environ.get('AIM', '1.0,3.2,4.6').split(',')]); co.location = aim + Vector((0, -math.cos(a), math.sin(a))) * D; co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
S.view_layers[0].use_pass_z = False; S.render.film_transparent = True; S.render.engine = 'CYCLES'; S.cycles.samples = int(os.environ.get('SPP', 24)); S.cycles.use_denoising = True; S.cycles.device = 'CPU'; S.render.threads_mode = 'AUTO'
S.render.resolution_x, S.render.resolution_y = int(os.environ.get('PX', 760)), int(os.environ.get('PY', os.environ.get('PX', 760))); S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.filepath = OUT
if os.environ.get('BAKE'):      # the same scene for a browser: see bake.py
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bake; from PIL import Image; bpy.context.view_layer.update(); bake.run(S, co, os.environ['BAKE'], {n: bpy.data.objects[n] for n in ORDER if n in SIZE}); Image.new('RGBA', (1600, 1600)).save(OUT)
else: bpy.ops.render.render(write_still=True)

# sky behind the hill: warm haze and soft clouds, painted at a quarter of the size
from PIL import Image, ImageFilter, ImageChops
im = Image.open(OUT).convert('RGBA'); w, h = im.size; q = 6; sky = Image.new('RGB', (w // q, h // q)); px = sky.load(); fr = lambda x, y, s_: noise.fractal(Vector((x, y, s_)), 1, 2, 6)
for y in range(h // q):
    for x in range(w // q):
        u, v = x * q / w, y * q / h; n1 = max(0, min(1, .45 + 1.3 * fr(u * 2.6, v * 2.6, 2))); n2 = max(0, min(1, .3 + 1.4 * fr(u * 3.4 + 9, v * 3.4, 5))); c = [9 + 8 * v, 12 + 13 * v, 25 + 17 * v]
        for i in range(3): c[i] += ((44, 34, 74)[i] * n1 ** 2 * .7 + (16, 52, 66)[i] * n2 ** 2 * .7) * max(.25, 1 - abs(u - .42) * 1.3)
        px[x, y] = tuple(min(255, int(k)) for k in c)
sky = sky.resize((w, h), Image.BICUBIC); st = Image.new('L', (w * 2, h * 2)); from PIL import ImageDraw; d = ImageDraw.Draw(st)
for i in range(700): x, y, rr = random.random() * w * 2, random.random() * h * 2, random.choice((.8, 1, 1.2, 2.2)) * w / 900; d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=random.randint(90, 255))
sky.paste((225, 232, 255), (0, 0), st.resize((w, h), Image.LANCZOS))
# a ringed planet, lit by the same sun from the left
def planet(cx, cy, R_):
    D = int(R_ * 5.2); im_ = Image.new('RGBA', (D // 2, D // 2)); z = im_.load(); c0 = D / 4
    for y in range(D // 2):
        for x in range(D // 2):
            X, Y = (x - c0) / (R_ / 2), (y - c0) / (R_ / 2); rr = X * X + Y * Y; a = -.42; u, v = X * math.cos(a) + Y * math.sin(a), (-X * math.sin(a) + Y * math.cos(a)) / .27; k = math.hypot(u, v); col = None
            if 1.42 < k < 2.3 and not (rr < 1 and v < 0): g = .5 + .5 * math.sin(k * 23) * math.sin(k * 9); al = .42 * min(1, (k - 1.42) * 8, (2.3 - k) * 5) * (.35 + .65 * g) * (.3 if rr > 1 and u > .2 and v < 0 and abs(v) < .8 else 1); col = (214, 176, 142, int(255 * al))
            if rr < 1:
                Z = math.sqrt(1 - rr); li = max(0, -.75 * X - .35 * Y + .5 * Z); ba = .5 + .5 * math.sin((Y * math.cos(a) - X * math.sin(a)) * 13 + 2.2 * noise.fractal(Vector((X * 2, Y * 5, 3)), 1, 2, 5)); body = [(60 + 95 * ba) * (.05 + li), (72 + 60 * ba) * (.06 + li), (120 + 20 * ba) * (.10 + li)]; e_ = min(1, (1 - rr) * R_ / 6)
                if col and v >= 0: al = col[3] / 255; body = [body[i] * (1 - al) + col[i] * al for i in range(3)]
                col = (*[int(min(255, t)) for t in body], int(255 * e_))
            if col: z[x, y] = col
    im_ = im_.resize((D, D), Image.BICUBIC); sky.paste(im_, (int(cx - D / 2), int(cy - D / 2)), im_)
planet(w * .37, h * .075, w * .058)
# light spreads around what glows
sky = sky.convert('RGBA'); sky.alpha_composite(im); out = sky.convert('RGB'); hot = out.resize((w // 4, h // 4)).point(lambda v: max(0, v - 165) * 2).filter(ImageFilter.GaussianBlur(w / 4 / 90)).resize((w, h), Image.BICUBIC)
ImageChops.screen(out, hot.point(lambda v: int(v * .45))).save(OUT)
