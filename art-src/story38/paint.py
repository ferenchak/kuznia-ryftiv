"""Story pictures: the square originals -> the files the story player loads.

usage: python3 paint.py photo <folder with <id>-<i>.jpg> <public/img/v38/story>

`photo` (v44) enlarges with Lanczos and a light sharpening, which keeps skin, stone and cloth natural. For the old ink-style
paintings give anime.onnx instead: it comes from RealESRGAN_x4plus_anime_6B.pth through esrgan_onnx.py (6 blocks), and draws outlines.
Writes for each picture: -4k (3840x2160), -w (2560x1440), -t (1440x1772) and, for a chapter's first picture, -s (640x360).
scenes.json's `crop` says which part of the square the wide files keep: 0 its top, 1 its bottom, 0.5 (the default) its middle.
Pictures whose -4k file is newer than the source are skipped, so it can be stopped and run again.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

TILE, PAD = 192, 12


def enlarge(session, im):
    a = np.asarray(im)
    h, w = a.shape[:2]
    out = np.zeros((h * 4, w * 4, 3), np.uint8)
    for y in range(0, h, TILE):
        for x in range(0, w, TILE):
            y0, x0, y1, x1 = max(0, y - PAD), max(0, x - PAD), min(h, y + TILE + PAD), min(w, x + TILE + PAD)
            part = a[y0:y1, x0:x1].transpose(2, 0, 1)[None].astype(np.float32) / 255
            big = (session.run(None, {'x': part})[0][0].clip(0, 1) * 255).round().astype(np.uint8).transpose(1, 2, 0)
            ye, xe = min(h, y + TILE), min(w, x + TILE)
            out[y * 4:ye * 4, x * 4:xe * 4] = big[(y - y0) * 4:(ye - y0) * 4, (x - x0) * 4:(xe - x0) * 4]
    return Image.fromarray(out)


def main():
    model, src, dst = sys.argv[1:4]
    crop = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scenes.json')))['crop']
    session = None
    if model != 'photo':
        import onnxruntime as ort
        session = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
    for name in sorted(os.listdir(src)):
        stem, ext = os.path.splitext(name)
        if ext not in ('.jpg', '.png'):
            continue
        path, done = os.path.join(src, name), os.path.join(dst, f'{stem}-4k.webp')
        if os.path.exists(done) and os.path.getmtime(done) > os.path.getmtime(path):
            continue
        im = Image.open(path).convert('RGB')
        w, h = im.size
        top = round((h - w * 9 // 16) * crop.get(stem, 0.5))
        wide = im.crop((0, top, w, top + w * 9 // 16))
        tw = h * 1440 // 1772
        tall = im.crop(((w - tw) // 2, 0, (w - tw) // 2 + tw, h))
        save = lambda p, size, tag, q: p.resize(size, Image.LANCZOS).save(os.path.join(dst, f'{stem}-{tag}.webp'), quality=q, method=6)
        save(tall if session else tall.resize((1440, 1772), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 70, 2)), (1440, 1772), 't', 84)
        big = enlarge(session, wide) if session else wide.resize((3840, 2160), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 80, 2))
        save(big, (2560, 1440), 'w', 84)
        if stem.endswith('-0'):
            save(big, (640, 360), 's', 82)
        save(big, (3840, 2160), '4k', 80)
        print(stem, os.path.getsize(done) // 1024, 'KB', flush=True)


if __name__ == "__main__":
    main()
