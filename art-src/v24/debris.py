# v24 Neighbours: broken pieces of the old world drifting in the astral (Blender, bpy 5.3).
# Low-poly rock chunks, flat shaded, some with a mossy top and cyan crystal veins; rendered one by one as transparent PNGs.
import bpy, bmesh, math, random, sys
from mathutils import Vector, noise
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/nb/debris'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = False  # the cloud box has no GPU/EGL
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 384
sc.view_settings.view_transform = 'Standard'
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.16, 0.12, 0.26, 1); world.node_tree.nodes['Background'].inputs[1].default_value = 0.9

def mat(name, col, emit=None, strength=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = 0.9
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = strength
    return m
ROCK = mat('rock', (0.24, 0.19, 0.30)); ROCK2 = mat('rock2', (0.34, 0.28, 0.40)); MOSS = mat('moss', (0.26, 0.42, 0.12))
CRYS = mat('crys', (0.2, 0.9, 1.0), (0.25, 0.9, 1.0), 6); VIO = mat('vio', (0.6, 0.35, 1.0), (0.6, 0.35, 1.0), 5)

def chunk(seed, moss, crystals, h=1.6):
    random.seed(seed)
    bpy.ops.mesh.primitive_cone_add(vertices=random.choice([6, 7, 8]), radius1=1.0, radius2=0.0, depth=h, location=(0, 0, -h / 2))
    o = bpy.context.object
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    for v in bm.verts:
        if v.co.z > -0.01: v.co.x *= 1 + random.uniform(-0.25, 0.2); v.co.y *= 1 + random.uniform(-0.25, 0.2); v.co.z += random.uniform(-0.05, 0.1)
        else: v.co += Vector((random.uniform(-.18, .18), random.uniform(-.18, .18), random.uniform(-.2, .2)))
    bm.to_mesh(o.data); bm.free()
    o.data.materials.append(ROCK); o.data.materials.append(ROCK2)
    for p in o.data.polygons: p.material_index = 1 if random.random() < 0.35 else 0; p.use_smooth = False
    parts = [o]
    if moss:
        bpy.ops.mesh.primitive_cylinder_add(vertices=o.data.polygons and 10, radius=0.92, depth=0.12, location=(0, 0, 0.06)); m = bpy.context.object
        m.data.materials.append(MOSS); parts.append(m)
        for k in range(random.randint(1, 3)):  # a tuft or a stone on top
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=random.uniform(.12, .22), location=(random.uniform(-.5, .5), random.uniform(-.5, .5), .15)); s = bpy.context.object
            s.data.materials.append(ROCK2 if k else MOSS); parts.append(s)
    for k in range(crystals):
        a = random.uniform(0, 6.28); r = random.uniform(.2, .55)
        bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=.11, radius2=0, depth=random.uniform(.45, .8), location=(r * math.cos(a), r * math.sin(a), .3))
        c = bpy.context.object; c.rotation_euler = (random.uniform(-.4, .4), random.uniform(-.4, .4), 0); c.data.materials.append(CRYS if k % 2 == 0 else VIO); parts.append(c)
    # a glowing vein down the side
    if crystals:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0.55, -0.55, -0.45)); v = bpy.context.object; v.scale = (.03, .03, .45); v.rotation_euler = (0.3, 0, 0.78); v.data.materials.append(CRYS); parts.append(v)
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    o.rotation_euler = (0, 0, random.uniform(0, 6.28)); return o

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 3.1
cam.location = (6, -6, 5.2); cam.rotation_euler = (math.radians(58), 0, math.radians(45))
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 3.2; sun.data.color = (1, .93, .85); sun.rotation_euler = (math.radians(40), math.radians(10), math.radians(-30))
rim = bpy.data.objects.new('rim', bpy.data.lights.new('rim', 'SUN')); sc.collection.objects.link(rim)
rim.data.energy = 1.6; rim.data.color = (.6, .5, 1); rim.rotation_euler = (math.radians(-60), 0, math.radians(160))
SPEC = [(1, True, 0, 1.5), (2, True, 2, 1.8), (3, False, 0, 1.1), (4, True, 1, 2.2), (5, False, 1, 1.3), (6, True, 3, 1.6)]
for i, (seed, moss, cr, h) in enumerate(SPEC):
    o = chunk(seed, moss, cr, h); o.location.z = h / 2 - 0.35
    sc.render.filepath = f'{OUT}-{i}.png'; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o)
print('ok')
