"""The Rift's foes and guardians as rigid-part 3D figures, after their painted sprites (enemy-0..17).
Run: python3 foes.py <out dir> [preview dir]   writes foes.bin and foes.json; src/foes3d.ts plays them.
Each figure is a small tree of bones; every piece belongs to one bone, so the game can bend it without weights.
Blender axes: Z up, the figure looks to -Y (the game's +Z). About one unit tall. Colours are sRGB numbers in a vertex
attribute whose alpha is the material: 0 hide or cloth, 1 metal, 2 rift glow (takes the floor's hue), 3 glow that keeps its colour, 4 crystal (takes the hue)."""
import sys, os, json, struct
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'plaza'))
from kit import *
import numpy as np
from mathutils.bvhtree import BVHTree
OUT = sys.argv[1]; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None   # set names, all when left out
GUN, GUN_D, GUN_W = (.27, .32, .47), (.15, .165, .27), (.42, .48, .62)
STEEL_, LEATH = (.66, .72, .82), (.40, .24, .16)
GOLD, GOLD_D = (.84, .62, .30), (.58, .40, .20)
HIDE, HIDE_D, HIDE_W = (.36, .25, .50), (.21, .15, .32), (.54, .40, .62)
RED, BONE_, SHELL = (.60, .13, .15), (.84, .78, .68), (.33, .40, .56)
VIO, CYA, EMB = (.74, .40, 1.), (.25, .90, 1.), (1., .62, .22)
SKIN, METAL, GLOW, FIX, CRY = 0, 1, 2, 3, 4

class Foe:
    def __init__(s, art, name, plan): s.art, s.name, s.plan, s.bones, s.obs, s.cur = art, name, plan, [], [], 0
FOES = []; F = None
def foe(art, name, plan):
    global F; reset(); rnd.seed(art + 3); F = Foe(art, name, plan); FOES.append(F); bone('root', None, (0, 0, 0))
def bone(n, parent, at):
    F.bones.append((n, -1 if parent is None else idx(parent), tuple(at))); F.cur = len(F.bones) - 1
def idx(n): return [b[0] for b in F.bones].index(n)
def at_(n): return Vector(F.bones[idx(n)][2])
def on(n): F.cur = idx(n)
def put(o): F.obs.append((o, F.cur)); return o
def F_new(n): return [o for o, _ in F.obs[n:]]
def R(at, rot=(0, 0, 0), s=1): return T(*at, *[math.radians(a) for a in rot], s=s)
def kw(m, bevel): return dict(kind=m, worn=1.0 if m >= 2 else 1.42, bevel=bevel, jitter=0 if m >= 2 else .035)
def bx(col, size, at, rot=(0, 0, 0), taper=1., m=METAL, bevel=.018):
    return put(box('b', *size, col, M=R(at, rot) @ T(0, 0, -size[2] / 2), taper=taper, **kw(m, min(bevel, min(size) * .28))))
def el(col, rad, at, rot=(0, 0, 0), n=10, r=6, m=SKIN, lo=0., hi=1.):
    if max(rad) > .06: n, r = n + 4, r + 1
    pr = [(math.sin(math.pi * (lo + (hi - lo) * i / r)), -math.cos(math.pi * (lo + (hi - lo) * i / r))) for i in range(r + 1)]
    return put(revolve('e', [(max(0, a) if a > 1e-4 else 0, z) for a, z in pr], col, n=n, M=R(at, rot, rad), **{**kw(m, 0)}))
def lathe(col, prof, at, rot=(0, 0, 0), n=10, m=METAL, bevel=.012): n += 4 if n > 6 and max(a for a, _ in prof) > .05 else 0; return put(revolve('l', prof, col, n=n, M=R(at, rot), **kw(m, bevel)))
def limb(col, p0, p1, r0, r1=None, n=7, m=SKIN, mid=None):
    """an arm, a leg, a pipe: flesh swells below the joint, armour is a sleeve with rolled ends"""
    r1 = r0 if r1 is None else r1; p0, p1 = Vector(p0), Vector(p1); mix = lambda k: r0 + (r1 - r0) * k; L = (p1 - p0).length
    if mid: sh = [(0, r0), (.4, mid), (1, r1)]
    elif m == SKIN and min(r0, r1) > .018: sh = [(0, r0 * .92), (.16, mix(.16) * 1.10), (.36, mix(.36) * 1.20), (.62, mix(.62) * 1.04), (.86, mix(.86) * .90), (1, r1)]
    elif m == METAL and min(r0, r1) > .026 and L > .09: e = min(.16, .018 / L); sh = [(0, r0 * 1.10), (e, r0 * 1.13), (e * 1.7, r0 * .97), (.5, mix(.5) * 1.03), (1 - e * 1.7, r1 * .97), (1 - e, r1 * 1.12), (1, r1 * 1.08)]
    else: sh = [(0, r0), (1, r1)]
    return put(tube('t', [p0.lerp(p1, k) for k, _ in sh], [r for _, r in sh], col, n=n + (3 if max(r0, r1) > .03 and n > 5 else 0), **kw(m, 0 if len(sh) > 3 else min(.012, r1 * .3))))
def horn(col, pts, rs, n=6, m=SKIN):
    if len(pts) > 2:                            # a true curve through the points given
        P = [Vector(p) for p in pts]; q, w = [], []
        for i in range(len(P) - 1):
            a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
            for t in (0, .34, .67): q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); w.append(rs[i] + (rs[i + 1] - rs[i]) * t)
        pts, rs, n = q + [P[-1]], w + [rs[-1]], n + (2 if max(rs) > .03 else 0)
    return put(tube('h', pts, rs, col, n=n, **kw(m, 0)))
def studs(col, ps, k=.012, rot=(90, 0, 0)):      # small round nails that hold a plate
    for q in ps: put(revolve('n', [(k, 0), (k * .75, k * .6), (0, k * .85)], col, n=6, M=R(q, rot), **kw(METAL, 0)))
def tufts(col, ps, r=.02):                       # locks of hide: (from, to) pairs
    for a, b in ps: a, b = Vector(a), Vector(b); put(tube('f', [a, a.lerp(b, .5) + Vector((0, 0, -.008)), b], [r, r * .8, .002], col, n=4, **kw(SKIN, 0)))
def cry(at, to, r, col=VIO, m=CRY, n=5):
    a, b = Vector(at), Vector(to); d = b - a; q = a + d * .68
    return put(tube('c', [a, q, b], [r * .78, r, r * .05], tuple(min(1, c * rnd.uniform(.86, 1.12)) for c in col), n=n, **kw(m, 0)))
def plate(col, pts, th, m=METAL, bevel=.012, y=0):   # a flat outline in x, z, pushed along y
    bm = bmesh.new(); a = [bm.verts.new((x, y - th / 2, z)) for x, z in pts]; b = [bm.verts.new((x, y + th / 2, z)) for x, z in pts]
    bm.faces.new(a); bm.faces.new(b[::-1]); n = len(pts)
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    return bm
def slab(col, pts, th, at, rot=(0, 0, 0), m=METAL, bevel=.012): return put(finish(plate(col, pts, th), 'p', col, M=R(at, rot), **kw(m, bevel)))
LR = ((1, 'L'), (-1, 'R'))

def biped(hip, sw, sz, lw, hz, knee=.5, el_=(.03, .02), hand=.0):
    """hips at z hip, shoulders at x sw z sz, legs at x lw, head at z hz"""
    bone('hips', 'root', (0, 0, hip)); bone('torso', 'hips', (0, 0, hip + .04)); bone('head', 'torso', (0, -.02, hz))
    for s, q in LR:
        bone('arm' + q, 'torso', (s * sw, 0, sz)); e = (s * (sw + el_[0]), el_[1], sz - (sz - hip) * .62 - hand); bone('fore' + q, 'arm' + q, e)
        bone('leg' + q, 'hips', (s * lw, 0, hip)); bone('shin' + q, 'leg' + q, (s * lw * 1.08, -.01, hip * knee))


def shard():                                    # the little horned mask: big head, crystal horns, claws
    foe(0, 'shard', 'biped'); biped(.30, .17, .56, .09, .60, el_=(.05, .0))
    on('hips'); el(HIDE_D, (.12, .10, .09), (0, 0, .30)); slab(RED, [(-.05, 0), (.05, 0), (.03, -.17), (0, -.20), (-.03, -.17)], .02, (0, -.10, .32), (8, 0, 0), SKIN)
    lathe(GOLD, [(.125, -.03), (.135, 0), (.125, .03)], (0, 0, .34), n=10)
    on('torso'); el(HIDE, (.16, .125, .17), (0, 0, .47)); bx(GUN, (.25, .10, .16), (0, -.07, .50), (8, 0, 0), .8); el(VIO, (.045, .03, .055), (0, -.135, .50), m=GLOW, n=6, r=4)
    for x, y, z, l in ((.05, .10, .54, .20), (-.06, .10, .52, .17), (0, .11, .44, .15)): cry((x, y, z), (x * 1.7, y + l * .8, z + l * .75), .038)
    on('head'); el(HIDE_D, (.15, .14, .14), (0, .01, .71)); slab(GUN_W, [(-.15, .13), (.15, .13), (.14, -.02), (.06, -.13), (0, -.17), (-.06, -.13), (-.14, -.02)], .07, (0, -.125, .72), (-6, 0, 0))
    bx(GOLD, (.045, .05, .22), (0, -.165, .76), (-6, 0, 0), .6)
    for s, q in LR:
        slab(VIO, [(s * .018, 0), (s * .10, .035), (s * .10, -.012), (s * .03, -.03)], .02, (0, -.165, .71), (-6, 0, 0), GLOW, 0)
        horn(GUN_D, [(s * .11, 0, .80), (s * .20, 0, .84), (s * .24, 0, .92)], [.052, .05, .042]); cry((s * .235, 0, .90), (s * .20, -.03, 1.14), .045)
        horn(HIDE_W, [(s * .13, .02, .70), (s * .24, .05, .72)], [.04, .005])
        on('arm' + q); lathe(GUN, [(.0, -.05), (.085, -.04), (.075, .03), (0, .07)], (s * .185, 0, .565), (0, s * 35, 0), 8); limb(HIDE, at_('arm' + q), at_('fore' + q), .042, .036)
        on('fore' + q); e = at_('fore' + q); limb(GUN, e, e + Vector((s * .01, -.05, -.12)), .045, .055, m=METAL)
        for k in (-1, 0, 1): horn(VIO, [e + Vector((s * .01 + k * .03, -.06, -.12)), e + Vector((s * .01 + k * .038, -.11, -.20))], [.018, .003], 4, GLOW)
        on('leg' + q); limb(HIDE, at_('leg' + q), at_('shin' + q), .06, .045); on('shin' + q); k = at_('shin' + q); limb(GUN_D, k, (k.x, 0, .05), .05, .045, m=METAL); bx(GUN, (.10, .17, .06), (k.x, -.035, .03), taper=.8); bx(GOLD, (.06, .03, .06), (k.x, -.05, k.z), m=METAL)
        on('head')
    # what it scavenged: a ragged collar, a strap with a pouch, plates on the brow
    on('torso'); tufts(HIDE_D, [((.13 * math.cos(a), .10 * math.sin(a) + .01, .60), (.215 * math.cos(a), .165 * math.sin(a), .50 + .03 * (i % 2))) for i, a in enumerate(math.tau * k / 13 for k in range(13))], .034)
    horn(LEATH, [(-.12, -.07, .60), (0, -.142, .50), (.11, -.08, .40)], [.016, .017, .016], 5); studs(GOLD, [(.095, -.128, .565), (-.095, -.128, .565), (.085, -.133, .455), (-.085, -.133, .455)], .011)
    on('hips'); bx(LEATH, (.07, .05, .075), (.115, -.065, .30), (0, 0, 40), .9); bx(GOLD, (.022, .02, .022), (.135, -.09, .305), (0, 0, 40))
    on('head'); studs(GOLD, [(x, -.166, z) for x, z in ((.115, .815), (-.115, .815), (.055, .60), (-.055, .60))], .011); [bx(GUN_D, (.055, .018, .012), (s * .05, -.168, z), (-6, 0, s * -6)) for s in (1, -1) for z in (.645, .62)]; cry((0, -.15, .86), (0, -.17, .97), .026, CYA)
    for s, q in LR: on('head'); [lathe(GOLD, [(.048, -.008), (.056, 0), (.048, .008)], (s * x, 0, z), (0, s * r, 0), 8, bevel=0) for x, z, r in ((.165, .823, 70), (.213, .868, 40))]


def hound():                                    # a lean war-dog, brass ribs, crystals along the spine
    foe(1, 'hound', 'quad'); Z = .42; bone('body', 'root', (0, 0, Z)); bone('chest', 'body', (0, -.12, Z)); bone('head', 'chest', (0, -.33, .56)); bone('jaw', 'head', (0, -.40, .50)); bone('tail', 'body', (0, .30, .48)); bone('tail2', 'tail', (0, .46, .56))
    for i, (s, y, p) in enumerate(((1, -.24, 'chest'), (-1, -.24, 'chest'), (1, .24, 'body'), (-1, .24, 'body'))): bone(f'l{i}', p, (s * .115, y, .40)); bone(f's{i}', f'l{i}', (s * .13, y + (.05 if i < 2 else .10), .21))
    on('body'); el(HIDE_D, (.11, .24, .115), (0, .14, .42)); lathe(GOLD, [(.10, -.02), (.122, 0), (.10, .02)], (0, .08, .43), (90, 0, 0), 10); lathe(GUN, [(.10, -.05), (.128, 0), (.09, .06)], (0, .20, .44), (90, 0, 0), 10)
    on('chest'); el(HIDE, (.135, .19, .155), (0, -.17, .45)); el(VIO, (.10, .10, .08), (0, -.18, .39), m=GLOW, n=8, r=5); lathe(GUN, [(.12, -.06), (.158, 0), (.12, .06)], (0, -.18, .47), (80, 0, 0), 10); limb(HIDE, (0, -.26, .50), (0, -.36, .57), .095, .075)
    for i in range(7): y = -.30 + i * .095; b = 'chest' if i < 3 else 'body'; on(b); s = (-1) ** i; h = (.16, .24, .27, .24, .21, .16, .12)[i]; cry((s * .02, y, .53), (s * .05, y + .09, .55 + h), .042)
    on('head'); el(HIDE_D, (.075, .10, .08), (0, -.37, .58)); bx(GUN_W, (.13, .17, .075), (0, -.40, .625), (14, 0, 0), .75); bx(GUN, (.075, .16, .055), (0, -.51, .575), (8, 0, 0), .8); bx(GOLD, (.028, .22, .03), (0, -.46, .645), (14, 0, 0))
    on('jaw'); bx(GUN_D, (.07, .19, .035), (0, -.48, .515), (6, 0, 0), .85)
    for s, q in LR:
        for k in range(3): on('jaw'); horn(BONE_, [(s * .028, -.44 - k * .045, .53), (s * .028, -.445 - k * .045, .565)], [.011, .002], 4)
        on('head'); el(VIO, (.018, .034, .016), (s * .062, -.455, .605), (10, 0, 0), m=GLOW, n=6, r=4); horn(HIDE_W, [(s * .05, -.33, .64), (s * .085, -.27, .77)], [.035, .004], 4)
    for i in range(4):
        s = 1 if i % 2 == 0 else -1; on(f'l{i}'); a, k = at_(f'l{i}'), at_(f's{i}'); el(HIDE, (.05, .085, .11), a + Vector((s * .01, .01, -.02))); limb(HIDE, a, k, .048, .034); lathe(GOLD, [(0, -.03), (.042, 0), (0, .03)], a + Vector((s * .055, 0, .02)), (0, 90, 0), 8)
        on(f's{i}'); f = Vector((s * .13, a.y - .01, .035)); limb(GUN, k, f, .036, .028, m=METAL); bx(GUN_D, (.075, .12, .05), f + Vector((0, -.03, -.01)), taper=.8)
        for x in (-.022, .022): horn(VIO, [f + Vector((x, -.08, -.005)), f + Vector((x, -.13, -.025))], [.014, .002], 4, GLOW)
    on('tail'); limb(GUN_D, (0, .32, .48), (0, .46, .56), .04, .035, m=METAL); on('tail2'); limb(HIDE_D, (0, .46, .56), (0, .58, .66), .035, .02); cry((0, .56, .64), (0, .70, .80), .045)
    # a mane under the collar, a shoulder plate held by nails, ribs that show
    on('chest'); tufts(HIDE_W, [((.12 * math.cos(a), -.27, .50 + .12 * math.sin(a)), (.185 * math.cos(a), -.14 + .03 * (i % 2), .50 + .19 * math.sin(a))) for i, a in enumerate(math.tau * k / 13 for k in range(13))], .034)
    for s in (1, -1):
        on('body'); [horn(GOLD_D, [(s * .02, y, .53), (s * .115, y + .01, .47), (s * .10, y + .03, .34)], [.012, .015, .006], 5, METAL) for y in (.02, .13)]
        on('chest'); slab(GUN_W, [(-.075, .05), (.07, .07), (.085, -.03), (.02, -.10), (-.06, -.05)], .022, (s * .152, -.20, .50), (0, s * 14, s * 90)); studs(GOLD, [(s * .168, -.25, .52), (s * .168, -.15, .53), (s * .160, -.21, .43)], .012, (0, s * 90, 0))
        on('head'); bx(GUN_D, (.012, .06, .012), (s * .042, -.55, .60), (8, 0, s * 8)); studs(GOLD, [(s * .062, -.36, .655), (s * .058, -.43, .63)], .010, (0, s * 60, 0))
    on('tail'); [lathe(GOLD_D, [(.040, -.012), (.048, 0), (.040, .012)], (0, y, z), (55, 0, 0), 8, bevel=0) for y, z in ((.36, .505), (.42, .54))]


def bulk(art, name, hue_core=VIO, k=1., horns=False, gate=False, wires=False):   # husk, brute, Breachguard and Hollow Colossus share one body plan
    big = art in (11, 14, 17); foe(art, name, 'biped'); biped(.37, .30, .76, .125, .80, el_=(.075, -.01), hand=.03); body = GUN_D if wires else HIDE_D
    on('hips'); bx(GUN, (.30, .20, .13), (0, 0, .39), taper=1.12); bx(GOLD, (.33, .22, .04), (0, 0, .455)); slab(RED, [(-.075, 0), (.075, 0), (.07, -.20), (0, -.25), (-.07, -.20)], .025, (0, -.125, .44), (6, 0, 0), SKIN)
    if gate: slab(GOLD, [(-.03, 0), (.03, 0), (0, -.09)], .02, (0, -.15, .36), (6, 0, 0))
    on('torso')
    if wires:                                   # an empty cuirass: ribs, a lit hollow, strung on cables
        lathe(GUN_W, [(.17, -.14), (.27, .06), (.25, .16), (.13, .20)], (0, .02, .62), n=8, bevel=.02); el(CYA, (.14, .11, .15), (0, -.10, .62), m=FIX, n=8, r=5)
        for x in (-.15, -.05, .05, .15): horn(GOLD, [(x * .7, -.17, .50), (x, -.235, .62), (x * .9, -.19, .76)], [.018, .024, .018], 5, METAL)
        for x, y in ((-.05, 0), (.05, 0), (0, .06)): limb(CYA, (x, y, .40), (x * 1.4, y, .56), .014, n=5, m=FIX)
    else:
        el(body, (.24, .17, .23), (0, .01, .61)); bx(GUN, (.42, .22, .24), (0, -.045, .66), (6, 0, 0), 1.08, bevel=.035); bx(GUN_W, (.24, .10, .10), (0, -.135, .53), (12, 0, 0), 1.2)
        lathe(GOLD, [(.05, -.02), (.085, 0), (.05, .02)], (0, -.17, .665), (96, 0, 0), 8); el(hue_core, (.055, .03, .055), (0, -.185, .665), m=GLOW, n=8, r=4)
        for s in (1, -1): slab(hue_core, [(s * .08, .0), (s * .17, .06), (s * .18, .04), (s * .10, -.03)], .02, (0, -.165, .69), (6, 0, 0), GLOW, 0)
    bx(GOLD, (.30, .20, .035), (0, -.03, .795), (4, 0, 0))
    if art == 2: [cry((x, .13, z), (x * 1.6, .30, z + .19), .05) for x, z in ((.10, .70), (-.11, .68), (0, .60), (.02, .76))]
    if gate: slab(RED, [(-.17, .40), (.17, .40), (.20, -.02), (.10, -.10), (0, -.02), (-.10, -.10), (-.20, -.02)], .025, (0, .20, .36), (-10, 0, 0), SKIN)
    on('head'); bx(GUN_W if not big else GUN, (.18, .19, .19), (0, -.055, .90), (4, 0, 0), .82, bevel=.03); bx(GOLD, (.035, .21, .20), (0, -.06, .915), (4, 0, 0), .8); bx(GUN_D, (.15, .05, .075), (0, -.145, .855), (4, 0, 0), .8)
    c = CYA if wires else hue_core; [slab(c, [(s * .014, -.012), (s * .075, .018), (s * .078, -.012), (s * .02, -.032)], .02, (0, -.158, .905), (4, 0, 0), FIX if wires else GLOW, 0) for s in (1, -1)]
    if big and art == 11: bx(GOLD, (.06, .06, .10), (0, -.13, .99), taper=.3)
    for s, q in LR:
        if horns: horn(GOLD_D, [(s * .08, -.03, .95), (s * .19, -.03, .97), (s * .25, -.05, 1.06), (s * .22, -.07, 1.17)], [.05, .048, .036, .005], 7)
        if wires: horn(GUN_W, [(s * .07, .0, .97), (s * .10, .06, 1.10), (s * .07, .14, 1.22)], [.035, .024, .004], 5, METAL)
        on('arm' + q); A, E = at_('arm' + q), at_('fore' + q)
        lathe(GUN, [(.17, -.06), (.185, .0), (.13, .085), (0, .115)], A + Vector((s * .035, 0, .03)), (0, s * 28, 0), 8, bevel=.02); lathe(GOLD, [(.17, -.025), (.198, -.01), (.198, .015), (.17, .03)], A + Vector((s * .03, 0, -.02)), (0, s * 28, 0), 8, bevel=0)
        if art in (2, 14): horn(GOLD, [A + Vector((s * .09, 0, .11)), A + Vector((s * .15, 0, .24))], [.035, .004], 5, METAL)
        limb(CYA if wires else body, A, E + (E - A) * (0 if wires else .14), .025 if wires else .098, .02 if wires else .084, m=FIX if wires else SKIN)
        on('fore' + q); H = E + Vector((s * .03, -.045, -.17)); fat = 1.35 if art == 11 else 1.15 if big else 1.
        limb(GUN, E + Vector((0, 0, .03)), H, .075 * fat, .105 * fat, 8, METAL); limb(GOLD, E.lerp(H, .55), E.lerp(H, .72), .112 * fat, .114 * fat, 8, METAL)
        if art == 11: limb(hue_core, E.lerp(H, .75), E.lerp(H, 1.06), .125, .115, 8, GLOW); limb(GUN, E.lerp(H, 1.05), E.lerp(H, 1.22), .142, .12, 8, METAL)
        elif not (gate and s < 0): bx(GUN_D, (.13 * fat, .14 * fat, .12), H + Vector((0, -.01, -.045)), (15, 0, 0), .85); [bx(GUN, (.034, .05, .07), H + Vector((k * .04 * fat, -.075 * fat, -.07)), (15, 0, 0)) for k in (-1, 0, 1)]
        if gate and s > 0:                      # the gate it took with it, on the left arm
            g = [(-.19, -.36), (.19, -.36), (.19, .18), (.11, .28), (0, .33), (-.11, .28), (-.19, .18)]; O = H + Vector((.06, -.14, .06)); slab((.36, .25, .17), g, .05, O, (0, 0, 0), SKIN); slab(GUN, [(x * 1.13, z * 1.08) for x, z in g], .03, O + Vector((0, .025, 0)))
            for z in (-.26, -.02, .20): bx(GOLD, (.40, .075, .045), O + Vector((0, 0, z)))
            lathe(GOLD, [(.05, -.03), (.10, 0), (.05, .03)], O + Vector((0, -.03, .09)), (90, 0, 0), 6); el(hue_core, (.06, .03, .06), O + Vector((0, -.05, .09)), m=GLOW, n=6, r=4)
        if gate and s < 0:                      # and a crystal mace in the right
            limb(GOLD_D, H + Vector((0, .10, -.02)), H + Vector((0, -.26, -.04)), .026, m=METAL); bx(GUN_D, (.12, .12, .11), H, (0, 0, 0), .9); O = H + Vector((0, -.32, -.04)); el(CYA, (.085,) * 3, O, m=CRY, n=6, r=4)
            for d in ((1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1), (0, -1, 0), (.7, -.7, .4), (-.7, -.7, -.4)): cry(O, O + Vector(d).normalized() * .19, .05, VIO)
        on('leg' + q); L, K = at_('leg' + q), at_('shin' + q); limb(CYA if wires else body, L, K, .03 if wires else .095, .03 if wires else .075, m=FIX if wires else SKIN); bx(GUN, (.15, .16, .15), L + Vector((s * .012, -.015, -.06)), taper=1.1)
        on('shin' + q); limb(GUN, (K.x, 0, K.z), (K.x + s * .01, .01, .06), .075, .095, 8, METAL); bx(GOLD, (.09, .06, .09), (K.x, -.075, K.z), (0, 45, 0)); bx(GUN_D, (.18, .27, .09), (K.x + s * .01, -.045, .045), taper=.78)
        on('head')
    # worked armour: a second plate on each shoulder, lames on the belly, nails, vents, a skirt of plates
    if not wires:
        on('torso'); [bx(GUN if j % 2 else GUN_D, (.30 - j * .02, .06, .05), (0, -.135 + j * .012, .50 - j * .042), (16, 0, 0), 1.08) for j in range(3)]; studs(GOLD, [(x, -.165, z) for x in (.185, -.185) for z in (.74, .60)] + [(x, -.16, .77) for x in (.09, -.09)], .014)
        bx(GUN_W, (.05, .018, .10), (.0, -.172, .755), (6, 0, 0), .6)
        for s in (1, -1): slab(GOLD_D, [(s * .20, .0), (s * .21, .10), (s * .195, .10), (s * .185, .0)], .02, (0, -.155, .63), (6, 0, 0))
    on('head'); [bx(GUN_W, (.012, .018, .055), (x, -.172, .848), (4, 0, 0)) for x in (-.045, -.015, .015, .045)]; studs(GOLD, [(s * .085, -.13, z) for s in (1, -1) for z in (.955, .885)], .011, (90, 0, 0))
    for s, q in LR:
        on('arm' + q); A = at_('arm' + q); lathe(GUN_W, [(.115, -.02), (.125, .0), (.085, .055), (0, .07)], A + Vector((s * .075, 0, .105)), (0, s * 34, 0), 8, bevel=.012); studs(GOLD, [A + Vector((s * (.045 + .13 * math.cos(a)), -.165 * math.sin(a), .035 - .07 * math.cos(a))) for a in (.45, 1.1, 1.75)], .015)
        if not wires: lathe(GUN_D, [(.145, -.03), (.158, 0), (.14, .03)], A + Vector((s * .03, 0, -.075)), (0, s * 28, 0), 8, bevel=0)
        on('hips'); slab(GUN, [(-.07, 0), (.07, 0), (.085, -.13), (0, -.165), (-.085, -.13)], .024, (s * .175, -.02, .43), (4, 0, s * 78)); slab(GOLD, [(-.05, .0), (.05, .0), (.05, -.018), (-.05, -.018)], .032, (s * .178, -.02, .40), (4, 0, s * 78))
        on('shin' + q); K = at_('shin' + q); [bx(GUN, (.15 - j * .02, .05, .022), (K.x + s * .01, -.115 - j * .035, .095 - j * .018), (22, 0, 0)) for j in range(2)]
        on('head')


def sling():                                    # the armoured toad with a lit throat
    foe(3, 'sling', 'toad'); bone('body', 'root', (0, .08, .22)); bone('head', 'body', (0, -.10, .34)); bone('sac', 'head', (0, -.17, .24))
    for s, q in LR: bone('h' + q, 'body', (s * .24, .20, .22)); bone('i' + q, 'h' + q, (s * .33, .02, .24)); bone('f' + q, 'body', (s * .19, -.14, .26)); bone('g' + q, 'f' + q, (s * .30, -.18, .14))
    on('body'); el(HIDE, (.27, .33, .22), (0, .08, .28), (12, 0, 0), 12, 7); [lathe(c, [(r * .9, -.03), (r, 0), (r * .9, .03)], (0, y, .32), (102, 0, 0), 12) for y, r, c in ((.18, .262, GUN), (.05, .288, GOLD), (-.03, .285, GUN))]
    [cry((x, y, z), (x * 1.5, y + .08, z + h), .045) for x, y, z, h in ((.10, .20, .44, .16), (-.09, .24, .42, .14), (0, .10, .49, .17), (.02, .33, .36, .12))]
    on('head'); el(HIDE, (.24, .22, .15), (0, -.20, .37), (-8, 0, 0), 12, 6); el(HIDE_W, (.225, .20, .05), (0, -.235, .30), (-6, 0, 0), 12, 5); bx(GUN, (.17, .20, .05), (0, -.17, .50), (-14, 0, 0), .75); bx(GOLD, (.04, .23, .05), (0, -.19, .515), (-14, 0, 0))
    on('sac'); el(VIO, (.19, .16, .13), (0, -.21, .24), m=GLOW, n=10, r=6)
    for s, q in LR:
        on('head'); el(GUN, (.075, .075, .07), (s * .165, -.20, .475), m=METAL, n=8, r=5); el(EMB, (.05, .035, .042), (s * .18, -.255, .485), (0, 0, s * 25), n=6, r=4, m=FIX); bx((.05, .04, .08), (.014, .02, .06), (s * .19, -.285, .485), m=SKIN, bevel=0)
        on('h' + q); a, b = at_('h' + q), at_('i' + q); el(HIDE_D, (.09, .17, .13), a + Vector((s * .05, -.03, .01)), (0, s * 12, s * 20)); lathe(GOLD, [(0, -.03), (.07, 0), (0, .03)], a + Vector((s * .12, -.03, .06)), (0, 90, 0), 8)
        on('i' + q); limb(HIDE, b, (s * .33, .24, .07), .06, .045); bx(GUN_D, (.11, .26, .05), (s * .36, .12, .027), (0, 0, s * -18), .8)
        on('f' + q); a, b = at_('f' + q), at_('g' + q); limb(HIDE, a, b, .07, .05); on('g' + q); limb(GUN, b, (s * .29, -.25, .05), .05, .045, m=METAL); [horn(HIDE_W, [(s * .29, -.24, .035), (s * .29 + x, -.37, .02)], [.026, .012], 5) for x in (-.07, 0, .07)]
    # an old toad: warts, a scarred brow, stripes on the throat, nails in the bands
    q_ = random.Random(7); on('body')
    for _ in range(16): a, h = q_.uniform(-.2, 3.34), q_.uniform(.35, .85); el(HIDE_W if _ % 3 else GOLD_D, (.022,) * 3, (.265 * math.cos(a) * math.sin(h * 1.7), .10 + .31 * math.sin(a) * .8, .27 + .20 * math.cos(h * 1.3)), n=6, r=4)
    studs(GOLD, [(.29 * math.cos(a), .04, .32 + .285 * math.sin(a)) for a in (.35, .8, 1.25, 1.9, 2.35, 2.8)], .017, (0, 0, 0))
    on('head'); [el(HIDE_W, (.017,) * 3, (x, y, z), n=6, r=4) for x, y, z in ((.09, -.40, .375), (-.07, -.41, .38), (.15, -.35, .36), (-.15, -.34, .37), (.03, -.415, .35))]; [horn(HIDE_D, [(s * .02, -.40, .325), (s * .13, -.375, .33), (s * .215, -.25, .345)], [.012, .016, .010], 5) for s in (1, -1)]; [el(HIDE_D, (.012, .012, .010), (s * .032, -.415, .40), n=5, r=3) for s in (1, -1)]
    on('sac'); [horn(HIDE_W, [(-.15 + j * .02, -.27 - j * .022, .285 - j * .045), (0, -.345 + j * .004, .27 - j * .05), (.15 - j * .02, -.27 - j * .022, .285 - j * .045)], [.006, .011, .006], 4) for j in range(3)]


def geode(art=4):                               # a cracked stone egg full of light; the Mother is the same stone grown legs
    big = art == 15; foe(art, 'geode' if not big else 'mother', 'geode' if not big else 'crab'); H = .30 if not big else .46
    bone('body', 'root', (0, 0, H))
    if not big:
        bone('lidL', 'body', (.16, .06, .36)); bone('lidR', 'body', (-.16, .06, .36)); [bone(f'l{i}', 'body', (x, y, .16)) for i, (x, y) in enumerate(((.20, -.17), (-.20, -.17), (.20, .18), (-.20, .18)))]
        on('body'); lathe((.30, .29, .38), [(0, -.20), (.24, -.17), (.36, -.03), (.35, .06), (.27, .10), (0, .04)], (0, 0, .28), n=9, m=SKIN, bevel=.03); lathe(GOLD, [(.335, -.02), (.372, 0), (.335, .02)], (0, 0, .26), n=9); el(VIO, (.25, .25, .08), (0, 0, .36), m=GLOW, n=9, r=4)
        [cry((x * .5, y * .5, .34), (x, y, z), r, c) for x, y, z, r, c in ((0, 0, .80, .085, CYA), (.13, -.05, .67, .07, VIO), (-.15, -.02, .70, .07, VIO), (.03, -.16, .58, .06, CYA), (-.05, .15, .66, .065, VIO), (.17, .12, .56, .05, CYA), (-.17, -.15, .52, .05, VIO))]
        for s, q in LR:
            on('lid' + q); el((.36, .34, .44), (.17, .30, .20), (s * .235, .03, .40), (0, s * 22, 0), 8, 5); el(GOLD_D, (.10, .20, .09), (s * .315, .03, .46), (0, s * 40, 0), 7, 4, METAL); bx(GOLD, (.05, .10, .10), (s * .33, -.12, .42), (0, s * 22, s * -30))
            on('body'); slab(EMB, [(s * .03, 0), (s * .11, .03), (s * .11, -.02), (s * .04, -.035)], .03, (0, -.345, .235), (-14, 0, 0), FIX, 0)
        for i in range(4): on(f'l{i}'); a = at_(f'l{i}'); el((.27, .26, .34), (.10, .11, .09), a, n=8, r=5); lathe((.34, .32, .42), [(0, 0), (.095, .01), (.085, .10), (0, .13)], (a.x * 1.12, a.y * 1.12, 0), n=7, m=SKIN); [horn((.20, .19, .27), [(a.x * 1.12 + x, a.y * 1.12 - .07, .05), (a.x * 1.12 + x * 1.3, a.y * 1.12 - .125, .012)], [.022, .006], 5) for x in (-.045, 0, .045)]
        q_ = random.Random(9); on('body'); studs(GOLD_D, [(.362 * math.cos(a), .362 * math.sin(a), .262) for a in (math.tau * k / 14 for k in range(14))], .016, (0, 0, 0)); [cry((.31 * math.cos(a), .31 * math.sin(a), .20), (.43 * math.cos(a), .43 * math.sin(a), .22 + q_.uniform(0, .10)), .032, CYA if k % 2 else VIO) for k, a in ((k, math.radians(d)) for k, d in enumerate((20, 75, 130, 200, 335)))]
        return
    bone('head', 'body', (0, -.36, .46)); bone('jaw', 'head', (0, -.42, .36)); leg4 = ((.33, -.26), (-.33, -.26), (.35, .24), (-.35, .24))
    for i, (x, y) in enumerate(leg4): bone(f'l{i}', 'body', (x, y, .42)); bone(f's{i}', f'l{i}', (x * 1.55, y * 1.25, .46))
    on('body'); el((.31, .27, .42), (.40, .44, .27), (0, .03, .50), (4, 0, 0), 12, 7); [lathe(c, [(r * .92, -.035), (r, 0), (r * .92, .035)], (0, y, .52), (94, 0, 0), 12) for y, r, c in ((-.18, .385, GOLD_D), (.03, .43, GOLD), (.24, .37, GOLD_D))]; el(VIO, (.27, .30, .10), (0, .05, .72), m=GLOW, n=10, r=4)
    [cry((x * .55, y * .6 + .04, .70), (x, y, z), r, c) for x, y, z, r, c in ((0, .08, 1.30, .12, CYA), (.20, .02, 1.12, .095, VIO), (-.22, .06, 1.16, .10, VIO), (.08, -.16, 1.02, .08, CYA), (-.10, -.18, .98, .075, VIO), (.13, .30, 1.08, .09, VIO), (-.15, .32, 1.02, .085, CYA), (.34, .18, .94, .07, CYA), (-.34, -.08, .92, .07, CYA))]
    on('head'); el(GUN, (.19, .17, .15), (0, -.44, .47), n=9, r=5, m=METAL); bx(GOLD, (.05, .20, .07), (0, -.47, .60), (16, 0, 0), .6); [slab(CYA, [(s * .03, -.01), (s * .13, .035), (s * .135, -.015), (s * .04, -.04)], .03, (0, -.60, .50), (0, 0, 0), FIX, 0) for s in (1, -1)]; on('jaw'); bx(GUN_D, (.20, .16, .06), (0, -.52, .35), (-6, 0, 0), .8); [horn(BONE_, [(x, -.58, .37), (x, -.60, .43)], [.022, .004], 5) for x in (-.06, 0, .06)]
    for i in range(4):
        s = 1 if i % 2 == 0 else -1; a, k = at_(f'l{i}'), at_(f's{i}'); on(f'l{i}'); limb(HIDE_D, a, k, .11, .10); el(GOLD_D, (.12, .12, .11), k, n=8, r=5, m=METAL)
        on(f's{i}'); f = Vector((k.x * 1.08, k.y * 1.18, .06)); limb((.36, .31, .47), k, f, .115, .15, 8); lathe(GOLD, [(.14, -.03), (.165, 0), (.14, .03)], k.lerp(f, .62), n=8); lathe(GUN_D, [(.17, 0), (.18, .04), (.13, .12)], (f.x, f.y, 0), n=8); cry(k + Vector((0, 0, .06)), k + Vector((s * .07, 0, .24)), .05, CYA); [horn(GUN_W, [(f.x + x, f.y - .13, .05), (f.x + x * 1.3, f.y - .22, .01)], [.035, .006], 5, METAL) for x in (-.09, 0, .09)]


def wisp():                                     # an eye in a brass socket, wrapped in fire
    foe(5, 'wisp', 'wisp'); bone('body', 'root', (0, 0, .46)); bone('eye', 'body', (0, 0, .46)); bone('lidT', 'body', (0, 0, .46)); bone('lidB', 'body', (0, 0, .46))
    N = 9
    for i in range(N): a = math.pi * 2 * i / N; bone(f'f{i}', 'body', (.17 * math.cos(a), .06 + .10 * math.sin(a), .44))
    on('eye'); el(BONE_, (.17, .17, .17), (0, 0, .46), n=12, r=7); el(VIO, (.10, .05, .10), (0, -.125, .535), (-32, 0, 0), m=GLOW, n=10, r=4); el((.05, .02, .09), (.024, .02, .08), (0, -.158, .555), (-32, 0, 0), n=6, r=4)
    on('lidT'); el(GOLD, (.205, .205, .205), (0, 0, .46), (-52, 0, 0), 12, 4, METAL, .60, 1.); on('lidB'); el(GUN, (.20, .20, .20), (0, 0, .46), (24, 0, 0), 12, 4, METAL, 0, .36)
    on('body'); [horn(GUN, [(s * .19, 0, .46), (s * .30, .02, .50), (s * .33, 0, .60)], [.045, .035, .005], 6, METAL) for s in (1, -1)]
    for i in range(N):
        on(f'f{i}'); a = math.pi * 2 * i / N; c, s = math.cos(a), math.sin(a); h = .62 if s > .3 else .42 if s > -.4 else .24; b = Vector((.17 * c, .06 + .10 * s, .42)); out = .16 if s > .3 else .24
        col = VIO if i % 3 else EMB
        horn(col, [b + Vector((0, 0, -.10)), b + Vector((c * out * .7, .05 * s, h * .22)), b + Vector((c * out * .85, .06, h * .60)), b + Vector((c * out * .35, .08, h))], [.05, .095, .062, .004], 6, GLOW if i % 3 else FIX)
    on('body'); studs(GOLD, [(.205 * math.cos(a), .205 * math.sin(a), .455) for a in (math.tau * k / 10 for k in range(10))], .016, (0, 0, 0)); lathe(GOLD_D, [(.20, -.014), (.218, 0), (.20, .014)], (0, 0, .43), (0, 0, 0), 14, bevel=0)
    on('eye'); [horn(VIO, [(.15 * math.cos(a), -.05, .50 + .13 * math.sin(a)), (.115 * math.cos(a), -.115, .53 + .09 * math.sin(a))], [.004, .006], 4, GLOW) for a in (math.tau * k / 9 for k in range(9))]
    on('lidT'); [slab(GOLD_D, [(-.012, 0), (.012, 0), (.004, .05), (-.004, .05)], .012, (.18 * math.sin(a), -.06 - .10 * math.cos(a), .60), (-30, 0, math.degrees(a))) for a in (-.9, -.45, 0, .45, .9)]


def shield():                                   # a gothic knight behind a tower shield
    foe(6, 'shield', 'biped'); biped(.42, .185, .74, .085, .80, el_=(.05, -.02))
    on('hips'); el(GUN_D, (.14, .11, .10), (0, 0, .42)); lathe(GOLD, [(.14, -.025), (.152, 0), (.14, .025)], (0, 0, .47), n=10); [slab(c, [(-.055, 0), (.055, 0), (.075, -.22), (0, -.26), (-.075, -.22)], .02, (x, y, .46), (r, 0, z), m) for x, y, r, z, c, m in ((0, -.115, 9, 0, HIDE, SKIN), (.12, 0, 8, 90, GUN, METAL), (-.12, 0, 8, -90, GUN, METAL), (0, .115, -9, 0, HIDE, SKIN))]
    on('torso'); lathe(GUN, [(.115, -.15), (.13, -.08), (.185, .06), (.16, .15), (.07, .18)], (0, 0, .62), n=10, bevel=.015); bx(GOLD, (.035, .06, .24), (0, -.155, .63), (10, 0, 0)); el(VIO, (.034, .03, .045), (0, -.18, .69), m=GLOW, n=6, r=4)
    slab(HIDE_D, [(-.13, 0), (.13, 0), (.20, -.46), (.09, -.52), (0, -.46), (-.10, -.53), (-.20, -.45)], .022, (0, .145, .75), (-12, 0, 0), SKIN)
    on('head'); lathe(GUN_W, [(.085, -.08), (.105, -.02), (.10, .06), (.05, .13), (0, .16)], (0, -.01, .90), n=8, bevel=.012); bx(GUN_D, (.15, .04, .045), (0, -.10, .905)); bx(VIO, (.13, .02, .022), (0, -.122, .907), m=GLOW, bevel=0); bx(GOLD, (.024, .20, .10), (0, .0, 1.02), (-6, 0, 0), .7); horn(HIDE_W, [(0, .04, 1.05), (0, .17, 1.05), (0, .24, .92), (0, .24, .80)], [.03, .055, .05, .01], 6)
    for s, q in LR:
        on('arm' + q); A, E = at_('arm' + q), at_('fore' + q); lathe(GUN, [(.10, -.05), (.115, .0), (.07, .06), (0, .075)], A + Vector((s * .03, 0, .02)), (0, s * 30, 0), 8); lathe(GOLD, [(.10, -.012), (.122, 0), (.10, .015)], A + Vector((s * .025, 0, -.015)), (0, s * 30, 0), 8, bevel=0); limb(GUN_D, A, E, .045, .04, m=METAL)
        on('fore' + q); H = E + Vector((s * .0, -.15, -.02)); limb(GUN, E, H, .045, .055, m=METAL); el(GUN_D, (.05, .05, .05), H, n=7, r=4, m=METAL)
        if s > 0:
            g = [(-.15, -.34), (0, -.42), (.15, -.34), (.17, .20), (.10, .28), (0, .33), (-.10, .28), (-.17, .20)]; O = Vector((.13, H.y - .08, .50)); slab(GUN_D, g, .045, O, (0, 0, 8)); slab(GOLD, [(x * 1.1, z * 1.06) for x, z in g], .028, O + Vector((0, .02, 0)), (0, 0, 8))
            for p in ([(-.012, -.28), (.012, -.28), (.012, .18), (-.012, .18)], [(-.09, .03), (.09, .03), (.09, .055), (-.09, .055)]): slab(CYA, p, .06, O, (0, 0, 8), FIX, 0)
            lathe(VIO, [(.0, -.02), (.05, 0), (0, .03)], O + Vector((.0, -.03, .04)), (90, 0, 0), 6, GLOW, 0)
        else: slab(GUN_W, [(-.032, 0), (.032, 0), (.026, .50), (0, .60), (-.026, .50)], .016, H + Vector((0, -.04, 0)), (78, 0, 0)); bx(VIO, (.012, .42, .024), H + Vector((0, -.29, .055)), (-12, 0, 0), m=GLOW, bevel=0); bx(GOLD, (.16, .035, .04), H + Vector((0, -.04, .01))); limb(GOLD_D, H + Vector((0, -.03, 0)), H + Vector((0, .08, -.02)), .018, m=METAL)
        on('leg' + q); L, K = at_('leg' + q), at_('shin' + q); limb(GUN_D, L, K, .065, .05, m=METAL); on('shin' + q); limb(GUN, K, (K.x, .01, .05), .05, .052, m=METAL); bx(GOLD, (.055, .05, .07), (K.x, -.045, K.z), (0, 45, 0)); bx(GUN_D, (.09, .20, .06), (K.x, -.045, .03), taper=.7)
    # mail under the plate, a belt with a pouch, vents in the helm, nails round the shield, a plume cut in locks
    on('torso'); [lathe(GUN_W if j % 2 else GUN_D, [(.128 + j * .004, -.012), (.142 + j * .004, 0), (.128 + j * .004, .012)], (0, 0, .535 - j * .022), n=10, bevel=0) for j in range(3)]; studs(GOLD, [(s * .10, -.145, z) for s in (1, -1) for z in (.72, .65)], .011)
    on('hips'); bx(LEATH, (.07, .055, .08), (-.115, -.085, .43), (0, 0, -30), .9); bx(GOLD, (.055, .03, .05), (0, -.14, .47))
    on('head'); [bx(GUN_D, (.008, .012, .04), (x, -.112, .855), (0, 0, 0), bevel=0) for x in (-.045, -.022, .022, .045)]; studs(GOLD, [(s * .088, -.06, .935) for s in (1, -1)], .013, (90, 0, 0)); tufts(HIDE_W, [((x, .06 + k * .05, 1.05 - k * .02), (x * 2.2, .19 + k * .05, .98 - k * .06)) for k in range(4) for x in (-.012, .012)], .024)
    on('foreL'); O = Vector((.13, at_('foreL').y - .15 - .08, .50)); studs(GOLD, [O + Vector((x * math.cos(.14), -.026 + x * math.sin(.14), z)) for x, z in ((.13, .16), (-.13, .16), (.12, -.05), (-.12, -.05), (.11, -.27), (-.11, -.27), (0, .28), (0, -.36))], .014)
    for s, q in LR: on('shin' + q); K = at_('shin' + q); bx(GUN_W, (.022, .02, .20), (K.x, -.052, .19), (0, 0, 0), .8); on('arm' + q); lathe(GUN_D, [(.085, -.02), (.095, 0), (.08, .02)], at_('arm' + q) + Vector((s * .03, 0, -.05)), (0, s * 30, 0), 8, bevel=0)


def beetle(art=8):                              # a siege beetle; the Tyrant wears blades for a shell
    big = art == 16; foe(art, 'beetle' if not big else 'tyrant', 'bug'); bone('body', 'root', (0, 0, .30)); bone('head', 'body', (0, -.32, .32)); bone('manL', 'head', (.08, -.46, .28)); bone('manR', 'head', (-.08, -.46, .28)); bone('wingL', 'body', (.03, -.18, .52)); bone('wingR', 'body', (-.03, -.18, .52))
    for i in range(6): s = 1 if i % 2 == 0 else -1; y = (-.24, .02, .28)[i // 2]; bone(f'l{i}', 'body', (s * .22, y, .28)); bone(f's{i}', f'l{i}', (s * .40, y * 1.35, .36))
    on('body'); el(HIDE_D, (.27, .40, .17), (0, .03, .30), n=12, r=6); el(VIO, (.21, .31, .20), (0, .05, .36), m=GLOW, n=10, r=6)
    lathe(GOLD, [(.19, -.05), (.245, -.03), (.262, .02), (.25, .07), (.20, .10)], (0, -.25, .355), (84, 0, 0), 12); lathe(GUN_D, [(.13, -.10), (.155, -.04), (.19, .02), (.17, .06)], (0, -.31, .345), (86, 0, 0), 12)   # a curved collar and a neck in it
    for s, q in LR:
        on('wing' + q)
        for j in range(4):
            y, r = -.10 + j * .135, (.27, .30, .28, .20)[j]; el(SHELL if j % 2 else GUN, (r, .12, r * .92), (s * .025, y, .34), (-14, 0, s * -4), 10, 5, METAL)
            if big: slab(GUN_W, [(0, 0), (.13, .04), (.20, .30), (.06, .13)], .03, (s * .12, y + .02, .54), (-32, 0, 0 if s > 0 else 180)); limb(GOLD, (s * (.10 + r * .4), y, .55 - j * .02), (s * (.04 + r * .9), y, .40), .022, m=METAL)
            else: cry((s * .10, y, .52), (s * .17, y + .07, .74 - abs(j - 1) * .06), .055, VIO if j % 2 else CYA); cry((s * .21, y + .02, .46), (s * .33, y + .07, .58), .042, CYA if j % 2 else VIO)
        on('head'); el(EMB if big else VIO, (.03, .04, .03), (s * .115, -.44, .37), m=FIX if big else GLOW, n=6, r=4)
        on('man' + q); w = 1.45 if big else 1.; horn(GOLD if big else GUN_W, [(s * .08, -.45, .28), (s * .17 * w, -.56 * (1.04 if big else 1), .27), (s * .13 * w, -.68 * (1.1 if big else 1), .28), (s * .03, -.72 * (1.16 if big else 1), .29)], [.045, .045, .032, .004], 6, METAL)
    on('head'); el(GUN, (.17, .15, .13), (0, -.40, .33), n=10, r=5, m=METAL); bx(GOLD, (.05, .24, .05), (0, -.41, .455), (12, 0, 0), .7)
    if big: horn(GUN_W, [(0, -.42, .44), (0, -.58, .56), (0, -.62, .78)], [.07, .05, .005], 6, METAL)
    for i in range(6):
        s = 1 if i % 2 == 0 else -1; a, k = at_(f'l{i}'), at_(f's{i}'); on(f'l{i}'); limb(HIDE, a, k, .055, .05); el(GOLD_D, (.058,) * 3, k, n=7, r=4, m=METAL); on(f's{i}'); f = (k.x * 1.22, k.y * 1.12, 0); limb(GUN, k, f, .05, .012, 6, METAL, .055)
    # feelers, thorns on the legs, seams and nails in the collar
    on('head'); [horn(GOLD_D, [(s * .07, -.47, .41), (s * .16, -.60, .52), (s * .24, -.66, .50)], [.013, .010, .004], 5, METAL) for s in (1, -1)]; [el(EMB, (.016,) * 3, (s * .245, -.665, .50), n=6, r=4, m=FIX) for s in (1, -1)]; [lathe(GUN_D, [(r, -.007), (r + .008, 0), (r, .007)], (0, y, .33), (90, 0, 0), 12, bevel=0) for y, r in ((-.33, .148), (-.42, .160))]
    on('body'); studs(GOLD_D, [(.232 * math.cos(a), -.295, .362 + .232 * math.sin(a)) for a in (math.radians(d) for d in (20, 45, 70, 110, 135, 160))], .017)
    for i in range(6): s = 1 if i % 2 == 0 else -1; a, k = at_(f'l{i}'), at_(f's{i}'); on(f'l{i}'); [horn(BONE_, [a.lerp(k, t) + Vector((0, 0, .03)), a.lerp(k, t) + Vector((s * .02, 0, .085))], [.014, .002], 4) for t in (.4, .7)]; on(f's{i}'); [horn(GOLD_D, [k + Vector((s * .035, 0, -.07 - j * .07)), k + Vector((s * .085, 0, -.06 - j * .07))], [.013, .002], 4, METAL) for j in range(2)]


def imp():                                      # a gaunt flyer: ribbed wings, whip tail
    foe(9, 'imp', 'flyer'); biped(.42, .11, .66, .05, .72, el_=(.05, -.03)); bone('tail', 'hips', (0, .06, .40)); bone('tail2', 'tail', (0, .20, .28))
    for s, q in LR: bone('wing' + q, 'torso', (s * .05, .08, .66)); bone('tip' + q, 'wing' + q, (s * .36, .12, .92))
    on('hips'); el(HIDE_D, (.075, .065, .07), (0, 0, .42)); slab(RED, [(-.04, 0), (.04, 0), (0, -.16)], .015, (0, -.07, .42), (6, 0, 0), SKIN); on('torso'); el(HIDE, (.10, .08, .14), (0, 0, .58)); [limb(GOLD, (-.08, -.06, z), (.08, -.06, z), .014, m=METAL, n=5) for z in (.56, .61)]; el(VIO, (.03, .025, .04), (0, -.085, .645), m=GLOW, n=6, r=4)
    on('head'); el(HIDE, (.075, .085, .085), (0, -.03, .80)); horn(HIDE, [(0, -.08, .79), (0, -.20, .755)], [.045, .012], 6); slab(GUN, [(-.05, .06), (.05, .06), (.03, -.02), (0, -.04), (-.03, -.02)], .03, (0, -.10, .82), (-20, 0, 0))
    on('tail'); limb(HIDE_D, (0, .05, .40), (0, .20, .28), .028, .02); on('tail2'); limb(HIDE_D, (0, .20, .28), (0, .36, .30), .02, .012); cry((0, .34, .295), (0, .47, .34), .035)
    for s, q in LR:
        on('head'); el(VIO, (.018, .02, .013), (s * .04, -.105, .81), m=GLOW, n=5, r=3); horn(GOLD_D, [(s * .05, -.01, .86), (s * .10, .03, .94), (s * .09, .02, 1.04)], [.024, .018, .003], 5); horn(HIDE_W, [(s * .06, -.01, .80), (s * .16, .05, .86)], [.024, .003], 4)
        on('wing' + q); a, b = at_('wing' + q), at_('tip' + q); limb(GUN, a, b, .026, .02, m=METAL); web = (.44, .24, .60)
        def web_(ps, col=web): bm = bmesh.new(); vs = [bm.verts.new(p) for p in ps]; bm.faces.new(vs); bm2 = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)); [setattr(v, 'co', v.co + Vector((0, .012, 0))) for v in bm2['geom'] if isinstance(v, bmesh.types.BMVert)]; put(finish(bm, 'w', col, **kw(SKIN, 0)))
        web_([a, b, (s * .33, .13, .52), (s * .20, .11, .58), (s * .07, .09, .48)]); limb(GOLD, b, (s * .33, .13, .52), .011, .006, m=METAL, n=5); limb(VIO, a, (s * .20, .112, .58), .009, .005, m=GLOW, n=4)
        on('tip' + q); web_([b, (s * .74, .20, .96), (s * .60, .17, .66), (s * .47, .15, .70), (s * .33, .13, .52)]); limb(GUN, b, (s * .74, .20, .96), .02, .006, m=METAL); limb(GOLD, b, (s * .60, .17, .66), .011, .006, m=METAL, n=5); horn(BONE_, [b, b + Vector((s * .01, -.03, .10))], [.016, .002], 4)
        on('arm' + q); A, E = at_('arm' + q), at_('fore' + q); limb(HIDE, A, E, .03, .024); lathe(GUN, [(.045, -.02), (.05, 0), (0, .04)], A, (0, s * 30, 0), 7); on('fore' + q); limb(GUN_D, E, E + Vector((0, -.08, -.07)), .026, .028, m=METAL); [horn(VIO, [E + Vector((x, -.085, -.075)), E + Vector((x * 1.4, -.14, -.12))], [.011, .002], 4, GLOW) for x in (-.02, 0, .02)]
        on('leg' + q); L, K = at_('leg' + q), at_('shin' + q); limb(HIDE, L, K + Vector((0, -.05, 0)), .04, .028); on('shin' + q); limb(HIDE_D, K + Vector((0, -.05, 0)), (K.x, .06, .06), .028, .02); [horn(GUN_W, [(K.x, .05, .06), (K.x + x, -.04, .02)], [.018, .003], 4, METAL) for x in (-.03, .03)]
    on('torso'); [horn(HIDE_W, [(s * .015, -.082, .53), (s * .075, -.055, .515 + j * .028), (s * .09, .02, .53 + j * .028)], [.008, .010, .004], 4) for s in (1, -1) for j in range(2)]; tufts(HIDE_D, [((.07 * math.cos(a), .06 * math.sin(a), .705), (.13 * math.cos(a), .11 * math.sin(a), .655)) for a in (math.tau * k / 9 for k in range(9))], .024)
    on('head'); [horn(HIDE_W, [(s * .02, -.115, .845), (s * .055, -.105, .85)], [.010, .005], 4) for s in (1, -1)]; [horn(BONE_, [(s * .018, -.13, .765), (s * .02, -.135, .735)], [.007, .001], 4) for s in (1, -1)]; [lathe(GOLD, [(.020, -.005), (.026, 0), (.020, .005)], (s * .085, .02, .92), (0, s * 40, 0), 7, bevel=0) for s in (1, -1)]
    on('tail'); [horn(HIDE_W, [(0, .10 + j * .04, .375 - j * .035), (0, .13 + j * .04, .405 - j * .035)], [.012, .002], 4) for j in range(3)]


def spider():
    foe(10, 'spider', 'bug'); bone('body', 'root', (0, 0, .34)); bone('head', 'body', (0, -.16, .34)); bone('manL', 'head', (.04, -.27, .30)); bone('manR', 'head', (-.04, -.27, .30)); bone('abd', 'body', (0, .12, .38))
    for i in range(8): s = 1 if i % 2 == 0 else -1; a = (-48, -16, 18, 50)[i // 2]; c, d = math.cos(math.radians(a)), math.sin(math.radians(a)); bone(f'l{i}', 'body', (s * .11 * c, .11 * d - .02, .34)); bone(f's{i}', f'l{i}', (s * .36 * c, .36 * d - .02, .62))
    on('body'); el(GUN, (.14, .16, .10), (0, 0, .35), n=10, r=5, m=METAL); lathe(GOLD, [(.10, 0), (.12, .02), (.05, .06), (0, .07)], (0, 0, .42), n=8)
    on('head'); el(HIDE_D, (.11, .11, .09), (0, -.20, .345), n=9, r=5); bx(GUN_W, (.12, .10, .04), (0, -.20, .425), (14, 0, 0), .7); [el(VIO, (r, r, r), (x, -.295 + abs(x) * .35, z), m=GLOW, n=6, r=4) for x, z, r in ((.03, .37, .024), (-.03, .37, .024), (.07, .385, .018), (-.07, .385, .018), (.05, .33, .014), (-.05, .33, .014))]
    on('abd'); el(HIDE, (.19, .23, .18), (0, .29, .45), (18, 0, 0), 12, 7); el(VIO, (.13, .13, .05), (0, .27, .61), (18, 0, 0), m=GLOW, n=8, r=4); [lathe(c, [(r * .93, -.022), (r, 0), (r * .93, .022)], (0, y, z), (108, 0, 0), 12) for y, z, r, c in ((.18, .43, .175, GOLD), (.30, .465, .20, GUN), (.40, .48, .165, GOLD))]; [cry((x, y, .58), (x * 1.8, y + .07, z), .042) for x, y, z in ((.05, .22, .78), (-.06, .28, .80), (.03, .36, .72))]
    for s, q in LR: on('man' + q); horn(BONE_, [(s * .04, -.27, .31), (s * .065, -.33, .25), (s * .025, -.36, .17)], [.03, .024, .003], 6)
    for i in range(8): a, k = at_(f'l{i}'), at_(f's{i}'); on(f'l{i}'); limb(HIDE, a, k, .036, .03); el(GOLD, (.042,) * 3, k, n=6, r=4, m=METAL); on(f's{i}'); f = Vector((k.x * 1.62, (k.y + .02) * 1.62, 0)); limb(GUN, k, k.lerp(f, .55), .034, .028, m=METAL); limb(VIO, k.lerp(f, .55), k.lerp(f, .62), .032, .03, m=GLOW); limb(GUN_D, k.lerp(f, .62), f, .028, .004, m=METAL)
    # bristles on every leg, a sigil on the back
    on('abd'); tufts(HIDE_D, [((.17 * math.cos(a), .30 + .20 * math.sin(a) * .5, .47 + .10 * abs(math.sin(a))), (.235 * math.cos(a), .36 + .27 * math.sin(a) * .5, .47 + .13 * abs(math.sin(a)))) for a in (math.tau * k / 14 for k in range(14))], .020)
    for i in range(8): s = 1 if i % 2 == 0 else -1; a, k = at_(f'l{i}'), at_(f's{i}'); on(f'l{i}'); tufts(HIDE_W, [(a.lerp(k, t) + Vector((0, 0, .025)), a.lerp(k, t + .06) + Vector((0, .0, .085))) for t in (.3, .5, .7)], .013); on(f's{i}'); f = Vector((k.x * 1.62, (k.y + .02) * 1.62, 0)); [horn(GOLD_D, [k.lerp(f, t), k.lerp(f, t - .04) + Vector((s * .05, 0, 0))], [.010, .002], 4, METAL) for t in (.2, .38)]
    on('body'); studs(GOLD, [(.10 * math.cos(a), .115 * math.sin(a), .43) for a in (math.tau * k / 8 for k in range(8))], .013, (0, 0, 0))


def serpent():                                  # a linked iron snake; the game lays the links along its trail
    foe(12, 'serpent', 'snake'); N = 13
    for i in range(N): bone(f'c{i}', 'root', (0, i * .115, .10))
    bone('head', 'root', (0, 0, .10)); bone('jaw', 'head', (0, -.03, .06))
    for i in range(N):
        on(f'c{i}'); r = .115 * (1 if i < 7 else 1 - (i - 6) * .115); y = i * .115
        lathe(GUN if i % 2 else SHELL, [(r * .72, -.065), (r, -.035), (r * 1.02, .03), (r * .8, .06)], (0, y, .10), (-90, 0, 0), 9, bevel=.01); lathe(VIO, [(r * .74, -.02), (r * .80, 0), (r * .74, .02)], (0, y + .062, .10), (-90, 0, 0), 9, GLOW, 0)
        if i < 10: bx(GOLD, (.034, .10, .05), (0, y, .10 + r * .98), (0, 0, 0), .5)
        if i == N - 1: horn(GOLD, [(0, y + .03, .10), (0, y + .20, .13)], [.045, .004], 6, METAL)
    on('head'); el(GUN, (.14, .19, .085), (0, -.10, .13), n=10, r=5, m=METAL); bx(GUN_W, (.13, .22, .05), (0, -.14, .195), (10, 0, 0), .7); bx(GOLD, (.03, .28, .03), (0, -.12, .225), (10, 0, 0)); [el(EMB, (.022, .038, .024), (s * .105, -.17, .165), (0, 0, s * 20), m=FIX, n=6, r=4) for s in (1, -1)]
    [horn(GOLD_D, [(s * .09, .0, .18), (s * .17, .10, .22), (s * .17, .22, .29)], [.04, .03, .003], 6) for s in (1, -1)]; [horn(BONE_, [(s * .055, -.24, .10), (s * .05, -.25, .02)], [.018, .003], 5) for s in (1, -1)]
    on('jaw'); bx(GUN_D, (.17, .22, .04), (0, -.12, .055), taper=.8); el(VIO, (.05, .12, .02), (0, -.13, .085), m=GLOW, n=7, r=4)
    for i in range(N - 1): on(f'c{i}'); r = .115 * (1 if i < 7 else 1 - (i - 6) * .115); y = i * .115; [slab(GUN_W, [(-.028, 0), (.028, 0), (0, .055)], .012, (s * r * .96, y - .01, .12), (0, 0, s * 90)) for s in (1, -1)]; studs(GOLD, [(s * r * .68, y, .10 + r * .74) for s in (1, -1)], .012, (0, 0, 0))
    on('head'); [bx(GUN_D, (.05, .012, .012), (s * .05, -.262, .15), (0, 0, s * -30)) for s in (1, -1)]; [horn(GOLD_D, [(s * .125, -.03 - j * .06, .15), (s * .185, .02 - j * .06, .16)], [.022, .003], 5) for s in (1, -1) for j in range(2)]; studs(GOLD, [(s * .055, -.05 - j * .08, .222) for s in (1, -1) for j in range(3)], .010, (0, 0, 0))


def jelly():                                    # a cathedral dome adrift on lit cables
    foe(13, 'jelly', 'jelly'); bone('body', 'root', (0, 0, .78)); bone('rim', 'body', (0, 0, .70)); bone('core', 'body', (0, 0, .70)); N = 8
    for i in range(N): a = math.pi * 2 * (i + .5) / N; r = .20; c, s = r * math.cos(a), r * math.sin(a); bone(f't{i}', 'rim', (c, s, .66)); bone(f'u{i}', f't{i}', (c * 1.15, s * 1.15, .42)); bone(f'v{i}', f'u{i}', (c * 1.05, s * 1.05, .22))
    on('body'); lathe((.36, .56, .60), [(.30, 0), (.315, .06), (.27, .19), (.15, .28), (0, .31)], (0, 0, .70), n=16, bevel=0, m=METAL); lathe(GOLD, [(.05, .28), (.07, .31), (0, .42)], (0, 0, .70), n=8)
    for i in range(8): a = math.pi * 2 * i / 8; put(tube('rib', [(rr * math.cos(a), rr * math.sin(a), .70 + z) for rr, z in ((.32, .02), (.325, .08), (.28, .195), (.16, .285), (.05, .315))], .017, GOLD, n=5, **kw(METAL, 0)))
    for i in range(8): a = 360 * (i + .5) / 8; slab(CYA, [(-.045, 0), (.045, 0), (.045, .06), (0, .11), (-.045, .06)], .02, (.292 * math.cos(math.radians(a)), .292 * math.sin(math.radians(a)), .745), (-14, 0, a + 90), FIX, 0)
    on('rim'); lathe(GOLD, [(.30, -.025), (.345, 0), (.30, .03)], (0, 0, .69), n=16); on('core'); el(VIO, (.17, .17, .16), (0, 0, .62), m=GLOW, n=10, r=6)
    for i in range(N):
        a, b, c = at_(f't{i}'), at_(f'u{i}'), at_(f'v{i}'); on(f't{i}'); limb(GUN if i % 2 else VIO, a, b, .034, .028, m=METAL if i % 2 else GLOW); on(f'u{i}'); limb(VIO if i % 2 else HIDE, b, c, .027, .021, m=GLOW if i % 2 else SKIN); on(f'v{i}'); limb(HIDE if i % 2 else CYA, c, c + Vector((0, 0, -.20)), .021, .004, m=SKIN if i % 2 else FIX)
    on('rim'); studs(GOLD_D, [(.338 * math.cos(a), .338 * math.sin(a), .705) for a in (math.tau * k / 16 for k in range(16))], .016, (0, 0, 0)); [horn(GOLD_D, [(.33 * math.cos(a), .33 * math.sin(a), .68), (.35 * math.cos(a), .35 * math.sin(a), .60)], [.018, .003], 5, METAL) for a in (math.tau * k / 16 for k in range(16))]
    for i in range(N): b, c = at_(f'u{i}'), at_(f'v{i}'); on(f'u{i}'); lathe(GOLD, [(.030, -.012), (.042, 0), (.030, .012)], b, n=8, bevel=0); on(f'v{i}'); lathe(GOLD_D, [(.022, -.009), (.032, 0), (.022, .009)], c, n=7, bevel=0)


def smith():                                    # the forge spirit: a broad smith with an ember beard, his hammer, his tongs and the blade on the anvil
    # Arms and legs are modelled hanging straight, each with a bone at its end: foes3d.ts sets hands and feet by where they must be.
    foe(20, 'smith', 'smith'); bone('hips', 'root', (0, .24, .40)); bone('torso', 'hips', (0, .24, .50)); bone('head', 'torso', (0, .15, .98)); bone('beard', 'head', (0, .06, .97)); bone('apron', 'hips', (0, .10, .44)); bone('blade', 'root', (0, -.24, .447))
    for s, q in LR:
        bone('arm' + q, 'torso', (s * .27, .19, .86)); bone('fore' + q, 'arm' + q, (s * .27, .19, .64)); bone('hand' + q, 'fore' + q, (s * .27, .19, .42))
        bone('leg' + q, 'hips', (s * .11, .24, .38)); bone('shin' + q, 'leg' + q, (s * .11, .24, .215)); bone('foot' + q, 'shin' + q, (s * .11, .24, .05))
    COAT, COAT_D, SKN, HAIR = (.40, .20, .20), (.27, .14, .17), (.50, .33, .42), (1., .50, .17)
    on('root')                                  # the anvil on its stone
    lathe((.30, .32, .44), [(.24, 0), (.25, .03), (.20, .20), (.17, .22), (0, .22)], (0, -.24, 0), n=8, bevel=.02); lathe(GOLD, [(.205, .13), (.222, .15), (.205, .17)], (0, -.24, 0), n=8, bevel=0)
    bx(GUN_D, (.20, .15, .07), (0, -.24, .25), taper=.75); bx(GUN, (.12, .10, .07), (0, -.24, .31)); bx(GUN_W, (.38, .17, .085), (0, -.24, .385), taper=1.05, bevel=.02); horn(GUN_W, [(-.17, -.24, .39), (-.28, -.24, .40), (-.37, -.24, .415)], [.062, .045, .008], 7, METAL)
    on('blade')                                 # hot from the point to the shoulder, dark where the tongs hold it
    slab(EMB, [(-.29, 0), (-.21, -.036), (.12, -.036), (.12, .036), (-.21, .036)], .022, (0, -.24, .447), (90, 0, 0), FIX, 0); slab((1., .86, .55), [(-.20, -.012), (.10, -.012), (.10, .012), (-.20, .012)], .028, (0, -.24, .447), (90, 0, 0), FIX, 0); limb(GUN_D, (.11, -.24, .447), (.25, -.24, .447), .015, m=METAL)
    on('hips'); el(COAT_D, (.19, .15, .13), (0, .23, .40)); lathe(GOLD_D, [(.185, -.035), (.205, 0), (.19, .035)], (0, .23, .485), n=10); bx(GOLD, (.10, .04, .085), (0, .035, .485), (4, 0, 0))
    on('apron'); slab((.52, .31, .22), [(-.14, 0), (.14, 0), (.16, -.24), (.06, -.285), (-.06, -.285), (-.16, -.24)], .03, (0, .055, .46), (5, 0, 0), SKIN); slab(GOLD_D, [(-.155, -.19), (.155, -.19), (.16, -.215), (-.16, -.215)], .036, (0, .054, .46), (5, 0, 0))
    on('torso'); el(COAT, (.235, .175, .25), (0, .215, .72)); bx(GUN, (.40, .20, .17), (0, .19, .83), (8, 0, 0), 1.1, bevel=.035); bx((.52, .31, .22), (.26, .05, .27), (0, .055, .64), (7, 0, 0), 1.12, SKIN); lathe(GOLD, [(.055, -.02), (.085, 0), (.055, .02)], (0, .062, .80), (97, 0, 0), 8); el(EMB, (.052, .03, .052), (0, .048, .80), m=FIX, n=8, r=4)
    for s, q in LR: horn(GOLD_D, [(s * .13, .075, .76), (s * .17, .09, .88), (s * .15, .20, .945)], [.02, .022, .02], 5, METAL)
    horn(HAIR, [(0, .30, .98), (0, .385, .90), (0, .40, .74)], [.055, .06, .005], 6, FIX)
    on('head'); el(SKN, (.115, .115, .125), (0, .12, 1.05), n=10, r=6); el(GUN_D, (.135, .14, .115), (0, .13, 1.09), n=10, r=6); lathe(GOLD, [(.137, -.02), (.152, 0), (.137, .02)], (0, .125, 1.075), n=10); bx(GOLD, (.035, .27, .05), (0, .12, 1.195), (-5, 0, 0), .7)
    slab(GUN_W, [(-.115, .035), (.115, .035), (.10, -.045), (.03, -.03), (.022, -.075), (-.022, -.075), (-.03, -.03), (-.10, -.045)], .035, (0, -.005, 1.065), (-4, 0, 0)); el(SKN, (.028, .035, .03), (0, -.02, .995), n=6, r=4)
    for s, q in LR: el((1., .9, .6), (.024, .012, .013), (s * .055, -.012, 1.022), m=FIX, n=6, r=4); horn(GUN_W, [(s * .13, .13, 1.10), (s * .20, .13, 1.13), (s * .225, .12, 1.21)], [.035, .03, .004], 6, METAL)
    on('beard')
    for x, h, r in ((-.085, .16, .05), (.085, .16, .05), (-.045, .25, .055), (.045, .25, .055), (0, .31, .06)): horn(HAIR if abs(x) > .06 or x == 0 else (1., .68, .28), [(x * .9, .045, .985), (x * 1.35, -.015, .93), (x * .9, -.03, .985 - h)], [.042, r, .004], 6, FIX)
    for s, q in LR: horn((1., .78, .40), [(0, -.022, .982), (s * .06, -.040, .975), (s * .115, -.025, 1.0)], [.022, .024, .003], 5, FIX)
    for s, q in LR:
        A, E, H = at_('arm' + q), at_('fore' + q), at_('hand' + q)
        on('arm' + q); lathe(GUN, [(.125, -.07), (.145, -.01), (.105, .065), (0, .10)], A + Vector((s * .02, 0, .015)), (0, s * 22, 0), 8, bevel=.015); lathe(GOLD, [(.127, -.018), (.150, 0), (.127, .018)], A + Vector((s * .012, 0, -.05)), (0, s * 22, 0), 8, bevel=0); limb(SKN, A, E, .072, .062, mid=.076); el(SKN, (.064,) * 3, E, n=8, r=5)
        on('fore' + q); limb(SKN, E, H, .062, .060, mid=.080); lathe((.36, .20, .17), [(.062, -.075), (.092, -.055), (.082, .055), (.060, .07)], E.lerp(H, .60), n=9, m=SKIN); lathe(GOLD, [(.086, -.012), (.099, 0), (.086, .012)], E.lerp(H, .36), n=9, bevel=0)
        on('hand' + q); el((.36, .20, .17), (.068, .066, .066), H, n=8, r=5); bx((.42, .24, .19), (.075, .062, .085), H + Vector((0, -.035, 0)), bevel=.02, m=SKIN)
        # the tools point forward (-Y) from the fist
        if s < 0: limb((.44, .28, .17), H + Vector((0, .09, 0)), H + Vector((0, -.29, 0)), .019, m=SKIN); bx(GUN_W, (.105, .105, .20), H + Vector((0, -.27, 0)), bevel=.024); bx(GOLD, (.122, .122, .04), H + Vector((0, -.27, 0))); bx(CYA, (.112, .04, .022), H + Vector((0, -.27, .062)), m=FIX, bevel=0); lathe(GOLD_D, [(0, -.02), (.03, 0), (0, .02)], H + Vector((0, .09, 0)), (90, 0, 0), 6)
        else:
            for k in (-1, 1): limb(GUN, H + Vector((k * .022, .05, 0)), H + Vector((k * -.004, -.09, 0)), .013, m=METAL); limb(GUN, H + Vector((k * .004, -.09, 0)), H + Vector((k * .024, -.13, 0)), .014, m=METAL); limb(GUN_W, H + Vector((k * .024, -.13, 0)), H + Vector((k * .016, -.20, 0)), .013, m=METAL)
            lathe(GOLD, [(0, -.022), (.024, 0), (0, .022)], H + Vector((0, -.09, 0)), n=7)
        L, K, G = at_('leg' + q), at_('shin' + q), at_('foot' + q)
        on('leg' + q); limb(COAT_D, L, K, .092, .078); on('shin' + q); limb(GUN_D, K, G, .078, .070, m=METAL); el(GOLD_D, (.05, .035, .05), K + Vector((0, -.065, 0)), m=METAL, n=7, r=4)
        on('foot' + q); bx(GUN_D, (.14, .23, .085), G + Vector((0, -.045, -.007)), bevel=.022); bx(GOLD_D, (.146, .06, .06), G + Vector((0, -.135, -.018)), bevel=.014)


def broker():                                   # the pale broker: an empty cloak, a white mask, a lantern and three coins that circle
    foe(21, 'broker', 'broker'); bone('body', 'root', (0, 0, .50)); bone('head', 'body', (0, -.03, 1.0)); bone('staff', 'body', (-.32, -.12, .66)); bone('lamp', 'staff', (-.32, -.30, 1.21)); bone('hand', 'body', (.20, -.05, .80)); C, CD, PALE = (.30, .27, .52), (.17, .15, .33), (.90, .90, .96); N = 8
    for i in range(N): a = math.pi * 2 * (i + .5) / N; bone(f'f{i}', 'body', (.22 * math.cos(a), .19 * math.sin(a), .42))
    for i in range(3): bone(f'c{i}', 'root', (0, 0, .72))
    on('body'); lathe(CD, [(.22, -.14), (.20, 0), (.16, .22), (.185, .38), (.14, .47), (0, .50)], (0, 0, .50), n=12, m=SKIN); lathe(GOLD, [(.165, -.02), (.182, 0), (.165, .02)], (0, 0, .70), n=12)
    slab(C, [(-.17, .0), (.17, .0), (.12, -.30), (.05, -.42), (0, -.36), (-.05, -.42), (-.12, -.30)], .025, (0, -.155, .94), (6, 0, 0), SKIN); slab(GOLD, [(-.02, 0), (.02, 0), (.012, -.30), (0, -.34), (-.012, -.30)], .02, (0, -.18, .92), (6, 0, 0)); lathe(C, [(.24, -.05), (.25, 0), (.18, .10), (.10, .13)], (0, 0, .88), n=10, m=SKIN)
    lathe(GOLD, [(.245, -.05), (.262, -.035), (.255, -.01)], (0, 0, .88), n=10, bevel=0); el(VIO, (.035, .02, .045), (0, -.225, .90), m=FIX, n=6, r=4)
    for i in range(N):
        a = math.pi * 2 * (i + .5) / N; c, z = math.cos(a), math.sin(a); on(f'f{i}'); b = Vector((.19 * c, .16 * z, .46)); horn(C if i % 2 else CD, [b, b + Vector((c * .06, z * .05, -.14)), b + Vector((c * .10, z * .09, -.28)), b + Vector((c * .14, z * .12, -.40))], [.10, .105, .075, .006], 6)
    on('head'); lathe(C, [(.10, -.10), (.165, -.02), (.165, .08), (.12, .18), (.05, .26), (0, .30)], (0, .03, 1.04), (-10, 0, 0), 10, SKIN); el((.05, .04, .10), (.115, .05, .13), (0, -.105, 1.07), n=10, r=5)
    slab(PALE, [(-.075, .10), (0, .125), (.075, .10), (.085, .0), (.04, -.10), (0, -.135), (-.04, -.10), (-.085, .0)], .035, (0, -.145, 1.065), (-5, 0, 0), SKIN); bx(GOLD, (.014, .025, .20), (0, -.168, 1.075), (-5, 0, 0), bevel=0)
    for s in (1, -1): slab(VIO, [(s * .018, 0), (s * .058, .018), (s * .060, .0), (s * .025, -.014)], .02, (0, -.17, 1.075), (-5, 0, 0), FIX, 0); horn(GOLD, [(s * .10, .0, 1.20), (s * .20, .02, 1.28), (s * .22, .0, 1.42)], [.026, .02, .003], 5, METAL)
    on('staff'); limb((.40, .27, .18), (-.32, -.12, .10), (-.32, -.12, 1.34), .02, .017); lathe(GOLD, [(0, -.04), (.034, 0), (0, .05)], (-.32, -.12, 1.10), n=6); horn(GUN_W, [(-.32, -.12, 1.33), (-.32, -.17, 1.42), (-.32, -.27, 1.40), (-.32, -.30, 1.32)], [.02, .022, .018, .010], 6, METAL); limb(C, (-.19, -.02, .84), (-.29, -.10, .76), .075, .05); el(PALE, (.04, .04, .045), (-.32, -.13, .75), n=7, r=4)
    on('lamp'); limb(GOLD, (-.32, -.30, 1.33), (-.32, -.30, 1.24), .008, m=METAL, n=5); lathe(GOLD, [(.03, .10), (.075, .06), (.06, .05)], (-.32, -.30, 1.14), n=6, bevel=0); lathe(VIO, [(.05, -.06), (.06, 0), (.045, .06)], (-.32, -.30, 1.14), n=6, m=FIX, bevel=0); lathe(GOLD, [(.055, -.06), (.07, -.075), (.03, -.10), (0, -.12)], (-.32, -.30, 1.14), n=6, bevel=0)
    on('hand'); limb(C, (.17, -.02, .84), (.30, -.14, .78), .075, .055); el(PALE, (.045, .05, .028), (.33, -.18, .78), n=7, r=4); [horn(PALE, [(.33 + x, -.20, .785), (.33 + x * 1.5, -.255, .81)], [.013, .004], 4) for x in (-.025, 0, .025)]
    for i in range(3): on(f'c{i}'); lathe(GOLD if i else (.70, .74, .86), [(0, -.014), (.052, -.012), (.062, 0), (.052, .012), (0, .014)], (0, 0, .72), (90, 0, 0), 10, bevel=0); bx(VIO, (.022, .034, .05), (0, 0, .72), (0, 45, 0), m=FIX, bevel=0)


def hearth():                                   # the guild's furnace: three gothic mouths, a gear, pipes, and the crucible on its claws in front
    foe(30, 'hearth', 'hearth'); bone('gear', 'root', (-.98, .22, 1.02)); bone('gear2', 'root', (-.70, .24, 1.30)); bone('bowl', 'root', (-.62, -.62, .30)); bone('melt', 'bowl', (-.62, -.62, .34)); bone('ring', 'root', (-.62, -.62, .10)); bone('bell', 'root', (.98, .30, .80)); ST, SD, SL = (.25, .26, .37), (.15, .155, .24), (.33, .345, .47)
    on('root'); bx(SD, (2.34, .98, .12), (0, .42, .06), bevel=.03); bx(ST, (2.16, .80, .92), (0, .46, .56), taper=.95, m=SKIN, bevel=.04)
    for z, w in ((.30, 2.14), (.62, 2.11), (.94, 2.08)): bx(SD, (w, .82, .022), (0, .46, z), m=SKIN, bevel=0)
    for i, x in enumerate((-1.02, -.44, .44, 1.02)): bx(SL, (.17, .22, 1.02), (x, .02, .60), taper=.86, m=SKIN, bevel=.025); bx(GOLD, (.20, .25, .045), (x, .02, 1.02)); bx(GOLD, (.21, .26, .05), (x, .02, .16)); lathe(GUN, [(.07, 0), (.075, .05), (.03, .13), (0, .20)], (x, .02, 1.11), n=6)
    arch = lambda w, h, t: [(-w, 0), (-w, h * .55), (-w * .72, h * .80), (0, h), (w * .72, h * .80), (w, h * .55), (w, 0)]
    for x, w, h, z in ((0, .30, .78, .14), (-.73, .18, .56, .20), (.73, .18, .56, .20)):
        slab((.05, .04, .10), arch(w, h, 0), .10, (x, .05, z), m=SKIN, bevel=0); a, b = arch(w * 1.0, h, 0), arch(w * 1.20, h * 1.10, 0)
        for i in range(6): slab(GOLD if x == 0 else GOLD_D, [a[i], b[i], b[i + 1], a[i + 1]], .12, (x, .0, z), bevel=.008)
        bx(GUN_D, (w * 2.3, .20, .06), (x, -.05, z)); [horn(GUN, [(x + k * w * .5, -.09, z + .01), (x + k * w * .5, -.11, z + .16)], [.014, .010], 5, METAL) for k in (-1, 0, 1)]
    bx(SL, (2.00, .74, .10), (0, .46, 1.07), m=SKIN, bevel=.03)                      # the slabs and the stack on top
    for x, y, w, h in ((-.30, .55, .52, .20), (.22, .60, .46, .30), (.62, .52, .34, .16)): bx(ST if h > .2 else SL, (w, .44, h), (x, y, 1.12 + h / 2), (0, 0, x * 12), .88, SKIN, .035)
    lathe(GUN, [(.17, 0), (.18, .03), (.13, .08), (.12, .46), (.16, .50), (.17, .56), (.12, .57), (.11, .48)], (.22, .60, 1.38), n=8); lathe(GOLD, [(.13, -.02), (.145, 0), (.13, .02)], (.22, .60, 1.62), n=8, bevel=0)
    for x, y, z, l, d in ((-.52, .34, 1.12, .20, -.05), (-.44, .30, 1.12, .28, .02), (-.36, .36, 1.12, .17, .07), (.80, .32, 1.12, .24, .05), (.89, .36, 1.12, .15, .08)): cry((x, y, z), (x + d, y - .02, z + l), .045)
    for x in (-.44, .44): slab(VIO, [(-.022, 0), (.022, 0), (.022, .30), (0, .36), (-.022, .30)], .03, (x, -.10, .42), m=GLOW, bevel=0)
    horn(GUN, [(1.08, .40, .30), (1.26, .36, .34), (1.30, .36, .60), (1.24, .36, .92), (1.02, .40, .98)], [.055, .06, .06, .06, .055], 8, METAL); [lathe(GOLD, [(.07, -.02), (.08, 0), (.07, .02)], (1.29, .36, z), n=8, bevel=0) for z in (.50, .78)]
    for b, r, n in (('gear', .26, 9), ('gear2', .17, 7)):
        on(b); P = at_(b) + Vector((0, -.24, 0)); lathe(GOLD_D, [(r * .55, -.025), (r, -.03), (r, .03), (r * .55, .025), (r * .55, -.025)], P, (90, 0, 0), 16); lathe(GUN, [(0, -.05), (r * .28, -.045), (r * .28, .045), (0, .05)], P, (90, 0, 0), 8)
        for i in range(n): a = math.tau * i / n; bx(GOLD, (r * .26, .055, r * .24), P + Vector((math.cos(a) * r * 1.08, 0, math.sin(a) * r * 1.08)), (0, -math.degrees(a) + 90, 0), .8, bevel=.006)
        for i in range(4): a = math.tau * i / 4; limb(GOLD_D, P, P + Vector((math.cos(a) * r * .7, 0, math.sin(a) * r * .7)), .026, m=METAL, n=5)
    on('root'); C = Vector((-.62, -.62, 0))                                           # the crucible: feet and cradle stay, the bowl can tip
    lathe(SD, [(.40, 0), (.42, .035), (.36, .07), (.33, .08), (0, .08)], C, n=12, m=SKIN); lathe(GOLD, [(.355, .068), (.37, .082), (.35, .094)], C, n=12, bevel=0)
    for i in range(3): a = math.tau * (i + .25) / 3; d = Vector((math.cos(a), math.sin(a), 0)); horn(GUN, [C + d * .30 + Vector((0, 0, .07)), C + d * .38 + Vector((0, 0, .20)), C + d * .31 + Vector((0, 0, .36))], [.045, .04, .03], 6, METAL)
    on('bowl'); lathe(GUN, [(0, .14), (.16, .15), (.27, .23), (.315, .36), (.32, .46), (.345, .47), (.345, .52), (.285, .52), (.27, .44), (.24, .36), (0, .33)], C, n=14, bevel=.012); lathe(GOLD, [(.318, .40), (.335, .415), (.322, .43)], C, n=14, bevel=0)
    for i in range(7): a = math.tau * (i + .5) / 7; d = Vector((math.cos(a), math.sin(a), 0)); slab(VIO, [(-.016, -.035), (.016, -.035), (.016, .035), (-.016, .035)], .02, C + d * .302 + Vector((0, 0, .30)), (0, 0, math.degrees(a) + 90), GLOW, 0)
    for s in (1, -1): lathe(GOLD, [(0, -.03), (.05, -.02), (.05, .02), (0, .03)], C + Vector((s * .35, 0, .42)), (0, 90, 0), 8)
    on('melt'); lathe(VIO, [(.275, .0), (.20, .012), (0, .016)], C + Vector((0, 0, .34)), n=18, m=GLOW, bevel=0)
    on('ring'); [slab(VIO, [(-.05, -.012), (.05, -.012), (.05, .012), (-.05, .012)], .012, C + Vector((math.cos(a) * .47, math.sin(a) * .47, .012)), (90, 0, math.degrees(a) + 90), GLOW, 0) for a in [math.tau * i / 12 for i in range(12)]]


def rivet(col, at, rot=(90, 0, 0), k=.018): lathe(col, [(0, k * .9), (k * .7, k * .65), (k, 0)], at, rot, 7, bevel=0)
def fittings(kind, W, D, Z, MAIN, TRIM, EDGE, m):   # what a rich chest wears: framed panels, corner plates with rivets, claw feet, side rings
    on('body'); DK = tuple(c * .58 for c in MAIN)
    for s in (1, -1):                            # the ends: a sunk panel, a boss and a ring to carry it by
        x = s * (W + .008); bx(DK, (.03, D * 1.24, Z * .44), (x, 0, Z * .52), m=m, bevel=.008); [bx(EDGE, (.035, D * 1.34, .025), (x, 0, Z * .52 + k * Z * .235), bevel=.005) for k in (1, -1)]; [bx(EDGE, (.035, .025, Z * .47), (x, k * D * .64, Z * .52), bevel=.005) for k in (1, -1)]
        lathe(TRIM, [(.07, 0), (.075, .02), (.03, .04), (0, .045)], (s * (W + .02), 0, Z * .66), (0, s * 90, 0), 8); horn(EDGE, [(s * (W + .065), math.sin(a) * .115, Z * .66 - .10 + math.cos(a) * .10) for a in [math.tau * i / 12 for i in range(13)]], [.017] * 13, 6, METAL)
    for sx in (1, -1):
        for sy in (1, -1):                       # a stepped plate on every corner, three rivets, and a claw that grips the ground
            x, y = sx * (W - .02), sy * (D - .02); bx(EDGE, (.165, .165, .05), (x, y, Z - .075), bevel=.012); bx(EDGE, (.165, .165, .045), (x, y, .20), bevel=.012); bx(TRIM, (.10, .15, .20), (x, y, Z * .56), taper=.86, bevel=.02)
            for z in (.27, .35, .43): rivet(EDGE, (x, y + sy * .068, z), (90 if sy < 0 else -90, 0, 0)); rivet(EDGE, (x + sx * .068, y, z), (0, sx * 90, 0))
            horn(EDGE, [(x + sx * .02, y + sy * .02, .09), (x + sx * .09, y + sy * .09, .06), (x + sx * .10, y + sy * .10, -.0)], [.05, .042, .014], 6, METAL)
def lidwork(P, W, D, Z, TRIM, EDGE, xs):         # raised rims and rivets along the straps of the lid
    on('lid')
    for x, w in xs:
        for (y0, z0), (y1, z1) in zip(P, P[1:]):
            a = math.atan2(z1 - z0, y1 - y0); L = math.hypot(z1 - z0, y1 - y0); n = Vector((0, -math.sin(a), math.cos(a))); c = Vector((0, (y0 + y1) / 2, (z0 + z1) / 2))
            for k in (1, -1): bx(TRIM, (.016, L + .02, .024), c + n * .046 + Vector((x + k * w / 2, 0, 0)), (math.degrees(a), 0, 0), bevel=.004)
            for u in ((-.28, .28) if L > .2 else (0,)): rivet(EDGE, c + n * .038 + Vector((x, u * L * math.cos(a), u * L * math.sin(a))), (math.degrees(a), 0, 0), .02)

def chest(art, name, kind):                     # a chest that really opens: hollow body, a lid of plates on a hinge, a dial lock with three bolts
    foe(art, name, 'chest'); W, D, Z = .66, .43, .54; bone('body', 'root', (0, 0, 0)); bone('lid', 'body', (0, D, Z)); bone('lock', 'lid', (0, -D - .06, Z + .02)); bone('dial', 'lock', (0, -D - .06, Z + .02))
    for i in range(3): bone(f'b{i}', 'lock', (0, -D - .06, Z + .02))
    bone('light', 'body', (0, 0, .47)); bone('gear', 'body', (-.40, -D, .24)); bone('gear2', 'body', (.40, -D, .24))
    MAIN, TRIM, EDGE, m = {'hero': ((.47, .30, .56), GOLD, (.93, .74, .40), SKIN), 'gear': ((.35, .42, .60), (.58, .62, .74), GOLD, METAL), 'res': ((.60, .38, .23), GOLD_D, GOLD, SKIN)}[kind]
    on('body'); t = .07
    for y in (-D + t / 2, D - t / 2): bx(MAIN, (W * 2, t, Z - .10), (0, y, .10 + (Z - .10) / 2), m=m, bevel=.015)
    for x in (-W + t / 2, W - t / 2): bx(MAIN, (t, D * 2 - .02, Z - .10), (x, 0, .10 + (Z - .10) / 2), m=m, bevel=.015)
    bx(GUN_D, (W * 2 - .1, D * 2 - .1, .06), (0, 0, .13)); bx(TRIM, (W * 2 + .06, D * 2 + .06, .07), (0, 0, .115)); [bx(EDGE, (W * 2 + .07, .05, .055), (0, s * (D + .005), Z - .03)) for s in (1, -1)]; [bx(EDGE, (.05, D * 2 + .06, .055), (s * (W + .005), 0, Z - .03)) for s in (1, -1)]
    for sx in (1, -1):
        for sy in (1, -1):
            bx(TRIM, (.13, .13, Z - .02), (sx * (W - .02), sy * (D - .02), Z / 2 + .03), taper=.94); lathe(EDGE, [(0, 0), (.09, .0), (.10, .035), (.075, .07), (.05, .10)], (sx * (W - .02), sy * (D - .02), -.0), n=8)
    if kind == 'res':
        for z in (.26, .40): bx((.20, .12, .09), (W * 2 + .004, D * 2 + .004, .014), (0, 0, z), m=SKIN, bevel=0)
    # the lid: a profile across the depth, one plate per edge, bands over it, caps at the ends
    P = {'hero': [(-D, Z), (-D * .96, Z + .15), (-D * .62, Z + .32), (0, Z + .47)], 'gear': [(-D, Z), (-D, Z + .13), (-D * .60, Z + .29), (0, Z + .29)], 'res': [(-D * math.cos(a), Z + .40 * math.sin(a)) for a in [math.pi / 2 * i / 4 for i in range(5)]]}[kind]
    P = P + [(-y, z) for y, z in P[-2::-1]]; on('lid')
    def shell(col, xs, w, out, th, mm):
        for x in xs:
            for (y0, z0), (y1, z1) in zip(P, P[1:]):
                a = math.atan2(z1 - z0, y1 - y0); L = math.hypot(z1 - z0, y1 - y0); bx(col, (w, L + .035, th), (x, (y0 + y1) / 2 - math.sin(a) * out, (z0 + z1) / 2 + math.cos(a) * out), (math.degrees(a), 0, 0), m=mm, bevel=.012)
    shell(MAIN, (0,), W * 2, -.02, .05, m); shell(TRIM, (-W + .04, W - .04), .12, .015, .05, METAL); shell(EDGE, (-.30, .30), .055, .012, .045, METAL)
    if kind == 'gear': shell((.30, .19, .23), (0,), W * 2 - .11, -.055, .025, SKIN)   # a dark wood lining: bare iron inside the lid looked like water
    for x in (-W + .03, W - .03): slab(MAIN, [(y * .97, z) for y, z in P], .05, (x, 0, 0), (0, 0, 90), m=m, bevel=.01)
    [bx(EDGE, (W * 2 + .07, .05, .05), (0, s * (D + .005), Z + .03)) for s in (1, -1)]
    fittings(kind, W, D, Z, MAIN, TRIM, EDGE, m); DK2 = tuple(c * .62 for c in MAIN); lidwork(P, W, D, Z, TRIM, EDGE, [(-.30, .062), (.30, .062), (-W + .04, .115), (W - .04, .115)])
    # the lock
    C = Vector((0, -D - .06, Z + .02)); on('lock'); lathe(TRIM, [(0, -.05), (.17, -.05), (.185, -.02), (.18, .025), (.15, .035), (0, .035)], C, (90, 0, 0), 12)
    for i in range(24): a = math.tau * i / 24; bx(EDGE if i % 2 else GUN_W, (.022 if i % 6 == 0 else .013, .014, .010 if i % 2 else .006), C + Vector((math.cos(a) * .162, -.040, math.sin(a) * .162)), (0, -math.degrees(a), 0), bevel=0)   # the scale the dial is set by
    for i in range(6): a = math.tau * (i + .5) / 6; rivet(GOLD_D, C + Vector((math.cos(a) * .176, -.018, math.sin(a) * .176)), k=.013)
    on('dial'); lathe(EDGE, [(.100, .03), (.142, .035), (.146, .055), (.134, .078), (.108, .075), (.100, .03)], C, (90, 0, 0), 20); lathe(VIO, [(.094, .035), (.072, .070), (0, .092)], C, (90, 0, 0), 8, GLOW, 0)
    for i in range(6):                           # the rose in front of the light: six leaves round a stud
        a = math.tau * i / 6; d = Vector((math.cos(a), 0, math.sin(a))); horn(EDGE, [C + d * .022 + Vector((0, -.094, 0)), C + d * .062 + Vector((0, -.094, 0)), C + d * .105 + Vector((0, -.066, 0))], [.007, .011, .007], 5, METAL)
    lathe(EDGE, [(.030, .085), (.026, .102), (0, .112)], C, (90, 0, 0), 8, bevel=.004); [bx(EDGE, (.034, .026, .030), C + Vector((math.cos(a) * .152, -.055, math.sin(a) * .152)), (0, -math.degrees(a), 0), .8, bevel=.005) for a in [math.tau * i / 8 for i in range(8)]]
    for i in range(3): a = math.tau * i / 3 + math.pi / 2; bx(GUN_D, (.05, .03, .04), C + Vector((math.cos(a) * .118, -.075, math.sin(a) * .118)), (0, -math.degrees(a), 0), bevel=.005)
    for i in range(3):
        a = math.tau * i / 3 - math.pi / 6; on(f'b{i}'); d = Vector((math.cos(a), 0, math.sin(a))); bx(GUN_W, (.20, .055, .07), C + d * .22 + Vector((0, -.015, 0)), (0, -math.degrees(a), 0), .92); bx(EDGE, (.05, .075, .10), C + d * .315 + Vector((0, -.015, 0)), (0, -math.degrees(a), 0))
    on('light'); bx(VIO, (W * 2 - .16, D * 2 - .16, .01), (0, 0, .40), m=GLOW, bevel=0); q = random.Random(art)   # the hoard: a heap of coins with a few crystals standing in it
    el(GOLD_D, (.50, .29, .10), (0, 0, .41), n=12, r=5, m=METAL)
    for i in range(40):
        x, y = q.uniform(-.50, .50), q.uniform(-.27, .27); h = .41 + .10 * max(0, 1 - (x / .56) ** 2 - (y / .34) ** 2) ** .5; lathe(GOLD_D if i % 3 else (.80, .52, .18), [(0, .012), (.044, .012), (.052, 0), (.044, -.012), (0, -.012)], (x, y, h + q.uniform(.0, .02)), (q.uniform(-38, 38), q.uniform(-38, 38), 0), 8, METAL, 0)
    for i in range(6): x, y = -.42 + i * .168, q.uniform(-.14, .16); cry((x, y, .44), (x + q.uniform(-.06, .06), y - .03, .44 + q.uniform(.14, .24)), .045)
    arch = lambda w, h: [(-w, 0), (w, 0), (w, h * .55), (w * .66, h * .82), (0, h), (-w * .66, h * .82), (-w, h * .55)]
    if kind == 'hero':
        on('body')
        for x in (-.40, .40):                    # two little gothic doors: a stepped frame, two leaves with straps and knobs, light behind the tracery, a stone on the point
            slab(TRIM, arch(.165, .355), .025, (x, -D - .004, .145), bevel=.006); slab(EDGE, arch(.140, .325), .035, (x, -D - .012, .155), bevel=.008); slab(VIO, arch(.108, .270), .03, (x, -D - .020, .175), m=GLOW, bevel=0); slab(TRIM, [(-.18, 0), (.18, 0), (.16, .03), (-.16, .03)], .07, (x, -D - .02, .125), bevel=.006)
            for k in (1, -1):
                slab(GUN_D, [(k * .012, 0), (k * .098, 0), (k * .098, .115), (k * .012, .115)][::k], .02, (x, -D - .036, .180), bevel=.005); slab(MAIN, [(k * .026, .016), (k * .084, .016), (k * .084, .098), (k * .026, .098)][::k], .016, (x, -D - .046, .180), bevel=.005)
                bx(EDGE, (.052, .016, .014), (x + k * .078, -D - .054, .235), bevel=.003); rivet(EDGE, (x + k * .022, -D - .048, .238), k=.011); horn(EDGE, [(x + k * .10, -D - .04, .300), (x + k * .045, -D - .044, .335), (x, -D - .044, .405)], [.008, .009, .007], 5, METAL)
            bx(EDGE, (.016, .026, .245), (x, -D - .042, .300), bevel=.004); bx(EDGE, (.21, .024, .016), (x, -D - .042, .300), bevel=.004); lathe(EDGE, [(.034, .0), (.040, .014), (.024, .026), (.024, 0), (.034, 0)], (x, -D - .035, .352), (90, 0, 0), 10, bevel=0); cry((x, -D - .035, .468), (x, -D - .055, .53), .024)
        slab(DK2, [(-.19, .16), (.19, .16), (.19, .40), (-.19, .40)], .02, (0, -D - .004, 0), m=m, bevel=.006); [slab(GOLD_D, [(0, -.05), (.03, 0), (0, .05), (-.03, 0)], .02, (sx * .12, -D - .018, z), bevel=.004) for sx in (1, -1) for z in (.22, .34)]; cry((0, -D - .02, .20), (0, -D - .045, .33), .035)
        on('lid'); lathe(EDGE, [(.05, 0), (.085, .02), (.04, .05), (.055, .08), (.03, .11), (0, .20)], (0, 0, Z + .47), n=10); bx(EDGE, (W * 2 - .1, .07, .035), (0, 0, Z + .475), bevel=.008)
        for s in (1, -1):
            lathe(EDGE, [(.04, 0), (.06, .02), (.03, .05), (.04, .07), (0, .15)], (s * (W - .04), 0, Z + .47), n=8)
            for x, h in ((.17, .19), (.27, .14), (.375, .17), (.48, .11)):   # each stone sits in a cup of four claws, with a smaller one leaning on it
                b = Vector((s * x, 0, Z + .485)); lathe(EDGE, [(.030, -.01), (.050, .012), (.044, .030), (.030, .02), (.030, -.01)], b, n=8, bevel=0); cry(b, b + Vector((s * .02, 0, h)), .040, n=6); cry(b + Vector((s * .02, -.015, 0)), b + Vector((s * .05, -.05, h * .5)), .020)
                for i in range(4): a = math.tau * (i + .5) / 4; d = Vector((math.cos(a), math.sin(a), 0)); horn(EDGE, [b + d * .044 + Vector((0, 0, .01)), b + d * .052 + Vector((0, 0, .04)), b + d * .034 + Vector((0, 0, .07))], [.011, .009, .003], 5, METAL)
            for y0, z in ((-D * .80, Z + .235), (D * .80, Z + .235)): slab(VIO, [(-.075, -.018), (.075, -.018), (.055, .018), (-.055, .018)], .012, (s * .45, y0 * 1.035, z + .012), (30 * (-1 if y0 < 0 else 1), 0, 0), GLOW, 0)
    if kind == 'gear':
        on('body'); [bx(TRIM, (.05, .03, .30), (x, -D - .012, .29), bevel=.006) for x in (-.18, .18)]; [slab(EDGE, [(0, 0), (.10, 0), (.05, .06)], .025, (x, -D - .012, z), bevel=.005) for x, z in ((-.05, .14),)]; slab(DK2, [(-.13, .16), (.13, .16), (.13, .38), (-.13, .38)], .02, (0, -D - .004, 0), m=m, bevel=.006)
        for k in (1, -1): limb(EDGE, (k * .08, -D - .035, .18), (-k * .07, -D - .035, .34), .012, m=METAL, n=5); slab(GUN_W, [(-.016, 0), (.016, 0), (.012, .09), (0, .12), (-.012, .09)], .012, (-k * .055, -D - .035, .30), (0, k * -43, 0), bevel=.003)   # crossed blades
        for b in ('gear', 'gear2'):
            on(b); c = at_(b) + Vector((0, -.03, 0)); lathe(GOLD_D, [(.055, -.02), (.125, -.025), (.125, .02), (.055, .02), (.055, -.02)], c, (90, 0, 0), 14); lathe(VIO, [(0, .03), (.05, .02), (.052, -.01)], c, (90, 0, 0), 8, GLOW, 0)
            for i in range(9): a = math.tau * i / 9; bx(GOLD, (.045, .04, .04), c + Vector((math.cos(a) * .138, 0, math.sin(a) * .138)), (0, -math.degrees(a), 0), .8, bevel=.004)
        on('lid'); [lathe(EDGE, [(0, .03), (.022, .02), (.024, 0)], (x, y, Z + .315), n=6, bevel=0) for x in (-.50, -.42, .42, .50) for y in (-.16, .16)]; bx(VIO, (.44, .10, .02), (0, 0, Z + .325), m=GLOW, bevel=0); bx(EDGE, (.50, .16, .02), (0, 0, Z + .32))
    if kind == 'res':
        on('body'); [rivet(EDGE, (x, -D - .012, z), k=.016) for x in (-.24, -.12, .12, .24) for z in (.20, .33)]; [bx(EDGE, (.05, .03, Z - .16), (x, -D - .006, .32), bevel=.006) for x in (-.30, .30)]; [bx((.27, .16, .11), (.006, .012, .30), (x, -D - .004, .30), m=SKIN, bevel=0) for x in (-.48, -.14, .08, .47)]
        for x, z, dx, l in ((-W + .10, .14, -.06, .24), (-W + .20, .10, -.02, .15), (W - .08, .12, .07, .27), (W - .19, .10, .02, .17), (W - .28, .08, -.02, .10)): cry((x, -D - .04, z), (x + dx, -D - .16, z + l), .055)
        on('lid'); [cry((x, y, Z + .36), (x * 1.12, y * 1.5, Z + .36 + h), .045) for x, y, h in ((.46, .10, .16), (.40, -.06, .10), (-.44, .04, .13))]

def dais():                                     # the step the chest stands on: two stone rings, a brass inlay, eight runes and six standing stones that rise
    foe(43, 'dais', 'dais'); bone('ring', 'root', (0, 0, 0)); S1, S2 = (.16, .18, .33), (.11, .125, .25)
    for i in range(6): a = math.tau * i / 6; bone(f'r{i}', 'root', (math.cos(a) * 1.28, math.sin(a) * 1.28, 0))
    on('root'); lathe(S2, [(1.62, -.30), (1.64, -.20), (1.58, -.16), (1.08, -.16)], (0, 0, 0), n=32, m=SKIN, bevel=0); lathe(S1, [(1.06, -.17), (1.08, -.05), (1.02, 0), (0, 0)], (0, 0, 0), n=32, m=SKIN, bevel=0); lathe(GOLD, [(1.03, -.012), (1.055, .002), (1.03, .012), (1.0, .006), (1.03, -.012)], (0, 0, 0), n=32, bevel=0); lathe(GOLD_D, [(1.60, -.18), (1.625, -.165), (1.60, -.150), (1.57, -.155), (1.60, -.18)], (0, 0, 0), n=32, bevel=0)
    on('ring')
    for i in range(12): a = math.tau * i / 12; M_ = Vector((math.cos(a) * .90, math.sin(a) * .90, .006)); bx(VIO, (.045, .14, .008), M_, (0, 0, math.degrees(a) + (22 if i % 2 else -22)), m=GLOW, bevel=0)
    for i in range(6):
        a = math.tau * i / 6; c = Vector((math.cos(a) * 1.28, math.sin(a) * 1.28, 0)); on(f'r{i}'); r = math.degrees(a) + 90
        bx(S1, (.17, .11, .46), c + Vector((0, 0, .07)), (0, 0, r), .72, SKIN, .03); bx(GOLD_D, (.19, .13, .05), c + Vector((0, 0, -.10)), (0, 0, r)); slab(VIO, [(-.028, 0), (0, -.03), (.028, 0), (.028, .16), (0, .20), (-.028, .16)], .13, c + Vector((0, 0, .0)), (0, 0, r), GLOW, 0)


def gift(art, name, MAIN, TRIM, big):            # a gift casket, sister of the chests: the same corners, claws and dial, crossed by metal ribbon under a rune seal
    foe(art, name, 'chest'); W, Z = .44, .50; EDGE, DK = (.95, .76, .42), tuple(c * .58 for c in MAIN); bone('body', 'root', (0, 0, 0)); bone('lid', 'body', (0, W + .03, Z)); bone('light', 'body', (0, 0, Z - .08))
    arch = lambda w, h: [(-w, 0), (w, 0), (w, h * .55), (w * .66, h * .82), (0, h), (-w * .66, h * .82), (-w, h * .55)]; on('body'); t = .05
    for s in (1, -1): bx(MAIN, (W * 2, t, Z - .05), (0, s * (W - t / 2), .05 + (Z - .05) / 2), bevel=.02); bx(MAIN, (t, W * 2 - .02, Z - .05), (s * (W - t / 2), 0, .05 + (Z - .05) / 2), bevel=.02)
    for k in range(4):                           # every face: two gothic panels with lit runes, and the ribbon standing proud between them
        M_, q = R((0, 0, 0), (0, 0, 90 * k)), len(F.obs)
        for x in (-.245, .245): slab(EDGE, arch(.115, .33), .025, (x, -W - .004, .10), bevel=.006); slab(DK, arch(.092, .285), .03, (x, -W - .012, .115), bevel=.005); slab(VIO, [(0, -.055), (.028, 0), (0, .055), (-.028, 0)], .02, (x, -W - .028, .235), m=GLOW, bevel=0); horn(EDGE, [(x - .05, -W - .03, .16), (x, -W - .034, .135), (x + .05, -W - .03, .16)], [.004, .009, .004], 5, METAL)
        bx(TRIM, (.17, .05, Z - .03), (0, -W - .004, Z / 2 + .02)); [bx(EDGE, (.016, .062, Z - .05), (x, -W - .006, Z / 2 + .02), bevel=.004) for x in (-.088, .088)]; [rivet(EDGE, (0, -W - .028, z), k=.016) for z in (.14, .28, .42)]
        for o, b in F.obs[q:]: o.data.transform(M_)
    bx(TRIM, (W * 2 + .08, W * 2 + .08, .07), (0, 0, .055)); bx(EDGE, (W * 2 + .05, W * 2 + .05, .03), (0, 0, .10), bevel=.006); bx(GUN_D, (W * 2 - .06, W * 2 - .06, .04), (0, 0, .11))
    for sx in (1, -1):
        for sy in (1, -1):
            x, y = sx * (W - .015), sy * (W - .015); bx(TRIM, (.10, .10, Z - .04), (x, y, Z / 2 + .02), taper=.94); [bx(EDGE, (.125, .125, .04), (x, y, z), bevel=.01) for z in (.16, Z - .06)]; horn(EDGE, [(x, y, .08), (x + sx * .075, y + sy * .075, .05), (x + sx * .085, y + sy * .085, 0)], [.045, .038, .012], 6, METAL)
            if big: cry((x + sx * .04, y + sy * .04, .10), (x + sx * .10, y + sy * .10, .38), .045); cry((x + sx * .05, y + sy * .01, .08), (x + sx * .13, y + sy * .03, .24), .03)
    on('lid'); bx(MAIN, (W * 2 + .08, W * 2 + .08, .11), (0, 0, Z + .06), taper=.97, bevel=.022); bx(EDGE, (W * 2 + .10, W * 2 + .10, .03), (0, 0, Z + .026), bevel=.008); bx(MAIN, (W * 2 - .06, W * 2 - .06, .08), (0, 0, Z + .15), taper=.80, bevel=.022)
    for a in (0, 90): bx(TRIM, (.19, W * 2 + .115, .125), (0, 0, Z + .072 + a * .00004), (0, 0, a), .97); bx(TRIM, (.18, W * 2 - .02, .09), (0, 0, Z + .152), (0, 0, a), .84); [bx(EDGE, (.016, W * 2 + .125, .135), M_ @ Vector((x, 0, Z + .078 + a * .00004)), (0, 0, a), .97, bevel=.004) for M_ in (Matrix.Rotation(math.radians(a), 4, 'Z'),) for x in (-.098, .098)]
    for sx in (1, -1):
        for sy in (1, -1): x, y = sx * (W - .01), sy * (W - .01); bx(EDGE, (.15, .15, .06), (x, y, Z + .10), taper=.8, bevel=.014); lathe(EDGE, [(.028, 0), (.040, .018), (.018, .04), (0, .09)], (x - sx * .01, y - sy * .01, Z + .125), n=8, bevel=0)
    for k in range(4):                           # four loops of the ribbon with a lit thread down the middle, and two tails
        an = math.tau * k / 4 + math.pi / 4; d = Vector((math.cos(an), math.sin(an), 0)); L = [Vector((0, 0, Z + .20)), d * .16 + Vector((0, 0, Z + .39)), d * .35 + Vector((0, 0, Z + .37)), d * .31 + Vector((0, 0, Z + .24)), Vector((0, 0, Z + .20))]; horn(TRIM, L, [.035, .058, .064, .052, .03], 7, METAL); horn(EDGE, [p + d * .012 + Vector((0, 0, .045)) for p in L[:3]], [.010, .014, .010], 5, METAL)
    lathe(TRIM, [(.0, .0), (.125, .0), (.14, .05), (.115, .09), (0, .10)], (0, 0, Z + .20), n=12); lathe(EDGE, [(.085, .085), (.112, .085), (.112, .115), (.085, .115), (.085, .085)], (0, 0, Z + .20), n=16, bevel=0); el(VIO, (.08, .08, .07), (0, 0, Z + .295), m=GLOW, n=10, r=5); [bx(EDGE, (.026, .036, .035), (math.cos(a) * .108, math.sin(a) * .108, Z + .315), (0, 0, math.degrees(a)), .8, bevel=.004) for a in [math.tau * i / 8 for i in range(8)]]
    if big: [cry((math.cos(a) * .13, math.sin(a) * .13, Z + .24), (math.cos(a) * .22, math.sin(a) * .22, Z + .50), .035) for a in [math.tau * i / 4 for i in range(4)]]
    on('light'); bx(VIO, (W * 2 - .12, W * 2 - .12, .01), (0, 0, Z - .08), m=GLOW, bevel=0)


# ---------- the story's stage (set 'story'): places, things and people of the chapters; src/story3d.ts arranges and moves them ----------
STN, STN_D, STN_L = (.30, .32, .45), (.17, .18, .28), (.44, .46, .58)
EARTH, EARTH_D, ROOF, WOOD, WOOD_D = (.30, .26, .30), (.17, .15, .21), (.23, .20, .40), (.42, .27, .17), (.26, .16, .11)
FACE, RUST, RUST_D, TEAL, WARM = (.86, .62, .48), (.55, .28, .16), (.33, .18, .14), (.24, .92, .86), (1., .66, .26)
def rk(col, size, at, rot=(0, 0, 0), taper=.8, rough=.12, m=SKIN):   # a rough block of rock
    return put(box('k', *size, col, M=R(at, rot) @ T(0, 0, -size[2] / 2), taper=taper, rough=min(size) * rough, **kw(m, min(size) * .10)))
def torn(x, y, r, h, q, top=0.):                 # ground torn out of the land: a thick lip and a ragged root of rock under it
    lathe(EARTH, [(r * .97, top - .10), (r, top - .04), (r * .95, top), (0, top)], (x, y, 0), (0, 0, q.uniform(0, 60)), n=9, m=SKIN, bevel=.02)
    lathe(EARTH_D, [(0, top - h), (r * .22, top - h * .80), (r * .52, top - h * .46), (r * .90, top - .12), (r * .97, top - .08)], (x, y, 0), (0, 0, q.uniform(0, 60)), n=8, m=SKIN, bevel=.02)
    for i in range(4): a = q.uniform(0, 6.28); d = r * q.uniform(.45, .85); rk(EARTH_D, (r * .34, r * .30, h * .5), (x + math.cos(a) * d, y + math.sin(a) * d, top - h * .34), (180, 0, q.uniform(0, 90)), .3, .2)
    if r > 1:                                    # flagstones and moss, so a wide floor is not one flat colour
        for i in range(int(26 * r)):
            a = q.uniform(0, 6.28); d = r * q.uniform(.20, .90) ; w = q.uniform(.10, .22); rk(((.36, .33, .40), (.25, .22, .30), (.24, .33, .33), (.20, .30, .27))[i % 4], (w, w * q.uniform(.6, 1), .035), (x + math.cos(a) * d, y + math.sin(a) * d, top + .006), (0, 0, q.uniform(0, 180)), .86, .25)
def tower(x, y, w, h, q, z=0., roof='spire', lit=WARM):
    a = q.uniform(-14, 14); bx(STN, (w, w, h), (x, y, z + h / 2), (0, 0, a), .88, SKIN, .02); bx(STN_L, (w * 1.10, w * 1.10, .05), (x, y, z + h), (0, 0, a), 1, SKIN); bx(STN_D, (w * 1.12, w * 1.12, .06), (x, y, z + .03), (0, 0, a), 1, SKIN)
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
    for k in range(max(1, int(h / .26))):
        for sx in ((-.22, .22) if w > .26 else (0,)):
            if q.random() < .72: bx(lit, (w * .13, .03, .10), (x + sx * w * c + (w * .47) * s, y + sx * w * s - (w * .47) * c, z + .16 + k * .24), (0, 0, a), m=FIX, bevel=0)
    if roof == 'spire': lathe(ROOF, [(w * .80, 0), (w * .30, w * .85), (w * .06, w * 2.1), (0, w * 2.2)], (x, y, z + h + .02), (0, 0, a + 45), n=4, m=SKIN); lathe(GOLD, [(.012, 0), (.03, .03), (0, .13)], (x, y, z + h + w * 2.15), n=5)
    elif roof == 'gable': put(box('g', w * 1.2, w * 1.25, w * .8, ROOF, M=R((x, y, z + h + .02), (0, 0, a)), taper=.12, **kw(SKIN, .02)))
    else: [bx(STN_L, (w * .24, w * .24, .09), (x + i * w * .42, y + j * w * .42, z + h + .06), (0, 0, a), m=SKIN) for i in (-1, 1) for j in (-1, 1)]

def city():                                      # the old capital on seven pieces of ground, each its own bone
    foe(50, 'city', 'prop'); q = random.Random(50); C = [(0, .1)] + [(math.cos(a) * 1.22, math.sin(a) * 1.22) for a in [math.tau * i / 6 + .3 for i in range(6)]]
    for i, (x, y) in enumerate(C): bone(f'c{i}', 'root', (x, y, 0))
    for i, (x, y) in enumerate(C):
        on(f'c{i}'); r = .74 if i == 0 else .64; torn(x, y, r, .9 if i == 0 else .7, q)
        if i == 0:                               # the cathedral: nave, two front towers, a tall crossing spire, a rose window
            bx(STN, (.46, .84, .62), (x, y + .10, .31), m=SKIN); put(box('g', .54, .90, .36, ROOF, M=R((x, y + .10, .62)), taper=.10, **kw(SKIN, .02))); tower(x, y + .30, .26, 1.18, q, roof='spire')
            for s in (1, -1): tower(x + s * .27, y - .36, .22, .92, q)
            lathe(GOLD, [(.10, -.02), (.135, -.02), (.135, .02), (.10, .02), (.10, -.02)], (x, y - .34, .46), (90, 0, 0), 12); lathe(CYA, [(.10, .0), (0, .02)], (x, y - .35, .46), (90, 0, 0), 12, FIX, 0); slab(WARM, [(-.06, 0), (.06, 0), (.06, .14), (0, .21), (-.06, .14)], .03, (x, y - .34, .02), m=FIX, bevel=0)
            for s in (1, -1): [horn(STN_L, [(x + s * .24, y + yy, .55), (x + s * .40, y + yy, .34), (x + s * .44, y + yy, 0)], [.025, .03, .04], 5) for yy in (-.05, .18, .40)]
        else:
            n = 0; pts = []
            while n < 5:
                a, d = q.uniform(0, 6.28), q.uniform(0, .44); p = (x + math.cos(a) * d, y + math.sin(a) * d)
                if all(math.dist(p, o) > .24 for o in pts): pts.append(p); tower(*p, q.uniform(.17, .26), q.uniform(.24, .80) if n else .95, q, roof=q.choice(('spire', 'gable', 'gable', 'flat')) if n else 'spire'); n += 1
def cabin():                                     # your forge on the edge: a stone hut, a lit mouth, a chimney, a gear on the wall
    foe(51, 'cabin', 'prop'); bone('gear', 'root', (.62, -.30, .62)); bone('sign', 'root', (-.52, -.62, .78)); on('root'); q = random.Random(51)
    torn(0, 0, 1.25, 1.0, q); bx(STN, (1.04, .82, .62), (0, .10, .31), taper=.95, m=SKIN, bevel=.03)
    for k in range(9): bx(STN_L if k % 3 else STN_D, (.17, .05, .09), (q.uniform(-.44, .44), -.315, q.uniform(.08, .56)), m=SKIN)
    for s in (1, -1): put(box('g', .68, 1.02, .07, ROOF, M=R((s * .27, .10, .74), (0, s * 34, 0)) @ T(0, 0, -.03), **kw(SKIN, .015))); bx(GOLD_D, (.06, 1.05, .09), (s * .54, .10, .56), (0, s * 34, 0))
    slab(STN, [(-.48, 0), (.48, 0), (0, .36)], .06, (0, -.30, .60), m=SKIN); bx(GOLD, (.07, 1.06, .06), (0, .10, .95))
    slab(STN_L, ogive(.23, .52, .28), .10, (.06, -.32, 0), m=SKIN); slab(WARM, ogive(.17, .44, .24), .12, (.06, -.33, 0), m=FIX, bevel=0); lathe(VIO, [(0, .02), (.07, .0)], (0, -.335, .74), (90, 0, 0), 6, GLOW, 0)
    bx(STN_D, (.26, .26, 1.0), (-.34, .30, .72), taper=.86, m=SKIN, bevel=.03); lathe(GOLD_D, [(.13, 0), (.17, .03), (.15, .08), (.10, .08)], (-.34, .30, 1.22), n=8); lathe(EMB, [(.10, .0), (0, .01)], (-.34, .30, 1.295), n=8, m=FIX, bevel=0)
    bx(WOOD, (.05, .05, .92), (-.60, -.62, .46), m=SKIN); bx(WOOD, (.30, .04, .04), (-.50, -.62, .90), m=SKIN)
    for x, y in ((.74, -.55), (.86, -.36), (.70, -.32)): lathe(WOOD, [(0, 0), (.09, 0), (.11, .10), (.09, .22), (0, .22)], (x, y, 0), n=8, m=SKIN); lathe(GOLD_D, [(.108, .08), (.118, .10), (.108, .12)], (x, y, 0), n=8, bevel=0)
    bx(GUN_D, (.18, .11, .14), (-.18, -.70, .07)); bx(GUN_W, (.30, .13, .08), (-.18, -.70, .18), taper=1.1); horn(GUN_W, [(-.30, -.70, .19), (-.42, -.70, .20)], [.04, .01], 5, METAL)
    on('gear'); P = at_('gear'); lathe(GOLD_D, [(.10, -.03), (.20, -.03), (.20, .03), (.10, .03), (.10, -.03)], P, (0, 90, 0), 14); [bx(GOLD, (.05, .06, .06), P + Vector((0, math.cos(a) * .22, math.sin(a) * .22)), (math.degrees(a), 0, 0)) for a in [math.tau * i / 9 for i in range(9)]]
    on('sign'); P = at_('sign'); bx(WOOD_D, (.22, .03, .18), P + Vector((.06, 0, -.04)), m=SKIN); cry(P + Vector((.06, -.02, -.10)), P + Vector((.06, -.03, .06)), .035)
def mech():                                      # a war machine of the Wastes, sunk to the waist: dead for years, one eye that is not
    foe(52, 'mech', 'prop'); bone('body', 'root', (0, 0, .5)); bone('head', 'body', (0, -.34, 1.05)); bone('eye', 'head', (.0, -.60, 1.06)); bone('armL', 'body', (.62, 0, .95)); on('body'); q = random.Random(52)
    bx(RUST, (1.0, .74, .82), (0, 0, .66), (12, 0, 0), .86, bevel=.05); bx(RUST_D, (1.08, .30, .16), (0, -.24, .98), (12, 0, 0)); lathe(GUN_D, [(0, 0), (.24, 0), (.27, .05), (.22, .09), (0, .09)], (0, -.40, .62), (78, 0, 0), 12); lathe(RUST_D, [(.05, .09), (.12, .10), (.10, .03)], (0, -.40, .62), (78, 0, 0), 8)
    for s in (1, -1): lathe(RUST_D, [(0, -.14), (.24, -.12), (.27, 0), (.24, .12), (0, .14)], (s * .60, 0, .96), (0, 90, 0), 10); [lathe(GOLD_D, [(0, .02), (.03, .01), (.032, -.02)], (s * .40, -.36, z), (100, 0, 0), 6, bevel=0) for z in (.46, .60, .74)]
    horn(GUN_D, [(-.62, 0, .96), (-1.02, -.10, 1.30), (-1.16, -.30, 1.02)], [.12, .11, .09], 7, METAL); bx(RUST, (.24, .22, .46), (-1.18, -.40, .70), (18, 6, 0), .8, bevel=.04); [horn(GUN_D, [(-1.18 + k * .08, -.46, .48), (-1.18 + k * .11, -.56, .30), (-1.18 + k * .09, -.50, .14)], [.035, .03, .012], 5, METAL) for k in (-1, 0, 1)]
    for x, l in ((-.28, .30), (.0, .42), (.26, .24)): lathe(GUN_D, [(.07, 0), (.08, .04), (.06, .06), (.055, l), (.07, l + .03), (.0, l + .03)], (x, .28, 1.02), (-10, 0, 0), 8)
    on('armL'); horn(GUN_D, [(.62, 0, .96), (1.05, -.02, .80), (1.12, -.16, .36)], [.12, .10, .09], 7, METAL); bx(RUST_D, (.26, .24, .34), (1.12, -.20, .24), (0, 0, 14), 1.1, bevel=.04)
    on('head'); bx(RUST, (.44, .40, .30), (0, -.46, 1.10), (6, 0, 0), .84, bevel=.05); bx(GUN_D, (.36, .06, .12), (0, -.665, 1.06)); [horn(RUST_D, [(s * .20, -.44, 1.22), (s * .34, -.42, 1.40)], [.04, .015], 5, METAL) for s in (1, -1)]
    on('eye'); el(CYA, (.055, .03, .045), (.07, -.70, 1.065), m=FIX, n=8, r=4)
    on('root')
    for i in range(16): a = q.uniform(0, 6.28); d = q.uniform(.75, 1.35); rk((.36, .27, .22) if i % 3 else RUST_D, (q.uniform(.16, .42),) * 2 + (q.uniform(.10, .26),), (math.cos(a) * d, math.sin(a) * d * .8, .06), (q.uniform(-20, 20), 0, q.uniform(0, 90)), .7, .2, SKIN if i % 3 else METAL)
    lathe((.34, .26, .23), [(1.25, -.02), (.98, .12), (.62, .30), (.40, .34), (0, .36)], (0, 0, 0), n=13, m=SKIN, bevel=.02)
def keep():                                      # Riftwatch Keep and its four chains (the links hang as separate bones and draw tight)
    foe(53, 'keep', 'prop'); q = random.Random(53)
    for i in range(4): s = (1, 1, -1, -1)[i]; bone(f'h{i}', 'root', (s * .46, (-.30, .24)[i % 2], .92))
    on('root'); torn(0, 0, 1.05, .8, q); bx(STN_D, (1.0, .92, .22), (0, 0, .11), taper=.94, m=SKIN, bevel=.03); bx(STN, (.74, .68, .92), (0, 0, .62), taper=.90, m=SKIN, bevel=.03); bx(STN_L, (.80, .74, .08), (0, 0, 1.10), m=SKIN); bx(STN, (.48, .44, .54), (0, 0, 1.40), taper=.9, m=SKIN); bx(STN_L, (.54, .50, .06), (0, 0, 1.68), m=SKIN)
    lathe(ROOF, [(.40, 0), (.16, .34), (.03, .92), (0, .96)], (0, 0, 1.70), (0, 0, 45), n=4, m=SKIN); lathe(GOLD, [(.02, 0), (.045, .05), (0, .22)], (0, 0, 2.62), n=6)
    for sx in (1, -1):
        for sy in (1, -1): bx(STN, (.20, .20, 1.16), (sx * .42, sy * .38, .58), taper=.86, m=SKIN); lathe(ROOF, [(.17, 0), (.06, .20), (0, .46)], (sx * .42, sy * .38, 1.17), (0, 0, 45), n=4, m=SKIN); lathe(GOLD, [(.01, 0), (.022, .03), (0, .10)], (sx * .42, sy * .38, 1.60), n=5)
    slab(GOLD_D, ogive(.19, .50, .26), .08, (0, -.44, 0)); slab(WARM, ogive(.13, .41, .22), .10, (0, -.45, 0), m=FIX, bevel=0); lathe(GOLD, [(.12, -.02), (.16, -.02), (.16, .03), (.12, .03), (.12, -.02)], (0, -.35, .80), (90, 0, 0), 12); lathe(CYA, [(0, .02), (.12, .0)], (0, -.35, .80), (90, 0, 0), 12, FIX, 0)
    for x in (-.13, .13): slab(WARM, [(-.03, 0), (.03, 0), (.03, .16), (0, .22), (-.03, .16)], .03, (x, -.225, 1.30), m=FIX, bevel=0)
    for i in range(4):
        on(f'h{i}'); P = at_(f'h{i}'); s = 1 if P.x > 0 else -1; lathe(GOLD_D, [(.06, -.03), (.11, -.03), (.11, .03), (.06, .03), (.06, -.03)], P, (0, 90, 0), 10)
        for k in range(13): a = P + Vector((s * (.10 + k * .125), 0, -.135 * k - .002 * k * k)); lathe(GUN_W, [(.045, -.016), (.075, -.016), (.075, .016), (.045, .016), (.045, -.016)], a, (90 if k % 2 else 0, 0 if k % 2 else 46 * s, 0), 7, bevel=0)
def spine():                                     # the Bone Spire: a spine that climbs, ribs, rope bridges and huts on them
    foe(54, 'spine', 'prop'); bone('tip', 'root', (.1, 0, 2.6)); q = random.Random(54); on('root'); torn(0, 0, 1.3, .7, q); P = lambda t: Vector((math.sin(t * 2.6) * .34 - .1, .22 + .12 * math.cos(t * 3), t * 2.7))
    for k in range(13):
        t = k / 12; c = P(t); w = .30 * (1 - t * .52); d = P(min(1, t + .03)) - P(max(0, t - .03)); tl = math.degrees(math.atan2(d.x, d.z)); on('tip' if k > 11 else 'root'); lathe(BONE_, [(0, -.07), (w * .66, -.07), (w * .84, -.03), (w * .60, .02), (w * .78, .06), (0, .07)], c, (0, tl, 0), 8, SKIN, .015)
        horn(BONE_, [c + Vector((0, .05, 0)), c + Vector((0, w * 1.4, .05)), c + Vector((0, w * 2.1, .18))], [w * .26, w * .18, .01], 5)
        if 1 < k < 11:
            for s in (1, -1): L = (1.15 - abs(k - 5) * .11); horn(BONE_, [c + Vector((s * w * .5, 0, 0)), c + Vector((s * L * .62, -.10, .12)), c + Vector((s * L * .94, -.46, -.02)), c + Vector((s * L * .74, -.84, -.20))], [.07, .062, .045, .012], 6)
    on('root')
    for k, s in ((3, 1), (5, -1), (7, 1)):       # huts on platforms, a lit window each
        c = P(k / 12) + Vector((s * .62, -.30, .14)); bx(WOOD_D, (.46, .40, .04), c, m=SKIN); bx(WOOD, (.30, .26, .24), c + Vector((0, .02, .14)), m=SKIN); put(box('g', .40, .36, .18, RUST_D, M=R(c + Vector((0, .02, .26))), taper=.15, **kw(SKIN, .015))); bx(WARM, (.09, .02, .11), c + Vector((.02, -.12, .15)), m=FIX, bevel=0); lathe(WARM, [(0, 0), (.03, .02), (0, .06)], c + Vector((-s * .20, -.18, .05)), n=6, m=FIX, bevel=0)
    for a, b in ((3, 5), (5, 7)):                # rope bridges between them
        sa = 1 if a in (3, 7) else -1; A, B = P(a / 12) + Vector((sa * .40, -.46, .16)), P(b / 12) + Vector((-sa * .40, -.46, .16))
        for i in range(9): t = (i + .5) / 9; bx(WOOD, (.075, .20, .02), A.lerp(B, t) - Vector((0, 0, .16 * 4 * t * (1 - t))), (0, -30 * sa * (t - .5) - 24 * sa, 0), m=SKIN, bevel=0)
        for y in (-.10, .10): horn(GOLD_D, [A.lerp(B, t) + Vector((0, y, .14 - .16 * 4 * t * (1 - t))) for t in (0, .25, .5, .75, 1)], [.010] * 5, 4)
def well():                                      # the Listening Well: older than the town
    foe(55, 'well', 'prop'); bone('ring', 'root', (0, 0, .5)); bone('bucket', 'root', (.0, 0, .92)); on('root'); q = random.Random(55); torn(0, 0, 1.3, .6, q)
    for k in range(3):
        for i in range(11): a = math.tau * (i + k * .5) / 11; r = .50 - k * .012; bx(STN if (i + k) % 3 else STN_L, (.27, .15, .155), (math.cos(a) * r, math.sin(a) * r, .09 + k * .16), (0, 0, math.degrees(a) + 90), m=SKIN, bevel=.025)
    lathe(GOLD_D, [(.40, .0), (.60, .0), (.61, .05), (.40, .05), (.40, 0)], (0, 0, .49), n=22); lathe(CYA, [(.42, 0), (0, .01)], (0, 0, .34), n=18, m=GLOW, bevel=0)
    for i in range(16): a = math.tau * i / 16; d = .86 + .06 * (i % 2); bx(STN_D, (.26, .24, .05), (math.cos(a) * d, math.sin(a) * d, .01), (0, 0, math.degrees(a)), m=SKIN)
    for s in (1, -1): bx(STN_D, (.15, .17, 1.05), (s * .56, 0, .70), taper=.8, m=SKIN); bx(GOLD, (.17, .19, .04), (s * .555, 0, 1.16)); horn(STN, [(s * .55, 0, 1.18), (s * .38, 0, 1.48), (0, 0, 1.70)], [.075, .07, .06], 6)
    lathe(GOLD, [(.03, 0), (.07, .04), (.03, .09), (0, .26)], (0, 0, 1.72), n=6); limb(WOOD, (-.52, 0, 1.04), (.52, 0, 1.04), .05, m=SKIN); limb(GOLD_D, (.0, 0, 1.04), (0, 0, .88), .012, m=SKIN, n=4)
    on('bucket'); lathe(WOOD, [(0, 0), (.08, 0), (.115, .17), (.10, .17), (.08, .04)], (0, 0, .68), n=9, m=SKIN); lathe(GUN_W, [(.105, .10), (.118, .12), (.112, .14)], (0, 0, .68), n=9, bevel=0)
    on('ring'); [slab(CYA, [(-.05, -.02), (.05, -.02), (.03, .02), (-.03, .02)], .02, (math.cos(a) * .505, math.sin(a) * .505, .545), (90, 0, math.degrees(a) + 90), GLOW, 0) for a in [math.tau * i / 12 for i in range(12)]]
def crystals():                                  # the Crystal Fault: seven clusters that grow out of a split in the ground
    foe(56, 'crystals', 'prop'); q = random.Random(56); C = [(-1.2, .3, .9), (-.72, .75, 1.5), (-.1, 1.0, 2.0), (.62, .70, 1.6), (1.22, .28, 1.1), (-1.0, -.42, .5), (1.05, -.46, .55)]
    for i, (x, y, h) in enumerate(C): bone(f'g{i}', 'root', (x, y, 0))
    on('root'); torn(0, .1, 1.75, .8, q); GR = (.30, .95, .55); slab(GR, [(-1.5, .02), (-.7, .10), (-.2, -.03), (.5, .09), (1.5, 0), (.5, -.03), (-.2, -.13), (-.8, .0)], .02, (0, .45, .008), (90, 0, 0), GLOW, 0)
    for i in range(12): a = q.uniform(0, 6.28); d = q.uniform(1.1, 1.6); rk(EARTH_D, (.26, .24, .16), (math.cos(a) * d, .1 + math.sin(a) * d * .9, .03), (0, 0, q.uniform(0, 90)))
    for i, (x, y, h) in enumerate(C):
        on(f'g{i}'); n = 5 if h > 1 else 4
        for k in range(n): a = math.tau * k / n + q.uniform(0, 1); l = h * (1 if k == 0 else q.uniform(.35, .65)); d = 0 if k == 0 else .12; cry((x + math.cos(a) * d, y + math.sin(a) * d, -.04), (x + math.cos(a) * (d + l * (.06 if k == 0 else .34)), y + math.sin(a) * (d + l * .25), l), .16 * h ** .5 * (1 if k == 0 else .62), GR)
def heart():                                     # a Rift Heart: six plates of ore over a lit core; they part on every beat
    foe(57, 'heart', 'prop'); bone('core', 'root', (0, 0, 1.0)); N = [(0, -1, .1), (.90, -.35, .25), (-.90, -.35, .25), (.55, .75, .1), (-.55, .75, .1), (0, -.1, 1), (0, -.35, -.95)]
    for i, d in enumerate(N): bone(f's{i}', 'root', (0, 0, 1.0))
    on('core'); el(VIO, (.40, .36, .46), (0, 0, 1.0), m=GLOW, n=12, r=8); q = random.Random(57)
    for i, d in enumerate(N):
        on(f's{i}'); d = Vector(d).normalized(); rot = d.to_track_quat('Z', 'Y').to_euler(); e = [math.degrees(a) for a in rot]; c = Vector((0, 0, 1.0)) + Vector((d.x * .36, d.y * .32, d.z * .42)); put(box('s', .46, .50, .17, GUN if i % 2 else HIDE, M=R(c, e), taper=.62, rough=.04, **kw(METAL, .03))); bx(GOLD_D, (.10, .40, .05), c + d * .17, e, .9)
        for k in range(2): a = q.uniform(-.14, .14); o = c + d * .12 + Vector((a, 0, q.uniform(-.1, .1))); cry(o, o + d * q.uniform(.16, .30) + Vector((a * .5, 0, 0)), .045)
    on('core'); [horn(GUN_D, [(x * .1, 0, 1.36), (x * .24, .03, 1.60), (x * .42, .05, 1.70 + z)], [.085, .065, .05], 7, METAL) for x, z in ((1, .1), (-1, .0), (.1, .22))]
def anvil():                                     # one of the capital's old anvils with a piece left half-finished
    foe(58, 'anvil', 'prop'); bone('blade', 'root', (0, 0, .58)); on('root'); bx(STN_D, (.52, .42, .22), (0, 0, .11), taper=.9, m=SKIN); bx(GUN_D, (.26, .24, .16), (0, 0, .30)); bx(GUN, (.56, .26, .16), (0, 0, .46), taper=1.06); horn(GUN, [(-.27, 0, .47), (-.44, 0, .48), (-.58, 0, .50)], [.075, .05, .012], 7, METAL); bx(GOLD_D, (.30, .27, .03), (0, 0, .375))
    on('blade'); slab(WARM, [(-.46, -.035), (.10, -.045), (.10, .045), (-.40, .045), (-.52, .01)], .025, (0, 0, .565), (90, 0, 0), FIX, 0); slab(GUN_W, [(.10, -.05), (.34, -.04), (.34, .04), (.10, .05)], .03, (0, 0, .565), (90, 0, 0))
def tin():                                       # Hordiy's tin and the little suns in it
    foe(59, 'tin', 'prop'); bone('lid', 'root', (0, .30, .30)); [bone(f'm{i}', 'root', (x, y, .34)) for i, (x, y) in enumerate(((0, 0), (-.16, .05), (.17, .07), (-.06, -.13), (.11, -.12)))]
    on('root'); lathe(GUN_W, [(0, 0), (.36, 0), (.38, .03), (.38, .28), (.34, .28), (.33, .06), (0, .06)], (0, 0, 0), n=22); [lathe(GOLD, [(.38, z - .015), (.395, z), (.38, z + .015)], (0, 0, 0), n=22, bevel=0) for z in (.07, .25)]; el((.20, .10, .18), (.33, .33, .05), (0, 0, .23), n=14, r=5); [slab(GOLD_D, [(-.03, 0), (0, -.05), (.03, 0), (0, .05)], .02, (math.cos(a) * .385, math.sin(a) * .385, .16), (0, 0, math.degrees(a) + 90)) for a in [math.tau * i / 10 for i in range(10)]]
    on('lid'); lathe(GUN_W, [(.395, 0), (.40, .07), (.34, .10), (0, .10)], (0, 0, .30), n=22); lathe(GOLD, [(.34, .098), (.30, .115), (.0, .115)], (0, 0, .30), n=6)
    for i in range(5): on(f'm{i}'); c = at_(f'm{i}'); el(VIO, (.085, .085, .085), c, m=GLOW, n=12, r=8); lathe((1., .93, 1.), [(0, .0), (.03, 0)], c + Vector((-.02, -.084, .03)), (80, 0, 0), 6, FIX, 0)
def book():                                      # the Guild's Book: pages turn, the newest line glows
    foe(66, 'book', 'prop'); [bone(f'p{i}', 'root', (0, 0, .53 + i * .12)) for i in range(3)]; bone('ink', 'root', (.36, -.1, .15)); bone('quill', 'root', (.40, .02, .16)); on('root'); bx(WOOD_D, (1.40, 1.0, .04), (0, 0, .02), m=SKIN); PG = (.88, .82, .68)
    for s in (1, -1): bx(PG, (.62, .90, .09), (s * .33, 0, .085), (0, -s * 4, 0), .98, SKIN, .01); [bx(GOLD, (.12, .12, .05), (s * .66, y * .46, .025)) for y in (1, -1)]; [bx((.36, .30, .30), (.46 - .08 * (k % 3), .018, .004), (s * .34 - .02 * (k % 3), .34 - k * .085, .135), (0, -s * 4, 0), m=SKIN, bevel=0) for k in range(5 if s > 0 else 8)]
    bx(GOLD_D, (.07, 1.02, .06), (0, 0, .03))
    for i in range(3): on(f'p{i}'); put(box('p', .60, .88, .006, PG, M=R((.31, 0, .535 + i * .12)), **kw(SKIN, 0)))
    on('ink'); bx(TEAL, (.44, .02, .006), (.33, -.13, .142), (0, -4, 0), m=GLOW, bevel=0); bx(TEAL, (.30, .02, .006), (.26, -.21, .142), (0, -4, 0), m=GLOW, bevel=0)
    on('quill'); horn(BONE_, [(.40, .02, .16), (.52, .10, .42), (.70, .16, .66)], [.008, .02, .012], 5); slab(BONE_, [(0, 0), (.09, .10), (.10, .40), (0, .52), (-.05, .30)], .012, (.50, .10, .30), (0, 26, 0), m=SKIN)
def gate():                                      # the capital's gate: a broken arch, two leaves, and the old crest over them
    foe(67, 'gate', 'prop'); bone('doorL', 'root', (.62, .02, 0)); bone('doorR', 'root', (-.62, .02, 0)); bone('crest', 'root', (0, -.24, 1.86)); on('root'); q = random.Random(67); torn(0, .1, 1.7, .8, q)
    a, b = ogive(.66, 1.62, .92, 5), ogive(.94, 2.02, .92, 5)
    for i in range(len(a) - 1): slab(STN if i % 2 else STN_L, [a[i], b[i], b[i + 1], a[i + 1]], .46, (0, .02, 0), m=SKIN, bevel=.02)
    for s in (1, -1): bx(STN, (.44, .60, 1.9), (s * 1.14, .02, .95), taper=.88, m=SKIN, bevel=.03); bx(STN_L, (.46, .62, .07), (s * 1.12, .02, 1.30), m=SKIN); bx(STN_D, (.54, .70, .20), (s * 1.14, .02, .10), m=SKIN); slab(VIO, [(-.03, 0), (.03, 0), (.03, .42), (0, .52), (-.03, .42)], .03, (s * 1.13, -.275, .55), m=GLOW, bevel=0)
    lathe(ROOF, [(.34, 0), (.12, .36), (0, .82)], (1.12, .02, 1.90), (0, 0, 45), n=4, m=SKIN); [rk(STN, (.24, .3, .2), (-1.12 + dx, .02 + dy, 1.96 + dz), (dx * 60, 10, 20), .8) for dx, dy, dz in ((0, 0, .0), (.10, .12, .10), (-.12, -.1, -.02))]; [rk(STN_D, (.26, .22, .2), (-1.25 + i * .22, -.62 - .14 * (i % 2), .08), (8, 5, i * 31)) for i in range(4)]
    for d, s in (('doorL', 1), ('doorR', -1)):
        on(d); a_ = [(0, 0), (.62, 0), (.62, 1.56), (.40, 1.36), (.16, 1.10), (0, .92)]; slab(WOOD_D, [(s * (.62 - x) if s > 0 else -(.62 - x), z) for x, z in a_][::s], .10, (0, .02, 0), m=SKIN)
        for z in (.22, .62, 1.0): bx(GOLD_D, (.52, .13, .07), (s * .33, .02, z)); [lathe(GOLD, [(0, .03), (.026, .015), (.028, 0)], (s * x, -.045, z), (90, 0, 0), 6, bevel=0) for x in (.14, .32, .50)]
    on('crest'); P = at_('crest'); slab(GOLD, [(-.26, .16), (-.22, -.10), (0, -.32), (.22, -.10), (.26, .16), (0, .24)], .07, P); slab(GUN_D, [(-.19, .11), (-.16, -.08), (0, -.23), (.16, -.08), (.19, .11), (0, .17)], .09, P); slab(TEAL, [(0, -.17), (.05, -.02), (.12, .03), (.035, .05), (0, .13), (-.035, .05), (-.12, .03), (-.05, -.02)], .11, P, m=GLOW, bevel=0)
def pit():                                       # the hole where the capital stood: floors of ruined arches going down, light at the bottom
    foe(68, 'pit', 'prop'); [bone(f'f{i}', 'root', (0, 0, -.75 * i)) for i in range(5)]; bone('deep', 'root', (0, 0, -3.9)); q = random.Random(68)
    for i in range(5):
        on(f'f{i}'); z = -.75 * i; r0, r1 = 1.62 - i * .22, 2.35 - i * .22; n = 15 - i * 2
        put(revolve('l', [(r0, z - .75), (r0 + .02, z - .16), (r0 - .05, z - .10), (r0 - .03, z), (r1 if i else 4.3, z + (.05 if i == 0 else 0))], EARTH if i == 0 else STN_D, n=18, M=R((0, 0, 0), (0, 0, i * 9)), cap=False, **kw(SKIN, 0))).data.flip_normals()
        for k in range(n):
            a = math.tau * (k + .5 * (i % 2)) / n; c = Vector((math.cos(a) * (r0 - .02), math.sin(a) * (r0 - .02), z)); g = math.degrees(a) + 90
            if i == 0: rk(EARTH if k % 2 else STN, (.42, .30, q.uniform(.12, .34)), c + Vector((math.cos(a) * .16, math.sin(a) * .16, .06)), (q.uniform(-10, 10), 0, g + q.uniform(-12, 12)), .7, .2)
            else: bx(STN, (.10, .12, .62), c + Vector((0, 0, -.40)), (0, 0, g), .85, SKIN); slab(WARM if (k + i) % 3 else CYA, ogive(.10, .30, .16, 3), .03, Vector((math.cos(a + math.pi / n) * (r0 - .005), math.sin(a + math.pi / n) * (r0 - .005), z - .62)), (0, 0, g + 180 / n), FIX, 0)
        if i == 0:                               # what is left of the outer streets
            for k in range(17): a = q.uniform(-.55, 3.7); d = q.uniform(2.3, 3.7); tower(math.cos(a) * d, math.sin(a) * d, q.uniform(.18, .28), q.uniform(.16, .6), q, 0, q.choice(('gable', 'flat', 'flat', 'spire')))
            for k in range(26): a = q.uniform(0, 6.28); d = q.uniform(1.9, 4.0); rk((STN_D, EARTH, (.24, .33, .33))[k % 3], (q.uniform(.12, .3), q.uniform(.1, .24), .05), (math.cos(a) * d, math.sin(a) * d, .03), (0, 0, q.uniform(0, 180)), .85, .25)
        if i in (1, 2): [tower(math.cos(a) * (r0 + .30), math.sin(a) * (r0 + .30), .20, q.uniform(.3, .7), q, z, q.choice(('spire', 'flat', 'gable'))) for a in [q.uniform(.5, 2.6) + i * .7 for _ in range(3)]]
    on('deep'); lathe(CYA, [(1.0, 0), (0, .01)], (0, 0, -3.7), n=20, m=GLOW, bevel=0)
def shardrock():                                 # a piece of the sky: rift ore in a burnt crust
    foe(69, 'shardrock', 'prop'); on('root'); q = random.Random(69)
    for i in range(6): a = math.tau * i / 6; rk(EARTH_D, (.34, .30, .34), (math.cos(a) * .20, math.sin(a) * .20, .12 + .08 * (i % 2)), (q.uniform(-30, 30), q.uniform(-30, 30), i * 40), .7, .25)
    for i in range(8): a = math.tau * i / 8; l = q.uniform(.4, .8); cry((math.cos(a) * .08, math.sin(a) * .08, .2), (math.cos(a) * .34, math.sin(a) * .34, .2 + l), .11, CYA)
    cry((0, 0, .1), (0, 0, 1.15), .16, CYA)

def person(art, name, kind):                     # the people of the Marches: big heads, clear coats, one thing each that names them
    foe(art, name, 'biped'); biped(.42, .23, .82, .10, .90, hand=.02)
    COAT, TR, SK = {'bor': ((.36, .24, .20), GOLD_D, FACE), 'hordiy': ((.20, .30, .50), GOLD, FACE), 'eos': ((.80, .78, .88), GOLD, (.80, .62, .56)), 'ferry': ((.32, .34, .42), (.50, .54, .64), (.10, .10, .16)), 'selma': ((.38, .40, .50), EMB, FACE), 'scout': ((.22, .40, .32), GOLD, FACE)}[kind]; robe = kind in ('eos', 'ferry')
    dk = tuple(c * .62 for c in COAT); on('hips'); lathe(COAT, [(.16, .10), (.215, .05), (.24, -.20 if not robe else -.36), (.20, -.21 if not robe else -.37)], (0, 0, .42), n=11, m=SKIN); lathe(TR, [(.178, .06), (.192, .08), (.178, .11)], (0, 0, .42), n=11, bevel=0); bx(TR, (.09, .03, .08), (0, -.20, .505))
    on('torso'); lathe(COAT, [(.17, 0), (.19, .10), (.23, .30), (.20, .38), (.08, .42), (0, .42)], (0, 0, .46), n=11, m=SKIN); lathe(dk, [(.24, .26), (.265, .30), (.20, .42), (.10, .45)], (0, 0, .46), n=11, m=SKIN)
    for s, q in LR:
        on('arm' + q); limb(COAT, at_('arm' + q), at_('fore' + q), .085, .07); on('fore' + q); e = at_('fore' + q); h = e + Vector((s * .01, -.03, -.19)); limb(dk, e, h, .072, .080); lathe(TR, [(.072, -.02), (.086, 0), (.072, .02)], h + Vector((0, 0, .02)), n=9, bevel=0); el(SK, (.058, .058, .062), h + Vector((0, 0, -.045)), n=8, r=5)
        on('leg' + q); limb(dk, (s * .10, 0, .42), (s * .108, -.01, .21), .075, .065); on('shin' + q); limb(WOOD_D, (s * .108, -.01, .22), (s * .108, 0, .06), .068, .06); bx(WOOD_D, (.115, .20, .085), (s * .108, -.035, .043), m=SKIN, bevel=.02)
    on('head'); el(SK, (.165, .165, .185), (0, -.01, 1.06), n=12, r=8)
    if kind != 'ferry':
        el(SK, (.034, .045, .034), (0, -.175, 1.045), n=7, r=5)
        if kind != 'eos': [el((.10, .07, .10), (.020, .014, .030), (s * .062, -.158, 1.085), n=7, r=5) for s in (1, -1)]; [bx((.30, .18, .14) if kind != 'bor' else (.86, .84, .80), (.062, .025, .018), (s * .064, -.158, 1.135), (0, s * -8, 0), m=SKIN, bevel=0) for s in (1, -1)]
    if kind == 'bor':                            # old smith: white beard, cap, leather apron, hammer
        W = (.88, .86, .82); lathe(W, [(.0, -.33), (.06, -.27), (.13, -.12), (.155, .0), (.12, .05)], (0, -.055, 1.03), (6, 0, 0), 9, SKIN); [horn(W, [(0, -.185, 1.012), (s * .07, -.19, 1.00), (s * .13, -.15, .965)], [.03, .034, .008], 6) for s in (1, -1)]; [el(W, (.05, .08, .09), (s * .15, .02, 1.07), n=7, r=5) for s in (1, -1)]
        bone('cap', 'head', (0, 0, 1.17)); lathe(WOOD_D, [(.185, 0), (.20, .04), (.16, .12), (.06, .16), (0, .16)], (0, .015, 1.145), (-6, 0, 0), 11, SKIN); bx(WOOD_D, (.22, .13, .025), (0, -.20, 1.155), (10, 0, 0), m=SKIN); on('torso'); slab(WOOD, [(-.15, -.30), (.15, -.30), (.15, .10), (.10, .28), (-.10, .28), (-.15, .10)], .03, (0, -.215, .54), (-4, 0, 0), m=SKIN); lathe(EMB, [(0, .02), (.03, 0)], (0, -.235, .70), (90, 0, 0), 6, GLOW, 0)
        on('foreR'); h = at_('foreR') + Vector((-.01, -.03, -.24)); limb(WOOD, h + Vector((0, .10, 0)), h + Vector((0, -.32, .0)), .02, m=SKIN); bx(GUN_W, (.20, .12, .12), h + Vector((0, -.33, 0)))
    if kind == 'hordiy':                         # the surveyor: wide hat, long moustache, chain over the shoulder, a measuring staff
        lathe(COAT, [(.30, .0), (.31, .02), (.18, .04), (.165, .18), (.10, .21), (0, .21)], (0, 0, 1.165), (-5, 0, 0), 14, SKIN); lathe(GOLD, [(.178, .045), (.19, .06), (.176, .08)], (0, 0, 1.165), (-5, 0, 0), 14, bevel=0); [horn((.34, .22, .16), [(0, -.185, 1.012), (s * .08, -.19, .995), (s * .15, -.15, 1.03)], [.024, .026, .006], 6) for s in (1, -1)]
        on('torso'); [lathe(GOLD, [(.024, -.01), (.045, -.01), (.045, .01), (.024, .01), (.024, -.01)], (.19 - i * .045, -.215 - .02 * math.sin(i / 8 * 3.14), .84 - i * .05), (90 if i % 2 else 20, 0, 30), 7, bevel=0) for i in range(9)]
        on('foreL'); h = at_('foreL') + Vector((.01, -.03, -.24)); limb(WOOD, (h.x, h.y - .03, .02), (h.x, h.y - .03, 1.42), .018, m=SKIN); [bx(GOLD, (.045, .045, .025), (h.x, h.y - .03, z), bevel=0) for z in (.3, .6, .9, 1.2)]; cry((h.x, h.y - .03, 1.40), (h.x, h.y - .03, 1.60), .045, CYA)
    if kind == 'eos':                            # Mother Eos: a gold band over the eyes, long silver hair, a crescent behind the head
        lathe(GOLD, [(.168, -.03), (.178, 0), (.168, .035)], (0, -.012, 1.085), n=14); S = (.78, .80, .90); lathe(S, [(.19, -.10), (.195, .04), (.15, .15), (0, .195)], (0, .02, 1.07), n=12, m=SKIN); [horn(S, [(s * .15, .03, 1.10), (s * .19, -.02, .86), (s * .15, -.10, .62)], [.055, .05, .012], 6) for s in (1, -1)]; horn(S, [(0, .13, 1.10), (0, .22, .80), (0, .20, .40)], [.12, .11, .02], 7)
        horn(GOLD, [(math.sin(a) * .34, .12, 1.12 + math.cos(a) * .34) for a in [math.radians(d) for d in range(-130, 131, 20)]], [.006 + .024 * math.cos(math.radians(d) * .68) for d in range(-130, 131, 20)], 6, METAL)
    if kind in ('ferry', 'scout'):               # hoods
        lathe(COAT, [(.215, -.15), (.225, .0), (.20, .13), (.09, .23), (0, .27)], (0, .035, 1.06), (-10, 0, 0), 12, SKIN); lathe((.05, .05, .09), [(0, .0), (.155, .0)], (0, -.183, 1.045), (90, 0, 0), 12, SKIN, 0) if kind == 'ferry' else el(SK, (.142, .10, .155), (0, -.095, 1.045), n=12, r=8)
        if kind == 'scout': [el((.10, .07, .10), (.019, .013, .029), (s * .056, -.186, 1.07), n=7, r=5) for s in (1, -1)]; [bx((.50, .26, .12), (.055, .02, .014), (s * .058, -.183, 1.115), (0, s * -10, 0), m=SKIN, bevel=0) for s in (1, -1)]; [horn((.62, .34, .16), [(0.02, -.15, 1.20), (s * .09, -.185, 1.15), (s * .145, -.13, 1.05)], [.035, .034, .010], 6) for s in (1, -1)]; [horn((.62, .34, .16), [(s * .13, -.12, .95), (s * .15, -.20, .84), (s * .13, -.235, .70)], [.035, .036, .012], 7) for s in (1, -1)]
        else: [el(TEAL, (.024, .014, .030), (s * .058, -.195, 1.065), m=FIX, n=8, r=4) for s in (1, -1)]; lathe(TR, [(.150, 0), (.178, .02), (.16, .03), (.150, 0)], (0, -.165, 1.045), (90, 0, 0), 12, bevel=0)
    if kind == 'selma':                          # captain of the Ferrymen: a red crest of hair, brass goggles up on the brow
        RH = (.76, .24, .12); lathe(RH, [(.18, -.10), (.185, .04), (.14, .15), (0, .19)], (0, .03, 1.08), n=11, m=SKIN); [horn(RH, [(x, -.10 + abs(x) * .5, 1.20), (x * 1.3, -.06, 1.33 - abs(x) * .3), (x * 1.5 + .05, .06, 1.37 - abs(x) * .5)], [.05, .04, .006], 5) for x in (-.10, -.03, .05, .11)]
        lathe(WOOD_D, [(.18, -.018), (.187, 0), (.18, .018)], (0, .0, 1.175), n=12, m=SKIN, bevel=0); [lathe(GOLD, [(.0, .03), (.045, .03), (.055, 0), (.05, -.02)], (s * .065, -.17, 1.18), (80, 0, 0), 9) for s in (1, -1)]; [lathe(CYA, [(0, .036), (.036, .034)], (s * .065, -.17, 1.18), (80, 0, 0), 9, FIX, 0) for s in (1, -1)]
    if kind in ('ferry', 'selma'):               # a lantern on a pole
        on('foreR'); h = at_('foreR') + Vector((-.01, -.03, -.24)); limb(WOOD, (h.x, h.y - .03, .10), (h.x, h.y - .03, 1.38), .017, m=SKIN); horn(GUN, [(h.x, h.y - .03, 1.36), (h.x, h.y - .14, 1.44), (h.x, h.y - .26, 1.38)], [.016, .014, .012], 5, METAL); bone('lamp', 'foreR', (h.x, h.y - .26, 1.37)); L = Vector((h.x, h.y - .26, 1.17)); lathe(GOLD_D, [(0, 0), (.07, 0), (.075, .025), (0, .025)], L, n=6); lathe(WARM if kind == 'selma' else TEAL, [(0, .03), (.05, .035), (.058, .08), (.045, .13), (0, .135)], L, n=6, m=FIX, bevel=0); lathe(GOLD_D, [(.075, .135), (.03, .18), (0, .20)], L, n=6); [limb(GOLD_D, L + Vector((math.cos(a) * .062, math.sin(a) * .062, .02)), L + Vector((math.cos(a) * .062, math.sin(a) * .062, .14)), .007, m=METAL, n=4) for a in [math.tau * i / 6 for i in range(6)]]
    if kind == 'scout': on('foreR'); h = at_('foreR') + Vector((-.01, -.07, -.25)); cry(h, h + Vector((-.02, -.05, .22)), .06, CYA); cry(h, h + Vector((.03, -.08, -.10)), .05, CYA)


# ---------- what a run drops and a purse holds: one small set of things, the same in the hall and on every button ----------
def ring(col, r, k, c, n=16, m=METAL, a0=0., a1=360.):   # a rod bent round a centre in the x, z plane
    full = a1 - a0 >= 359.9; q = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    return put(tube('r', [Vector(c) + Vector((math.cos(a) * r, 0, math.sin(a) * r)) for a in q], [k] * (n + 1), col, n=6, **kw(m, 0)))
def coin():                                      # the Guild's coin: a milled rim and an anvil struck on both faces
    foe(80, 'coin', 'prop'); C = (0, 0, .5); lathe(GOLD, [(0, -.055), (.36, -.055), (.375, -.085), (.455, -.085), (.48, -.055), (.48, .055), (.455, .085), (.375, .085), (.36, .055), (0, .055)], C, (90, 0, 0), 20, bevel=.008)
    for i in range(20): a = math.tau * i / 20; bx((.95, .74, .40), (.022, .10, .05), Vector(C) + Vector((math.cos(a) * .482, 0, math.sin(a) * .482)), (0, -math.degrees(a), 0), bevel=0)
    for s, r in ((-1, 0), (1, 180)): slab((.98, .80, .46), [(-.27, .13), (-.15, .05), (-.07, .03), (-.07, -.06), (-.16, -.13), (-.16, -.18), (.16, -.18), (.16, -.13), (.07, -.06), (.07, .03), (.20, .05), (.20, .15), (-.20, .15)], .05, (0, s * .065, .5), (0, 0, r), bevel=.008)
def splinter():                                  # a splinter of the Rift: what a beaten foe leaves
    foe(81, 'splinter', 'prop'); cry((0, 0, .5), (0, 0, 1.), .20, n=6); cry((0, 0, .52), (0, 0, .06), .20, n=6); cry((.10, -.05, .40), (.30, -.10, .72), .085); cry((-.10, .03, .46), (-.28, .02, .22), .075)
def ore():                                       # a lump of ore: dark stone split open over amber crystal
    foe(82, 'ore', 'prop'); rk(GUN, (.62, .52, .34), (0, 0, .17), (0, 0, 14), .74, .07); rk(GUN_D, (.34, .30, .26), (.27, -.12, .13), (0, 8, 40), .7, .06); rk(GUN_W, (.30, .28, .20), (-.27, -.10, .10), (0, -6, -20), .7, .05)
    for a, b, r in (((0, 0, .22), (.02, -.02, .92), .15), ((.12, -.10, .20), (.32, -.22, .68), .10), ((-.13, -.08, .20), (-.34, -.18, .62), .105), ((-.03, -.18, .16), (-.06, -.40, .46), .075), ((.10, .12, .22), (.20, .26, .66), .085)): cry(a, b, r, (1., .74, .36), CRY)
def flask():                                     # a draught: round glass in a brass cage, a cork on a chain
    foe(83, 'flask', 'prop'); el(VIO, (.33, .33, .32), (0, 0, .36), m=CRY, n=14, r=9); el(VIO, (.25, .25, .14), (0, 0, .24), m=GLOW, n=12, r=6); lathe(GOLD, [(.12, .64), (.155, .65), (.155, .70), (.10, .72), (.10, .84), (.135, .85), (.135, .90), (.08, .90), (.08, .64)], (0, 0, 0), n=12); lathe((.62, .42, .26), [(0, .88), (.085, .88), (.10, .99), (.07, 1.0), (0, 1.0)], (0, 0, 0), n=9, m=SKIN)
    lathe(GOLD_D, [(.14, 0), (.24, .0), (.25, .05), (.19, .08), (.14, .05), (.14, 0)], (0, 0, 0), n=12)
    for i in range(4): a = math.tau * (i + .5) / 4; d = Vector((math.cos(a), math.sin(a), 0)); horn(GOLD, [d * .20 + Vector((0, 0, .06)), d * .345 + Vector((0, 0, .25)), d * .345 + Vector((0, 0, .47)), d * .14 + Vector((0, 0, .67))], [.026, .024, .024, .026], 6, METAL)
def riftheart():                                 # a Rift Heart small enough to carry: two lobes of crystal in a cage of dark iron
    foe(84, 'heartlet', 'prop'); H = [(0, .02), (.22, .22), (.40, .46), (.44, .68), (.34, .86), (.17, .88), (0, .74), (-.17, .88), (-.34, .86), (-.44, .68), (-.40, .46), (-.22, .22)]
    slab(VIO, H, .20, (0, 0, 0), m=CRY, bevel=.05); slab(VIO, [(x * .70, .12 + (z - .02) * .74) for x, z in H], .30, (0, 0, 0), m=CRY, bevel=.05); slab(VIO, [(x * .34, .28 + (z - .02) * .46) for x, z in H], .35, (0, 0, 0), m=GLOW, bevel=.02)
    P = [Vector((x * 1.05, 0, .5 + (z - .5) * 1.05)) for x, z in H]; put(tube('h', P + P[:1], [.038] * 13, GOLD, n=6, **kw(METAL, 0)))
    for x, z in ((.44, .68), (-.44, .68), (0, .74), (0, .0)): lathe((.95, .74, .40), [(0, -.09), (.055, -.05), (.055, .05), (0, .09)], (x * 1.05, 0, .5 + (z - .5) * 1.05), (90, 0, 0), 6, bevel=0)
def key(art, name, MAIN, TRIM, G):               # keys: a gothic rose for a bow, a banded shaft, two wards
    foe(art, name, 'prop'); C = Vector((0, 0, .75)); ring(MAIN, .205, .056, C, 18)
    for i in range(4 if art == 85 else 3): a = math.pi / 2 + math.tau * i / (4 if art == 85 else 3); ring(TRIM, .070, .026, C + Vector((math.cos(a) * .095, 0, math.sin(a) * .095)), 10); lathe(TRIM, [(0, -.06), (.05, -.03), (.05, .03), (0, .06)], C + Vector((math.cos(a) * .235, 0, math.sin(a) * .235)), (90, 0, 0), 6, bevel=0)
    el(VIO, (.055, .075, .055), C, m=GLOW, n=8, r=6); lathe(MAIN, [(0, -.02), (.068, -.02), (.068, .44), (.052, .45), (.052, .49), (.10, .505), (.10, .55), (0, .57)], (0, 0, 0), n=10)
    for z in (.06, .30): lathe(TRIM, [(.07, -.025), (.090, -.014), (.090, .014), (.07, .025)], (0, 0, z), n=10, bevel=0)
    for z, w, h in ((.19, .23, .115), (.03, .18, .10)): bx(MAIN, (w, .085, h), (w / 2 + .03, 0, z), bevel=.012); bx(TRIM, (.06, .10, h * 1.25), (w + .03, 0, z), bevel=.010)
    if art == 86: [cry(C + Vector((s * .20, 0, .05)), C + Vector((s * .36, 0, .20)), .05) for s in (1, -1)]; cry(C + Vector((0, 0, .19)), C + Vector((0, 0, .38)), .055)
def cell():                                      # energy: a bolt caught in a glass capsule with brass ends
    foe(87, 'cell', 'prop'); B = [(.06, .98), (-.30, .46), (-.07, .46), (-.13, .02), (.30, .60), (.06, .60), (.20, .98)][::-1]
    slab((1., .66, .10), B, .22, (0, 0, 0), m=FIX, bevel=.035); slab(GOLD_D, [(x * 1.16 + .0, .5 + (z - .5) * 1.10) for x, z in B], .13, (0, .02, 0), bevel=.02)
def gem():                                       # a Minisol: a cut violet stone in four claws
    foe(88, 'minisol', 'prop'); lathe(VIO, [(0, .06), (.40, .62), (.42, .66), (.27, .86), (0, .87)], (0, 0, 0), n=8, m=CRY, bevel=0); lathe(VIO, [(0, .30), (.17, .62), (.13, .80), (0, .80)], (0, 0, 0), n=8, m=GLOW, bevel=0)
    lathe(GOLD, [(.405, .60), (.45, .61), (.45, .67), (.405, .68), (.405, .60)], (0, 0, 0), n=16, bevel=0)
    for i in range(4): a = math.tau * (i + .5) / 4; d = Vector((math.cos(a), math.sin(a), 0)); horn(GOLD, [Vector((0, 0, .05)) + d * .04, d * .27 + Vector((0, 0, .36)), d * .445 + Vector((0, 0, .62)), d * .38 + Vector((0, 0, .78))], [.030, .026, .030, .012], 6, METAL)
def dust():                                      # Rift Dust: a four-pointed star of light with grains round it
    foe(89, 'dust', 'prop'); C = Vector((0, 0, .5))
    for i in range(4): a = math.tau * i / 4; d = Vector((math.cos(a), 0, math.sin(a))); cry(C + d * .02, C + d * .50, .115, n=4)
    for i in range(4): a = math.tau * (i + .5) / 4; d = Vector((math.cos(a), 0, math.sin(a))); cry(C + d * .02, C + d * .27, .085, n=4)
    el(VIO, (.13, .15, .13), C, m=GLOW, n=8, r=6); q = random.Random(4)
    for x, z, k in ((.34, .86, .05), (-.36, .80, .035), (.38, .18, .035), (-.32, .16, .055)): cry((x, 0, z), (x, 0, z + k * 1.5), k); cry((x, 0, z), (x, 0, z - k * 1.5), k)
def door():                                      # the gate of a hall: two iron leaves that slide into the wall, held by a wheel with four bolts
    foe(90, 'door', 'prop'); HW, H = .92, 3.02; bone('L', 'root', (0, 0, 0)); bone('R', 'root', (0, 0, 0)); C = Vector((0, -.07, 1.42)); bone('lock', 'L', C); bone('wheel', 'lock', C)
    for i in range(4): bone(f'k{i}', 'lock', C)
    A = lambda w, h: [(-w, 0), (w, 0), (w, h * .66), (w * .62, h * .86), (0, h), (-w * .62, h * .86), (-w, h * .66)]
    for s, q in ((1, 'R'), (-1, 'L')):
        on(q); bx(GUN, (HW, .09, H), (s * HW / 2, .02, H / 2), bevel=.012); bx(GOLD_D, (.07, .15, H), (s * .036, 0, H / 2), bevel=.012); bx(GUN_D, (.05, .13, H), (s * .10, -.005, H / 2), bevel=.01)
        for z in (.16, 1.42, 2.42): bx(GUN_W, (HW, .15, .13), (s * HW / 2, 0, z), bevel=.018); [rivet(GOLD, (s * x, -.078, z), k=.032) for x in (.22, .42, .62, .80)]
        for z, h in ((.29, 1.00), (1.55, .78)):   # gothic panels: a frame, a sunk plate, a lit slit with a cross bar
            c = s * .50; slab(GOLD_D, A(.27, h), .05, (c, -.035, z), bevel=.010); slab(GUN_D, A(.215, h * .90), .05, (c, -.050, z + .035), bevel=.008); slab(VIO, A(.055, h * .66), .05, (c, -.062, z + .10), m=GLOW, bevel=0)
            bx(GOLD_D, (.30, .05, .035), (c, -.075, z + h * .40), bevel=.006); lathe(GOLD, [(0, -.03), (.05, -.02), (.05, .02), (0, .03)], (c, -.085, z + h * .40), (90, 0, 0), 6, bevel=0)
        for z in (2.58, 2.76): bx(GUN_D, (HW - .16, .11, .05), (s * (HW / 2 + .06), 0, z), bevel=.01)
        for x in (.24, .46, .68, .86): horn(GUN_W, [(s * x, -.02, .10), (s * x, -.05, .02), (s * x, -.05, -.02)], [.05, .035, .01], 5, METAL)
    on('lock'); lathe(GUN_D, [(0, -.03), (.34, -.03), (.37, .01), (.34, .06), (0, .06)], C, (90, 0, 0), 16); lathe(GOLD_D, [(.29, .05), (.35, .05), (.35, .085), (.29, .085), (.29, .05)], C, (90, 0, 0), 16, bevel=.006)
    for i in range(8): a = math.tau * (i + .5) / 8; rivet(GOLD, C + Vector((math.cos(a) * .32, -.085, math.sin(a) * .32)), k=.028)
    for i in range(4): a = math.tau * i / 4 + math.pi / 4; d = Vector((math.cos(a), 0, math.sin(a))); on(f'k{i}'); bx(GUN_W, (.34, .08, .12), C + d * .42 + Vector((0, -.02, 0)), (0, -math.degrees(a), 0), .94); bx(GOLD, (.08, .11, .16), C + d * .57 + Vector((0, -.02, 0)), (0, -math.degrees(a), 0), bevel=.014)
    on('wheel'); lathe(VIO, [(0, .06), (.15, .06), (.11, .13), (0, .15)], C, (90, 0, 0), 8, GLOW, 0); ring(GOLD, .235, .034, C + Vector((0, -.12, 0)), 20)
    for i in range(6): a = math.tau * i / 6; d = Vector((math.cos(a), 0, math.sin(a))); limb(GOLD, C + d * .10 + Vector((0, -.14, 0)), C + d * .235 + Vector((0, -.12, 0)), .020, m=METAL, n=5); lathe((.95, .74, .40), [(0, -.045), (.035, -.02), (.035, .02), (0, .045)], C + d * .285 + Vector((0, -.12, 0)), (90, 0, 0), 6, bevel=0)
    lathe((.95, .74, .40), [(.05, .13), (.075, .15), (.05, .18), (0, .19)], C, (90, 0, 0), 8, bevel=0)
# ---------- v38: eight more kinds, each with a shape no other foe has ----------
IVO, IRON_R, MOSS_, CLOTH, CLOTH_D = (.88, .84, .74), (.36, .27, .27), (.24, .34, .30), (.20, .24, .40), (.11, .13, .24)
def ring_pts(n, rx, ry, cx=0., cy=0., a0=0.): return [(cx + rx * math.cos(a0 + math.tau * k / n), cy + ry * math.sin(a0 + math.tau * k / n)) for k in range(n)]

def boar():                                     # an iron boar: a wedge of plate and tusk, all of it in front
    foe(30, 'boar', 'quad'); Z = .46; bone('body', 'root', (0, 0, Z)); bone('chest', 'body', (0, -.10, Z)); bone('head', 'chest', (0, -.34, .46)); bone('jaw', 'head', (0, -.44, .36)); bone('tail', 'body', (0, .38, .50)); bone('tail2', 'tail', (0, .46, .44))
    for i, (s, y, p) in enumerate(((1, -.20, 'chest'), (-1, -.20, 'chest'), (1, .24, 'body'), (-1, .24, 'body'))): bone(f'l{i}', p, (s * .17, y, .34)); bone(f's{i}', f'l{i}', (s * .18, y + (.02 if i < 2 else .06), .18))
    on('body'); el(HIDE_D, (.19, .30, .19), (0, .16, .44)); el(HIDE, (.17, .16, .16), (0, .27, .45)); lathe(GUN, [(.17, -.05), (.205, -.02), (.20, .04), (.16, .07)], (0, .14, .46), (90, 0, 0), 12); lathe(GOLD, [(.196, -.012), (.212, 0), (.196, .012)], (0, .20, .46), (90, 0, 0), 12, bevel=0)
    on('chest'); el(HIDE, (.225, .24, .245), (0, -.12, .50)); el(VIO, (.16, .12, .10), (0, -.12, .34), m=GLOW, n=8, r=5)
    for j, (y, r) in enumerate(((-.24, .22), (-.12, .25), (.01, .23))): slab((GUN_W, GUN, GUN_W)[j], [(r * math.cos(a), r * math.sin(a) * 1.02) for a in (math.radians(d) for d in (8, 35, 62, 90, 118, 145, 172))] + [(r * .84 * math.cos(a), r * .84 * math.sin(a)) for a in (math.radians(d) for d in (172, 145, 118, 90, 62, 35, 8))], .15, (0, y, .50), (-14, 0, 0))
    for i in range(9): y = -.32 + i * .078; on('chest' if i < 5 else 'body'); h = (.10, .15, .19, .20, .18, .15, .12, .10, .07)[i]; horn(GUN_D if i % 2 else IRON_R, [(0, y, .70 - abs(i - 3) * .012), (0, y + .05, .74 + h * .6), (0, y + .13, .74 + h)], [.034, .026, .003], 5, METAL)
    on('head'); el(HIDE_D, (.15, .19, .155), (0, -.40, .48)); limb(HIDE, (0, -.46, .45), (0, -.64, .38), .105, .085); lathe(IRON_R, [(.0, .0), (.09, 0), (.094, .02), (.07, .045), (0, .045)], (0, -.625, .385), (100, 0, 0), 10); [bx(GUN_D, (.026, .02, .034), (s * .032, -.672, .378), (10, 0, 0)) for s in (1, -1)]
    slab(GUN_W, [(-.115, .16), (.115, .16), (.10, .0), (.05, -.15), (-.05, -.15), (-.10, 0)], .05, (0, -.50, .555), (58, 0, 0)); bx(GOLD, (.035, .05, .27), (0, -.53, .59), (58, 0, 0), .6); studs(GOLD, [(s * .08, -.45, .625) for s in (1, -1)] + [(s * .055, -.58, .53) for s in (1, -1)], .013, (32, 0, 0))
    for s in (1, -1):
        horn(IVO, [(s * .085, -.56, .34), (s * .175, -.66, .34), (s * .19, -.72, .44), (s * .15, -.72, .56)], [.042, .040, .028, .003], 7); lathe(GOLD, [(.040, -.012), (.050, 0), (.040, .012)], (s * .165, -.645, .338), (60, 0, s * 30), 8, bevel=0)
        el(EMB, (.024, .02, .017), (s * .118, -.485, .53), (0, 0, s * 20), m=FIX, n=6, r=4); horn(HIDE_W, [(s * .11, -.32, .58), (s * .20, -.28, .66), (s * .23, -.20, .64)], [.05, .036, .004], 5)
    on('jaw'); bx(HIDE_D, (.12, .20, .05), (0, -.52, .325), (-6, 0, 0), .8); [horn(IVO, [(s * .04, -.60, .34), (s * .045, -.625, .385)], [.014, .002], 4) for s in (1, -1)]
    on('chest'); tufts(HIDE_W, [((s * (.10 + .02 * k), -.30, .62 - k * .055), (s * (.16 + .03 * k), -.17, .60 - k * .07)) for s in (1, -1) for k in range(5)], .036)
    for i in range(4):
        s = 1 if i % 2 == 0 else -1; on(f'l{i}'); a, k = at_(f'l{i}'), at_(f's{i}'); el(HIDE, (.075, .11, .13), a + Vector((0, .01, 0))); limb(HIDE, a, k, .070, .052); slab(GUN, [(-.06, .07), (.06, .07), (.07, -.02), (0, -.10), (-.07, -.02)], .024, a + Vector((s * .078, 0, -.01)), (0, s * 6, s * 90)); studs(GOLD, [a + Vector((s * .096, 0, .02))], .017, (0, s * 90, 0))
        on(f's{i}'); f = Vector((s * .18, a.y - .01, .04)); limb(GUN, k, f, .052, .045, m=METAL); bx(GUN_D, (.10, .13, .055), f + Vector((0, -.02, -.012)), taper=.82); [horn(GOLD_D, [f + Vector((x, -.07, -.01)), f + Vector((x, -.12, -.03))], [.018, .004], 4, METAL) for x in (-.026, .026)]
    on('tail'); limb(HIDE_D, (0, .38, .50), (0, .46, .44), .022, .016); on('tail2'); limb(HIDE_D, (0, .46, .44), (0, .50, .34), .016, .01); tufts(HIDE_W, [((0, .50, .35), (x, .53, .25)) for x in (-.03, 0, .03)], .02)
    on('body'); [cry((s * .10, .10 + j * .12, .60), (s * .17, .17 + j * .12, .76 - j * .04), .034, VIO if j else CYA) for s in (1, -1) for j in range(2)]

def archer():                                   # a sexton with a windlass crossbow: tall, thin, a hood to a point, a quiver of lit bolts
    foe(31, 'archer', 'biped'); biped(.46, .14, .80, .07, .88, el_=(.04, -.02))
    on('hips'); el(CLOTH_D, (.10, .085, .09), (0, 0, .46)); lathe(LEATH, [(.108, -.022), (.118, 0), (.108, .022)], (0, 0, .50), n=10); bx(GOLD, (.045, .03, .045), (0, -.115, .50)); [slab(c, [(-w, 0), (w, 0), (w * 1.2, -.24), (w * .3, -.31), (-w * .7, -.22), (-w * 1.2, -.28)], .016, (x, y, .49), (r, 0, z), SKIN) for x, y, r, z, w, c in ((0, -.10, 7, 0, .055, RED), (.095, .01, 10, 90, .06, CLOTH), (-.095, .01, 10, -90, .06, CLOTH), (0, .10, -9, 0, .08, CLOTH_D))]
    on('torso'); lathe(CLOTH, [(.085, -.14), (.105, -.06), (.135, .07), (.10, .13), (.05, .16)], (0, 0, .67), n=10, m=SKIN); slab(GUN, [(-.085, .09), (.085, .09), (.075, -.05), (0, -.12), (-.075, -.05)], .03, (0, -.105, .68), (8, 0, 0)); horn(LEATH, [(-.11, -.06, .80), (0, -.142, .68), (.10, -.07, .55)], [.015, .016, .015], 5); studs(GOLD, [(s * .06, -.128, .75) for s in (1, -1)], .011)
    limb(LEATH, (-.07, .13, .50), (.10, .15, .84), .055, .062); [limb(VIO, (.07 + x, .15 + y, .82), (.10 + x * 1.6, .16 + y * 1.6, .98), .010, m=GLOW, n=5) for x, y in ((0, 0), (.028, .012), (-.026, .014), (.006, -.028))]; lathe(GOLD, [(.060, -.012), (.070, 0), (.060, .012)], (.088, .149, .80), (0, 26, 0), 9, bevel=0)
    on('head'); el(CLOTH_D, (.085, .09, .10), (0, -.01, .955)); horn(CLOTH, [(0, -.055, .985), (0, .01, 1.075), (0, .13, 1.12), (0, .24, 1.06)], [.105, .100, .055, .006], 9); lathe(CLOTH, [(.088, -.09), (.128, -.05), (.118, .02), (.10, .06)], (0, -.005, .94), (12, 0, 0), 10, SKIN); lathe(GOLD_D, [(.082, -.008), (.092, 0), (.082, .008)], (0, -.098, .955), (84, 0, 0), 10, bevel=0)
    slab(IVO, [(-.058, .055), (.058, .055), (.052, -.02), (.022, -.07), (-.022, -.07), (-.052, -.02)], .03, (0, -.092, .955), (-4, 0, 0), SKIN); [bx(EMB if s > 0 else GUN_D, (.026, .012, .018), (s * .026, -.112, .965), (0, 0, s * 8), m=FIX if s > 0 else METAL, bevel=0) for s in (1, -1)]; lathe(GOLD, [(.020, -.012), (.027, 0), (.020, .02)], (.026, -.112, .965), (90, 0, 0), 9, bevel=0); [bx(GUN_D, (.005, .01, .024), (x, -.108, .908), bevel=0) for x in (-.016, 0, .016)]
    for s, q in LR:
        on('arm' + q); A, E = at_('arm' + q), at_('fore' + q); limb(CLOTH, A, E, .042, .034); slab(GUN_W, [(-.05, .03), (.05, .03), (.04, -.05), (0, -.075), (-.04, -.05)], .022, A + Vector((s * .045, 0, .01)), (0, s * 18, s * 90)); on('fore' + q); H = E + Vector((-s * .075, -.15, .005)); limb(LEATH, E, H, .034, .030); lathe(GOLD_D, [(.032, -.01), (.040, 0), (.032, .01)], E.lerp(H, .75), (80, 0, 0), 8, bevel=0); el(GUN_D, (.032,) * 3, H, n=7, r=4, m=METAL)
        on('leg' + q); L, K = at_('leg' + q), at_('shin' + q); limb(CLOTH_D, L, K, .048, .036); on('shin' + q); limb(LEATH, K, (K.x, .01, .05), .040, .036); bx(LEATH, (.075, .17, .055), (K.x, -.045, .028), taper=.75, m=SKIN); [lathe(GOLD_D, [(.040, -.007), (.046, 0), (.040, .007)], (K.x, .005, z), n=8, bevel=0) for z in (.12, .19)]; bx(GUN, (.05, .03, .07), (K.x, -.035, K.z), taper=.7)
    on('foreR'); O = Vector((-.10, at_('foreR').y - .20, at_('foreR').z + .02))
    bx(LEATH, (.036, .44, .045), O, (0, 0, -4), m=SKIN); bx(GUN_W, (.020, .40, .016), O + Vector((0, -.02, .030)), (0, 0, -4)); bx(GUN_D, (.05, .06, .06), O + Vector((0, .20, -.01)), (14, 0, -4)); lathe(GOLD, [(.0, -.045), (.036, -.045), (.036, .045), (0, .045)], O + Vector((0, .11, .0)), (0, 90, 0), 9); [horn(GOLD_D, [O + Vector((s * .045, .11, 0)), O + Vector((s * .058, .11, .06))], [.010, .010], 5, METAL) for s in (1, -1)]
    [horn(GUN_W, [O + Vector((s * .01, -.20, .012)), O + Vector((s * .13, -.215, .012)), O + Vector((s * .245, -.12, .012))], [.024, .020, .007], 6, METAL) for s in (1, -1)]; [limb(CYA, O + Vector((s * .243, -.12, .014)), O + Vector((0, .05, .034)), .0045, m=GLOW, n=4) for s in (1, -1)]
    limb(VIO, O + Vector((0, .05, .045)), O + Vector((0, -.27, .045)), .010, m=GLOW, n=5); horn(VIO, [O + Vector((0, -.26, .045)), O + Vector((0, -.35, .045))], [.024, .001], 4, GLOW); lathe(GOLD, [(.026, -.01), (.034, 0), (.026, .01)], O + Vector((0, -.215, .01)), (90, 0, 0), 8, bevel=0)

def sapper():                                   # a squat miner bent under a powder keg with the fuse already lit
    foe(32, 'sapper', 'biped'); biped(.30, .19, .55, .10, .58, el_=(.06, .0)); 
    on('hips'); el(LEATH, (.15, .13, .10), (0, 0, .31)); lathe(GOLD_D, [(.148, -.018), (.160, 0), (.148, .018)], (0, 0, .345), n=11); slab(LEATH, [(-.09, 0), (.09, 0), (.10, -.15), (0, -.19), (-.10, -.15)], .02, (0, -.13, .34), (8, 0, 0), SKIN)
    on('torso'); el(IRON_R, (.18, .15, .16), (0, -.01, .46)); [horn(LEATH, [(s * .12, -.06, .60), (s * .10, -.155, .48), (s * .12, -.10, .36)], [.017, .018, .016], 5) for s in (1, -1)]; bx(GOLD, (.05, .025, .05), (0, -.165, .47)); limb(LEATH, (-.10, -.155, .47), (.10, -.155, .47), .015, n=5)
    C = Vector((0, .235, .60)); lathe(LEATH, [(0, -.22), (.145, -.22), (.182, -.10), (.192, 0), (.182, .10), (.145, .22), (0, .22)], C, (14, 0, 0), 14, SKIN); [lathe(GUN_W, [(r, -.018), (r + .012, 0), (r, .018)], C + Vector((0, -math.sin(math.radians(14)) * h, h * .97)), (14, 0, 0), 14, bevel=0) for h, r in ((-.17, .160), (-.07, .184), (.07, .184), (.17, .160))]
    lathe(GUN_D, [(0, 0), (.055, 0), (.045, .03), (0, .035)], C + Vector((0, -.052, .212)), (14, 0, 0), 9); horn(IVO, [C + Vector((0, -.055, .23)), C + Vector((.03, -.07, .31)), C + Vector((.09, -.05, .34)), C + Vector((.13, -.02, .30))], [.012, .012, .011, .010], 5); el(EMB, (.042,) * 3, C + Vector((.135, -.018, .295)), m=FIX, n=7, r=5); [horn(EMB, [C + Vector((.135, -.018, .295)), C + Vector((.135 + x, -.018 + y, .295 + z))], [.018, .001], 4, FIX) for x, y, z in ((.07, 0, .05), (.03, .05, .08), (.05, -.05, -.02), (0, -.03, .09))]
    slab(RED, [(-.05, .05), (.05, .05), (.05, -.05), (-.05, -.05)], .015, C + Vector((-.145, .12, 0)), (14, 0, -50), SKIN, 0); slab(IVO, [(0, .034), (.03, -.02), (-.03, -.02)], .02, C + Vector((-.15, .124, 0)), (14, 0, -50), SKIN, 0)
    on('head'); el(HIDE, (.115, .115, .11), (0, -.07, .66)); lathe(GUN, [(.15, -.03), (.155, -.01), (.125, .03), (.10, .08), (.05, .115), (0, .12)], (0, -.055, .71), (-8, 0, 0), 12); lathe(GOLD_D, [(.150, -.010), (.160, 0), (.150, .010)], (0, -.057, .695), (-8, 0, 0), 12, bevel=0); lathe(GUN_D, [(0, 0), (.036, 0), (.044, .045), (0, .045)], (0, -.165, .765), (72, 0, 0), 9); el(CYA, (.034, .014, .034), (0, -.215, .782), m=FIX, n=8, r=4)
    horn(HIDE_W, [(0, -.165, .665), (0, -.225, .640)], [.040, .030], 7); [lathe(GUN_D, [(.026, -.014), (.036, 0), (.026, .02)], (s * .052, -.165, .685), (90, 0, s * 12), 9, bevel=0) for s in (1, -1)]; [el(VIO, (.023, .010, .023), (s * .054, -.180, .686), m=GLOW, n=7, r=4) for s in (1, -1)]
    tufts(IRON_R, [((.085 * math.cos(a), -.12 + .06 * math.sin(a), .60), (.12 * math.cos(a), -.175 + .06 * math.sin(a) - .02 * (i % 2), .46 + .02 * (i % 3))) for i, a in enumerate(math.radians(d) for d in range(180, 361, 18))], .036)
    for s, q in LR:
        on('arm' + q); A, E = at_('arm' + q), at_('fore' + q); limb(HIDE, A, E, .055, .045); lathe(GUN, [(.0, .05), (.06, .035), (.075, -.02), (.068, -.03)], A + Vector((s * .02, 0, .02)), (0, s * 25, 0), 9); on('fore' + q); H = E + Vector((0, -.13, -.05)); limb(LEATH, E, H, .050, .058); el(HIDE_D, (.055,) * 3, H, n=8, r=5); [horn(HIDE_W, [H + Vector((x, -.03, -.01)), H + Vector((x * 1.1, -.085, -.03))], [.018, .010], 5) for x in (-.03, 0, .03)]
        on('leg' + q); L, K = at_('leg' + q), at_('shin' + q); limb(LEATH, L, K, .075, .060); on('shin' + q); limb(GUN_D, K, (K.x, 0, .05), .060, .062, m=METAL); bx(GUN, (.125, .20, .07), (K.x, -.04, .035), taper=.8); lathe(GOLD_D, [(.060, -.01), (.070, 0), (.060, .01)], (K.x, 0, .11), n=9, bevel=0); bx(LEATH, (.09, .04, .08), (K.x, -.055, K.z), (0, 0, 0), .8, SKIN)
    on('foreR'); H = at_('foreR') + Vector((0, -.13, -.05)); limb(LEATH, H + Vector((0, .02, -.10)), H + Vector((0, -.05, .30)), .018); horn(GUN_W, [H + Vector((-.17, -.05, .20)), H + Vector((-.08, -.05, .285)), H + Vector((.0, -.05, .30)), H + Vector((.08, -.05, .285)), H + Vector((.17, -.05, .20))], [.004, .026, .034, .026, .004], 6, METAL); lathe(GOLD, [(.032, -.012), (.042, 0), (.032, .012)], H + Vector((0, -.04, .245)), (10, 0, 0), 8, bevel=0)

def scorpion():                                 # low and wide, the tail carries a lit phial over its head
    foe(33, 'scorpion', 'bug'); bone('body', 'root', (0, 0, .22)); bone('head', 'body', (0, -.22, .22)); bone('manL', 'head', (.13, -.26, .20)); bone('manR', 'head', (-.13, -.26, .20)); bone('abd', 'body', (0, .22, .24))
    T_ = [(0, .40, .30), (0, .55, .42), (0, .60, .60), (0, .52, .78), (0, .36, .88)]
    for i, p in enumerate(T_[:-1]): bone(f't{i}', 'abd' if i == 0 else f't{i - 1}', p)
    for i in range(8): s = 1 if i % 2 == 0 else -1; y = (-.16, -.04, .08, .20)[i // 2]; bone(f'l{i}', 'body', (s * .15, y, .22)); bone(f's{i}', f'l{i}', (s * .33, y + (-.08, -.02, .04, .12)[i // 2], .34))
    on('body'); el(HIDE_D, (.165, .27, .105), (0, 0, .22), n=12); el(VIO, (.13, .22, .06), (0, 0, .29), m=GLOW, n=10, r=5)
    for j in range(5): y, r = -.17 + j * .088, (.165, .185, .185, .17, .145)[j]; slab(SHELL if j % 2 else GUN, [(r * math.cos(a), .13 * math.sin(a)) for a in (math.radians(d) for d in (0, 30, 60, 90, 120, 150, 180))] + [(r * .82 * math.cos(a), .085 * math.sin(a)) for a in (math.radians(d) for d in (180, 150, 120, 90, 60, 30, 0))], .078, (0, y, .235), (-10, 0, 0)); horn(GOLD_D, [(0, y, .355), (0, y + .06, .40)], [.018, .003], 5, METAL)
    on('head'); el(GUN, (.15, .12, .085), (0, -.27, .23), n=11, r=5, m=METAL); slab(GUN_W, [(-.11, .04), (.11, .04), (.08, -.05), (0, -.08), (-.08, -.05)], .03, (0, -.31, .305), (62, 0, 0)); [el(EMB, (r,) * 3, (x, -.355 + abs(x) * .2, z), m=FIX, n=6, r=4) for x, z, r in ((.032, .275, .020), (-.032, .275, .020), (.075, .265, .014), (-.075, .265, .014))]; [horn(BONE_, [(s * .03, -.36, .20), (s * .045, -.41, .17), (s * .015, -.43, .15)], [.018, .014, .002], 5) for s in (1, -1)]
    for s, q in LR:
        on('man' + q); a, b, c = Vector((s * .13, -.26, .20)), Vector((s * .33, -.34, .24)), Vector((s * .30, -.52, .20)); limb(HIDE, a, b, .042, .038); el(GOLD_D, (.048,) * 3, b, n=8, r=5, m=METAL); limb(HIDE, b, c, .040, .048); el(GUN, (.085, .125, .065), c + Vector((0, -.08, 0)), (0, 0, s * -10), 11, 6, METAL); lathe(GOLD, [(.052, -.012), (.062, 0), (.052, .012)], c + Vector((0, .01, 0)), (90, 0, 0), 9, bevel=0)
        horn(GUN_W, [c + Vector((s * .045, -.14, 0)), c + Vector((s * .080, -.25, 0)), c + Vector((s * .015, -.35, 0))], [.045, .036, .004], 6, METAL); horn(GUN_W, [c + Vector((-s * .045, -.14, 0)), c + Vector((-s * .065, -.23, 0)), c + Vector((-s * .010, -.32, 0))], [.036, .028, .004], 6, METAL); [horn(IVO, [c + Vector((s * .058, -.20 - k * .04, 0)), c + Vector((s * .030, -.21 - k * .04, 0))], [.010, .002], 4) for k in range(3)]
    on('abd'); el(HIDE, (.115, .13, .085), (0, .30, .26)); lathe(GOLD_D, [(.095, -.014), (.108, 0), (.095, .014)], (0, .33, .27), (76, 0, 0), 11, bevel=0)
    for i in range(4):
        on(f't{i}'); a, b = Vector(T_[i]), Vector(T_[i + 1]); r = .078 - i * .009; M_ = a.lerp(b, .5); d = b - a; ang = math.degrees(math.atan2(d.y, d.z)); lathe(GUN if i % 2 else SHELL, [(r * .62, -d.length / 2), (r * .98, -d.length * .22), (r, d.length * .18), (r * .66, d.length / 2)], M_, (-ang, 0, 0), 10); el(VIO, (r * .62,) * 3, b, m=GLOW, n=8, r=5); horn(GOLD_D, [M_ + Vector((0, r * .7 * math.cos(math.radians(ang)), -r * .7 * math.sin(math.radians(ang)))), M_ + Vector((0, r * 1.7 * math.cos(math.radians(ang)), -r * 1.7 * math.sin(math.radians(ang)) + .02))], [.018, .002], 5, METAL)
    P_ = Vector(T_[-1]); el(CYA, (.085, .10, .085), P_ + Vector((0, -.05, .01)), m=CRY, n=11, r=7); el(CYA, (.050, .06, .050), P_ + Vector((0, -.05, .01)), m=FIX, n=8, r=5); [horn(GOLD, [P_ + Vector((x, .03, z)), P_ + Vector((x * 1.9, -.05, z * 1.9)), P_ + Vector((x * .8, -.145, z * .8))], [.014, .013, .010], 5, METAL) for x, z in ((.05, 0), (-.05, 0), (0, .05), (0, -.05))]; horn(IVO, [P_ + Vector((0, -.13, .01)), P_ + Vector((0, -.22, -.01)), P_ + Vector((0, -.27, -.09))], [.032, .022, .002], 6)
    for i in range(8): s = 1 if i % 2 == 0 else -1; a, k = at_(f'l{i}'), at_(f's{i}'); on(f'l{i}'); limb(HIDE, a, k, .034, .028); el(GOLD_D, (.036,) * 3, k, n=7, r=4, m=METAL); on(f's{i}'); f = Vector((k.x * 1.42, k.y * 1.5, 0)); limb(GUN, k, k.lerp(f, .55), .031, .024, m=METAL); limb(GUN_D, k.lerp(f, .55), f, .024, .004, m=METAL); [horn(GOLD_D, [k.lerp(f, t), k.lerp(f, t) + Vector((s * .045, 0, .02))], [.010, .002], 4, METAL) for t in (.25, .5)]

def crab():                                     # the ruin crab: a fallen bell tower for a shell, one claw far too big
    foe(34, 'ruincrab', 'bug'); bone('body', 'root', (0, 0, .28)); bone('head', 'body', (0, -.24, .30)); bone('manL', 'head', (.22, -.22, .28)); bone('manR', 'head', (-.22, -.22, .28))
    for i in range(6): s = 1 if i % 2 == 0 else -1; y = (-.12, .04, .20)[i // 2]; bone(f'l{i}', 'body', (s * .24, y, .26)); bone(f's{i}', f'l{i}', (s * .46, y * 1.3, .40))
    ST_, ST_D, ST_L = (.40, .42, .47), (.27, .28, .33), (.53, .54, .57)
    on('body'); el(RED, (.30, .25, .13), (0, 0, .28), n=13, r=6); el(HIDE_D, (.24, .20, .08), (0, 0, .20), n=11, r=5); lathe(GOLD_D, [(.275, -.02), (.30, 0), (.275, .02)], (0, .0, .32), n=14, bevel=0)
    lathe(ST_D, [(0, -.04), (.25, -.04), (.262, .0), (.232, .05), (0, .05)], (0, .05, .40), (-8, 0, 6), 8, SKIN); W = lambda a, r, z: Vector((r * math.cos(a), .06 + r * math.sin(a), z))
    for k in range(8): a = math.tau * (k + .5) / 8; bx(ST_ if k % 2 else ST_L, (.10, .07, .22 + .05 * ((k * 3) % 4) / 3), W(a, .185, .54), (0, 0, math.degrees(a) - 90), .9, SKIN); bx(ST_L if k % 2 else ST_, (.115, .085, .05), W(a, .19, .665 + .02 * (k % 2)), (0, 0, math.degrees(a) - 90), 1., SKIN)
    lathe(VIO, [(0, -.14), (.125, -.14), (.125, .12), (0, .14)], (0, .06, .56), n=8, m=GLOW, bevel=0); horn(ST_, [(.10, .16, .66), (.12, .17, .80), (.07, .13, .92)], [.050, .040, .034], 6); bx(ST_L, (.10, .10, .05), (.065, .125, .93), (0, -28, 8), 1., SKIN); limb(LEATH, (.05, .12, .91), (-.09, .02, .90), .016, n=5)
    lathe(GOLD, [(.0, .10), (.028, .095), (.045, .06), (.055, 0), (.080, -.045), (.070, -.05), (0, -.03)], (-.07, .035, .80), (0, 16, 0), 11); el(GUN_D, (.018,) * 3, (-.058, .035, .745), n=7, r=4, m=METAL); limb(GUN_D, (-.085, .03, .90), (-.098, .03, .895), .012, m=METAL, n=5); [cry((x, y, z), (x * 1.5, y + .03, z + h), .036, c) for x, y, z, h, c in ((-.16, .20, .58, .22, VIO), (-.10, .25, .52, .20, CYA), (.20, -.03, .58, .17, VIO))]; tufts(MOSS_, [(W(a, .235, .46), W(a, .27, .38 - .03 * (i % 3))) for i, a in enumerate(math.tau * k / 16 for k in range(16))], .034)
    on('head'); el(RED, (.15, .10, .085), (0, -.25, .28), n=11, r=5); [(limb(RED, (s * .055, -.29, .33), (s * .075, -.34, .46), .020, .017), el(GUN_D, (.034,) * 3, (s * .076, -.345, .475), n=8, r=5, m=METAL), el(EMB, (.024, .016, .024), (s * .077, -.372, .478), m=FIX, n=7, r=4)) for s in (1, -1)]; [horn(IVO, [(x, -.34, .25), (x * .7, -.37, .19)], [.016, .003], 5) for x in (-.06, -.025, .025, .06)]
    for s, q, k in ((1, 'L', 1.55), (-1, 'R', .88)):
        on('man' + q); a, b = Vector((s * .22, -.22, .28)), Vector((s * (.36 + .02 * k), -.34, .30)); limb(RED, a, b, .055, .055); el(GOLD_D, (.064,) * 3, b, n=8, r=5, m=METAL); c = b + Vector((-s * .03, -.12 * k, .03 * k)); el(RED, (.085 * k, .115 * k, .10 * k), c, (0, 0, s * 12), 12, 7); slab(GUN_W, [(-.06 * k, .07 * k), (.06 * k, .07 * k), (.07 * k, -.02 * k), (0, -.09 * k), (-.07 * k, -.02 * k)], .02, c + Vector((0, 0, .100 * k)), (90, 0, 0)); studs(GOLD, [c + Vector((x * k, y * k, .108 * k)) for x, y in ((.04, -.04), (-.04, -.04), (0, .06))], .013 * k, (0, 0, 0))
        horn(RED, [c + Vector((s * .03 * k, -.07 * k, .03 * k)), c + Vector((s * .05 * k, -.18 * k, .045 * k)), c + Vector((-s * .03 * k, -.26 * k, .01 * k))], [.058 * k, .046 * k, .005], 8); horn(RED, [c + Vector((0, -.07 * k, -.05 * k)), c + Vector((s * .01 * k, -.16 * k, -.075 * k)), c + Vector((-s * .03 * k, -.24 * k, -.02 * k))], [.044 * k, .034 * k, .005], 8); [horn(IVO, [c + Vector((s * .02 * k, (-.13 - j * .035) * k, .012 * k)), c + Vector((s * .02 * k, (-.13 - j * .035) * k, -.018 * k))], [.014 * k, .002], 4) for j in range(3)]
    for i in range(6): s = 1 if i % 2 == 0 else -1; a, k = at_(f'l{i}'), at_(f's{i}'); on(f'l{i}'); limb(RED, a, k, .050, .042); el(GOLD_D, (.050,) * 3, k, n=8, r=4, m=METAL); on(f's{i}'); f = Vector((k.x * 1.25, k.y * 1.15, 0)); limb(RED, k, k.lerp(f, .5), .045, .034); limb(GUN_D, k.lerp(f, .5), f, .036, .004, m=METAL)

def chanter():                                  # a bell-headed priest: no face, a robe that drags, a censer on a chain
    foe(35, 'chanter', 'biped'); biped(.36, .17, .80, .07, .86, el_=(.055, -.03))
    on('hips'); lathe(CLOTH_D, [(.225, -.30), (.215, -.24), (.165, -.10), (.125, .02), (.11, .10)], (0, 0, .36), n=14, m=SKIN); lathe(GOLD_D, [(.213, -.012), (.224, 0), (.213, .012)], (0, 0, .125), n=14, bevel=0); [slab(c, [(-.05, 0), (.05, 0), (.055, -.27), (0, -.32), (-.055, -.27)], .014, (x, y, .43), (r, 0, z), SKIN) for x, y, r, z, c in ((0, -.135, 13, 0, IVO), (0, .135, -13, 0, IVO))]; [bx(VIO, (.032, .016, .05), (0, -.158 - j * .016, .33 - j * .075), (13, 0, 0), m=GLOW, bevel=0) for j in range(3)]; tufts(CLOTH_D, [((.215 * x, .215 * y, .09), (.25 * x, .25 * y, .012)) for x, y in ring_pts(18, 1, 1)], .036)
    on('torso'); lathe(CLOTH, [(.118, -.18), (.13, -.08), (.165, .06), (.12, .13), (.06, .16)], (0, 0, .66), n=12, m=SKIN); lathe(IVO, [(.20, -.07), (.205, -.05), (.15, .05), (.08, .10)], (0, 0, .755), n=13, m=SKIN); lathe(GOLD, [(.196, -.010), (.208, 0), (.196, .010)], (0, 0, .692), n=13, bevel=0); el(VIO, (.036, .022, .046), (0, -.185, .73), m=GLOW, n=7, r=5); lathe(GOLD, [(.040, -.01), (.052, 0), (.040, .012)], (0, -.182, .73), (84, 0, 0), 9, bevel=0)
    on('head'); lathe(GOLD_D, [(0, .27), (.036, .262), (.052, .23), (.085, .19), (.118, .12), (.132, .03), (.158, -.03), (.176, -.075), (.160, -.085), (.135, -.06), (0, -.02)], (0, -.01, .955), n=16, bevel=0); [lathe(c, [(r, -.008), (r + .010, 0), (r, .008)], (0, -.01, .955 + z), n=16, bevel=0) for z, r, c in ((-.045, .164, GOLD), (.03, .131, GOLD), (.135, .112, GOLD))]
    lathe(GOLD, [(.018, -.03), (.034, 0), (.018, .03)], (0, -.01, 1.245), (90, 0, 0), 9); [bx(VIO, (.020, .016, .075), (.128 * math.sin(a), -.01 - .128 * math.cos(a), 1.02), (-8, 0, math.degrees(a)), m=GLOW, bevel=0) for a in (-.95, -.32, .32, .95)]; [bx(GUN_D, (.012, .012, .10), (.140 * math.sin(a), -.01 - .140 * math.cos(a), 1.02), (-8, 0, math.degrees(a)), bevel=0) for a in (-.63, 0, .63)]; limb(GUN_D, (0, -.01, .93), (0, -.01, .87), .012, m=METAL, n=5); el(EMB, (.036,) * 3, (0, -.01, .855), m=FIX, n=8, r=5)
    for s, q in LR:
        on('arm' + q); A, E = at_('arm' + q), at_('fore' + q); limb(CLOTH, A, E, .055, .058); on('fore' + q); H = E + Vector((0, -.13, -.02)); put(tube('s', [E, E.lerp(H, .55), H], [.060, .078, .092], CLOTH, n=10, **kw(SKIN, 0))); lathe(GOLD_D, [(.086, -.008), (.096, 0), (.086, .008)], H, (82, 0, 0), 10, bevel=0); el(IVO, (.034, .044, .03), H + Vector((0, -.035, 0)), n=7, r=4); [horn(IVO, [H + Vector((x, -.06, 0)), H + Vector((x * 1.4, -.115, -.012))], [.012, .003], 4) for x in (-.022, 0, .022)]
        on('leg' + q); L, K = at_('leg' + q), at_('shin' + q); limb(CLOTH_D, L, K, .05, .04); on('shin' + q); limb(CLOTH_D, K, (K.x, 0, .05), .04, .035); bx(LEATH, (.08, .17, .05), (K.x, -.05, .026), taper=.7, m=SKIN)
    on('foreR'); H = at_('foreR') + Vector((0, -.17, -.02)); [lathe(GOLD_D, [(.008, -.006), (.014, 0), (.008, .006)], H + Vector((0, -.01, -.035 - j * .034)), (90, 0, 90 * (j % 2)), 6, bevel=0) for j in range(6)]; O = H + Vector((0, -.01, -.29)); lathe(GOLD, [(0, -.07), (.03, -.062), (.058, -.02), (.058, .01), (.036, .05), (.012, .075), (0, .078)], O, n=10); [el(VIO, (.013, .013, .024), O + Vector((.056 * x, .056 * y, .0)), m=GLOW, n=6, r=4) for x, y in ring_pts(5, 1, 1)]
    on('foreL'); H = at_('foreL') + Vector((0, -.17, -.02)); limb(LEATH, H + Vector((0, .0, -.42)), H + Vector((0, 0, .42)), .014, n=6); C = H + Vector((0, 0, .50)); put(finish(plate(GOLD, [(x, z) for x, z in ring_pts(14, .085, .085)], .02), 'p', GOLD, M=R(C), **kw(METAL, .006))); el(VIO, (.045, .02, .045), C + Vector((0, -.004, 0)), m=GLOW, n=9, r=5); [horn(GOLD, [C + Vector((.075 * x, 0, .075 * y)), C + Vector((.13 * x, 0, .13 * y))], [.014, .002], 4, METAL) for x, y in ring_pts(8, 1, 1)]

def gargoyle():                                 # a piece of the cathedral that got up: stone wings, stone fists, light in the cracks
    foe(36, 'gargoyle', 'flyer'); biped(.44, .17, .74, .08, .78, el_=(.06, -.04), hand=.02); bone('tail', 'hips', (0, .09, .42)); bone('tail2', 'tail', (0, .26, .32))
    ST_, ST_D, ST_L = (.38, .40, .47), (.25, .27, .33), (.52, .54, .60)
    for s, q in LR: bone('wing' + q, 'torso', (s * .08, .12, .76)); bone('tip' + q, 'wing' + q, (s * .42, .18, .98))
    on('hips'); el(ST_D, (.12, .10, .10), (0, 0, .45)); slab(ST_, [(-.07, 0), (.07, 0), (.05, -.15), (0, -.19), (-.05, -.15)], .03, (0, -.10, .45), (6, 0, 0), SKIN); on('torso'); el(ST_, (.18, .135, .17), (0, 0, .64)); el(ST_L, (.13, .06, .10), (0, -.105, .68)); bx(ST_D, (.02, .03, .17), (0, -.158, .67), (4, 0, 0), .8, SKIN)
    [horn(VIO, p, [.010, .012, .004], 4, GLOW) for p in ([(.03, -.162, .74), (.07, -.150, .68), (.05, -.140, .60)], [(-.05, -.158, .70), (-.09, -.135, .64), (-.12, -.100, .60)], [(-.02, -.150, .58), (.03, -.140, .54), (.06, -.110, .50)])]
    on('head'); el(ST_, (.105, .115, .10), (0, -.06, .88)); horn(ST_L, [(0, -.12, .87), (0, -.20, .85), (0, -.235, .82)], [.072, .058, .030], 8); bx(ST_D, (.17, .05, .035), (0, -.145, .925), (-14, 0, 0), .8, SKIN); bx(ST_D, (.085, .09, .03), (0, -.175, .795), (6, 0, 0), .8, SKIN)
    for s in (1, -1): el(EMB, (.022, .014, .014), (s * .048, -.160, .895), (0, 0, s * 14), m=FIX, n=6, r=4); horn(ST_D, [(s * .07, -.03, .95), (s * .14, .02, 1.02), (s * .15, .0, 1.12), (s * .10, -.05, 1.17)], [.040, .034, .022, .003], 7); horn(ST_L, [(s * .095, -.03, .88), (s * .19, .03, .93)], [.032, .004], 5); [horn(IVO, [(s * x, -.205, .81), (s * x, -.215, .85)], [.010, .002], 4) for x in (.018, .038)]
    on('tail'); limb(ST_D, (0, .08, .43), (0, .26, .32), .048, .034); on('tail2'); limb(ST_D, (0, .26, .32), (0, .44, .36), .034, .018); slab(ST_L, [(0, .08), (.055, 0), (0, -.08), (-.055, 0)], .03, (0, .47, .37), (90, 0, 0), SKIN)
    def leaf(ps, col): bm = bmesh.new(); vs = [bm.verts.new(p) for p in ps]; bm.faces.new(vs); g = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)); [setattr(v, 'co', v.co + Vector((0, .028, 0))) for v in g['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(finish(bm, 'w', col, **kw(SKIN, .006)))
    for s, q in LR:
        on('wing' + q); a, b = at_('wing' + q), at_('tip' + q); limb(ST_L, a, b, .045, .034); leaf([a, b, (s * .44, .19, .60), (s * .27, .165, .54), (s * .11, .13, .58)], ST_); [limb(ST_D, p, r_, .016, .010, n=5) for p, r_ in ((b, (s * .44, .185, .60)), (a.lerp(b, .5), (s * .27, .16, .54)))]; horn(VIO, [(s * .20, .125, .80), (s * .25, .135, .72), (s * .22, .135, .64)], [.007, .010, .003], 4, GLOW)
        on('tip' + q); leaf([b, (s * .84, .28, .98), (s * .74, .25, .72), (s * .60, .22, .74), (s * .44, .19, .60)], ST_); limb(ST_L, b, (s * .84, .28, .98), .034, .008); limb(ST_D, b, (s * .74, .25, .72), .015, .008, n=5); limb(ST_D, b, (s * .60, .22, .74), .015, .008, n=5); horn(ST_L, [b, b + Vector((s * .02, -.05, .13))], [.030, .003], 5)
        on('arm' + q); A, E = at_('arm' + q), at_('fore' + q); el(ST_L, (.075, .07, .07), A + Vector((s * .02, 0, .01))); limb(ST_, A, E, .055, .046); on('fore' + q); H = E + Vector((0, -.12, -.09)); limb(ST_, E, H, .050, .066); el(ST_L, (.070, .070, .062), H, n=8, r=5); [horn(ST_D, [H + Vector((x, -.05, -.01)), H + Vector((x * 1.2, -.12, -.05))], [.022, .003], 5) for x in (-.042, 0, .042)]; lathe(GUN_D, [(.058, -.016), (.070, 0), (.058, .016)], E.lerp(H, .45), (52, 0, 0), 9); [lathe(GUN_D, [(.010, -.007), (.017, 0), (.010, .007)], E.lerp(H, .45) + Vector((s * .07, 0, -.03 - j * .035)), (90, 0, 90 * (j % 2)), 6, bevel=0) for j in range(3)]
        on('leg' + q); L, K = at_('leg' + q), at_('shin' + q); limb(ST_, L, K + Vector((0, -.05, 0)), .070, .050); on('shin' + q); limb(ST_D, K + Vector((0, -.05, 0)), (K.x, .06, .06), .050, .042); [horn(ST_L, [(K.x + x * .6, .04, .05), (K.x + x, -.07, .02)], [.028, .004], 5) for x in (-.04, 0, .04)]
    on('torso'); [bx(ST_L, (.055, .05, .05), (x, .12, z), (0, 0, r), .7, SKIN) for x, z, r in ((0, .76, 0), (0, .68, 20), (0, .60, 0), (0, .53, 20))]; tufts(MOSS_, [((s * .11, -.05, .795), (s * (.15 + .03 * k), -.09 + .04 * k, .715 - .01 * k)) for s in (1, -1) for k in range(3)], .030)

def stag():                                     # the crystal stag: long legs, a mask of bone, antlers that light a room
    foe(37, 'stag', 'quad'); Z = .62; bone('body', 'root', (0, 0, Z)); bone('chest', 'body', (0, -.12, Z)); bone('head', 'chest', (0, -.38, .94)); bone('jaw', 'head', (0, -.46, .90)); bone('tail', 'body', (0, .30, .66)); bone('tail2', 'tail', (0, .38, .60))
    for i, (s, y, p) in enumerate(((1, -.20, 'chest'), (-1, -.20, 'chest'), (1, .22, 'body'), (-1, .22, 'body'))): bone(f'l{i}', p, (s * .095, y, .56)); bone(f's{i}', f'l{i}', (s * .10, y + (.02 if i < 2 else .08), .30))
    on('body'); el(HIDE_D, (.125, .25, .135), (0, .10, .63)); el(HIDE, (.125, .13, .14), (0, .22, .64)); slab(RED, [(-.17, .11), (.17, .11), (.20, -.10), (.10, -.15), (0, -.11), (-.10, -.15), (-.20, -.10)], .018, (0, .06, .775), (90, 0, 90), SKIN); 
    for s in (1, -1): slab(RED, [(-.17, 0), (.17, 0), (.19, -.17), (.09, -.24), (0, -.18), (-.09, -.24), (-.19, -.17)], .016, (s * .132, .06, .755), (0, s * -4, s * 90), SKIN); horn(GOLD, [(s * .137, -.11, .59), (s * .142, .06, .575), (s * .137, .23, .59)], [.010, .010, .010], 5, METAL); [bx(VIO, (.012, .034, .05), (s * .143, y, .655), (0, 0, 0), m=GLOW, bevel=0) for y in (-.03, .06, .15)]
    on('chest'); el(HIDE, (.135, .18, .17), (0, -.16, .64)); el(VIO, (.075, .06, .08), (0, -.30, .60), m=GLOW, n=8, r=5); limb(HIDE, (0, -.24, .72), (0, -.37, .93), .10, .062, mid=.080); lathe(GOLD, [(.088, -.02), (.104, 0), (.088, .02)], (0, -.29, .795), (32, 0, 0), 11); lathe(GUN, [(.0, -.02), (.034, 0), (0, .03)], (0, -.392, .755), (100, 0, 0), 7); tufts(HIDE_W, [((.085 * math.cos(a), -.27 + .03 * math.sin(a), .74 + .055 * math.sin(a)), (.125 * math.cos(a), -.30 - .05 * abs(math.sin(a)), .60 + .05 * math.cos(2 * a))) for a in (math.tau * k / 14 for k in range(14))], .032)
    on('head'); el(HIDE_D, (.070, .095, .075), (0, -.42, .965)); horn(IVO, [(0, -.41, 1.0), (0, -.52, .955), (0, -.63, .895), (0, -.66, .875)], [.070, .058, .038, .026], 8); slab(IVO, [(-.060, .07), (.060, .07), (.050, -.05), (.024, -.16), (-.024, -.16), (-.050, -.05)], .026, (0, -.505, 1.0), (64, 0, 0), SKIN); bx(GOLD, (.018, .20, .014), (0, -.53, 1.0), (27, 0, 0)); [bx(GUN_D, (.010, .02, .016), (s * .016, -.655, .895), (0, 0, 0), bevel=0) for s in (1, -1)]
    for s in (1, -1):
        el(CYA, (.013, .025, .018), (s * .061, -.478, .985), (0, 0, s * 12), m=FIX, n=6, r=4); horn(HIDE_W, [(s * .055, -.37, 1.0), (s * .14, -.33, 1.03), (s * .19, -.31, 1.0)], [.026, .028, .003], 5)
        P0 = [Vector(p) for p in ((s * .035, -.40, 1.03), (s * .13, -.33, 1.15), (s * .25, -.27, 1.27), (s * .25, -.30, 1.44))]; horn(GUN_D, P0[:3], [.030, .028, .024], 7, METAL); lathe(GOLD, [(.028, -.010), (.038, 0), (.028, .010)], P0[0].lerp(P0[1], .22), (-30, s * 38, 0), 8, bevel=0)
        cry(P0[2], P0[3], .032, CYA); [cry(a, b, r, c) for a, b, r, c in ((P0[1], P0[1] + Vector((s * .02, -.13, .11)), .025, CYA), (P0[1].lerp(P0[2], .5), P0[1].lerp(P0[2], .5) + Vector((-s * .02, -.02, .17)), .025, VIO), (P0[2], P0[2] + Vector((s * .14, .02, .10)), .026, VIO), (P0[2], P0[2] + Vector((s * .06, -.13, .09)), .022, CYA))]
    on('jaw'); limb(HIDE_D, (0, -.46, .91), (0, -.61, .855), .030, .018)
    for i in range(4):
        s = 1 if i % 2 == 0 else -1; b_ = i > 1; on(f'l{i}'); a, k = at_(f'l{i}'), at_(f's{i}'); el(HIDE, (.055, .085 + .02 * b_, .12), a + Vector((s * .012, 0, .0))); limb(HIDE, a, k, .048, .026); on(f's{i}'); f = Vector((s * .10, a.y - .01, .05)); limb(HIDE_D, k, f, .027, .021); el(GOLD_D, (.030,) * 3, k, n=7, r=4, m=METAL); lathe(VIO, [(.021, -.016), (.028, 0), (.021, .016)], k.lerp(f, .72), n=8, m=GLOW, bevel=0); bx(GUN_D, (.055, .085, .055), f + Vector((0, -.012, -.02)), taper=.72); tufts(HIDE_W, [(f + Vector((0, .02, .03)), f + Vector((x, .06, -.03))) for x in (-.02, .02)], .016)
    on('tail'); limb(HIDE_D, (0, .30, .66), (0, .38, .60), .026, .022); on('tail2'); tufts(HIDE_W, [((0, .37, .61), (x, .44, .46 + abs(x))) for x in (-.05, -.02, .02, .05)], .030)
    on('body'); [cry((s * .05, .20 + j * .07, .75), (s * .09, .27 + j * .07, .88 - j * .04), .024, CYA if j else VIO) for s in (1, -1) for j in range(2)]
NEW38 = (boar, archer, sapper, scorpion, crab, chanter, gargoyle, stag)

# ---------- v133: six more guardians, so that ten bodies stand on the thirty floors (src/foeai.ts, STYLES, in the same order) ----------
SLAG, SLAG_D, SLAG_L = (.30, .27, .28), (.18, .16, .17), (.44, .40, .40)
VERD, VERD_D, OLDB = (.24, .47, .45), (.13, .27, .28), (.80, .73, .60)
ROBE, ROBE_D, ROBE_L = (.20, .21, .36), (.10, .11, .20), (.42, .44, .58)
WING, WING_D, WING_L = (.46, .16, .30), (.26, .09, .20), (.78, .42, .40)
BLUEST, BLUEST_D, BLUEST_L = (.25, .30, .37), (.13, .16, .21), (.36, .41, .48)
def sheet(col, ps, th=.02, m=SKIN):              # a flat piece of cloth, wing or fin through any points, th thick along y
    bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ps]); g = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    for v in g['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co = v.co + Vector((0, th, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return put(finish(bm, 'w', col, **kw(m, 0)))
def lame(col, at, rot, r0, r1, h, a0, a1, n=12, th=.012, m=METAL, lip=.010, belly=.012, cut=0.):
    """one curved plate of an armour: it runs round local z from a0 to a1 (degrees, 0 is the front), r0 wide above, r1 at its lower edge, which is rolled out"""
    bm = bmesh.new(); rows = ((r0, 0.), ((r0 + r1) / 2 + belly, -h * .5), (r1, -h * .92), (r1 + lip, -h), (r1 + lip * .4, -h - lip * .8)); g = []; ds = []
    for j, (r, z) in enumerate(rows):
        g.append([])
        for i in range(n + 1): t = i / n; a = math.radians(a0 + (a1 - a0) * t); e = cut * h * (abs(t - .5) * 2) ** 2; d = Vector((math.sin(a), -math.cos(a), 0)); v = bm.verts.new(d * r + Vector((0, 0, z + e * (j / 4)))); g[-1].append(v); ds.append((v, d))
    for p, q in zip(g, g[1:]): [bm.faces.new((p[i], p[i + 1], q[i + 1], q[i])) for i in range(n)]
    back = {v.co.copy().freeze(): d for v, d in ds}; e = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    for v in e['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co = v.co - back[v.co.copy().freeze()] * th
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(finish(bm, 'w', col, M=R(at, rot), **kw(m, 0)))
    M_ = R(at, rot); return horn(tuple(min(1, c * 1.7 + .06) for c in col), [M_ @ Vector((math.sin(a) * (r1 + lip), -math.cos(a) * (r1 + lip), -h + cut * h * (abs(t - .5) * 2) ** 2)) for t, a in ((i / 8, math.radians(a0 + (a1 - a0) * i / 8)) for i in range(9))], [.0055] * 9, 4, m)      # the rolled edge, worn bright
def scallop(ps, deep=.12, skip=()):             # the edge of a wing: between two points it runs in a small arc, so it looks torn and not cut with a ruler
    P = [Vector(p) for p in ps]; c = sum(P, Vector()) / len(P); o = []
    for i, p in enumerate(P):
        q = P[(i + 1) % len(P)]; o.append(p)
        if i in skip: continue
        L = (q - p).length
        for t in (.28, .5, .74): m = p.lerp(q, t); o.append(m + (c - m).normalized() * L * deep * math.sin(math.pi * t) * (1 + .35 * math.sin(i * 2.3 + t * 9)))
    return o
def turn(a, r): return math.cos(a) * r, math.sin(a) * r

def furnace():                                   # the Slag Marshal: a blast furnace that walks. The belly is the fire, two stacks on the back, a ladle for a fist
    d_ = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'forge-body.npz')); J = d_['j']; BODY = lambda p: np.asarray(p) * np.array([1.24, 1.16, .80]) + np.array([0, .02, .86 - 1.525 * .80])   # v157: from the waist up a real suit of siege plate, made broad
    foe(22, 'furnace', 'biped'); biped(.35, .34, .86, .17, 1.0, el_=(.20, .02), hand=.0)
    on('head'); [horn((1., .58, .14), [(s * .016, -.262, 1.052), (s * .052, -.256, 1.066), (s * .096, -.212, 1.084)], [.011, .016, .005], 6, FIX) for s in (1, -1)]; on('torso'); [el(SLAG_D, (.13, .12, .10), (s * .27, .03, .755), n=10, r=6, m=METAL) for s in (1, -1)]   # two burning eyes under the brow; iron between the chest and the shoulders
    on('hips'); lathe(SLAG_D, [(.20, -.08), (.27, .0), (.25, .08)], (0, 0, .36), n=10, bevel=.02); lathe(GOLD_D, [(.25, -.02), (.285, 0), (.25, .02)], (0, 0, .42), n=12)
    [slab(SLAG, [(-.085, 0), (.085, 0), (.10, -.15), (0, -.20), (-.10, -.15)], .03, (math.sin(a) * .25, -math.cos(a) * .23, .40), (10, 0, math.degrees(a))) for a in (-1.3, -.65, 0, .65, 1.3, 2.4, 3.14, -2.4)]
    on('torso'); lathe(SLAG_D, [(.20, -.20), (.30, -.10), (.30, .10), (.20, .20), (0, .22)], (0, .05, .62), n=12, bevel=.03); graft('forge-body.npz', ('torso', 'head', 'armL', 'foreL', 'armR', 'foreR'), BODY, lambda c: burnt(c, (1.16, 1.02, .98), .80))
    # the mouth of the furnace: a gothic arch, three bars, fire behind them
    arch = [(-.17, -.15), (0, -.165), (.17, -.15), (.19, .03), (.12, .15), (0, .21), (-.12, .15), (-.19, .03)]; Y0, Y1, ZM = -.27, -.395, .60
    def well(k0, k1, col, m, ya, yb):            # the wall of the mouth, from the plate out to its rim
        bm = bmesh.new(); a = [[bm.verts.new((x * k, y, ZM + z * k)) for x, z in arch] for k, y in ((k0, ya), (k1, yb))]; n = len(arch); [bm.faces.new((a[0][q], a[0][(q + 1) % n], a[1][(q + 1) % n], a[1][q])) for q in range(n)]; put(finish(bm, 'w', col, **kw(m, 0)))
    well(1.34, 1.20, SLAG_D, METAL, Y0 + .04, Y1); slab((.30, .05, .02), [(x * 1.06, z * 1.04) for x, z in arch], .02, (0, Y0 - .06, ZM), (0, 0, 0), FIX, 0)
    for k_, y_, w_, c_ in ((1.10, Y1, .034, SLAG), (1.24, Y1 + .030, .022, SLAG_L), (1.02, Y1 + .012, .012, (.95, .42, .12))): put(tube('h', [(x * k_, y_, ZM + z * k_) for x, z in arch], w_, c_, n=8, closed=True, **kw(METAL if c_[0] < .9 else FIX, 0)))      # a cast rim, and the heat on its inner edge
    studs(SLAG_L, [(x * 1.25, Y1 - .004, ZM + z * 1.25) for x, z in arch], .020, (90, 0, 0)); lathe(SLAG_D, [(0, -.02), (.20, -.02), (.215, 0), (.20, .015), (0, .012)], (0, Y1 + .09, ZM - .195), n=18, bevel=.004); [horn((1., .50, .12), [(x, Y1 - .105, ZM - .18), (x, Y1 - .125, ZM - .22), (x, Y1 - .118, ZM - h_)], [.012, .012, .003], 6, FIX) for x, h_ in ((-.05, .32), (.03, .27))]   # the lip of the hearth, slag running over it
    [limb(SLAG_D, (x, Y1 - .004, ZM - .17), (x, Y1 - .004, ZM + .20 - abs(x) * .55), .012, m=METAL, n=6) for x in (-.115, -.040, .040, .115)]; limb(SLAG, (-.19, Y1 - .006, ZM + .05), (.19, Y1 - .006, ZM + .05), .012, m=METAL, n=6)
    q_ = random.Random(5); [el(((.07, .045, .04), (1., .30, .06), (1., .62, .16), (1., .90, .58))[min(3, int(q_.random() * 2 + 2.4 * (1 - abs(x_) / .17) * (.5 + .5 * (r_ / 2))))], (.034, .034, .028), (x_ + q_.uniform(-.012, .012), Y0 - .075 - r_ * .042, ZM - .145 + .035 * (2 - r_) + q_.uniform(-.008, .012)), (q_.uniform(0, 60), 0, q_.uniform(0, 90)), m=FIX, n=6, r=4) for r_ in range(3) for x_ in (-.15, -.10, -.05, 0, .05, .10, .15)]   # a heap of coals on the hearth, white hot in the middle, black at the edges
    [horn(c_, [(x, Y0 - .085, ZM - .08), (x * 1.1, Y0 - .09, ZM + .02), (x * .8, Y0 - .075, ZM + h_)], [.034, .026, .003], 6, FIX) for x, h_, c_ in ((-.12, .05, (1., .42, .10)), (-.06, .12, (1., .66, .22)), (.01, .15, (1., .84, .45)), (.07, .10, (1., .62, .18)), (.13, .04, (1., .38, .08)))]
    for s in (1, -1):                            # two stacks, each with a crown and embers in it
        x = s * .17; limb(SLAG_D, (x, .24, .72), (x * 1.25, .33, 1.20), .085, .070, 9, METAL); lathe(SLAG, [(.075, -.02), (.10, 0), (.085, .05), (.115, .09), (.09, .10), (0, .08)], (x * 1.25, .33, 1.18), (-12, s * 6, 0), 10); el(EMB, (.075, .075, .03), (x * 1.27, .345, 1.27), m=FIX, n=8, r=4); lathe(SLAG_L, [(.082, -.018), (.096, 0), (.082, .018)], (x * 1.12, .275, .97), (-12, s * 6, 0), 9)
    for s, q in LR:
        on('fore' + q); H = Vector(BODY(J[2 if s > 0 else 5])) + Vector((0, -.02, -.02))
        if s < 0:
            E = at_('foreR'); T_ = H + Vector((0, .0, .10)); limb(SLAG_D, E + Vector((0, 0, .03)), T_, .088, .078, 12, METAL); [lathe(c_, [(r_ - .012, -.020), (r_ + .012, -.012), (r_ + .016, .0), (r_ + .012, .012), (r_ - .012, .020)], E.lerp(T_, t_), (0, 0, 0), 16, bevel=.003) for t_, r_, c_ in ((.10, .094, SLAG_L), (.45, .090, GOLD_D), (.80, .088, SLAG_L))]
            O_ = H + Vector((0, -.05, -.06)); ring(SLAG_L, .186, .017, O_ + Vector((0, 0, .06)), 18, a0=0, a1=180); [lathe(SLAG_D, [(.030, -.02), (.036, 0), (.030, .02), (0, .024)], O_ + Vector((q_ * .190, 0, .06)), (0, q_ * 90, 0), 10, bevel=0) for q_ in (1, -1)]; lathe((1., .40, .08), [(.163, -.010), (.172, 0), (.168, .010)], O_ + Vector((0, 0, -.045)), (8, 0, 0), 22, m=FIX, bevel=0); studs(SLAG_L, [O_ + Vector((math.cos(a_) * .188, math.sin(a_) * .188, .055 - math.sin(a_) * -.02)) for a_ in (math.tau * k_ / 14 for k_ in range(14))], .012)   # a thick arm, the bail it hangs on, the heat showing through the seam
        if s < 0:                                # the right fist is a casting ladle full of slag
            lathe(SLAG_L, [(0, -.12), (.13, -.11), (.18, .0), (.175, .10), (.155, .10), (.14, .06), (0, .05)], H + Vector((0, -.05, -.06)), (8, 0, 0), 11, bevel=.015); el((1., .72, .28), (.15, .15, .035), H + Vector((0, -.055, .02)), (8, 0, 0), m=FIX, n=10, r=4); lathe(GOLD_D, [(.172, -.016), (.192, 0), (.172, .016)], H + Vector((0, -.05, -.03)), (8, 0, 0), 12, bevel=0); horn(EMB, [H + Vector((.02, -.22, .02)), H + Vector((.02, -.25, -.05)), H + Vector((.02, -.245, -.13))], [.03, .026, .004], 5, FIX)
        on('leg' + q); L, K = at_('leg' + q), at_('shin' + q); limb(SLAG_D, L, K, .095, .080); [lame((SLAG_L, SLAG)[k_ % 2], L.lerp(K, .12 + .34 * k_), (0, 0, 0), .100, .124, .078, -150, 150, 12, .012, lip=.008) for k_ in range(2)]; on('shin' + q); limb(SLAG, (K.x, 0, K.z + .02), (K.x + s * .015, .01, .07), .095, .125, 9, METAL); bx(SLAG_D, (.23, .30, .10), (K.x + s * .015, -.045, .05), taper=.80); bx(GOLD_D, (.12, .05, .08), (K.x, -.10, K.z + .01), (0, 45, 0)); horn(EMB, [(K.x - .03, -.115, .12), (K.x + .03, -.12, .10)], [.010, .010], 4, FIX)

def aged(obs, at):                               # old bone: dark and brown where it grows out of the body, pale and rubbed at the tips. at(co) is 0 in the joint and 1 at the tip
    for o in obs:
        me = o.data; lay = me.color_attributes.get('alb')
        for l in me.loops:
            c = lay.data[l.index].color
            if c[3] != SKIN or c[0] < .5: continue
            k = at(me.vertices[l.vertex_index].co); k = max(0., min(1., k)); k = k * k * (3 - 2 * k); lay.data[l.index].color = (c[0] * (.27 + .77 * k), c[1] * (.19 + .86 * k), c[2] * (.13 + .92 * k), c[3])
def spine(col, y, z, h, c, w, back):             # the blade of a vertebra: round like a worn bone, widest at its foot, swept back to a blunt tip
    bm = bmesh.new(); rows = []; n = 12
    for t, cc, ww, in ((-.10, 1.05, 1.25), (.08, 1., 1.), (.28, .84, .74), (.50, .66, .60), (.70, .48, .50), (.87, .30, .42), (.97, .13, .26)):
        yy = y + back * max(t, 0) ** 1.5; rows.append([bm.verts.new((math.cos(a) * w * ww * (1 - .25 * abs(math.sin(a))), yy + math.sin(a) * c * cc, z + h * t - math.sin(a) * c * cc * .55 * max(t, 0))) for a in (2 * math.pi * q / n for q in range(n))])
    for a, b in zip(rows, rows[1:]): [bm.faces.new((a[q], a[(q + 1) % n], b[(q + 1) % n], b[q])) for q in range(n)]
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return put(finish(bm, 'b', col, **kw(SKIN, 0)))
def reliquary():                                 # the Reliquary Mother: a serpent of vertebrae and ribs round a dark core, a skull with embers in its sockets, a saint's crown
    foe(23, 'reliquary', 'snake'); N = 13; IV, IV_L, JO, SIN, EGG = (.70, .57, .40), (.86, .76, .58), (.36, .25, .16), (.17, .10, .085), (.50, 1., .55)
    for i in range(N): bone(f'c{i}', 'root', (0, i * .115, .10))
    bone('head', 'root', (0, 0, .10)); bone('jaw', 'head', (0, -.02, .12))
    for i in range(N):
        on(f'c{i}'); n0 = len(F.obs); k = (.86, .92, 1.0, 1.12, 1.2, 1.2, 1.14, 1.02, .88, .72, .56, .42, .30)[i]; r = .100 * k; y = i * .115
        el(SIN, (r * .92, .088, r * .80), (0, y, .105), n=12, r=6); [horn(((.36, .17, .13), (.27, .13, .10), (.44, .25, .19))[q_ % 3], [(math.cos(a_) * r * .86, y - .058, .105 + math.sin(a_) * r * .74), (math.cos(a_ + .22) * r * .99, y, .105 + math.sin(a_ + .22) * r * .87), (math.cos(a_ + .44) * r * .86, y + .058, .105 + math.sin(a_ + .44) * r * .74)], [.010 * k, .014 * k, .010 * k], 4) for q_, a_ in enumerate(-.35 + .43 * t_ for t_ in range(9))]   # the core: dried sinew twisted round it, dark between the bones
        lathe(JO, [(r * .42, -.050), (r * .66, -.040), (r * .40, -.012), (r * .40, .012), (r * .66, .040), (r * .42, .050)], (0, y, .115 + r * .62), (-90, 0, 0), 9, SKIN, 0)      # the body of the vertebra, waisted, darker
        el(IV, (r * .40, .052, .024 * k + .006), (0, y, .106 + r * 1.14), n=12, r=6)
        for dy, q in ((-.044, 1.), (.040, .86)): horn(IV_L, [(-r * .74 * q, y + dy + .010, .100 + r * .86), (-r * .40 * q, y + dy, .112 + r * 1.16), (0, y + dy - .004, .116 + r * 1.26), (r * .40 * q, y + dy, .112 + r * 1.16), (r * .74 * q, y + dy + .010, .100 + r * .86)], [.010 * k, .017 * k, .020 * k, .017 * k, .010 * k], 7)   # the roof: two thick rims across a dark waist, as a real vertebra has
        if i < 12 and i != 6:                    # the blade of the vertebra: flat, tall, laid back over the next link; the seventh was broken off long ago
            spine(IV_L if i % 3 else IV, y, .112 + r * 1.16, r * (.98 if i % 2 else .74), .062 * (.5 + .5 * k), .020 * k + .004, .135 if i % 2 else .105)
        if i == 6: rk(IV, (.05, .06, .04), (0, y, .118 + r * 1.22), (0, 0, 20))
        for s in (1, -1): horn(IV, [(s * r * .45, y - .012, .118 + r * .95), (s * r * 1.05, y + .012, .122 + r * .94), (s * r * 1.44, y + .066, .116 + r * .80)], [.022 * k, .016 * k, .002], 5)
        if i < 11:                               # two pairs of thin ribs a link, long in the middle of the body and short toward the tail
            for dy, q, w in ((-.030, 1., .0125), (.026, .90, .0105)):
                for s in (1, -1): horn(JO, [(s * r * .50, y + dy, .110 + r * .86), (s * r * 1.22 * q, y + dy + .006, .108 + r * .52), (s * r * 1.36 * q, y + dy + .012, .102 + r * .20)], [w * k * 1.2, w * k * 1.4, .004], 5) if (i, s, dy < 0) in ((3, 1, True), (4, -1, False), (5, 1, False), (7, -1, True), (8, 1, True), (9, -1, False)) else horn(IV if dy < 0 else IV_L, [(s * r * .50, y + dy, .110 + r * .86), (s * r * 1.22 * q, y + dy + .006, .108 + r * .52), (s * r * 1.40 * q, y + dy + .016, .100 - r * .06), (s * r * 1.12 * q, y + dy + .012, .050), (s * r * .62 * q, y + dy - .004, .024)], [w * k * 1.1, w * k * 1.25, w * k * 1.15, w * k * .85, .003], 5)
        if i in (1, 3, 5, 7, 9): [horn(c_, [(x_ * r, y + .050 + d_, .100), (x_ * r * 1.3, y + .058 + d_, .110 + r * .55), (x_ * r * .7, y + .075 + d_, .112 + r * h_)], [.020 * k, .016 * k, .002], 6, FIX) for x_, d_, h_, c_ in ((-.42, .004, 1.00, EGG), (0, -.010, 1.25, (.75, 1., .70)), (.42, .006, 1.05, EGG))]; [horn(GOLD, [(s * r * .10, y + .058, .118 + r * 1.06), (s * r * .84, y + .058, .110 + r * .70), (s * r * 1.02, y + .058, .10)], [.011, .013, .005], 5, METAL) for s in (1, -1)]      # an ember under brass clasps
        if i in (1, 2, 3):                       # the hood: long ribs spread like fingers, thin dark skin between them
            h = (.23, .32, .26)[i - 1]
            for s in (1, -1): [horn(IV_L, [(s * .04, y - .030 + d, .165), (s * h * .60, y - .045 + d * 1.4, .205), (s * h * (1.12 - d * 2), y + .030 + d * 2.2, .135)], [.021, .017, .002], 6) for d in (0, .055)]
        if i == N - 1: [horn(IV_L, [(0, y + .02, .115), (x * .8, y + .10, .135), (x * 1.5, y + .19 + .06 * (x == 0), .105)], [.020, .013, .001], 5) for x in (-.05, 0, .05)]
        aged(F_new(n0), lambda c, r=r: (math.hypot(c.x, c.z - .105) / r - .78) / .95)
    # the skull: a round brain case, a long narrow snout, sockets one looks into, open cheeks, a crest
    on('head'); n0 = len(F.obs); el(IV, (.128, .125, .088), (0, .005, .205), n=14, r=8); el(SIN, (.110, .16, .055), (0, -.12, .165), n=10, r=6)
    horn(IV_L, [(0, -.04, .215), (0, -.17, .212), (0, -.31, .196), (0, -.385, .186), (0, -.415, .178)], [.088, .062, .056, .046, .016], 10); horn(IV, [(0, -.10, .175), (0, -.25, .172), (0, -.375, .168)], [.070, .064, .040], 9)
    horn(IV_L, [(0, .08, .285), (0, -.06, .300), (0, -.18, .276), (0, -.30, .250)], [.016, .022, .016, .005], 6)
    [el(SIN, (.013, .034, .012), (s * .024, -.372, .224), (28, 0, s * 14), n=7, r=4) for s in (1, -1)]
    for s in (1, -1):
        el(SIN, (.036, .046, .030), (s * .092, -.124, .240), (0, s * 28, s * 16), n=10, r=6); el(EGG, (.027, .034, .020), (s * .094, -.126, .256), (0, s * 28, s * 16), m=FIX, n=9, r=5)
        horn(IV_L, [(s * .050, -.205, .250), (s * .078, -.150, .292), (s * .118, -.085, .292), (s * .140, -.020, .255)], [.014, .024, .025, .012], 7)      # the brow over the socket
        horn(IV, [(s * .055, -.245, .212), (s * .120, -.190, .200), (s * .160, -.100, .200), (s * .148, .005, .195)], [.015, .015, .018, .020], 7)          # the arch of the cheek, dark behind it
        horn(IV, [(s * .110, .02, .205), (s * .185, .09, .215), (s * .235, .20, .175)], [.034, .024, .002], 6); horn(IV_L, [(s * .070, .06, .250), (s * .110, .16, .300), (s * .115, .28, .285)], [.026, .018, .002], 6)
        horn(IV_L, [(s * .046, -.335, .185), (s * .052, -.365, .120), (s * .046, -.345, .040)], [.018, .014, .002], 6)                                       # the two fangs
        [horn(IV_L, [(s * x, -y_, .180), (s * (x + .004), -y_ - .006, z)], [.010, .002], 5) for x, y_, z in ((.055, .285, .125), (.059, .250, .118), (.063, .215, .124), (.068, .180, .120), (.074, .145, .130))]
    aged(F_new(n0), lambda c: .30 + (c.z - .165) / .13 + .35 * (abs(c.x) > .13))
    GO = (1., .66, .13)
    for R_, z0, w_ in ((.122, .268, .019), (.127, .302, .011)): put(tube('h', [(math.cos(a) * R_, .015 + math.sin(a) * R_ * .98, z0 - math.sin(a) * .020) for a in (2 * math.pi * q / 22 for q in range(22))], w_, GO, n=7, closed=True, **kw(METAL if w_ > .012 else FIX, 0)))      # the crown: two open hoops, the skull is seen through them
    for k in range(9): a = math.pi * (k / 8); x, z = math.cos(a), math.sin(a); L_ = (.15, .10, .19, .12, .245, .09, .18, .115, .07)[k]; w_ = (.018, .012, .020, .012, .024, .012, .019, .013, .014)[k]; horn(GO, [(x * .118, .02 + .03 * z, .285), (x * (.140 + .03 * (k % 3)), .035 + .04 * z, .285 + L_ * .5), (x * (.150 + .05 * (k % 2)), .085 + .09 * z, .285 + L_)], [w_, w_ * .7, .002], 5, METAL)
    [el(EGG, (.013,) * 3, (x, y_, .292), n=6, r=4, m=FIX) for x, y_ in ((0, -.112), (.066, -.088), (-.066, -.088))]
    on('jaw'); n0 = len(F.obs); [horn(IV, [(s * .125, .010, .150), (s * .100, -.120, .092), (s * .060, -.270, .088), (s * .018, -.350, .100)], [.020, .023, .018, .012], 6) for s in (1, -1)]; sheet(SIN, [(-.09, -.05, .098), (.09, -.05, .098), (.055, -.26, .092), (0, -.33, .098), (-.055, -.26, .092)], .012)
    [horn(IV_L, [(s * x, -y_, .10), (s * x, -y_ - .006, .150)], [.010, .002], 5) for s in (1, -1) for x, y_ in ((.030, .325), (.046, .290), (.058, .245), (.070, .200), (.080, .155))]
    el((.24, .07, .09), (.026, .12, .010), (0, -.18, .112), n=7, r=4); [horn((.42, .10, .13), [(0, -.28, .118), (0, -.40, .115), (s * .025, -.47, .105)], [.013, .010, .003], 5) for s in (1, -1)]
    aged(F_new(n0), lambda c: .25 + (c.z - .085) / .06)
def lampeater():                                 # the Lamp-Eater: eight long legs under a street lantern it has swallowed; the light shows through the cage and through its glass dome
    foe(24, 'lampeater', 'bug'); Z = .46; bone('body', 'root', (0, 0, Z)); bone('head', 'body', (0, -.17, Z)); bone('manL', 'head', (.05, -.31, .42)); bone('manR', 'head', (-.05, -.31, .42)); bone('abd', 'body', (0, .10, .50))
    for i in range(8): s = 1 if i % 2 == 0 else -1; a = (-52, -18, 18, 50)[i // 2]; c, d = math.cos(math.radians(a)), math.sin(math.radians(a)); bone(f'l{i}', 'body', (s * .13 * c, .13 * d - .02, Z)); bone(f's{i}', f'l{i}', (s * .43 * c, .43 * d - .02, .80))
    BK, BK_L, RIM, UND = (.125, .115, .130), (.20, .185, .20), (.36, .31, .28), (.34, .12, .07); q_ = random.Random(24)   # v158: black shell, worn pale at the edges, rust red beneath
    def sleeve(p0, p1, r0, r1, col, n=11):       # one plate of a leg: it starts under the one before and flares over the next
        d = p1 - p0; L = d.length; d = d.normalized(); rot = (0, math.degrees(math.acos(max(-1, min(1, d.z)))), math.degrees(math.atan2(d.y, d.x)))
        lathe(col, [(r0 * .70, 0), (r0, L * .12), (r0 * .97, L * .40), (r1, L * .84), (r1 * 1.20, L * .97)], p0, rot, n, bevel=0); lathe(RIM, [(r1 * 1.17, L * .955), (r1 * 1.24, L * .985), (r1 * 1.10, L * 1.02), (r1 * .7, L * 1.0)], p0, rot, n, bevel=0)
    def hairs(p0, p1, r, k, out, h):             # stiff bristles along the back of a joint
        for t in range(k): a = p0.lerp(p1, (t + .5) / k); v = (out + Vector((q_.uniform(-.5, .5), q_.uniform(-.5, .5), q_.uniform(-.1, .4)))).normalized(); l_ = h * q_.uniform(.6, 1.2); horn((.10, .08, .08), [a + v * r * .7, a + v * (r + l_)], [.0065, .0012], 4, METAL)
    on('body'); el(BK, (.165, .19, .115), (0, 0, Z), n=14, r=7, m=METAL); el(UND, (.13, .15, .05), (0, 0, Z - .085), n=12, r=5)
    [lame(BK_L if k % 2 else BK, (0, .01, .595 - .004 * k), (0, 0, 0), .05 + .006 * (k % 2), .168, .085, k * 51.4 - 24, k * 51.4 + 24, 5, .014, lip=.009, belly=.020) for k in range(7)]; lathe(RIM, [(0, .030), (.040, .022), (.056, .0), (.050, -.010)], (0, .01, .585), n=12, bevel=0)      # a shield of bent plates, worn round a boss
    for s, q in LR: on('body'); [horn(BK_L, [(s * .050, .01 - .05 * k, .600), (s * .085, -.01 - .05 * k, .650), (s * .100, .05 - .05 * k, .700)], [.016, .012, .0015], 6, METAL) for k in range(2)]
    on('head'); el(BK, (.150, .150, .110), (0, -.235, .470), n=14, r=8, m=METAL); el(UND, (.11, .12, .05), (0, -.25, .395), n=10, r=5); [horn(c_, [(x * .2, -.120, .575), (x * .75, -.215, .590 - abs(x) * .25), (x, -.325, .548 - abs(x) * .25)], [.020, .030, .010], 7, METAL) for x, c_ in ((0, RIM), (.058, BK_L), (-.058, BK_L), (.110, BK), (-.110, BK))]
    for x, y, z, r in ((.040, -.366, .512, .034), (.102, -.336, .500, .026), (.136, -.285, .512, .019), (.058, -.338, .556, .017)):      # eight wet eyes: black, with a live coal deep in each
        for s in (1, -1): el((.030, .022, .026), (r, r, r), (s * x, y, z), n=10, r=7, m=METAL); el((1., .50, .10), (r * .44, r * .34, r * .44), (s * x * 1.03, y - r * .72, z + r * .44), (-35, 0, 0), m=FIX, n=10, r=6); lathe(RIM, [(r * .95, -.004), (r * 1.20, 0), (r * .95, .005)], (s * x, y + r * .15, z), (78, 0, s * x * 260), 10, bevel=0)
    for s, q in LR:
        on('man' + q); el(BK, (.050, .070, .055), (s * .060, -.345, .425), (20, 0, s * 12), n=11, r=7, m=METAL); horn(BK_L, [(s * .060, -.36, .43), (s * .135, -.45, .37), (s * .115, -.545, .24), (s * .030, -.555, .13)], [.050, .046, .030, .002], 9, METAL); horn(RIM, [(s * .100, -.42, .425), (s * .160, -.49, .365), (s * .140, -.575, .25)], [.006, .010, .002], 5, METAL)
        [horn(UND, [(s * x, y, z), (s * (x - .045), y - .005, z - .025)], [.013, .002], 5, METAL) for x, y, z in ((.110, -.455, .345), (.110, -.500, .300), (.098, -.540, .245))]; horn(BK, [(s * .115, -.30, .43), (s * .20, -.40, .47), (s * .215, -.49, .38), (s * .185, -.53, .29)], [.020, .018, .014, .002], 7, METAL)      # teeth inside the fang, a feeler outside it
    on('abd'); C = Vector((0, .30, .64))         # the lantern: a floor, a cage of iron, a dome of hot glass with a spire
    lathe(BK, [(0, -.12), (.10, -.11), (.19, -.06), (.245, .01), (.235, .05)], C + Vector((0, 0, -.17)), n=12, bevel=.008); lathe(GOLD_D, [(.225, -.018), (.258, 0), (.225, .018)], C + Vector((0, 0, -.125)), n=18, bevel=0); studs(RIM, [C + Vector((*turn(math.tau * k / 18, .252), -.125)) for k in range(18)], .010, (0, 0, 0))
    el((1., .46, .08), (.120, .120, .19), C + Vector((0, 0, .01)), m=FIX, n=14, r=9)
    for k in range(11): a_ = math.tau * k / 11; w_ = .05 * (-1) ** k; h_ = (.22, .12, .17)[k % 3]; horn(((1., .88, .55), (1., .62, .18), (1., .44, .10))[k % 3], [C + Vector((*turn(a_, .100), -.13)), C + Vector((*turn(a_ + w_ * 2, .146), -.04)), C + Vector((*turn(a_ - w_ * 3, .135), .07)), C + Vector((*turn(a_ + w_ * 2, .085), h_))], [.030, .034, .020, .003], 6, FIX)
    dome = [(.232, .14), (.222, .20), (.185, .27), (.125, .325), (.055, .355)]; lathe((1., .40, .07), dome, C, n=24, m=FIX, bevel=0)      # glass, lit from inside
    for k in range(12):                          # iron tracery over the glass: six heavy ribs that run down into the cage, six thin ones
        a_ = math.tau * k / 12; big_ = k % 2 == 0; P_ = [C + Vector((*turn(a_, r_ + .008), z_)) for r_, z_ in dome]
        horn(BK_L if big_ else BK, ([C + Vector((*turn(a_, .235), -.13)), C + Vector((*turn(a_, .262), .02))] if big_ else [C + Vector((*turn(a_, .220), -.13))]) + P_, ([.022, .022] if big_ else [.009]) + ([.021, .020, .018, .016, .014] if big_ else [.009, .009, .008, .007, .006]), 7, METAL)
        b_ = math.tau * (k + .5) / 12; [horn(BK, [C + Vector((*turn(b_ - .25, r0 + .008), z0)), C + Vector((*turn(b_, (r0 + r1) / 2 + .012), (z0 + z1) / 2 + .012)), C + Vector((*turn(b_ + .25, r0 + .008), z0))], [.007, .007, .007], 5, METAL) for r0, z0, r1, z1 in ((.222, .20, .185, .27), (.185, .27, .125, .325))]
        if big_: horn(BK_L, [C + Vector((*turn(a_, .245), .145)), C + Vector((*turn(a_, .325), .130)), C + Vector((*turn(a_, .365), .205))], [.022, .016, .002], 6, METAL)
    for z_, r_, w_, c_ in ((.14, .236, .018, GOLD_D), (-.045, .238, .008, BK), (.055, .240, .008, BK), (.272, .190, .009, GOLD_D)): put(tube('h', [C + Vector((*turn(math.tau * q / 30, r_), z_)) for q in range(30)], w_, c_, n=7, closed=True, **kw(METAL, 0)))
    lathe(BK_L, [(.075, .335), (.082, .355), (.050, .385), (.046, .43), (.062, .445), (.030, .470), (0, .60)], C, n=12, bevel=.004); lathe(GOLD_D, [(.055, .435), (.070, .447), (.055, .459)], C, n=14, bevel=0); limb(BK, (0, .07, .50), C + Vector((0, -.06, -.20)), .085, .11, 11, METAL)
    for i in range(8):
        s = 1 if i % 2 == 0 else -1; a, k = at_(f'l{i}'), at_(f's{i}'); on(f'l{i}'); o_ = Vector((k.x, k.y, 0)).normalized(); up = Vector((0, 0, 1)); el(BK, (.062, .062, .058), a, n=10, r=6, m=METAL)
        cut_ = (.03, .27, .50, .73, .96); [sleeve(a.lerp(k, cut_[t] - .03), a.lerp(k, cut_[t + 1]), (.046, .055, .052, .044)[t], (.053, .057, .049, .041)[t], BK_L if t % 2 else BK) for t in range(4)]; hairs(a.lerp(k, .2), a.lerp(k, .95), .050, 11, up - o_ * .5, .050)
        el(BK_L, (.056, .050, .050), k, (0, 0, math.degrees(math.atan2(k.y, k.x))), n=11, r=7, m=METAL); [horn(RIM if t else BK_L, [k + o_ * (.01 + .02 * t), k + o_ * (.035 + .045 * t) + up * (.085 - .035 * t), k + o_ * (.015 + .10 * t) + up * (.155 - .055 * t)], [.024 - .006 * t, .015, .0015], 6, METAL) for t in (0, 1)]
        on(f's{i}'); f = Vector((k.x * 1.54, (k.y + .02) * 1.54, 0)); m_ = k.lerp(f, .50) + o_ * .050; mm = k.lerp(m_, .5) + o_ * .014; [sleeve(p0, p1, r0, r1, c_) for p0, p1, r0, r1, c_ in ((k, k.lerp(mm, .75), .038, .046, BK), (k.lerp(mm, .68), mm.lerp(m_, .35), .042, .041, BK_L), (mm.lerp(m_, .28), m_, .036, .031, BK))]; hairs(k.lerp(m_, .1), m_, .040, 10, o_, .046); lathe(EMB, [(.022, -.010), (.031, 0), (.022, .010)], m_, (0, s * 20, 0), 10, FIX, 0)
        w_ = Vector((-o_.y, o_.x, 0)); bm = bmesh.new(); prof = [(-.04, .020), (.12, .036), (.38, .034), (.72, .017), (1., .0012)]; n = 8; ring_ = [[bm.verts.new(m_.lerp(f, t) + o_ * (math.cos(g) * r * 1.6) + w_ * (math.sin(g) * r * .46)) for g in (math.tau * q / n for q in range(n))] for t, r in prof]      # the last joint is a scythe, pale along its edge
        for p_, r_ in zip(ring_, ring_[1:]): [bm.faces.new((p_[j_], p_[(j_ + 1) % n], r_[(j_ + 1) % n], r_[j_])) for j_ in range(n)]
        bm.faces.new(ring_[0][::-1]); bm.faces.new(ring_[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(finish(bm, 'w', BK_L, **kw(METAL, 0))); horn(RIM, [m_ + o_ * .030, m_.lerp(f, .38) + o_ * .056, m_.lerp(f, .96) + o_ * .003], [.006, .008, .002], 5, METAL); [horn(BK_L, [m_.lerp(f, t) - o_ * .030, m_.lerp(f, t + .10) - o_ * .072], [.010, .0015], 5, METAL) for t in (.10, .28, .46)]

def abbot():                                     # the Glass Abbot: a robe with no feet, a cowl with no face, a rose window of glass standing behind the head
    d_ = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'robe-body.npz')); J = d_['j']; K_ = .90; BODY = lambda p: np.asarray(p) * K_ + np.array([0, .0, -.215])      # v151: the cowl, the coat and the arms are a finished hero's
    foe(25, 'abbot', 'abbot'); bone('body', 'root', (0, 0, .52)); bone('head', 'body', (0, -.02, 1.13)); bone('halo', 'body', (0, .19, 1.24)); N = 8
    for s, q in LR: bone('arm' + q, 'body', tuple(BODY(J[0 if s > 0 else 3]))); bone('fore' + q, 'arm' + q, tuple(BODY(J[1 if s > 0 else 4])))
    for i in range(N): a = math.tau * (i + .5) / N; bone(f'f{i}', 'body', (.20 * math.cos(a), .18 * math.sin(a), .46))
    for i in range(6): bone(f'c{i}', 'root', (0, 0, .62))
    def cloth(c):                                # black cloth turns midnight blue, lighter where it is lit; bronze turns to gold; runes to cold light
        g = c.mean(1, keepdims=True); warm = np.clip((c[:, :1] - c[:, 2:] - .045) / .05, 0, 1); cold = np.clip((np.minimum(c[:, 1], c[:, 2]) - c[:, 0] - .06) / .06, 0, 1)[:, None]; vio = np.clip((np.minimum(c[:, 0], c[:, 2]) - c[:, 1] - .10) / .10, 0, 1)[:, None]
        return ((g * np.array([1.06, 1.16, 1.66]) + np.array([.025, .032, .055])) * (1 - warm) + c * np.array([1.75, 1.50, 1.05]) * warm) * (1 - cold) * (1 - vio) + c * np.array([[1.15, 1.05, 1.04]]) * cold + np.array([[.50, .30, .95]]) * vio * (1 - cold)
    on('body'); graft('robe-body.npz', ['body', 'head', 'armL', 'foreL', 'armR', 'foreR'] + [f'f{k}' for k in range(8)], BODY, cloth)
    for k in (0, 1, 5, 6): a = math.radians(-78 + 26 * k); cry((math.sin(a) * .15, .07 + math.cos(a) * .10, 1.09), (math.sin(a) * (.27 + .05 * (k % 3)), .12 + math.cos(a) * .15, 1.26 + (.08, -.02, .10)[k % 3]), .028, (.60, .88, 1.) if k % 2 else VIO)   # a standing collar of splinters behind the cowl
    on('body'); lathe((.045, .05, .10), [(.10, .62), (.14, .42), (.18, .20), (.19, .10), (.0, .11)], (0, 0, 0), n=16, m=SKIN)      # the dark inside the skirt
    for i in range(N * 2):                       # sixteen long panels, two on a bone: each in three deep folds, no two of a length, torn at the foot
        a = math.tau * (i + .5) / (N * 2); on(f'f{i // 2}'); c, z = math.cos(a), math.sin(a); tg = Vector((-z, c, 0)); ou = Vector((c, z * .92, 0)); b = Vector((.118 * c, .112 * z, .665)); L_ = .665 - (.0, .10, .03, .13, .05, .0, .11, .02)[i % 8] * .8; M_ = 11
        bm = bmesh.new(); rows = []
        for d, wd, t in ((.0, .030, 0), (.022, .038, .2), (.055, .050, .45), (.092, .062, .7), (.122, .070, .88), (.140, .074, .95), (.156, .072, 1.)):
            rows.append([b + ou * (d * .90 + (.006 + .020 * t) * math.sin(j * math.pi / 2.5 + i * 1.7)) + tg * (wd * (j / (M_ - 1) * 2 - 1)) + Vector((0, 0, -L_ * t - (.030 * abs(math.sin(j * 2.1 + i * 1.3)) if t == 1. else 0))) for j in range(M_)])
        vs = [[bm.verts.new(p) for p in rw] for rw in rows]
        for r0, r1 in zip(vs, vs[1:]): [bm.faces.new((r0[j], r0[j + 1], r1[j + 1], r1[j])) for j in range(M_ - 1)]
        g_ = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)); [setattr(v, 'co', v.co - ou * .010) for v in g_['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(finish(bm, 'w', ((.26, .28, .46), (.20, .21, .38), ROBE_L, (.23, .23, .42))[i % 4], **kw(SKIN, 0)))
        bm = bmesh.new(); lo_, up_ = rows[5], [p.lerp(p2, .62) for p, p2 in zip(rows[5], rows[4])]; va, vb = [bm.verts.new(p + ou * .007) for p in up_], [bm.verts.new(p + ou * .007) for p in lo_]; [bm.faces.new((va[j], va[j + 1], vb[j + 1], vb[j])) for j in range(M_ - 1)]      # a band of gold braid above the torn edge
        g_ = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)); [setattr(v, 'co', v.co - ou * .012) for v in g_['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(finish(bm, 'w', GOLD, **kw(METAL, 0)))
        if i % 4 == 1: cry(rows[6][5] + Vector((0, 0, .02)), rows[6][5] + Vector((0, 0, -.055)), .018, (.55, .85, 1.))
    on('f5'); bm = bmesh.new(); rows = [[Vector((w_ * (j / 6 * 2 - 1), y_ - .012 * math.cos((j / 6 * 2 - 1) * 1.4) + .004 * math.sin(j * 2.2 + z_ * 20), z_ - (.035 * (1 - abs(j / 6 * 2 - 1)) if z_ < .2 else 0))) for j in range(7)] for z_, y_, w_ in ((.70, -.214, .040), (.60, -.216, .044), (.48, -.212, .050), (.34, -.214, .056), (.22, -.222, .062), (.17, -.226, .064))]; vs = [[bm.verts.new(p) for p in rw] for rw in rows]      # the stole of his office: pale cloth down the front, gold at both edges, the rose window worked on it
    for r0, r1 in zip(vs, vs[1:]): [bm.faces.new((r0[j], r0[j + 1], r1[j + 1], r1[j])) for j in range(6)]
    g_ = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)); [setattr(v, 'co', v.co + Vector((0, .010, 0))) for v in g_['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(finish(bm, 'w', (.66, .64, .74), **kw(SKIN, 0)))
    for j in (0, 6): [limb(GOLD, r0[j], r1[j], .0065, m=METAL, n=5) for r0, r1 in zip(rows, rows[1:])]
    [limb(GOLD, rows[5][j], rows[5][j + 1], .0065, m=METAL, n=5) for j in range(6)]; ring(GOLD, .034, .006, (0, -.232, .36), 14); [limb(GOLD_D, (math.cos(a) * .010, -.232, .36 + math.sin(a) * .010), (math.cos(a) * .034, -.232, .36 + math.sin(a) * .034), .0035, m=METAL, n=4) for a in (math.tau * k / 6 for k in range(6))]; el((.60, .90, 1.), (.012, .008, .012), (0, -.236, .36), n=8, r=5, m=CRY)
    on('head'); MA = lambda x, y, z: (x * 1.42, -.125 + (y + .142) * 1.42, 1.232 + (z - 1.088) * 1.42)
    ICE = (.70, .90, 1.)                         # a mask cut from glass: brow, cheeks, a blade of a nose, a chin; cold light behind the eyes
    for s in (1, -1): slab(ICE, [(s * .004 * 1.42, .070 * 1.42), (s * .056 * 1.42, .056 * 1.42), (s * .066 * 1.42, .018 * 1.42), (s * .012 * 1.42, .010 * 1.42)], .022, MA(0, -.142, 1.088), (-14, 0, s * 16), CRY, 0); slab((.56, .78, 1.), [(s * .014 * 1.42, -.016 * 1.42), (s * .064 * 1.42, -.006 * 1.42), (s * .050 * 1.42, -.066 * 1.42), (s * .012 * 1.42, -.104 * 1.42)], .022, MA(0, -.142, 1.088), (-14, 0, s * 16), CRY, 0); slab((.02, .02, .05), [(s * .004 * 1.42, .020 * 1.42), (s * .070 * 1.42, .032 * 1.42), (s * .068 * 1.42, -.008 * 1.42), (s * .010 * 1.42, -.030 * 1.42)], .012, MA(0, -.1485, 1.088), (-14, 0, s * 16), SKIN, 0); slab((.80, .96, 1.), [(s * .013 * 1.42, .006 * 1.42), (s * .061 * 1.42, .026 * 1.42), (s * .059 * 1.42, .002 * 1.42), (s * .018 * 1.42, -.020 * 1.42)], .012, MA(0, -.153, 1.088), (-14, 0, s * 16), FIX, 0)
    cry(MA(0, -.150, 1.135), MA(0, -.176, 1.020), .020, ICE, CRY, 4)
    on('halo'); O = Vector((0, .20, 1.26))        # a rose window: a brass rim, eight mullions, panes between them, spikes outside
    ring(GOLD, .33, .024, O, 22); ring(GOLD_D, .15, .016, O, 14)
    for k in range(8):
        a = math.tau * (k + .5) / 8; x, z = math.cos(a), math.sin(a); limb(GOLD_D, O + Vector((x * .15, 0, z * .15)), O + Vector((x * .33, 0, z * .33)), .013, m=METAL, n=5); b = a + math.pi / 8; bx_, bz = math.cos(b), math.sin(b)
        slab((.42, .78, 1.) if k % 2 else (.66, .46, 1.), [(bx_ * .165 - bz * .045, bz * .165 + bx_ * .045), (bx_ * .165 + bz * .045, bz * .165 - bx_ * .045), (bx_ * .305 + bz * .095, bz * .305 - bx_ * .095), (bx_ * .315, bz * .315), (bx_ * .305 - bz * .095, bz * .305 + bx_ * .095)], .020, O, (0, 0, 0), CRY, 0)
        if z > -.4: cry(O + Vector((x * .34, 0, z * .34)), O + Vector((x * (.44, .58, .50, .63, .46, .55, .42, .60)[k], .03 * math.sin(k * 2.), z * (.44, .58, .50, .63, .46, .55, .42, .60)[k])), .032, (.60, .88, 1.) if k % 2 else VIO)
    for s, q in LR:                              # splinters on the shoulders; a torn sleeve hangs from each bracer
        A, E, H = at_('arm' + q), at_('fore' + q), Vector(BODY(J[2 if s > 0 else 5])); on('arm' + q); [cry(A + Vector((s * x, y, .02)), A + Vector((s * (x + .10 + .04 * k), y * 2.2, .15 + .04 * (k % 2))), .026 - .003 * k, (.60, .88, 1.) if k % 2 else VIO) for k, (x, y) in enumerate(((.03, -.05), (.06, .03), (.09, -.01)))]
        on('fore' + q); [horn((.70, .92, 1.), [Vector(BODY(e_)) - Vector(v_) * .030, Vector(BODY(e_)) + Vector(v_) * .030 + Vector((0, 0, .010)), Vector(BODY(e_)) + Vector(v_) * .125 + Vector((0, -.01, -.030))], [.017, .014, .001], 5, CRY) for e_, v_ in d_['tip'][(0 if s > 0 else 5):(5 if s > 0 else 10)]]
        bm = bmesh.new(); ax = (H - E).normalized(); M_ = 13; rows = []
        for t_, dr in ((.0, 0), (.25, .08), (.5, .16), (.75, .22), (1., .28)):      # an open sheet over the wrist that falls away under it
            rows.append([E.lerp(H, .30 + .62 * v) + Vector((s * (.062 + .012 * math.sin(v * 9 + t_ * 5)) * (1 - .3 * t_), 0, -.02 - dr * (.62 + .38 * math.sin(v * math.pi * .9 + .3)) - (.035 * abs(math.sin(v * 17.)) if t_ == 1. else 0))) for v in (j_ / (M_ - 1) for j_ in range(M_))])
        for sd in (1, -1):
            vs = [[bm.verts.new((p.x + (0 if sd > 0 else -s * .115 * (1 - .55 * i_ / 4)), p.y, p.z)) for p in rw] for i_, rw in enumerate(rows)]
            for r0, r1 in zip(vs, vs[1:]): [bm.faces.new((r0[j_], r0[j_ + 1], r1[j_ + 1], r1[j_])) for j_ in range(M_ - 1)]
        g_ = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)); [setattr(v, 'co', v.co + Vector((.007, 0, 0))) for v in g_['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); put(finish(bm, 'w', (.16, .17, .32), **kw(SKIN, 0)))
    for i in range(6): on(f'c{i}'); cry((0, 0, .53), (0, 0, .74), .040, (.60, .88, 1.) if i % 2 else VIO); cry((0, 0, .56), (0, 0, .47), .032, (.60, .88, 1.) if i % 2 else VIO)

def graft(f, bones, move, tone, only=None):
    """The upper body of a finished hero in plate (plate_body.py), set on a guardian: move puts a point in its place, tone is a colour's change."""
    d = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), f)); P = move(d['p'].astype(float)); F_ = d['t'].astype(int); D_ = d['c']; G_ = d['k'] if 'k' in d.files else np.full(len(F_), METAL); F_, D_, G_ = (F_, D_, G_) if only is None else (F_[(d['b'][F_] == only).all(1)], D_[(d['b'][F_] == only).all(1)], G_[(d['b'][F_] == only).all(1)]); gone = np.isin(d['b'][F_], [i for i, n in enumerate(bones) if n is None]).any(1); F_, D_, G_ = F_[~gone], D_[~gone], G_[~gone]; turn = np.linalg.det(move(np.eye(3)) - move(np.zeros((3, 3)))) < 0; F_ = F_[:, ::-1] if turn else F_; use = np.unique(F_); at = np.zeros(len(P), int); at[use] = np.arange(len(use)); P, F_, B_ = P[use], at[F_], d['b'][use]; me = bpy.data.meshes.new('graft'); me.from_pydata(P.tolist(), [], F_.tolist()); C = tone((D_[:, ::-1] if turn else D_).reshape(-1, 3) / 255.); lay = me.attributes.new('alb', 'FLOAT_COLOR', 'CORNER'); lay.data.foreach_set('color', np.hstack([np.clip(C, 0, 1), np.repeat(G_, 3)[:, None].astype(float)]).astype(np.float32).ravel())
    own = me.attributes.new('own', 'INT', 'POINT'); ids = np.array([idx(n) if n else 0 for n in bones]); own.data.foreach_set('value', ids[B_].astype(np.int32)); me.polygons.foreach_set('use_smooth', [bool(k != CRY) for k in G_]); me.update(); ob = bpy.data.objects.new('graft', me); bpy.context.scene.collection.objects.link(ob); return put(ob)

def burnt(c, tint=(1.18, 1.24, 1.36), k=.92):     # a hero's plate as a guardian wears it: cold runes burn like the firebox, purple cloth is dark red, iron takes the tint
    cold = np.clip((np.minimum(c[:, 1], c[:, 2]) - c[:, 0] - .10) / .18, 0, 1)[:, None]; cloth = np.clip((c[:, 2] - c[:, 1] - .06) / .10, 0, 1)[:, None] * (1 - cold); g = c.mean(1, keepdims=True); warm = np.clip((c[:, :1] - c[:, 2:] - .07) / .12, 0, 1) * (1 - np.clip((c[:, 2:] - .36) / .08, 0, 1)); iron = (.10 + (g - .10) * .72) * k * (.8 + .2 * c / np.maximum(g, .02)) * np.array(tint)
    return ((iron * (1 - warm) + c * np.array([1.30, 1.14, .92]) * warm) * (1 - cloth) + g * np.array([1.7, .32, .34]) * cloth) * (1 - cold) + np.hstack([g * 2.1, g * 1.05, g * .30]) * cold
def gauntlet(q, s, E, lean, wide, long, tone):   # a finished hero's forearm and fist, hung from the elbow E, lean degrees forward of straight down
    J = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plate-body.npz'))['j']; o_, h_ = J[1 if s > 0 else 4], J[2 if s > 0 else 5]; t = math.radians(lean) - math.atan2(-(h_ - o_)[1], -(h_ - o_)[2]); c, n = math.cos(t), math.sin(t)
    def move(p): v = np.asarray(p) - o_; return np.stack([v[:, 0] * wide, (v[:, 1] * c + v[:, 2] * n) * wide, (-v[:, 1] * n + v[:, 2] * c) * long], 1) + np.array(E)
    graft('plate-body.npz', ['fore' + q] * 6, move, tone, 3 if s > 0 else 5)

IRON_, IRON_D, IRON_L = (.29, .30, .34), (.19, .195, .22), (.44, .455, .49)   # the knight's iron: that of its plate
def engine():                                    # the Engine Knight: a lancer grown out of a locomotive that runs on four iron legs, a steam governor turning on its back
    d_ = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plate-body.npz')); J = d_['j']; K_ = .88; BODY = lambda p: np.asarray(p) * K_ + np.array([0, -.255, .765 - 1.10 * K_])   # v146: from the waist up the knight is a real suit of plate
    foe(26, 'engine', 'centaur'); Z = .50; bone('body', 'root', (0, 0, Z)); bone('chest', 'body', (0, -.12, Z)); bone('torso', 'chest', (0, -.24, .70)); bone('head', 'torso', tuple(BODY(J[6]))); bone('key', 'body', (0, .30, .80))
    for i, (s, y, p) in enumerate(((1, -.24, 'chest'), (-1, -.24, 'chest'), (1, .30, 'body'), (-1, .30, 'body'))): bone(f'l{i}', p, (s * .225, y, .42)); bone(f's{i}', f'l{i}', (s * .262, y + (.03 if i < 2 else .08), .22))
    for i, (s, q) in enumerate(LR): bone('arm' + q, 'torso', tuple(BODY(J[i * 3]))); bone('fore' + q, 'arm' + q, tuple(BODY(J[i * 3 + 1])))
    on('body'); lathe(IRON_, [(0, -.36), (.20, -.35), (.255, -.30), (.255, .28), (.20, .33), (0, .34)], (0, .12, .55), (90, 0, 0), 14, bevel=.02)     # the boiler
    for y in (-.05, .10, .25, .40): lathe(GOLD_D, [(.252, -.016), (.270, 0), (.252, .016)], (0, y, .55), (90, 0, 0), 14, bevel=0)
    el(EMB, (.12, .03, .12), (0, .455, .52), m=FIX, n=9, r=4); ring(GOLD_D, .135, .022, (0, .46, .52), 14); [limb(IRON_D, (x, .485, .40), (x, .485, .64), .012, m=METAL, n=5) for x in (-.06, 0, .06)]   # the firebox behind
    for y, h in ((.02, .24), (.15, .19)): lathe(IRON_D, [(.055, 0), (.045, h * .6), (.075, h * .8), (.085, h), (.06, h), (0, h - .03)], (0, y, .78), n=12, bevel=.01); el(EMB, (.05, .05, .015), (0, y, .78 + h - .01), m=FIX, n=7, r=3)
    for s in (1, -1): limb(GOLD_D, (s * .235, -.10, .70), (s * .235, .40, .70), .018, m=METAL, n=6); studs(GOLD, [(s * .175, y_, .748) for y_ in (.01, .06, .14, .19, .29, .34)], .012, (0, s * 40, 0)); [slab(IRON_D, [(-.10, .0), (.10, .0), (.12, -.15), (0, -.20), (-.12, -.15)], .022, (s * .272, y, .50), (0, s * -8, 90)) for y in (.02, .24)]
    on('key'); limb(GOLD_D, (0, .30, .70), (0, .30, .93), .018, m=METAL); lathe(IRON_D, [(.050, -.02), (.056, 0), (.034, .03), (0, .034)], (0, .30, .73), n=10, bevel=.004); lathe(GOLD_D, [(.030, -.02), (.038, 0), (.020, .025), (0, .03)], (0, .30, .93), n=9, bevel=0); [(limb(IRON_L, (0, .30, .925), (s * .105, .30, .855), .008, m=METAL, n=5), limb(IRON_L, (0, .30, .78), (s * .105, .30, .855), .008, m=METAL, n=5), el(IRON_L, (.036, .036, .036), (s * .112, .30, .850), n=10, r=7, m=METAL)) for s in (1, -1)]   # a steam governor: two iron weights that swing round faster as it charges
    on('chest'); lathe(IRON_, [(.195, -.14), (.225, -.04), (.215, .08), (.165, .15), (0, .16)], (0, -.25, .53), (90, 0, 0), 18, bevel=.02); [lathe(GOLD_D, [(r_, -.010), (r_ + .012, 0), (r_, .010)], (0, y_, .53), (90, 0, 0), 20, bevel=0) for r_, y_ in ((.220, -.21), (.212, -.33))]; studs(GOLD, [(math.sin(k_) * .196, -.355, .53 + math.cos(k_) * .196) for k_ in (math.radians(x_) for x_ in range(-100, 101, 25))], .011, (70, 0, 0)); [slab(IRON_ if k % 2 else IRON_L, [(-.040, .0), (.040, .0), (.060, -.30), (0, -.345), (-.060, -.30)], .018, (x * .72, -.425 + abs(x) * .26, .575), (-19, x * -46, x * 60)) for k, x in enumerate((-.25, -.125, 0, .125, .25))]; [horn(GOLD, [(x * .72, -.440 + abs(x) * .26, .57), (x * 1.08, -.490 + abs(x) * .26, .42), (x * 1.44, -.545 + abs(x) * .30, .255)], [.007, .008, .004], 5, METAL) for x in (-.25, -.125, 0, .125, .25)]   # the cowcatcher: five iron blades, a brass keel on each
    el(EMB, (.066, .026, .066), (0, -.428, .60), m=FIX, n=9, r=4); ring(GOLD_D, .076, .015, (0, -.438, .60), 18); [limb(IRON_D, (x_, -.462, .535), (x_, -.462, .665), .007, m=METAL, n=5) for x_ in (-.036, 0, .036)]
    on('torso')
    graft('plate-body.npz', ('torso', 'head', 'armL', 'foreL', 'armR', 'foreR'), BODY, burnt)
    for s in (1, -1):                            # what drives it: a steam pipe from the boiler to each arm, a piston at the hip
        limb(GOLD_D, (s * .10, .02, .74), (s * .13, -.08, .92), .016, m=METAL, n=7); limb(GOLD_D, (s * .13, -.08, .92), (s * .17, -.20, .985), .016, m=METAL, n=7); lathe(GOLD, [(.020, -.012), (.028, 0), (.020, .012)], (s * .13, -.08, .92), n=9, bevel=0)
        limb(IRON_D, (s * .150, -.30, .62), (s * .165, -.31, .78), .024, m=METAL, n=8); limb(STEEL_, (s * .165, -.31, .78), (s * .172, -.315, .87), .012, m=METAL, n=7)
    for s in (1, -1): lathe(IRON_D, [(.042, 0), (.046, .02), (.040, .10), (.040, .18), (.056, .26), (.062, .28), (.048, .285), (.040, .26)], (s * .175, -.035, .93), (-14, s * 16, 0), n=12, bevel=0); lathe(GOLD_D, [(.047, -.01), (.054, 0), (.047, .01)], (s * .199, -.014, 1.010), (-14, s * 16, 0), n=12, bevel=0)   # two smokestacks behind its shoulders
    on('head'); [horn(RED if k % 2 else (.52, .07, .08), [(x, -.35 + k * .030, 1.245), (x * 2, -.31 + k * .040, 1.37 + .035 * math.sin(k * .6)), (x * 3, -.21 + k * .046, 1.40 + .02 * math.sin(k * .6)), (x * 4, -.10 + k * .044, 1.33 - k * .022)], [.018, .030, .026, .003], 5) for k in range(0)]; [horn(((.26, .035, .045), (.36, .05, .055), (.17, .025, .035))[(k + j_) % 3], [(j_ * .006, -.320 + k * .016, 1.426 - .0012 * (k - 3) ** 2), (j_ * .020, -.29 + k * .022, 1.501 + .030 * math.sin(k * .45)), (j_ * .036, -.20 + k * .032, 1.526 + .022 * math.sin(k * .45)), (j_ * .050 + .008 * math.sin(k * 2.1), -.09 + k * .034, 1.441 - k * .020)], [.008, .013, .010, .0015], 5) for k in range(9) for j_ in (-2, -1, 0, 1, 2)]
    for s, q in LR:
        E = at_('fore' + q); on('fore' + q); H = Vector(BODY(J[2 if s > 0 else 5])) + Vector((0, -.05, 0))
        if s < 0:                                # the lance: a coupling rod with a drill for a head
            limb(IRON_, H + Vector((0, .30, .02)), H + Vector((0, -.34, -.02)), .022, m=METAL); lathe(IRON_, [(.03, -.03), (.084, -.004), (.078, .012), (.03, .05)], H + Vector((0, -.10, -.003)), (90, 0, 0), 14); lathe(GOLD_D, [(.082, -.006), (.090, .0), (.082, .006)], H + Vector((0, -.10, -.003)), (90, 0, 0), 16, bevel=0); lathe(IRON_, [(.036, -.045), (.058, -.03), (.058, .02), (.046, .045)], H + Vector((0, -.33, -.021)), (90, 0, 0), 14); [lathe(GOLD_D, [(.057, -.006), (.065, 0), (.057, .006)], H + Vector((0, y_, -.021)), (90, 0, 0), 16, bevel=0) for y_ in (-.310, -.352)]; horn(IRON_L, [H + Vector((0, -.36, -.022)), H + Vector((0, -.42, -.024)), H + Vector((0, -.80, -.045))], [.034, .040, .002], 8, METAL); [slab((.50, .52, .57) if k % 2 else IRON_, [(0, 0), (.066, -.05), (.040, -.24), (.004, -.44)], .012, H + Vector((0, -.355, -.022)), (-90 + 3, 0, 0) if 0 else (-87, k * 60, 0), bevel=.004) for k in range(6)]; el(EMB, (.030, .03, .030), H + Vector((0, -.32, -.02)), m=FIX, n=7, r=4)
        else:                                    # a gear for a shield
            O = H + Vector((.05, -.04, .0)); e_ = Vector((math.cos(math.radians(66)), math.sin(math.radians(66)), 0)); u_ = Vector((math.sin(math.radians(66)), -math.cos(math.radians(66)), 0)); lathe(IRON_D, [(0, -.018), (.150, -.016), (.158, .0), (.150, .016), (0, .018)], O, (90, 0, 66), 20, bevel=0); ring(IRON_D, .150, .020, O, 26) if 0 else None
            [bx(IRON_L if k % 2 else IRON_, (.036, .036, .042), O + e_ * (math.cos(a) * .174) + Vector((0, 0, math.sin(a) * .174)), (0, -math.degrees(a) + 90, 66), .72, bevel=.006) for k, a in enumerate(math.tau * k / 16 for k in range(16))]
            for y_ in (1, -1): lathe(GOLD_D, [(.112, -.006), (.124, .004), (.112, .010)], O + u_ * (.018 * y_), (90, 0, 66), 22, bevel=0); lathe(IRON_, [(.110, -.004), (.108, .013), (.070, .017), (0, .018)], O + u_ * (.018 * y_), (90 * y_, 0, 66), 22, bevel=0); lathe(GOLD_D, [(.050, -.004), (.048, .026), (.026, .036), (0, .037)], O + u_ * (.018 * y_), (90 * y_, 0, 66), 14, bevel=0); studs(GOLD, [O + e_ * (math.cos(a) * .088) + Vector((0, 0, math.sin(a) * .088)) + u_ * (.033 * y_) for a in (math.tau * k / 8 for k in range(8))], .009, (90 * y_, 0, 66))
    for i in range(4):
        s = 1 if i % 2 == 0 else -1; a, k = at_(f'l{i}'), at_(f's{i}'); on(f'l{i}'); lathe(IRON_, [(0, -.05), (.11, -.045), (.125, 0), (.11, .045), (0, .05)], a + Vector((s * .02, 0, .02)), (0, 90, 0), 12); lathe(GOLD, [(.03, -.06), (.05, 0), (.03, .06)], a + Vector((s * .02, 0, .02)), (0, 90, 0), 8); limb(IRON_D, a, k, .062, .046, 8, METAL)
        on(f's{i}'); el(IRON_L, (.058, .064, .058), k, n=12, r=7, m=METAL); ring(GOLD_D, .050, .010, k + Vector((0, -.036, 0)), 12); f = Vector((s * .272, a.y - .02, .06)); limb(IRON_, k, f, .046, .060, 10, METAL); lathe(IRON_D, [(.095, -.06), (.10, -.02), (.065, .03), (0, .04)], f, n=12); slab(IRON_L, [(-.040, .055), (0, .080), (.040, .055), (.048, -.045), (0, -.070), (-.048, -.045)], .020, k.lerp(f, .42) + Vector((0, -.054, 0)), (0, 0, 0)); studs(GOLD, [k.lerp(f, .42) + Vector((x_, -.068, z_)) for x_ in (-.028, .028) for z_ in (.034, -.030)], .007); lathe(EMB, [(.058, -.010), (.068, 0), (.058, .010)], k.lerp(f, .62), n=8, m=FIX, bevel=0)

def chitin(c):                                   # a hero's plate as the moth queen's shell: iron turns to dark wine, brass stays, cold runes and violet cords burn red
    cold = np.clip((np.minimum(c[:, 1], c[:, 2]) - c[:, 0] - .08) / .12, 0, 1)[:, None]; vio = np.clip((np.minimum(c[:, 0], c[:, 2]) - c[:, 1] - .10) / .12, 0, 1)[:, None] * (1 - cold); warm = np.clip((c[:, :1] - c[:, 2:] - .06) / .08, 0, 1); g = c.mean(1, keepdims=True)
    return ((g * np.array([1.75, .92, 1.10]) + np.array([.035, .006, .014])) * (1 - warm) + c * np.array([1.55, 1.28, .95]) * warm) * (1 - cold) * (1 - vio) + np.array([[.95, .20, .16]]) * cold * (.4 + g) + np.array([[.52, .07, .12]]) * vio

def heartmoth():                                 # the Heartmother: a tall body that hangs in the air, four great wings, the Heart beating behind open ribs
    d_ = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'queen-body.npz')); J = d_['j']; BODY = lambda p: np.asarray(p) * np.array([.70, .76, .78]) + np.array([0, -.035, -.262])      # v156: torso and arms are a slender hero's
    foe(27, 'heartmoth', 'flyer'); biped(.52, .15, .86, .055, .94, el_=(.09, -.06), hand=.03)
    for k, n in ((0, 'armL'), (1, 'foreL'), (3, 'armR'), (4, 'foreR')): F.bones[idx(n)] = (*F.bones[idx(n)][:2], tuple(BODY(J[k])))
    bone('tail', 'hips', (0, .05, .48)); bone('tail2', 'tail', (0, .13, .30))
    for s, q in LR: bone('wing' + q, 'torso', (s * .07, .10, .84)); bone('tip' + q, 'wing' + q, (s * .46, .15, 1.04)); bone('low' + q, 'torso', (s * .07, .11, .72))
    SKN, SKN_L, HRT, FUR = (.17, .07, .10), (.27, .12, .14), (1., .22, .32), (.30, .20, .17)
    on('torso'); graft('queen-body.npz', ['torso', None, 'armL', 'foreL', 'armR', 'foreR'], BODY, chitin); on('hips'); el((.30, .08, .11), (.082, .078, .10), (0, .01, .52)); tufts(FUR, [((.070 * math.cos(a), .01 + .066 * math.sin(a), .585), (.125 * math.cos(a), .012 + .115 * math.sin(a), .500 - .020 * (k % 3))) for k, a in ((k, math.tau * k / 26) for k in range(26))], .015); tufts((.62, .48, .36), [((.068 * math.cos(a), .01 + .064 * math.sin(a), .600), (.105 * math.cos(a), .012 + .098 * math.sin(a), .545 - .012 * (k % 2))) for k, a in ((k + .5, math.tau * (k + .5) / 24) for k in range(24))], .013)
    on('torso'); el((.10, .02, .04), (.080, .050, .100), (0, -.085, .735)); el(HRT, (.070, .060, .084), (.006, -.120, .722), (0, 14, 0), m=FIX, n=12, r=8); el(HRT, (.042, .044, .042), (-.036, -.110, .785), m=FIX, n=9, r=6); el(HRT, (.038, .040, .038), (.044, -.110, .780), m=FIX, n=9, r=6)      # a lump of a heart, not a valentine
    [horn((.20, .015, .045), [Vector((.006, -.120, .722)) + Vector((.074 * math.cos(b_) * math.cos(a_), -.064 * math.cos(b_) * math.sin(a_), .088 * math.sin(b_))) for a_, b_ in pt], [.006, .0045, .001], 5, SKIN) for pt in (((1.6, 1.0), (1.35, .45), (1.10, -.25)), ((1.6, 1.0), (1.85, .35), (2.05, -.35)), ((1.35, .45), (.95, .25), (.65, -.15)), ((1.85, .35), (2.25, .20), (2.55, -.1)), ((1.35, .45), (1.50, -.10), (1.62, -.75)))]      # dark veins that run over it
    [horn((.62, .10, .14), [(x * .3, -.182, .735), (x, -.172 + abs(x) * .6, z), (x * 1.9, -.110, z + (z - .725) * .7)], [.007, .009, .004], 5, SKIN) for x, z in ((.040, .690), (-.038, .700), (.020, .790), (-.030, .800), (.050, .745))]      # the vessels that hold it
    [horn(GOLD, [(s * .120, -.05, z + .012), (s * .108, -.150, z + .008), (s * .030, -.200, z - .016)], [.012, .013, .003], 6, METAL) for s in (1, -1) for z in (.665, .72, .775)]; el(SKN, (.085, .08, .06), (0, .0, .900))
    for c_, r1, r2, z1, z2, o_, n_ in ((FUR, .10, .205, .925, .850, 0, 30), ((.40, .26, .20), .090, .180, .945, .885, .5, 30), ((.62, .48, .36), .078, .150, .962, .915, .2, 28), ((.84, .74, .60), .064, .118, .975, .945, .7, 24)):      # a ruff in four rows of thin locks, dark below and pale at the throat
        tufts(c_, [((r1 * math.cos(a), .0 + r1 * .85 * math.sin(a), z1), (r2 * math.cos(a) * w, .005 + r2 * .88 * math.sin(a) * w, z2 - .022 * (w - .9))) for a, w in ((math.tau * (k + o_) / n_, 1 + .13 * math.sin(k * 2.7) + .06 * math.sin(k * 5.1)) for k in range(n_))], .017)
    on('head'); el((.56, .42, .31), (.066, .070, .078), (0, -.030, 1.010), n=12, r=8); lathe(GOLD_D, [(.050, -.008), (.058, 0), (.046, .012)], (0, -.030, 1.062), (12, 0, 0), 14, bevel=0); [horn(GOLD, [(math.sin(a) * .050, -.030 - math.cos(a) * .050, 1.068), (math.sin(a) * .070, -.030 - math.cos(a) * .066, 1.105 + .030 * math.cos(a))], [.007, .001], 5, METAL) for a in (-1.3, -.65, 0, .65, 1.3)]      # a narrow furred skull under a thin crown
    tufts((.78, .66, .50), [((.052 * math.cos(a), -.030 + .055 * math.sin(a), 1.035), (.080 * math.cos(a), -.030 + .085 * math.sin(a), .985 - .012 * (k % 2))) for k, a in ((k, math.tau * k / 18) for k in range(18)) if not -2.0 < a - math.tau * (a > math.pi) < -1.14], .015)
    for s in (1, -1):                            # bulging dark eyes at the sides of the face, many facets, a hot ember deep in each; feathered feelers under them
        el((.13, .02, .04), (.036, .040, .050), (s * .047, -.076, 1.012), (0, s * -14, s * 30), m=METAL, n=14, r=9); el(HRT, (.019, .012, .028), (s * .060, -.112, 1.014), (0, s * -14, s * 34), m=FIX, n=8, r=5)
        tufts((.70, .56, .42), [((s * .016, -.092, .985), (s * (.012 + .012 * k), -.135 - .008 * (k % 2), .945 + .012 * k)) for k in range(3)], .012)
    horn(SKN_L, [(0, -.095, .980), (0, -.125, .935), (0, -.112, .895), (0, -.092, .915)], [.010, .008, .006, .002], 6)      # the tongue, rolled up
    for s in (1, -1):                            # feelers like two ferns: a stem with a comb on each side, longest in the middle
        P = [Vector(p) for p in ((s * .030, -.055, 1.065), (s * .085, -.100, 1.165), (s * .185, -.105, 1.245), (s * .300, -.060, 1.265))]; horn(GOLD_D, P, [.010, .009, .007, .002], 6, SKIN)
        for i in range(17):
            t = .25 + 2.7 * i / 16; k = min(int(t), 2); c = P[k].lerp(P[k + 1], t - k); d = (P[k + 1] - P[k]).normalized(); w = .080 * math.sin(math.pi * (i + 2.2) / 20.) ** .8; o = d.cross(Vector((0, -1, .35))).normalized()
            for e in (1, -1): horn((.74, .60, .44) if i % 2 else (.62, .47, .34), [c, c + o * e * w * .6 + d * w * .30 + Vector((0, -.008, 0)), c + o * e * w + d * w * .75], [.0048, .0036, .001], 4)
    for s, q in LR:
        on('wing' + q); a, b = at_('wing' + q), at_('tip' + q); horn(GOLD_D, [a, a.lerp(b, .5) + Vector((0, -.01, .05)), b], [.034, .028, .022], 7, METAL)
        sheet(WING, scallop([a, a.lerp(b, .3) + Vector((0, 0, .035)), a.lerp(b, .5) + Vector((0, 0, .05)), a.lerp(b, .75) + Vector((0, 0, .035)), b, (s * .545, .170, .90), (s * .550, .170, .775), (s * .49, .164, .705), (s * .43, .156, .735), (s * .36, .148, .69), (s * .28, .135, .725), (s * .20, .122, .715), (s * .12, .110, .755)]), .008)
        on('tip' + q); sheet(WING, scallop([b, (s * .58, .165, 1.13), (s * .74, .19, 1.205), (s * .85, .212, 1.215), (s * .945, .232, 1.18), (s * .965, .238, 1.10), (s * .925, .230, 1.05), (s * .950, .236, .985), (s * .895, .226, .945), (s * .885, .224, .875), (s * .805, .210, .865), (s * .755, .200, .795), (s * .690, .190, .815), (s * .620, .180, .755), (s * .52, .172, .735), (s * .455, .168, .80), (s * .440, .168, .95)]), .008); horn(GOLD_D, [b, (s * .72, .185, 1.19), (s * .93, .225, 1.18)], [.022, .016, .003], 6, METAL); pass
        el((.07, .015, .03), (.034, .016, .042), (s * .69, .170, 1.02), (0, s * 20, 0), n=14, r=6, m=METAL); el(HRT, (.012, .012, .017), (s * .684, .156, 1.026), m=FIX, n=8, r=5); [limb(SKN_L, b, p, .008, .002, 5) for p in ((s * .93, .225, 1.02), (s * .82, .208, .85), (s * .56, .160, .77))]
        on('low' + q); c = at_('low' + q); sheet(WING_D, scallop([c, (s * .22, .135, .745), (s * .36, .16, .72), (s * .48, .185, .655), (s * .565, .202, .56), (s * .588, .214, .50), (s * .552, .212, .46), (s * .590, .222, .40), (s * .540, .216, .36), (s * .560, .224, .27), (s * .500, .214, .25), (s * .500, .226, .15), (s * .452, .212, .16), (s * .420, .230, .02), (s * .392, .208, .14), (s * .345, .206, .12), (s * .350, .190, .24), (s * .300, .186, .27), (s * .285, .172, .37), (s * .215, .152, .43), (s * .12, .130, .52)]), .008); el((.07, .015, .03), (.026, .012, .032), (s * .44, .184, .42), m=METAL, n=12, r=5); el(HRT, (.010, .010, .013), (s * .437, .174, .424), m=FIX, n=8, r=4); [limb(SKN_L, c, p, .010, .002, 5) for p in ((s * .56, .19, .56), (s * .53, .20, .37), (s * .40, .19, .23))]
        on('arm' + q); A, E = at_('arm' + q), at_('fore' + q); on('fore' + q); H = Vector(BODY(J[2 if s > 0 else 5])); d = (H - E).normalized(); H = H + d * .065; [horn(BONE_, [H + Vector((x, 0, 0)), H + d * .070 + Vector((x * 1.8, -.014, .014)), H + d * .155 + Vector((x * 2.2, .0, -.034))], [.013, .011, .001], 6) for x in (-.030, -.010, .012, .032)]
        on('leg' + q); L, K = at_('leg' + q), at_('shin' + q); limb(SKN_L, L, K + Vector((s * .03, -.05, .03)), .024, .015, 7); on('shin' + q); K_ = K + Vector((s * .03, -.05, .03)); limb(SKN_L, K_, (K.x + s * .02, .02, .17), .015, .009, 7); [horn(SKN_L, [K_.lerp(Vector((K.x + s * .02, .02, .17)), t), K_.lerp(Vector((K.x + s * .02, .02, .17)), t + .10) + Vector((s * .026, -.012, 0))], [.005, .001], 4) for t in (.15, .35, .55, .75)]; [horn(BONE_, [(K.x + s * .02, .02, .175), (K.x + s * (.02 + d), -.015, .13)], [.008, .001], 4) for d in (-.015, .02)]
    on('tail'); el((.34, .09, .10), (.092, .095, .155), (0, .035, .40), (-14, 0, 0), n=14, r=8); [lathe(((.62, .42, .26), (.16, .05, .08))[k % 2], [(r - .012, -.020), (r + .010, -.004), (r + .004, .012), (r - .012, .018)], (0, .005 + k * .018, .49 - k * .052), (-14, 0, 0), 14, SKIN, 0) for k, r in ((0, .082), (1, .096), (2, .098), (3, .090))]; tufts(FUR, [((r_ * math.cos(a), .02 + r_ * math.sin(a), z), (r_ * 1.30 * math.cos(a), .03 + r_ * 1.30 * math.sin(a), z - .055)) for r_, z in ((.088, .455), (.094, .375)) for a in (math.tau * k / 14 for k in range(14))], .014)
    on('tail2'); el((.30, .08, .10), (.072, .074, .130), (0, .085, .235), (-14, 0, 0), n=12, r=7); [lathe(((.62, .42, .26), (.16, .05, .08))[k % 2], [(r - .010, -.016), (r + .008, 0), (r - .010, .016)], (0, .070 + k * .014, .285 - k * .048), (-14, 0, 0), 12, SKIN, 0) for k, r in ((0, .078), (1, .070), (2, .052))]; el(HRT, (.030, .030, .040), (0, .105, .125), m=FIX, n=9, r=5); horn(BONE_, [(0, .10, .13), (0, .12, .06), (0, .10, .0)], [.022, .013, .002], 6)
NEW127 = (furnace, reliquary, lampeater, abbot, engine, heartmoth)


def ao_pack(f):                                 # soft corner shade from the rest pose, then one vertex list per figure
    V, I, seen, tris = [], [], {}, []; allv, allf = [], []
    for o, b in f.obs:
        base = len(allv); allv += [v.co.copy() for v in o.data.vertices]; allf += [[base + i for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(allv, allf); dirs = []; r = random.Random(3)
    while len(dirs) < 26:
        d = Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1)))
        if .1 < d.length < 1: dirs.append(d.normalized())
    zt = max(v.z for v in allv)
    for o, b in f.obs:
        me = o.data; me.set_sharp_from_angle(angle=math.radians(38)); me.calc_loop_triangles(); alb = me.attributes['alb'].data; own = me.attributes['own'].data if 'own' in me.attributes else None; cn = me.corner_normals; cache = {}
        for t in me.loop_triangles:
            for li in t.loops:
                l = me.loops[li]; co = me.vertices[l.vertex_index].co; n = Vector(cn[li].vector); c = alb[li].color; m = int(round(c[3])); k = (l.vertex_index, tuple(round(x, 2) for x in n))
                if k not in cache:
                    h = w = 0.
                    for d in dirs:
                        q = d.dot(n)
                        if q > .08: w += q; hit = tree.ray_cast(co + n * .006, d, .34); h += q * (1 - hit[3] / .34) if hit[0] is not None else 0
                    cache[k] = 1 - min(1, h / max(w, 1e-6) * 1.45)
                s = 1. if m in (2, 3) else (.36 + .64 * cache[k]) * (.80 + .20 * min(1, co.z / (zt * .55)))
                key = (*[round(x * 2000) for x in co], *[round(x * 120) for x in n], *[round(max(0, min(1, x * s)) * 255) for x in c[:3]], m, own[l.vertex_index].value if own else b)
                if key not in seen: seen[key] = len(V); V.append(key)
                I.append(seen[key])
    return V, I

blob, meta = bytearray(), []
BUILD = {25: (.88, .90, 1.13), 26: (.92, .96, 1.09), 22: (.94, 1., 1.05)}   # v135: leaner than they were drawn
def close():
    if F.art in BUILD:
        k = BUILD[F.art]; F.bones = [(n, p, (x * k[0], y * k[1], z * k[2])) for n, p, (x, y, z) in F.bones]
        for o, b in F.obs:
            for v in o.data.vertices: v.co = Vector((v.co.x * k[0], v.co.y * k[1], v.co.z * k[2]))
    V, I = ao_pack(F); f = F; assert len(V) < 65536
    e = {'art': f.art, 'name': f.name, 'plan': f.plan, 'v': len(V), 'i': len(I), 'o': len(blob), 'top': max(v[2] for v in V) / 2000, 'w': (max(v[0] for v in V) - min(v[0] for v in V)) / 2000,
         'bones': [[n, p, *[round(c, 4) for c in (x, z, -y)]] for n, p, (x, y, z) in f.bones]}
    for v in V: x, y, z, nx, ny, nz, r, g, b, m, bo = v; blob.extend(struct.pack('<hhhbbbBBBBB', x, z, -y, nx, nz, -ny, r, g, b, m, bo)); 
    blob.extend(struct.pack(f'<{len(I)}H', *I)); blob.extend(b'\0' * (-len(blob) % 4)); meta.append(e); print(f.name, len(V), len(I) // 3, len(f.bones), flush=True)

# ---------- set "powers": what a hero's superpower throws, raises or calls (src/powers3d.ts) ----------
def p_spike():                                   # a fang of rune stone that breaks through the deck
    foe(110, 'spike', 'prop'); rk(GUN_D, (.46, .40, .20), (.02, 0, .08), (0, 0, 20), .7, .10); rk(GUN, (.34, .30, .52), (0, 0, .34), (0, 5, 10), .62, .07); rk(GUN_W, (.21, .19, .46), (.045, 0, .77), (0, 7, 14), .06, .04)
    rk(GUN, (.17, .16, .42), (-.24, -.06, .20), (0, -20, 0), .15, .05); rk(GUN_W, (.15, .14, .34), (.25, -.05, .16), (0, 26, 0), .12, .05)
    for a, b, r in (((.02, -.13, .20), (.05, -.10, .78), .05), ((-.09, -.14, .16), (-.12, -.13, .46), .035), ((.10, .10, .2), (.12, .10, .5), .035)): cry(a, b, r, VIO, GLOW)
def p_plate():                                   # a tower shield of light and iron that circles its hero
    foe(111, 'plate', 'prop'); A = lambda w, a, b: [(-w, a + .16 * w / .3), (0, a), (w, a + .16 * w / .3), (w, b - .12), (w * .55, b - .03), (0, b), (-w * .55, b - .03), (-w, b - .12)]
    slab(GOLD, A(.32, 0, 1.), .07, (0, 0, 0), bevel=.014); slab(GUN, A(.275, .06, .945), .10, (0, 0, 0), bevel=.012); slab(GUN_D, A(.18, .20, .82), .115, (0, 0, 0), bevel=.010)
    slab(VIO, [(-.045, .30), (0, .24), (.045, .30), (.045, .72), (0, .78), (-.045, .72)], .15, (0, 0, 0), m=GLOW, bevel=0); slab(VIO, [(-.13, .54), (.13, .54), (.13, .60), (-.13, .60)], .145, (0, 0, 0), m=GLOW, bevel=0)
    for x, z in ((-.235, .28), (.235, .28), (-.235, .80), (.235, .80), (0, .11), (0, .90)): rivet(GOLD, (x, -.05, z), k=.028); rivet(GOLD, (x, .05, z), (-90, 0, 0), k=.028)
def p_blade():                                   # a thrown blade: a lit edge on a dark spine, brass guard
    foe(112, 'blade', 'prop'); slab(VIO, [(-.105, .34), (.105, .34), (.13, .58), (0, 1.), (-.13, .58)], .035, (0, 0, 0), m=GLOW, bevel=.006); slab(STEEL_, [(-.055, .32), (.055, .32), (.065, .58), (0, .88), (-.065, .58)], .075, (0, 0, 0), bevel=.012)
    slab(GOLD, [(-.20, .32), (-.10, .27), (.10, .27), (.20, .32), (.22, .38), (.07, .345), (-.07, .345), (-.22, .38)], .09, (0, 0, 0), bevel=.012); lathe(LEATH, [(0, .06), (.035, .06), (.042, .17), (.035, .28), (0, .28)], (0, 0, 0), n=8, m=SKIN); lathe(GOLD, [(0, 0), (.05, .02), (.05, .06), (0, .08)], (0, 0, 0), n=8)
def p_mine():                                    # a clockwork mine: three claws, a dial, a fuse eye
    foe(113, 'mine', 'prop'); lathe(GUN, [(0, .10), (.34, .10), (.42, .26), (.38, .46), (.22, .58), (0, .60)], (0, 0, 0), n=12); lathe(GOLD_D, [(.40, .22), (.46, .24), (.46, .32), (.40, .34), (.40, .22)], (0, 0, 0), n=12); lathe(VIO, [(0, .56), (.15, .58), (.12, .72), (0, .78)], (0, 0, 0), n=10, m=GLOW, bevel=0); lathe(GOLD, [(.15, .56), (.20, .57), (.20, .64), (.15, .65), (.15, .56)], (0, 0, 0), n=10)
    for i in range(6):
        a = math.tau * i / 6; d = Vector((math.cos(a), math.sin(a), 0)); rivet(GOLD, d * .40 + Vector((0, 0, .28)), (90, 0, math.degrees(a) + 90), .035); horn(GUN_W, [d * .26 + Vector((0, 0, .50)), d * .36 + Vector((0, 0, .72)), d * .40 + Vector((0, 0, .92))], [.045, .035, .008], 5, METAL) if i % 2 else horn(GOLD_D, [d * .34 + Vector((0, 0, .18)), d * .56 + Vector((0, 0, .16)), d * .62 + Vector((0, 0, 0))], [.05, .045, .015], 6, METAL)
def p_mill():                                    # Stepan's millstone: a dressed wheel with an iron tyre
    foe(114, 'mill', 'prop'); C = (0, 0, .5); lathe((.50, .47, .45), [(.10, -.13), (.42, -.13), (.45, -.09), (.45, .09), (.42, .13), (.10, .13), (.10, -.13)], C, (90, 0, 0), 20, SKIN, .012); lathe(GUN_D, [(.44, -.08), (.50, -.07), (.50, .07), (.44, .08), (.44, -.08)], C, (90, 0, 0), 20, bevel=.01); lathe(GOLD_D, [(.0, -.16), (.13, -.16), (.13, .16), (0, .16)], C, (90, 0, 0), 8)
    for i in range(8): a = math.tau * i / 8; d = Vector((math.cos(a), 0, math.sin(a))); bx(VIO, (.24, .285, .022), Vector(C) + d * .28, (0, -math.degrees(a) + 14, 0), m=GLOW, bevel=0); rivet(GOLD, Vector(C) + d * .505, (0, 90 - math.degrees(a), 0), .03)
def p_gear():                                    # v133, the engine knight's: a toothed iron wheel with a brass hub, sharp on one side of every tooth
    foe(124, 'gear', 'prop'); C = (0, 0, .5); OLD, WORN = (.34, .31, .29), (.56, .54, .52); lathe(OLD, [(.28, -.05), (.365, -.06), (.385, -.03), (.385, .03), (.365, .06), (.28, .05), (.28, -.05)], C, (90, 0, 0), 24, bevel=.01); lathe(GOLD_D, [(.275, -.058), (.295, -.058), (.295, .058), (.275, .058), (.275, -.058)], C, (90, 0, 0), 24, bevel=0); lathe(GOLD_D, [(0, -.10), (.085, -.09), (.105, 0), (.085, .09), (0, .10)], C, (90, 0, 0), 12)
    for i in range(12): a = math.tau * i / 12; c, z = math.cos(a), math.sin(a); f = lambda r, t: (c * r - z * t, z * r + c * t); slab(WORN, [f(.36, -.075), f(.36, .075), f(.50, .10), f(.455, -.02)], .07, C, bevel=.006)
    for i in range(5): a = math.tau * i / 5; limb(OLD, (math.cos(a) * .06, 0, .5 + math.sin(a) * .06), (math.cos(a) * .31, 0, .5 + math.sin(a) * .31), .046, .036, 6, METAL)
def p_harp():                                    # a harpoon: barbs, a banded shaft, a ring for the chain
    foe(115, 'harpoon', 'prop'); lathe(LEATH, [(0, .08), (.030, .08), (.034, .60), (0, .62)], (0, 0, 0), n=8, m=SKIN); slab(STEEL_, [(-.05, .60), (.05, .60), (.17, .56), (.055, .74), (0, 1.), (-.055, .74), (-.17, .56)], .055, (0, 0, 0), bevel=.012); slab(STEEL_, [(-.05, .60), (.05, .60), (.17, .56), (.055, .74), (0, 1.), (-.055, .74), (-.17, .56)], .055, (0, 0, 0), (0, 0, 90), bevel=.012)
    slab(VIO, [(-.018, .64), (.018, .64), (0, .94)], .075, (0, 0, 0), m=GLOW, bevel=0); ring(GOLD, .055, .016, (0, 0, .045), 12)
    for z in (.14, .30, .46, .60): lathe(GOLD, [(.03, -.02), (.055, -.012), (.055, .012), (.03, .02)], (0, 0, z), n=8, bevel=0)
def p_stone():                                   # a standing rune stone: it marks a power's ground
    foe(116, 'runestone', 'prop'); rk(GUN_D, (.46, .36, .14), (0, 0, .07), (0, 0, 8), .86, .08); rk(GUN, (.32, .22, .78), (0, 0, .50), (0, 0, 0), .78, .04); rk(GUN_W, (.25, .175, .13), (0, 0, .93), (0, 0, 0), .4, .08)
    slab(VIO, [(-.02, .30), (.02, .30), (.02, .76), (-.02, .76)], .255, (0, 0, 0), m=GLOW, bevel=0); slab(VIO, [(-.02, .54), (.09, .64), (.09, .69), (-.02, .59)], .25, (0, 0, 0), m=GLOW, bevel=0); slab(VIO, [(.02, .42), (-.09, .52), (-.09, .57), (.02, .47)], .25, (0, 0, 0), m=GLOW, bevel=0); lathe(GOLD_D, [(.17, -.03), (.215, -.02), (.215, .02), (.17, .03)], (0, 0, .19), (0, 0, 45), n=4, bevel=0)
def p_bee():                                     # a brass bee with lit wings
    foe(117, 'bee', 'prop'); C = Vector((0, 0, .5)); el(GOLD, (.20, .30, .20), C + Vector((0, .16, 0)), m=METAL, n=12, r=8); el(GUN_D, (.17, .17, .17), C + Vector((0, -.16, .02)), m=METAL); [lathe(GUN_D, [(.185, -.03), (.215, -.02), (.215, .02), (.185, .03)], C + Vector((0, y, 0)), (90, 0, 0), 12, bevel=0) for y in (.10, .22)]
    for s in (1, -1): slab(VIO, [(0, 0), (.16, -.06), (.44, .06), (.48, .22), (.30, .28), (.08, .14)], .02, C + Vector((s * .08, .02, .14)), (18, 0, 0 if s > 0 else 180), m=GLOW, bevel=0); el(VIO, (.05, .05, .065), C + Vector((s * .10, -.28, .05)), m=GLOW, n=7, r=5); horn(GUN_D, [C + Vector((s * .05, -.28, .14)), C + Vector((s * .10, -.40, .24))], [.02, .012], 5, METAL)
    horn(GUN_W, [C + Vector((0, .42, 0)), C + Vector((0, .58, -.05))], [.05, .005], 6, METAL)
def p_leaf():                                    # a leaf of healing light on a brass vein
    foe(118, 'leaf', 'prop'); slab(VIO, [(0, .10), (.20, .30), (.26, .54), (.16, .80), (0, 1.), (-.16, .80), (-.26, .54), (-.20, .30)], .05, (0, 0, 0), m=GLOW, bevel=.012); horn(GOLD, [(0, -.0, 0), (.02, -.0, .30), (-.01, 0, .60), (0, 0, .92)], [.035, .035, .028, .008], 6, METAL)
    for z, w in ((.32, .13), (.50, .17), (.67, .11)): [horn(GOLD, [(0, 0, z), (s * w, 0, z + .13)], [.020, .008], 5, METAL) for s in (1, -1)]
def p_hammer():                                  # the great forge hammer, for slams and twin strikes
    foe(119, 'hammer', 'prop'); lathe(LEATH, [(0, .02), (.040, .02), (.046, .58), (0, .60)], (0, 0, 0), n=8, m=SKIN); lathe(GOLD, [(0, -.03), (.06, 0), (.06, .05), (0, .07)], (0, 0, 0), n=8)
    bx(GUN, (.62, .30, .30), (0, 0, .78), bevel=.035); [bx(GUN_W, (.12, .36, .36), (s * .32, 0, .78), bevel=.03) for s in (1, -1)]; [bx(GOLD, (.05, .325, .325), (s * .22, 0, .78), bevel=.012) for s in (1, -1)]; bx(GOLD_D, (.16, .18, .40), (0, 0, .78), bevel=.02)
    for s in (1, -1): slab(VIO, [(-.07, .78), (0, .70), (.07, .78), (0, .86)], .03, (0, s * .155, 0), m=GLOW, bevel=0)
    for z in (.16, .32, .48): lathe(GOLD_D, [(.044, -.018), (.062, -.01), (.062, .01), (.044, .018)], (0, 0, z), n=8, bevel=0)
def p_bell():                                    # Bohdan's bell, crowned, with a lit rim
    foe(120, 'bell', 'prop'); lathe(GOLD, [(0, .84), (.16, .82), (.23, .70), (.27, .42), (.36, .18), (.44, .08), (.44, .03), (.37, .03), (.30, .14), (0, .16)], (0, 0, 0), n=18); lathe(VIO, [(.375, .155), (.40, .16), (.42, .115), (.40, .105), (.375, .155)], (0, 0, 0), n=18, m=GLOW, bevel=0)
    for z, r in ((.66, .245), (.38, .285)): lathe(GOLD_D, [(r - .02, -.02), (r + .02, -.015), (r + .02, .015), (r - .02, .02)], (0, 0, z), n=18, bevel=0)
    ring(GUN_W, .09, .032, (0, 0, .90), 12); lathe(GUN_D, [(0, -.02), (.07, 0), (.08, .06), (.03, .12), (0, .20)], (0, 0, 0), n=8)
    for i in range(4): a = math.tau * (i + .5) / 4; slab(VIO, [(-.04, 0), (0, -.06), (.04, 0), (0, .06)], .02, (math.cos(a) * .262, math.sin(a) * .262, .53), (0, 0, math.degrees(a) + 90), m=GLOW, bevel=0)
def p_lamp():                                    # a ward lantern that opens into light
    foe(121, 'lantern', 'prop'); lathe(GUN, [(0, 0), (.24, 0), (.26, .07), (.17, .13), (0, .13)], (0, 0, 0), n=6); lathe(VIO, [(0, .14), (.15, .18), (.19, .40), (.13, .62), (0, .66)], (0, 0, 0), n=8, m=GLOW, bevel=0); lathe(GUN, [(.27, .64), (.24, .70), (.08, .86), (0, .88), (0, .64)], (0, 0, 0), n=6); ring(GOLD, .06, .02, (0, 0, .93), 10)
    for i in range(6): a = math.tau * i / 6; d = Vector((math.cos(a), math.sin(a), 0)); horn(GOLD, [d * .22 + Vector((0, 0, .08)), d * .27 + Vector((0, 0, .36)), d * .24 + Vector((0, 0, .66))], [.024, .020, .024], 5, METAL)
def p_stake():                                   # a sharpened stake, bound in iron, for a palisade
    foe(122, 'stake', 'prop'); q = random.Random(9)
    for x, h, r in ((-.17, .84, .085), (0, 1., .095), (.17, .88, .085)): lathe((.44, .30, .19), [(0, 0), (r, 0), (r * 1.06, h * .4), (r * .96, h * .76), (0, h)], (x, q.uniform(-.02, .02), 0), (0, 0, q.uniform(0, 40)), 7, SKIN, .008)
    for z in (.24, .58): bx(GUN_W, (.56, .22, .065), (0, 0, z), bevel=.012); [rivet(GOLD, (x, -.112, z), k=.022) for x in (-.17, 0, .17)]
    slab(VIO, [(-.03, .40), (0, .33), (.03, .40), (0, .47)], .24, (0, 0, 0), m=GLOW, bevel=0)
def p_ice():                                     # a clump of frost that holds a foe where it stands
    foe(123, 'frost', 'prop'); q = random.Random(5)
    for i in range(7): a = math.tau * i / 7; d = Vector((math.cos(a), math.sin(a), 0)); cry(d * .16, d * q.uniform(.30, .46) + Vector((0, 0, q.uniform(.42, .85))), q.uniform(.07, .12))
    cry((0, .1, 0), (0, .12, 1.), .13)
POWERS = (p_spike, p_plate, p_blade, p_mine, p_mill, p_harp, p_stone, p_bee, p_leaf, p_hammer, p_bell, p_lamp, p_stake, p_ice, p_gear)

# ---------- set "marks": pictures for the Upgrades sheet; only stills are kept (loot.html?set=marks), the game never loads it ----------
def m_eye():                                     # a hunter's lens: a brass ring, a cross of wires, a lit eye
    foe(130, 'lens', 'prop'); ring(GOLD, .34, .045, (0, 0, .5), 26); ring(GUN, .27, .025, (0, .01, .5), 22); el(EMB, (.10, .05, .10), (0, -.02, .5), m=FIX, n=12, r=6); el((.10, .05, .08), (.035, .02, .07), (0, -.07, .5), m=SKIN, n=8, r=4)
    for a in range(4): x, z = math.sin(a * math.pi / 2), math.cos(a * math.pi / 2); limb(GUN_W, (x * .13, 0, .5 + z * .13), (x * .46, 0, .5 + z * .46), .02, .03, m=METAL); studs(GOLD, [(x * .34 * .71 + z * .34 * .71, -.045, .5 + z * .34 * .71 - x * .34 * .71)], .03)
def m_boot():                                    # a courier's boot with a brass wing
    foe(131, 'boot', 'prop'); limb(LEATH, (0, .10, .86), (0, .12, .30), .15, .11, 12); lathe(GOLD, [(.15, -.03), (.175, 0), (.15, .03)], (0, .10, .86), n=14); el(LEATH, (.115, .27, .12), (0, -.06, .19), n=14, r=7); bx(GUN_D, (.20, .52, .05), (0, -.05, .06), taper=.96); bx(GUN_D, (.18, .14, .08), (0, .14, .05)); el(GUN_W, (.10, .11, .085), (0, -.25, .16), m=METAL, n=12, r=5)
    [lathe(GUN, [(.118, -.018), (.135, 0), (.118, .018)], (0, .115 - j * .01, .36 + j * .17), (4, 0, 0), 12, bevel=0) for j in range(3)]; [bx(GOLD, (.06, .03, .05), (-.02, -.015, .36 + j * .17)) for j in range(3)]
    for j in range(4): slab((.95, .74, .40) if j % 2 else GOLD, [(0, 0), (.06, .07), (.44 - j * .07, .20 - j * .09), (.34 - j * .06, .06 - j * .07), (.05, -.06)], .025, (.13, .16 + j * .015, .60 - j * .08), (0, 0, 28), bevel=.006)
def m_glass():                                   # an hourglass with rift dust running
    foe(132, 'hourglass', 'prop'); [lathe(GOLD, [(.0, -.03), (.27, -.03), (.29, 0), (.27, .03), (0, .03)], (0, 0, z), n=16) for z in (.06, .94)]; [limb(GUN_W, (x, y, .08), (x, y, .92), .028, m=METAL) for x, y in ((.22, .08), (-.22, .08), (.22, -.10), (-.22, -.10))]
    lathe((.55, .72, .86), [(.04, 0), (.17, .10), (.17, .20), (.03, .38), (.03, .42), (.17, .60), (.17, .70), (.04, .80)], (0, 0, .10), n=16, m=CRY, bevel=0); lathe(CYA, [(0, 0), (.178, .02), (.12, .12), (0, .20)], (0, 0, .17), n=14, m=FIX, bevel=0); lathe(CYA, [(0, 0), (.10, .10), (.178, .18), (0, .18)], (0, 0, .60), n=14, m=FIX, bevel=0)
def m_wheel():                                   # a cart wheel of the long roads, iron tyre and brass hub
    foe(133, 'wheel', 'prop'); ring((.42, .27, .17), .36, .055, (0, 0, .5), 28, SKIN); ring(GUN, .42, .035, (0, 0, .5), 28); el(GOLD, (.10, .09, .10), (0, -.02, .5), m=METAL, n=12, r=6); el(EMB, (.04, .03, .04), (0, -.115, .5), m=FIX, n=8, r=4)
    for a in range(8): x, z = math.sin(a * math.pi / 4), math.cos(a * math.pi / 4); limb((.50, .33, .20), (x * .08, 0, .5 + z * .08), (x * .34, 0, .5 + z * .34), .026, .032, m=SKIN); studs(GOLD, [(math.sin(a * math.pi / 4 + .39) * .42, -.04, .5 + math.cos(a * math.pi / 4 + .39) * .42)], .02)
MARKS = (m_eye, m_boot, m_glass, m_wheel)

STORY = (city, cabin, mech, keep, spine, well, crystals, heart, anvil, tin, *[(lambda a=60 + i, k=k: person(a, k, k)) for i, k in enumerate(('bor', 'hordiy', 'eos', 'ferry', 'selma', 'scout'))], book, gate, pit, shardrock)
SETS = {'marks': MARKS, 'powers': POWERS, 'loot': (coin, splinter, ore, flask, riftheart, lambda: key(85, 'guildkey', GOLD, (.95, .74, .40), 0), lambda: key(86, 'bridgekey', GUN_W, GOLD, 1), cell, gem, dust, door), 'story': STORY, 'foes': (shard, hound, lambda: bulk(2, 'husk'), sling, geode, wisp, shield, beetle, imp, spider, lambda: bulk(11, 'brute'), serpent, jelly, lambda: bulk(14, 'breachguard', horns=True, gate=True), lambda: geode(15), lambda: beetle(16), lambda: bulk(17, 'colossus', wires=True), smith, broker, *NEW38, *NEW127),
        'new38': NEW38, 'new127': NEW127,
        'forge': (hearth, smith), 'chests': (lambda: chest(40, 'herochest', 'hero'), lambda: chest(41, 'gearchest', 'gear'), lambda: chest(42, 'reschest', 'res'), dais),
        'gifts': (lambda: gift(44, 'gift', (.52, .13, .20), GOLD, False), lambda: gift(45, 'giftbig', (.36, .22, .62), (.95, .74, .36), True))}   # only for stills (chests.html)   # the Forge screen loads its own small file
for name, fns in SETS.items():
    if name not in ONLY if ONLY else name in ('marks', 'new38', 'new127'): continue
    blob, meta = bytearray(), []
    for fn in fns: fn(); close()
    open(os.path.join(OUT, name + '.bin'), 'wb').write(blob); json.dump({'foes': meta}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':')); print(name, len(blob))
