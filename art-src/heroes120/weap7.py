# three weapons of v120 alone on grey, from the cards: the handle is drawn on through the place where the hand was. (Kordrin's hammer and Harrok's axe are made from words.)
import numpy as np
from PIL import Image
from cut7 import L, poly, only, CUT, OUT
def moved(im, d): o = Image.new('RGBA', im.size); o.paste(im, d); return o
def save(o, k, turn=0, n=1500, pad=70):
    if turn: o = o.rotate(turn, Image.BICUBIC, expand=True)
    c = o.crop(o.getbbox()); s = (n - 2 * pad) / max(c.size); c = c.resize((round(c.width * s), round(c.height * s)), 3); g = Image.new('RGB', (n, n), (150,) * 3); g.paste(c, ((n - c.width) // 2, (n - c.height) // 2), c); g.save(f'{OUT}/{k}-weapon.jpg', quality=95); return g
W = []
s = L('ruzha'); o = Image.new('RGBA', s.size); bit = only(s, [(634, 318), (676, 318), (671, 354), (630, 354)])
for i in (4, 3, 2, 1): o.alpha_composite(moved(bit, (-6 * i, 31 * i)))
o.alpha_composite(only(s, [(605, 0), (763, 0), (763, 340), (671, 354), (630, 354), (640, 300), (605, 240)])); o.alpha_composite(only(s, [(600, 474), (660, 474), (655, 560), (612, 860), (585, 1012), (549, 1006), (556, 960), (580, 760)])); W.append(save(o, 'ruzha'))
s = L('yevka'); o = Image.new('RGBA', s.size); bit = only(s, [(598, 474), (668, 474), (662, 594), (596, 594)])
o.alpha_composite(moved(bit, (6, -124))); o.alpha_composite(moved(bit, (4, -90))); o.alpha_composite(only(s, [(600, 200), (700, 200), (700, 355), (600, 355)])); o.alpha_composite(only(s, [(598, 474), (866, 474)] + CUT['yevka'][1][8:-1])); W.append(save(o, 'yevka'))
s = L('danka'); o = Image.new('RGBA', (900, 900)); k = L('taras'); a = only(k, [(676, 240), (812, 240), (812, 345), (746, 345), (741, 322), (722, 308), (704, 299), (690, 292)]).crop((670, 235, 812, 345)); a = a.resize((round(a.width * .82), round(a.height * .82)), 3)
o.paste(a, (494 + 100, 212 + 100), a); g = only(s, [(500, 0), (604, 0), (604, 90), (604, 200), (556, 222), (530, 216), (505, 220), (500, 236), (488, 241), (478, 252), (474, 262), (470, 268), (440, 262), (428, 258), (425, 200), (470, 90)]); p = Image.new('RGBA', o.size); p.paste(g, (100, 100)); o.alpha_composite(p); W.append(save(o, 'danka', -66))
g = Image.new('RGB', (2100, 700))
for i, w in enumerate(W): g.paste(w.resize((700, 700)), (i * 700, 0))
g.save(f'{OUT}/w.png')
