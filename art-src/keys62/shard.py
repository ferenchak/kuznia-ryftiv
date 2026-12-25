"""A key shard: the bit of the Temple key, broken off, with Rift light in the break. python3 art-src/keys62/shard.py"""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
K = 4
im = Image.open('public/img/v44/r-key.webp').convert('RGBA'); w, h = im.size
big = im.resize((w * K, h * K), Image.LANCZOS); s = w * K / 192
# the break runs across the shaft, jagged; everything towards the bow falls away
edge = [(104, 38), (113, 52), (106, 60), (117, 69), (111, 78), (124, 90), (120, 104)]
mask = Image.new('L', big.size, 0)
ImageDraw.Draw(mask).polygon([(x * s, y * s) for x, y in edge] + [(192 * s, 140 * s), (192 * s, 0), (90 * s, 0)], fill=255)
a = ImageChops.multiply(big.getchannel('A'), mask); big.putalpha(a)
line = Image.new('L', big.size, 0); ImageDraw.Draw(line).line([(x * s, y * s) for x, y in edge], fill=255, width=int(5 * s), joint='curve')
near = ImageChops.multiply(line.filter(ImageFilter.GaussianBlur(1.2 * s)), a)
glow = Image.new('RGBA', big.size, (120, 238, 255, 0)); glow.putalpha(near)
big = Image.alpha_composite(big, glow)
box = big.getchannel('A').getbbox(); cut = big.crop(box); side = int(max(cut.size) * 1.16)
halo = Image.new('RGBA', (side, side), (0, 0, 0, 0)); at = ((side - cut.width) // 2, (side - cut.height) // 2)
soft = Image.new('L', (side, side), 0); soft.paste(line.crop(box), at); soft = soft.filter(ImageFilter.GaussianBlur(7 * s)).point(lambda v: min(255, int(v * 1.5)))
halo = Image.new('RGBA', (side, side), (63, 230, 255, 0)); halo.putalpha(soft)
halo.alpha_composite(cut, at)
halo.resize((192, 192), Image.LANCZOS).save('public/img/v62/shard.webp', quality=90)
