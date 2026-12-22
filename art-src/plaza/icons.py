"""The six dock icons, modelled and painted like the Town so the menu belongs to it. One row, one bake; icons.sh cuts it up.
Run: python3 icons.py <out dir>   (order: shop, heroes, rift, town, forge, temple)
Each stands in a cell 3.4 wide and leans back 20 degrees, so the Town's 38 degree camera sees its face."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT = sys.argv[1]; reset(); sc = bpy.context.scene; sc.render.fps = 30; sc.frame_start = 0; sc.frame_end = 1; rnd.seed(3)
S, G = [], []
STEEL, STEEL_D = (.37, .42, .53), (.29, .33, .43)
RED, CREAM, TEAL, GOLD = (.66, .20, .20), (.86, .78, .62), (.18, .45, .46), (.95, .70, .28)
SIZE = (.90, 1.08, .92, .88, .95, 1.10)
cell = lambda i, turn=-.45, z=0: T((i - 2.5) * 3.4, 0, z, rx=-.34) @ T(rz=turn, s=SIZE[i])
add = S.append
glow = lambda o: G.append(o)
def crystal(h, r, M): glow(revolve('c', [(0, -h * .1), (r * .8, 0), (r, h * .55), (r * .6, h * .8), (0, h)], (1, 1, 1), n=6, M=M, bevel=0, material='crystal'))

# shop: a striped awning over a counter with a coin
M = cell(0, -.38)
add(box('counter', 2.3, 1.0, .85, WOOD, M=M, bevel=.06, kind=.5)); add(box('top', 2.55, 1.25, .18, WOOD_D, M=M @ T(0, 0, .85), bevel=.05, kind=.5))
for x in (-1.1, 1.1): add(box('post', .2, .2, 2.0, WOOD_D, M=M @ T(x, .42, .9), bevel=.04, kind=.5))
for i in range(5):
    x = (i - 2) * .52; c = RED if i % 2 == 0 else CREAM
    add(box('aw', .52, 1.75, .13, c, M=M @ T(x, -.12, 2.32, rx=.52), bevel=.03)); add(revolve('sc', [(0, -.07), (.26, -.07), (.26, .07), (0, .07)], c, n=14, M=M @ T(x, -.93, 1.86, rx=math.pi / 2), bevel=.02))
add(box('ridge', 2.8, .22, .22, WOOD, M=M @ T(0, .66, 2.72), bevel=.05, kind=.5))
add(revolve('coin', [(0, -.08), (.44, -.08), (.5, 0), (.44, .08), (0, .08)], GOLD, n=22, M=M @ T(.15, -.62, 1.20, rx=math.pi / 2 - .1), bevel=.02)); add(box('coinm', .15, .05, .36, (.70, .44, .14), M=M @ T(.15, -.74, 1.03), bevel=.03))

# heroes: a great helm with a lit visor and a red crest
M = cell(1, -.42)
add(revolve('helm', [(.86, 0), (.94, .5), (.98, 1.25), (.90, 1.75), (.62, 2.12), (.25, 2.28), (0, 2.3)], STEEL, n=18, M=M, bevel=0, cap=False))
add(revolve('gorget', [(1.12, -.12), (1.12, .10), (.88, .24)], BRASS, n=18, M=M, bevel=.03, cap=False)); add(revolve('browb', [(.93, 1.42), (1.05, 1.45), (1.05, 1.62), (.90, 1.68)], BRASS, n=18, M=M, bevel=.02, cap=False))
for q in (-1, 1): glow(box('rn', .07, .05, .36, (1, 1, 1), M=M @ T(q * .42, -.80, 1.80, rx=-.62, ry=q * .3), bevel=0, material='tech'))
add(box('nose', .22, .20, 1.5, BRASS, M=M @ T(0, -.96, .22), bevel=.05))
for q in (-1, 1):
    glow(box('eye', .60, .10, .20, (1, 1, 1), M=M @ T(q * .42, -.93, 1.10, rz=q * .42), bevel=0, material='tech'))
    for j in range(3): add(box('vent', .08, .07, .26, (.10, .09, .13), M=M @ T(q * (.28 + j * .19), -.95 + j * .045 + .02, .34, rz=q * (.3 + j * .18)), bevel=0))
C = [(math.cos(a) * 1.02, math.sin(a) * 1.02) for a in [math.radians(d) for d in range(20, 161, 14)]]
for (y, z) in C: add(box('crest', .26, .42, .62, RED, M=M @ T(0, -y * .92, 1.30 + z * .98, rx=math.atan2(y, z)), bevel=.06, taper=1.2))

# rift: three crystals out of broken rock
M = cell(2, 0)
for a, r, s in ((.3, .95, .62), (1.5, .9, .5), (2.6, 1.0, .6), (3.7, .95, .55), (4.75, .9, .62), (5.6, 1.0, .5)): add(box('rock', s * 1.5, s * 1.3, s * 1.1, STONE_D, M=M @ T(r * math.cos(a), r * math.sin(a) * .8, -.12, rz=a * 1.7), taper=.62, rough=.10, bevel=.06, kind=1))
crystal(3.0, .62, M @ T(0, 0, .05, ry=.04)); crystal(1.9, .42, M @ T(.62, -.18, .05, ry=.48)); crystal(1.65, .40, M @ T(-.66, -.22, .05, ry=-.52))

# town: the Keep in short
M = cell(3, 0)
add(revolve('base', [(0, 0), (1.45, 0), (1.45, .28), (0, .28)], STONE_W, n=8, M=M @ T(rz=math.pi / 8), kind=1, bevel=.06))
add(box('body', 1.35, 1.2, 1.75, STONE, M=M @ T(0, 0, .28), bevel=.07, kind=1, taper=.94)); add(box('lip', 1.55, 1.4, .18, BRASS, M=M @ T(0, 0, 2.0), bevel=.04))
add(revolve('roof', [(1.08, 0), (.72, .55), (.30, 1.05), (0, 1.30)], (.30, .34, .46), n=4, M=M @ T(0, 0, 2.16, rz=math.pi / 4), bevel=.05)); add(revolve('fin', [(0, -.2), (.13, 0), (0, .3)], BRASS, n=8, M=M @ T(0, 0, 3.42), bevel=0))
for q in (-1, 1):
    add(box('tur', .58, .58, 1.55, STONE_D, M=M @ T(q * 1.02, -.32, .1), bevel=.05, kind=1)); add(revolve('troof', [(.50, 0), (.22, .55), (0, .92)], (.30, .34, .46), n=4, M=M @ T(q * 1.02, -.32, 1.65, rz=math.pi / 4), bevel=.04))
    glow(box('tw', .18, .06, .38, (1, 1, 1), M=M @ T(q * 1.02, -.62, .85), bevel=0, material='window'))
bm = bmesh.new(); bm.faces.new([bm.verts.new((x, 0, q)) for x, q in ogive(.36, 1.12, .55, 5)]); glow(finish(bm, 'door', (1, 1, 1), M=M @ T(0, -.63, .30), bevel=0, material='window'))
a, b = ogive(.36, 1.12, .55, 5), ogive(.48, 1.30, .55, 5)
add(tube('arch', [Vector((x, 0, q)) for x, q in b], .085, BRASS, n=6, M=M @ T(0, -.64, .28), bevel=0, side=Vector((0, 1, 0))))

# forge: an anvil with a hot bar, the hammer leaning on it
M = cell(4, -.30)
add(box('stump', 1.5, 1.1, .55, WOOD, M=M, bevel=.08, kind=.5)); add(box('foot', 1.35, .85, .30, STEEL_D, M=M @ T(0, 0, .55), taper=.75, bevel=.05)); add(box('waist', .72, .55, .50, STEEL_D, M=M @ T(0, 0, .82), bevel=.05))
for x in (-.28, .12, .52): glow(box('rn', .10, .04, .30, (1, 1, 1), M=M @ T(x, -.44, 1.40), bevel=0, material='tech'))
add(box('face', 1.75, .85, .55, STEEL, M=M @ T(.12, 0, 1.28), bevel=.07)); add(revolve('horn', [(.40, 0), (.34, .4), (.16, .85), (0, 1.05)], STEEL, n=10, M=M @ T(-.72, 0, 1.56, ry=-math.pi / 2), bevel=0))
glow(box('bar', 1.05, .30, .20, (1, 1, 1), M=M @ T(-.05, -.1, 1.84, rz=.15), bevel=.03, material='billet'))
H = M @ T(.62, -.25, 2.02, ry=.62, rz=.25)
add(tube('haft', [(0, 0, -.1), (0, 0, 1.55)], .095, WOOD, n=8, M=H, bevel=0, kind=.5)); add(box('hh', 1.05, .56, .56, STEEL_D, M=H @ T(0, 0, -.18), bevel=.08))
for q in (-.40, .40): add(box('hb', .13, .62, .62, BRASS, M=H @ T(q, 0, -.21), bevel=.03))

# temple: a banded chest, ajar, gold light under the lid
M = cell(5, -.42)
add(box('body', 2.3, 1.45, 1.05, TEAL, M=M, bevel=.07, kind=.5))
glow(box('gold', 2.05, 1.25, .22, (1, 1, 1), M=M @ T(0, 0, 1.02), bevel=0, material='window'))
L = M @ T(0, .72, 1.20, rx=-.30) @ T(0, -.72, 0); n = 7
for i in range(n):
    a0, a1 = math.pi * i / n, math.pi * (i + 1) / n; am = (a0 + a1) / 2; add(box('stave', 2.3, .40, .15, TEAL, M=L @ T(0, -.68 * math.cos(am), .62 * math.sin(am), rx=math.pi / 2 - am), bevel=.03, kind=.5))
for x in (-.92, .92):
    add(box('band', .26, 1.58, 1.10, BRASS, M=M @ T(x, 0, -.02), bevel=.04)); add(tube('bandl', [Vector((x, -.76 * math.cos(q), .72 * math.sin(q))) for q in (math.pi * j / 10 for j in range(11))], .12, BRASS, n=6, M=L, bevel=0, side=Vector((1, 0, 0))))
for q in (-1, 1): add(revolve('end', [(0, -.04), (.66, -.04), (.66, .04), (0, .04)], TEAL, n=20, M=L @ T(q * 1.08, 0, 0, ry=math.pi / 2), bevel=0, kind=.5))
add(box('rim', 2.42, 1.56, .14, BRASS, M=M @ T(0, 0, .95), bevel=.03)); add(revolve('lock', [(0, -.1), (.40, -.1), (.44, 0), (.40, .1), (0, .1)], BRASS, n=18, M=M @ T(0, -.80, .72, rx=math.pi / 2), bevel=.02))
glow(revolve('kh', [(0, -.02), (.15, -.02), (.15, .02), (0, .02)], (1, 1, 1), n=14, M=M @ T(0, -.93, .80, rx=math.pi / 2), bevel=0, material='tech')); glow(box('kh2', .13, .04, .28, (1, 1, 1), M=M @ T(0, -.93, .50), bevel=0, taper=.7, material='tech'))

join(S, 'plaza')
by = {}
for o in G: by.setdefault(o.data.materials[0].name, []).append(o)
for m, os_ in by.items(): join(os_, 'glow_' + m)
sc['mov'] = ['none']; sc['hang'] = []
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/icons.blend')
json.dump({'kind': 'bld', 'frames': 360, 'fps': 30, 'view': {'w': 20.4, 'h': 4.25, 'up': 3.3, 'disc': 20}, 'shade': .01,
           'lamps': [{'p': [2.4 * 1 + .85 * 1 + 1.6, -.6, 2.4], 'c': [1, .5, .16], 'w': .7}, {'p': [-1.7, -.8, 1.2], 'c': [.2, .75, .9], 'w': .8}]}, open(f'{OUT}/icons.json', 'w'))
