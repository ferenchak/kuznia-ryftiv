# three gates instead of one three times: the iron of the thorn land, the bones of the dead cathedral, the black rock that grows through the third.  python3 gates8.py corner6.py corner8.py
import sys
s = open(sys.argv[1]).read()
def R(a, b):
    global s; assert s.count(a) == 1, (s.count(a), a[:60]); s = s.replace(a, b)
R("        e = bpy.data.objects.new('cover%dg' % i, None); S.collection.objects.link(e); e.location = (gx, gy, gz)", """        if i:      # the other two have shapes of their own; the dice go on as before, so the rest of the island does not move
            dice = random.getstate(); [bpy.data.objects.remove(q_) for q_ in dict.fromkeys(g)]; random.seed(40 + i); g = (bone_gate, rock_gate)[i - 1](); random.setstate(dice)
        e = bpy.data.objects.new('cover%dg' % i, None); S.collection.objects.link(e); e.location = (gx, gy, gz)""")
R("def heaps():\n", '''def fire(name, a, b, e):      # embers: bright veins in a darker body, never one flat colour
    m = mat(name, a, rough=.6, emit=e, bump=.6, scale=5.5, col2=b); t = m.node_tree; q = t.nodes['Principled BSDF']; t.links.new(q.inputs['Base Color'].links[0].from_socket, q.inputs['Emission Color']); return m
def tusk(P, r0, m, n=10, flat=1, tip=.02):      # a horn, a rib, a tooth: round, smooth, thin at the end, along a line of points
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
    B, G, GD = mat('bone', (.25, .19, .115), rough=.8, bump=1, scale=7, col2=(.56, .47, .33)), fire('ghost', (.01, .10, .03), (.16, 1, .26), 1.5), mat('ghostdim', (.08, .7, .14), emit=.35); K = mat('ragb', (.016, .020, .018), rough=.95, bump=1, scale=3, col2=(.05, .055, .05)); V = mat('hollow', (.006, .007, .006))
    g = [block((0, -.55, 1.6), (2.7, .1, 3.3), BLACKST), block((0, -.62, 1.3), (2.2, .04, 2.0), GD, 0), tusk([(0, -1.0, 3.3), (0, -1.5, 2.3), (0, -1.45, 1.1), (0, -1.3, 0)], .17, B, 9, 1, .1)]
    for sx in (-1, 1):
        for k in range(6): z = .15 + k * .42; g.append(tusk([(sx * .05, -1.42, z + .5), (sx * .62, -1.85, z + .55), (sx * 1.15, -1.72, z + .25), (sx * (1.38 - .05 * (k % 2)), -1.15, z - .18)], .105 - .006 * abs(k - 3), B, 8, 1, .035))
        g += [tusk([(sx * .55, -1.15, 4.3), (sx * 1.25, -1.3, 4.5), (sx * 1.75, -1.55, 5.1), (sx * 1.72, -1.75, 6.0), (sx * 1.3, -1.7, 6.9)], .30, B, 12), tusk([(sx * .6, -1.3, 4.0), (sx * 1.2, -1.75, 3.75), (sx * 1.45, -2.2, 3.2), (sx * 1.3, -2.4, 2.6)], .17, B, 10)]
        X = sx * 2.45; g += [limb((X - .66, -1.5, 4.05), (X + .66, -1.5, 4.05), .07, .07, B), block((X, -1.45, 2.62), (1.04, .05, 2.76), K)] + [block((X + k * .27, -1.46, 1.75 - .24 * ((k * 2 + 1) % 3)), (.26, .04, 1.1 - .48 * ((k * 2 + 1) % 3)), K) for k in (-1.5, -.5, .5, 1.5)]
        g += skull(X, -1.52, 3.15, .42, B, V) + [tusk([(X + d * .12, -1.5, 3.3), (X + d * .42, -1.55, 3.45), (X + d * .5, -1.6, 3.85)], .07, B, 7) for d in (-1, 1)]
        g += [tube(X, -.2, 5.0, 5.35, .5, IRON)] + [tusk([(X + .5 * math.cos(a), -.2 + .5 * math.sin(a), 5.1), (X + .70 * math.cos(a), -.2 + .70 * math.sin(a), 5.6), (X + .46 * math.cos(a), -.2 + .46 * math.sin(a), 6.2)], .095, B, 8) for a in [q * .8976 + .3 for q in range(7)]]
        g += [shard((X + .15 * math.cos(k * 2.1), -.2 + .15 * math.sin(k * 2.1), 5.3), 1.1 - .25 * (k % 2), .17, G, (.18 * math.sin(k * 2.1), .18 * math.cos(k * 2.1), k)) for k in range(4)]
    return g + skull(0, -1.35, 4.0, 1.25, B, V, G)
def fang(x, y, z, h, r, lx, ly, m, k):      # a tooth of the mountain: broken, grooved, its point leaning
    o = peak(0, 0, 0, r, h, m, k); d = o.data; c = Vector((x, y, z)); M = __import__('mathutils').Euler((lx, ly, 0)).to_matrix()
    for v in d.vertices: v.co = M @ v.co + c
    return o
def rock_gate():      # the black rock of the land behind has burst through the doorway and out of the towers; violet light deep in the cracks
    N, V = mat('black', (.014, .013, .02), rough=.6, bump=1, scale=4, col2=(.085, .078, .11)), fire('void', (.10, .02, .40), (.42, .12, 1), 1.7); g = [block((0, -.55, 1.6), (2.7, .1, 3.3), BLACKST), block((0, -.9, .9), (2.4, .5, 1.7), mat('voiddim', (.28, .05, .9), emit=1.1), 0)]
    for k, (x, y, h, r, ly, lx) in enumerate(((-1.5, -1.1, 2.7, .62, -.62, .42), (-1.0, -.9, 4.2, .72, -.34, .22), (-.38, -.95, 5.4, .80, -.14, .16), (.32, -.95, 6.2, .86, .07, .14), (.92, -.95, 4.8, .74, .26, .20), (1.4, -1.1, 3.3, .62, .50, .34), (-.15, -1.5, 2.3, .6, -.1, .62), (.75, -1.5, 2.0, .55, .32, .66), (-.95, -1.5, 1.9, .55, -.40, .66))): g.append(fang(x, y, 0, h, r, lx, ly, N, k))
    crack = lambda a, b, r=.06: [limb(u, v, r * (1 - q * .2), r * (1 - (q + 1) * .2), V) for q, (u, v) in enumerate(zip(L_, L_[1:]))] if [L_ := [tuple(a[i] + (b[i] - a[i]) * t + random.uniform(-.09, .09) * (i != 1) for i in range(3)) for t in (0, .25, .5, .75, 1)]] else []
    for a, b in (((-.72, -1.72, .5), (-.95, -2.0, 2.5)), ((.02, -1.75, 1.5), (-.16, -1.95, 3.9)), ((.60, -1.75, .9), (.82, -1.98, 3.4)), ((1.15, -1.72, .5), (1.65, -2.05, 2.1))): g += crack(a, b)
    for sx in (-1, 1):
        X = sx * 2.45; g.append(block((X, -1.45, 2.6), (1.04, .05, 2.7), BLACKST))
        for k, (dx, dy, h, r) in enumerate(((.05, .25, 3.6, .58), (-.45, .0, 2.3, .46), (.45, .05, 2.7, .46), (.1, -.5, 1.6, .42))): g.append(fang(X + dx, -.2 + dy, 4.8, h, r, -dy * .45, dx * .55, N, k + 11 + sx))
        g += crack((X - .2, -.72, 5.15), (X - .3, -.66, 6.7), .09) + crack((X + .25, -.72, 5.1), (X + .36, -.62, 6.4), .09) + [shard((X, -.75, 4.95), .8, .2, V, (.3, 0, 0))]
        for k, (z, h, d) in enumerate(((.1, 2.5, 0), (1.5, 2.2, -.35), (1.3, 2.6, .35), (2.7, 1.9, 0))): g.append(fang(X + d, -1.0, z, h, .5, .36, d * .5 + sx * .1, N, k + 30 + sx))
        g += crack((X - .08, -1.75, 1.2), (X + .1 * sx, -2.1, 3.6), .055)
    return g
def heaps():
''')
# the walls of the gates speak the Keep's language: dark stone, buttresses that step back, a steep gable over a deep door, needles at every corner
F0 = s.index("def fortress():"); F1 = s.index("fortress()\n", F0 + 20); s = s[:F0] + '''def tooth(x, y, z, w, d, h, m):      # a pointed merlon
    return join('tooth', [(x + a * w / 2 * k, y + b * d / 2 * k, z + t) for t, k in ((0, 1), (h * .55, .94), (h * .62, 1.14), (h * .72, 1.0)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(x, y, z + h * 1.45)], [(q * 4 + c, q * 4 + (c + 1) % 4, q * 4 + 4 + (c + 1) % 4, q * 4 + 4 + c) for q in range(3) for c in range(4)] + [(12 + c, 12 + (c + 1) % 4, 16) for c in range(4)], m, .015)
def fortress():      # the front stands forward so that the door is what one sees from above
    dice = random.getstate(); random.seed(77); BLUE = mat('wonflag', (.035, .12, .42), rough=.9, bump=1, scale=3, col2=(.06, .20, .55)); K = mat('keepstone', (.060, .058, .068), bump=1.2, scale=2.4, col2=(.19, .175, .18)); TRIM = mat('keeptrim', (.13, .12, .115), bump=.9, scale=2.6, col2=(.31, .28, .25)); HOLE = mat('hole', (.006, .006, .010)); SLATE = mat('gateslate', (.028, .034, .046), rough=.6, bump=.6, scale=5, col2=(.085, .095, .12)); DEAD_ = mat('deadrock', (.03, .03, .038), bump=1, scale=3, col2=(.10, .09, .13)); OLDB = mat('oldbone', (.20, .16, .10), bump=1, scale=7, col2=(.45, .39, .28))
    for n_, w in enumerate(WILD):
        x, y = w['to']; z = ground(x, y)[0]; o = []
        for sx in (-1, 1):
            X = sx * 2.45
            o += [group(walling(2.3, 2.35, -1.2, .9, K, taper=.10), X, -.2, 0), group(walling(1.95, 2.05, .9, 4.55, K, taper=.05), X, -.2, 0), group(walling(2.25, 2.35, 4.72, 5.02, TRIM), X, -.2, 0), block((X, -.2, .92), (2.18, 2.25, .12), TRIM)]
            o += [join('corbel', [(X + k * .29 + a, -1.17 - b, c) for a in (-.07, .07) for b, c in ((-.1, 4.05), (0, 4.1), (.22, 4.55), (.22, 4.74), (-.1, 4.74))], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [(c, c + 5, (c + 1) % 5 + 5, (c + 1) % 5) for c in range(5)], TRIM) for k in range(-3, 4)]
            o += [tooth(X + a, -.2 + b, 5.0, .36, .30, .62, TRIM) for a, b in ((-.34, -1.03), (.34, -1.03), (-.34, 1.03), (.34, 1.03), (-1.0, -.3), (-1.0, .35), (1.0, -.3), (1.0, .35))]
            for a in (-1, 1):
                for h0, h1, r_, f_ in ((-1.0, 1.5, .54, 1.62), (1.5, 3.1, .46, 1.50), (3.1, 4.3, .38, 1.40)): o += [block((X + a * .92, -f_, (h0 + h1) / 2), (r_, r_ * 1.25, h1 - h0), K), join('set', [(X + a * .92 + p * r_ * .58, -f_ + q * r_ * .7, h1 + (.34 if q > 0 else 0)) for p in (-1, 1) for q in (-1, 1)] + [(X + a * .92 + p * r_ * .58, -f_ + q * r_ * .7, h1 - .08) for p in (-1, 1) for q in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 2, 6, 4), (1, 5, 7, 3), (0, 4, 5, 1), (2, 3, 7, 6)], TRIM)]
                o += pinnacle(X + a * .98, -1.25, 4.2, 5.7, .42) + spire(X + a * .98, .86, 5.0, .27, 1.7, n=4)
            o += [group(horn(1.0, 4.4, 2.5, -math.pi / 2 + sx * .9, .22), X, -.2, 0)] + lancet(X, -1.27, 1.5, .62, 2.35, HOLE, TRIM, .13) + [block((X, -1.36, 2.72), (.60, .05, 1.9), BLUE), join('tail', [(X - .30, -1.385, 1.78), (X + .30, -1.385, 1.78), (X, -1.385, 1.36), (X - .30, -1.335, 1.78), (X + .30, -1.335, 1.78), (X, -1.335, 1.36)], [(0, 1, 2), (4, 3, 5), (0, 2, 5, 3), (2, 1, 4, 5)], BLUE), limb((X - .42, -1.4, 3.72), (X + .42, -1.4, 3.72), .05, .05, IRON)]
        o += ogive(0, -1.32, 0, 2.75, 3.25, .32, TRIM) + ogive(0, -1.05, 0, 2.5, 3.0, .5, K) + ogive(0, -.6, 0, 2.25, 2.8, .6, K)
        for sx in (-1, 1): o += [block((sx * (1.5 - k * .12), -.75, 2.0 + k * .3), (.5 + .12 * k, 1.1, .32), K) for k in range(6)]
        o += [group(walling(3.0, 1.1, 3.55, 4.3, K), 0, -.75, 0)] + steep(2.7, 1.5, 4.2, 2.5, SLATE, y=-.55, over=.12)      # the steep roof over the door, its gable to the front
        o += [limb((sg * 1.52, -1.42, 4.1), (0, -1.42, 6.85), .10, .08, TRIM) for sg in (-1, 1)] + [limb((sg * (1.5 - 1.5 * t), -1.42, 4.15 + 2.7 * t), (sg * (1.5 - 1.5 * t) + sg * .24, -1.5, 4.15 + 2.7 * t + .26), .07, .02, TRIM) for sg in (-1, 1) for t in (.14, .32, .5, .68, .86)] + spire(0, -1.38, 6.75, .17, .9, n=4)
        o += [tube(0, 0, 0, .05, .46, HOLE)]; o[-1].rotation_euler = (math.pi / 2, 0, 0); o[-1].location = (0, -1.36, 4.95); o += ring((0, -1.4, 4.95), .50, .075, TRIM, face=True, n=18) + [limb((.46 * math.cos(a), -1.42, 4.95 + .46 * math.sin(a)), (-.46 * math.cos(a), -1.42, 4.95 - .46 * math.sin(a)), .035, .035, TRIM) for a in (0, 1.047, 2.094)]
        # what is left of the enemy stays on the won gate, under his own things until then
        if n_ == 0: o += [q for sg in (-1, 1) for k in range(5) for q in ring((sg * (1.55 + .03 * k), -1.72, 3.35 - .27 * k), .16, .05, IRON, tilt=(math.pi / 2 if k % 2 else 0, 0), n=10)]
        elif n_ == 1: o += [tusk([(0, -1.55, 3.62), (sg * .5, -1.62, 3.72), (sg * .85, -1.66, 4.2)], .11, OLDB, 8) for sg in (-1, 1)] + [lump3((0, -1.6, 3.55), (.26, .22, .24), OLDB, 3, .12), lump3((0, -1.74, 3.22), (.15, .18, .24), OLDB, 5, .12)]
        else: o += [fang(sg * 1.62 + dx, -1.55, -.1, h, .30, .2, sg * (.25 + dx), DEAD_, k) for sg in (-1, 1) for k, (dx, h) in enumerate(((0, 1.7), (-.3, 1.0), (.32, 1.1)))]
        hold(o, x, y, z, 0)
        if 'open' not in ORDER: light_(x, y - 2.9, z + 2.9, *((150, (1, .10, .03)), (70, (.16, 1, .28)), (110, (.34, .12, 1)))[WILD.index(w)])
    random.setstate(dice)
''' + s[F1:]
R("g += [shard((sx * .42, -1.42, 3.95), .62, .17, EVIL, (0, sx * .7, 0)) for sx in (-1, 1)]", "g += ring((0, -1.66, 4.95), .66, .12, IRON, face=True, n=20) + [limb((.6 * math.cos(a), -1.66, 4.95 + .6 * math.sin(a)), (r_ * math.cos(a), -1.85, 4.95 + r_ * math.sin(a)), .13, .012, IRON) for k in range(12) for a, r_ in ((k * .5236 + .2618, 1.5 if k % 2 else 1.15),)] + [lump3((0, -1.6, 4.95), (.42, .14, .42), FIRE, 2, .12)]")
R("block((X, -1.36, 2.75), (1.15, .05, 2.5), RAG), limb((X - .7, -1.4, 4.05), (X + .7, -1.4, 4.05), .06, .06, IRON), shard((X, -1.41, 2.2), 1.2, .2, EVIL, (0, 0, 0))]", "block((X, -1.46, 2.75), (1.04, .05, 2.5), RAG), limb((X - .66, -1.5, 4.05), (X + .66, -1.5, 4.05), .06, .06, IRON)] + ring((X, -1.52, 2.95), .27, .05, IRON, face=True, n=14) + [limb((X + .2 * math.cos(a), -1.52, 2.95 + .2 * math.sin(a)), (X + .5 * math.cos(a), -1.54, 2.95 + .5 * math.sin(a)), .05, .01, IRON) for a in (.785, 2.356, 3.927, 5.498)]")
R("[block((X + k * .29, -1.36, 1.42 - .16 * (k % 2)), (.25, .05, .5), RAG) for k in (-1.5, -.5, .5, 1.5)]", "[join('tail', [(X - .52 + k * .26, -1.486, 1.52), (X - .26 + k * .26, -1.486, 1.52), (X - .41 + k * .26 + .05 * (k % 2), -1.486, (.86, 1.16, .95, 1.22)[k])], [(0, 1, 2)], RAG) for k in range(4)]")
R("block((0, -1.95, 1.62), (.22, .05, .56), EVIL, 0)", "block((0, -1.95, 1.62), (.09, .05, .42), EVIL, 0)")
R("1.3 - .25 * (k % 2), .22, EVIL, (.18", "1.3 - .25 * (k % 2), .22, FIRE, (.18")
R("RAG = mat('rag', (.30, .012, .012), rough=.95, bump=1, scale=3)", "RAG = mat('rag', (.045, .004, .006), rough=.95, bump=1, scale=2.2, col2=(.16, .010, .012)); FIRE = fire('fire', (.16, .008, .002), (1, .17, .02), 2.2)")
R("S.render.filepath = OUT", "S.render.filepath = OUT\nif os.environ.get('CROP'): c_ = [float(q) for q in os.environ['CROP'].split(',')]; S.render.use_border = S.render.use_crop_to_border = True; S.render.border_min_x, S.render.border_min_y, S.render.border_max_x, S.render.border_max_y = c_")
open(sys.argv[2], 'w').write(s)
