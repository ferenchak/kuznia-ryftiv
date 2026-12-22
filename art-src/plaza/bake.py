"""Unwrap every `atlas` piece into one sheet, bake what a painter would need (albedo, ink creases, soft occlusion, one sun),
paint it in numpy with flat, broken-edged tones like the key art, and export the GLB.
python3 bake.py <dir> <name> [size]"""
import bpy, sys, math, os, time
import numpy as np
D, NAME = sys.argv[1], sys.argv[2]; SZ = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
bpy.ops.wm.open_mainfile(filepath=f'{D}/{NAME}.blend'); sc = bpy.context.scene; t0 = time.time()
MOV = [n for n in (sc.get('mov') or ('jib', 'chain', 'ladle', 'halo', 'wheel', 'bellowtop', 'leather', 'fly', 'rod')) if n in bpy.data.objects]
FIG = ['smith']; HANG = list(sc.get('hang') or ('jib', 'chain', 'ladle', 'halo'))      # HANG: things that swing, so their shadow is not painted down
paint = [o for o in sc.objects if o.type == 'MESH' and o.data.materials and o.data.materials[0].name == 'atlas']
rig = bpy.data.objects.get('rig'); sc.frame_set(0)      # still models (land) have no rig
if rig: rig.data.pose_position = 'REST'
# faces nobody can see: undersides at the floor
import bmesh
for o in paint:
    if o.name == 'plaza' and rig:
        bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.8 and f.calc_center_median().z < .45], context='FACES'); bm.to_mesh(o.data); bm.free()
bpy.ops.object.select_all(action='DESELECT')
for o in paint:
    o.select_set(True); (o.data.uv_layers or o.data.uv_layers).new(name='uv') if not o.data.uv_layers else None
bpy.context.view_layer.objects.active = paint[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0, area_weight=0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
for o in paint:      # the figure and the machines are what people look at: give them more paint
    k = 1.7 if o.name in FIG else 1.25 if o.name in MOV else 1
    uv = np.empty(len(o.data.loops) * 2, np.float32); o.data.uv_layers[0].data.foreach_get('uv', uv); o.data.uv_layers[0].data.foreach_set('uv', uv * k)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(margin=2.5 / SZ, margin_method='FRACTION', rotate=True, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
print('uv', round(time.time() - t0, 1), 'tris', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sc.objects if o.type == 'MESH'})
img = {k: bpy.data.images.new(k, SZ, SZ, float_buffer=True, is_data=True) for k in ('alb', 'fx', 'sun', 'pat')}
m = bpy.data.materials['atlas']; m.use_nodes = True; N = m.node_tree; N.nodes.clear(); L = N.links.new
nn = lambda t, **k: [n := N.nodes.new(t), [setattr(n, a, b) for a, b in k.items()]][0]
out = nn('ShaderNodeOutputMaterial'); em = nn('ShaderNodeEmission'); vc = nn('ShaderNodeVertexColor', layer_name='alb'); tex = nn('ShaderNodeTexImage')
a1 = nn('ShaderNodeAmbientOcclusion', samples=1); a1.inputs['Distance'].default_value = .09
a2 = nn('ShaderNodeAmbientOcclusion', samples=1); a2.inputs['Distance'].default_value = 1.0
cb = nn('ShaderNodeCombineColor'); L(a1.outputs['AO'], cb.inputs[0]); L(a2.outputs['AO'], cb.inputs[1]); L(vc.outputs['Alpha'], cb.inputs[2])
geo = nn('ShaderNodeNewGeometry'); 
n1 = nn('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 1.6; n1.inputs['Detail'].default_value = 3; L(geo.outputs['Position'], n1.inputs['Vector'])
mp = nn('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3, 3, 13); mp.inputs['Rotation'].default_value = (.3, .5, 0); L(geo.outputs['Position'], mp.inputs['Vector'])
n2 = nn('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.6; n2.inputs['Detail'].default_value = 4; L(mp.outputs[0], n2.inputs['Vector'])
# cracks: a warped cell pattern, thin
wv = nn('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); L(n1.outputs['Color'], wv.inputs[0]); wv.inputs[1].default_value = (.9,) * 3; L(geo.outputs['Position'], wv.inputs[2])
vo = nn('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value = 1.15; L(wv.outputs[0], vo.inputs['Vector'])
pt = nn('ShaderNodeCombineColor'); L(n1.outputs[0], pt.inputs[0]); L(n2.outputs[0], pt.inputs[1]); L(vo.outputs[0], pt.inputs[2])
df = nn('ShaderNodeBsdfDiffuse')
s = bpy.data.lights.new('s', 'SUN'); s.energy = math.pi; s.angle = .06; so = bpy.data.objects.new('s', s); so.rotation_euler = (math.radians(40), math.radians(-30), 0); sc.collection.objects.link(so)
sc.render.engine = 'CYCLES'; sc.cycles.use_denoising = False; sc.render.bake.margin = 5; sc.cycles.max_bounces = 0
groups = [([o for o in paint if o.name not in MOV + FIG], HANG + FIG), ([o for o in paint if o.name in MOV], FIG), ([o for o in paint if o.name in FIG], None)]
groups = [g for g in groups if g[0]]
def bake(key, spp, typ='EMIT', src=None):
    if src: L(src, em.inputs[0]); L(em.outputs[0], out.inputs[0])
    else: L(df.outputs[0], out.inputs[0])
    tex.image = img[key]; N.nodes.active = tex; sc.cycles.samples = spp
    for i, (sel, hide) in enumerate(groups):
        for o in sc.objects:
            if o.type == 'MESH': o.hide_render = (o not in sel) if hide is None else (o.name in hide or o.name.startswith('glow_') and typ != 'EMIT')
        bpy.ops.object.select_all(action='DESELECT')
        for o in sel: o.select_set(True)
        bpy.context.view_layer.objects.active = sel[0]
        bpy.ops.object.bake(type=typ, use_clear=i == 0, **({'pass_filter': {'DIRECT'}} if typ == 'DIFFUSE' else {}))
    print(key, round(time.time() - t0, 1), flush=True)
bake('alb', 1, src=vc.outputs['Color']); bake('pat', 1, src=pt.outputs[0]); bake('fx', 40, src=cb.outputs[0]); bake('sun', 20, 'DIFFUSE')
np.savez(f'{D}/{NAME}_bake.npz', **{k: np.array(i.pixels[:], np.float32).reshape(SZ, SZ, 4)[::-1, :, :3].astype(np.float16) for k, i in img.items()})
for o in sc.objects:
    if o.type == 'MESH': o.hide_render = False
if rig: rig.data.pose_position = 'POSE'
for o in paint:
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
for mt in bpy.data.materials: mt.use_nodes = False
for o in (so,): bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=f'{D}/{NAME}_raw.glb', export_format='GLB', export_animations=True, export_animation_mode='SCENE', export_anim_scene_split_object=False, export_force_sampling=True, export_materials='EXPORT',
                          export_normals=True, export_texcoords=True, export_vertex_color='NONE', export_morph=True, export_morph_normal=False, export_skins=True, export_yup=True, export_optimize_animation_size=True)
print('done', round(time.time() - t0, 1))
