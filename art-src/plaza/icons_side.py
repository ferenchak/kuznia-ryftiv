"""The Town's side shortcuts, in the dock icons' hand (icons.py). Run: python3 icons_side.py <out dir>
Order: gifts, upgrades, build, story, neighbours"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT = sys.argv[1]; reset(); sc = bpy.context.scene; sc.render.fps = 30; sc.frame_start = 0; sc.frame_end = 1; rnd.seed(5)
S, G = [], []; add, glow = S.append, G.append
RED, TEAL, GOLD, PAGE = (.66, .20, .20), (.18, .45, .46), (.95, .70, .28), (.88, .80, .64)
SIZE = (1.12, 1.0, .98, 1.12, 1.0)
cell = lambda i, turn=-.45, z=0: T((i - 2) * 3.4, 0, z, rx=-.34) @ T(rz=turn, s=SIZE[i])

# gifts: a box with a brass ribbon
M = cell(0, -.5)
add(box('b', 1.9, 1.9, 1.25, RED, M=M, bevel=.07)); add(box('lid', 2.15, 2.15, .48, (.74, .26, .24), M=M @ T(0, 0, 1.25), bevel=.07))
add(box('r1', .42, 1.98, 1.30, GOLD, M=M @ T(0, 0, -.02), bevel=.03)); add(box('r2', 1.98, .42, 1.30, GOLD, M=M @ T(0, 0, -.02), bevel=.03)); add(box('r3', .44, 2.24, .54, GOLD, M=M @ T(0, 0, 1.24), bevel=.03)); add(box('r4', 2.24, .44, .54, GOLD, M=M @ T(0, 0, 1.24), bevel=.03))
for q in (-1, 1): add(tube('bow', [Vector((q * x, 0, z)) for x, z in ((.05, 0), (.45, .52), (.92, .60), (.98, .22), (.55, .02))], [.12, .17, .19, .17, .12], GOLD, n=8, M=M @ T(0, 0, 1.80), bevel=0, closed=True, side=Vector((0, 1, 0)), flat=(1.7, .8)))
add(revolve('kn', [(0, -.05), (.24, .05), (.24, .28), (0, .38)], GOLD, n=10, M=M @ T(0, 0, 1.76), bevel=.02))

# upgrades: a brass arrow rising from a stone foot, a lit chevron on it
M = cell(1, -.28)
add(box('foot', 1.9, 1.2, .42, STONE, M=M, bevel=.07, kind=1)); add(box('foot2', 1.4, .95, .24, STONE_W, M=M @ T(0, 0, .42), bevel=.06, kind=1))
def slab(pts, d, col, M, material='atlas', bevel=.07):
    bm = bmesh.new(); a = [bm.verts.new((x, -d / 2, z)) for x, z in pts]; b = [bm.verts.new((x, d / 2, z)) for x, z in pts]; bm.faces.new(a); bm.faces.new(b[::-1]); n = len(pts)
    for j in range(n): bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    return finish(bm, 'slab', col, M=M, bevel=bevel, material=material)
add(slab([(-.42, .6), (.42, .6), (.42, 1.62), (1.12, 1.62), (0, 3.05), (-1.12, 1.62), (-.42, 1.62)], .62, GOLD, M))
for z in (.85, 1.42, 1.99): glow(slab([(-.27, z), (0, z + .30), (.27, z), (.27, z + .17), (0, z + .47), (-.27, z + .17)], .70, (1, 1, 1), M, 'tech', 0))

# build: a mallet over dressed stone
M = cell(2, -.42)
for x, z, w, c in ((-.62, 0, 1.18, STONE), (.62, 0, 1.18, STONE_W), (0, .62, 1.18, (.60, .52, .40))): add(box('blk', w, 1.15, .58, c, M=M @ T(x, 0, z), bevel=.07, kind=1, rough=.02))
H = M @ T(-.62, -.30, 1.30, ry=.72); add(tube('haft', [(0, 0, 0), (0, 0, 1.75)], .115, WOOD, n=8, M=H, bevel=0, kind=.5)); add(box('mh', 1.35, .72, .72, (.58, .39, .23), M=H @ T(0, 0, 1.45), bevel=.09, kind=.5))
for q in (-.48, .48): add(box('mb', .16, .79, .79, BRASS, M=H @ T(q, 0, 1.415), bevel=.03))

# story: an open book, a red ribbon, runes that glow on the page
M = cell(3, 0) @ T(0, 0, .25, rx=.55)
for q in (-1, 1):
    add(slab([(0, -.02), (q * 1.42, .16), (q * 1.42, .02), (0, -.18)], 2.05, (.35, .20, .42), M @ T(0, 0, .10), bevel=.02))
    for k in range(3): add(slab([(0, .02 + k * .09), (q * .45, .22 + k * .09), (q * .95, .24 + k * .08), (q * 1.30, .14 + k * .05), (q * 1.30, .06 + k * .05), (0, -.06 + k * .09)], 1.85, PAGE, M @ T(0, 0, .12), bevel=0))
    for r, w in enumerate((.72, .60, .72, .42)): glow(box('ln', w, .10, .02, (1, 1, 1), M=M @ T(q * .72, .55 - r * .36, .545, ry=q * .10), bevel=0, material='rune'))
add(box('rib', .22, 2.45, .04, RED, M=M @ T(.12, -.25, .43), bevel=.01))

# neighbours: two islets of the broken land and the bridge of light between them
M = cell(4, 0) @ T(-.22, 0, .1, s=.92)
for x, z, s, t in ((-.52, 1.25, 1.42, 0), (1.12, .42, .86, 1)):
    I = M @ T(x, 0, z, s=s); add(revolve('rock', [(0, -1.05), (.28, -.70), (.62, -.32), (.86, -.05), (.80, .06), (0, .08)], STONE_D, n=9, M=I @ T(rz=x), bevel=.05, kind=1, jitter=.1)); add(revolve('top', [(0, .06), (.80, .06), (.74, .15), (0, .17)], (.58, .40, .24), n=9, M=I @ T(rz=x), bevel=0))
    if t == 0: add(box('t', .46, .46, .62, STONE_W, M=I @ T(-.1, .05, .14), bevel=.04, kind=1)); add(revolve('tr', [(.46, 0), (0, .62)], (.30, .34, .46), n=4, M=I @ T(-.1, .05, .76, rz=math.pi / 4), bevel=.03)); glow(box('w', .15, .04, .24, (1, 1, 1), M=I @ T(-.1, -.19, .28), bevel=0, material='window'))
    else: add(box('t', .62, .46, .36, WOOD, M=I @ T(.1, .05, .14), bevel=.04, kind=.5)); add(slab([(-.45, 0), (.45, 0), (0, .46)], .62, RED, I @ T(.1, .05, .50), bevel=.03)); glow(box('w', .15, .04, .20, (1, 1, 1), M=I @ T(.1, -.19, .20), bevel=0, material='window'))
glow(tube('br', [M @ Vector(p) for p in ((.10, -.75, 1.46), (.45, -.80, 1.42), (.72, -.72, 1.05), (.86, -.50, .60))], .13, (1, 1, 1), n=6, bevel=0, material='tech'))

join(S, 'plaza'); by = {}
for o in G: by.setdefault(o.data.materials[0].name, []).append(o)
for m, os_ in by.items(): join(os_, 'glow_' + m)
sc['mov'] = ['none']; sc['hang'] = []
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/icons_side.blend')
json.dump({'kind': 'bld', 'frames': 360, 'fps': 30, 'view': {'w': 17, 'h': 4.25, 'up': 3.3, 'disc': 17}, 'shade': .01, 'lamps': [{'p': [6.9, -.9, 1.2], 'c': [.2, .75, .9], 'w': .5}]}, open(f'{OUT}/icons_side.json', 'w'))
