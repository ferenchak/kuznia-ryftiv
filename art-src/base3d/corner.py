"""Trial corner of the base as one scene: a terraced slope, one street and three lots that take any of the three buildings.
python3 art-src/base3d/corner.py <out.png> <order, e.g. forge,hall,market>
Every lot is an irregular yard cut into the slope, level at its own height, with its door side on the street. A building brings
no ground of its own: only a footing that goes below the yard, so it can stand on any lot. Buildings are plain volumes until
their models exist; pass a folder of <name>.glb as the third argument to use models."""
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
PATH = mat('path', (.13, .11, .08), bump=.8, scale=1.1, col2=(.31, .27, .21)); CYAN = mat('cyan', (.1, .8, .85), emit=3); LEAF = mat('leaf', (.05, .09, .03), bump=1, scale=9, col2=(.10, .14, .04)); WOOD = mat('wood', (.12, .07, .04), bump=.5)
SLATE = mat('slate', (.115, .12, .13), bump=.7, scale=1.6, col2=(.24, .23, .21)); RED = mat('red', (.42, .07, .04), bump=.5, scale=9); COPPER = mat('copper', (.42, .17, .08), rough=.45, bump=.3); FIRE = mat('fire', (1, .32, .05), emit=9); CREAM = mat('cream', (.75, .66, .5))

# x to the right, y away from the viewer, z up. A lot: the yard's outline, its height, the door's point and the way it looks
LOTS = [dict(p=[(-9.6, 4.4), (-4.2, 3.6), (-2.2, 4.8), (-2.6, 9.2), (-5.2, 10.4), (-9.2, 9.4)], z=5.2, c=(-5.9, 7.1), turn=8),
        dict(p=[(1.6, 2.0), (4.0, .8), (8.8, 1.6), (9.4, 5.6), (6.6, 7.2), (2.2, 6.4)], z=3.6, c=(5.5, 4.1), turn=-10),
        dict(p=[(-9.4, -5.8), (-4.6, -6.6), (-2.6, -4.6), (-2.4, -1.0), (-5.0, .4), (-9.0, -.6)], z=1.6, c=(-5.9, -3.1), turn=10)]
STREET = [(1.6, -11.5, 0), (1.3, -8, .5), (.2, -5, 1.3), (-.9, -2, 2.0), (-.4, .8, 2.8), (.2, 3.4, 3.7), (-.8, 6.0, 4.7), (.6, 9.0, 5.7), (1.2, 12.5, 6.6)]
def seg(px, py, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy))); return math.hypot(px - a[0] - t * dx, py - a[1] - t * dy), t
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
def ground(x, y):
    """height and what lies there: 0 grass, 1 yard, 2 street, 3 rock"""
    n = noise.fractal(Vector((x * .22, y * .22, 3)), 1, 2, 4); base = (y + 11.5) * .285 + n * .7 + .12 * noise.noise(Vector((x * 1.4, y * 1.4, 0)))
    d, sz = street(x, y); w = .92
    if d < w: return sz + .02 * noise.noise(Vector((x * 5, y * 5, 1))), 2
    for L in LOTS:
        if inside(x, y, L['p']): return L['z'] + .04 * noise.noise(Vector((x * 2, y * 2, 5))), 1
    e = min((edge(x, y, L['p']), L['z']) for L in LOTS)
    if e[0] < 1.6: k = e[0] / 1.6; k = k * k * (3 - 2 * k); base = e[1] * (1 - k) + base * k
    if d < w + 1.4: k = (d - w) / 1.4; k = k * k * (3 - 2 * k); base = sz * (1 - k) + base * k
    r = math.hypot(x / 12.2, y / 13.2); rim = r + .06 * noise.noise(Vector((x * .5, y * .5, 9)))
    bare = noise.noise(Vector((x * .33, y * .33, 21)))
    if bare > .2 and e[0] > .5 and d > w + .8: base += (bare - .2) * 1.6 * abs(noise.fractal(Vector((x, y, 8)), 1, 2, 5)); kind = 3
    else: kind = 0
    if rim > .9: q = min(1, (rim - .9) / .05); base -= (rim - .9) ** 1.3 * 46 + q * 1.4 * abs(noise.fractal(Vector((x * .9, y * .9, 4)), 1, 2, 5)); return base, 3
    return base, kind

N = 300; R = 14.0; V, F, M = [], [], []
for j in range(N + 1):
    for i in range(N + 1): x, y = -R + 2 * R * i / N, -R + 2 * R * j / N; h, k = ground(x, y); V.append((x, y, h)); M.append(k)
for j in range(N):
    for i in range(N):
        a = j * (N + 1) + i; q = (a, a + 1, a + N + 2, a + N + 1)
        if min(V[t][2] for t in q) > -9: F.append(q)
me = bpy.data.meshes.new('land'); me.from_pydata(V, [], F); land = bpy.data.objects.new('land', me); S.collection.objects.link(land)
for m in (GRASS, EARTH, EARTH, ROCK): me.materials.append(m)
for p in me.polygons:
    kinds = [M[v] for v in p.vertices]; zs = [V[v][2] for v in p.vertices]; p.material_index = 3 if max(zs) - min(zs) > .16 else max(set(kinds), key=kinds.count); p.use_smooth = True

def join(name, verts, faces, m, bev=0):
    e = bpy.data.meshes.new(name); e.from_pydata(verts, [], faces); o = bpy.data.objects.new(name, e); e.materials.append(m); S.collection.objects.link(o)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 1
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
# cobbles of the street, its kerb and the line of light
cob, wall, line = Stones(), Stones(), Stones()
dist = 0
for a, b in zip(WAY, WAY[1:]):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); an = math.atan2(b[1] - a[1], b[0] - a[0]); nx, ny = -math.sin(an), math.cos(an); up = (b[2] - a[2]) / max(L, .01)
    for r in range(max(1, round(L / .2))):
        t = (r + .5) / max(1, round(L / .2)); c = [a[i] + (b[i] - a[i]) * t for i in range(3)]; dist += 1
        for q in range(9):
            o = (q - 4.25) * .212 + (.1 if dist % 2 else 0) + random.uniform(-.02, .02)
            if abs(o) > .05 and random.random() > .05: cob.add((c[0] + nx * o, c[1] + ny * o, c[2] + .03 + random.uniform(-.02, .015)), (.18, .2, .13), an + random.uniform(-.09, .09), .16, up)
        if noise.noise(Vector((c[0] * .8, c[1] * .8, 7))) > -.25: line.add((c[0], c[1], c[2] + .075), (.21, .032, .04), an, 0, up)
        for sgn in (-1, 1):
            x, y = c[0] + nx * 1.02 * sgn, c[1] + ny * 1.02 * sgn
            if not any(inside(x + nx * sgn * .5, y + ny * sgn * .5, L_['p']) or edge(x, y, L_['p']) < .8 for L_ in LOTS): wall.add((x, y, c[2] + .16), (.24, .19, .34), an, .2, up)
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
            while z < top: h = random.uniform(.2, .3); wall.add((x + (.1 if row % 2 else -.1) * math.cos(an), y + (.1 if row % 2 else -.1) * math.sin(an), z + h / 2), (.42, .36, h), an, .1); z += h; row += 1
    # flagstones from the door to the street
    d0 = min(WAY, key=lambda w: math.dist(w[:2], L['c'])); 
    for i in range(26):
        t = i / 25; x, y = L['c'][0] + (d0[0] - L['c'][0]) * t, L['c'][1] + (d0[1] - L['c'][1]) * t; z0 = L['z'] if inside(x, y, P) else None
        if z0 is None: z0 = L['z'] + (d0[2] - L['z']) * min(1, max(0, (t - .55) / .3))
        for q in range(-2, 3):
            if street(x, y + q * .34)[0] > .98: pave.append((x + random.uniform(-.05, .05), y + q * .34, z0 + .03))
for o, m, b in ((cob, PATH, .025), (wall, MOSS, .03), (line, CYAN, 0)): join('stones', o.v, o.f, m, b)
# what grows between: every kind is one mesh, placed many times
def leafy(name, clumps, n, size, m, trunk=0):
    v, f = [], []
    for (cx, cy, cz, r) in clumps:
        for i in range(n):
            d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1) + .3)).normalized(); c = Vector((cx, cy, cz)) + Vector((d.x, d.y, d.z * .8)) * r * random.uniform(.7, 1.05)
            u = d.cross(Vector((random.random(), random.random(), random.random()))).normalized(); w = (d + Vector((random.gauss(0, .4), random.gauss(0, .4), random.gauss(0, .4)))).cross(u).normalized(); q = size * random.uniform(.6, 1.2); b = len(v)
            v += [c - u * q * .5, c + w * q * .45, c + u * q * .7, c - w * q * .45]; f.append((b, b + 1, b + 2, b + 3))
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
TREES = [leafy('oak1', crown(1.5, .75), 420, .17, G1, .13), leafy('oak2', crown(1.2, .6), 420, .16, G3, .11), leafy('oak3', crown(1.7, .8), 420, .17, G2, .14), leafy('fir1', fir(2.8), 420, .16, G2, .1), leafy('fir2', fir(2.2), 420, .15, G2, .09)]
BUSH = [leafy('bush1', [(0, 0, .12, .33), (.28, .1, .08, .25)], 260, .12, G1), leafy('bush2', [(0, 0, .1, .28)], 260, .11, G3), leafy('bloom', [(0, 0, .1, .26), (.2, -.1, .06, .18)], 170, .09, LILAC)]
TUFTS = [leafy('t%d' % i, [(random.uniform(-.2, .2), random.uniform(-.2, .2), 0, .1) for _ in range(5)], 26, .11, TUFT) for i in range(3)]
def put(e, x, y, z, s, a=None): o = bpy.data.objects.new(e.name, e); o.location = (x, y, z); o.scale = (s,) * 3; o.rotation_euler = (0, 0, random.uniform(0, 6.28) if a is None else a); S.collection.objects.link(o); return o
def block(c, s, m, bev=.03): q = Stones(); q.add(c, s, 0, 0); return join('b', q.v, q.f, m, bev)
WARM = mat('warm', (1, .30, .03), emit=.9); PLASTER = mat('plaster', (.42, .35, .25), bump=.4, scale=6, col2=(.52, .45, .34))
def gable(w, d, z, h, m, over=.3):
    w, d = w / 2 + over, d / 2 + over; return join('r', [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z), (0, -d, z + h), (0, d, z + h)], [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5), (0, 3, 2, 1)], m)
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
    o += [join('g', g, [(0, 2, 4), (3, 1, 5), (0, 4, 5, 1), (2, 3, 5, 4)], PLASTER), join('t', T.v, T.f, WOOD, .015), join('k', K.v, K.f, SLATE), block((w * .25, d * .22, top + roof * .8), (.36, .36, 1.1), MOSS), block((0, -d / 2 - .02, .74), (.42, .08, .8), WOOD)] + [block((0, -d / 2 - .22 - i * .2, .24 - i * .14), (.62, .22, .16), STONE) for i in range(3)]
    if kind != 2: o += [gable(.62, .5, 0, .3, SLATE, .08)]; o[-1].location = (0, -d / 2 - .25, 1.2); o += [block((q * .3, -d / 2 - .45, .75), (.06, .06, .95), WOOD, 0) for q in (-1, 1)]
    if kind != 1:
        q = block((w / 2 + .42, .15, 1.0), (.95, d * .62, .07), SLATE); q.rotation_euler = (0, .42, 0); o += [q, block((w / 2 + .35, .15, .45), (.6, d * .5, .75), WOOD)]
    o += [block((-w / 2 - .25, -d * .2 + i * .24, .45), (.22, .22, .3), WOOD) for i in range(2)]
    o += [block((sx * w * .33, -d / 2 - .01, .95), (.24, .06, .34), WARM, 0) for sx in (-1, 1)] + [block((sx * (w / 2 + .01), yy * d, .98), (.06, .26, .36), WARM, 0) for sx in (-1, 1) for yy in (-.17, .17)] + [block((0, -d / 2 - .01, top + .42), (.22, .06, .3), WARM, 0)]
    e = bpy.data.objects.new('house', None); S.collection.objects.link(e)
    for q in o: q.parent = e
    e.location = (x, y, z); e.rotation_euler = (0, 0, math.radians(turn))
HOUSES = [(3.9, -2.6, -28, 1.7, 2.2), (6.6, -1.2, 24, 1.5, 1.9), (4.6, -6.6, -20, 1.6, 2.3), (-6.6, 2.0, 62, 1.5, 2.0), (3.6, 9.3, -15, 1.7, 2.0), (-3.6, -8.6, 25, 1.6, 2.0)]
for h_ in HOUSES: house(*h_)
def free(x, y, gap): return street(x, y)[0] > 1.2 + gap and min(edge(x, y, L['p']) for L in LOTS) > .3 + gap and min(math.dist((x, y), q[:2]) for q in HOUSES) > 1.35 + gap
def pebble(i):
    q = Stones(); [q.add((random.gauss(0, .16), random.gauss(0, .16), .03), [random.uniform(.08, .3) for _ in range(3)], random.random() * 3, .4) for _ in range(6)]; o = join('peb', q.v, q.f, ROCK); e = o.data; bpy.data.objects.remove(o); return e
PEBBLE = [pebble(i) for i in range(3)]
def scatter(n, gap, fn):
    k = t = 0
    while k < n and t < n * 40:
        t += 1; x, y = random.uniform(-12, 12), random.uniform(-13, 13); h, g = ground(x, y)
        if g == 0 and free(x, y, gap): fn(k, x, y, h); k += 1
clear = []
def tree(k, x, y, h):
    if any(math.dist((x, y), q) < 1.15 for q in clear) or any(abs(x - L['c'][0]) < 3.6 and 0 < L['c'][1] - y < 6 for L in LOTS): return
    clear.append((x, y)); put(TREES[k % 5], x, y, h - .05, random.uniform(.65, 1.05))
def rock(k, x, y, h):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=random.uniform(.2, .55), location=(x, y, h)); o = bpy.context.object; o.scale = (1, .8, .75); o.data.materials.append(ROCK)
    R_ = o.data.vertices[0].co.length; cut = [(Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, .7))).normalized(), R_ * random.uniform(.55, .9)) for _ in range(11)]
    for v in o.data.vertices:
        for d, m in cut: v.co -= d * max(0, v.co.dot(d) - m)
        v.co *= 1 + .12 * noise.noise(v.co * 5 + Vector((k, 0, 0)))
scatter(110, .45, tree); scatter(20, .1, rock)
for i in range(90):
    t = i / 90 * 6.283 + random.uniform(-.03, .03); q = random.uniform(.88, .99); x, y = math.cos(t) * 12.2 * q, math.sin(t) * 13.2 * q
    if street(x, y)[0] > 1.7 and min(edge(x, y, L['p']) for L in LOTS) > .2: rock(i + 50, x, y, ground(x, y)[0]); bpy.context.object.scale = (1.6, 1.4, 1.7)
k = 0
while k < 130:      # broken stone on the bare rock
    x, y = random.uniform(-11, 11), random.uniform(-12, 12); h, g = ground(x, y)
    if g == 3 and free(x, y, -.1): put(PEBBLE[k % 3], x, y, h, random.uniform(.5, 1.5)); k += 1
scatter(165, -.05, lambda k, x, y, h: put(BUSH[k % 7 % 3], x, y, h, random.uniform(.7, 1.3))); scatter(2600, -.2, lambda k, x, y, h: put(TUFTS[k % 3], x, y, h, random.uniform(.7, 1.4)))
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
MAKE = dict(forge=forge, hall=hall, market=market)
# a model from Tripo: how wide it stands on a lot, the turn that brings its door to -y, and how deep its footing sinks into the yard
FIT = dict(forge=(5.9, -90, .3), hall=(6.3, -90, .3), market=(5.9, -90, .3))
def model(name):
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
        l.new(t.outputs['Color'], b.inputs['Emission Color']); l.new(do('MULTIPLY', do('MAXIMUM', hot, ice), 1.8), b.inputs['Emission Strength'])
    h = bpy.data.objects.new(name + '-fit', None); S.collection.objects.link(h)
    for o in new:
        if not o.parent: o.parent = h
    h.rotation_euler = (0, 0, math.radians(turn)); bpy.context.view_layer.update()
    P = [o.matrix_world @ v.co for o in new if o.type == 'MESH' for v in o.data.vertices]
    lo, hi = [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]; k = wide / max(hi[0] - lo[0], hi[1] - lo[1])
    h.scale = (k,) * 3; h.location = (-(lo[0] + hi[0]) / 2 * k, -(lo[1] + hi[1]) / 2 * k, -lo[2] * k - sink); print('model', name, [round((b - a) * k, 2) for a, b in zip(lo, hi)]); return [h]
BARREL = leaf('barrel', (.16, .08, .03), (.24, .13, .06)); COAL = mat('coal', (.015, .014, .013), bump=1, scale=5); SOOT = mat('soot', (.07, .055, .045), bump=.8, scale=2, col2=(.15, .12, .09)); ORE = mat('ore', (.05, .55, .65), emit=.7); FRUIT = [mat('f%d' % i, c, rough=.5) for i, c in enumerate([(.55, .08, .03), (.6, .3, .04), (.2, .32, .05)])]
def barrel(x, y, r=.2): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=r * 2.3, vertices=14, location=(x, y, r * 1.15)); o = bpy.context.object; o.data.materials.append(BARREL); return o
def lump(x, y, r, m): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=(x, y, r * .4)); o = bpy.context.object; o.rotation_euler = (random.random() * 6, random.random() * 6, 0); o.data.materials.append(m); return o
def patch(rx, ry, m):      # trodden ground around the walls, with a torn edge
    v = [(0, 0, .105)] + [(math.cos(i / 40 * 6.283) * rx * random.uniform(.88, 1.1), math.sin(i / 40 * 6.283) * ry * random.uniform(.88, 1.1), .09) for i in range(40)]; return join('patch', v, [(0, i + 1, (i + 1) % 40 + 1) for i in range(40)], m)
def lamp(x, y, z, power, r=.15): d = bpy.data.lights.new('l', 'POINT'); d.energy = power; d.color = (1, .45, .13); d.shadow_soft_size = r; o = bpy.data.objects.new('l', d); o.location = (x, y, z); S.collection.objects.link(o); return o
def yard(name):
    if name == 'forge': return [patch(3.1, 2.75, SOOT), lamp(0, -2.9, .9, 170)] + [lump(-2.5 + random.gauss(0, .28), -2.3 + random.gauss(0, .2), random.uniform(.08, .2), COAL) for _ in range(26)] + [lump(2.75 + random.gauss(0, .15), 1.0 + random.gauss(0, .25), random.uniform(.1, .2), ORE if i % 3 == 0 else ROCK) for i in range(14)] + [barrel(-2.9, .4), barrel(-2.8, .95, .23)]
    if name == 'hall': return [lamp(0, -3.6, 1.3, 90), barrel(-2.2, -1.6), barrel(-2.3, -1.1, .17)] + [lump(2.3 + random.gauss(0, .1), .2 + random.gauss(0, .5), .13, WOOD) for _ in range(16)]
    o = [patch(3.1, 2.7, EARTH), lamp(-.6, -2.9, 1.1, 110)]
    for x, y in ((-2.4, -2.55), (-1.75, -2.8), (2.2, -2.6), (2.65, -2.1)):
        o += [block((x, y, .2), (.5, .4, .38), WOOD)]; m = random.choice(FRUIT)
        for _ in range(12): q = lump(x + random.uniform(-.18, .18), y + random.uniform(-.13, .13), .075, m); q.location.z = .42; o.append(q)
    return o + [barrel(2.9, -1.4), barrel(-2.9, -1.9, .22)]
for L, name in zip(LOTS, ORDER):
    bpy.context.view_layer.update(); parts = model(name) if GLB and os.path.exists(os.path.join(GLB, name + '.glb')) else MAKE[name]()
    parts += yard(name)
    e = bpy.data.objects.new(name, None); S.collection.objects.link(e)
    for p in parts:
        if not p.parent: p.parent = e
    # the door looks at the street, but stays turned to the viewer
    e.location = (*L['c'], L['z']); e.rotation_euler = (0, 0, math.radians(L['turn'] + (22 if L['c'][0] < 0 else -22))); bpy.context.view_layer.update()
    for p in list(e.children):      # nothing of a yard may stand on or beyond the wall
        if p.type == 'MESH' and p.name[:5] != 'patch':
            c = sum((p.matrix_world @ Vector(q) for q in p.bound_box), Vector()) / 8
            if not inside(c.x, c.y, L['p']) or edge(c.x, c.y, L['p']) < .3: bpy.data.objects.remove(p)

# one sun, cool sky
su = bpy.data.lights.new('sun', 'SUN'); su.energy = 6.6; su.color = (1, .70, .42); su.angle = .02; so = bpy.data.objects.new('sun', su); so.rotation_euler = (math.radians(52), 0, math.radians(-128)); so.rotation_euler = Vector((.80, .34, -.60)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(so)
W = bpy.data.worlds.new('w'); W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.30, .40, .66, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .75; S.world = W
cam = bpy.data.cameras.new('c'); cam.lens = 112; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co
a = math.radians(41); D = 62; aim = Vector((0, .9, 3.0)); co.location = aim + Vector((0, -math.cos(a), math.sin(a))) * D; co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
S.view_layers[0].use_pass_z = False; S.render.film_transparent = True; S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.use_denoising = True; S.cycles.device = 'CPU'; S.render.threads_mode = 'AUTO'
S.render.resolution_x, S.render.resolution_y = int(os.environ.get('PX', 760)), int(os.environ.get('PY', os.environ.get('PX', 760))); S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.filepath = OUT; bpy.ops.render.render(write_still=True)

# sky behind the hill: warm haze and soft clouds, painted at a quarter of the size
from PIL import Image, ImageFilter, ImageChops
im = Image.open(OUT).convert('RGBA'); w, h = im.size; q = 8; sky = Image.new('RGB', (w // q, h // q)); px = sky.load()
for y in range(h // q):
    for x in range(w // q):
        c = max(0, min(1, .5 + 1.1 * noise.fractal(Vector((x * q / w * 3, y * q / h * 5, 2)), 1, 2, 5))); t = y * q / h; a = [58 + 60 * t, 74 + 48 * t, 112 + 18 * t]; b = [214, 170, 138]; px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * c * .62) for i in range(3))
sky = sky.resize((w, h), Image.BICUBIC).convert('RGBA'); sky.alpha_composite(im); sky.convert('RGB').save(OUT)
