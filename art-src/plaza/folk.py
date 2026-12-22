"""Townsfolk for the Town's roads (v37): three hooded people with a walk cycle, as one sprite sheet.
Run: python3 folk.py <out.webp>     6 frames across; 8 headings down (turning left from facing right) for each of 3 people."""
import bpy, math, sys, os, tempfile
from mathutils import Vector
from PIL import Image, ImageFilter

OUT = sys.argv[1]; FR, HD, S = 6, 8, 96
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False; sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = S * 2; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.color_mode = 'RGBA'
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.30, .36, .55, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .45

def mat(c, glow=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .8
    if glow: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = glow
    return m
def lathe(prof, m, seg=14, parent=None, at=(0, 0, 0)):
    v, f = [], []
    for z, r in prof:
        for i in range(seg): a = i / seg * math.tau; v.append((r * math.cos(a), r * math.sin(a), z))
    n = len(prof)
    for j in range(n - 1):
        for i in range(seg): k = (i + 1) % seg; f.append((j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i))
    f += [tuple(range(seg))[::-1], tuple(range((n - 1) * seg, n * seg))]
    me = bpy.data.meshes.new('l'); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new('l', me); sc.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    o.location = at; o.parent = parent; return o
def box(sx, sy, sz, m, at, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at); o = bpy.context.object; o.scale = (sx, sy, sz); o.data.materials.append(m); o.parent = parent
    b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 2; return o

LEATHER, STEEL, GOLD, DARK, CYAN, VIOLET, WOOD = mat((.16, .08, .04)), mat((.22, .28, .38)), mat((.75, .48, .14)), mat((.02, .025, .05)), mat((.08, .75, 1), 1.3), mat((.5, .16, 1), 1.4), mat((.25, .13, .06))
root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
def person(cloak, trim, kind):
    """Faces +X. Returns the moving parts: legs, arms, body."""
    base = bpy.data.objects.new('p', None); sc.collection.objects.link(base); base.parent = root
    legs = []
    for s in (-1, 1):
        l = bpy.data.objects.new('leg', None); sc.collection.objects.link(l); l.parent = base; l.location = (0, s * .13, .62); legs.append(l)
        lathe([(-.52, .085), (-.2, .10), (0, .12)], DARK, 8, l); box(.30, .16, .13, LEATHER, (.05, 0, -.55), l)
    body = bpy.data.objects.new('body', None); sc.collection.objects.link(body); body.parent = base; c, t = mat(cloak), mat(trim)
    lathe([(.36, .37), (.40, .385), (.62, .33), (.95, .27), (1.16, .27), (1.28, .17)], c, 16, body); lathe([(.35, .375), (.42, .395), (.44, .38)], t, 16, body); lathe([(.80, .315), (.88, .305)], LEATHER, 16, body)
    lathe([(1.10, .31), (1.16, .33), (1.26, .20)], t, 16, body)                                   # the collar
    h = lathe([(1.22, .17), (1.34, .225), (1.50, .215), (1.64, .13), (1.74, .02)], c, 14, body); h.rotation_euler = (0, .06, 0)
    f = lathe([(-.12, .10), (0, .15), (.13, .08)], DARK, 10, body, (.13, 0, 1.43)); f.scale = (.75, 1, 1)
    for s in (-1, 1): box(.03, .045, .03, CYAN if kind != 1 else VIOLET, (.235, s * .06, 1.45), body)
    arms = []
    for s in (-1, 1):
        a = bpy.data.objects.new('arm', None); sc.collection.objects.link(a); a.parent = body; a.location = (0, s * .27, 1.13); arms.append(a)
        lathe([(-.48, .085), (-.40, .10), (0, .10)], c, 8, a); lathe([(-.56, .05), (-.47, .065)], LEATHER, 8, a)
    if kind == 0:      # the lamplighter: a staff with a cyan lamp
        lathe([(-.95, .028), (.85, .028)], WOOD, 6, arms[1], (.10, .02, -.42)); lathe([(.36, .02), (.40, .10), (.58, .10), (.64, .02)], CYAN, 8, arms[1], (.10, .02, 0)); lathe([(.62, .13), (.72, .02)], GOLD, 8, arms[1], (.10, .02, 0))
    elif kind == 1:    # the porter: a pack of violet ore
        box(.30, .42, .44, WOOD, (-.36, 0, 1.0), body); box(.32, .44, .05, GOLD, (-.36, 0, .92), body)
        for x, y, z in ((-.36, -.1, 1.27), (-.40, .1, 1.29), (-.28, .03, 1.31)): lathe([(-.10, .04), (0, .085), (.16, .01)], VIOLET, 5, body, (x, y, z))
    else:              # the watch: a spear and a round shield
        lathe([(-1.0, .026), (.95, .026)], WOOD, 6, arms[1], (.10, .02, -.42)); lathe([(.52, .02), (.58, .07), (.82, .005)], STEEL, 6, arms[1], (.10, .02, 0))
        s = lathe([(0, .26), (.04, .26), (.08, .10), (.10, .02)], STEEL, 16, arms[0], (.06, -.08, -.32)); s.rotation_euler = (math.pi / 2, 0, 0)
        g = lathe([(.03, .275), (.055, .275)], GOLD, 16, arms[0], (.06, -.08, -.32)); g.rotation_euler = (math.pi / 2, 0, 0)
    return base, body, legs, arms
people = [person((.10, .30, .42), (.75, .48, .14), 0), person((.42, .16, .10), (.62, .40, .16), 1), person((.20, .13, .42), (.45, .52, .62), 2)]

k = bpy.data.lights.new('k', 'SUN'); k.energy = 2.5; k.color = (1, .86, .66); ko = bpy.data.objects.new('k', k); sc.collection.objects.link(ko); ko.rotation_euler = (math.radians(42), math.radians(-28), 0)
r = bpy.data.lights.new('r', 'SUN'); r.energy = 1.1; r.color = (.35, .85, 1); ro = bpy.data.objects.new('r', r); sc.collection.objects.link(ro); ro.rotation_euler = (math.radians(-60), math.radians(30), 0)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.35; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
el = math.radians(38); look = Vector((0, 0, .86)); d = Vector((0, -math.cos(el), math.sin(el))); co.location = look + d * 10; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()

sheet = Image.new('RGBA', (FR * S, HD * len(people) * S)); tmp = os.path.join(tempfile.mkdtemp(), 'f.png'); sc.render.filepath = tmp
for n, (base, body, legs, arms) in enumerate(people):
    for q in people: 
        for o in [q[0], *q[0].children_recursive]: o.hide_render = q[0] is not base
    for hd in range(HD):
        root.rotation_euler = (0, 0, hd / HD * math.tau)
        for f in range(FR):
            a = f / FR * math.tau; s = math.sin(a)
            legs[0].rotation_euler = (0, s * .62, 0); legs[1].rotation_euler = (0, -s * .62, 0); body.location = (0, 0, abs(math.cos(a)) * .045); body.rotation_euler = (s * .05, .05, s * .07)
            arms[0].rotation_euler = (.12, -s * .5, 0); arms[1].rotation_euler = (-.12, s * (.14 if n != 1 else .5), 0)
            bpy.ops.render.render(write_still=True); im = Image.open(tmp).convert('RGBA')
            ink = Image.new('RGBA', im.size, (13, 16, 25, 0)); ink.putalpha(im.getchannel('A').filter(ImageFilter.MaxFilter(7))); ink.alpha_composite(im)   # the painting's ink line
            sheet.alpha_composite(ink.resize((S, S), Image.LANCZOS), (f * S, (n * HD + hd) * S))
sheet.save(OUT, quality=88, method=6)
