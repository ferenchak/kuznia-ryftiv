# three weapons of v119 alone on grey, from the cards: the handle is drawn on through the place where the hand was. (The pistol and the pick are made from words.)
import numpy as np
from PIL import Image
from cut6 import L, poly, OUT
def cut(im, p, b=1): a = np.asarray(im).copy(); a[..., 3] = (a[..., 3] * poly(im.size, p, b)).astype('u1'); return Image.fromarray(a)
def moved(im, d): o = Image.new('RGBA', im.size); o.paste(im, d); return o
def save(o, k, turn=0, n=1500, pad=70):
    if turn: o = o.rotate(turn, Image.BICUBIC, expand=True)
    c = o.crop(o.getbbox()); s = (n - 2 * pad) / max(c.size); c = c.resize((round(c.width * s), round(c.height * s)), 3); g = Image.new('RGB', (n, n), (150,) * 3); g.paste(c, ((n - c.width) // 2, (n - c.height) // 2), c); g.save(f'{OUT}/{k}-weapon.png'); return g
W = []
s = L('zoryana'); o = moved(cut(s, [(180, 512), (229, 512), (238, 630), (186, 630)], .7), (-11, -116))
o.alpha_composite(cut(s, [(0, 0), (285, 0), (296, 195), (284, 214), (268, 238), (222, 246), (216, 380), (213, 399), (170, 399), (0, 399)]))
o.alpha_composite(cut(s, [(160, 508), (232, 508), (262, 640), (262, 760), (160, 760)])); W.append(save(o, 'zoryana'))
s = L('fedir'); o = moved(cut(s, [(66, 455), (112, 455), (114, 552), (68, 552)], .7), (-9, -96)); o.alpha_composite(moved(cut(s, [(66, 455), (112, 455), (114, 552), (68, 552)], .7), (0, -6)))
o.alpha_composite(cut(s, [(0, 0), (185, 0), (185, 250), (128, 330), (100, 352), (96, 357), (54, 357), (0, 357)]))
o.alpha_composite(cut(s, [(60, 450), (108, 450), (113, 500), (128, 640), (152, 900), (172, 1080), (174, 1178), (60, 1178)])); W.append(save(o, 'fedir'))
s = L('iryna'); q = [(128, 526), (150, 548), (92, 606), (68, 582)]; o = Image.new('RGBA', s.size)
for d in (108, 30, 56): o.alpha_composite(moved(cut(s, q, .7), (d, -d)))
o.alpha_composite(cut(s, [(0, 520), (112, 520), (124, 522), (150, 546), (120, 600), (80, 700), (0, 700)]))
o.alpha_composite(cut(s, [(186, 446), (198, 438), (216, 414), (250, 388), (266, 372), (254, 334), (258, 322), (272, 296), (300, 274), (335, 268), (366, 280), (386, 304), (388, 340), (380, 376), (356, 398), (342, 408), (324, 406), (298, 392), (284, 396), (252, 420), (242, 436), (222, 458), (212, 468)])); W.append(save(o, 'iryna', 0))
g = Image.new('RGB', (2100, 700))
for i, w in enumerate(W): g.paste(w.resize((700, 700)), (i * 700, 0))
g.save(f'{OUT}/w.png')
