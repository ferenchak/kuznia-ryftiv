# Hands that touch the body in the picture grow into it in 3D (Tobbin's into his bag, Irisae's into her skirt). Here the arms are held clear before
# the picture goes to Tripo. python3 arms.py, after cut6.py, in the same working folder: <id>-ref.png -> <id>-ref2.jpg
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.environ.get('OUT', '/tmp/w/six'); GREY = (150, 150, 150)
def mask(size, ps, blur=.8):
    k = Image.new('L', (size[0] * 3, size[1] * 3), 0); ImageDraw.Draw(k).polygon([(x * 3, y * 3) for x, y in ps], fill=255)
    return k.filter(ImageFilter.GaussianBlur(blur * 3)).resize(size, Image.LANCZOS)
def figure(im):  # everything but the plain ground
    d = np.abs(np.asarray(im).astype(int) - 150).max(-1); return Image.fromarray(np.clip((d - 5) * 28, 0, 255).astype('u1')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
def both(a, b): return Image.fromarray((np.asarray(a).astype(int) * np.asarray(b) // 255).astype('u1'))
def swing(im, ps, at, turn):  # a forearm turned about its elbow; the ground shows where it was
    m = both(mask(im.size, ps), figure(im)); o = im.copy(); o.paste(GREY, (0, 0), mask(im.size, ps).filter(ImageFilter.MaxFilter(3)))
    o.paste(im.rotate(turn, Image.BICUBIC, center=at), (0, 0), m.rotate(turn, Image.BICUBIC, center=at)); return o
def dim(im, k): return Image.fromarray((np.asarray(im) * k).clip(0, 255).astype('u1'))
def irisae():
    im = Image.open(f'{OUT}/iryna-ref.png').convert('RGB')
    im = swing(im, [(790, 478), (804, 462), (850, 452), (890, 452), (930, 650), (905, 694), (814, 693), (812, 640), (830, 612), (836, 602), (820, 556), (803, 522), (784, 506)], (812, 470), 24)
    im = swing(im, [(400, 385), (490, 392), (508, 420), (506, 470), (510, 508), (530, 517), (546, 540), (553, 562), (545, 575), (522, 584), (505, 598), (480, 604), (400, 600)], (485, 410), -16)
    for ps in ([(247, 238), (262, 262), (274, 310), (274, 385), (258, 385), (262, 320), (252, 280)], [(252, 455), (272, 455), (272, 562), (226, 564), (230, 549), (244, 543), (252, 530)],  # strips the turn leaves
               [(716, 400), (738, 345), (758, 345), (756, 366), (736, 398), (728, 424), (716, 424)], [(712, 424), (742, 436), (780, 480), (815, 592), (795, 585), (762, 525), (732, 480)]):
        im.paste(GREY, (0, 0), mask(im.size, [(350 + x / 1.667, 250 + y / 1.667) for x, y in ps]))
    im.save(f'{OUT}/iryna-ref2.jpg', quality=95)
def tobbin():
    im = Image.open(f'{OUT}/fedir-ref.png').convert('RGB'); W = im.size[0]; f = figure(im)
    arm = [(772, 515), (800, 490), (830, 462), (868, 428), (905, 412), (935, 402), (960, 470), (935, 530), (885, 536), (850, 540), (846, 556), (826, 570), (790, 556), (776, 540)]
    o = im.copy(); o.paste(GREY, (0, 0), mask(im.size, arm).filter(ImageFilter.MaxFilter(5)))
    def turned(src, axis, dy=0): return src.transpose(Image.FLIP_LEFT_RIGHT).transform(src.size, Image.AFFINE, (1, 0, W - 1 - axis, 0, 1, -dy), Image.BICUBIC)
    side = [(770, 505), (800, 480), (828, 452), (866, 424), (886, 440), (890, 575), (850, 575), (826, 574), (790, 560), (772, 545)]  # waist, belt and small bag, the other side's turned over
    o.paste(dim(turned(im, 1470), .72), (0, 0), both(mask(im.size, side), turned(f, 1470)))
    a = [(492, 388), (515, 374), (560, 376), (596, 392), (602, 420), (598, 446), (566, 474), (540, 500), (515, 525), (410, 525), (405, 505), (340, 500), (340, 410), (430, 412), (470, 396)]  # his other arm, stretched out
    o.paste(dim(turned(im, 1424, 14), .88), (0, 0), turned(both(mask(im.size, a), f), 1424, 14)); o.save(f'{OUT}/fedir-ref2.jpg', quality=95)
irisae(); tobbin()
