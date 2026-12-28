"""v145: turn.py <hid ...>: a card whose weapon is in the left hand is turned over, so that it is in the hand that holds it in battle.
Reads the pictures as they were at the commit in WAS, writes the big, the small and the face picture, moves the face places in
src/castpaint.ts and heroes47/faces.py. Then: python3 art-src/avif/make.py v47/h/ and a new ?v= in src/cards.ts and src/cast.ts."""
import io, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
WAS = '6d885b9'; D = 'public/img/v47/h/'
PAGE = dict(vira=([(4, 258), (259, 297), (332, 465), (61, 412)], (163, 353)))  # a page whose big rune must stay readable: its corners and its middle, on the old card 1195 high


def old(name): return Image.open(io.BytesIO(subprocess.check_output(['git', 'show', f'{WAS}:{D}{name}'])))


def page(o, m, T, corners, mid):
    """The middle of the page once more, mirrored along its own slant."""
    q = np.array([T(p) for p in corners]); c = np.array(T(mid)); M = np.column_stack([((q[1] - q[0]) + (q[2] - q[3])) / 2, ((q[3] - q[0]) + (q[2] - q[1])) / 2]); F = np.diag([-1., 1]); A = M @ F @ np.linalg.inv(M) @ F; at = np.array([o.width - c[0], c[1]]); t = c - A @ at
    turned = o.transform(o.size, Image.AFFINE, (A[0, 0], A[0, 1], t[0], A[1, 0], A[1, 1], t[1]), Image.BICUBIC); k = Image.new('L', (o.width * 2, o.height * 2))
    ImageDraw.Draw(k).polygon([tuple((at + F @ M @ np.array([.30 * np.cos(a), .42 * np.sin(a)])) * 2) for a in np.linspace(0, 2 * np.pi, 60)], fill=255); m.paste(turned, (0, 0), k.resize(o.size).filter(ImageFilter.GaussianBlur(4 * o.height / 1195)))


def swap(f, was, now):
    t = open(f).read(); t, n = re.subn(was, now, t, count=1); assert n; open(f, 'w').write(t)


for h in sys.argv[1:]:
    big = old(h + '.webp').convert('RGBA'); bb = big.getchannel('A').getbbox()
    for suf, q in (('', 92), ('-sm', 88)):
        o = old(h + suf + '.webp').convert('RGBA'); m = ImageOps.mirror(o); b = o.getchannel('A').getbbox(); s = (b[3] - b[1]) / (bb[3] - bb[1])
        if h in PAGE: page(o, m, lambda p: ((p[0] * big.height / 1195 - bb[0]) * s + b[0], (p[1] * big.height / 1195 - bb[1]) * s + b[1]), *PAGE[h])
        m.save(f'{D}{h}{suf}.webp', quality=q, alpha_quality=93, method=6)
    ImageOps.mirror(old(f'f-{h}.webp')).save(f'{D}f-{h}.webp', quality=92, method=6)
    v = [float(x) for x in re.search(r'\b%s: \[([^\]]+)\]' % h, subprocess.check_output(['git', 'show', WAS + ':src/castpaint.ts'], text=True))[1].split(',')]; v[0], v[3] = 1 - v[0], 1 - v[3]
    swap('src/castpaint.ts', r'\b%s: \[[^\]]+\]' % h, f"{h}: [{', '.join('%.3f' % x for x in v)}]")
    x = int(re.search(r'\b%s=\((\d+)' % h, subprocess.check_output(['git', 'show', WAS + ':art-src/heroes47/faces.py'], text=True))[1]); swap('art-src/heroes47/faces.py', r'\b%s=\(\d+' % h, f'{h}=({320 - x}'); print(h, v)
