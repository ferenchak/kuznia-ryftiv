"""Shared Blender kit for the Town plazas: painted-stone primitives that match the owner's key art.

Every piece is a bevelled mesh with a colour attribute `alb` (albedo as painted, sRGB numbers) whose bevel faces are
lighter (worn edges), and `kind` in its alpha (0 plain, 1 stone: may crack, .5 wood: grain). bake.py turns them into one atlas.
Units: a plaza is a disc of radius 5. Blender axes: Z up, the camera looks from -Y.
"""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler

STONE, STONE_D, STONE_W = (.47, .43, .46), (.36, .335, .38), (.56, .49, .44)
BRASS, IRON, IRON_D = (.76, .56, .27), (.33, .31, .36), (.22, .205, .25)
WOOD, WOOD_D, LEATHER = (.47, .32, .20), (.34, .225, .15), (.42, .25, .155)
rnd = random.Random(7)
MAT = {}


def mat(name):
    if name not in MAT:
        MAT[name] = bpy.data.materials.new(name)
    return MAT[name]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MAT.clear()


def finish(bm, name, col, kind=0., bevel=.035, jitter=.05, worn=1.32, material='atlas', M=None, seg=1, angle=.5, parent=None):
    """bevel the hard edges, paint, and link the object"""
    if M is not None:
        bm.transform(M)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    lay = bm.loops.layers.float_color.new('alb')
    j = 1 + rnd.uniform(-jitter, jitter) * 2
    w = rnd.uniform(-.018, .018)
    base = (col[0] * j + w, col[1] * j, col[2] * j - w, kind)
    if bevel:
        edges = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > angle]
        res = bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=seg, affect='EDGES', profile=.6, clamp_overlap=True)
        edge = set(res['faces'])
    else:
        edge = set()
    if all(e.is_manifold for e in bm.edges) and bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for f in bm.faces:
        k = worn if f in edge else 1.
        for l in f.loops:
            l[lay] = (min(1, base[0] * k), min(1, base[1] * k), min(1, base[2] * k), kind)
        f.smooth = True
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    me.materials.append(mat(material))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


def T(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=(1, 1, 1)):
    if not hasattr(s, '__len__'):
        s = (s, s, s)
    return Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1))


def box(name, sx, sy, sz, col, M=None, taper=1., rough=0., **k):
    """a block standing on z=0; taper shrinks the top, rough nudges its corners so stones are not identical"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        t = taper if v.co.z > 0 else 1
        v.co = Vector((v.co.x * sx * t, v.co.y * sy * t, (v.co.z + .5) * sz)) + Vector([rnd.uniform(-rough, rough) for _ in range(3)])
    return finish(bm, name, col, M=M, **k)


def revolve(name, prof, col, n=24, M=None, cap=True, **k):
    """turn a profile [(r, z)...] round Z"""
    bm = bmesh.new(); rings = []
    for r, z in prof:
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in (2 * math.pi * i / n for i in range(n))] if r > 1e-5 else [bm.verts.new((0, 0, z))])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            f = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            f = list(dict.fromkeys(f))
            if len(f) > 2:
                bm.faces.new(f)
    if cap:
        for r in (rings[0], rings[-1]):
            if len(r) > 1:
                bm.faces.new(r)
    return finish(bm, name, col, M=M, **k)


def wedge(name, r0, r1, a0, a1, z0, z1, col, n=2, M=None, rough=.0, slope=0., **k):
    """a curved paving stone; slope shrinks the outer radius at the top (kiln courses)"""
    bm = bmesh.new(); g = []
    dz = rnd.uniform(-rough, rough)
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n; c, s = math.cos(a), math.sin(a)
        g.append([bm.verts.new(p) for p in ((r0 * c, r0 * s, z0), (r1 * c, r1 * s, z0), ((r1 - slope) * c, (r1 - slope) * s, z1 + dz), (r0 * c, r0 * s, z1 + dz))])
    for a, b in zip(g, g[1:]):
        for i in range(4):
            bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
    bm.faces.new(g[0]); bm.faces.new(g[-1])
    return finish(bm, name, col, M=M, **k)


def frame(d, side):
    d = d.normalized(); s = (side - d * side.dot(d)).normalized(); return Matrix((s, d.cross(s), d)).transposed()


def tube(name, pts, rad, col, n=10, M=None, flat=None, side=Vector((0, 0, 1)), cap=True, closed=False, **k):
    """sweep a circle (or an ellipse: flat) along points"""
    bm = bmesh.new(); pts = [Vector(p) for p in pts]; rings = []; m = len(pts)
    rad = rad if hasattr(rad, '__len__') else [rad] * m
    for i, p in enumerate(pts):
        d = (pts[(i + 1) % m] - pts[i - 1]) if closed else (pts[min(i + 1, m - 1)] - pts[max(i - 1, 0)])
        F = frame(d, side if abs(d.normalized().dot(side)) < .95 else Vector((0, 1, 0)))
        fl = flat or (1, 1)
        rings.append([bm.verts.new(p + F @ Vector((math.cos(a) * rad[i] * fl[0], math.sin(a) * rad[i] * fl[1], 0))) for a in (2 * math.pi * j / n for j in range(n))])
    for i in range(m if closed else m - 1):
        a, b = rings[i], rings[(i + 1) % m]
        for j in range(n):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    if cap and not closed:
        bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    return finish(bm, name, col, M=M, **k)


def ogive(w, h, spring, n=7):
    """half-width w, height h, the pointed gothic arch as a list of (x, z) from the left foot to the right foot"""
    rise = h - spring; R = (w * w + rise * rise) / (2 * w); L = [(-w, 0)]
    for i in range(n + 1):
        t = i / n; a = math.asin(min(1, rise / R)) * t
        L.append((-w + R - R * math.cos(a), spring + R * math.sin(a)))
    return L + [(-x, z) for x, z in reversed(L[:-1])]


def join(obs, name):
    obs = [o for o in obs if o]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; return o


def pivot(ob, at):
    """move an object's origin without moving its mesh"""
    at = Vector(at); ob.data.transform(Matrix.Translation(-at)); ob.location = at; return ob


def runes_disc():
    """the painted rune plot of the key art, as geometry: curb, eight rune slabs, brass ring, inner floor"""
    S = []
    n = 22; g = .018
    for i in range(n):
        a = 2 * math.pi * i / n + rnd.uniform(-.02, .02); b = 2 * math.pi * (i + 1) / n
        S.append(wedge('curb', 4.28, 5.0, a + g, b - g, 0, .40, STONE, n=3, rough=.03, kind=1, bevel=.06, jitter=.09))
    for i in range(8):
        a = math.pi / 8 + math.pi / 4 * i
        S.append(wedge('slab', 2.93, 4.26, a + .008, a + math.pi / 4 - .008, 0, .20, STONE_D, n=5, rough=.012, kind=1, bevel=.03, jitter=.07))
    S.append(revolve('ring', [(2.68, .0), (2.68, .27), (2.92, .27), (2.92, .0)], BRASS, n=48, cap=False, bevel=.05))
    S.append(revolve('floor', [(0, .2), (1.4, .2), (2.67, .2), (2.67, .1)], STONE_D, n=40, cap=False, bevel=0, kind=1))
    # carved runes: a few strokes each, lying on the slabs
    R = []
    # sigils, not letters: a broken ring with a mark inside, mirrored left to right
    marks = [[(0, -.9, 0, .9), (-.45, .1, 0, .55), (.45, .1, 0, .55)], [(0, .75, .5, 0), (.5, 0, 0, -.75), (0, -.75, -.5, 0), (-.5, 0, 0, .75)], [(-.5, .5, 0, -.1), (.5, .5, 0, -.1), (0, -.1, 0, -.8)],
             [(-.55, -.45, 0, .65), (.55, -.45, 0, .65), (-.55, -.45, .55, -.45)]]
    for i in range(8):
        a = math.pi / 4 * i + math.pi / 4; C = T(3.6 * math.cos(a), 3.6 * math.sin(a), .205, rz=a + math.pi / 2)
        arcs = [(1.02 * math.cos(q), 1.02 * math.sin(q), 1.02 * math.cos(q + .5236), 1.02 * math.sin(q + .5236)) for q in (math.pi / 6 * k for k in range(12) if k % 6 not in (2, 3))]
        for (x0, y0, x1, y1), w_ in [(m, .055) for m in marks[i % 4]] + [(m, .038) for m in arcs]:
            v = Vector((x1 - x0, y1 - y0)) * .30; c = Vector((x0 + x1, y0 + y1)) * .15
            R.append(box('rune', v.length + .03, w_, .02, (1, 1, 1), M=C @ T(c.x, c.y, 0, rz=math.atan2(v.y, v.x)), bevel=0, material='rune'))
    return S, join(R, 'glow_runes')


def cloth(name, M, w, h, col, trim=(.74, .55, .28), wave=.13):
    """a hanging banner with two shape keys a quarter wave apart, so the runtime can roll a wave down it. Its top edge is M's X axis"""
    V, Fc, D = [], [], []; nx, nz = 6, 9; N_ = M.to_3x3() @ Vector((0, -1, 0))
    for i in range(nz + 1):
        for j in range(nx + 1):
            u, v = j / nx - .5, i / nz; V.append(M @ Vector((u * w, -.05, -v * h + (.16 * h * (1 - abs(u) * 2) if i == nz else 0) - (.12 * h if i == nz else 0)))); D.append(v)
    for i in range(nz):
        for j in range(nx): a = i * (nx + 1) + j; Fc.append((a, a + nx + 1, a + nx + 2, a + 1))
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], Fc); me.update(); at = me.color_attributes.new('alb', 'FLOAT_COLOR', 'CORNER')
    for k, p in enumerate(me.polygons):
        p.use_smooth = True; row, c_ = k // nx, k % nx; c = trim if c_ in (0, 5) or row in (0, 8) or (c_ in (2, 3) and row in (3, 4)) else col
        for li in p.loop_indices: at.data[li].color = (*c, 0)
    me.materials.append(mat('atlas')); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.shape_key_add(name='Basis')
    for nm, ph in (('a', 0), ('b', math.pi / 2)):
        kb = o.shape_key_add(name=nm)
        for i, v in enumerate(V): kb.data[i].co = v + N_ * (wave * D[i] * math.sin(D[i] * 5.2 + ph))
    return o


def lantern(S, G, M, col='tech', s=1.):
    """the town's small caged lamp"""
    S.append(box('lb', .24 * s, .24 * s, .06 * s, IRON_D, M=M, bevel=.01)); G.append(box('lg', .17 * s, .17 * s, .28 * s, (1, 1, 1), M=M @ T(0, 0, .06 * s), bevel=0, material=col))
    S.append(revolve('lc', [(.19 * s, 0), (.06 * s, .15 * s), (0, .22 * s)], IRON_D, n=4, M=M @ T(0, 0, .34 * s, rz=math.pi / 4), bevel=0))


def voussoirs(S, w, h, spr, d0, d1, th, col, M, n, **k):
    """a pointed arch of stones in the local XZ plane"""
    a, b = ogive(w, h, spr, n), ogive(w + th, h + th * 1.45, spr, n)
    for i in range(len(a) - 1):
        bm = bmesh.new(); q = [a[i], a[i + 1], b[i + 1], b[i]]
        f = [bm.verts.new((x, d0, z)) for x, z in q]; g = [bm.verts.new((x, d1, z)) for x, z in q]
        bm.faces.new(f); bm.faces.new(g[::-1])
        for j in range(4): bm.faces.new((f[j], f[(j + 1) % 4], g[(j + 1) % 4], g[j]))
        S.append(finish(bm, 'arch', col, M=M, **k))
