"""Ground textures for the 3D town (src/town3d.ts) from Poly Haven CC0 sources. Run:
   python3 -I art-src/town/build_tex.py /path/to/polyhaven/tex public/tex/town
Writes 512px (wood/metal 256px) WebP, tinted toward the world palette."""
import sys, os, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stylize import stylize, resize_normal
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
tmp = tempfile.mkdtemp()
# name: (source id, tint, size, keyword args)
JOBS = {
    'grass':  ('grass_ground', '#6c8458', 512, dict(sat=0.45, amt=0.55, soft=0.45, contrast=0.8, gain=1.05)),
    'grass2': ('sparse_grass', '#66784e', 512, dict(sat=0.4, amt=0.6, soft=0.45, contrast=0.75, gain=1.0)),
    'path':   ('cobblestone_floor_04', '#8e96a8', 512, dict(sat=0.12, amt=0.8, soft=0.25, contrast=0.8, gain=0.92)),
    'dirt':   ('dry_ground_rocks', '#6e5f52', 512, dict(sat=0.35, amt=0.6, soft=0.35, contrast=0.8, gain=0.95)),
    'cliff':  ('dark_rock', '#6a7286', 512, dict(sat=0.2, amt=0.7, soft=0.3, contrast=0.9, gain=2.1)),
    'wood':   ('medieval_wood', '#7a6352', 256, dict(sat=0.35, amt=0.55, soft=0.2, contrast=0.85, gain=0.9)),
    'metal':  ('metal_plate', '#5a6272', 256, dict(sat=0.15, amt=0.75, soft=0.2, contrast=0.85, gain=1.0)),
}
NORMALS = {'path_n': ('cobblestone_floor_04', 512, 0.2)}
for name, (sid, tint, size, kw) in JOBS.items():
    p = stylize(f'{src}/{sid}/diff.jpg', f'{tmp}/{name}.png', tint, size=size, **kw)
    Image.open(p).save(f'{out}/{name}.webp', 'WEBP', quality=80, method=6)
for name, (sid, size, flat) in NORMALS.items():
    p = resize_normal(f'{src}/{sid}/nor.jpg', f'{tmp}/{name}.png', size, flat)
    Image.open(p).save(f'{out}/{name}.webp', 'WEBP', quality=85, method=6)
for f in sorted(os.listdir(out)): print(f, os.path.getsize(f'{out}/{f}'))
