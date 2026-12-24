"""Cuts the battle halls' props out of their sheets (2 x 2 on flat grey) into public/img/v48.
python3 props.py <folder with 1.png 2.png 3.png> <out folder>   (originals: project files, riftforge/art-src/halls48)"""
import sys
import cv2
import numpy as np
from PIL import Image
from key import key

src, out = sys.argv[1], sys.argv[2]
NAMES = {1: ['pillar-citadel', 'pillar-cinder', 'pillar-crypt', 'pillar-drowned'], 2: ['pillar-glass', 'pillar-engine', 'block-light', 'block-dark'], 3: ['crystal-violet', 'crystal-ember', 'crystal-ice', 'brazier']}
WIDE = {'pillar': 360, 'block-': 360, 'crysta': 340, 'brazie': 260}
for n, names in NAMES.items():
    im = np.asarray(Image.open(f'{src}/{n}.png').convert('RGB')).astype(np.float32); H, W = im.shape[:2]
    a = key(im); m = (a[..., 3] > 90).astype(np.uint8); _, lab, st, cen = cv2.connectedComponentsWithStats(m)
    for q, name in enumerate(names):
        r, c = divmod(q, 2); box = [W, H, 0, 0]
        for i in range(1, len(st)):  # every piece whose middle lies in this quarter
            if st[i, 4] > 300 and int(cen[i][1] > H / 2) == r and int(cen[i][0] > W / 2) == c:
                x, y, w, h = st[i, :4]; box = [min(box[0], x), min(box[1], y), max(box[2], x + w), max(box[3], y + h)]
        p = Image.fromarray(a[max(0, box[1] - 2):box[3] + 1, max(0, box[0] - 2):box[2] + 2]); k = WIDE[name[:6]] / p.width
        p = p.resize((WIDE[name[:6]], round(p.height * k)), Image.LANCZOS); p.save(f'{out}/{name}.webp', quality=84, method=6); print(name, p.size)
