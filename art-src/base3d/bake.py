"""Bakes the light of the Blender corner into the models, for a browser that then needs no lamps and no shadows.
Called by corner.py when BAKE=<folder> is set. Everything small (stones, leaves, planks) keeps its light in the colours
of its corners; the three Tripo buildings keep theirs in a 1024 px texture. Writes scene-data.json, scene.json, <name>.webp."""
import bpy, os, json, math, time, gzip, base64
import numpy as np
from mathutils import Vector
from PIL import Image

MOVING = ('film', 'barge')


def fetch(col, prop, width, kind=np.float32):
    a = np.empty(len(col) * width, kind); col.foreach_get(prop, a); return a.reshape(-1, width) if width > 1 else a


def solid(objs, name, to_cam, cull=-.3, flip=('l1', 'l2', 'l3', 'l4', 'l5', 'lilac', 'tuft')):
    """one mesh out of many, modifiers and places applied; faces that the camera can never see are left out"""
    dg = bpy.context.evaluated_depsgraph_get(); V, F, L, M, mats, base = [], [], [], [], [], 0
    for o in objs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); mw = np.array(o.matrix_world)
        if not len(me.loop_triangles): e.to_mesh_clear(); continue
        v = fetch(me.vertices, 'co', 3) @ mw[:3, :3].T + mw[:3, 3]; t = fetch(me.loop_triangles, 'vertices', 3, np.int32); mi = fetch(me.loop_triangles, 'material_index', 1, np.int32)
        if np.linalg.det(mw[:3, :3]) < 0: t = t[:, ::-1]
        slots = [s.material for s in o.material_slots] or [None]; ids = []
        for m in slots:
            if m not in mats: mats.append(m)
            ids.append(mats.index(m))
        n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); ln = np.linalg.norm(n, axis=1); n /= np.maximum(ln, 1e-9)[:, None]; away = n @ to_cam
        g = np.array(ids)[np.clip(mi, 0, len(ids) - 1)]; sheet = np.array([bool(m) and m.name.lower().split('.')[0] in flip for m in mats])[g]
        t = np.where((sheet & (away < 0))[:, None], t[:, ::-1], t); keep = (v[t[:, 0], 2] > -30) & (ln > 1e-8) & (sheet | (away > cull))
        F.append(t[keep] + base); M.append(g[keep]); V.append(v); base += len(v); e.to_mesh_clear()
    V, F, M = np.concatenate(V), np.concatenate(F), np.concatenate(M); used, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); V = V[used]
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist())
    for m in mats: me.materials.append(m)
    me.polygons.foreach_set('material_index', M.astype(np.int32)); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); cnt = np.bincount(M); print('solid', name, len(F), sorted([(int(c), mats[i].name) for i, c in enumerate(cnt) if mats[i]], reverse=True)[:9]); return o


def view(lin, S, tmp):
    """scene light -> the very colours of the rendered picture (AgX), as bytes"""
    n = len(lin); w = 1024; h = -(-n // w); px = np.ones((w * h, 4), np.float32); px[:n, :3] = lin[:, :3]
    im = bpy.data.images.new('v', w, h, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; im.pixels.foreach_set(px.ravel()); im.update()
    S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGB'; im.save_render(tmp, scene=S); bpy.data.images.remove(im)
    return np.asarray(Image.open(tmp).convert('RGB'))[::-1].reshape(-1, 3)[:n]


def split(X, mi, may, longest=.8):
    """halves the long faces, so that light and shade have points to lie on"""
    big = np.zeros(len(X), bool)
    for _ in range(12):
        e = np.linalg.norm(X - np.roll(X, -1, 1), axis=2); k = e.argmax(1); do = may & (e.max(1) > longest)
        if not do.any(): break
        i = np.arange(len(X))[do]; k = k[do]; a, b, c = X[i, k], X[i, (k + 1) % 3], X[i, (k + 2) % 3]; m = (a + b) / 2; big[do] = True
        X = np.concatenate([X[~do], np.stack([a, m, c], 1), np.stack([m, b, c], 1)]); mi, may, big = (np.concatenate([q[~do], q[do], q[do]]) for q in (mi, may, big))
    return X, mi, big


def only(o):
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o


def run(S, cam, out, houses):
    os.makedirs(out, exist_ok=True); t0 = time.time(); to_cam = np.array(cam.matrix_world.to_3x3() @ Vector((0, 0, 1))); tmp = os.path.join(out, 'tmp.png')
    S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.use_denoising = False; bpy.context.view_layer.update()
    tree = lambda e: [e] + [q for c in e.children for q in tree(c)]
    house = {n: [q for q in tree(h) if q.type == 'MESH'] for n, h in houses.items()}; taken = {q for v in house.values() for q in v}
    haze = [o for o in S.objects if o.type == 'MESH' and any(s.material and s.material.name.startswith('haze') for s in o.material_slots)]
    boats = [e for e in S.objects if e.type == 'EMPTY' and e.name.startswith('sail')]; groups = {}
    for i, e in enumerate(boats): groups['barge%d' % i] = [q for q in tree(e) if q.type == 'MESH' and q not in haze]; groups['haze%d' % i] = [q for q in tree(e) if q in haze]
    covers = [e for e in S.objects if e.type == 'EMPTY' and e.name.startswith('cover')]      # what lies on the wild land: every heap goes by itself
    news = [e for e in S.objects if e.type == 'EMPTY' and e.name.startswith('new')]; covers += news + [e for e in S.objects if e.type == 'EMPTY' and e.name.startswith('spin')]; yards = {e.name: [float(q) for q in e['yard']] for e in news}      # buildings that rise later are lit on a pad of their own, far off
    for e in covers: groups[e.name] = [q for q in tree(e) if q.type == 'MESH']
    groups['film'] = [o for o in S.objects if o.name.startswith('film')]; taken |= {q for v in groups.values() for q in v}
    groups['town'] = [o for o in S.objects if o.type == 'MESH' and not o.name.startswith('pad') and o not in taken and not o.hide_render]
    old = [o for v in groups.values() for o in v]; pivot = {'barge%d' % i: list(e.matrix_world.translation) for i, e in enumerate(boats)}; pivot.update({'haze%d' % i: pivot['barge%d' % i] for i in range(len(boats))}); pivot.update({e.name: list(e.matrix_world.translation) for e in covers}); pivot['film'] = list(groups['film'][0].matrix_world.translation)
    film = groups['film'][0]; fc = fetch(film.data.color_attributes['c'].data, 'color', 4)[:, :3] * 1.6
    made = {n: solid(v, 'k-' + n, to_cam) for n, v in groups.items() if v and n != 'film'}
    for o in old:
        if o is not film: bpy.data.objects.remove(o)
    blob, index = bytearray(), {}

    def put(a):
        while len(blob) % 4: blob.append(0)
        i = len(blob); blob.extend(a.tobytes()); return [i, int(a.size)]

    def pack(a, bits):      # differences to the row before, low and high bytes apart: gzip then halves it
        a = a.astype(np.int64); d = np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), np.int64)); d = ((d << 1) ^ (d >> 63)) if bits == 32 else d % 65536
        d = d.astype(np.uint32 if bits == 32 else np.uint16).T.copy(); return d.view(np.uint8).reshape(d.shape[0], -1, bits // 8).transpose(0, 2, 1).copy()

    def store(n, P, C, T, UV=None):      # equal corners become one
        c0 = np.array(pivot.get(n, [0, 0, 0]), np.float32); P = P - c0; lo, hi = P.min(0), P.max(0); q = np.round((P - lo) / np.maximum(hi - lo, 1e-6) * 65535).astype(np.uint16)
        key = np.concatenate([q, (C >> 2).astype(np.uint16) if UV is None else np.round(UV * 65535).astype(np.uint16)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); first = first[order]; T = rank[inv.ravel()][T]
        e = dict(at=[float(x) for x in c0], lo=lo.tolist(), size=(hi - lo).tolist(), n=len(first), pos=put(pack(q[first], 16)), idx=put(pack(T.reshape(-1, 1), 32)), tris=len(T))
        if UV is None: e['col'] = put((C[first] & 252).T.copy())
        else: e['uv'] = put(pack(key[first][:, 3:], 16))
        index[n] = e; print('store', n, 'verts', len(first), 'tris', len(T), round(time.time() - t0))

    S.render.bake.use_pass_direct = S.render.bake.use_pass_indirect = True; S.cycles.max_bounces = 4
    # the buildings: fewer triangles, the light of this very place painted over their own texture
    for n, objs in house.items():
        big = max(objs, key=lambda o: len(o.data.polygons)); rest = [o for o in objs if o is not big]; S.cycles.samples = 32
        d = big.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, 36000 / len(big.data.polygons)); only(big); bpy.ops.object.modifier_apply(modifier='d')
        im = bpy.data.images.new('b-' + n, 1024, 1024, float_buffer=True)      # its colour space stays as made: setting it throws the baked pixels away
        for s in big.material_slots: nt = s.material.node_tree; k = nt.nodes.new('ShaderNodeTexImage'); k.image = im; [setattr(q, 'select', False) for q in nt.nodes]; k.select = True; nt.nodes.active = k
        bpy.ops.object.bake(type='COMBINED', target='IMAGE_TEXTURES', margin=6); px = np.empty(1024 * 1024 * 4, np.float32); im.pixels.foreach_get(px); print('bake', n, float(px.max()), float(px.mean()), [s.material.name for s in big.material_slots]); c = view(px.reshape(-1, 4), S, tmp).reshape(1024, 1024, 3)[::-1]
        Image.fromarray(c).save(os.path.join(out, n + '.webp'), quality=86, method=5); me = big.data; me.calc_loop_triangles(); mw = np.array(big.matrix_world); v = fetch(me.vertices, 'co', 3) @ mw[:3, :3].T + mw[:3, 3]
        t = fetch(me.loop_triangles, 'vertices', 3, np.int32); lp = fetch(me.loop_triangles, 'loops', 3, np.int32); uv = fetch(me.uv_layers.active.data, 'uv', 2)
        if np.linalg.det(mw[:3, :3]) < 0: t, lp = t[:, ::-1], lp[:, ::-1]
        nn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); keep = nn @ to_cam > -.35 * np.linalg.norm(nn, axis=1); t, lp = t[keep], lp[keep]
        store(n, v[t.ravel()], None, np.arange(t.size).reshape(-1, 3), np.clip(uv[lp.ravel()], 0, 1))
        if rest: made['yard-' + n] = solid(rest, 'k-yard-' + n, to_cam); [bpy.data.objects.remove(o) for o in rest]
    S.cycles.samples = int(os.environ.get('BSPP', 48))
    for n, o in made.items():
        me = o.data; me.calc_loop_triangles(); v = fetch(me.vertices, 'co', 3); t = fetch(me.loop_triangles, 'vertices', 3, np.int32); mi = fetch(me.loop_triangles, 'material_index', 1, np.int32); names = [m.name.split('.')[0] if m else '' for m in me.materials]
        if n.startswith('haze'): col = np.full((t.size, 3), 255, np.uint8); X = v[t]
        else:
            soft = np.array([m in ('grass', 'yard', 'rock') for m in names])[mi]; X, mi, big = split(v[t], mi, np.array([m not in ('grass', 'rock') for m in names])[mi]); soft = np.array([m in ('grass', 'yard', 'rock') for m in names])[mi]
            # the light is read inside a face, a little above it: its corners often sit under a neighbour and would come out black
            N = np.cross(X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; mid = X.mean(1, keepdims=True); Y = mid + (X - mid) * np.where(soft & ~big, .9, .62)[:, None, None] + N[:, None] * .006
            b = bpy.data.meshes.new('bk'); b.from_pydata(Y.reshape(-1, 3).tolist(), [], np.arange(len(Y) * 3).reshape(-1, 3).tolist()); [b.materials.append(m) for m in me.materials]; b.polygons.foreach_set('material_index', mi.astype(np.int32)); b.update(); q = bpy.data.objects.new('bk', b); S.collection.objects.link(q)
            a = b.color_attributes.new('bk', 'FLOAT_COLOR', 'CORNER'); b.color_attributes.active_color = a; only(q); bpy.ops.object.bake(type='COMBINED', target='VERTEX_COLORS'); f = fetch(a.data, 'color', 4)[:, :3].reshape(-1, 3, 3).copy(); bpy.data.objects.remove(q)
            f = np.where((soft | big)[:, None, None], f, f * .45 + f.mean(1, keepdims=True) * .55)      # evens out the noise inside a small face
            key = np.concatenate([np.round(X * 500).reshape(-1, 3), np.repeat(np.where(soft[:, None], 0, np.round(N * 8)), 3, 0), np.repeat(mi, 3)[:, None]], 1).astype(np.int32); _, ids = np.unique(key, axis=0, return_inverse=True); ids = ids.ravel(); cnt = np.bincount(ids)      # one colour a point on one plane: no patches
            col = view(np.stack([np.bincount(ids, f[:, :, c].ravel()) / cnt for c in range(3)], 1)[ids].astype(np.float32), S, tmp)
        print('mean', n, col.mean(0).round()); store(n, X.reshape(-1, 3), col, np.arange(len(X) * 3).reshape(-1, 3))
    me = film.data; me.calc_loop_triangles(); mw = np.array(film.matrix_world); v = fetch(me.vertices, 'co', 3) @ mw[:3, :3].T + mw[:3, 3]; t = fetch(me.loop_triangles, 'vertices', 3, np.int32); store('film', v[t.ravel()], view(fc[t.ravel()], S, tmp), np.arange(t.size).reshape(-1, 3))
    for n, at in yards.items(): index[n]['at'] = at
    json.dump(dict(parts=index, cam=list(cam.matrix_world.translation), fov=math.degrees(cam.data.angle)), open(os.path.join(out, 'scene.json'), 'w')); json.dump(base64.b64encode(gzip.compress(bytes(blob), 9)).decode(), open(os.path.join(out, 'scene-data.json'), 'w'))      # as text: the page viewer refuses .bin; os.remove(tmp); print('bin', len(blob), 'all tris', sum(e['tris'] for e in index.values()), round(time.time() - t0))
