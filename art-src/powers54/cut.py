"""Cuts the 2x2 sheets of the power pictures (kept outside the repo, art-src/powers54 of the project files) into one
512 px square per power and the 6x6 sheet the reels run on. python3 cut.py <folder with s0..s8.png>"""
import sys, os
from PIL import Image
SHEETS = ['ring ice quick rico', 'bounce back sides venom', 'orb leaf magnet frost', 'chain steps pierce thunder', 'sprite mirror mines leech',
          'hammer split nova stars', 'hole blades slow life', 'wolf crown winter phoenix', 'double wyrm rest harden']
ORDER = [i for s in SHEETS for i in s.split()][:34]  # the order of POWERS54
src, here = sys.argv[1], os.path.dirname(os.path.abspath(__file__)); out = f'{here}/../../public/img/v54'; os.makedirs(f'{out}/pw', exist_ok=True)

def edge(im, x0, x1, axis):
    """The black gap between two cells: the darkest line near the middle."""
    g = im.convert('L').resize((im.width, im.height)); px = g.load(); best = (1e9, 0)
    for k in range(x0, x1):
        v = sum(px[(k, j) if axis == 0 else (j, k)] for j in range(0, im.width, 7)); best = min(best, (v, k))
    return best[1]
pics = {}
for n, ids in enumerate(SHEETS):
    f = f'{src}/s{n}.png'
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGB'); w = im.width; m = round(w * .03); cx, cy = edge(im, w // 2 - m, w // 2 + m, 0), edge(im, w // 2 - m, w // 2 + m, 1); p = 9
    for i, (x0, y0, x1, y1) in enumerate([(p, p, cx - p, cy - p), (cx + p, p, w - p, cy - p), (p, cy + p, cx - p, w - p), (cx + p, cy + p, w - p, w - p)]):
        s = min(x1 - x0, y1 - y0); x, y = (x0 + x1 - s) // 2, (y0 + y1 - s) // 2
        id = ids.split()[i]; pics[id] = im.crop((x, y, x + s, y + s)); pics[id].resize((576, 576), Image.LANCZOS).save(f'{out}/pw/{id}.webp', quality=84, method=6)
C = 200; sheet = Image.new('RGB', (6 * C, 6 * C)); have = list(pics.values())
for i, id in enumerate(ORDER): sheet.paste(pics.get(id, have[i % len(have)]).resize((C, C), Image.LANCZOS), ((i % 6) * C, (i // 6) * C))
sheet.save(f'{out}/reel.webp', quality=78, method=6); print(len(pics), 'pictures', cx, cy)
