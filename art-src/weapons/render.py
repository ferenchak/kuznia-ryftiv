# Contact sheet of the built weapons: 4 views each (Eevee), assembled with PIL.
#   python3 art-src/weapons/render.py <outdir> [names...]   (reads /tmp/weapons-raw/<name>.glb written by build.py)
import os, sys, math
import bpy
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw

RAW = '/tmp/weapons-raw'
G2B = Matrix.Rotation(math.radians(90), 4, 'X')
VIEWS = [('side', (1, 0.12, 0.05)), ('3/4 front', (0.75, 0.55, 0.65)), ('run cam 55', (0.25, 1.45, -1.0)), ('3/4 back', (-0.8, 0.45, -0.7))]
SZ = 420


def render(name, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(RAW, name + '.glb'))
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x = sc.render.resolution_y = SZ
    sc.render.film_transparent = False
    try:
        sc.eevee.taa_render_samples = 12
    except Exception:
        pass
    w = bpy.data.worlds.new('w'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.09, 0.1, 0.12, 1); bg.inputs[1].default_value = 1.0
    for nm, rot, en, col in (('key', (50, -10, -40), 4.0, (1, 0.85, 0.7)), ('rim', (-60, 0, 150), 3.0, (0.4, 0.95, 1.0)), ('fill', (70, 0, 60), 1.2, (0.8, 0.85, 1))):
        L = bpy.data.lights.new(nm, 'SUN'); L.energy = en; L.color = col
        o = bpy.data.objects.new(nm, L); o.rotation_euler = [math.radians(a) for a in rot]; sc.collection.objects.link(o)
    pts = [o.matrix_world @ Vector(c) for o in sc.objects if o.type == 'MESH' for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    ctr = (lo + hi) / 2; rad = (hi - lo).length / 2
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 50
    tiles = []
    for label, d in VIEWS:
        dv = (G2B @ Vector(d)).normalized()
        dist = rad / math.sin(math.atan(18 / 50)) * 0.82
        cam.location = ctr + dv * dist
        cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
        f = f'/tmp/weapons-raw/_r_{name}_{len(tiles)}.png'
        sc.render.filepath = f
        bpy.ops.render.render(write_still=True)
        im = Image.open(f).convert('RGB'); ImageDraw.Draw(im).text((6, 4), f'{name} - {label}', fill=(230, 230, 230)); tiles.append(im)
    return tiles


if __name__ == '__main__':
    out = sys.argv[1]
    names = sys.argv[2:] or ['rifle', 'pistol', 'hammer', 'blade', 'shield', 'staff', 'injector', 'bow']
    os.makedirs(out, exist_ok=True)
    rows = [render(n, out) for n in names]
    sheet = Image.new('RGB', (SZ * 4, SZ * len(rows)), (20, 20, 24))
    for j, row in enumerate(rows):
        for i, im in enumerate(row):
            sheet.paste(im, (i * SZ, j * SZ))
    sheet.save(os.path.join(out, 'contact-' + '-'.join(names if len(names) < 3 else ['all']) + '.png'))
    print('ok', out)
