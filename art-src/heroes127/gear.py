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
    # v139: the bell is a real one, so the plate behind it is bare: its outline on the card is filled with the dark panel of the arch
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


def wrap(c=(66, 44, 36), turn=21, slant=.22):
    """A handle bound with a strip of leather: slanting turns, dark between them."""
    y, x = np.mgrid[0:256, 0:128].astype(float); t = (y + x * slant) / turn % 1; r = np.random.default_rng(7).normal(0, 5, (256, 128, 1)); v = .45 + .75 * np.sin(np.pi * np.clip(t * 1.12, 0, 1)) ** .6
    return Image.fromarray(np.clip(v[..., None] * np.array(c) + r, 0, 255).astype(np.uint8))


def lamp():
    """The light in the cage of the mace: a bright core that sinks into deep blue at both ends, with veins, not one flat colour."""
    y, x = np.mgrid[0:64, 0:64] / 63.; k = np.exp(-((y - .5) / .24) ** 2) * (.55 + .45 * np.abs(np.sin(x * np.pi * 3 + 2 * np.sin(y * 7)))); a, b = np.array([26, 118, 146.]), np.array([92, 214, 226.])
    return Image.fromarray((a + (b - a) * k[..., None]).astype(np.uint8))


def lens():
    """The round glass at the end of it: bright in the middle, a deep blue rim. Down the picture: from the rim to the middle."""
    y = np.mgrid[0:64, 0:64][0] / 63.; a, b = np.array([22, 104, 130.]), np.array([128, 228, 236.]); k = np.clip(y / .45, 0, 1) ** 1.3
    return Image.fromarray((a + (b - a) * k[..., None]).astype(np.uint8))


def halyna():
    # the picture is the old card, kept here: the new card shows the shield from another side, and a cut by these lines falls off it
    im = Image.open(os.path.dirname(os.path.abspath(__file__)) + '/halyna-card.webp').convert('RGBA'); S = lambda p: [((y - 34) / 1195, 506 + (x - 570) / 1.24, 40 + y / 1.24) for y, x in p]
    m = Model(dict(face=(im, (560, 60, 730, 1040), (0, 0, 340, 1024)), mace=(im, (40, 520, 300, 760), (360, 0, 512, 472)))); m.fire = 1
    nr, nc = 61, 33; v, u = np.meshgrid(np.linspace(0, 1, nr), np.linspace(0, 1, nc), indexing='ij')
    L = line(S([(36, 808), (60, 785), (100, 757), (165, 734), (172, 700), (200, 676), (260, 654), (410, 652), (585, 652), (600, 670), (1040, 671), (1130, 730), (1212, 798), (1228, 815)]), v); C = line(S([(34, 815), (200, 818), (350, 828), (490, 839), (640, 839), (1229, 833)]), v); k = np.abs(2 * u - 1)
    px = C[..., 0] + (L[..., 0] - C[..., 0]) * k; py = C[..., 1] + (L[..., 1] - C[..., 1]) * k; hw = (C[..., 0] - L[..., 0]) * .0023; X = (2 * u - 1) * hw; Y = .62 - 1.70 * v
    boss = np.clip(1 - (np.hypot(X, Y + .032) / .17) ** 4, 0, 1); Z = .36 - .9 * X ** 2 + .035 * boss
    m.slab(X + .2, Y, Z, m.uv('face', px, py), np.ones((nr - 1, nc - 1), bool), .05, ('face', 588, 620, 600, 860), ('face', 584, 560, 592, 800)); m.lean(18); m.grip(.2, ('mace', 178, 600, 205, 625), ('face', 578, 380, 590, 400)); m.save('halyna-shield', 60, meta={'tip': [0, 0, .4]})
    m = Model(dict(mace=(im, (40, 520, 300, 760), (0, 0, 1024, 945)), lamp=(lamp(), (0, 0, 64, 64), (0, 960, 64, 64)), lens=(lens(), (0, 0, 64, 64), (80, 960, 64, 64)), iron=(worn((108, 104, 106), (.08, .92), 3), (0, 0, 128, 128), (160, 956, 68, 68)))); steel, leather, cyan = ('iron', 4, 4, 124, 124), ('mace', 135, 603, 158, 622), ('lamp', 2, 2, 62, 62)
    m.lathe([[0, -.27], [.05, -.27], [.07, -.23], [.05, -.18], [.04, -.17], [.04, .3], [.055, .32], [.06, .38], [.05, .4], [.05, .44]], leather, 14); m.lathe([[0, -.272], [.052, -.272], [.072, -.23], [.052, -.18]], steel, 14); m.lathe([[.042, .3], [.066, .32], [.066, .38], [.05, .41]], steel, 14)
    core, glass = ('lamp', 2, 20, 62, 44), ('lens', 2, 2, 62, 62)
    m.lathe([[.05, .40], [.088, .44], [.104, .47], [.104, .70]], core, 24); m.lathe([[.10, .43], [.118, .445], [.118, .475], [.10, .49]], steel, 24)
    for i in range(6):  # six heavy blocks close together, the light only in the slots between them
        a = i * np.pi / 3; e, f = np.array([np.cos(a), np.sin(a), 0]), np.array([-np.sin(a), np.cos(a), 0]); o = (0, 0, .58)
        out = [(.100, .485, .046), (.150, .485, .062), (.172, .515, .070), (.172, .665, .070), (.145, .715, .060), (.100, .715, .046)]
        A = np.array([[e * r + f * w * sg + [0, 0, z] for r, z, w in out] for sg in (-1, 1)]); c_ = e * .13 + np.array([0, 0, .6])
        for q in range(5): m.grid(A[:, q:q + 2], m.patch(steel, np.array([[.1, .9]] * 2), np.array([[.1] * 2, [.9] * 2])), out=c_)
        for sg in (0, 1): m.grid(np.array([A[sg, :3], A[sg, 5:2:-1]]), m.patch(steel, np.array([[0, .4, .8]] * 2), np.array([[0] * 3, [1] * 3])), out=c_)
        m.grid(np.array([[e * .1735 + f * w * sg + [0, 0, z] for w in (-.010, .010)] for z in (.54, .64) for sg in (1,)]), m.patch(core, np.array([[0, 1]] * 2), np.array([[0, 0], [1, 1]])), out=c_)
    m.lathe([[.10, .70], [.125, .715], [.125, .75], [.112, .765], [.090, .765], [.084, .75]], steel, 28); m.lathe([[.086, .752], [.060, .768], [0, .776]], glass, 28)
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
    m = Model(dict(face=(im, (590, 360, 1030, 940), (0, 0, 776, 1024)), iron=(worn((74, 70, 72), (.1, .9), 4), (0, 0, 128, 128), (780, 0, 128, 128))))
    n, k = 13, 48; r, a = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 2 * np.pi, k + 1), indexing='ij'); cx, cy = S(346, 380); px = cx + r * np.cos(a) * 200 / 1.309; py = cy - r * np.sin(a) * 322 / 1.309 - r * np.cos(a) * 6
    x, y = r * np.cos(a), r * np.sin(a); boss = np.clip((.27 - r) / .05, 0, 1) * .035 - np.clip((.1 - r) / .03, 0, 1) * .05; band = np.clip((.17 - np.minimum(np.abs(x), np.abs(y))) / .03, 0, 1) * .022; R = .56
    m.grid(np.stack([x * R + .25, y * R, .36 + np.maximum(boss, band * (r > .1))], -1), m.uv('face', px, py)); f = np.abs(np.linspace(-1, 1, k + 1) * 8 % 2 - 1); stone = ('face', *S(420, 470), *S(515, 560))
    rim = np.array([[[np.cos(t) * q + .25, np.sin(t) * q, z] for t in a[0]] for q, z in ((R, .36), (R * 1.02, .34), (R * 1.02, .23), (R, .21))]); m.grid(rim, m.patch(stone, np.repeat(f[None], 4, 0), np.repeat(np.array([0, .2, .8, 1])[:, None], k + 1, 1))); back = np.stack([x * R + .25, y * R, x * 0 + .21], -1); m.grid(back, m.patch(stone, np.abs(x), np.abs(y)), flip=True)
    leather = ('face', *S(60, 640), *S(100, 700)); iron = ('face', *S(70, 350), *S(112, 425))
    strap = ('iron', 4, 4, 124, 124)
    for c, h in (([.25, R, .29], [.098, .016, .092]), ([.25, -R, .29], [.098, .016, .092]), ([.25 + R, 0, .29], [.016, .098, .092]), ([.25 - R, 0, .29], [.016, .098, .092])): m.box(c, h, strap)  # the straps bent over the rim, close to the stone
    m.lean(18); m.grip(.11, leather, iron); m.save('stepan-shield', 200, metal=.1, rough=.85, meta={'tip': [0, 0, .4]})
    T = lambda x, y: (60 + (x - 590) * 340 / 404, 220 + y * 640 / 760); m = Model(dict(head=(im, (*map(int, T(600, 25)), *map(int, T(925, 240))), (0, 0, 1024, 720)), haft=(im, (*map(int, T(745, 220)), *map(int, T(850, 730))), (0, 730, 200, 294)), stone=(im, (*map(int, T(615, 75)), *map(int, T(690, 215))), (300, 730, 300, 294)), wrap=(wrap(), (0, 0, 128, 256), (640, 730, 128, 290))))
    wood, steel, stone = ('wrap', 2, 2, 126, 254), ('head', *T(725, 80), *T(745, 200)), ('stone', *T(622, 85), *T(685, 205)); m.lathe([[0, -.3], [.06, -.3], [.07, -.27], [.07, -.21], [.05, -.19], [.042, -.18], [.042, .42], [.055, .43], [.065, .5], [.065, .53]], wood, 14); m.lathe([[0, -.302], [.063, -.302], [.074, -.27], [.074, -.21], [.05, -.188]], steel, 14)
    z0, z1, hx = .52, .745, .225; front = np.array([[[xx, 0, z] for xx in np.linspace(-hx, hx, 9)] for z in (z1, z0)]); ux = np.linspace(T(624, 0)[0], T(900, 0)[0], 9); uz = np.array([T(0, 76)[1], T(0, 208)[1]]); th = .108 + .010 * (np.abs(np.linspace(-1, 1, 9)) > .3)
    for sg in (1, -1): g = front.copy(); g[..., 1] = -sg * th; m.grid(g, m.uv('head', np.repeat(ux[None] if sg > 0 else ux[None, ::-1], 2, 0), np.repeat(uz[:, None], 9, 1)), out=(0, 0, .63))
    for z, fl in ((z1, True), (z0, False)): g = np.array([[[xx, sg * t, z] for xx, t in zip(np.linspace(-hx, hx, 9), th)] for sg in (-1, 1)]); m.grid(g, m.uv('head', np.repeat(ux[None], 2, 0), np.repeat(uz[:, None], 9, 1)), out=(0, 0, .63))
    for sg in (1, -1): g = np.array([[[sg * hx, y, z] for y in (-th[0], th[0])] for z in (z1, z0)]); m.grid(g, m.patch(stone, np.array([[0, 1], [0, 1]]), np.array([[0, 0], [1, 1]])), out=(0, 0, .63))
    m.lathe([[.06, .74], [.06, .775], [0, .785]], steel, 12); m.save('stepan-mace', 200, metal=.25, rough=.7, meta={'tip': [0, 0, .75]})


def marta():
    """Stitch-9's long syringe. The card is turned so that the axis lies level; every ring of it takes its own strip of the picture, front and back alike.
    st: x along the axis, top and bottom edge, in the turned picture; `take` is where the paint comes from when a glove covers the place."""
    c = Image.new('RGBA', (900, 1180)); c.paste(Image.open(H + 'marta.webp').convert('RGBA')); im = c.rotate(-42.669, resample=Image.BICUBIC, center=(75, 640), translate=(-25, -440)).crop((0, 0, 860, 400)).resize((1720, 800), Image.LANCZOS)
    m = Model(dict(all=(im, (40, 200, 1720, 460), (0, 0, 1680, 260))), (1680, 260)); m.fire = 1; Q = 1200.; zero = 640; n = 18; a = np.linspace(0, 2 * np.pi, n + 1)
    def ring(x0, t0, b0, x1, t1, b1, take=None, r=(1, 1)):
        g, uv = np.zeros((2, n + 1, 3)), np.zeros((2, n + 1, 2))
        for k, (x, t, b, s) in enumerate(((x0, t0, b0, r[0]), (x1, t1, b1, r[1]))):
            h = (b - t) / 2 * (1.14 if 655 < min(x0, x1) and max(x0, x1) < 1219 else 1); g[k, :, 0] = np.sin(a) * h * s / Q; g[k, :, 1] = np.cos(a) * h * s / Q; g[k, :, 2] = (x - zero) / Q
            px, pt, pb = (x, t, b) if take is None else take[k]; uv[k] = m.uv('all', np.full(n + 1, px), (pt + pb) / 2 - np.cos(a) * (pb - pt) / 2 * .93)
        m.grid(g, uv, out=(0, 0, ((x0 + x1) / 2 - zero) / Q + (0 if abs(x1 - x0) > 3 else -1 if (b1 - t1) * r[1] < (b0 - t0) * r[0] else 1)))
    knob = [(46, 390, 398), (58, 356, 432), (80, 345, 446), (110, 343, 446), (140, 354, 434), (162, 364, 422)]
    for p, q in zip(knob[:-1], knob[1:]): ring(*p, *q)
    ring(164, 358, 422, 244, 355, 420); ring(244, 355, 420, 245, 366, 404)
    ring(245, 364, 405, 470, 352, 398, r=(1.5, 1.5)); ring(470, 352, 398, 662, 352, 398, take=((262, 364, 404), (468, 353, 398)), r=(1.4, 1.4))
    ring(662, 338, 404, 704, 322, 424); ring(704, 322, 424, 706, 292, 440); ring(706, 292, 440, 772, 292, 440); ring(772, 299, 434, 834, 299, 434); ring(834, 292, 436, 850, 292, 436); ring(850, 300, 428, 1118, 298, 428)
    ring(1118, 298, 428, 1120, 284, 446); ring(1120, 284, 446, 1150, 284, 446); ring(1150, 290, 442, 1194, 290, 442); ring(1194, 284, 448, 1216, 288, 450); ring(1216, 288, 450, 1218, 340, 402)
    ring(1218, 340, 402, 1392, 340, 402, take=((262, 364, 404), (468, 353, 398)), r=(1.05, 1.05)); ring(1392, 340, 402, 1394, 350, 452, r=(1.05, .9))
    ring(1394, 350, 452, 1434, 350, 452, r=(.9, .9)); ring(1434, 354, 446, 1450, 354, 446, r=(.9, .9)); ring(1450, 360, 442, 1500, 384, 426, r=(.9, .9)); ring(1500, 388, 416, 1546, 390, 412); ring(1546, 396, 406, 1702, 399, 402)
    # the hose of the card is left out: the front hand closes just there, and it came out between the fingers
    m.save('marta-syringe', 60, meta={'tip': [0, 0, .885], 'sup': [0, 0, .58]})


def tube(m, pts, r, box, seg=8, n=40):
    """A round hose or bar through points (x, y, z), smooth between them."""
    pts = np.array(pts, float); t = np.linspace(0, len(pts) - 1, n); i = np.clip(t.astype(int), 0, len(pts) - 2); f = (t - i)[:, None]; g = lambda k: pts[np.clip(k, 0, len(pts) - 1)]
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); P3 = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3); T = np.gradient(P3, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    s = np.cross(T, [1., .13, .07]); s /= np.linalg.norm(s, axis=1, keepdims=True); q = np.cross(T, s); w = np.linspace(0, 2 * np.pi, seg + 1); G = P3[:, None] + r * (s[:, None] * np.cos(w)[None, :, None] + q[:, None] * np.sin(w)[None, :, None])
    m.grid(G, m.patch(box, np.repeat(np.abs(np.linspace(-1, 1, seg + 1))[None], n, 0), np.repeat(np.linspace(0, 1, n)[:, None], seg + 1, 1)), flip=True)


def cut(m, name, poly, depth, at, bevel=5, inset=5):
    """A part cut out of the card's side view (its outline in the picture), as thick as depth on both sides, the edges taken off; at(x, y) gives its (y, z)."""
    p = np.array(poly, float); ar = (p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]).sum(); p = p if ar > 0 else p[::-1]; n = len(p); e = np.roll(p, -1, 0) - p; nr = np.stack([e[:, 1], -e[:, 0]], -1); nr /= np.linalg.norm(nr, axis=1, keepdims=True); vn = nr + np.roll(nr, 1, 0); vn /= np.maximum((vn * vn).sum(1, keepdims=True) / 2, .5)
    inn = p - vn * inset; tri = ears(inn); q = np.arange(n); w = (q + 1) % n; k = m.k
    def P3(pts, d): yz = np.array([at(x, y) for x, y in pts]); return np.stack([np.full(n, d * k), yz[:, 0], yz[:, 1]], -1)
    for sg in (1, -1):
        A, B, C = P3(inn, sg * depth), P3(p, sg * (depth - bevel)), P3(p, 0); c = np.array([0, *np.mean([at(x, y) for x, y in p], 0)]); u = m.uv(name, inn[:, 0], inn[:, 1])
        a, b, d = A[tri[0]]; fl = np.cross(b - a, d - a)[0] * sg < 0; m.add(A, u, tri[:, ::-1] if fl else tri)
        for X, Y in ((A, B), (B, C)):
            for i in range(n):  # every wall on its own, so the edges stay sharp
                j = w[i]; V = np.array([X[i], X[j], Y[i], Y[j]]); nn = np.cross(V[1] - V[0], V[2] - V[0]); o = np.array([sg * .3 * (X is A), *(np.array(at(*(p[i] + nr[i]))) - np.array(at(*p[i]))) / k]); T = np.array([[0, 1, 2], [2, 1, 3]]); m.add(V, u[[i, j, i, j]], T if nn @ o > 0 else T[:, ::-1])


def yarko():
    """v140: Skarn's harpoon gun: the card turned until the barrel lies level, its side view on every part; where his gloves lie, more of the same wood and steel."""
    C = Image.open(H + 'yarko.webp').convert('RGBA'); k = 2390 / C.height; C = C.resize((round(C.width * k), 2390), Image.LANCZOS).rotate(8.3, center=(892, 920), resample=Image.BICUBIC).crop((800, 660, 2300, 1300)); a = np.asarray(C.convert('RGB')).astype(float).copy()
    rng = np.random.default_rng(5); noise = lambda h, w: np.asarray(Image.fromarray((rng.random((h // 3 + 1, w // 3 + 1)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(float)[..., None] / 255 - .5
    a[352:480, 535:850] = np.linspace(1.1, .55, 128)[:, None, None] * np.array([52, 47, 46]) + noise(128, 315) * 16; a[345:353, 535:850] = [96, 84, 74]; a[344:346, 535:850] = [30, 27, 27]  # the fore-end under the glove
    a[330:500, 190:345] = np.linspace(1.05, .7, 170)[:, None, None] * np.array([84, 58, 43]) + noise(170, 155) * 30  # the grip in the fist
    for y in range(352, 480, 22): a[y:y + 5, 190:345] *= .55
    a[196:246, 92:215] = np.where((a[196:246, 92:215, :1] - a[196:246, 92:215, 2:]) > 25, 66 + noise(50, 123) * 20, a[196:246, 92:215])  # a red glint on the stock
    l = a.mean(-1); hot = (a.max(-1) - a.min(-1) < 45) & (l > 80); hot[:, 1220:] = False; a *= np.where(hot, (80 + (l - 80) * .35) / np.maximum(l, 1), 1)[..., None]; a[:, 300:372] *= np.where(a[:, 300:372].max(-1) - a[:, 300:372].min(-1) < 60, .8, 1)[..., None]  # the lights of the card, or they lie in stripes over the top
    a[450:500, 1250:1480] = np.linspace(92, 62, 50)[:, None, None] * np.array([1, .97, .96]) + noise(50, 230) * 8  # bare steel for the plain rounds
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); m = Model(dict(gun=(im, (0, 140, 1500, 500), (0, 0, 1500, 360))), size=(1500, 440)); K = m.k = 1.3 * 1.75 / 1435; L_ = 1.86 / 1435; at = lambda x, y: ((400 - y) * K, (x - 265) * L_); g = lambda *b: ('gun', *b)
    def turn(prof, c, lo=None, hi=None, seg=20, plain=None):  # a round part: [x, radius]; the card's side view on both sides
        for (x0, r0), (x1, r1) in zip(prof[:-1], prof[1:]):
            w = np.linspace(0, 2 * np.pi, seg + 1); G = np.array([[[r * np.cos(t) * K, *at(x, c - r * np.sin(t))] for t in w] for x, r in ((x0, r0), (x1, r1))]); R = max(r0, r1); e = 3 * (abs(x1 - x0) < 1)
            uv = m.patch(plain, np.array([np.abs(np.linspace(-1, 1, seg + 1))] * 2), np.array([[.1] * (seg + 1), [.9] * (seg + 1)])) if plain else m.uv('gun', np.array([[x0 - e] * (seg + 1), [x1 + e] * (seg + 1)]), np.array([c - .93 * r * np.sin(w) for r in (r0, r1)]))
            m.grid(G, uv, flip=True)
    steel, dark, lamp = g(1256, 454, 1474, 496), g(1015, 325, 1028, 340), g(425, 270, 540, 290)
    cut(m, 'gun', [(64, 268), (105, 240), (165, 206), (350, 206), (350, 338), (130, 338), (66, 316)], 44, at)
    cut(m, 'gun', [(238, 328), (335, 328), (300, 488), (203, 488)], 26, at, 9, 9)
    tube(m, [[0, *at(x, y)] for x, y in ((345, 335), (384, 372), (380, 430), (345, 474), (262, 480))], 9 * K, steel)
    turn([(338, 0), (338, 66), (352, 70), (366, 70), (368, 64), (575, 64), (577, 69), (592, 69), (594, 60), (640, 60), (642, 65), (755, 65), (757, 72), (803, 72), (805, 65), (902, 65), (904, 73), (938, 75)], 273)
    c = 288; turn([(936, 60), (936, 104), (944, 114), (992, 114), (1008, 104), (1008, 76)], c, plain=steel, seg=28); turn([(1008, 76), (960, 70), (960, 0)], c, plain=dark, seg=20); turn([(985, 76), (1010, 74), (1010, 69), (985, 67)], c, plain=lamp, seg=20)
    turn([(960, 28), (1052, 28), (1054, 25), (1145, 25), (1147, 28), (1196, 28), (1198, 34), (1238, 34), (1240, 24), (1262, 24), (1262, 0)], 287, seg=14)
    head = [(1249, 162), (1318, 170), (1400, 196), (1452, 226), (1496, 268), (1440, 322), (1370, 366), (1300, 394), (1228, 412), (1290, 368), (1342, 306), (1256, 316), (1256, 256), (1382, 240), (1330, 206), (1290, 188)]; cut(m, 'gun', head, 15, at, 13, 9); turn([(1254, 32), (1300, 32), (1440, 14), (1480, 0)], 284, seg=8)
    cut(m, 'gun', [(484, 346), (832, 340), (862, 430), (845, 446), (800, 470), (522, 470), (500, 440)], 46, at, 12, 9); turn([(384, 0), (384, 22), (915, 22), (915, 0)], 404, plain=steel, seg=12)
    turn([(232, 0), (232, 14), (705, 14), (705, 0)], 184, seg=10); [cut(m, 'gun', q, 22, at) for q in ([(216, 166), (232, 152), (262, 152), (272, 172), (272, 210), (218, 210)], [(412, 168), (436, 168), (440, 210), (408, 210)], [(526, 170), (552, 170), (556, 210), (522, 210)], [(628, 184), (640, 174), (694, 174), (702, 190), (702, 212), (628, 212)])]
    for sd in (-1, 1): m.lathe([[0, -8 * K], [28 * K, -8 * K], [28 * K, 5 * K], [20 * K, 8 * K], [0, 8 * K]], steel, 14, at=(sd * 44 * K, *at(88, 290)), axis=0)
    tube(m, [[-x * K, *at(u, v)] for x, u, v in ((62, 772, 292), (76, 850, 345), (92, 930, 392), (118, 985, 398), (100, 1050, 392), (62, 1110, 345), (38, 1150, 300), (20, 1200, 258))], 9 * K, g(868, 318, 880, 326), n=48)
    m.save('yarko-harpoon', 60, metal=.3, rough=.55, meta={'tip': [0, *at(1497, 272)], 'sup': [0, *at(700, 462)]})


def worn(rgb, lines=(), seed=2):
    """A plain metal with wear: blotches, scratches, darker grooves across; light on one side, for a round part."""
    r = np.random.default_rng(seed); soft = lambda n: np.asarray(Image.fromarray((r.random((n, n)) * 255).astype(np.uint8)).resize((128, 128), Image.BICUBIC)).astype(float) / 255 - .5
    v = 1 + .30 * soft(7) + .22 * soft(20) + .12 * soft(64); v *= np.linspace(1.2, .72, 128)[None]; y = np.linspace(0, 1, 128)[:, None]
    for q in lines: v *= 1 - .6 * np.exp(-((y - q) / .012) ** 2) + .25 * np.exp(-((y - q - .03) / .012) ** 2)
    return Image.fromarray(np.clip(v[..., None] * np.array(rgb), 0, 255).astype(np.uint8))


def tablet(k):
    """The glowing tablet of MR-10's other hand: the pane of the card laid square, in a bar that the fist closes round."""
    C = Image.open(H + 'myron.webp').convert('RGB'); C = C.resize((round(C.width * k), 2390), Image.LANCZOS); a = [(0, 0), (320, 0), (320, 320), (0, 320)]; b = [(84, 392), (292, 408), (420, 672), (196, 640)]
    M = np.array([r for (x, y), (u, v) in zip(a, b) for r in ([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y])], float); pane = C.transform((320, 320), Image.PERSPECTIVE, np.linalg.solve(M, np.array(b, float).ravel()), Image.BICUBIC)
    pane.paste(pane.crop((170, 0, 320, 130)).rotate(180), (0, 190), Image.linear_gradient('L').resize((150, 130)).point(lambda v: min(255, v * 4)))  # the fingers of the card
    m = Model(dict(pane=(pane, (0, 0, 320, 320), (0, 0, 480, 480)), wood=(worn((78, 74, 74), (.12, .5, .88)), (0, 0, 128, 128), (0, 484, 28, 28)), brass=(worn((100, 78, 54)), (0, 0, 128, 128), (60, 484, 28, 28)), edge=(Image.new('RGB', (8, 8), (70, 205, 232)), (0, 0, 8, 8), (30, 490, 20, 20))), size=(512, 512)); wood, brass, edge = ('wood', 6, 6, 122, 122), ('brass', 6, 6, 122, 122), ('edge', 1, 1, 7, 7)
    w, h, t = .27, .25, .014; x0 = -.07
    for sg in (1, -1): g = np.array([[[x0 - 2 * w * i, h * (1 - 2 * j), sg * t] for i in (0, 1)] for j in (0, 1)]); m.grid(g, m.uv('pane', np.array([[0, 320]] * 2), np.array([[0] * 2, [320] * 2])), out=(x0 - w, 0, 0))
    for c, s in (((x0 - w, h, 0), (w, .006, t)), ((x0 - w, -h, 0), (w, .006, t)), ((x0 - 2 * w, 0, 0), (.006, h, t))): m.box(c, s, edge)
    m.lathe([[0, -.30], [.042, -.30], [.042, .30], [0, .30]], wood, 16, axis=1)
    for sg in (-1, 1):  # the bar's bronze ends, the clamps on the pane
        m.lathe([[r, sg * z] for r, z in ([0, .35], [.034, .35], [.056, .335], [.056, .285], [.043, .275])][::sg], brass, 16, axis=1); m.box([-.055, sg * .22, 0], [.055, .03, .026], wood); m.box([-.115, sg * .22, 0], [.022, .042, .032], brass)
    for box, dx, dy in ((edge, .10, -.62), (wood, .03, -.55)): tube(m, [[0, -.33, 0], [.02 + dx * .4, -.45, .01], [dx - .06, dy, .02], [-.16, dy + .06, .015], [-.24, -.40, .01], [-.25, -h + .01, 0]], .0075, box, n=36)  # its cables
    m.save('myron-tablet', 30, metal=.1, rough=.4, meta={'tip': [0, 0, .1]})


def myron():
    """v140: MR-10's blaster: the card turned until it points straight down; its tube, gears, drum and lens on round parts, the same on both sides."""
    C = Image.open(H + 'myron.webp').convert('RGBA'); k = 2390 / C.height; C = C.resize((round(C.width * k), 2390), Image.LANCZOS).rotate(43.4, center=(1055, 1125), resample=Image.BICUBIC).crop((900, 780, 1300, 1480)).convert('RGB')
    m = Model(dict(gun=(C, (0, 0, 400, 700), (0, 0, 585, 1024)), brass=(worn((96, 76, 54), (.30, .72)), (0, 0, 128, 128), (590, 100, 105, 105)), black=(Image.new('RGB', (8, 8), (24, 22, 24)), (0, 0, 8, 8), (600, 0, 32, 32)), lamp=(Image.new('RGB', (8, 8), (90, 214, 236)), (0, 0, 8, 8), (640, 0, 32, 32))), size=(700, 1024)); K = m.k = .00172; ax = .285; Z = lambda v: (v - 415) * K
    # places in the picture: u, v of the turned card less (200, 280)
    g = lambda *b: ('gun', *b); bronze, steel, ribs, rail, glass, dark, lamp = ('brass', 2, 2, 126, 126), g(72, 205, 98, 400), g(256, 235, 334, 420), g(70, 190, 100, 420), g(116, 222, 236, 366), ('black', 1, 1, 7, 7), ('lamp', 1, 1, 7, 7)
    R = lambda prof, box, seg=20, wrap=1: m.lathe([[r * K, Z(v)] for r, v in prof], box, max(seg, 32), at=(0, ax, 0), twist=np.pi / 2 if wrap < 0 else 0, wrap=abs(wrap))
    R([[0, 478], [66, 478], [66, 660], [0, 660]], dark, 16); R([[70, 498], [70, 656]], glass, 20)
    for a, b, r in ((478, 502, 82), (650, 678, 82)): R([[0, a], [r - 6, a], [r, a + 5], [r, b - 5], [r - 6, b], [0, b]], bronze, 20)
    R([[0, 676], [112, 676], [122, 684], [122, 728], [112, 734]], steel, 24); R([[112, 734], [130, 738], [130, 776], [118, 786], [104, 786]], bronze, 24); R([[100, 786], [100, 812], [108, 816], [108, 872], [98, 884], [76, 884], [70, 850]], bronze, 24); R([[72, 852], [46, 846], [46, 862], [40, 862]], dark, 20); R([[44, 856], [32, 870], [14, 877], [0, 878]], g(174, 568, 181, 606), 16)
    for sg, box, h in ((1, rail, 24), (-1, ribs, 40)):  # the rail above, the ribbed pack below
        lo, hi = 74, 74 + (34 if sg > 0 else 46); m.box([0, ax + sg * (lo + hi) / 2 * K, Z(588)], [h * K, (hi - lo) / 2 * K, 108 * K], box)
        if sg < 0: [m.box([0, ax - (hi + 5) * K, Z(v)], [(h + 4) * K, 7 * K, 7 * K], bronze) for v in (490, 588, 686)]
    for a in (35, 145, 215, 325):  # four bronze staves round the glass
        c, q = np.cos(np.radians(a)), np.sin(np.radians(a)); m.lathe([[0, Z(478)], [9 * K, Z(478)], [9 * K, Z(690)], [0, Z(690)]], bronze, 8, at=(c * 82 * K, ax + q * 82 * K, 0))
    m.box([0, ax + 20 * K, Z(415)], [34 * K, 74 * K, 80 * K], steel); m.lathe([[0, -34 * K], [94 * K, -34 * K], [94 * K, 34 * K], [0, 34 * K]], steel, 24, at=(0, ax + 6 * K, Z(372)), axis=0)
    for sd in (-1, 1):  # the two gears; the face is the card's own
        w = np.linspace(0, 2 * np.pi, 49); teeth = np.where(np.arange(49) % 4 < 2, 78, 64); c = np.array([0, ax + 6 * K, Z(372)]); ring = lambda r, x: np.stack([np.full(49, sd * x * K), r * np.sin(w) * K, r * np.cos(w) * K], -1) + c; uv = lambda r: m.uv('gun', 162 + r * np.cos(w) * .92, 98 + r * np.sin(w) * .84)
        for (r0, x0), (r1, x1) in zip([(teeth, 34), (teeth, 50), (teeth * .8, 58), (40, 56), (34, 64)], [(teeth, 50), (teeth * .8, 58), (40, 56), (34, 64), (0, 66)]): m.grid(np.stack([ring(r0, x0), ring(r1, x1)]), np.stack([uv(r0 * np.ones(49)), uv(r1 * np.ones(49))]), out=c)
    def slant(y0, y1, hx, hz, box):  # the grip in the fist, leaning back
        G = lambda y, t: np.stack([hx * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .6, np.full(t.shape, y), y * .22 + hz * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .6], -1); w = np.linspace(0, 2 * np.pi, 17); u = np.abs(np.linspace(-1, 1, 17)); m.grid(np.stack([G(y0, w), G(y1, w)]), m.patch(box, np.stack([u, u]), np.array([[1] * 17, [0] * 17])), out=(0, (y0 + y1) / 2, 0)); m.grid(np.stack([G(y0, w), G(y0, w) * [0, 1, 1]]), m.patch(box, np.stack([u, u]), np.zeros((2, 17))), out=(0, 0, 0))
    slant(-.17, .17, .042, .058, ribs); slant(-.19, -.15, .05, .068, bronze); tube(m, [[0, y, z] for y, z in ((.13, .05), (.09, .15), (-.02, .16), (-.07, .06))], .011, steel)
    tablet(k)
    m.save('myron-blaster', 60, metal=.3, rough=.55, meta={'tip': [0, ax, Z(884)], 'sup': [0, ax - 100 * K, Z(600)]})


def crystal(lo, hi, seed=5):
    """One face of a cut stone: deep at the edges, a bright vein or two, a pale line where two faces meet."""
    y, x = np.mgrid[0:256, 0:96].astype(float); x /= 95; y /= 255; r = np.random.default_rng(seed); v = .35 + .35 * np.sin(np.pi * x) * np.sin(np.pi * y) + .25 * (np.sin(x * 5 + y * 9 + r.random() * 6) > .35)
    for _ in range(4): a, b = r.random(2); v += .5 * np.exp(-((x - a - (b - .5) * 1.4 * y) / .025) ** 2)
    v += .55 * np.exp(-(np.minimum(x, 1 - x) / .035) ** 2); v = np.clip(v, 0, 1)[..., None]; return Image.fromarray((np.array(lo) + (np.array(hi) - np.array(lo)) * v).clip(0, 255).astype(np.uint8))


def shard(m, prof, box, seg=6, flat=1., at=(0, 0, 0), wide=1.):
    """A faceted stone: every face takes the whole picture; prof as for a lathe."""
    lo, hi = prof[0][1], prof[-1][1]
    for i in range(seg):
        a = np.array([i, i + 1]) * 2 * np.pi / seg + .3; g = np.array([[[r * np.cos(t) * wide, r * np.sin(t) * flat, z] for t in a] for r, z in prof]) + np.array(at); v = np.array([[(z - lo) / (hi - lo)] * 2 for r, z in prof])
        for q in range(len(prof) - 1): m.grid(g[q:q + 2], m.patch(box, np.array([[0, 1]] * 2), v[q:q + 2]), out=(at[0], at[1], at[2] + (lo + hi) / 2))


def pane(name, pic, w, h, rod, gap=0., bend=0., frame='edge'):
    """A glowing plate for the other hand: pic on both sides, read the same way on both; its rod in the fist at zero. gap: it floats off the rod."""
    m = Model(dict(pane=(pic, (0, 0, *pic.size), (0, 0, 480, 480)), wood=(worn((78, 74, 74), (.12, .5, .88)), (0, 0, 128, 128), (0, 484, 28, 28)), brass=(worn((128, 96, 52)), (0, 0, 128, 128), (60, 484, 28, 28)), leather=(wrap(), (0, 0, 128, 256), (484, 0, 28, 120)), edge=(Image.new('RGB', (8, 8), (70, 205, 232)), (0, 0, 8, 8), (30, 490, 20, 20))), size=(512, 512)); wood, brass, edge = ('wood', 6, 6, 122, 122), ('brass', 6, 6, 122, 122), ('edge', 1, 1, 7, 7); W_, H_ = pic.size; x0 = -.07 - gap; t = .014; u = np.linspace(0, 1, 9); zc = lambda q: bend * (1 - (2 * q - 1) ** 2)
    for sg in (1, -1): m.grid(np.array([[[x0 - w * q, h / 2 * (1 - 2 * j), zc(q) + sg * t] for q in u] for j in (0, 1)]), m.uv('pane', np.array([(1 - u if sg > 0 else u) * W_] * 2), np.array([[0] * 9, [H_] * 9])), out=(x0 - w / 2, 0, bend / 2))
    rim, fat = (brass, .021) if frame == 'brass' else (edge, .015)
    for j in (1, -1): tube(m, [[x0 - w * q, j * h / 2, zc(q)] for q in u], fat, rim, 6, 18)
    for q in (0, 1): tube(m, [[x0 - w * q, h / 2 * a, zc(q)] for a in (1, 0, -1)], fat, rim, 6, 4)
    if frame == 'brass':
        for q in (0, 1):
            for j in (1, -1): m.box([x0 - w * q, j * h / 2, zc(q)], [.036, .036, .030], brass)
    rod(m, wood, brass, edge, x0); m.save(name, 30, metal=.1, rough=.4, meta={'tip': [0, 0, .1]})


def straight(k):  # the glowing plates of the cards laid straight (a perspective cut of the cards before v145, when they were turned over)
    return Image.open(f'{os.path.dirname(os.path.abspath(__file__))}/{k}-pane.webp').convert('RGB')


STONE = dict(brass=(worn((124, 90, 48), (.1, .9), 4), (0, 0, 128, 128), (300, 0, 128, 128)), iron=(worn((112, 112, 122), (.5,), 3), (0, 0, 128, 128), (300, 140, 128, 128)), wood=(wrap(), (0, 0, 128, 256), (440, 0, 64, 256)), violet=(crystal((44, 34, 150), (150, 138, 244)), (0, 0, 96, 256), (0, 0, 140, 380)), blue=(crystal((10, 84, 124), (118, 222, 238), 8), (0, 0, 96, 256), (150, 0, 140, 380)))


def mia():
    """v145: Miael's crystal on its short bronze handle, and the glowing plate she reads the Rift from."""
    m = Model(STONE, size=(512, 512)); brass, iron, wood, vio, blue = ('brass', 6, 6, 122, 122), ('iron', 6, 6, 122, 122), ('wood', 4, 4, 124, 252), ('violet', 0, 0, 96, 256), ('blue', 0, 0, 96, 256)
    m.lathe([[0, -.19], [.040, -.19], [.040, .17], [0, .17]], wood, 14); m.lathe([[0, -.30], [.030, -.295], [.052, -.27], [.056, -.24], [.046, -.205], [.058, -.195], [.058, -.17], [.040, -.165]], brass, 16)
    m.lathe([[.040, .15], [.060, .155], [.060, .19], [.050, .20], [.056, .26], [.050, .31], [.088, .32], [.100, .335], [.100, .385], [.088, .40], [.070, .40]], brass, 20)
    for a in (0, np.pi): shard(m, [[0, .21], [.028, .25], [0, .295]], vio, 4, 1., (np.cos(a) * .045, np.sin(a) * .045, 0))
    shard(m, [[.070, .38], [.098, .50], [.092, .66], [.050, .84], [0, .96]], vio, 6)
    for i in range(3):  # three claws hold the stone
        a = i * 2 * np.pi / 3 + .3 + np.pi / 6; e = np.array([np.cos(a), np.sin(a), 0]); tube(m, [e * r + [0, 0, z] for r, z in ((.085, .36), (.105, .44), (.110, .54), (.098, .62))], .016, brass, 6, 10)
    m.save('mia-crystal', 60, metal=.25, rough=.45, meta={'tip': [0, 0, .96]})
    p = straight('mia'); p.paste(p.crop((0, 0, 320, 175)).rotate(180), (0, 145), Image.linear_gradient('L').resize((320, 175)).point(lambda v: min(255, v * 5)))  # the fingers lay on the lower half
    def rod(m, wood, brass, edge, x0):
        m.lathe([[0, -.20], [.042, -.20], [.042, .20], [0, .20]], ('leather', 4, 4, 124, 252), 16, axis=1)
        for sg in (-1, 1): m.lathe([[r, sg * z] for r, z in ([0, .275], [.024, .27], [.040, .25], [.030, .235], [.056, .225], [.060, .205], [.056, .185], [.043, .18])][::sg], brass, 16, axis=1); tube(m, [[-.02, sg * .205, 0], [-.05, sg * .215, 0], [-.08, sg * .235, 0]], .022, brass, 6, 8)
    pane('mia-tablet', p, .50, .52, rod, frame='brass')


def vira():
    """v145: Viriel's sceptre: a cut stone between two claws; and the page of script that floats off a bronze stylus."""
    m = Model(STONE, size=(512, 512)); brass, iron, wood, blue = ('brass', 6, 6, 122, 122), ('iron', 6, 6, 122, 122), ('wood', 4, 4, 124, 252), ('blue', 0, 0, 96, 256)
    m.lathe([[0, -.46], [.026, -.455], [.046, -.42], [.046, -.39], [.032, -.36], [.036, -.34], [.036, -.18], [.052, -.175], [.052, -.145], [.038, -.14]], iron, 16); m.lathe([[.038, -.15], [.038, .16]], wood, 14); m.lathe([[.036, .15], [.056, .155], [.056, .20], [.040, .205], [.040, .24]], brass, 16)
    m.lathe([[.036, .23], [.064, .29], [.064, .33], [.036, .39], [.052, .40], [.052, .45], [.030, .47], [0, .47]], iron, 6)
    for a in (0, np.pi): shard(m, [[0, .265], [.030, .31], [0, .355]], blue, 4, 1., (np.cos(a) * .046, np.sin(a) * .046, 0))
    shard(m, [[0, .47], [.062, .58], [.052, .66], [0, .80]], blue, 6)
    for sg in (1, -1):
        w = np.linspace(-90, 38, 12); c = .62; R = .205; P3 = np.array([[sg * R * np.cos(np.radians(q)), 0, c + R * np.sin(np.radians(q))] for q in w]); tube(m, P3, .026, iron, 8, 26); tube(m, [[sg * (R - .024) * np.cos(np.radians(q)), 0, c + (R - .024) * np.sin(np.radians(q))] for q in w[1:-1]], .012, blue, 6, 22)
        tip = np.array([sg * .115, 0, c + .30]); root = P3[-1]; d = (tip - root) / np.linalg.norm(tip - root); s_ = np.array([d[2], 0, -d[0]]) * sg; g = np.array([[root - d * .03 + s_ * .050, root - d * .03 + [0, .034, 0], root - d * .03 - s_ * .050, root - d * .03 - [0, .034, 0], root - d * .03 + s_ * .050], [root + d * .07 + s_ * .052, root + d * .07 + [0, .024, 0], root + d * .07 - s_ * .022, root + d * .07 - [0, .024, 0], root + d * .07 + s_ * .052], [tip] * 5])
        m.grid(g, m.patch(iron, np.array([[0, .5, 1, .5, 0]] * 3), np.array([[0] * 5, [.5] * 5, [1] * 5])), out=root + d * .06)
    m.save('vira-sceptre', 60, metal=.35, rough=.45, meta={'tip': [0, 0, .82]})
    def rod(m, wood, brass, edge, x0):
        m.lathe([[0, -.17], [.040, -.17], [.040, .17], [0, .17]], ('leather', 4, 4, 124, 252), 16, axis=1)
        for sg in (-1, 1): m.lathe([[r, sg * z] for r, z in ([0, .27], [.018, .262], [.034, .24], [.024, .222], [.050, .21], [.055, .185], [.050, .165], [.041, .16])][::sg], brass, 16, axis=1)
    pane('vira-page', straight('vira'), .66, .54, rod, gap=.06, bend=.07)


def claw(m, pts, r, box, seg=8, n=24, flat=1.):
    """A horn through points, thick where r says, pointed at its end."""
    from scipy.interpolate import CubicSpline
    pts = np.array(pts, float); q = np.linspace(0, 1, len(pts)); u = np.linspace(0, 1, n); c = CubicSpline(q, pts) if len(pts) > 2 else None; P3 = c(u); T = c(u, 1); T /= np.linalg.norm(T, axis=1, keepdims=True); R = np.interp(u, np.linspace(0, 1, len(r)), r)[:, None, None]
    o = pts.mean(0) * [1, 1, 0]; o = o / max(np.linalg.norm(o), 1e-6) if np.linalg.norm(o) > .01 else np.array([1., 0, 0]); s = np.cross(T, np.cross(o, [0, 0, 1.])); s /= np.linalg.norm(s, axis=1, keepdims=True); k = np.cross(T, s); w = np.linspace(0, 2 * np.pi, seg + 1) + np.pi / 4
    G = P3[:, None] + R * (s[:, None] * np.cos(w)[None, :, None] + flat * k[:, None] * np.sin(w)[None, :, None]); a = np.array([0, seg // 4]); d = G[0, a[0]] - P3[0]
    nn = np.cross(G[1, 0] - G[0, 0], G[0, 1] - G[0, 0]); m.grid(G, m.patch(box, np.repeat(np.abs(np.linspace(-1, 1, seg + 1))[None], n, 0), np.repeat(u[:, None], seg + 1, 1)), flip=bool(nn @ d < 0))


def svit():
    """Lumiel's staff: a dark pole with brass rings and a lamp at the foot, two horns at the head and a violet flame between them."""
    m = Model(dict(wood=(worn((52, 46, 50), (.2, .5, .8)), (0, 0, 128, 128), (0, 0, 128, 384)), brass=(worn((150, 106, 52)), (0, 0, 128, 128), (132, 0, 128, 128)), leather=(wrap(), (0, 0, 128, 256), (264, 0, 128, 256)), horn=(worn((70, 52, 74), (), 4), (0, 0, 128, 128), (396, 0, 110, 256)), flame=(crystal((58, 14, 150), (186, 96, 250)), (0, 0, 96, 256), (0, 388, 128, 120)), lamp=(crystal((20, 130, 170), (130, 240, 250)), (0, 0, 96, 256), (132, 388, 64, 64))), size=(512, 512)); b = lambda n, w=122, h=122: (n, 6, 6, w, h)
    wood, brass, horn, fl, lamp, lea = b('wood'), b('brass'), b('horn'), ('flame', 3, 3, 93, 253), ('lamp', 3, 3, 93, 253), b('leather', 122, 250)
    m.lathe([[.036, -1.02], [.040, 0], [.036, .74]], wood, 14); m.lathe([[.043, -.11], [.045, -.10], [.045, .11], [.043, .12]], lea, 14)
    for z, r in ((-.97, .060), (-.70, .050), (.25, .050), (.74, .060), (.80, .054)): m.lathe([[.03, z - .022], [r, z - .018], [r * 1.06, z], [r, z + .018], [.03, z + .022]], brass, 16)
    m.lathe([[.0, -1.20], [.035, -1.19], [.062, -1.13], [.062, -1.11]], brass, 14); m.lathe([[.048, -1.11], [.048, -1.03]], lamp, 10); m.lathe([[.066, -1.03], [.070, -1.0], [.050, -.96]], brass, 14)
    for a in range(5): t = a * 2 * np.pi / 5; m.box([.052 * np.cos(t), .052 * np.sin(t), -1.07], [.010, .010, .05], brass)
    m.lathe([[.045, .80], [.060, .88], [.040, .96]], horn, 12)
    claw(m, [(0, .02, .84), (0, .11, .98), (0, .17, 1.12), (0, .15, 1.28), (0, .05, 1.43)], (.045, .056, .044, .030, .003), horn, 8, 26, .8); claw(m, [(0, -.02, .84), (0, -.10, .96), (0, -.20, 1.06), (0, -.24, 1.20), (0, -.19, 1.33)], (.045, .054, .042, .026, .003), horn, 8, 26, .8)
    for s in (1, -1): claw(m, [(s * .02, 0, .86), (s * .08, .0, .97), (s * .10, .01, 1.08), (s * .06, .02, 1.18)], (.030, .030, .020, .002), horn, 6, 16)
    for dx, dy, h, r in ((0, 0, 1.62, .062), (.035, .03, 1.38, .040), (-.035, -.035, 1.32, .038)): claw(m, [(dx * .3, dy * .3, .90), (dx + .02, dy - .04, 1.04), (dx * 1.6, dy + .035, .5 * (1.04 + h) - .04), (dx, dy - .03, h - .12), (dx * .5, dy + .02, h)], (.02, r, r * .9, r * .45, .002), fl, 7, 26)
    m.save('svit-staff', 60, metal=.25, rough=.6, meta={'tip': [0, 0, 1.45], 'sup': [0, 0, .52]})


def alder():
    """Old Alder's staff: a haft bound in leather, a cracked violet stone in four iron claws, an iron foot with one lit ring."""
    m = Model(dict(wrap=(wrap((58, 46, 54), 128, .5), (0, 0, 128, 256), (0, 0, 128, 384)), brass=(worn((150, 108, 54)), (0, 0, 128, 128), (132, 0, 128, 128)), iron=(worn((74, 68, 72), (.1, .9), 4), (0, 0, 128, 128), (264, 0, 128, 256)), gem=(crystal((52, 14, 140), (196, 100, 250), 9), (0, 0, 96, 256), (396, 0, 110, 256)), ring=(Image.new('RGB', (8, 8), (176, 90, 255)), (0, 0, 8, 8), (0, 390, 20, 20))), size=(512, 512)); b = lambda n, w=122, h=122: (n, 6, 6, w, h); hide, brass, iron, gem, ring = b('wrap', 122, 250), b('brass'), b('iron'), ('gem', 2, 2, 94, 254), ('ring', 1, 1, 7, 7)
    for i in range(12): z = -.92 + i * .1375; m.lathe([[.042, z], [.047, z + .012], [.047, z + .125], [.042, z + .1375]], hide, 14)
    for z, r in ((-.94, .058), (.735, .060), (.90, .074)): m.lathe([[.04, z - .030], [r, z - .024], [r * 1.05, z], [r, z + .024], [.04, z + .030]], brass, 16)
    m.lathe([[0, -1.16], [.040, -1.15], [.060, -1.10], [.062, -1.07]], iron, 14); m.lathe([[.060, -1.07], [.060, -1.05]], ring, 14); m.lathe([[.062, -1.05], [.060, -.96]], iron, 14); m.lathe([[.046, .74], [.050, .90]], iron, 14); m.lathe([[.066, .92], [.085, 1.0], [.070, 1.08], [0, 1.09]], iron, 12)
    for i in range(4):
        t = i * np.pi / 2 + .5; c, s = np.cos(t), np.sin(t); k = (1., .9, 1.06, .94)[i]; claw(m, [(c * .05, s * .05, .94), (c * .15, s * .15, 1.04 * k + .02), (c * .175, s * .175, 1.20 * k), (c * .12, s * .12, 1.40 * k)], (.040, .046, .038, .002), iron, 4, 14, .75); claw(m, [(c * .12, s * .12, 1.03), (c * .18, s * .18, 1.0), (c * .225, s * .225, 1.06), (c * .245, s * .245, 1.14)], (.030, .026, .018, .002), iron, 4, 10, .7)
    shard(m, [[.045, 1.05], [.125, 1.24], [.120, 1.42], [.0, 1.68]], gem, 6); m.save('alder-staff', 60, metal=.3, rough=.6, meta={'tip': [0, 0, 1.5], 'sup': [0, 0, .52]})


def orysia():
    """v149: Orisae's smoke lantern, turned out of the card and hung by its ring from the fist, and a short brass smoke pistol."""
    C = Image.open(H + 'orysia.webp').convert('RGBA'); C = C.resize((round(C.width * 2390 / C.height), 2390), Image.LANCZOS); L = C.crop((1140, 1160, 1376, 1580)); K = 1 / 660  # two picture points to a card point; one arm is 330 card points long
    smoke = Image.open(H + 'orysia.webp').convert('RGBA').resize(C.size, Image.LANCZOS).crop((1200, 1316, 1320, 1470)).convert('RGB')
    m = Model(dict(body=(L, (0, 0, 236, 420), (0, 0, 288, 512)), brass=(worn((112, 80, 44), (.08, .3, .55, .9), 4), (0, 0, 128, 128), (300, 0, 100, 100)), iron=(worn((92, 88, 92), (.5,), 3), (0, 0, 128, 128), (300, 110, 100, 100)), glow=(smoke, (0, 0, 120, 154), (300, 220, 120, 154)), wood=(wrap(), (0, 0, 128, 256), (440, 0, 64, 256))), size=(512, 512)); brass, iron, wood, glow = ('brass', 6, 6, 122, 122), ('iron', 6, 6, 122, 122), ('wood', 4, 4, 124, 252), ('glow', 20, 4, 100, 150)
    R = 44 * K; cy = -R; w = np.linspace(0, 2 * np.pi, 25); tube(m, [[R * np.sin(a), cy + R * np.cos(a), 0] for a in w], 8.5 * K, brass, 8, 40); top = cy - R + 4 * K  # the ring; its top lies in the fist
    Y = lambda v: top - v * K; lathe = lambda prof, box, seg=16, twist=0: m.lathe([[r * K, Y(v)] for r, v in prof][::-1], box, seg, axis=1, twist=twist)
    lathe([[0, -14], [13, -14], [16, -4], [13, 6], [16, 12], [24, 18], [30, 34], [42, 40], [46, 52], [88, 78], [108, 86], [114, 92], [114, 106], [98, 112], [0, 112]], brass, 16)
    lathe([[84, 112], [84, 262]], glow, 8, np.pi / 8); lathe([[0, 262], [98, 262], [114, 268], [114, 288], [104, 296], [80, 306], [46, 326], [40, 346], [26, 354], [22, 364], [0, 366]], brass, 16)
    for i in range(8):
        a = i * np.pi / 4 + np.pi / 8; e = np.array([np.cos(a), 0, np.sin(a)]); m.lathe([[0, Y(266)], [7 * K, Y(266)], [7 * K, Y(108)], [0, Y(108)]], brass, 6, at=tuple(e * 90 * K), axis=1)
        b = a + np.pi / 8; q = np.array([np.cos(b), 0, np.sin(b)]); s_ = np.array([-q[2], 0, q[0]]); tube(m, [q * 84 * K + s_ * u * K + [0, Y(v), 0] for u, v in ((-28, 150), (-20, 130), (0, 120), (20, 130), (28, 150))], 3.6 * K, brass, 5, 14)
    m.save('orysia-lantern', 40, metal=.3, rough=.45, meta={'tip': [0, Y(190), .15]})
    m = Model({**STONE, 'violet': (smoke, (0, 0, 120, 154), (0, 0, 140, 380))}, size=(512, 512)); vio = ('violet', 20, 4, 100, 150); ax = .16
    def slant(y0, y1, hx, hz, box):  # the grip, leaning back like the one of MR-10
        G = lambda y, t: np.stack([hx * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .6, np.full(t.shape, y), y * .30 + hz * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .6], -1); w = np.linspace(0, 2 * np.pi, 17); u = np.abs(np.linspace(-1, 1, 17)); m.grid(np.stack([G(y0, w), G(y1, w)]), m.patch(box, np.stack([u, u]), np.array([[1] * 17, [0] * 17])), out=(0, (y0 + y1) / 2, (y0 + y1) * .15)); m.grid(np.stack([G(y0, w), G(y0, w) * [0, 1, 0] + [0, 0, y0 * .3]]), m.patch(box, np.stack([u, u]), np.zeros((2, 17))), out=(0, 0, 0))
    slant(-.17, .12, .036, .052, wood); slant(-.215, -.165, .046, .066, brass); tube(m, [[0, .09, .06], [0, .05, .17], [0, -.05, .17], [0, -.075, .03]], .007, iron)
    m.lathe([[0, -.14], [.040, -.135], [.058, -.10], [.058, .16], [.046, .175]], brass, 16, at=(0, ax, 0)); m.lathe([[.040, .165], [.040, .47], [.050, .48], [.050, .51], [.042, .52], [.062, .60], [.074, .62], [.074, .645], [.058, .645], [.034, .56], [0, .56]], iron, 16, at=(0, ax, 0))
    for z in (.20, .34): m.lathe([[.041, z], [.050, z + .005], [.050, z + .035], [.041, z + .04]], brass, 16, at=(0, ax, 0))
    m.lathe([[0, -.06], [.034, -.06], [.034, .19], [0, .19]], vio, 14, at=(0, ax + .085, 0))  # a vial of smoke on top
    for z in (-.075, .175): m.lathe([[0, z], [.042, z], [.044, z + .008], [.044, z + .027], [.042, z + .035], [0, z + .035]], brass, 14, at=(0, ax + .085, 0))
    tube(m, [[0, ax + .085, .20], [0, ax + .10, .27], [0, ax + .06, .30], [0, ax + .035, .30]], .007, iron); m.box([0, ax + .02, -.15], [.014, .045, .020], iron)
    m.save('orysia-pistol', 50, metal=.35, rough=.45, meta={'tip': [0, ax, .66]})


def lesya():
    """v153: Lethiel's rune pen, a scribe's nib grown to a weapon: a wrapped grip, a glass of glowing ink, a split steel nib; and her glass tablet."""
    m = Model(STONE, size=(512, 512)); brass, iron, wood, blue, vio = ('brass', 6, 6, 122, 122), ('iron', 6, 6, 122, 122), ('wood', 4, 4, 124, 252), ('blue', 0, 0, 96, 256), ('violet', 0, 0, 96, 256)
    m.lathe([[0, -.62], [.018, -.60], [.030, -.565], [.018, -.53], [.026, -.52], [.034, -.42], [.038, -.20]], iron, 14); m.lathe([[.036, -.205], [.054, -.20], [.054, -.165], [.040, -.16]], brass, 16); m.lathe([[.039, -.17], [.039, .17]], wood, 14)
    m.lathe([[.038, .16], [.058, .165], [.062, .20], [.050, .215], [.050, .23], [.074, .245], [.078, .275], [.060, .285]], brass, 18); shard(m, [[.056, .275], [.062, .32], [.062, .48], [.052, .53]], blue, 8)
    for i in range(4): a = i * np.pi / 2 + np.pi / 4; e = np.array([np.cos(a), np.sin(a), 0]); tube(m, [e * r + [0, 0, z] for r, z in ((.070, .27), (.076, .34), (.076, .46), (.066, .54))], .011, brass, 6, 10)
    m.lathe([[.050, .52], [.076, .53], [.080, .56], [.060, .575], [.064, .60], [.058, .63], [0, .64]], brass, 18)
    z = np.linspace(.60, 1.06, 15); w = np.interp(z, [.60, .66, .76, .86, .98, 1.06], [.052, .070, .098, .080, .030, .003]); u = np.linspace(-1, 1, 9)  # the nib: a curved blade, its slit lit from within
    for sg in (1, -1): m.grid(np.array([[[w_ * q, .034 * (1 - .75 * q * q) * np.interp(z_, [.6, .8, 1.06], [1.3, 1., .12]) * (1 if sg > 0 else -.25), z_] for q in u] for z_, w_ in zip(z, w)]), m.patch(iron, np.array([(u + 1) / 2] * 15), np.array([[i / 14] * 9 for i in range(15)])), out=(0, .01 if sg > 0 else .02, .8))
    for y in (.049, -.016): tube(m, [[0, y * k, z_] for z_, k in ((.70, 1.), (.80, .86), (.92, .62), (1.03, .28))], .0075, blue, 6, 14); shard(m, [[0, .675], [.017, .70], [0, .725]], blue, 6, 1., (0, y, 0))
    m.save('lesya-pen', 60, metal=.45, rough=.4, meta={'tip': [0, 0, 1.06]})
    def rod(m, wood, brass, edge, x0):
        m.lathe([[0, -.18], [.040, -.18], [.040, .18], [0, .18]], ('leather', 4, 4, 124, 252), 16, axis=1)
        for sg in (-1, 1): m.lathe([[r, sg * z] for r, z in ([0, .29], [.030, .285], [.044, .26], [.044, .235], [.056, .225], [.060, .20], [.054, .175], [.041, .17])][::sg], brass, 16, axis=1); tube(m, [[-.02, sg * .215, 0], [-.05, sg * .225, 0], [-.08, sg * .24, 0]], .022, brass, 6, 8)
    pane('lesya-tablet', straight('lesya'), .56, .52, rod, frame='edge')


ALL = dict(svit=svit, alder=alder, lesya=lesya, orysia=orysia, mia=mia, vira=vira, bohdan=bohdan, halyna=halyna, marta=marta, vovk=vovk, bila=bila, yarko=yarko, myron=myron)
for one in sys.argv[2:] or [*ALL, 'stepan']: ALL[one]() if one in ALL else stepan(sys.argv[1])  # gear.py <stepan's picture> [which ones]
