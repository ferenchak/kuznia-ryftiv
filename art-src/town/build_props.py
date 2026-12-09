"""Props for the 3D town (src/town3d.ts) from Poly Haven CC0 models, cleaned up in Blender (bpy):
join each prop into one object, drop the ARM maps (constant roughness/metal), decimate to a small triangle budget,
recolour the base colour toward the world palette (stylize.py), stand it on its own origin (centre of the foot)
and export everything as one GLB. Then:
   npx @gltf-transform/cli@4 optimize /tmp/town-props-raw.glb public/models/town/props.glb \
       --texture-size 512 --texture-compress webp --compress meshopt --join false --instance false --flatten false --simplify false --palette false
Run:  python3 -I art-src/town/build_props.py /path/to/polyhaven/models /tmp/town-props-raw.glb"""
import sys, os, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stylize import stylize, resize_normal
import bpy, bmesh
from mathutils import Vector

SRC, OUT = sys.argv[1], sys.argv[2]
TMP = tempfile.mkdtemp()
# name: (model id, object names to join (prefix match), triangle target, tint, roughness, metallic, keep normal map, stylize kwargs, size)
PROPS = {
    'crate':     ('wooden_crate_01', ['wooden_crate_01'], 700, '#7a6352', 0.8, 0.0, False, dict(sat=0.45, amt=0.5), 512),
    'barrel':    ('wooden_barrels_01', ['wooden_barrels_01_barrel01'], 700, '#74604f', 0.75, 0.0, False, dict(sat=0.45, amt=0.5), 512),
    'lantern':   ('wooden_lantern_01', ['wooden_lantern_01'], 700, '#5a4c44', 0.7, 0.0, False, dict(sat=0.4, amt=0.5), 256),
    'toolchest': ('metal_tool_chest', ['metal_tool_chest'], 900, '#6a7286', 0.55, 0.5, False, dict(sat=0.35, amt=0.45), 256),
    'firepit':   ('stone_fire_pit', ['stone_fire_pit'], 1200, '#8e96a8', 0.9, 0.0, True, dict(sat=0.25, amt=0.6), 512),
    'rock_a':    ('rock_moss_set_01', ['rock_moss_set_01_rock03'], 420, '#7c8294', 0.9, 0.0, True, dict(sat=0.55, amt=0.35, gain=1.25), 512),
    'rock_b':    ('rock_moss_set_01', ['rock_moss_set_01_rock04'], 420, '#7c8294', 0.9, 0.0, True, dict(sat=0.55, amt=0.35, gain=1.25), 512),
    'rock_c':    ('rock_moss_set_02', ['rock_moss_set_02_rock08'], 420, '#7c8294', 0.9, 0.0, True, dict(sat=0.55, amt=0.35, gain=1.25), 512),
    'rock_d':    ('rock_moss_set_02', ['rock_moss_set_02_rock10'], 420, '#7c8294', 0.9, 0.0, True, dict(sat=0.55, amt=0.35, gain=1.25), 512),
    'stone':     ('stone_01', ['stone_01'], 160, '#8c8a86', 0.85, 0.0, False, dict(sat=0.2, amt=0.6, gain=1.1), 256),
    'tuft':      ('grass_medium_01', ['grass_medium_01_large_a_LOD0'], 800, '#7d9a62', 0.9, 0.0, False, dict(sat=0.5, amt=0.55, gain=1.0, lum_alpha=True), 512),
    'tuft_tall': ('grass_medium_01', ['grass_medium_01_tall_a_LOD0'], 290, '#7d9a62', 0.9, 0.0, False, dict(sat=0.5, amt=0.55, gain=1.0, lum_alpha=True), 512),
    'fern':      ('fern_02', ['fern_02_a'], 400, '#6f8c58', 0.85, 0.0, False, dict(sat=0.5, amt=0.55, soft=0.1, gain=1.5), 512),
}

def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)

def find_tex(mat, kind):
    if not mat or not mat.use_nodes: return None
    for n in mat.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image:
            p = bpy.path.abspath(n.image.filepath)
            if kind in os.path.basename(p): return p
    return None

def make_mat(name, src_mat, tint, rough, metal, keep_n, kw, size, alpha):
    diff = find_tex(src_mat, '_diff_'); nor = find_tex(src_mat, '_nor_gl_')
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rough; bsdf.inputs['Metallic'].default_value = metal
    if diff:
        out = stylize(diff, f'{TMP}/{name}_diff.png', tint, size=size, alpha=alpha, **kw)
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(out)
        nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
        if alpha:
            nt.links.new(t.outputs['Alpha'], bsdf.inputs['Alpha'])
            m.blend_method = 'CLIP' if hasattr(m, 'blend_method') else None
            try: m.alpha_threshold = 0.5
            except Exception: pass
    if keep_n and nor:
        out = resize_normal(nor, f'{TMP}/{name}_nor.png', size, 0.15)
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(out); t.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    return m

def glow_mat():
    m = bpy.data.materials.get('lantern_glow') or bpy.data.materials.new('lantern_glow'); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (1.0, 0.55, 0.2, 1); b.inputs['Emission Color'].default_value = (1.0, 0.6, 0.25, 1)
    b.inputs['Emission Strength'].default_value = 2.0
    return m

final = []
bpy.ops.wm.read_factory_settings(use_empty=True)
for name, (mid, objs, target, tint, rough, metal, keep_n, kw, size) in PROPS.items():
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{SRC}/{mid}/{mid}.gltf')
    new = [o for o in bpy.data.objects if o not in before]
    keep = [o for o in new if o.type == 'MESH' and any(o.name.startswith(p) for p in objs)]
    for o in new:
        if o not in keep: bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in keep: o.select_set(True)
    bpy.context.view_layer.objects.active = keep[0]
    if len(keep) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # origin: centre of the footprint, on the ground
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    cx = sum(v.x for v in bb) / 8; cy = sum(v.y for v in bb) / 8; mz = min(v.z for v in bb)
    o.data.transform(__import__('mathutils').Matrix.Translation((-cx, -cy, -mz)))
    t0 = tris(o)
    if t0 > target:
        d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = target / t0; d.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier='dec')
    # materials: one stylized material per source material; glass becomes a warm glow
    alpha = name in ('tuft', 'tuft_tall', 'fern')
    for i, slot in enumerate(o.material_slots):
        src = slot.material
        if src and 'glass' in src.name: slot.material = glow_mat(); continue
        slot.material = make_mat(f'{name}' if i == 0 else f'{name}_{i}', src, tint, rough, metal, keep_n, kw, size, alpha)
    # drop empty material slots
    used = {p.material_index for p in o.data.polygons}
    print(name, 'tris', t0, '->', tris(o), 'dims', [round(x, 2) for x in o.dimensions], 'mats', [s.material.name for s in o.material_slots], 'used', used)
    o.location = (0, 0, 0)
    final.append(o)

# tidy: remove orphan source materials/images
for m in list(bpy.data.materials):
    if m.users == 0: bpy.data.materials.remove(m)
for im in list(bpy.data.images):
    if im.users == 0: bpy.data.images.remove(im)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_image_format='AUTO', use_selection=False)
print('wrote', OUT, os.path.getsize(OUT))
