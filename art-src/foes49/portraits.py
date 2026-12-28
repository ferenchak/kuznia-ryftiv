"""python3 portraits.py <folder of portraits.cjs>: cuts each picture to its figure and writes the clan's and the fall sheet's sizes."""
import os, sys; from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/img'); NAMES = {22: 'stove', 23: 'coil', 24: 'lamp', 25: 'rose', 26: 'engine', 27: 'moth'}
os.makedirs(f'{ROOT}/v128', exist_ok=True)
for a, n in NAMES.items():
    im = Image.open(f'{sys.argv[1]}/{a}.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 12)).getbbox()); print(a, n, im.size)
    big = im.copy(); big.thumbnail((950, 950), Image.LANCZOS); big.save(f'{ROOT}/v57/guard-{n}.webp', quality=88, method=6)
    im.thumbnail((300, 300), Image.LANCZOS); im.save(f'{ROOT}/v128/foe-{a}.webp', quality=86, method=6)
