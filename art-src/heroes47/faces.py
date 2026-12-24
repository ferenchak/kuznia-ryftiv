"""Face pictures for every small round or square portrait, cut from the big cutouts: f-<id>.webp, 240 px.
faces.py <public/img/v47/h>
H says where each face is in the small cutout (<id>-sm): centre x, centre y and the side of the square, measured in a
320 px wide copy of it. Run again, with new numbers, when a hero's picture changes."""
import sys
from PIL import Image
H = dict(alder=(152,36,82), bila=(158,42,104), bohdan=(166,36,82), bor=(134,40,100), danka=(152,50,80), eos=(200,34,88), fedir=(146,30,82), halyna=(154,28,82),
 hnat=(186,30,80), iryna=(178,38,88), ivo=(170,34,80), kael=(148,48,108), kit=(158,30,80), lada=(170,32,80), lesya=(166,32,86), lira=(200,34,82),
 marta=(152,34,84), mia=(154,48,82), mykyta=(160,86,92), myron=(180,30,84), nyx=(174,44,92), olena=(160,28,78), oles=(152,64,80), orysia=(136,28,78),
 ostap=(188,34,86), pylyp=(196,30,80), ruzha=(140,36,86), sava=(160,66,96), stepan=(150,26,82), svit=(146,38,90), taras=(158,74,82), tor=(188,56,130),
 vira=(182,34,82), vixen=(134,42,100), vovk=(144,88,82), wren=(134,34,84), yarko=(128,40,96), yevka=(130,36,84), zina=(178,42,86), zoryana=(180,36,88))
d = sys.argv[1]
for k, (x, y, b) in H.items():
    i = Image.open(f'{d}/{k}.webp').convert('RGBA'); i = i.crop(i.getbbox()); fw = max(i.width, i.height * .75); q = fw / 320; pad = (fw - i.width) / 2
    x0, y0, w = (x - b / 2) * q - pad, (y - b / 2) * q, b * q
    i.transform((240, 240), Image.AFFINE, (w / 240, 0, x0, 0, w / 240, y0), Image.BICUBIC).save(f'{d}/f-{k}.webp', quality=86, alpha_quality=90, method=6)
