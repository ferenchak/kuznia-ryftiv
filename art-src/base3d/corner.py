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
ROCK = mat('rock', (.20, .18, .15), bump=1, scale=3, col2=(.36, .33, .28)); STONE = mat('stone', (.38, .35, .30), bump=.7, scale=7, col2=(.52, .48, .41))
CYAN = mat('cyan', (.1, .8, .85), emit=3); LEAF = mat('leaf', (.05, .09, .03), bump=1, scale=9, col2=(.10, .14, .04)); WOOD = mat('wood', (.12, .07, .04), bump=.5)
SLATE = mat('slate', (.13, .15, .18), bump=.6, scale=9); RED = mat('red', (.42, .07, .04), bump=.5, scale=9); COPPER = mat('copper', (.42, .17, .08), rough=.45, bump=.3); FIRE = mat('fire', (1, .32, .05), emit=9); CREAM = mat('cream', (.75, .66, .5))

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
    d, sz = street(x, y); w = 1.25
    if d < w: return sz + .02 * noise.noise(Vector((x * 5, y * 5, 1))), 2
    for L in LOTS:
        if inside(x, y, L['p']): return L['z'] + .04 * noise.noise(Vector((x * 2, y * 2, 5))), 1
    e = min((edge(x, y, L['p']), L['z']) for L in LOTS)
    if e[0] < 1.6: k = e[0] / 1.6; k = k * k * (3 - 2 * k); base = e[1] * (1 - k) + base * k
    if d < w + 1.4: k = (d - w) / 1.4; k = k * k * (3 - 2 * k); base = sz * (1 - k) + base * k
    r = math.hypot(x / 12.2, y / 13.2); rim = r + .06 * noise.noise(Vector((x * .5, y * .5, 9)))
    if rim > .9: base -= (rim - .9) ** 1.3 * 46; return base, 3
    return base, 0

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
    def add(s, c, size, a=0, wob=.06):
        b = len(s.v); ca, sa = math.cos(a), math.sin(a)
        for ix in (-1, 1):
            for iy in (-1, 1):
                for iz in (-1, 1):
                    x, y, z = [q * d / 2 * (1 + random.uniform(-wob, wob)) for q, d in zip((ix, iy, iz), size)]; s.v.append((c[0] + x * ca - y * sa, c[1] + x * sa + y * ca, c[2] + z))
        s.f += [tuple(b + i for i in q) for q in BOX]
# cobbles of the street, its kerb and the line of light
cob, wall, line = Stones(), Stones(), Stones()
dist = 0
for a, b in zip(WAY, WAY[1:]):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); an = math.atan2(b[1] - a[1], b[0] - a[0]); nx, ny = -math.sin(an), math.cos(an)
    for r in range(max(1, round(L / .27))):
        t = (r + .5) / max(1, round(L / .27)); c = [a[i] + (b[i] - a[i]) * t for i in range(3)]; dist += 1
        for q in range(9):
            o = (q - 4) * .27 + (.13 if dist % 2 else 0) + random.uniform(-.02, .02); cob.add((c[0] + nx * o, c[1] + ny * o, c[2] + .03 + random.uniform(-.015, .015)), (.24, .25, .14), an, .12)
        if dist % 4 < 3: line.add((c[0], c[1], c[2] + .1), (.2, .05, .04), an, 0)
        for sgn in (-1, 1):
            x, y = c[0] + nx * 1.36 * sgn, c[1] + ny * 1.36 * sgn
            if not any(inside(x + nx * sgn * .5, y + ny * sgn * .5, L_['p']) or edge(x, y, L_['p']) < .8 for L_ in LOTS): wall.add((x, y, c[2] + .16), (.3, .24, .5), an, .15)
# retaining walls: only where the ground falls away from a yard; the street side stays open
for L in LOTS:
    P = L['p']
    for a, b in zip(P, P[1:] + P[:1]):
        n = max(1, round(math.dist(a, b) / .42)); an = math.atan2(b[1] - a[1], b[0] - a[0])
        for i in range(n):
            t = (i + .5) / n; x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; ox, oy = math.sin(an), -math.cos(an)
            if street(x, y)[0] < 2.3: continue
            out = ground(x + ox * 1.1, y + oy * 1.1)[0]; low = min(out, L['z']) - .5; top = max(L['z'] + .34, min(out, L['z'] + 1.2) + .1); z = low; row = 0
            while z < top: h = random.uniform(.2, .3); wall.add((x + (.1 if row % 2 else -.1) * math.cos(an), y + (.1 if row % 2 else -.1) * math.sin(an), z + h / 2), (.42, .36, h), an, .1); z += h; row += 1
    # flagstones from the door to the street
    d0 = min(WAY, key=lambda w: math.dist(w[:2], L['c'])); 
    for i in range(26):
        t = i / 25; x, y = L['c'][0] + (d0[0] - L['c'][0]) * t, L['c'][1] + (d0[1] - L['c'][1]) * t; z0 = L['z'] if inside(x, y, P) else None
        if z0 is None: z0 = L['z'] + (d0[2] - L['z']) * min(1, max(0, (t - .55) / .3))
        for q in range(-2, 3): wall.add((x + random.uniform(-.05, .05), y + q * .34, z0 + .03), (.34, .32, .12), random.uniform(-.2, .2), .15)
for o, m, b in ((cob, STONE, .02), (wall, STONE, .03), (line, CYAN, 0)): join('stones', o.v, o.f, m, b)
# trees and rocks fill what is left
def cone(c, r, h, m, n=9, r2=0):
    v = [(c[0] + math.cos(i * 6.283 / n) * r * random.uniform(.8, 1.15), c[1] + math.sin(i * 6.283 / n) * r * random.uniform(.8, 1.15), c[2] + random.uniform(-.08, .08)) for i in range(n)] + [(c[0], c[1], c[2] + h)]
    return join('c', v, [(i, (i + 1) % n, n) for i in range(n)] + [tuple(range(n))[::-1]], m)
k = 0
while k < 95:
    x, y = random.uniform(-12, 12), random.uniform(-13, 13); h, g = ground(x, y)
    if g != 0 or street(x, y)[0] < 2.0 or min(edge(x, y, L['p']) for L in LOTS) < .75: continue
    k += 1
    if k % 4 == 0:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=random.uniform(.35, .8), location=(x, y, h)); o = bpy.context.object; o.scale = (1, .8, .7); o.data.materials.append(ROCK)
        for v in o.data.vertices: v.co *= 1 + .5 * noise.noise(v.co * 1.8 + Vector((k, 0, 0)))
    else:
        s = random.uniform(.6, 1.15)
        for j in range(4): cone((x, y, h + .25 * s + j * .5 * s), (.85 - j * .18) * s, .95 * s, LEAF)

def block(c, s, m): 
    q = Stones(); q.add(c, s, 0, 0); return join('b', q.v, q.f, m, .04)
def gable(w, d, z, h, m, over=.3):
    w, d = w / 2 + over, d / 2 + over; return join('r', [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z), (0, -d, z + h), (0, d, z + h)], [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5), (0, 3, 2, 1)], m)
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
def model(name):
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, name + '.glb')); return [o for o in bpy.context.selected_objects]
for L, name in zip(LOTS, ORDER):
    bpy.context.view_layer.update(); parts = model(name) if GLB and os.path.exists(os.path.join(GLB, name + '.glb')) else MAKE[name]()
    e = bpy.data.objects.new(name, None); S.collection.objects.link(e)
    for p in parts:
        if not p.parent: p.parent = e
    # the door looks at the street, but stays turned to the viewer
    e.location = (*L['c'], L['z']); e.rotation_euler = (0, 0, math.radians(L['turn'] + (22 if L['c'][0] < 0 else -22)))

# one sun, cool sky
su = bpy.data.lights.new('sun', 'SUN'); su.energy = 4.2; su.color = (1, .80, .58); su.angle = .02; so = bpy.data.objects.new('sun', su); so.rotation_euler = (math.radians(52), 0, math.radians(-128)); so.rotation_euler = Vector((.75, -.35, -.62)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(so)
W = bpy.data.worlds.new('w'); W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.32, .42, .62, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .75; S.world = W
cam = bpy.data.cameras.new('c'); cam.lens = 95; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co
a = math.radians(47); D = 62; aim = Vector((0, -.6, 2.6)); co.location = aim + Vector((0, -math.cos(a), math.sin(a))) * D; co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.use_denoising = True; S.cycles.device = 'CPU'; S.render.threads_mode = 'AUTO'
S.render.resolution_x = S.render.resolution_y = 760; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.filepath = OUT; bpy.ops.render.render(write_still=True)
