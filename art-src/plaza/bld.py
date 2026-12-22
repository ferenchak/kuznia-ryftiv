"""Town buildings that need no code of their own: the Temple of Keys, the Hall of Oaths and the Raid Gate, after their painted sprites.
Run: python3 bld.py <out dir> <vault|hall|gate>    writes <name>.blend and <name>.json; plaza3d.ts plays what the json says.
Each has one moment in the 12 s loop: the Temple's crown opens and its key turns, the Hall's bell rings, the Gate floods."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT, NAME = sys.argv[1:3]; reset(); sc = bpy.context.scene; sc.render.fps = 30; sc.frame_start = 0; sc.frame_end = 1; rnd.seed(11)
S, runes = runes_disc(); N0 = len(S); G = []; MOV = {}; HANG = []; F0 = .2
TEAL, SLATE, RED = (.20, .40, .41), (.25, .31, .37), (.56, .20, .19)
J = {'kind': 'bld', 'frames': 360, 'fps': 30, 'move': [], 'lamps': [], 'emit': []}
def move(n, t, **k): J['move'].append({'n': n, 't': t, **k})
def lamp(p, c, w, **k): J['lamps'].append({'p': p, 'c': c, 'w': w, **k})
def emit(p, k, r, **q): J['emit'].append({'p': p, 'k': k, 'r': r, **q})
def part(name, obs, at=None, hang=True):
    o = join(obs, name); MOV[name] = o
    if at: pivot(o, at)
    if hang: HANG.append(name)
    return o
WARM, CYAN, VIO = [1, .52, .18], [.25, .85, .9], [.55, .32, .95]


def temple():
    TURN = T(rz=.30); Z1 = F0 + 1.35; Z2 = Z1 + 2.05     # the whole chapel is turned towards the Keep at the end
    def lancet(M, hw, h, sp, mat='window', rim=STONE_W):  # a pointed window in a stone frame
        bm = bmesh.new(); bm.faces.new([bm.verts.new((x, 0, z)) for x, z in ogive(hw, h, sp, 5)]); G.append(finish(bm, 'lw', (1, 1, 1), M=M, bevel=0, material=mat))
        voussoirs(S, hw, h, sp, -.16, .08, .16, rim, M, 4, kind=1, bevel=.03, jitter=0); S.append(box('mull', .07, .08, h - .12, STONE_D, M=M @ T(0, -.03), bevel=0))
    def course(hw, z, h, n, col, w_=.6):                 # one ring of large blocks
        for q in range(4):
            for i in range(n):
                w = 2 * hw / n; S.append(box('st', w - .04, w_, h - .03, col if (i + q) % 3 else STONE_W, M=T(0, 0, z, rz=q * math.pi / 2) @ T(-hw + w * (i + .5), -hw + w_ / 2), kind=1, bevel=.06, rough=.02, jitter=.08))
    def spire(x, y, z, w, h, roof):                      # a corner buttress with its slate needle
        S.append(box('but', w, w, h, STONE, M=T(x, y, z), taper=.86, kind=1, bevel=.06, rough=.015)); S.append(box('bcp', w * 1.08, w * 1.08, .18, STONE_W, M=T(x, y, z + h), kind=1, bevel=.05))
        S.append(revolve('nd', [(w * .66, 0), (w * .30, roof * .45), (0, roof)], SLATE, n=4, M=T(x, y, z + h + .18, rz=math.pi / 4), bevel=.03)); S.append(revolve('fn', [(0, -.08), (.09, .05), (0, .32)], BRASS, n=6, M=T(x, y, z + h + .16 + roof), bevel=0))
    # the ground tier: two courses, a cornice, blind arches with teal light
    course(2.85, F0, .62, 5, STONE); course(2.72, F0 + .62, .55, 4, STONE_D); S.append(box('corn', 5.7, 5.7, .20, STONE_W, M=T(0, 0, Z1 - .20), kind=1, bevel=.06))
    for sx in (-1, 1):
        lancet(T(sx * 1.92, -2.88, F0 + .10), .30, 1.0, .55, 'tech')
        for y in (-1.2, .5): lancet(T(sx * 2.88, y, F0 + .10, rz=sx * math.pi / 2), .32, 1.0, .55, 'tech')
        for y in (-2.62, 2.62): spire(sx * 2.62, y, F0, .92, 2.10 if y < 0 else 2.5, 1.45)
    # the chapel: walls, tall lit lancets, a gable over the door
    course(1.95, Z1, .72, 3, STONE, .5); course(1.92, Z1 + .72, .66, 4, STONE_W, .5); course(1.90, Z1 + 1.38, .55, 3, STONE, .5); S.append(box('corn2', 4.05, 4.05, .18, STONE_W, M=T(0, 0, Z2 - .10), kind=1, bevel=.05))
    for sx in (-1, 1):
        for y in (-.85, .55): lancet(T(sx * 1.98, y, Z1 + .25, rz=sx * math.pi / 2), .32, 1.45, .85)
        lancet(T(sx * 1.38, -1.98, Z1 + .30), .20, 1.20, .75)
        for y in (-1.80, 1.80): spire(sx * 1.80, y, Z1, .62, 2.45, 1.25)
    # the stair climbs between two stringers with lanterns
    for i in range(7):
        z = .22 * (i + 1) - .19; S.append(box('step', 1.75, .36, max(.06, z), (.68, .56, .38) if i % 2 else STONE_W, M=T(0, -4.15 + i * .27, F0), bevel=.03, kind=1, jitter=.05))
    for sx in (-1, 1):
        for i in range(3): S.append(box('string', .44, .66, .40 + .46 * i, STONE if i % 2 else STONE_D, M=T(sx * 1.12, -4.00 + i * .62, F0), kind=1, bevel=.05))
        lantern(S, G, T(sx * 1.12, -4.00, F0 + .40), 'tech', 1.5); lantern(S, G, T(sx * 3.75, -2.7, F0), 'rune', 1.5)
    # the door: a gabled porch round a lit keyhole
    D = T(0, -2.42, Z1 - .02)
    for sx in (-1, 1): S.append(box('jamb', .40, .95, 1.75, STONE, M=D @ T(sx * .98, .40), kind=1, bevel=.05)); S.append(tube('rake', [D @ Vector((sx * 1.34, -.06, 1.72)), D @ Vector((0, -.06, 3.02))], .16, STONE_W, n=4, bevel=0, kind=1, flat=(1, 1.6)))
    bm = bmesh.new(); P = [(-1.18, 1.70), (1.18, 1.70), (0, 2.98)]; f_ = [bm.verts.new((x, -.02, z)) for x, z in P]; k_ = [bm.verts.new((x, .90, z)) for x, z in P]; bm.faces.new(f_); bm.faces.new(k_[::-1])
    for j in range(3): bm.faces.new((f_[j], k_[j], k_[(j + 1) % 3], f_[(j + 1) % 3]))
    S.append(finish(bm, 'gab', SLATE, M=D, bevel=.02, kind=.6)); S.append(revolve('gf', [(0, -.1), (.12, .06), (0, .42)], BRASS, n=6, M=D @ T(0, 0, 3.02), bevel=0))
    voussoirs(S, .78, 1.95, 1.05, -.10, .42, .26, STONE_W, D, 4, kind=1, bevel=.04); voussoirs(S, .70, 1.86, 1.02, -.05, .30, .09, BRASS, D, 7, bevel=0, jitter=0)
    bm = bmesh.new(); bm.faces.new([bm.verts.new((x, .10, z)) for x, z in ogive(.70, 1.86, 1.02, 7)]); S.append(finish(bm, 'leaf', (.36, .25, .15), M=D, bevel=0))
    kh = [(.32 * math.sin(a), 1.16 + .32 * math.cos(a)) for a in [math.radians(d) for d in range(-150, 151, 25)]]; pts = [(-.29, .22)] + kh + [(.29, .22)]
    bm = bmesh.new(); bm.faces.new([bm.verts.new((x, .04, z)) for x, z in pts]); G.append(finish(bm, 'kh', (1, 1, 1), M=D, bevel=0, material='window'))
    S.append(tube('khr', [Vector((x * 1.16, 0, .72 + (z - .72) * 1.12)) for x, z in pts], .055, BRASS, n=6, M=D, bevel=0, closed=True, side=Vector((0, 1, 0))))
    # the crown: a slate roof in two halves that part over a well of light, and the great key above it
    zt = Z2 + .08; S.append(box('neck', 2.5, 2.5, .34, STONE, M=T(0, 0, zt), kind=1, bevel=.06)); G.append(box('well', 1.7, 1.7, .05, (1, 1, 1), M=T(0, 0, zt + .34), bevel=0, material='window'))
    for i, sx in enumerate((-1, 1)):
        bm = bmesh.new(); lo = [(0, -1.32), (sx * 1.32, -1.32), (sx * 1.32, 1.32), (0, 1.32)]; hi = [(0, -.34), (sx * .34, -.34), (sx * .34, .34), (0, .34)]
        a = [bm.verts.new((x, y, 0)) for x, y in lo]; m_ = [bm.verts.new((x * .72, y * .72, .42)) for x, y in lo]; c = [bm.verts.new((x, y, 1.25)) for x, y in hi]
        fs = [a[::-1], c] + [q for u, v in ((a, m_), (m_, c)) for q in [(u[j], u[(j + 1) % 4], v[(j + 1) % 4], v[j]) for j in range(4)]]
        for q in fs: bm.faces.new(q)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        part('crown' + 'LR'[i], [finish(bm, 'cr', SLATE, M=T(0, 0, zt + .36), bevel=.03, kind=.5), box('ct', .40, .78, .16, BRASS, M=T(sx * .20, 0, zt + 1.58), bevel=.04), box('cs', .12, .12, .42, BRASS, M=T(sx * 1.24, -1.24, zt + .34), taper=.5, bevel=.02), box('cs', .12, .12, .42, BRASS, M=T(sx * 1.24, 1.24, zt + .34), taper=.5, bevel=.02)], hang=False)
        move('crown' + 'LR'[i], 'rise', d=[round(sx * math.cos(.30), 4), round(sx * math.sin(.30), 4), 0], a=.62, on=[150, 186, 262, 300])
    KZ = zt + 2.95; r = [Vector((.44 * math.cos(q), 0, .44 * math.sin(q))) for q in [2 * math.pi * i / 20 for i in range(20)]]
    K = [tube('bow', r, .135, BRASS, n=8, M=T(0, 0, .62), bevel=0, closed=True, side=Vector((0, 1, 0))), tube('shank', [(0, 0, .16), (0, 0, -.90)], .125, BRASS, n=8, bevel=0), box('b1', .50, .19, .19, BRASS, M=T(.27, 0, -.86), bevel=.03), box('b2', .36, .19, .19, BRASS, M=T(.22, 0, -.54), bevel=.03), revolve('col', [(0, -.1), (.23, -.07), (.23, .07), (0, .1)], BRASS, n=12, M=T(0, 0, .12), bevel=0)]
    k = part('key', K); k.location = (0, 0, KZ); k.scale = (1.5,) * 3; g = revolve('glow_keygem', [(0, -.28), (.22, 0), (0, .28)], (1, 1, 1), n=6, M=T(0, 0, .62), bevel=0, material='crystal'); g.parent = k
    move('key', 'swing', ax='z', a=.60, c=2); move('key', 'bob', ax='z', a=.10, c=3); move('key', 'rise', ax='z', a=-.45, on=[150, 192, 256, 306])   # it always shows its face
    J['beat'] = [168, 192, 250, 292]; J['view'] = {'w': 11.4, 'h': 11.4, 'up': 7.9, 'disc': 10}
    lamp([0, -3.4, Z1 + 1.1], WARM, .95, fl=.12, hit=.9); lamp([0, -.3, zt + 1.3], WARM, .15, hit=1.7); lamp([-1.9, -3.9, F0 + .7], CYAN, .7, fl=.05); lamp([3.7, -2.9, F0 + .7], VIO, .9, fl=.05)
    emit([0, 0, zt + .7], 'ember', 18, on=[168, 186, 250, 280]); emit([0, 0, KZ + .5], 'mote', 2)
    for o in S[N0:] + G + [MOV['crownL'], MOV['crownR']]: o.data.transform(TURN)
    for e in J['lamps'] + J['emit']: e['p'] = [round(v, 3) for v in TURN @ Vector(e['p'])]


def hall():
    A = T(0, .15, F0, rz=-.42); L, W, H = 5.0, 3.5, 1.95; hl, hw = L / 2, W / 2; RISE = 1.85     # long axis runs X; the door gable looks at -X... the turn brings it to the front left
    A = A @ T(rz=math.pi)                # gable with the door at +X -> front left
    A = T(0, .2, F0, rz=.52 - math.pi / 2)   # local +X points at the viewer's right-front, so the door gable (+X) faces the lane
    f = lambda x, y, z=0, **k: A @ T(x, y, z, **k)
    S.append(box('sill', L + .35, W + .35, .30, STONE_D, M=f(0, 0), kind=1, bevel=.06))
    for sy in (-1, 1):
        for i in range(9): S.append(box('fst', L / 9 - .02, .34, .55, STONE if i % 2 else STONE_W, M=f(-hl + L / 9 * (i + .5), sy * hw, .28), kind=1, bevel=.05, rough=.02))
        S.append(box('wall', L - .2, .20, H - .5, (.60, .52, .44), M=f(0, sy * (hw - .02), .80), bevel=.02, kind=.25))
        for x in (-hl, -hl / 3, hl / 3, hl): S.append(box('post', .30, .34, H + .30, WOOD, M=f(x, sy * hw, .26), bevel=.05, kind=.5))
        S.append(box('plate', L + .5, .32, .26, WOOD_D, M=f(0, sy * hw, H + .42), bevel=.05, kind=.5))
        for x in (-hl * .66, 0, hl * .66):
            Q = f(x, sy * (hw + .11), 1.0) @ T(rz=0 if sy < 0 else math.pi); bm = bmesh.new(); bm.faces.new([bm.verts.new((a, 0, b)) for a, b in ogive(.27, .86, .55, 4)]); G.append(finish(bm, 'w', (1, 1, 1), M=Q, bevel=0, material='window'))
            voussoirs(S, .27, .86, .55, -.08, .06, .10, WOOD_D, Q, 3, bevel=.02, jitter=0); S.append(box('mu', .05, .06, .84, WOOD_D, M=Q @ T(0, -.02), bevel=0))
    for sx in (-1, 1):                   # gables: plaster, timber frame
        z0 = .55; bm = bmesh.new(); P = [(-hw, z0), (hw, z0), (hw, H + .5), (0, H + .5 + RISE), (-hw, H + .5)]
        a = [bm.verts.new((sx * (hl - .10), y, z)) for y, z in P]; b = [bm.verts.new((sx * (hl + .06), y, z)) for y, z in P]; bm.faces.new(a); bm.faces.new(b[::-1])
        for j in range(5): bm.faces.new((a[j], a[(j + 1) % 5], b[(j + 1) % 5], b[j]))
        S.append(finish(bm, 'gable', (.60, .52, .44), M=A, bevel=0, kind=.25))
        X = sx * (hl + .12); S.append(box('tie', .24, W + .4, .28, WOOD, M=f(X, 0, H + .42), bevel=.05, kind=.5)); S.append(box('king', .22, .26, RISE - .2, WOOD, M=f(X, 0, H + .6), bevel=.04, kind=.5))
        for q in (-1, 1): S.append(tube('brace', [A @ Vector((X, q * hw * .78, H + .62)), A @ Vector((X, q * .12, H + 1.55))], .11, WOOD, n=4, bevel=0, kind=.5))
    # the roof: courses of slate on both slopes, bargeboards, a ridge
    ang = math.atan2(RISE, hw); sl = math.hypot(RISE, hw) + .40
    for sy in (-1, 1):
        S.append(box('under', L + 1.0, sl, .10, WOOD_D, M=f(0, sy * sl / 2 * math.cos(ang), H + .64 + RISE - sl / 2 * math.sin(ang), rx=-sy * ang), bevel=0, kind=.5))
        for c in range(6):
            n = 8; w = (L + 1.1) / n; t = (c + .5) / 6
            for i in range(n):
                d = t * sl; y = sy * d * math.cos(ang); z = H + .72 + RISE - d * math.sin(ang)
                S.append(box('sl', w - .025, sl / 6 + .10, .13, SLATE if rnd.random() > .3 else (.30, .37, .42), M=f(-(L + 1.1) / 2 + w * (i + .5) + (.12 if c % 2 else 0) * (0 if i in (0, n - 1) else 1), y, z, rx=-sy * ang) @ T(0, 0, .02 * (5 - c)), bevel=.03, rough=.015, jitter=.10, kind=.25))
        for sx in (-1, 1):
            S.append(tube('barge', [A @ Vector((sx * (hl + .62), sy * (hw + .30), H + .42)), A @ Vector((sx * (hl + .62), -sy * .22, H + .98 + RISE))], .17, WOOD, n=4, bevel=0, kind=.5, flat=(1, 1.25)))
    S.append(box('ridge', L + 1.5, .34, .26, WOOD_D, M=f(0, 0, H + .74 + RISE), bevel=.06, kind=.5))
    # the door, its step and crossed swords on a shield over it
    D = f(hl + .12, 0, .30) @ T(rz=math.pi / 2); bm = bmesh.new(); bm.faces.new([bm.verts.new((a, -.04, b)) for a, b in ogive(.62, 1.72, 1.0, 6)]); G.append(finish(bm, 'door', (1, 1, 1), M=D, bevel=0, material='window'))
    voussoirs(S, .62, 1.72, 1.0, -.22, .10, .24, STONE_W, D, 4, kind=1, bevel=.04)
    for q in (0, 1): S.append(box('step', 1.9 - q * .4, .5, .30 - q * .12 + .02, STONE, M=D @ T(0, -.52 + q * .25, -.30), kind=1, bevel=.05))
    Q = D @ T(0, -.18, 2.66)
    S.append(revolve('shield', [(0, -.05), (.40, -.05), (.44, 0), (.30, .07), (0, .12)], RED, n=20, M=Q @ T(rx=math.pi / 2), bevel=0)); S.append(revolve('srim', [(.38, -.07), (.48, -.07), (.48, .05), (.38, .05)], BRASS, n=20, M=Q @ T(rx=math.pi / 2), bevel=.01, cap=False))
    for q in (-1, 1): S.append(box('blade', .10, .05, 1.25, (.62, .64, .70), M=Q @ T(0, -.12 - .02 * q, 0, ry=q * .72) @ T(0, 0, -.45), taper=.6, bevel=.01)); S.append(box('hilt', .36, .08, .08, BRASS, M=Q @ T(0, -.12 - .02 * q, 0, ry=q * .72) @ T(0, 0, -.45), bevel=.01))
    for i, q in enumerate((-1, 1)):
        B = D @ T(q * 1.24, -.20, 2.02); S.append(tube('pole', [B @ Vector((-.38, -.05, .04)), B @ Vector((.38, -.05, .04))], .045, BRASS, n=6, bevel=0)); cloth(f'flag{i}', B, .60, 1.35, RED); MOV[f'flag{i}'] = 1; HANG.append(f'flag{i}'); move(f'flag{i}', 'cloth', a=.8, c=4, p=i * 1.3)
    # a bell on the ridge: it calls the heroes in the building's one moment
    C = f(hl * .30, 0, H + .92 + RISE)
    for q in (-1, 1): S.append(box('bp', .16, .16, 1.0, WOOD, M=C @ T(0, q * .42), bevel=.03, kind=.5))
    S.append(revolve('bc', [(.78, 0), (.42, .34), (0, .72)], SLATE, n=4, M=C @ T(0, 0, .98, rz=math.pi / 4), bevel=.04)); S.append(revolve('bf', [(0, -.1), (.08, 0), (0, .22)], BRASS, n=6, M=C @ T(0, 0, 1.72), bevel=0))
    bell = part('bell', [revolve('bell', [(.38, -.66), (.30, -.54), (.23, -.22), (.14, -.06), (0, 0)], BRASS, n=16, bevel=0)])
    clap = part('clap', [revolve('clap', [(0, -.80), (.09, -.71), (0, -.62)], IRON, n=8, bevel=0)]); clap.parent = bell   # a child keeps the bell's own origin at the point it hangs from
    bell.location = (C @ Vector((0, 0, .92))); bell.rotation_euler = (0, 0, C.to_euler().z)
    move('bell', 'swing', ax='x', a=.62, c=9, on=[196, 214, 262, 330]); J['beat'] = [204, 222, 262, 312]
    # the oath: two blades of light crossed over the roof while the bell rings, and its runes along the ridge
    sg = part('sigil', [revolve('sgc', [(0, -.10), (.13, 0), (0, .10)], BRASS, n=8, bevel=0)]); sg.location = (.2, -.9, F0 + H + RISE + 2.35); gl = []
    for q in (-1, 1): Z = T(0, -.05 * q, 0, ry=q * .70); gl += [box('sb', .20, .07, 1.55, (1, 1, 1), M=Z @ T(0, 0, -.45), taper=.35, bevel=0, material='crystal'), box('sh', .62, .09, .13, (1, 1, 1), M=Z @ T(0, 0, -.52), bevel=0, material='crystal'), box('sp', .13, .08, .40, (1, 1, 1), M=Z @ T(0, 0, -.92), bevel=0, material='crystal')]
    gl.append(tube('sr', [Vector((1.18 * math.cos(q), 0, 1.18 * math.sin(q))) for q in (2 * math.pi * i / 32 for i in range(32))], .055, (1, 1, 1), n=5, bevel=0, closed=True, side=Vector((0, 1, 0)), material='crystal'))
    gs = join(gl, 'glow_sigil'); gs.parent = sg; move('sigil', 'grow', a=1, on=[204, 226, 290, 322]); move('sigil', 'bob', ax='z', a=.07, c=4)
    for sy in (-1, 1):
        for i in range(6): G.append(box('rr', .30 if i % 2 else .14, .05, .13, (1, 1, 1), M=f(-hl + .35 + i * (L - .7) / 5, sy * .185, H + .80 + RISE), bevel=0, material='tech'))
    # chimney
    c = f(-hl * .45, .55, H + 1.0); S.append(box('chim', .62, .62, 2.35, STONE, M=c, kind=1, bevel=.05, rough=.02)); S.append(box('chc', .80, .80, .22, STONE_W, M=c @ T(0, 0, 2.3), kind=1, bevel=.05)); p = c @ Vector((0, 0, 2.6)); emit([round(v, 2) for v in p], 'smoke', 2.2)
    # the yard: a straw dummy that turns when it is struck, a rack of weapons
    P = T(3.55, -1.9, F0); S.append(box('dbase', .7, .7, .16, WOOD_D, M=P, bevel=.04, kind=.5)); S.append(tube('dpost', [P @ Vector((0, 0, .1)), P @ Vector((0, 0, .85))], .09, WOOD, n=6, bevel=0, kind=.5))
    straw = (.74, .58, .32)
    d = part('dummy', [revolve('tor', [(.20, .0), (.34, .20), (.36, .55), (.22, .82), (0, .86)], straw, n=10, bevel=0, kind=.5), revolve('head', [(0, .80), (.20, .92), (.21, 1.12), (0, 1.30)], straw, n=10, bevel=0, kind=.5), box('arms', 1.45, .16, .16, WOOD, M=T(0, 0, .58), bevel=.03, kind=.5), revolve('tar', [(0, -.04), (.30, -.04), (.30, .04), (0, .04)], RED, n=16, M=T(.62, -.12, .64, rx=math.pi / 2), bevel=.01), revolve('belt', [(.35, .22), (.385, .24), (.385, .34), (.36, .36)], LEATHER, n=10, bevel=0, cap=False)])
    d.location = P @ Vector((0, 0, .72)); move('dummy', 'spin', ax='z', a=6.2832, on=[40, 118, 400, 401]); move('dummy', 'swing', ax='y', a=.05, c=6)
    R = T(-3.4, -2.25, F0, rz=.5)
    for q in (-.55, .55): S.append(box('rp', .13, .13, 1.0, WOOD_D, M=R @ T(q, 0), bevel=.03, kind=.5))
    S.append(box('rb', 1.35, .12, .12, WOOD, M=R @ T(0, 0, .80), bevel=.02, kind=.5))
    for i, x in enumerate((-.34, 0, .34)): S.append(box('rs', .09, .05, 1.25, (.62, .64, .70), M=R @ T(x, -.14, .05, rx=-.10), taper=.7, bevel=.01)); S.append(box('rh', .28, .07, .07, BRASS, M=R @ T(x, -.18, .35), bevel=.01))
    lantern(S, G, T(1.55, -3.6, F0), 'rune', 1.5); lantern(S, G, T(-1.9, -3.5, F0), 'tech', 1.5)
    dp = D @ Vector((0, -1.0, .9)); lamp([round(v, 2) for v in dp], WARM, 1.15, fl=.15, hit=.7); lamp([1.55, -3.9, F0 + .5], VIO, .7, fl=.05); lamp([-1.9, -3.8, F0 + .5], CYAN, .7, fl=.05); lamp([.2, -1.6, F0 + H + RISE + 1.5], CYAN, .10, hit=1.7)   # four lamps at most; emit([.2, -.9, F0 + H + RISE + 2.3], 'mote', 14, on=[210, 226, 280, 310])
    J['view'] = {'w': 11.4, 'h': 11.4, 'up': 7.9, 'disc': 10}


def gate():
    PX, TH_, OW, OH = 2.55, 2.05, 1.95, 4.35
    for i, sx in enumerate((-1, 1)):
        S.append(box('pb', 1.75, 1.75, .50, STONE, M=T(sx * PX, 0, F0), kind=1, bevel=.08)); z = F0 + .5
        for c, (w, h) in enumerate(((1.46, .62), (1.38, .60), (1.32, .60))):
            for q in (-1, 1): S.append(box('pc', w / 2 - .015, w, h - .02, (.55, .47, .37) if (c + (q > 0)) % 2 else (.60, .52, .40), M=T(sx * PX + q * w / 4, 0, z), kind=1, bevel=.06, rough=.02))
            z += h
        S.append(box('pcap', 1.72, 1.72, .34, STONE_W, M=T(sx * PX, 0, z), kind=1, bevel=.07)); S.append(box('pbr', 1.56, 1.56, .10, BRASS, M=T(sx * PX, 0, z + .34), bevel=.03))
        Q = T(sx * PX, -.735, F0 + .82); bm = bmesh.new(); bm.faces.new([bm.verts.new((a, 0, b)) for a, b in ogive(.20, .92, .55, 4)]); G.append(finish(bm, 'w', (1, 1, 1), M=Q, bevel=0, material='window')); voussoirs(S, .20, .92, .55, -.07, .05, .10, BRASS, Q, 3, bevel=.01, jitter=0)
        # a brazier in front, a banner behind
        bz = T(sx * 3.30, -2.15, F0)
        for a in range(3): S.append(tube('leg', [bz @ Vector((.36 * math.cos(a * 2.094), .36 * math.sin(a * 2.094), 0)), bz @ Vector((.10 * math.cos(a * 2.094), .10 * math.sin(a * 2.094), .75))], .05, IRON, n=5, bevel=0))
        S.append(revolve('bowl', [(.12, .70), (.36, .84), (.46, 1.06), (.38, 1.06), (.10, .90)], IRON, n=12, M=bz, bevel=0, cap=False)); G.append(revolve('fire', [(.36, 1.0), (.22, 1.22), (0, 1.55)], (1, 1, 1), n=8, M=bz, bevel=0, material='coal')); emit([sx * 3.30, -2.15, F0 + 1.35], 'ember', 3)
        pole = T(sx * 3.75, .55, F0); S.append(tube('mast', [pole @ Vector((0, 0, 0)), pole @ Vector((0, 0, 5.1))], .085, WOOD_D, n=6, bevel=0, kind=.5)); S.append(revolve('tip', [(0, -.1), (.13, .05), (0, .42)], BRASS, n=6, M=pole @ T(0, 0, 5.1), bevel=0)); S.append(tube('yard', [pole @ Vector((-.55, -.06, 4.75)), pole @ Vector((.55, -.06, 4.75))], .05, BRASS, n=6, bevel=0))
        cloth(f'flag{i}', pole @ T(0, -.32, 4.70), .95, 2.35, (.17, .42, .42), wave=.15); MOV[f'flag{i}'] = 1; HANG.append(f'flag{i}'); move(f'flag{i}', 'cloth', a=.9, c=4, p=i * 1.7)
    zs = F0 + .5 + 1.82 + .44; A = T(0, 0, zs); n = 9; r0, r1 = 1.92, 2.82
    for i in range(n):
        if i == n // 2: continue
        a0, a1 = math.pi * i / n + .012, math.pi * (i + 1) / n - .012; S.append(wedge('vs', r0, r1 + (.08 if i % 2 else 0), a0, a1, -.62, .62, (.60, .52, .40) if i % 2 else (.53, .46, .38), n=2, M=A @ T(rx=math.pi / 2), kind=1, bevel=.07, rough=.02))
    S.append(tube('inner', [A @ Vector((1.90 * math.cos(q), -.30, 1.90 * math.sin(q))) for q in (math.pi * j / 20 for j in range(21))], .07, BRASS, n=6, bevel=0, side=Vector((0, 1, 0))))
    for j in range(7): q = math.pi * (j + 1) / 8; G.append(box('ru', .09, .03, .34, (1, 1, 1), M=A @ T(2.36 * math.cos(q), -.655, 2.36 * math.sin(q), ry=math.pi / 2 - q) @ T(0, 0, -.17), bevel=0, material='tech'))
    # the portal's skin, in its own frame so the whirl turns round the arch's middle
    pts = [(-1.88, -2.55)] + [(-1.88 * math.cos(q), 1.88 * math.sin(q)) for q in (math.pi * j / 24 for j in range(25))] + [(1.88, -2.55)]
    bm = bmesh.new(); bm.faces.new([bm.verts.new((x, 0, z)) for x, z in pts]); p = finish(bm, 'glow_portal', (1, 1, 1), bevel=0, material='portal'); p.location = (0, .05, zs - .35); p.data.transform(Matrix.Translation((0, 0, .35)))
    for q in range(3): S.append(box('gst', 3.5 - q * .5, .55, .16 + .12 * q, STONE_W if q % 2 else STONE, M=T(0, -1.55 + q * .50, F0), kind=1, bevel=.05))
    k = part('keystone', [revolve('ks', [(0, -.72), (.52, -.05), (.44, .42), (0, .78)], BRASS, n=4, M=T(rz=math.pi / 4, s=(1.15, .95, 1)), bevel=.06), box('kf', .30, .10, .34, (.90, .72, .40), M=T(0, -.42, -.10, rx=.2), bevel=.03)], hang=False); k.location = (0, 0, zs + 2.52)
    g = revolve('glow_ksg', [(0, -.22), (.15, 0), (0, .22)], (1, 1, 1), n=6, M=T(0, -.50, .06), bevel=0, material='crystal'); g.parent = k
    move('keystone', 'rise', ax='z', a=.42, on=[176, 214, 268, 318]); move('keystone', 'spin', ax='z', a=6.2832, on=[180, 262, 400, 401]); J['beat'] = [196, 226, 264, 316]
    lamp([0, -1.7, F0 + 2.3], CYAN, .85, fl=.08, hit=1.3); lamp([-3.3, -2.3, F0 + 1.6], WARM, 1.0, fl=.3); lamp([3.3, -2.3, F0 + 1.6], WARM, 1.0, fl=.3); lamp([0, 1.6, F0 + 2.2], VIO, .8, hit=.8)
    emit([0, -.5, zs - .4], 'mote', 3); emit([0, -.7, zs], 'mote', 22, on=[200, 222, 262, 292]); J['view'] = {'w': 11.4, 'h': 11.4, 'up': 7.9, 'disc': 10}


{'vault': temple, 'hall': hall, 'gate': gate}[NAME]()
join(S, 'plaza'); by = {}
for o in G: by.setdefault(o.data.materials[0].name, []).append(o)
for m, os_ in by.items(): join(os_, 'glow_' + m)
sc['mov'] = list(MOV); sc['hang'] = HANG or ['none']
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{NAME}.blend'); json.dump(J, open(f'{OUT}/{NAME}.json', 'w'))
print(NAME, 'tris', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sc.objects if o.type == 'MESH'))
