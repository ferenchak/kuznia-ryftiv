"""The smith: a stocky rigged figure whose every frame is solved from intent (feet planted, hammer head on the billet).

Rest pose stands at the origin facing +X, right hand on the camera's side (-Y). Bones are posed analytically:
two-bone IK for arms and legs, then written as matrix_basis keys, so there is no foot sliding and no missed hit.
"""
from kit import *

FLOOR = .2
SKIN, BEARD, SHIRT, APRON, TROU, BOOT = (.86, .58, .42), (.78, .36, .16), (.50, .53, .62), (.56, .34, .21), (.40, .34, .38), (.33, .23, .17)
SCALE, PIV = 1.18, Vector((2.55, -1.85, .2))      # he and his anvil are drawn a little over life size, scaled about the anvil's foot
un = lambda v: PIV + (v - PIV) / SCALE
STAND = Vector((1.32, -1.72, FLOOR)); HEAT = un(Vector((1.18, -1.50, FLOOR))); MOUTH = un(Vector((.55, .10, FLOOR + .70))); ANV = Vector((2.55, -1.85, FLOOR + .93))
UA, FA, TH, SH = .44, .42, .47, .44   # bone lengths
HIP, NECK = .98, .70                  # pelvis height, pelvis to neck
# name: (parent, head, direction, length, side axis)
X, Y, ZZ = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
def rest():
    B = {'pelvis': (None, Vector((0, 0, HIP)), ZZ, .3, Y), 'chest': ('pelvis', Vector((0, 0, HIP + .28)), ZZ, .42, Y), 'head': ('chest', Vector((.05, 0, HIP + NECK)), ZZ, .45, Y)}
    for s, y in (('R', -1), ('L', 1)):
        sh = Vector((0, y * .43, HIP + .60)); d = Vector((.0, y * .34, -1)).normalized()
        B['ua' + s] = ('chest', sh, d, UA, X); B['fa' + s] = ('ua' + s, sh + d * UA, d, FA, X); B['ha' + s] = ('fa' + s, sh + d * (UA + FA), d, .16, X)
        hp = Vector((0, y * .19, HIP - .04)); D = -ZZ
        B['th' + s] = ('pelvis', hp, D, TH, X); B['sh' + s] = ('th' + s, hp + D * TH, D, SH, X); B['ft' + s] = ('sh' + s, hp + D * (TH + SH), X, .25, ZZ)
    h = B['haR'][1]; B['hammer'] = ('haR', h + B['haR'][2] * .08, X, .7, ZZ)
    h = B['haL'][1]; B['tongs'] = ('haL', h + B['haL'][2] * .08, X, .8, ZZ)
    return B
RB = rest()


def weight(ob, fn):
    """fn(rest position) -> {bone: weight}"""
    for v in ob.data.vertices:
        for b, w in fn(v.co).items():
            if w > .001:
                (ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b)).add([v.index], w, 'REPLACE')
    return ob


def build_smith():
    Q = []
    rigid = lambda b: (lambda p: {b: 1})
    st = lambda x, a, b: max(0, min(1, (x - a) / (b - a)))
    def add(o, f): Q.append(weight(o, f if callable(f) else rigid(f))); return o
    spine = lambda p: (lambda t: {'pelvis': 1 - t, 'chest': t})(st(p.z, HIP + .10, HIP + .42))
    # torso: barrel chest, belly, belt, apron
    pr = [(HIP - .12, .25, .30), (HIP + .02, .29, .335), (HIP + .16, .31, .35), (HIP + .34, .315, .39), (HIP + .52, .29, .42), (HIP + .64, .22, .36), (HIP + .74, .13, .16)]
    def loft(name, prof, col, dx=lambda z: 0, n=16, **k):
        bm = bmesh.new(); R = [[bm.verts.new((dx(zz) + rx * math.cos(a), ry * math.sin(a), zz)) for a in (2 * math.pi * i / n for i in range(n))] for zz, rx, ry in prof]
        for a, b in zip(R, R[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(R[0]); bm.faces.new(R[-1]); return finish(bm, name, col, bevel=0, **k)
    add(loft('torso', pr, SHIRT, lambda q: .03 if q < HIP + .4 else 0), spine)
    add(loft('belt', [(HIP + .03, .325, .365), (HIP + .05, .345, .385), (HIP + .13, .345, .385), (HIP + .15, .325, .37)], BOOT, lambda q: .03), spine)
    add(box('buckle', .05, .17, .15, BRASS, M=T(.385, 0, HIP + .02), bevel=.015), spine)
    # apron: bib and skirt, a curved sheet; the skirt follows the thighs a little
    bm = bmesh.new(); rows = [(HIP + .60, .20, .30), (HIP + .45, .28, .335), (HIP + .25, .36, .355), (HIP + .05, .44, .36), (HIP - .2, .52, .35), (HIP - .42, .55, .37), (HIP - .56, .53, .39)]
    G = []
    for zz, hw, rx in rows:
        G.append([bm.verts.new((.03 + rx * math.cos(u * hw * 2.3) + (.02 if zz < HIP else 0), hw * math.sin(u * 1.35) / math.sin(1.35), zz)) for u in (i / 4 - 1 for i in range(9))])
    for a, b in zip(G, G[1:]):
        for i in range(8): bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
    ret = bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=.035)
    def aw(p):
        t = st(HIP - .05 - p.z, 0, .5) * .62; l = st(p.y, -.12, .12); c = st(p.z, HIP + .1, HIP + .42)
        return {'pelvis': (1 - t) * (1 - c), 'chest': c, 'thR': t * (1 - l), 'thL': t * l}
    add(finish(bm, 'apron', APRON, bevel=0), aw)
    for y in (-1, 1): add(tube('strap', [(.27, y * .18, HIP + .58), (.16, y * .22, HIP + .72), (-.05, y * .2, HIP + .73), (-.24, y * .12, HIP + .55)], .035, BOOT, n=5, bevel=0, flat=(.5, 1)), 'chest')
    # limbs: one tube each across the joint, weights blending over it
    for s, y in (('R', -1), ('L', 1)):
        sh, d = RB['ua' + s][1], RB['ua' + s][2]
        at = lambda t: sh + d * t
        def arm_w(p, s=s, sh=sh, d=d):
            t = (p - sh).dot(d); e = st(t, UA - .10, UA + .10); c = st(-t, -.02, .16) * .7
            return {'chest': c, 'ua' + s: (1 - e) * (1 - c), 'fa' + s: e * (1 - c)}
        ts = [-.10, .0, .10, .2, .30]; add(tube('sleeve', [at(t) for t in ts], [.12, .19, .185, .175, .18], SHIRT, n=11, bevel=0), arm_w)
        ts = [.2, .3, UA - .06, UA, UA + .06, UA + .16, UA + .28, UA + FA]; add(tube('arm', [at(t) for t in ts], [.13, .145, .125, .118, .125, .14, .115, .085], SKIN, n=11, bevel=0), arm_w)
        if s == 'R':  # the hammer arm wears a brass exo-brace: the future half of him
            add(tube('brace', [at(UA + .05), at(UA + .09), at(UA + .30), at(UA + FA)], [.165, .175, .15, .125], BRASS, n=11, bevel=0), 'faR')
            add(revolve('pauldron', [(.0, .22), (.15, .17), (.25, .05), (.27, -.05), (.23, -.06)], IRON, n=12, M=T(sh.x, sh.y - .02, sh.z + .02, rx=.45), bevel=0, cap=False), lambda p: {'chest': .5, 'uaR': .5})
            add(revolve('prim', [(.255, -.06), (.29, -.03), (.265, .02)], BRASS, n=12, M=T(sh.x, sh.y - .02, sh.z + .02, rx=.45), bevel=0, cap=False), lambda p: {'chest': .5, 'uaR': .5})
        else:
            add(tube('glove', [at(UA + .20), at(UA + .24), at(UA + FA)], [.15, .15, .115], LEATHER, n=11, bevel=0), 'faL')
        h = RB['ha' + s][1]
        add(tube('hand', [h - d * .04, h + d * .03, h + d * .12, h + d * .18], [.09, .125, .125, .07], LEATHER, n=9, bevel=0, flat=(1, .85)), 'ha' + s)
        hp = RB['th' + s][1]
        def leg_w(p, s=s, hp=hp):
            t = hp.z - p.z; k = st(t, TH - .10, TH + .10); c = st(.12 - t, 0, .2) * .6
            return {'pelvis': c, 'th' + s: (1 - k) * (1 - c), 'sh' + s: k * (1 - c)}
        zs = [-.06, .1, .25, TH - .07, TH, TH + .07, TH + .2]; add(tube('leg', [hp - ZZ * t for t in zs], [.17, .185, .17, .15, .145, .14, .13], TROU, n=11, bevel=0), leg_w)
        add(tube('boot', [hp - ZZ * t for t in (TH + .10, TH + .13, TH + .3, TH + SH)], [.16, .165, .135, .125], BOOT, n=11, bevel=0), 'sh' + s)
        add(box('foot', .40, .23, .15, BOOT, M=T(.07, hp.y, 0), taper=.86, bevel=.05, seg=2), 'ft' + s)
        add(box('toe', .15, .235, .10, BRASS, M=T(.215, hp.y, 0), taper=.86, bevel=.03), 'ft' + s)
    # head: hood of the forge guild, brass goggles with lit lenses, a braided beard
    hz = HIP + NECK; hd = Vector((.06, 0, hz + .22))
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=.255); bm.transform(T(*hd, s=(1, .92, 1.05))); add(finish(bm, 'skull', SKIN, bevel=0, jitter=0), 'head')
    add(box('nose', .12, .085, .11, (.76, .47, .33), M=T(hd.x + .25, 0, hd.z - .07), bevel=.03, jitter=0), 'head')
    for y in (-1, 1): add(box('ear', .07, .05, .12, SKIN, M=T(hd.x - .0, y * .245, hd.z - .06), bevel=.02, jitter=0), 'head')
    add(revolve('cap', [(.262, -.02), (.275, .02), (.262, .10), (.2, .21), (.1, .275), (0, .29)], LEATHER, n=14, M=T(hd.x - .015, 0, hd.z + .015, ry=-.12), bevel=0, cap=False), 'head')
    add(revolve('capr', [(.265, -.03), (.29, 0), (.285, .05), (.262, .06)], BRASS, n=14, M=T(hd.x - .015, 0, hd.z + .015, ry=-.12), bevel=0, cap=False), 'head')
    gl = []
    for y in (-.095, .095):
        add(revolve('gog', [(.095, 0), (.1, .06), (.075, .08), (.07, .05)], BRASS, n=10, M=T(hd.x + .195, y, hd.z + .015, ry=math.pi / 2), bevel=0, cap=False), 'head')
        gl.append(weight(revolve('lens', [(0, .06), (.075, .055)], (1, 1, 1), n=10, M=T(hd.x + .195, y, hd.z + .015, ry=math.pi / 2), bevel=0, cap=False, material='tech'), rigid('head')))
    bw = lambda p: (lambda t: {'head': 1 - t, 'chest': t})(st(hz + .02 - p.z, 0, .4) * .45)
    add(loft('beard', [(hz - .30, .05, .05), (hz - .22, .10, .10), (hz - .08, .15, .17), (hz + .06, .17, .215), (hz + .15, .13, .22), (hz + .2, .05, .16)], BEARD, lambda q: .185 + (.03 if q < hz else -.03), n=12), bw)
    for y in (-1, 1): add(tube('tache', [(hd.x + .27, y * .01, hd.z - .125), (hd.x + .27, y * .09, hd.z - .15), (hd.x + .21, y * .17, hd.z - .22)], [.045, .05, .012], (.68, .33, .17), n=6, bevel=0), 'head')
    add(tube('braid', [(.225, 0, hz - .24), (.225, 0, hz - .30)], .062, BRASS, n=8, bevel=0), bw)
    # tools: the hammer's head carries a lit rune, the tongs hold the billet
    hm, tg = RB['hammer'][1], RB['tongs'][1]
    add(tube('haft', [hm - X * .14, hm + X * .66], .038, WOOD, n=7, bevel=0, kind=.5), 'hammer')
    add(box('hh', .21, .22, .46, IRON, M=T(hm.x + .62, hm.y, hm.z - .23), bevel=.04, worn=1.8), 'hammer')
    for q in (-.17, .12): add(box('hb', .235, .245, .055, BRASS, M=T(hm.x + .62, hm.y, hm.z + q), bevel=.012), 'hammer')
    for y in (-1, 1): gl.append(weight(box('hr', .09, .012, .16, (1, 1, 1), M=T(hm.x + .62, hm.y + y * .112, hm.z - .10), bevel=0, material='tech'), rigid('hammer')))
    e0, ed = RB['faR'][1], RB['faR'][2]
    for q in (.13, .24): gl.append(weight(tube('ring', [e0 + ed * q, e0 + ed * (q + .035)], .176 - q * .12, (1, 1, 1), n=11, bevel=0, material='tech'), rigid('faR')))
    for y in (-1, 1): add(tube('tong', [tg + Vector((-.12, y * .04, 0)), tg + Vector((.3, y * .035, 0)), tg + Vector((.42, -y * .0, 0)), tg + Vector((.52, -y * .06, 0)), tg + Vector((.66, -y * .045, 0))], .026, IRON, n=6, bevel=0), 'tongs')
    bl = weight(box('glow_billet', .52, .14, .1, (1, 1, 1), M=T(tg.x + .82, tg.y, tg.z - .05), bevel=.02, material='billet'), rigid('tongs'))
    body = join(Q, 'smith'); tech = join(gl, 'glow_tech')
    A = bpy.data.armatures.new('rig'); arm = bpy.data.objects.new('rig', A); bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for n, (p, h, d, l, s) in RB.items():
        b = A.edit_bones.new(n); b.head = h; b.tail = h + d * l
        if p: b.parent = A.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in (body, tech, bl):
        o.parent = arm; m = o.modifiers.new('rig', 'ARMATURE'); m.object = arm
    return arm, body, bl


def fr(d, s):
    d = d.normalized(); s = (s - d * s.dot(d)).normalized(); return Matrix((d, s, d.cross(s))).transposed()


def ik(a, target, l1, l2, pole):
    """middle joint of a two-bone chain bending toward pole; the target is pulled in if it is out of reach"""
    v = target - a; D = min(v.length, (l1 + l2) * .995); u = v.normalized(); x = (l1 * l1 - l2 * l2 + D * D) / (2 * D)
    h = math.sqrt(max(0, l1 * l1 - x * x)); p = (pole - u * pole.dot(u)).normalized(); return a + u * x + p * h, a + u * D


sm = lambda t: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(max(0., min(1., t)))
sg = lambda f, a, b: sm((f - a) / (b - a))
mix = lambda a, b, t: a + (b - a) * t
rz = lambda a: Matrix.Rotation(a, 3, 'Z')


def strike(f):
    """raise of the hammer 0..1 and its speed feel: hit on f=0, rebound, lift, hang, snap"""
    t = f % 30
    if t < 4: return .13 * math.sin(math.pi / 2 * t / 4)
    if t < 17: return mix(.13, .95, sm((t - 4) / 13))
    if t < 23: return .95 + .05 * math.sin(math.pi / 2 * (t - 17) / 6)
    return 1 - ((t - 23) / 7) ** 2.4


def animate_smith(arm, F):
    YH = math.atan2(MOUTH.y - HEAT.y, MOUTH.x - HEAT.x)      # facing the kiln
    rests = {b.name: b.matrix_local.copy() for b in arm.data.bones}; par = {n: v[0] for n, v in RB.items()}
    hits = []; near = []; missed = 0; tr = {'billet': []}; prev = {}
    for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
    # footfalls: (start, end, foot, facing) ; each foot lands under where the body is going
    spots = {0: (STAND, 0.), 1: (HEAT, YH)}
    def foot(s, f):
        y = -1 if s == 'R' else 1
        def spot(k):
            base, yaw = spots[k]; off = Vector((.24 if s == 'L' else -.16, y * .25, 0)); return base + rz(yaw) @ off, yaw + y * .22
        a, b = ((158, 170), (292, 304)) if s == 'L' else ((168, 182), (302, 316))
        t = sg(f, *a) - sg(f, *b); p0, y0 = spot(0); p1, y1 = spot(1)
        mid = (STAND + HEAT) / 2 + rz(mix(y0, y1, .5)) @ Vector((0, y * .28, 0))     # swing round the other leg, not through it
        p = p0 * (1 - t) ** 2 + mid * 2 * t * (1 - t) + p1 * t * t; lift = .15 * math.sin(math.pi * t) if 0 < t < 1 else 0
        return p + ZZ * lift, mix(y0, y1, t), lift
    for f in range(F + 1):
        g = f % F
        turn = sg(g, 154, 182) - sg(g, 290, 316)              # 0 at the anvil, 1 at the fire
        work = g < 151 or g >= 336                            # hammering part of the loop
        n = g // 30; pw = (1., .9, 1.05, .86, 1.1, 1, 1, 1, 1, 1, 1, 1)[(n + 1) % 12]
        if g <= 150: up = strike(g) if g < 150 else 0
        elif g < 336: up = .13 * sg(g, 150, 154) * (1 - sg(g, 156, 176))
        else: up = 1 - ((g - 353) / 7) ** 2.4 if g > 353 else sm((g - 318) / 26)
        if 318 <= g < 336: up = sm((g - 318) / 26)
        rest_ = sg(g, 152, 174) - sg(g, 316, 338)              # hammer hangs at his side
        up *= 1 if work or g >= 318 else 1
        hit = math.exp(-((g % 30) / 4.)) if g < 156 else 0     # the blow going through the body
        br = math.sin(2 * math.pi * f / 72)
        # body
        root = STAND.lerp(HEAT, turn); yaw = mix(0, YH, turn)
        lean = mix(.30 - .34 * up * pw + .05 * hit, .20, turn) ; twist = mix(.06 - .52 * up * pw, .14, turn)
        lean = mix(lean, .10, rest_ * (1 - turn))
        dip = .05 + .07 * (1 - up) * (1 - rest_) + .085 * hit * pw + .05 * abs(math.sin(math.pi * min(1, max(0, turn)))) - .008 * br
        fw = mix(.05 - .10 * up, .02, max(turn, rest_))
        # waiting at the fire he shifts from one foot to the other, leans in to look and breathes
        idle = sg(g, 184, 200) - sg(g, 272, 288); sway = idle * math.sin(2 * math.pi * (g - 186) / 51); lean += idle * (.09 * sg(g, 214, 232) * (1 - sg(g, 246, 262)) + .025 * math.sin(2 * math.pi * f / 36)); twist += .10 * sway; dip += .02 * abs(sway)
        P = {}
        R = rz(yaw); pel = root + ZZ * (HIP - dip) + R @ Vector((fw, .075 * sway, 0))
        def put(n, head, d, s): P[n] = (head, d, s)
        lp = R @ Matrix.Rotation(lean * .45, 3, 'Y') @ rz(twist * .35)
        put('pelvis', pel, lp @ ZZ, lp @ Y)
        cR = R @ Matrix.Rotation(lean, 3, 'Y') @ rz(twist) @ Matrix.Rotation(-.12 * up * (1 - rest_), 3, 'X')
        ch = pel + lp @ (ZZ * .28); put('chest', ch, cR @ ZZ, cR @ Y)
        cp = lambda v: ch + cR @ (v - Vector((0, 0, HIP + .28)))
        # tools first, then hands reach for them
        push = .10 * math.sin(2 * math.pi * (g - 190) / 45) * (sg(g, 186, 200) - sg(g, 270, 288))
        la = STAND + Vector((.56, .30, 1.06)); da = (ANV + ZZ * .04 - la).normalized()                          # tongs on the anvil
        la = ANV + ZZ * .045 - da * .80 + ZZ * .02 * hit
        dm = (MOUTH - (HEAT + rz(YH) @ Vector((.55, .16, 1.0)))).normalized(); lm_ = MOUTH - dm * (.62 - push)      # in the fire
        lift = Vector((0, 0, .20)) * math.sin(math.pi * max(0, min(1, turn)))
        # swing the tongs round him rather than straight across
        ca = lambda v, o: (math.atan2(v.y - o.y, v.x - o.x), Vector((v.x - o.x, v.y - o.y)).length, v.z)
        c0, c1 = ca(la, STAND), ca(lm_, HEAT); an, rr, zz = (mix(a, b, turn) for a, b in zip(c0, c1)); lh = Vector((root.x + rr * math.cos(an), root.y + rr * math.sin(an), zz)) + lift
        a0, a1 = math.atan2(da.y, da.x), math.atan2(dm.y, dm.x); aa = mix(a0, a1, turn); td = Vector((math.cos(aa), math.sin(aa), mix(da.z, dm.z, turn) + .25 * math.sin(math.pi * turn)))
        roll = .9 * (sg(g, 212, 226) + sg(g, 246, 260)) * math.pi / .9 / 2 if 180 < g < 300 else 0; roll = 0 if g >= 300 else roll
        tilt = 0 if g < 180 or g > 268 else roll
        # hammer: handle angle and hand path between the hit and the raise
        ang = mix(-.04, 2.05, up); hx, hz = mix(.50, .10, sm(up)), mix(1.1, 2.24, up ** .9)
        hp = STAND + Vector((hx, mix(-.17, -.52, up), hz)); hdv = Vector((math.cos(ang), mix(.01, .16, up), math.sin(ang)))
        if up < .35:  # the head must land on the billet
            face_ = ANV + Vector((-.02, .0, .10 + .23)); hit_h = face_ - Vector((math.cos(-.04), .01, math.sin(-.04))) * .62; hp = hp.lerp(hit_h, 1 - up / .35)
        side = root + R @ Vector((.10, -.66, .78 + .01 * br)); carry = math.sin(math.pi * turn) ** .6 if 0 < turn < 1 else 0
        side += ZZ * .30 * carry; sd = (R @ Vector((mix(.10, .42, turn) + .2 * carry, mix(-.35, -.10, turn), -.9 + 2.0 * carry))).normalized()   # he turns with the head up by his shoulder, clear of the anvil
        hp = hp.lerp(side, rest_) + (ZZ * .62 - X * .34 - Y * .10) * math.sin(math.pi * rest_); hdv = (hdv.normalized() * (1 - rest_) + sd * rest_).normalized()
        for s, wr_, tool, tdv, y in (('R', hp, 'hammer', hdv, -1), ('L', lh, 'tongs', td.normalized(), 1)):
            shd = cp(RB['ua' + s][1]) + (cR @ Vector((.02, -.0, .07 * up)) if s == 'R' else Vector())
            pole = cR @ Vector((-.5, y * .9, -.55 + (1.0 * up if s == 'R' else 0)))
            hd_ = (wr_ - shd).normalized()
            for _ in range(4):     # the palm sits .08 past the wrist, so solve for the wrist until the palm is on the tool
                el, wr = ik(shd, wr_ - hd_ * .08, UA, FA, pole)
                hd_ = (wr - el).normalized(); hd_ = (hd_ - tdv * hd_.dot(tdv) * .8).normalized()
            sd_ = tdv
            put('ua' + s, shd, el - shd, sd_ - (el - shd).normalized() * .0); put('fa' + s, el, wr - el, sd_)
            put('ha' + s, wr, hd_, tdv)
            upv = ZZ if abs(tdv.z) < .9 else R @ X
            if s == 'R': upv = Vector((-math.sin(ang), 0, math.cos(ang))) * (1 - rest_) + (R @ X) * rest_ * .9 + ZZ * .1 * rest_
            if s == 'L': upv = Matrix.Rotation(tilt, 3, tdv) @ upv
            put(tool, wr + hd_ * .08, tdv, upv)
        for s, y in (('R', -1), ('L', 1)):
            fp, fyaw, lf = foot(s, g); hip = pel + lp @ (RB['th' + s][1] - Vector((0, 0, HIP))); ank = fp + ZZ * (HIP - .04 - TH - SH)
            kn, an_ = ik(hip, ank, TH, SH, rz(fyaw) @ Vector((1, y * .15, 0)))
            put('th' + s, hip, kn - hip, rz(fyaw) @ X); put('sh' + s, kn, an_ - kn, rz(fyaw) @ X); put('ft' + s, an_, rz(fyaw) @ Vector((1, 0, -.9 * lf)), ZZ)
        look = (lh + td.normalized() * .8) if rest_ < .5 or turn > .3 else MOUTH
        hh = cp(RB['head'][1]); tgt = (look - hh - ZZ * .25).normalized(); fwd = (R @ X)
        hy = (tgt * .75 + fwd * .6).normalized(); hy.z = max(-.62, hy.z) - .06 * hit; upd = (ZZ + (cR @ ZZ) * .8).normalized(); upd = (upd - hy * upd.dot(hy)).normalized()
        put('head', hh, upd, upd.cross(hy))
        # write: delta from rest, parent-relative
        PM = {}
        for n_, (h, d, s_) in P.items():
            _, rh, rd, _, rs = RB[n_]; D = fr(d, s_) @ fr(rd, rs).transposed()
            PM[n_] = Matrix.Translation(h) @ D.to_4x4() @ Matrix.Translation(-rh) @ rests[n_]
        for n_ in RB:
            p = par[n_]; b = (PM[p] @ rests[p].inverted() @ rests[n_]).inverted() @ PM[n_] if p else rests[n_].inverted() @ PM[n_]
            pb = arm.pose.bones[n_]; loc, q, _ = b.decompose()
            if n_ in prev and prev[n_].dot(q) < 0: q.negate()
            prev[n_] = q; pb.location = loc; pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=f); pb.keyframe_insert('location', frame=f)
        hc = P['hammer'][0] + P['hammer'][1].normalized() * .62; bc = P['tongs'][0] + P['tongs'][1].normalized() * .82
        if g in (0, 30, 60, 90, 120, 150): hits.append(g); missed = max(missed, (hc - ZZ * .23 - bc).length); print('hit', g, tuple(round(v, 2) for v in hc), tuple(round(v, 2) for v in bc))
        dx, dy = hc.x - PIV.x, hc.y - PIV.y                       # the head's clearance from the anvil and its stump while it is carried
        if rest_ > .02 and hc.z < ANV.z + .28: near.append((round(math.hypot(dx, dy), 2), g, round(hc.z, 2)))
        if f % 6 == 0: tr['billet'].append([round(v, 3) for v in bc])
    print('worst miss', round(missed, 3), 'closest carry', sorted(near)[:10]); tr['hits'] = hits; return tr
