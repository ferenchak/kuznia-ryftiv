# three gates instead of one three times: the iron of the thorn land, the bones of the dead cathedral, the black rock that grows through the third.  python3 gates8.py corner6.py corner8.py
import sys
s = open(sys.argv[1]).read()
def R(a, b):
    global s; assert s.count(a) == 1, (s.count(a), a[:60]); s = s.replace(a, b)
R("        e = bpy.data.objects.new('cover%dg' % i, None); S.collection.objects.link(e); e.location = (gx, gy, gz)", """        if i:      # the other two have shapes of their own; the dice go on as before, so the rest of the island does not move
            dice = random.getstate(); [bpy.data.objects.remove(q_) for q_ in dict.fromkeys(g)]; random.seed(40 + i); g = (bone_gate, rock_gate)[i - 1](); random.setstate(dice)
        e = bpy.data.objects.new('cover%dg' % i, None); S.collection.objects.link(e); e.location = (gx, gy, gz)""")
R("def heaps():\n", '''def tusk(P, r0, m, n=10, flat=1, tip=.02):      # a horn, a rib, a tooth: round, smooth, thin at the end, along a line of points
    L = [Vector(p) for p in P]; Q = []
    for a, b, c, d in zip([L[0]] + L, L, L[1:], L[2:] + [L[-1]]):
        for k in range(5): t = k / 5; Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    Q.append(L[-1]); v = []; u = (Q[1] - Q[0]).orthogonal().normalized()
    for i, p in enumerate(Q):
        d = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); u = (u - d * u.dot(d)).normalized(); w = d.cross(u); t = i / (len(Q) - 1); r = (r0 * (1 - t) ** .75 + tip) * (1 + .05 * math.sin(i * 2.6)); v += [tuple(p + (u * math.cos(k / n * 6.2832) + w * math.sin(k / n * 6.2832) * flat) * r) for k in range(n)]
    o = join('tusk', v, [(q * n + k, q * n + (k + 1) % n, (q + 1) * n + (k + 1) % n, (q + 1) * n + k) for q in range(len(Q) - 1) for k in range(n)], m); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def lump3(c, s, m, k=0, rough=.10):      # a worn rounded mass
    bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=16, radius=1); o = bpy.context.object
    for v in o.data.vertices: p = v.co.copy(); v.co = Vector((p.x * s[0], p.y * s[1], p.z * s[2])) * (1 + rough * noise.noise(p * 2.2 + Vector((k, 0, 0)))) + Vector(c)
    o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def skull(x, y, z, k, B, V, G=None):      # long and narrow like a dragon's, seen from above and in front: brow ridges, deep sockets, a nose ridge, broken teeth
    at = lambda a, b, c: (x + a * k, y + b * k, z + c * k)
    g = [lump3(at(0, .25, .28), (.62 * k, .62 * k, .46 * k), B, 2, .14), lump3(at(0, -.42, -.05), (.40 * k, .62 * k, .30 * k), B, 9, .16), lump3(at(0, -1.02, -.34), (.27 * k, .40 * k, .21 * k), B, 6, .16), tusk([at(0, .3, .74), at(0, -.3, .40), at(0, -.85, .04), at(0, -1.3, -.22)], .10 * k, B, 8)]
    for s_ in (-1, 1):
        g += [lump3(at(s_ * .33, -.14, .18), (.20 * k, .22 * k, .15 * k), V, 3, 0), tusk([at(s_ * .10, -.42, .34), at(s_ * .34, -.28, .46), at(s_ * .62, .06, .38)], .10 * k, B, 8), tusk([at(s_ * .58, .15, .1), at(s_ * .56, -.3, -.12), at(s_ * .34, -.8, -.28)], .09 * k, B, 8), lump3(at(s_ * .11, -1.3, -.26), (.055 * k, .08 * k, .05 * k), V, 1, 0)]
        if G: g.append(lump3(at(s_ * .32, -.27, .24), (.085 * k, .085 * k, .07 * k), G, 4, 0))
        g += [tusk([at(s_ * (.13 + .07 * q), -1.28 + .2 * q, -.42), at(s_ * (.15 + .08 * q), -1.36 + .2 * q, -.62), at(s_ * (.14 + .08 * q), -1.32 + .2 * q, -(.92 if q in (0, 3) else .76))], .05 * k, B, 7) for q in range(5)]
    return g
def bone_gate():      # the skull of something huge hangs in the arch, its ribs are the bars; pale fire
    B, G, GD = mat('bone', (.25, .19, .115), rough=.8, bump=1, scale=7, col2=(.56, .47, .33)), mat('ghost', (.10, .9, .16), emit=1.3), mat('ghostdim', (.08, .7, .14), emit=.35); K = mat('ragb', (.016, .020, .018), rough=.95, bump=1, scale=3, col2=(.05, .055, .05)); V = mat('hollow', (.006, .007, .006))
    g = [block((0, -.55, 1.6), (2.7, .1, 3.3), BLACKST), block((0, -.62, 1.3), (2.2, .04, 2.0), GD, 0), tusk([(0, -1.0, 3.3), (0, -1.5, 2.3), (0, -1.45, 1.1), (0, -1.3, 0)], .17, B, 9, 1, .1)]
    for sx in (-1, 1):
        for k in range(6): z = .15 + k * .42; g.append(tusk([(sx * .05, -1.42, z + .5), (sx * .62, -1.85, z + .55), (sx * 1.15, -1.72, z + .25), (sx * (1.38 - .05 * (k % 2)), -1.15, z - .18)], .105 - .006 * abs(k - 3), B, 8, 1, .035))
        g += [tusk([(sx * .55, -1.15, 4.3), (sx * 1.25, -1.3, 4.5), (sx * 1.75, -1.55, 5.1), (sx * 1.72, -1.75, 6.0), (sx * 1.3, -1.7, 6.9)], .30, B, 12), tusk([(sx * .6, -1.3, 4.0), (sx * 1.2, -1.75, 3.75), (sx * 1.45, -2.2, 3.2), (sx * 1.3, -2.4, 2.6)], .17, B, 10)]
        X = sx * 2.45; g += [limb((X - .72, -1.4, 4.05), (X + .72, -1.4, 4.05), .07, .07, B), block((X, -1.37, 2.88), (1.16, .05, 2.24), K)] + [block((X + k * .3, -1.37, 1.9 - .24 * ((k * 2 + 1) % 3)), (.26, .04, 1.1 - .48 * ((k * 2 + 1) % 3)), K) for k in (-1.5, -.5, .5, 1.5)]
        g += skull(X, -1.42, 3.15, .42, B, V) + [tusk([(X + d * .12, -1.5, 3.3), (X + d * .42, -1.55, 3.45), (X + d * .5, -1.6, 3.85)], .07, B, 7) for d in (-1, 1)]
        g += [tube(X, -.2, 5.0, 5.35, .5, IRON)] + [tusk([(X + .5 * math.cos(a), -.2 + .5 * math.sin(a), 5.1), (X + .70 * math.cos(a), -.2 + .70 * math.sin(a), 5.6), (X + .46 * math.cos(a), -.2 + .46 * math.sin(a), 6.2)], .095, B, 8) for a in [q * .8976 + .3 for q in range(7)]]
        g += [shard((X + .15 * math.cos(k * 2.1), -.2 + .15 * math.sin(k * 2.1), 5.3), 1.1 - .25 * (k % 2), .17, G, (.18 * math.sin(k * 2.1), .18 * math.cos(k * 2.1), k)) for k in range(4)]
    return g + skull(0, -1.35, 4.0, 1.25, B, V, G)
def fang(x, y, z, h, r, lx, ly, m, k):      # a tooth of the mountain: broken, grooved, its point leaning
    o = peak(0, 0, 0, r, h, m, k); d = o.data; c = Vector((x, y, z)); M = __import__('mathutils').Euler((lx, ly, 0)).to_matrix()
    for v in d.vertices: v.co = M @ v.co + c
    return o
def rock_gate():      # the black rock of the land behind has burst through the doorway and out of the towers; violet light deep in the cracks
    N, V = mat('black', (.014, .013, .02), rough=.6, bump=1, scale=4, col2=(.085, .078, .11)), mat('void', (.30, .05, 1), emit=1.5); g = [block((0, -.55, 1.6), (2.7, .1, 3.3), BLACKST), block((0, -.9, .9), (2.4, .5, 1.7), mat('voiddim', (.28, .05, .9), emit=1.1), 0)]
    for k, (x, y, h, r, ly, lx) in enumerate(((-1.5, -1.1, 2.7, .62, -.62, .42), (-1.0, -.9, 4.2, .72, -.34, .22), (-.38, -.95, 5.4, .80, -.14, .16), (.32, -.95, 6.2, .86, .07, .14), (.92, -.95, 4.8, .74, .26, .20), (1.4, -1.1, 3.3, .62, .50, .34), (-.15, -1.5, 2.3, .6, -.1, .62), (.75, -1.5, 2.0, .55, .32, .66), (-.95, -1.5, 1.9, .55, -.40, .66))): g.append(fang(x, y, 0, h, r, lx, ly, N, k))
    crack = lambda a, b, r=.06: [limb(u, v, r * (1 - q * .2), r * (1 - (q + 1) * .2), V) for q, (u, v) in enumerate(zip(L_, L_[1:]))] if [L_ := [tuple(a[i] + (b[i] - a[i]) * t + random.uniform(-.09, .09) * (i != 1) for i in range(3)) for t in (0, .25, .5, .75, 1)]] else []
    for a, b in (((-.72, -1.72, .5), (-.95, -2.0, 2.5)), ((.02, -1.75, 1.5), (-.16, -1.95, 3.9)), ((.60, -1.75, .9), (.82, -1.98, 3.4)), ((1.15, -1.72, .5), (1.65, -2.05, 2.1))): g += crack(a, b)
    for sx in (-1, 1):
        X = sx * 2.45; g.append(block((X, -1.37, 2.88), (1.1, .05, 2.2), BLACKST))
        for k, (dx, dy, h, r) in enumerate(((.05, .25, 3.6, .58), (-.45, .0, 2.3, .46), (.45, .05, 2.7, .46), (.1, -.5, 1.6, .42))): g.append(fang(X + dx, -.2 + dy, 4.8, h, r, -dy * .45, dx * .55, N, k + 11 + sx))
        g += crack((X - .2, -.72, 5.15), (X - .3, -.66, 6.7), .09) + crack((X + .25, -.72, 5.1), (X + .36, -.62, 6.4), .09) + [shard((X, -.75, 4.95), .8, .2, V, (.3, 0, 0))]
        for k, (z, h, d) in enumerate(((.1, 2.5, 0), (1.5, 2.2, -.35), (1.3, 2.6, .35), (2.7, 1.9, 0))): g.append(fang(X + d, -1.0, z, h, .5, .36, d * .5 + sx * .1, N, k + 30 + sx))
        g += crack((X - .08, -1.75, 1.2), (X + .1 * sx, -2.1, 3.6), .055)
    return g
def heaps():
''')
R("light_(x, y - 2.9, z + 2.9, 150, (1, .10, .03))", "light_(x, y - 2.9, z + 2.9, *((150, (1, .10, .03)), (70, (.16, 1, .28)), (110, (.34, .12, 1)))[WILD.index(w)])")
R("S.render.filepath = OUT", "S.render.filepath = OUT\nif os.environ.get('CROP'): c_ = [float(q) for q in os.environ['CROP'].split(',')]; S.render.use_border = S.render.use_crop_to_border = True; S.render.border_min_x, S.render.border_min_y, S.render.border_max_x, S.render.border_max_y = c_")
open(sys.argv[2], 'w').write(s)
