# Per-weapon bake for the runtime kit materials (src/weapons3d.ts): the GLB keeps no textures of its own (the game swaps
# its materials for the tier's), so what must survive the swap lives in the mesh:
#   TEXCOORD_0  box-projected from the weapon frame, (coord + 3) / 6 -> 0..1 (the kit's tiling wear maps repeat over it)
#   COLOR_0     R = ambient occlusion (ray-cast over the whole weapon), G = edge wear (the thin bevel faces on convex
#               edges, chipped at random), B unused
import math, random
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

AO_RAYS, AO_DIST = 40, 0.22
UV_HALF = 3.0


def _dirs(n):
    """Cosine-weighted hemisphere directions around +Z (a fixed Fibonacci set: the bake is deterministic)."""
    out, g = [], math.pi * (3 - math.sqrt(5))
    for i in range(n):
        u = (i + 0.5) / n
        r, a = math.sqrt(u), i * g
        out.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(max(0.0, 1 - u)))))
    return out


def bake(objs, skip=()):
    objs = [o for o in objs if o and o.type == 'MESH']
    verts, polys = [], []
    for o in objs:
        base = len(verts)
        mw = o.matrix_world
        verts += [mw @ v.co for v in o.data.vertices]
        polys += [[base + i for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(verts, polys)
    D = _dirs(AO_RAYS)
    rnd = random.Random(17)
    for o in objs:
        if o in skip:
            continue
        me, mw = o.data, o.matrix_world
        nm = mw.to_3x3().inverted().transposed()
        # ---- AO per vertex
        ao = []
        for v in me.vertices:
            p, n = mw @ v.co, (nm @ v.normal).normalized()
            t = n.orthogonal().normalized()
            b = n.cross(t)
            occ = 0.0
            for d in D:
                w = t * d.x + b * d.y + n * d.z
                hit = tree.ray_cast(p + n * 0.003, w, AO_DIST)
                if hit[0] is not None:
                    occ += 1 - hit[3] / AO_DIST
            ao.append(max(0.2, 1 - 1.5 * occ / len(D)))
        # ---- edge wear per face, UV per corner
        bm = bmesh.new()
        bm.from_mesh(me)
        bm.faces.ensure_lookup_table()
        wear = []
        for f in bm.faces:
            ls = [e.calc_length() for e in f.edges]
            short, long_ = min(ls), max(ls)
            convex = any(e.is_convex and len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(7) for e in f.edges)
            w = 0.0
            if convex and short < 0.02 and short < 0.35 * long_:
                w = 0.55 + 0.45 * rnd.random()
                if rnd.random() < 0.18:
                    w *= 0.3  # a chip where the paint held
            wear.append(w)
        bm.free()
        if not me.uv_layers:
            me.uv_layers.new(name='UVMap')
        uv = me.uv_layers.active.data
        col = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        me.color_attributes.active_color = col
        for pi, poly in enumerate(me.polygons):
            fn = nm @ poly.normal
            ax = max(range(3), key=lambda k: abs(fn[k]))
            a, c = [(1, 2), (0, 2), (0, 1)][ax]
            for li in poly.loop_indices:
                co = mw @ me.vertices[me.loops[li].vertex_index].co
                uv[li].uv = ((co[a] + UV_HALF) / (2 * UV_HALF), (co[c] + UV_HALF) / (2 * UV_HALF))
                col.data[li].color = (ao[me.loops[li].vertex_index], wear[pi], 0.0, 1.0)
