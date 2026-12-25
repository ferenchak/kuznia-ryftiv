"""Face pictures f-<id>.webp (240 px) for every small portrait, and the FACE table for src/castpaint.ts.
faces.py <public/img/v60/h>
H says where each face is in the small cutout (<id>-sm): centre x, centre y and the side of the square, measured in a
320 px wide copy of it. Run again, with new numbers, when a hero's picture changes."""
import os, sys
from PIL import Image
H = dict(bor=(160,84,104), lira=(186,36,64), wren=(147,40,68), eos=(169,66,72), tor=(160,54,80), olena=(164,48,80), pylyp=(174,66,88), danka=(207,38,64), bohdan=(156,41,72),
 ruzha=(177,74,78), sava=(179,62,80), mia=(166,90,62), nyx=(173,82,68), vixen=(188,52,84), ostap=(143,100,74), marta=(163,49,84), kael=(160,98,88), zoryana=(131,40,64), kit=(151,64,100),
 myron=(166,36,70), lesya=(160,60,64), yarko=(166,56,96), bila=(143,82,70),
 vovk=(175,52,100), zina=(162,55,64), iryna=(174,34,58), svit=(208,130,80), stepan=(168,45,84), halyna=(168,36,64), fedir=(180,85,84), lada=(188,48,72), ivo=(180,50,76), orysia=(158,45,72), mykyta=(205,66,104), oles=(185,42,70), vira=(172,44,62),
 yevka=(158,62,80), taras=(168,88,84), alder=(190,82,84), hnat=(172,95,100))
if __name__ == '__main__':
    d = sys.argv[1]; T = []
    for k, (x, y, b) in H.items():
        if not os.path.exists(f'{d}/{k}.webp'): continue
        big = Image.open(f'{d}/{k}.webp').convert('RGBA'); box = big.getbbox(); i = big.crop(box); fw = max(i.width, i.height * .75); q = fw / 320; pad = (fw - i.width) / 2
        x0, y0, w = (x - b / 2) * q - pad, (y - b / 2) * q, b * q
        i.transform((240, 240), Image.AFFINE, (w / 240, 0, x0, 0, w / 240, y0), Image.BICUBIC).save(f'{d}/f-{k}.webp', quality=86, alpha_quality=90, method=6)
        s = lambda v: f'{v:.3f}'.lstrip('0'); T.append(f"{k}: [{', '.join(map(s, ((x * q - pad + box[0]) / big.width, (y * q + box[1]) / big.height, b * q / big.height, x / 320, y * q / i.height, b * q / i.height)))}]")
    print('{ ' + ', '.join(T) + ' }')
