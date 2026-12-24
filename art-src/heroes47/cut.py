"""Heroes photographed on flat grey -> cutouts that all stand on one line.
cut.py <dir of <hid>.png> <public/img/v47/h>   needs opencv, numpy, pillow
Every file gets the same frame: the hero's soles rest on the bottom edge, the feet are centred on it, so CSS can stand
any hero on a dais by the middle of the bottom edge. Prints the size of each and its widest reach."""
import os, sys, cv2, numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../icons44'))
from key import key
def holes(im, a):
    """The grey seen between an arm and the body, or between bowstrings: flat, as grey as the background, and shut in."""
    bg = np.median(im[a[..., 3] == 0], 0); d = np.abs(im - bg).max(-1); flat = (d < 15) & (a[..., 3] > 0) & ((im.max(-1) - im.min(-1)) < 12)
    flat = cv2.morphologyEx(flat.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))); n, lab, st, _ = cv2.connectedComponentsWithStats(flat, connectivity=4)
    cut = np.zeros(flat.shape, np.float32)
    for i in range(1, n):
        if st[i, 4] > 120 and np.std(im[lab == i].mean(-1)) < 5: cut[lab == i] = 1
    a = a.copy(); a[..., 3] = (a[..., 3] * (1 - cv2.GaussianBlur(cv2.dilate(cut, np.ones((3, 3))), (0, 0), .8))).astype(np.uint8); return a
only = set(sys.argv[3:]); src, dst = sys.argv[1:3]
for f in sorted(os.listdir(src)):
    if not f.endswith('.png') or (only and f[:-4] not in only): continue
    im = np.asarray(Image.open(f'{src}/{f}').convert('RGB')).astype(np.float32); a = holes(im, key(im)); m = a[..., 3] > 40
    ys, xs = np.where(m); y0, y1 = ys.min(), ys.max() + 1; H = y1 - y0
    foot = np.where(m[y1 - int(H * .12):y1].any(0))[0]; cx = (foot.min() + foot.max()) / 2; half = int(np.ceil(max(cx - xs.min(), xs.max() + 1 - cx))) + 2
    W = half * 2; out = np.zeros((H, W, 4), np.uint8); x0 = int(round(cx)) - half; sx0, sx1 = max(0, x0), min(a.shape[1], x0 + W); out[:, sx0 - x0:sx1 - x0] = a[y0:y1, sx0:sx1]
    i = Image.fromarray(out); n = f[:-4]
    k = min(1, 1180 / H); i = i.resize((round(W * k), round(H * k)), Image.LANCZOS) if k < 1 else i; i.save(f'{dst}/{n}.webp', quality=88, alpha_quality=92, method=6)
    # the small one: the hero alone in a 3:4 frame, standing on its bottom edge, as the old small cutouts did
    b = i.crop(i.getbbox()); fw = max(b.width, round(b.height * .75)); t = Image.new('RGBA', (fw, b.height)); t.paste(b, ((fw - b.width) // 2, 0)); s = t.resize((round(fw * 560 / b.height), 560), Image.LANCZOS)
    s.save(f'{dst}/{n}-sm.webp', quality=84, alpha_quality=90, method=6)
    print(n, i.size, os.path.getsize(f'{dst}/{n}.webp') // 1024, 'K', os.path.getsize(f'{dst}/{n}-sm.webp') // 1024, 'K')
