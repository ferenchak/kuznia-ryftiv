"""cuts the row into squares; every icon keeps the row's scale, is centred on its own width and stands on one line"""
import sys, os
from PIL import Image, ImageEnhance, ImageFilter
SET = {'icons': ('dock', ('shop', 'heroes', 'rift', 'town', 'forge', 'temple')), 'icons_side': ('side', ('gifts', 'upgrades', 'build', 'story', 'neighbours'))}
which = sys.argv[3] if len(sys.argv) > 3 else 'icons'; pre, names = SET[which]; im = Image.open(f'{sys.argv[1]}/{which}.png').convert('RGBA'); out = sys.argv[2]; os.makedirs(out, exist_ok=True); c = im.width / len(names); N = int(c * .98)
for i, n in enumerate(names):
    q = im.crop((int(i * c), 0, int((i + 1) * c), im.height)); x0, y0, x1, y1 = q.getchannel('A').point(lambda a: 255 * (a > 90)).getbbox()
    N2 = N - 12; k = min(N2 / (x1 - x0), N2 / (y1 - y0)); q = q.crop((x0, y0, x1, y1)); q = q.resize((round(q.width * k), round(q.height * k)), Image.LANCZOS)
    a = q.getchannel('A'); q = ImageEnhance.Color(ImageEnhance.Brightness(q.convert('RGB')).enhance(1.04 if n == 'rift' else 1.22)).enhance(1.35 if n == 'rift' else 1.18)      # they are seen at 50 px: louder paint, thicker ink
    m = Image.new('L', (N, N)); m.paste(a, ((N - q.width) // 2, N - 6 - q.height)); ink = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1))
    s = Image.new('RGBA', (N, N), (11, 13, 20, 0)); s.putalpha(ink); s.paste(q, ((N - q.width) // 2, N - 6 - q.height), a); s.save(f'{out}/{pre}-{n}.webp', quality=90, method=6); print(n, q.size, N)
