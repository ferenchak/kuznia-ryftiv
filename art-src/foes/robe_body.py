"""python3 robe_body.py <hero.glb, unpacked> <out.npz>: a finished hero in a hooded coat becomes a guardian's robe (the abbot, v151). The legs go, the forearms
bend forward, the fingers grow into claws. Beside what plate_body.py writes there is k, the kind of surface of every corner: cloth, metal, glass, light.
Unpack first, as for plate_body.py. foes.py takes it with graft()."""
import sys
import bpy
import numpy as np
src, out = sys.argv[-2:]; SKIN, METAL, CRY, FIX = 0, 1, 4, 3
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ob = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); me = ob.data; arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
M = np.array(ob.matrix_world); P = np.array([v.co[:] for v in me.vertices]) @ M[:3, :3].T + M[:3, 3]; B = {b.name.split(':')[-1]: np.array(arm.matrix_world @ b.head_local) for b in arm.data.bones}
names = [g.name.split(':')[-1] for g in ob.vertex_groups]; W = np.zeros((len(P), len(names)))
for v in me.vertices:
    for g in v.groups: W[v.index, g.group] = g.weight
W /= np.maximum(W.sum(1, keepdims=True), 1e-6); part = lambda *k: W[:, [i for i, n in enumerate(names) if any(n.startswith(q) for q in k)]].sum(1)
rest = P.copy(); hand = {s: part(f'{s}Hand') for s in ('Left', 'Right')}; fore = {s: part(f'{s}ForeArm', f'{s}Hand') for s in hand}; upper = {s: part(f'{s}Arm') for s in hand}; head = part('Head', 'neck', 'head')
leg = np.zeros(len(P), bool)                     # what lies close round the leg bones under the coat
for s in hand:
    J = [B[f'{s}{n}'] for n in ('UpLeg', 'Leg', 'Foot')]
    for a, b, r in ((J[0], J[1], .115), (J[1], J[2], .125)): t = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[:, None]; leg |= (np.linalg.norm(P - a - t * (b - a), axis=1) < r) & (P[:, 2] < .80) & (np.abs(P[:, 0]) > .075)
    leg |= (np.linalg.norm(P - J[2], axis=1) < .26) & (P[:, 2] < .24)
for s in hand:
    h = B[f'{s}Hand']; k = np.clip((hand[s] - .5) / .4, 0, 1)[:, None]; P = P * (1 - k) + (h + (P - h) * [1.25, 1.25, 1.55]) * k      # claws
    e = B[f'{s}ForeArm']; d = h - e; a = np.arctan2(-d[1], -d[2]); t = np.radians(58) - a; c, n = np.cos(t), np.sin(t); turn = lambda q: np.stack([q[..., 0], q[..., 1] * c + q[..., 2] * n, -q[..., 1] * n + q[..., 2] * c], -1)
    k = np.clip((fore[s] - .15) / .7, 0, 1)[:, None]; P = P * (1 - k) + (turn(P - e) + e) * k; B[f'{s}Hand'] = turn(d) + e
own = np.stack([np.zeros(len(P)) + .34, head, upper['Left'], fore['Left'], upper['Right'], fore['Right']], 1).argmax(1); flap = np.floor((np.arctan2(P[:, 1] + .02, P[:, 0]) / (2 * np.pi) % 1) * 8).astype(int) % 8
low = (own == 0) & (rest[:, 2] < .86); own[low] = 6 + flap[low]  # torso, head, armL, foreL, armR, foreR, then the eight flaps of the skirt
me.calc_loop_triangles(); L = np.array([t.loops[:] for t in me.loop_triangles]); T = np.array([t.vertices[:] for t in me.loop_triangles]); keep = ~leg[T].any(1); L, T = L[keep], T[keep]
_, weld = np.unique(rest.round(4), axis=0, return_inverse=True); weld = weld.ravel(); root = np.arange(weld.max() + 1)      # crumbs of the boots go too
for _ in range(60):
    m = root[weld[T]].min(1); new = root.copy(); np.minimum.at(new, weld[T].ravel(), np.repeat(m, 3)); new = new[new]
    if (new == root).all(): break
    root = new
comp = root[weld[T[:, 0]]]; size = np.bincount(comp, minlength=len(root)); keep = ~((size[comp] < 150) & (rest[T][:, :, 2].max(1) < .45)); L, T = L[keep], T[keep]
tex = next(n for n in me.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].links[0].from_node; tex = tex.image if tex.type == 'TEX_IMAGE' else next(n.image for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE' and 'glow' not in n.image.name); w, h = tex.size; px = np.array(tex.pixels[:]).reshape(h, w, 4)[..., :3]
for _ in range(2): px = (px + np.roll(px, 1, 0) + np.roll(px, 1, 1) + np.roll(px, (1, 1), (0, 1))) / 4
uv = np.array([u.uv[:] for u in me.uv_layers[0].data]); C = px[np.clip((uv[:, 1] % 1) * h, 0, h - 1).astype(int), np.clip((uv[:, 0] % 1) * w, 0, w - 1).astype(int)][L]
g = C.mean((1, 2)); f = C.mean(1); glow = np.minimum(f[:, 1], f[:, 2]) - f[:, 0] > .16; claw = np.maximum(hand['Left'], hand['Right'])[T].min(1) > .55; brass = f[:, 0] - f[:, 2] > .055; plate = np.isin(own[T], (2, 4)).all(1) & (rest[T][:, :, 2].min(1) > 1.33) | np.isin(own[T], (3, 5)).all(1)
K = np.where(claw, CRY, np.where(glow, FIX, np.where(brass | plate, METAL, SKIN)))
far = np.min([np.linalg.norm(P - B[f'{s}Hand'], axis=1) for s in hand], 0)[T[claw]] / .30; far = np.clip(far, 0, 1)[:, :, None] ** 1.3; C[claw] = (np.array([.10, .22, .46]) * (1 - far) + np.array([.46, .80, .98]) * far) * (.70 + .9 * np.clip(C[claw].mean(2, keepdims=True), 0, .5))      # deep ice at the wrist, clear at the tips
tip = []; tip = []
for s in hand:                                   # where each finger ends and where it points, after all the bending: talons are set there
    for f_ in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'): sel = np.where(part(f'{s}Hand{f_}3') > .6)[0]; far = sel[np.argsort(np.linalg.norm(P[sel] - B[f'{s}Hand'], axis=1))]; e = P[far[-6:]].mean(0); d = e - P[far[:max(6, len(far) // 4)]].mean(0); tip.append([e, d / np.linalg.norm(d)])
use = np.unique(T); at = np.zeros(len(P), int); at[use] = np.arange(len(use)); print(len(use), 'points', len(T), 'faces', {k: B[k].round(3).tolist() for k in ('LeftArm', 'LeftForeArm', 'LeftHand', 'Head')}, tex.name, C.mean((0, 1)), np.bincount(K))
np.savez_compressed(out, p=P[use].astype(np.float32), t=at[T].astype(np.uint16), c=(np.clip(C, 0, 1) * 255).astype(np.uint8), k=K.astype(np.uint8), tip=np.array(tip), b=own[use].astype(np.uint8), j=np.array([B[k] for k in ('LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'Head')]))
