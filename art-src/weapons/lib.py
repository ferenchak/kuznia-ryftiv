# Riftforge weapon kit: small mesh builders for bpy (Blender 5.x), all authored in GAME coordinates
# (one unit = one arm length, grip at the origin, +Z forward toward the target, +Y up) and converted to
# Blender's Z-up frame on creation (game (x, y, z) -> Blender (x, -z, y)), so the glTF export with +Y up
# gives back exactly the game frame. Run through build.py.
import bpy, bmesh, math
from mathutils import Vector, Matrix

G2B = Matrix.Rotation(math.radians(90), 4, 'X')  # game -> Blender
PI = math.pi
PARTS = []      # objects of the weapon being built
MAT = {}


def srgb(h):
    """'#rrggbb' -> linear RGBA for Principled BSDF."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def material(name, color, metallic, rough, emit=None, strength=0.0, alpha=1.0, transmission=0.0):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = srgb(emit)
        b.inputs['Emission Strength'].default_value = strength
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
    if transmission:
        b.inputs['Transmission Weight'].default_value = transmission
    MAT[name] = m
    return m


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MAT.clear()
    PARTS.clear()
    material('metal', '#3a4252', 0.7, 0.45)
    material('brass', '#c99a4b', 0.9, 0.35)
    material('leather', '#33271f', 0.0, 0.78)
    material('rune', '#3fe6ff', 0.1, 0.35, emit='#3fe6ff', strength=2.0)
    material('steel', '#d8e0ea', 0.85, 0.26)
    material('glass', '#d8f4ff', 0.0, 0.05, alpha=0.3)
    material('string', '#eaf4ff', 0.0, 0.6)


def new_part():
    PARTS.clear()


def mk(name, bm, mat, M=None, bev=0.008, seg=2, ang=32, wn=True):
    """Finish a bmesh built in game coords: place it by M (game frame), convert to Blender, add bevel + weighted normals."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.transform(G2B @ (M or Matrix()))
    me.materials.append(MAT[mat])
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if bev > 0:
        m = ob.modifiers.new('bev', 'BEVEL')
        m.width = bev
        m.segments = seg
        m.limit_method = 'ANGLE'
        m.angle_limit = math.radians(ang)
        m.miter_outer = 'MITER_ARC'
        m.use_clamp_overlap = True
    if wn:
        w = ob.modifiers.new('wn', 'WEIGHTED_NORMAL')
        w.keep_sharp = True
        w.weight = 50
    PARTS.append(ob)
    return ob


def T(x=0, y=0, z=0):
    return Matrix.Translation((x, y, z))


def R(axis, deg):
    return Matrix.Rotation(math.radians(deg), 4, axis)


def S(x, y=None, z=None):
    y = x if y is None else y
    z = x if z is None else z
    return Matrix.Diagonal((x, y, z, 1))


# ---------------------------------------------------------------- builders (return bmesh in game coords)

def _ring_faces(bm, rings, closed=False):
    pairs = list(zip(rings, rings[1:]))
    if closed:
        pairs.append((rings[-1], rings[0]))
    for A, B in pairs:
        if len(A) == 1 and len(B) == 1:
            continue
        if len(A) == 1:
            n = len(B)
            for i in range(n):
                bm.faces.new((A[0], B[i], B[(i + 1) % n]))
        elif len(B) == 1:
            n = len(A)
            for i in range(n):
                bm.faces.new((A[i], A[(i + 1) % n], B[0]))
        else:
            n = len(A)
            for i in range(n):
                bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))


def lathe(pts, seg=16, axis='z', phase=0.0, cap=True, closed=False, twist=0.0):
    """Surface of revolution. pts = [(radius, t)] along the axis ('z' or 'y'). Rings with r=0 become a pole.
    twist: z offset per full turn (spiral), used by wrap()."""
    bm = bmesh.new()
    rings = []
    for r, t in pts:
        if r < 1e-7:
            rings.append([bm.verts.new((0, t, 0) if axis == 'y' else (0, 0, t))])
            continue
        ring = []
        for i in range(seg):
            a = phase + 2 * PI * i / seg
            c, s = math.cos(a) * r, math.sin(a) * r
            tt = t + twist * i / seg
            ring.append(bm.verts.new((c, tt, s) if axis == 'y' else (c, s, tt)))
        rings.append(ring)
    _ring_faces(bm, rings, closed)
    if cap and not closed:
        for ring in (rings[0], rings[-1]):
            if len(ring) > 2:
                bm.faces.new(ring)
    return bm


def torus(R_, r, seg=24, sides=8, axis='z'):
    pts = [(R_ + r * math.cos(2 * PI * i / sides), r * math.sin(2 * PI * i / sides)) for i in range(sides)]
    return lathe(pts, seg, axis, closed=True)


def band(r, z0, z1, groove=True, seg=16, axis='z', lip=0.006, phase=0.0):
    """Brass band with rounded lips and an engraved groove round its middle."""
    h = z1 - z0
    m = (z0 + z1) / 2
    if groove:
        g = min(0.008, h * 0.14)
        pts = [(r - lip * 2, z0), (r, z0 + lip), (r, m - g * 1.6), (r - 0.007, m - g * 0.5), (r - 0.007, m + g * 0.5), (r, m + g * 1.6), (r, z1 - lip), (r - lip * 2, z1)]
    else:
        pts = [(r - lip * 2, z0), (r, z0 + lip), (r, z1 - lip), (r - lip * 2, z1)]
    return lathe(pts, seg, axis, phase=phase)


def wrap(r, z0, z1, pitch=0.045, depth=0.008, seg=12, per=4):
    """Leather wrap: a spiral of ridges round an axis (Z). per = profile points per turn of the strap."""
    bm = bmesh.new()
    n_turn = max(1, int(round((z1 - z0) / pitch)) - 1)
    pe = (z1 - z0) / (n_turn + 1)
    rows = n_turn * per + 1
    cols = seg
    grid = []
    for j in range(rows):
        row = []
        ph = (j / per) % 1.0
        rr = r - depth * (0.5 - 0.5 * math.cos(2 * PI * ph))
        for i in range(cols):
            a = 2 * PI * i / cols
            z = z0 + pe * (j / per + i / cols)
            row.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, z)))
        grid.append(row)
    for j in range(rows - 1):
        for i in range(cols - 1):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    # seam: column cols-1 of row j joins column 0 of row j+per (one turn higher)
    for j in range(rows - 1 - per):
        bm.faces.new((grid[j][cols - 1], grid[j + per][0], grid[j + per + 1][0], grid[j + 1][cols - 1]))
    return bm


def prof(pts, w, plane='side'):
    """Polygon extruded to thickness w. plane 'side': pts are (z, y), extruded across X.
    plane 'top': pts are (z, x), extruded along Y."""
    bm = bmesh.new()
    if plane == 'side':
        vs = [bm.verts.new((-w / 2, y, z)) for z, y in pts]
        vec = (w, 0, 0)
    else:
        vs = [bm.verts.new((x, -w / 2, z)) for z, x in pts]
        vec = (0, w, 0)
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, verts=[e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)], vec=vec)
    return bm


def box(sx, sy, sz):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts[:])
    return bm


def _catmull(pts, n):
    P = [Vector(p) for p in pts]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    segs = len(P) - 3
    for k in range(n + 1):
        u = k / n * segs
        i = min(int(u), segs - 1)
        t = u - i
        p0, p1, p2, p3 = P[i], P[i + 1], P[i + 2], P[i + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return out


def tube(pts, r0, r1, n=24, sides=8, rx=None, side_axis=None, cap=True, smooth_pts=True):
    """Tube along a Catmull-Rom curve through pts, radius r0 -> r1. With side_axis (a fixed vector, e.g. X for a curve
    in the YZ plane) the cross-section is an ellipse: rx(t) along side_axis, r(t) across."""
    C = _catmull(pts, n) if smooth_pts else [Vector(p) for p in pts]
    n = len(C) - 1
    bm = bmesh.new()
    rings = []
    prevN = None
    for k, c in enumerate(C):
        t = (C[min(k + 1, n)] - C[max(k - 1, 0)]).normalized()
        if side_axis is not None:
            X = Vector(side_axis).normalized()
            N = X.cross(t).normalized()
        else:
            if prevN is None:
                a = Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))
                N = t.cross(a).normalized()
            else:
                N = (prevN - t * prevN.dot(t)).normalized()
            prevN = N
            X = N.cross(t).normalized()
        f = k / n
        r = r0 + (r1 - r0) * f
        rxx = (rx[0] + (rx[1] - rx[0]) * f) if rx else r
        ring = [bm.verts.new(c + X * (math.cos(2 * PI * i / sides) * rxx) + N * (math.sin(2 * PI * i / sides) * r)) for i in range(sides)]
        rings.append(ring)
    _ring_faces(bm, rings)
    if cap:
        for ring in (rings[0], rings[-1]):
            bm.faces.new(ring)
    return bm


def seg_box(p, q, w, h, n):
    """Box from p to q (game coords) with width w and thickness h along normal n (for rune traces)."""
    p, q, n = Vector(p), Vector(q), Vector(n).normalized()
    d = q - p
    L = d.length
    z = d.normalized()
    y = n - z * n.dot(z)
    y.normalize()
    x = y.cross(z)
    M = Matrix((x, y, z)).transposed().to_4x4()
    M.translation = (p + q) / 2
    bm = box(w, h, L + w)
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts[:])
    return bm


def merge(dst, src, M=None):
    """Append bmesh src (transformed by M) into dst; frees src."""
    if M is not None:
        bmesh.ops.transform(src, matrix=M, verts=src.verts[:])
    me = bpy.data.meshes.new('_tmp')
    src.to_mesh(me)
    src.free()
    dst.from_mesh(me)
    bpy.data.meshes.remove(me)
    return dst


def trace(path, w, h, n, pad=0.0, pad_n=None):
    """Rune circuitry: a chain of thin boxes along path (game coords), proud of a surface with normal n,
    with round pads at the ends (pad = radius)."""
    bm = bmesh.new()
    for a, b in zip(path, path[1:]):
        merge(bm, seg_box(a, b, w, h, n))
    if pad:
        for p in (path[0], path[-1]):
            merge(bm, disc(p, pad, h * 1.2, n))
    return bm


def disc(c, r, h, n, seg=8):
    """A flat cylinder (pad, rivet) centred at c with axis n."""
    bm = lathe([(0, -h / 2), (r, -h / 2), (r, h / 2), (0, h / 2)], seg, 'z')
    n = Vector(n).normalized()
    q = Vector((0, 0, 1)).rotation_difference(n).to_matrix().to_4x4()
    q.translation = Vector(c)
    bmesh.ops.transform(bm, matrix=q, verts=bm.verts[:])
    return bm


def dome(c, r, h, n, seg=8, rings=3):
    pts = [(r * math.cos(a), h * math.sin(a)) for a in [i / rings * PI / 2 for i in range(rings + 1)]]
    pts[-1] = (0, h)
    bm = lathe([(0, 0)] + pts, seg, 'z')
    n = Vector(n).normalized()
    q = Vector((0, 0, 1)).rotation_difference(n).to_matrix().to_4x4()
    q.translation = Vector(c)
    bmesh.ops.transform(bm, matrix=q, verts=bm.verts[:])
    return bm


# ---------------------------------------------------------------- finishing

def apply_all():
    """Apply every modifier (bevel, weighted normals) so parts can be joined."""
    dg = bpy.context.evaluated_depsgraph_get()
    for ob in list(PARTS):
        ev = ob.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
        ob.modifiers.clear()
        old = ob.data
        ob.data = me
        bpy.data.meshes.remove(old)


def join(obs, name):
    obs = [o for o in obs if o]
    if not obs:
        return None
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    return ob


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)
