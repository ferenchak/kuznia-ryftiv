"""v105: a smaller twin (.avif) beside each heavy picture (.webp).

The server hands the twin out under the same address to a browser that says it reads AVIF (server.mjs), so nothing in the
game's code names it. For each picture the lowest quality that stays like the original (block SSIM of 0.98 and up) is taken,
and the twin is kept only when it saves a fifth or more. Run again after a picture changes:
    python3 art-src/avif/make.py            every picture that is new or has changed
    python3 art-src/avif/make.py v47/map    only the ones whose path holds this text
"""
import glob, hashlib, io, json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

ROOT, LEAST, LIKE, SAVE = 'public/img/', 90_000, 0.98, 0.8


# The picture each twin was made from. tests/speed105.test.mjs fails when a picture changed and its twin did not.
OF = 'art-src/avif/of.json'
mark = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:12]


def like(a, b):
    a, b = (np.asarray(x.convert('L'), np.float32) for x in (a, b))
    def m(x):
        k = 8; h, w = x.shape
        return x[:h // k * k, :w // k * k].reshape(h // k, k, w // k, k).mean((1, 3))
    ma, mb = m(a), m(b); va, vb, c = m(a * a) - ma ** 2, m(b * b) - mb ** 2, m(a * b) - ma * mb
    return float((((2 * ma * mb + 6.5) * (2 * c + 58.5)) / ((ma ** 2 + mb ** 2 + 6.5) * (va + vb + 58.5))).mean())


def one(f):
    was, out, im = os.path.getsize(f), f[:-5] + '.avif', Image.open(f)
    if getattr(im, 'n_frames', 1) > 1: return f, was, 0
    im.load()
    if im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] == 255: im = im.convert('RGB')
    for q in (60, 66, 72, 78):
        o = io.BytesIO(); im.save(o, 'AVIF', quality=q, speed=5, max_threads=1)
        if o.tell() > was * SAVE: break
        if like(im, Image.open(io.BytesIO(o.getvalue()))) >= LIKE:
            with open(out, 'wb') as h: h.write(o.getvalue())
            return f, was, o.tell()
    if os.path.exists(out): os.remove(out)  # an older twin of a picture that changed
    return f, was, 0


if __name__ == '__main__':
    want = sys.argv[1] if len(sys.argv) > 1 else ''
    of = json.load(open(OF)) if os.path.exists(OF) else {}  # picture: [mark, has a twin]
    fs = [f for f in sorted(glob.glob(ROOT + '**/*.webp', recursive=True)) if want in f and os.path.getsize(f) >= LEAST
          and of.get(f[len(ROOT):], [''])[0] != mark(f)]
    with ProcessPoolExecutor(3) as ex: r = list(ex.map(one, fs))
    done = [x for x in r if x[2]]
    for f, _, b in r: of[f[len(ROOT):]] = [mark(f), bool(b)]
    json.dump(of, open(OF, 'w'), indent=0, sort_keys=True)
    print(f'{len(fs)} pictures, {len(done)} twins: {sum(x[1] for x in done) / 1e6:.1f} MB -> {sum(x[2] for x in done) / 1e6:.1f} MB')
    for f, a, b in sorted(done, key=lambda x: x[2] - x[1])[:12]: print(a // 1024, b // 1024, f)
