# the five heroes of v120: the weapon is taken out of the hand and both hands are held clear of the body before the picture goes to Tripo.
# python3 cut7.py [id ...] writes $OUT/<id>-ref.jpg. The four who hold the weapon in the left hand on the card are turned over: the game holds it in the right one.
import os, sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT', '/tmp/w/v120'); FLIP = Image.FLIP_LEFT_RIGHT
def L(k): return Image.open(f'{HERE}/../../public/img/v47/h/{k}.webp').convert('RGBA')
def poly(size, ps, blur=.8):
    k = Image.new('L', (size[0] * 3, size[1] * 3), 0); ImageDraw.Draw(k).polygon([(x * 3, y * 3) for x, y in ps], fill=255); return k.filter(ImageFilter.GaussianBlur(blur * 3)).resize(size, Image.LANCZOS)
def times(a, b): return Image.fromarray((np.asarray(a).astype(int) * np.asarray(b) // 255).astype('u1'))
def only(im, ps): o = im.copy(); o.putalpha(times(im.getchannel('A'), poly(im.size, ps))); return o
def gone(im, ps): o = im.copy(); o.putalpha(times(im.getchannel('A'), Image.eval(poly(im.size, ps), lambda v: 255 - v))); return o
def over(im, axis, dy=0): return im.transform(im.size, Image.AFFINE, (-1, 0, axis, 0, 1, -dy), Image.BICUBIC)  # x goes to axis - x
def wide(im, l, r=0): o = Image.new('RGBA', (im.width + l + r, im.height)); o.paste(im, (l, 0)); return o
def dim(im, k): a = np.asarray(im).copy(); a[..., :3] = a[..., :3] * k; return Image.fromarray(a)
def over_under(im, piece, dx, dy): o = Image.new('RGBA', im.size); o.paste(piece, (dx, dy)); o.alpha_composite(im); return o
CUT = {
 'ruzha': [[(575, 0), (763, 0), (763, 372), (664, 372), (655, 371), (647, 372), (643, 366), (637, 362), (632, 360), (575, 350)],
           [(619, 452), (621, 441), (626, 440), (640, 446), (652, 452), (656, 458), (763, 458), (763, 1060), (580, 1060), (566, 1030), (560, 1000), (553, 975), (556, 940), (559, 860), (566, 800), (575, 740), (585, 640), (598, 560), (606, 500)], [(130, 60), (250, 60), (250, 163), (130, 163)], [(90, 140), (192, 140), (192, 180), (188, 215), (181, 240), (190, 262), (178, 285), (176, 300), (200, 306), (190, 335), (180, 350), (90, 350)]],
 'yevka': [[(600, 200), (763, 200), (763, 368), (664, 368), (655, 370), (645, 374), (632, 376), (628, 370), (622, 364), (612, 360), (600, 352)],
           [(611, 446), (619, 446), (622, 452), (632, 459), (645, 461), (655, 463), (664, 466), (866, 466), (866, 1180), (545, 1180), (536, 1110), (532, 1088), (505, 1060), (462, 1038), (455, 1010), (458, 870), (500, 838), (570, 830), (575, 760), (600, 600), (611, 460)]],
 'taras': [[(180, 0), (480, 0), (462, 158), (452, 150), (440, 142), (425, 137), (410, 139), (390, 147), (372, 160), (368, 180), (359, 198), (359, 212), (366, 228), (366, 245), (364, 262), (352, 268), (341, 247), (326, 230), (310, 219), (290, 216), (270, 219), (257, 227), (248, 240), (243, 250), (225, 258), (205, 268), (180, 268)],
           [(463, 160), (500, 150), (600, 200), (602, 222), (600, 232), (594, 240), (589, 250), (587, 262), (560, 266), (471, 240), (471, 215)],
           [(712, 240), (812, 240), (812, 345), (740, 335), (722, 312), (712, 302), (704, 290), (694, 283), (690, 270), (688, 255), (694, 249), (711, 252)], [(40, 120), (178, 120), (178, 255), (150, 272), (40, 272)]],
 'danka': [[(400, 0), (604, 0), (604, 300), (548, 300), (545, 280), (543, 262), (536, 244), (531, 238), (532, 228), (527, 220), (515, 217), (505, 222), (501, 232), (500, 245), (492, 241), (484, 243), (478, 252), (474, 265), (474, 275), (478, 292), (474, 300), (470, 306), (456, 318), (428, 318), (428, 200), (400, 200)],
           [(514, 290), (524, 284), (536, 290), (548, 300), (604, 300), (604, 520), (452, 520), (450, 480), (490, 470), (515, 420), (522, 380), (519, 345), (512, 330), (507, 315)], [(180, 920), (398, 920), (398, 1178), (180, 1178)]],
 'ivo': [[(0, 40), (300, 40), (300, 110), (215, 150), (200, 185), (170, 212), (0, 212)]],
}
def body(k):
    im = L(k)
    for p in CUT[k]: im = gone(im, p)
    if k == 'ruzha':  # her other fist lies on the belt: the forearm goes, the waist of the other side is turned over, and the stretched arm of the other side takes its place
        src = im; im = gone(im, [(90, 300), (178, 300), (194, 334), (215, 345), (236, 356), (252, 372), (262, 364), (285, 393), (312, 396), (342, 418), (360, 450), (356, 482), (326, 518), (300, 510), (265, 494), (240, 484), (200, 480), (90, 480)])
        o = dim(over(only(src, [(392, 372), (471, 372), (478, 395), (486, 440), (497, 470), (512, 505), (532, 540), (392, 540)]), 757), .85); o.alpha_composite(im); im = wide(o, 60)
        im.alpha_composite(wide(over(only(src, [(474, 340), (490, 318), (505, 335), (524, 368), (552, 372), (600, 375), (600, 350), (690, 350), (690, 460), (625, 480), (505, 478), (502, 420), (482, 400), (474, 370)]), 730, -42), 60))
    if k == 'taras':  # the hole the haft left at the little finger is closed with leather of the same glove
        im = over_under(im, only(L(k), [(655, 285), (700, 285), (702, 298), (690, 312), (655, 312)]), 8, -38)
        im = over_under(im, only(L(k), [(655, 280), (700, 280), (702, 298), (690, 316), (655, 316)]), 6, -16)
    if k == 'danka':  # the trigger finger comes down on the others
        fin = only(im, [(495, 212), (534, 212), (534, 236), (522, 240), (512, 240), (503, 239), (495, 232)]); im = gone(im, [(490, 205), (540, 205), (540, 238), (526, 240), (512, 238), (500, 242), (490, 240)]); im = over_under(gone(im, [(531, 286), (550, 280), (550, 300), (533, 300)]), fin, 0, 9)
    if k == 'ivo':  # the bare fist swung off the thigh, and the same arm turned over in place of the one with the rope
        im = wide(im, 60, 60); arm = [(148, 470), (158, 436), (186, 412), (236, 405), (284, 425), (290, 470), (287, 520), (283, 562), (290, 600), (289, 640), (284, 670), (260, 705), (185, 705), (150, 640)]
        a = only(im, arm).rotate(-13, Image.BICUBIC, center=(230, 425)); im = gone(im, [(148, 440), (290, 455), (287, 520), (284, 562), (292, 600), (290, 668), (260, 710), (148, 710)])
        im = gone(im, [(640, 470), (668, 445), (730, 425), (947, 480), (947, 1060), (655, 1060), (655, 700), (668, 640), (668, 560), (650, 520)]); im.alpha_composite(a); im.alpha_composite(dim(over(a, 60 + 60 + 800 - 8, 18), .85))
    a = np.asarray(im).copy(); al = (a[..., 3] > 40).astype('u1'); n, lab, st, _ = cv2.connectedComponentsWithStats(al); keep = cv2.dilate((lab == 1 + np.argmax(st[1:, 4])).astype('u1'), np.ones((5, 5))); a[..., 3] = np.where(keep > 0, a[..., 3], 0)
    o = Image.fromarray(a); h = o.crop(o.getbbox())
    if k != 'ivo': h = h.transpose(FLIP)
    g = Image.new('RGBA', (1300, 1300), (150, 150, 150, 255)); g.alpha_composite(h, ((1300 - h.width) // 2, (1300 - h.height) // 2)); (k == 'ruzha') and g.paste((150, 150, 150, 255), (440, 975, 465, 1042)); g.convert('RGB').save(f'{OUT}/{k}-ref.jpg', quality=95); return g
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); ks = sys.argv[1:] or list(CUT); s = Image.new('RGB', (len(ks) * 900, 1300))
    for i, k in enumerate(ks): s.paste(body(k).convert('RGB').crop((200, 0, 1100, 1300)), (i * 900, 0))
    s.resize((len(ks) * 560, 809)).save(f'{OUT}/sheet.png')
