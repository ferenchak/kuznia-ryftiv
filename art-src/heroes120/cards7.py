# The card pictures of v120: python3 cards7.py ax.png kh.png , the two renders (900 px across) from heroes118/card/render.cjs :
#   'ax=>w=ivo-axe&yaw=-60&roll=150&px=300' 'kh=>w=taras-hammer&yaw=-90&roll=-19&px=240'
# Harrok gets his axe in place of the rope, Kordrin the hammer he fights with. The four who held the weapon in the left hand are turned over: the game holds it in the right one.
# Then run art-src/avif/make.py v47/h/ and raise the cache version. Run once: it reads the pictures it writes (the originals: git show 64a2d03:public/img/v47/h/<id>.webp).
import re, sys, numpy as np, cv2
from PIL import Image
from cut7 import L, CUT, FLIP, HERE, gone, only, over, over_under, wide, dim, poly, times
P = f'{HERE}/../../'; D = P + 'public/img/v47/h/'; M = 300
def lit(im):  # the light of the card: warmer and brighter than the render, the runes left alone
    T = np.asarray(im).copy(); F = T[..., :3].astype('f4'); cy = (F[..., 1] > F[..., 0] * 1.35) & (F[..., 2] > F[..., 0] * 1.35)
    T[..., :3] = np.where(cy[..., None], np.clip(F * 1.1, 0, 255), np.clip(255 * (F / 255) ** .8 * np.array([1.02, .9, .88]), 0, 255)).astype('u1'); return Image.fromarray(T)
def load(f, n=900): return lit(Image.open(f).convert('RGBA').resize((n, n), Image.LANCZOS))
def shade(under, top, s=.6, dx=4, dy=9):  # the shadow of `top` on `under`
    a = np.asarray(top.getchannel('A')).astype('f4') / 255; a = cv2.GaussianBlur(cv2.warpAffine(a, np.float32([[1, 0, dx], [0, 1, dy]]), top.size), (0, 0), 7); u = np.asarray(under).copy(); u[..., :3] = (u[..., :3] * (1 - s * a[..., None])).astype('u1'); return Image.fromarray(u)
def on(size, im, at): o = Image.new('RGBA', size); o.paste(im, at); return o
def ivo(ax, at=(-302, 208)):
    o = L('ivo'); im = wide(o, M, M); W = M; arm = [(148, 470), (158, 436), (186, 412), (236, 405), (284, 425), (290, 470), (287, 520), (283, 562), (290, 600), (289, 640), (284, 670), (260, 705), (185, 705), (150, 640)]
    s = lambda ps: [(x - 60 + W, y) for x, y in ps]; a = only(im, s(arm)).rotate(-13, Image.BICUBIC, center=(170 + W, 425))
    im = gone(im, s([(148, 440), (290, 455), (287, 520), (284, 562), (292, 600), (290, 668), (260, 710), (148, 710)]))
    im = gone(im, s([(281, 540), (296, 560), (296, 690), (281, 720), (262, 720), (262, 600)]))  # a sliver of the old glove beside the hip plate
    im = gone(im, s([(640, 470), (668, 445), (730, 425), (947, 480), (947, 1060), (655, 1060), (655, 700), (668, 640), (668, 560), (650, 520)]))
    t = on(im.size, ax, (at[0] + W, at[1])); t = shade(t, a, .75, 6, 5); im = shade(im, t); im.alpha_composite(t); im.alpha_composite(a); im.alpha_composite(dim(over(a, 800 - 8 + 2 * W, 18), .85)); return im, o
def taras(kh, at=(103, -298)):
    o = L('taras'); im = o
    for p in CUT['taras'][:3]: im = gone(im, p)
    im = wide(im, M, M); t = on(im.size, kh, (at[0] + M, at[1])); t = shade(t, im, .7, -4, 8); t.alpha_composite(im); return t, o
def put(k, n, o):
    t = open(P + 'src/castpaint.ts').read(); a = np.asarray(n).copy(); a[a[..., 3] < 8] = 0; lab = cv2.connectedComponentsWithStats((a[..., 3] > 40).astype('u1'))
    big = np.isin(lab[1], [i for i in range(1, lab[0]) if lab[2][i, 4] >= 900]).astype('u1'); a[cv2.dilate(big, np.ones((5, 5))) == 0] = 0  # crumbs of what was cut out
    n = Image.fromarray(a); bb = n.getbbox(); ob = o.getbbox(); H = o.height; cx = M + o.width / 2; h2 = int(np.ceil(max(cx - bb[0], bb[2] - cx))) + 2; x0 = int(round(cx)) - h2; big = n.crop((x0, 0, x0 + 2 * h2, H))
    b = n.crop((bb[0], 0, bb[2], H)); fw = max(b.width, 885); s = Image.new('RGBA', (fw, H)); off = (fw - b.width) // 2; s.paste(b, (off, 0)); s = s.resize((round(fw * 560 / H), 560), Image.LANCZOS)
    m = re.search(r'\b' + k + r': \[([^\]]+)\]', t); v = [float(x) for x in m[1].split(',')]; V = v[:]; V[0] = (v[0] * o.width + M - x0) / big.width; V[3] = (v[0] * o.width + M - bb[0] + off) / fw
    if k != 'ivo': big, s = big.transpose(FLIP), s.transpose(FLIP); V[0], V[3] = 1 - V[0], 1 - V[3]
    big.save(D + k + '.webp', quality=90, alpha_quality=92, method=6); s.save(D + k + '-sm.webp', quality=86, alpha_quality=90, method=6)
    print(k, o.size, '->', big.size, s.size, [round(x, 3) for x in V]); open(P + 'src/castpaint.ts', 'w').write(t.replace(m[0], f"{k}: [{', '.join(str(round(x, 3)) for x in V)}]"))
if __name__ == '__main__':
    A = ivo(load(sys.argv[1])); K = taras(load(sys.argv[2], 1125))
    if 'try' in sys.argv:
        g = Image.new('RGBA', (2700, 1180), (110, 115, 130, 255)); g.alpha_composite(A[0]); g.alpha_composite(K[0], (1350, 0)); g.convert('RGB').save('/tmp/w/v120/try.png'); sys.exit()
    put('ivo', *A); put('taras', *K)
    for k in ('ruzha', 'yevka', 'danka'): put(k, wide(L(k), M, M), L(k))
