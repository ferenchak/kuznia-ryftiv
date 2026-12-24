"""The battle halls' decks and gate walls: PNG originals to WebP.
python3 halls.py <folder with deck/1..6.png wall/1..6.png> <out folder>   (originals: project files, riftforge/art-src/halls48)"""
import sys
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
for kind, q in (('deck', 80), ('wall', 82)):
    for i, name in enumerate(['citadel', 'cinder', 'crypt', 'drowned', 'glass', 'engine'], 1):
        f = src / kind / f'{i}.png'
        if not f.exists(): continue
        im = Image.open(f).convert('RGB'); o = out / f'{name}-{kind}.webp'; im.save(o, quality=q, method=6); print(o.name, im.size, o.stat().st_size // 1024, 'KB')
