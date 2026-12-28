"""v128: the shields and the short weapons of the three wardens who fight in the class body (Belthar, Halanor, Gromdin), shaped here and
painted with their own cards: python3 art-src/heroes127/gear.py <Gromdin's painted card, 1088x1456>
Writes public/models/weapons/<hid>-shield.glb, <hid>-mace.glb and their points in weapons.json. No model service, no credits.
Frame of the game: a weapon's grip at zero, +Z along it; a shield's face to +Z, +Y up, the fist round a bar at zero; one unit = one arm length."""
import json, os, re, struct, sys, io, numpy as np
from PIL import Image, ImageDraw, ImageFilter
P = os.path.dirname(os.path.abspath(__file__)) + '/../../'; H = P + 'public/img/v47/h/'; W = P + 'public/models/weapons/'


class Model:
    """Triangles over one picture (the atlas: crops of the card side by side). Parts may hang on a second node, `chain`."""
    def __init__(s, crops, size=(1024, 1024)):
        s.atlas = Image.new('RGB', size, (60, 56, 54)); s.at = {}; s.parts = {}; s.size = size
        for name, (im, box, place) in crops.items():
            c = im.crop(box); flat = Image.new('RGB', c.size, (74, 70, 68)); flat.paste(c, (0, 0), c if c.mode == 'RGBA' else None); s.atlas.paste(flat.resize((place[2], place[3]), Image.LANCZOS), place[:2]); s.at[name] = (box, place)
    def uv(s, name, x, y):
        b, p = s.at[name]; return np.stack([(p[0] + (np.asarray(x, float) - b[0]) / (b[2] - b[0]) * p[2]) / s.size[0], (p[1] + (np.asarray(y, float) - b[1]) / (b[3] - b[1]) * p[3]) / s.size[1]], -1)
    def add(s, pos, uv, tri, node='body'):
        pos = np.asarray(pos, float); tri = np.asarray(tri, int); t = pos[tri]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); nn = np.zeros_like(pos)
        for i in range(3): np.add.at(nn, tri[:, i], n)
        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); s.parts.setdefault(node, []).append((pos, nn, np.asarray(uv, float), tri))
    def grid(s, P3, UV, node='body', flip=False, out=None):
        """out: a point inside the part; the surface then looks away from it, whichever way it was wound."""
        if out is not None: n = np.cross(P3[1:, :-1] - P3[:-1, :-1], P3[:-1, 1:] - P3[:-1, :-1]); flip = (n * (P3[:-1, :-1] + (P3[1:, 1:] - P3[:-1, :-1]) / 2 - np.array(out))).sum() < 0
        r, c = P3.shape[:2]; i = np.arange(r * c).reshape(r, c); a, b, d, e = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()
        t = np.concatenate([np.stack([a, d, b], 1), np.stack([b, d, e], 1)]); s.add(P3.reshape(-1, 3), UV.reshape(-1, 2), t[:, ::-1] if flip else t, node)
    def patch(s, box, u, v):
        """A plain piece of the card (a box in one crop) for a surface that the card does not show: u, v from 0 to 1."""
        name, x0, y0, x1, y1 = box; return s.uv(name, x0 + (x1 - x0) * u, y0 + (y1 - y0) * v)
    def lathe(s, prof, box, seg=16, node='body', at=(0, 0, 0), axis=2, twist=0, wrap=1):
        """prof: [distance from the axis, place along it]; flat rings get their own edge, so that steps stay sharp."""
        for (r0, z0), (r1, z1) in zip(prof[:-1], prof[1:]):
            a = np.linspace(0, 2 * np.pi, seg + 1) + twist; g = np.zeros((2, seg + 1, 3)); z = [z0, z1]
            for k, r in enumerate((r0, r1)): o = [i for i in range(3) if i != axis]; g[k, :, o[0]] = r * np.cos(a); g[k, :, o[1]] = r * np.sin(a); g[k, :, axis] = z[k]
            u = np.abs(np.linspace(-1, 1, seg + 1)) * wrap; lo, hi = prof[0][1], max(prof[-1][1], prof[0][1] + 1e-6); v = np.array([[(z0 - lo) / (hi - lo)] * (seg + 1), [(z1 - lo) / (hi - lo)] * (seg + 1)])
            s.grid(g + np.array(at), s.patch(box, np.stack([u, u]), np.clip(v, 0, 1)), node, flip=axis != 1)
    def box(s, c, h, box, node='body', cut=0.0):
        """A block with its corners cut along the third axis; every side takes the whole patch."""
        c, h = np.array(c, float), np.array(h, float)
        for ax in range(3):
            for sg in (-1, 1):
                o = [i for i in range(3) if i != ax]; g = np.zeros((2, 2, 3)); uv = np.zeros((2, 2, 2))
                for i in range(2):
                    for j in range(2): g[i, j, ax] = sg * h[ax]; g[i, j, o[0]] = (2 * j - 1) * h[o[0]]; g[i, j, o[1]] = (2 * i - 1) * h[o[1]]; uv[i, j] = s.patch(box, j, 1 - i)
                s.grid(g + c, uv, node, flip=(sg > 0) == (ax != 1))
    def slab(s, X, Y, Z, UV, keep, thick, back, edge):
        """A plate from a grid: the face with the card on it, a back, and a wall wherever a cell has no neighbour."""
        P3 = np.stack([X, Y, Z], -1); B = P3 - np.array([0, 0, thick]); r, c = X.shape
        for A, uvs, fl in ((P3, UV, False), (B, s.patch(back, (X - X.min()) / np.ptp(X), (Y.max() - Y) / np.ptp(Y)), True)):
            i = np.arange(r * c).reshape(r, c); k = keep; a, b, d, e = i[:-1, :-1][k], i[:-1, 1:][k], i[1:, :-1][k], i[1:, 1:][k]; t = np.concatenate([np.stack([a, d, b], 1), np.stack([b, d, e], 1)]); s.add(A.reshape(-1, 3), uvs.reshape(-1, 2), t[:, ::-1] if fl else t)
        K = np.pad(keep, 1); pos, uv, tri = [], [], []
        for i in range(r - 1):
            for j in range(c - 1):
                if not keep[i, j]: continue
                for (di, dj), (p, q) in (((-1, 0), ((i, j + 1), (i, j))), ((1, 0), ((i + 1, j), (i + 1, j + 1))), ((0, -1), ((i, j), (i + 1, j))), ((0, 1), ((i + 1, j + 1), (i, j + 1)))):
                    if K[i + 1 + di, j + 1 + dj]: continue
                    n = len(pos); pos += [P3[p], P3[q], B[p], B[q]]; f = .45; uv += [s.patch(edge, f, 0), s.patch(edge, f, 0), s.patch(edge, f, 1), s.patch(edge, f, 1)]; tri += [[n, n + 2, n + 1], [n + 1, n + 2, n + 3]]
        s.add(pos, uv, tri)
    def lean(s, deg, near=0.1):
        """Turns what is there round the bar: the plate is nearer the fist and stands off the forearm, where the cuff of the glove flares."""
        c, k = np.cos(np.radians(deg)), np.sin(np.radians(deg)); R = np.array([[c, 0, -k], [0, 1, 0], [k, 0, c]]); s.parts = {n: [(p @ R.T - [0, 0, near], q @ R.T, u, t) for p, q, u, t in ps] for n, ps in s.parts.items()}
    def grip(s, z, leather, metal, reach=0.24):
        """The bar in the fist and what holds it to the plate; the forearm lies along the back of the plate."""
        s.lathe([[0, -reach], [0.045, -reach], [0.045, reach], [0, reach]], leather, 10, axis=1)
        for y in (-reach, reach): s.box([0.05, y, z / 2 - .04], [0.045, 0.025, z / 2], metal)
    def save(s, name, glow, metal=0.35, rough=0.62, meta=None):
        a = np.asarray(s.atlas).astype(float); sat = a.max(-1) - a.min(-1); m = np.clip((sat - glow) / 60, 0, 1) * np.clip((a.max(-1) - 120) / 60, 0, 1); cool = (a[..., 2] > a[..., 0] + 25); m = m * np.maximum(cool, (a[..., 0] > 215) * (a[..., 2] < 90) * s.fire)
        em = Image.fromarray((a * m[..., None]).astype(np.uint8)).resize((512, 512), Image.LANCZOS); blob = b''; views, acc, meshes, nodes = [], [], [], []
        def view(b, target=None):
            nonlocal blob; views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b), **({'target': target} if target else {})}); blob += b + b'\0' * (-len(b) % 4); return len(views) - 1
        for node, parts in s.parts.items():
            off = 0; pos, nn, uv, tri = [], [], [], []
            for p, n, u, t in parts: pos.append(p); nn.append(n); uv.append(u); tri.append(t + off); off += len(p)
            pos, nn, uv, tri = [np.concatenate(x) for x in (pos, nn, uv, tri)]; o = np.array(s.off.get(node, (0, 0, 0)), float); pos = pos - o; pr = {}
            for key, arr, typ in (('POSITION', pos, 'VEC3'), ('NORMAL', nn, 'VEC3'), ('TEXCOORD_0', uv, 'VEC2')):
                arr = arr.astype('<f4'); acc.append({'bufferView': view(arr.tobytes(), 34962), 'componentType': 5126, 'count': len(arr), 'type': typ, **({'min': arr.min(0).tolist(), 'max': arr.max(0).tolist()} if key == 'POSITION' else {})}); pr[key] = len(acc) - 1
            acc.append({'bufferView': view(tri.astype('<u2').tobytes(), 34963), 'componentType': 5123, 'count': tri.size, 'type': 'SCALAR'}); assert off < 65536
            meshes.append({'primitives': [{'attributes': pr, 'indices': len(acc) - 1, 'material': 0}]}); nodes.append({'mesh': len(meshes) - 1, 'name': node, 'translation': o.tolist()}); print(' ', name, node, len(tri), 'triangles', pos.min(0).round(2), pos.max(0).round(2))
        imgs = []
        for im, q in ((s.atlas, 86), (em, 80)): f = io.BytesIO(); im.save(f, 'WEBP', quality=q, method=6); imgs.append({'bufferView': view(f.getvalue()), 'mimeType': 'image/webp'})
        tex = [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in (0, 1)]
        g = {'asset': {'version': '2.0', 'generator': 'gear.py'}, 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': acc, 'bufferViews': views, 'images': imgs, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'textures': tex,
             'materials': [{'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': metal, 'roughnessFactor': rough}, 'emissiveTexture': {'index': 1}, 'emissiveFactor': [1, 1, 1]}], 'buffers': [{'byteLength': len(blob)}]}
        j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(W + name + '.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
        f = W + 'weapons.json'; t = open(f).read()
        if f'"{name}"' in t: t = re.sub(r',?\n? ?"%s": \{[^}]*\}' % name, '', t)
        t = t.rstrip()[:-1].rstrip() + f',\n "{name}": {json.dumps(meta)}\n}}\n'; json.loads(t); open(f, 'w').write(t); print(' ', name, os.path.getsize(W + name + '.glb') // 1024, 'KB')
    off = {}; fire = 0


def line(pts, t): pts = np.array(pts, float); return np.stack([np.interp(t, pts[:, 0], pts[:, i]) for i in range(1, pts.shape[1])], -1)
def three(L, M, R, u): return np.where(u < .5, L + (M - L) * u * 2, M + (R - M) * (u - .5) * 2)


def bohdan():
    im = Image.open(H + 'bohdan.webp').convert('RGBA'); S = lambda p: [(t, 482 + x / 1.4, 180 + y / 1.4) for t, x, y in p]
    # v138: the bell is a real one, so the plate behind it is bare: its outline on the card is filled with the dark panel of the arch
    bell = Image.new('L', im.size, 0); d = ImageDraw.Draw(bell); d.polygon([(698, 438), (746, 438), (750, 490), (784, 512), (788, 560), (802, 610), (832, 660), (828, 690), (774, 692), (770, 710), (730, 710), (728, 694), (650, 688), (650, 664), (672, 610), (676, 520), (694, 500), (694, 470)], fill=255)
    grain = Image.effect_noise(im.size, 14).filter(ImageFilter.GaussianBlur(1)).convert('L'); g = np.asarray(grain).astype(float)[..., None] - 128; bare = im.copy(); bare.paste(Image.fromarray(np.clip(np.array([44, 39, 41]) + g * .5, 0, 255).astype(np.uint8)), (0, 0), bell.filter(ImageFilter.GaussianBlur(2)))
    m = Model(dict(face=(bare, (482, 220, 850, 1050), (0, 0, 454, 1024)), bell=(im, (650, 430, 830, 710), (454, 0, 360, 560))))
    nr, nc = 41, 41; v, u = np.meshgrid(np.linspace(0, 1, nr), np.linspace(0, 1, nc), indexing='ij')
    L = line(S([(0, 40, 160), (.1, 14, 268), (.35, 38, 560), (.6, 78, 830), (.8, 178, 1012), (1, 316, 1200)]), v); M = line(S([(0, 335, 94), (.1, 338, 205), (.35, 338, 540), (.6, 330, 850), (.8, 323, 1040), (1, 318, 1203)]), v); R = line(S([(0, 506, 74), (.1, 505, 165), (.35, 503, 520), (.6, 492, 790), (.8, 436, 990), (1, 320, 1200)]), v)
    px = three(L[..., 0], M[..., 0], R[..., 0], u); py = three(L[..., 1], M[..., 1], R[..., 1], u); hw = line([(0, .37), (.1, .38), (.35, .37), (.6, .32), (.8, .2), (.94, .07), (1, .012)], v)[..., 0] * 1.42
    X = (2 * u - 1) * hw; Y = .60 - 1.95 * v
    Z = .33 - .16 * X ** 2 / .52 ** 2; uc = (u[:-1, :-1] + u[1:, 1:]) / 2; keep = np.ones((nr - 1, nc - 1), bool)
    for a, b in ((.125, .25), (.375, .45), (.65, .725)): keep[:2] &= ~((uc[:2] > a) & (uc[:2] < b))
    m.slab(X + .27, Y, Z, m.uv('face', px, py), keep, .06, ('face', 660, 725, 676, 765), ('face', 530, 250, 534, 262));
    brass, at = ('bell', 738, 668, 666, 512), (.35, -.18, .36)
    K = 1.42; m.lathe([[r * K, z * K] for r, z in ([0, -.096], [.10, -.096], [.152, -.095], [.155, -.08], [.135, -.045], [.113, .01], [.102, .07], [.095, .11], [.075, .145], [.03, .16], [0, .162])], brass, 24, at=at, axis=1, twist=-np.pi / 2); m.lathe([[r * K, z * K] for r, z in ([0, -.135], [.02, -.13], [.028, -.112], [.02, -.09], [0, -.07])], ('bell', 738, 700, 720, 690), 10, at=at, axis=1)
    for i in range(2):  # two rings of the hanger
        a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 15), np.linspace(0, 2 * np.pi, 8), indexing='ij'); r = .015; e = .048 + r * np.cos(b); g = np.stack([np.cos(a) * e, np.sin(a) * e, r * np.sin(b)], -1); g = g if i else g[..., [2, 1, 0]]
        m.grid(g + [at[0], at[1] + .262 + .072 * i, at[2] - .02 * i], m.patch(('bell', 716, 500, 740, 512), a / 6.3, b / 6.3), out=None, flip=bool(i))
    m.lean(18); m.grip(.17, ('face', 520, 660, 560, 720), ('face', 495, 380, 503, 420)); m.save('bohdan-shield', 60, meta={'tip': [0, 0, .4]})
    # the flail: the ball hangs on a chain from its own node and swings (weapons3d.ts)
    A, B = np.array([84, 606.]), np.array([231, 529.]); e = (A - B) / np.linalg.norm(A - B); q = np.array([-e[1], e[0]]); yy, xx = np.mgrid[0:340, 0:40]; t = yy / 340; t = np.where((t > .30) & (t < .66), .16 + (t - .30) % .14, t)  # the handle laid straight, pommel first; where the hand is, more of its leather
    P = B + (A - B) * t[..., None] + q * (-(xx / 40)[..., None] * 15); strip = Image.fromarray(np.asarray(im)[np.clip(P[..., 1], 0, im.height - 1).astype(int), np.clip(P[..., 0], 0, im.width - 1).astype(int)][..., :3])
    m = Model(dict(ball=(im, (0, 850, 145, 990), (0, 0, 512, 512)), grip=(strip, (0, 0, 40, 340), (0, 512, 160, 512)), chain=(im, (50, 610, 95, 850), (560, 0, 200, 1024))))
    steel, dark, spike = ('chain', 59, 640, 66, 690), ('grip', 1, 2, 36, 338), ('ball', 70, 966, 80, 980); m.off = {'chain': (0, 0, .54)}
    m.lathe([[0, -.3], [.06, -.3], [.075, -.25], [.05, -.2], [.044, -.19], [.044, .38], [.055, .39], [.065, .44], [.05, .5], [0, .52]], dark, 14)
    def link(z, turn):
        n, k = 14, 7; a, b = np.meshgrid(np.linspace(0, 2 * np.pi, n + 1), np.linspace(0, 2 * np.pi, k + 1), indexing='ij'); r = .013; x = np.cos(a) * (.03 + r * np.cos(b)); q = np.sin(a) * (.05 + r * np.cos(b)); w = r * np.sin(b); g = np.stack([x, w, q + z], -1) if turn else np.stack([w, x, q + z], -1); m.grid(g, m.patch(steel, a / 6.3, b / 6.3), 'chain', flip=not turn)
    for i in range(8): link(.56 + i * .078, i % 2)
    c = .56 + 8 * .078 + .12; n, k = 24, 14; a, b = np.meshgrid(np.linspace(0, 2 * np.pi, n + 1), np.linspace(0, np.pi, k + 1), indexing='ij'); r = .15; d = np.stack([np.sin(b) * np.cos(a), np.sin(b) * np.sin(a), -np.cos(b)], -1)
    m.grid(d * r + [0, 0, c], m.uv('ball', 75 + 47 * np.where(np.abs(d[..., 0]) > .02, d[..., 0], 0), 910 + 45 * d[..., 2]), 'chain')
    for e in [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1)] + [(x * .7, y * .7, z * .55) for x in (1, -1) for y in (1, -1) for z in (1, -1)]:
        e = np.array(e) / np.linalg.norm(e); s = np.cross(e, [.3, .5, .81]); s /= np.linalg.norm(s); t = np.cross(e, s); q = np.linspace(0, 2 * np.pi, 7); base = np.array([e * r * .95 + (s * np.cos(x) + t * np.sin(x)) * .032 for x in q]) + [0, 0, c]; tip = np.repeat((e * (r + .085) + [0, 0, c])[None], 7, 0); m.grid(np.stack([base, tip]), m.patch(spike, np.stack([q, q]) / 6.3, np.stack([q * 0, q * 0 + 1])), 'chain', flip=True)
    m.save('bohdan-mace', 60, meta={'tip': [0, 0, c]})


def halyna():
    # the picture is the old card, kept here: the new card shows the shield from another side, and a cut by these lines falls off it
    im = Image.open(os.path.dirname(os.path.abspath(__file__)) + '/halyna-card.webp').convert('RGBA'); S = lambda p: [((y - 34) / 1195, 506 + (x - 570) / 1.24, 40 + y / 1.24) for y, x in p]
    m = Model(dict(face=(im, (560, 60, 730, 1040), (0, 0, 340, 1024)), mace=(im, (40, 520, 300, 760), (360, 0, 512, 472)))); m.fire = 1
    nr, nc = 61, 33; v, u = np.meshgrid(np.linspace(0, 1, nr), np.linspace(0, 1, nc), indexing='ij')
    L = line(S([(36, 808), (60, 785), (100, 757), (165, 734), (172, 700), (200, 676), (260, 654), (410, 652), (585, 652), (600, 670), (1040, 671), (1130, 730), (1212, 798), (1228, 815)]), v); C = line(S([(34, 815), (200, 818), (350, 828), (490, 839), (640, 839), (1229, 833)]), v); k = np.abs(2 * u - 1)
    px = C[..., 0] + (L[..., 0] - C[..., 0]) * k; py = C[..., 1] + (L[..., 1] - C[..., 1]) * k; hw = (C[..., 0] - L[..., 0]) * .00205; X = (2 * u - 1) * hw; Y = .78 - 1.5 * v
    boss = np.clip(1 - (np.hypot(X, Y - .205) / .15) ** 4, 0, 1); Z = .36 - .9 * X ** 2 + .035 * boss
    m.slab(X + .2, Y, Z, m.uv('face', px, py), np.ones((nr - 1, nc - 1), bool), .05, ('face', 588, 620, 600, 860), ('face', 584, 560, 592, 800)); m.lean(18); m.grip(.2, ('mace', 178, 600, 205, 625), ('face', 578, 380, 590, 400)); m.save('halyna-shield', 60, meta={'tip': [0, 0, .4]})
    m = Model(dict(mace=(im, (40, 520, 300, 760), (0, 0, 1024, 945)), lamp=(Image.new('RGB', (8, 8), (70, 214, 226)), (0, 0, 8, 8), (0, 960, 64, 64)))); steel, leather, cyan = ('mace', 236, 627, 260, 647), ('mace', 135, 603, 158, 622), ('lamp', 2, 2, 6, 6)
    m.lathe([[0, -.27], [.05, -.27], [.07, -.23], [.05, -.18], [.04, -.17], [.04, .3], [.055, .32], [.06, .38], [.05, .4], [.05, .44]], leather, 14); m.lathe([[0, -.272], [.052, -.272], [.072, -.23], [.052, -.18]], steel, 14); m.lathe([[.042, .3], [.066, .32], [.066, .38], [.05, .41]], steel, 14)
    m.lathe([[.05, .4], [.12, .46], [.128, .66], [.07, .74], [0, .74]], cyan, 16)
    for i in range(6):
        a = i * np.pi / 3; e, f = np.array([np.cos(a), np.sin(a), 0]), np.array([-np.sin(a), np.cos(a), 0]); pr = np.array([(.075, .39), (.155, .46), (.165, .66), (.08, .75)]); w = .03
        A = np.array([[e * r + f * w * sg + [0, 0, z] for r, z in pr] for sg in (-1, 1)]); m.grid(A, m.patch(steel, np.array([[0, .3, .7, 1]] * 2), np.array([[0] * 4, [1] * 4])), out=(0, 0, .57))
        for sg in (-1, 1): q = np.array([[e * .075 + f * w * sg + [0, 0, z] for r, z in pr], [e * r + f * w * sg + [0, 0, z] for r, z in pr]]); m.grid(q, m.patch(steel, np.array([[0, .3, .7, 1]] * 2), np.array([[0] * 4, [1] * 4])), out=e * .11 + [0, 0, .57])
    m.save('halyna-mace', 60, meta={'tip': [0, 0, .74]})


def ears(p):
    """Triangles of a closed outline (its points run counter-clockwise), by cutting ears."""
    idx = list(range(len(p))); tri = []; cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    while len(idx) > 3:
        for k in range(len(idx)):
            a, b, c = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            if cr(p[a], p[b], p[c]) <= 1e-9: continue
            if any(cr(p[a], p[b], p[q]) >= 0 and cr(p[b], p[c], p[q]) >= 0 and cr(p[c], p[a], p[q]) >= 0 for q in idx if q not in (a, b, c)): continue
            tri.append([a, b, c]); idx.pop(k); break
        else: idx.pop(0)
    return np.array(tri + [idx])


def bow(name, pic, limb, tips, leather, edge, thick, cord, glow=60, **meta):
    """edge None: the rim takes the colours of the face beside it.  limb(m): the lower limb's outline from the card as (y down to the tip, z toward the foe, its place in the picture); the upper one is its mirror picture.
    The rim stands thinner than the face, so the edge catches the light."""
    m = Model(pic); yz, uv, *deep = limb(m); deep = deep[0] if deep else uv; a = (yz[:, 0] * np.roll(yz[:, 1], -1) - np.roll(yz[:, 0], -1) * yz[:, 1]).sum()
    if a < 0: yz, uv, deep = yz[::-1], uv[::-1], deep[::-1]
    tri = ears(yz); n = len(yz); e = np.roll(yz, -1, 0) - yz; nrm = np.stack([e[:, 1], -e[:, 0]], -1); nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9); vn = nrm + np.roll(nrm, 1, 0); vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9); rim = yz + vn * .012; q = np.arange(n); w = np.roll(q, -1)
    for sg in (1, -1):
        for sd in (1, -1):
            P3 = np.stack([np.full(n, sd * thick), sg * yz[:, 0], yz[:, 1]], -1); R3 = np.stack([np.full(n, sd * thick * .45), sg * rim[:, 0], rim[:, 1]], -1); fl = sg * sd > 0
            m.add(P3, uv, tri if fl else tri[:, ::-1])
            for A, B in ((P3, R3), (R3, R3 * [0, 1, 1])):
                T = np.concatenate([np.stack([q, q + n, w], 1), np.stack([w, q + n, w + n], 1)]); c = np.arange(2 * n) % n / n * 6 % 1; m.add(np.concatenate([A, B]), np.concatenate([deep, deep]) if edge is None else m.patch(edge, np.abs(2 * c - 1), np.repeat([0, 1], n)), T if fl else T[:, ::-1])
    m.lathe([[0, -.21], [.05, -.21], [.05, .21], [0, .21]], leather, 12, axis=1); m.save(name, glow, metal=.3, rough=.55, meta={'tip': [-.06, .2, .12], 'nock': [0, .2, tips[1]], 'str': [[0, tips[0], tips[1]], [0, -tips[0], tips[1]]], 'cord': cord, **meta})


def vovk():
    import cv2; im = Image.open(H + 'vovk.webp').convert('RGBA'); a = np.asarray(im)[..., 3].copy(); yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
    lo = np.interp(yy[:, 0], [405, 520, 640, 680, 878], [735, 742, 700, 664, 672]); hi = np.interp(yy[:, 0], [405, 850, 878], [882, 882, 716])  # not the arm on the left, the strings, or the wolf's ear at the bottom
    a[(yy < 405) | (yy > 874) | (xx < lo[:, None]) | (xx > hi[:, None])] = 0; mask = cv2.morphologyEx((a > 150).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); mask = cv2.erode(mask, np.ones((3, 3), np.uint8))
    def limb(m):
        c = max(cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); c = cv2.approxPolyDP(c, 1.3, True)[:, 0].astype(float); print('  outline', len(c)); k = .00195
        # the outline of the card is lit violet from behind: the rim takes its colour nine points further in
        d = cv2.GaussianBlur(cv2.distanceTransform(mask, cv2.DIST_L2, 5), (0, 0), 2); gy, gx = np.gradient(d); w = c.copy()
        for _ in range(9): i, j = w[:, 1].round().astype(int), w[:, 0].round().astype(int); g = np.stack([gx[i, j], gy[i, j]], -1); w += g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), .3)
        return np.stack([(c[:, 1] - 405) * k * 1.24 + .16, (c[:, 0] - 752) * k * 1.55], -1), m.uv('limb', c[:, 0], c[:, 1]), m.uv('limb', w[:, 0], w[:, 1])
    bow('vovk-bow', dict(limb=(im, (655, 370, 885, 885), (0, 0, 457, 1024)), grip=(im, (700, 280, 800, 420), (480, 0, 200, 280))), limb, (1.26, -.25), ('grip', 748, 388, 760, 398), None, .056, '#8fe9ff', glow=40, cords=3)


def bila():
    im = Image.open(H + 'bila.webp').convert('RGBA'); S = lambda p: np.array([((x - 720) / 1.4, 480 + y / 1.4) for x, y in p])
    top = S([(890, 208), (910, 168), (960, 154), (1030, 165), (1100, 194), (1160, 222), (1250, 243), (1330, 254), (1400, 236), (1440, 262)]); low = S([(892, 220), (928, 196), (975, 176), (1030, 188), (1090, 226), (1130, 262), (1200, 285), (1290, 312), (1390, 330), (1440, 290)])
    def limb(m):
        mid = (top + low) / 2; d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(mid, axis=0).T))]); s = np.linspace(0, d[-1], 41); A, B = [np.stack([np.interp(s, d, e[:, i]) for i in (0, 1)], -1) for e in (top, low)]
        yy = 1.08 - s / d[-1] * .92; zc = np.interp(yy, [.12, .4, .68, .9, 1.02, 1.08], [.02, -.01, -.1, -.2, -.17, -.08]); w = np.hypot(*(B - A).T) * .0029 + .014
        pic = np.concatenate([A + (B - A) * .06, (B + (A - B) * .06)[::-1]]); return np.stack([np.concatenate([yy, yy[::-1]]), np.concatenate([zc - w / 2, (zc + w / 2)[::-1]])], -1), m.uv('limb', pic[:, 0], pic[:, 1])
    bow('bila-bow', dict(limb=(im, (110, 575, 530, 730), (0, 0, 1024, 378)), grip=(im, (520, 630, 560, 700), (0, 400, 160, 280))), limb, (1.06, -.12), ('grip', 532, 635, 542, 645), ('limb', 300, 672, 330, 684), .042, '#b9a4ff', glow=38)


def stepan(src):
    im = Image.open(src).convert('RGB'); S = lambda x, y: (590 + x / 1.309, 360 + y / 1.309)
    m = Model(dict(face=(im, (590, 360, 1030, 940), (0, 0, 776, 1024))))
    n, k = 13, 48; r, a = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 2 * np.pi, k + 1), indexing='ij'); cx, cy = S(346, 380); px = cx + r * np.cos(a) * 200 / 1.309; py = cy - r * np.sin(a) * 322 / 1.309 - r * np.cos(a) * 6
    x, y = r * np.cos(a), r * np.sin(a); boss = np.clip((.27 - r) / .05, 0, 1) * .035 - np.clip((.1 - r) / .03, 0, 1) * .05; band = np.clip((.17 - np.minimum(np.abs(x), np.abs(y))) / .03, 0, 1) * .022; R = .5
    m.grid(np.stack([x * R + .25, y * R, .36 + np.maximum(boss, band * (r > .1))], -1), m.uv('face', px, py)); f = np.abs(np.linspace(-1, 1, k + 1) * 4 % 2 - 1); stone = ('face', *S(420, 470), *S(515, 560))
    rim = np.array([[[np.cos(t) * q + .25, np.sin(t) * q, z] for t in a[0]] for q, z in ((R, .36), (R * 1.02, .34), (R * 1.02, .23), (R, .21))]); m.grid(rim, m.patch(stone, np.repeat(f[None], 4, 0), np.repeat(np.array([0, .2, .8, 1])[:, None], k + 1, 1))); back = np.stack([x * R + .25, y * R, x * 0 + .21], -1); m.grid(back, m.patch(stone, np.abs(x), np.abs(y)), flip=True)
    leather = ('face', *S(60, 640), *S(100, 700)); iron = ('face', *S(70, 350), *S(112, 425))
    for c, h in (([.25, .5, .285], [.085, .03, .1]), ([.25, -.5, .285], [.085, .03, .1]), ([.75, 0, .285], [.03, .085, .1]), ([-.25, 0, .285], [.03, .085, .1])): m.box(c, h, iron)
    m.lean(18); m.grip(.11, leather, iron); m.save('stepan-shield', 200, metal=.1, rough=.85, meta={'tip': [0, 0, .4]})
    T = lambda x, y: (60 + (x - 590) * 340 / 404, 220 + y * 640 / 760); m = Model(dict(head=(im, (*map(int, T(600, 25)), *map(int, T(925, 240))), (0, 0, 1024, 720)), haft=(im, (*map(int, T(745, 220)), *map(int, T(850, 730))), (0, 730, 200, 294)), stone=(im, (*map(int, T(615, 75)), *map(int, T(690, 215))), (300, 730, 300, 294))))
    wood, steel, stone = ('haft', *T(772, 290), *T(808, 360)), ('head', *T(725, 80), *T(745, 200)), ('stone', *T(622, 85), *T(685, 205)); m.lathe([[0, -.3], [.06, -.3], [.07, -.27], [.07, -.21], [.05, -.19], [.042, -.18], [.042, .42], [.055, .43], [.065, .5], [.065, .53]], wood, 14); m.lathe([[0, -.302], [.063, -.302], [.074, -.27], [.074, -.21], [.05, -.188]], steel, 14)
    z0, z1, hx = .5, .76, .27; front = np.array([[[xx, 0, z] for xx in np.linspace(-hx, hx, 9)] for z in (z1, z0)]); ux = np.linspace(T(624, 0)[0], T(900, 0)[0], 9); uz = np.array([T(0, 76)[1], T(0, 208)[1]]); th = .125 + .012 * (np.abs(np.linspace(-1, 1, 9)) > .3)
    for sg in (1, -1): g = front.copy(); g[..., 1] = -sg * th; m.grid(g, m.uv('head', np.repeat(ux[None] if sg > 0 else ux[None, ::-1], 2, 0), np.repeat(uz[:, None], 9, 1)), out=(0, 0, .63))
    for z, fl in ((z1, True), (z0, False)): g = np.array([[[xx, sg * t, z] for xx, t in zip(np.linspace(-hx, hx, 9), th)] for sg in (-1, 1)]); m.grid(g, m.uv('head', np.repeat(ux[None], 2, 0), np.repeat(uz[:, None], 9, 1)), out=(0, 0, .63))
    for sg in (1, -1): g = np.array([[[sg * hx, y, z] for y in (-th[0], th[0])] for z in (z1, z0)]); m.grid(g, m.patch(stone, np.array([[0, 1], [0, 1]]), np.array([[0, 0], [1, 1]])), out=(0, 0, .63))
    m.lathe([[.06, .755], [.06, .79], [0, .8]], steel, 12); m.save('stepan-mace', 200, metal=.25, rough=.7, meta={'tip': [0, 0, .75]})


def marta():
    """Stitch-9's long syringe. The card is turned so that the axis lies level; every ring of it takes its own strip of the picture, front and back alike.
    st: x along the axis, top and bottom edge, in the turned picture; `take` is where the paint comes from when a glove covers the place."""
    c = Image.new('RGBA', (900, 1180)); c.paste(Image.open(H + 'marta.webp').convert('RGBA')); im = c.rotate(-42.669, resample=Image.BICUBIC, center=(75, 640), translate=(-25, -440)).crop((0, 0, 860, 400)).resize((1720, 800), Image.LANCZOS)
    m = Model(dict(all=(im, (40, 200, 1720, 460), (0, 0, 1680, 260))), (1680, 260)); m.fire = 1; Q = 1200.; zero = 570; n = 18; a = np.linspace(0, 2 * np.pi, n + 1)
    def ring(x0, t0, b0, x1, t1, b1, take=None, r=(1, 1)):
        g, uv = np.zeros((2, n + 1, 3)), np.zeros((2, n + 1, 2))
        for k, (x, t, b, s) in enumerate(((x0, t0, b0, r[0]), (x1, t1, b1, r[1]))):
            h = (b - t) / 2; g[k, :, 0] = np.sin(a) * h * s / Q; g[k, :, 1] = np.cos(a) * h * s / Q; g[k, :, 2] = (x - zero) / Q
            px, pt, pb = (x, t, b) if take is None else take[k]; uv[k] = m.uv('all', np.full(n + 1, px), (pt + pb) / 2 - np.cos(a) * (pb - pt) / 2 * .93)
        m.grid(g, uv, out=(0, 0, ((x0 + x1) / 2 - zero) / Q) if abs(x1 - x0) > 3 else None, flip=abs(x1 - x0) <= 3 and (b1 - t1) * r[1] < (b0 - t0) * r[0])
    knob = [(46, 390, 398), (58, 356, 432), (80, 345, 446), (110, 343, 446), (140, 354, 434), (162, 364, 422)]
    for p, q in zip(knob[:-1], knob[1:]): ring(*p, *q)
    ring(164, 358, 422, 244, 355, 420); ring(244, 355, 420, 245, 366, 404)
    ring(245, 364, 405, 470, 352, 398, r=(1.5, 1.5)); ring(470, 352, 398, 662, 352, 398, take=((262, 364, 404), (468, 353, 398)), r=(1.4, 1.4))
    ring(662, 338, 404, 704, 322, 424); ring(704, 322, 424, 706, 292, 440); ring(706, 292, 440, 772, 292, 440); ring(772, 299, 434, 834, 299, 434); ring(834, 292, 436, 850, 292, 436); ring(850, 300, 428, 1118, 298, 428)
    ring(1118, 298, 428, 1120, 284, 446); ring(1120, 284, 446, 1150, 284, 446); ring(1150, 290, 442, 1194, 290, 442); ring(1194, 284, 448, 1216, 288, 450); ring(1216, 288, 450, 1218, 340, 402)
    ring(1218, 340, 402, 1392, 340, 402, take=((262, 364, 404), (468, 353, 398)), r=(1.05, 1.05)); ring(1392, 340, 402, 1394, 350, 452, r=(1.05, .9))
    ring(1394, 350, 452, 1434, 350, 452, r=(.9, .9)); ring(1434, 354, 446, 1450, 354, 446, r=(.9, .9)); ring(1450, 360, 442, 1500, 384, 426, r=(.9, .9)); ring(1500, 388, 416, 1546, 390, 412); ring(1546, 396, 406, 1702, 399, 402)
    # the hose of the card is left out: the front hand closes just there, and it came out between the fingers
    m.save('marta-syringe', 60, meta={'tip': [0, 0, .94], 'sup': [0, 0, .62]})


ALL = dict(bohdan=bohdan, halyna=halyna, marta=marta, vovk=vovk, bila=bila)
for one in sys.argv[2:] or [*ALL, 'stepan']: ALL[one]() if one in ALL else stepan(sys.argv[1])  # gear.py <stepan's picture> [which ones]
