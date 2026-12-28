# python3 ref.py bila|vovk <source.png> <card on #1c223a> <out.png> : small retouches of a hero's picture before Tripo makes the body.
# bila: the feather mantle of the card behind the head and over both shoulders, the cloak drawn in under the arms, the tabard purple as on the card.
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
who, src, card, out = sys.argv[1:]
im = Image.open(src).convert('RGB')
W, H = im.size


def poly(size, pts, blur=1.2):
    m = Image.new('L', (size[0] * 2, size[1] * 2)); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in pts], fill=255)
    return m.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))


def purple(im, box):  # blue cloth -> the purple of the card
    a = np.asarray(im).astype(np.float32); x0, y0, x1, y1 = box; p = a[y0:y1, x0:x1]
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    w = np.clip((b - np.maximum(r, g) * 1.05 - 24) / 20, 0, 1)[..., None]
    q = np.stack([b * .86, g * .72, b * .88], -1)
    a[y0:y1, x0:x1] = p * (1 - w) + q * w
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


im = purple(im, (430, 600, 610, 1000))
if who == 'bila':
    a = np.asarray(im).copy()
    ys = [440, 470, 500, 560, 600, 700, 800, 900]
    edge = [384, 345, 300, 291, 285, 258, 236, 232]      # the cloak's outer edge now
    want = [385, 379, 366, 350, 338, 292, 250, 232]      # and wanted, clear of the arm
    body = [402, 402, 402, 392, 372, 326, 322, 322]
    b = a.copy()
    for y in range(440, 900):
        e, t, c = (float(np.interp(y, ys, v)) for v in (edge, want, body))
        for side in (0, 1):
            f = (lambda x: x) if not side else (lambda x: 1042 - x)
            xs = np.arange(int(e) - (4 if y < 560 else 16), int(c))
            s = np.where(xs < t, 0, e + (xs - t) * (c - e) / max(1, c - t)); bg = a[y, 150 if y > 760 else 120]
            col = np.where((xs < t)[:, None], np.array([24, 29, 52]), a[y, f(np.clip(s, 0, W - 1).round().astype(int))])
            b[y, f(xs)] = col
    im = Image.fromarray(b)
    # the mantle, from the card
    C = Image.open(card).convert('RGB'); k = 1.06
    fr = np.asarray(C).astype(np.float32); lum = fr.mean(-1, keepdims=True)
    w = np.clip((lum - 60) / 40, 0, 1)                                   # the cream of the cloak, instead of the card's violet light
    fr = fr * (1 - w) + lum * np.array([1.09, 1.0, .92]) * w
    C = Image.fromarray(np.clip(fr, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7))
    wing = [(618, 66), (642, 78), (676, 104), (712, 140), (738, 176), (756, 214), (780, 250), (790, 286), (800, 330), (778, 318), (770, 342), (752, 312), (738, 322), (724, 288), (708, 262), (690, 236), (650, 214), (612, 216), (584, 240), (560, 270), (572, 250), (590, 215), (598, 170), (606, 128)]
    m = poly(C.size, wing)
    big = lambda i: i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS)
    P, M = big(C), big(m)
    layer, mask = Image.new('RGB', im.size), Image.new('L', im.size)
    dx, dy = -20, 4
    layer.paste(P, (dx, dy)); mask.paste(M, (dx, dy))
    mask.paste(0, (0, 0, 521, H))
    # only feathers, not the dark ground round them
    l = np.asarray(layer).astype(np.float32); keep = np.clip((l[..., 0] - 62) / 30, 0, 1)
    mask = Image.fromarray((np.asarray(mask) * keep).astype(np.uint8))
    flip = lambda i: i.transpose(Image.FLIP_LEFT_RIGHT).transform(im.size, Image.AFFINE, (1, 0, W - 1 - 1042, 0, 1, 0))
    head = [(521, 72), (470, 78), (440, 52), (433, 60), (436, 110), (443, 128), (432, 160), (424, 200), (430, 226), (470, 250), (521, 256)]
    head += [(1044 - x, y) for x, y in head[::-1]]
    H0 = poly(im.size, head, 2)
    top = im.copy()
    from PIL import ImageChops
    for off, cut in ((-78, 205), (-58, 205), (-36, 200), (0, H)):  # a second row of feathers closes the gap beside the head
        l2, m2 = ImageChops.offset(layer, off, 0), ImageChops.offset(mask, off, 0); m2.paste(0, (0, cut, W, H)) if cut < H else None
        im.paste(flip(l2), (0, 0), flip(m2)); im.paste(l2, (0, 0), m2)
    im.paste(top, (0, 0), H0)
im = im.filter(ImageFilter.UnsharpMask(1.6, 70, 2))
im.save(out)
