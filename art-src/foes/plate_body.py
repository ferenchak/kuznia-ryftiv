"""python3 plate_body.py <hero.glb, unpacked> <out.npz> [bend=80] [low=.80, where the trunk is cut]: a finished hero in plate becomes the upper body of a guardian. Keeps what the arms, the
chest and the head carry, bends the forearms forward, reads the colour of every corner off the hero's own picture. foes.py takes it with graft().
Unpack first: npx @gltf-transform/cli@4 copy a.glb b.glb && ... dequantize b.glb c.glb && ... png c.glb d.glb"""
import sys
import bpy
import numpy as np
more = dict(a.split("=") for a in sys.argv[1:] if a.startswith(("bend=", "low="))); src, out = [a for a in sys.argv[1:] if not a.startswith(("bend=", "low="))][-2:]; BEND, LOW = float(more.get("bend", 80)), float(more.get("low", .80))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ob = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); me = ob.data; arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
M = np.array(ob.matrix_world); P = np.array([v.co[:] for v in me.vertices]) @ M[:3, :3].T + M[:3, 3]; B = {b.name.split(':')[-1]: np.array(arm.matrix_world @ b.head_local) for b in arm.data.bones}
def limb_of(n):                                  # a strap's or a buckle's own little bone goes with the limb it hangs on
    b = arm.data.bones.get(n)
    while b and b.name.startswith('Bone') and b.parent: b = b.parent
    return (b.name if b else n).split(':')[-1]
names = [limb_of(g.name) for g in ob.vertex_groups]; W = np.zeros((len(P), len(names)))
for v in me.vertices:
    for g in v.groups: W[v.index, g.group] = g.weight
W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
part = lambda *k: W[:, [i for i, n in enumerate(names) if any(n.startswith(q) for q in k)]].sum(1)
fore = {s: part(f'{s}ForeArm', f'{s}Hand') for s in ('Left', 'Right')}; upper = {s: part(f'{s}Arm') for s in fore}; head = part('Head', 'neck', 'head'); legs = part('LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToe', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToe')
for s, w in fore.items():                        # the elbow bends: the forearm looks forward (-y)
    e = B[f'{s}ForeArm']; d = B[f'{s}Hand'] - e; a = np.arctan2(-d[1], -d[2]); t = np.radians(BEND) - a; q = P - e; c, n = np.cos(t), np.sin(t); r = np.stack([q[:, 0], q[:, 1] * c + q[:, 2] * n, -q[:, 1] * n + q[:, 2] * c], 1) + e
    k = np.clip((w - .15) / .7, 0, 1)[:, None]; P = P * (1 - k) + r * k; q = B[f'{s}Hand'] - e; B[f'{s}Hand'] = np.array([q[0], q[1] * c + q[2] * n, -q[1] * n + q[2] * c]) + e
own = np.stack([np.zeros(len(P)) + .34, head, upper['Left'], fore['Left'], upper['Right'], fore['Right']], 1).argmax(1) # torso, head, armL, foreL, armR, foreR
top = (np.abs(P[:, 0]) > .15) & (own != 1) & (P[:, 2] > 1.60); P[top, 2] = 1.60 + .10 * (P[top, 2] - 1.60) # the little spires on the shoulders sink into them
me.calc_loop_triangles(); L = np.array([t.loops[:] for t in me.loop_triangles]); T = np.array([t.vertices[:] for t in me.loop_triangles]); z = P[T][:, :, 2]; keep = ((legs[T].max(1) < .5) & ((own[T].max(1) > 0) | (z.min(1) > max(LOW, .93))) | (own[T].max(1) == 0) & (z.min(1) > LOW)); L, T = L[keep], T[keep]   # the hip plates stay
mat = me.materials[0]; tex = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].links[0].from_node; tex = tex.image if tex.type == 'TEX_IMAGE' else next(n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and 'glow' not in n.image.name); w, h = tex.size; px = np.array(tex.pixels[:]).reshape(h, w, 4)[..., :3]
for _ in range(2): px = (px + np.roll(px, 1, 0) + np.roll(px, 1, 1) + np.roll(px, (1, 1), (0, 1))) / 4
uv = np.array([u.uv[:] for u in me.uv_layers[0].data]); X, Y = (np.clip((uv[:, 0] % 1) * w, 0, w - 1)).astype(int), (np.clip((uv[:, 1] % 1) * h, 0, h - 1)).astype(int); C = px[Y, X]
use = np.unique(T); at = np.zeros(len(P), int); at[use] = np.arange(len(use)); print(len(use), 'points', len(T), 'faces', {k: B[k].round(3).tolist() for k in ('Hips', 'LeftArm', 'LeftForeArm', 'LeftHand', 'Head')}, tex.name, C.mean(0))
np.savez_compressed(out, p=P[use].astype(np.float32), t=at[T].astype(np.uint16), c=(np.clip(C[L], 0, 1) * 255).astype(np.uint8), b=own[use].astype(np.uint8), j=np.array([B[k] for k in ('LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'Head')]))
