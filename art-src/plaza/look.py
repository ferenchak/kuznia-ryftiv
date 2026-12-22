import bpy, sys, math
from mathutils import Vector
b, out, frames = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(',')]
W = int(sys.argv[4]) if len(sys.argv) > 4 else 700; cen = [float(v) for v in sys.argv[5].split(',')] if len(sys.argv) > 5 else (0, 0, 2.0, 12.5)
az = float(sys.argv[6]) if len(sys.argv) > 6 else 0
bpy.ops.wm.open_mainfile(filepath=b); sc = bpy.context.scene
G = {'fire': (1, .45, .1), 'coal': (.9, .25, .05), 'slots': (1, .55, .15), 'metal': (1, .6, .15), 'billet': (1, .6, .2), 'crystal': (.2, .85, .8), 'rune': (.6, .36, 1), 'tech': (.2, .85, .8), 'window': (1, .62, .25)}
for m in bpy.data.materials:
    m.use_nodes = True; n = m.node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputMaterial')
    if m.name == 'atlas':
        a = n.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'alb'; g = n.nodes.new('ShaderNodeGamma'); g.inputs[1].default_value = 2.2; d = n.nodes.new('ShaderNodeBsdfDiffuse'); n.links.new(a.outputs[0], g.inputs[0]); n.links.new(g.outputs[0], d.inputs[0]); n.links.new(d.outputs[0], o.inputs[0])
    else:
        e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*G.get(m.name, (1, .4, .1)), 1); n.links.new(e.outputs[0], o.inputs[0])
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.type = 'ORTHO'; cd.ortho_scale = cen[3]
el = math.radians(38); d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))); cam.location = Vector(cen[:3]) + d * 30; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
s = bpy.data.lights.new('s', 'SUN'); s.energy = 3.4; s.angle = .1; so = bpy.data.objects.new('s', s); so.rotation_euler = (math.radians(42), math.radians(-28), 0); sc.collection.objects.link(so)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.32, .3, .45, 1)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = True; sc.render.resolution_x = W; sc.render.resolution_y = W; sc.view_settings.view_transform = 'Standard'
for f in frames: sc.frame_set(f); sc.render.filepath = f'{out}_{f:03d}.png'; bpy.ops.render.render(write_still=True)
