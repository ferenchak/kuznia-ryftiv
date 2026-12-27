# Mogrin: the pick's shaft hid the heel of his palm, so the hand hung on a thin plate. Paints the heel in, from his own glove. python3 heel.py ref.png out.jpg
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
im = Image.open(sys.argv[1]).convert('RGB'); W, H = im.size
P = lambda ps: [(300 + x / 2.5, 280 + y / 2.5) for x, y in ps]
def mask(ps, blur):
    m = Image.new('L', (W * 3, H * 3), 0); ImageDraw.Draw(m).polygon([(x * 3, y * 3) for x, y in P(ps)], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur * 3)).resize((W, H), Image.LANCZOS)
heel = [(28, 258), (90, 240), (190, 250), (215, 330), (190, 375), (112, 404), (92, 372), (70, 330), (44, 292)]
src = im.crop((345, 435, 445, 500)).resize((150, 98), Image.LANCZOS).rotate(-20, expand=True, resample=Image.BICUBIC)  # the leather of the sleeve
cx, cy = src.width // 2, src.height // 2; src = src.crop((cx - 48, cy - 36, cx + 48, cy + 36)); t = Image.new('RGB', (W, H)); t.paste(src, (306, 372))
a = np.asarray(t).astype('f4'); yy, xx = np.mgrid[:H, :W]; x = (xx - 300) * 2.5; y = (yy - 280) * 2.5
lum = np.clip(1.25 - (x - 60) / 190, .35, 1.2) * np.clip((y - 250) / 34, .35, 1) * np.clip((405 - y) / 50, .4, 1)  # lit from the left, dark under the little finger and at the cuff
flat = a.mean((0, 1)) * 0 + np.array([68, 46, 32]); g = a.mean(-1, keepdims=True); a = flat * (.75 + g / 200) * lum[..., None]
o = im.copy(); o.paste(Image.fromarray(np.clip(a, 0, 255).astype('u1')), (0, 0), mask(heel, .6))
keep = mask([(-10, 100), (240, 100), (240, 225), (172, 262), (160, 252), (110, 268), (60, 262), (20, 270), (-10, 270)], .6); o.paste(im, (0, 0), Image.composite(keep, Image.new('L', (W, H)), Image.fromarray((np.abs(np.asarray(im).astype(int) - 150).max(-1) > 14).astype('u1') * 255).filter(ImageFilter.MinFilter(5))))
o.save(sys.argv[2], quality=95)
