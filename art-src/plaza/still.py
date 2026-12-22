import sys
from PIL import Image
D, OUT = sys.argv[1:3]
for n in sys.argv[3:]:
    im = Image.open(f'{D}/{n}-still.png').convert('RGBA')
    im.resize((640, round(640 * im.height / im.width)), Image.LANCZOS).save(f'{OUT}/../v30/plaza-{n}.webp' if n == 'furnace' else f'{OUT}/plaza-{n}.webp', quality=86, method=6)
    x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 * (a > 60)).getbbox(); s = max(x1 - x0, y1 - y0) * 1.02; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    im.crop((int(cx - s / 2), int(cy - s / 2), int(cx + s / 2), int(cy + s / 2))).resize((228, 228), Image.LANCZOS).save(f'{OUT}/thumb-{n}.webp', quality=88, method=6)
