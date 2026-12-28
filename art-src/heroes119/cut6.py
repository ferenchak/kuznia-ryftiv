# the five heroes of v119: the weapon is taken out of the hand, what it covered is painted in. python3 cut6.py [id …], writes <working folder>/six/<id>-ref.png
import sys, os, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT', '/tmp/w/six'); S = 4
def L(k): return Image.open(f'{HERE}/../../public/img/v47/h/{k}.webp').convert('RGBA')
def poly(size, ps, blur=1):
    k = Image.new('L', (size[0] * 2, size[1] * 2), 0); ImageDraw.Draw(k).polygon([(x * 2, y * 2) for x, y in ps], fill=255)
    return np.asarray(k.filter(ImageFilter.GaussianBlur(blur)).resize(size, Image.LANCZOS)) / 255
CUT = {
 'zoryana': dict(erase=[[(0, 0), (285, 0), (296, 195), (284, 214), (268, 238), (222, 246), (216, 380), (214, 398), (205, 404), (170, 404), (150, 398), (0, 398)],
                        [(0, 505), (160, 505), (185, 502), (205, 501), (222, 496), (236, 505), (262, 640), (262, 750), (0, 750)],
                        [(948, 300), (790, 300), (778, 380), (785, 430), (782, 480), (788, 505), (792, 522), (800, 540), (815, 540), (948, 540)]],
                 steel=[[(735, 456), (782, 470), (790, 520), (800, 536), (770, 532), (735, 526), (700, 530), (690, 520), (715, 505), (745, 490)]]),
 'fedir': dict(erase=[[(0, 0), (185, 0), (185, 250), (128, 330), (118, 352), (100, 356), (85, 361), (62, 361), (45, 364), (0, 364)],
                      [(0, 446), (70, 446), (105, 440), (113, 500), (128, 640), (152, 900), (172, 1080), (174, 1178), (0, 1178)],
                      [(960, 440), (640, 440), (622, 560), (612, 640), (600, 668), (578, 668), (566, 700), (572, 740), (568, 800), (572, 850), (572, 960), (566, 990), (572, 1030), (640, 1100), (640, 1178), (960, 1178)]]),
 'oles': dict(erase=[[(0, 0), (240, 0), (240, 170), (205, 206), (194, 205), (186, 199), (178, 198), (170, 201), (166, 214), (160, 205), (148, 198), (135, 192), (122, 198), (112, 206), (0, 206)],
                     [(480, 0), (754, 0), (754, 235), (620, 235), (590, 205), (545, 205), (520, 60)]],
              fill=[[(112, 248), (128, 244), (134, 248), (154, 276), (148, 286), (138, 284)]], steel=[[(112, 250), (134, 246), (152, 276), (138, 282)]]),
 'mykyta': dict(erase=[[(0, 0), (300, 0), (290, 200), (238, 262), (236, 300), (230, 345), (218, 345), (210, 336), (196, 330), (186, 334), (182, 350), (174, 318), (180, 300), (172, 284), (150, 279), (130, 288), (118, 304), (0, 304)],
                       [(0, 398), (92, 398), (106, 392), (130, 398), (152, 404), (152, 426), (136, 436), (120, 446), (116, 460), (126, 490), (134, 520), (166, 545), (204, 560), (262, 540), (292, 552), (312, 562), (320, 580), (300, 592), (284, 606), (276, 640), (0, 640)],
                       [(600, 0), (866, 0), (866, 272), (640, 272)]]),
 'iryna': dict(erase=[[(0, 520), (112, 520), (128, 520), (140, 532), (152, 540), (120, 600), (80, 700), (0, 700)], [(180, 455), (196, 440), (214, 414), (218, 430), (206, 470), (208, 492), (196, 478)]]),
}
def body(k):
    im = L(k); a = np.asarray(im).astype('f4').copy(); c = CUT[k]
    if k == 'iryna':  # the orb hides the chest: the straps of the belt go on upward, then the glow round it is taken out
        up = 118; f = np.roll(a, -up, 0); m = poly(im.size, [(236, 300), (262, 272), (300, 262), (345, 262), (385, 280), (408, 310), (412, 370), (392, 412), (360, 432), (300, 436), (262, 432), (230, 445), (206, 492), (196, 480), (190, 455), (212, 420), (240, 380)], 6)[..., None]
        ok = f[..., 3:] > 250; a[..., :3] = np.where(ok, a[..., :3] * (1 - m) + f[..., :3] * m, a[..., :3])
        w = poly(im.size, [(200, 240), (440, 240), (440, 460), (200, 460)], 20)[..., None]; g = a[..., :3].mean(-1, keepdims=True); blue = np.clip((a[..., 2:3] - a[..., 0:1] - 18) / 50, 0, 1) * w
        a[..., :3] = a[..., :3] * (1 - blue) + np.minimum(g, 70) * np.array([.85, .75, .95]) * blue
    for p in c.get('steel', []):
        m = poly(im.size, p, 5)[..., None]; g = a[..., :3].mean(-1, keepdims=True); a[..., :3] = a[..., :3] * (1 - m) + (22 + g * .22) * np.array([.95, 1, 1.08]) * m
    e = np.zeros(im.size[::-1])
    for p in c['erase']: e = np.maximum(e, poly(im.size, p))
    if c.get('fill'):
        m = np.zeros(im.size[::-1])
        for p in c['fill']: m = np.maximum(m, poly(im.size, p, .5))
        r = cv2.cvtColor(cv2.inpaint(cv2.cvtColor(a[..., :3].astype('u1'), cv2.COLOR_RGB2BGR), ((m > .15) | (a[..., 3] < 200)).astype('u1'), 5, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB); a[..., :3] = np.where((m > .15)[..., None], r, a[..., :3])
    a[..., 3] *= 1 - e; a = a.astype('u1'); al = (a[..., 3] > 40).astype('u1'); n, lab, st, _ = cv2.connectedComponentsWithStats(al); keep = (lab == 1 + np.argmax(st[1:, 4])).astype('u1')  # one figure, nothing loose
    a[..., 3] = np.where(cv2.dilate(keep, np.ones((5, 5))) > 0, a[..., 3], 0); o = Image.fromarray(a); o.save(f'{OUT}/{k}-cut.png')
    h = o.crop(o.getbbox()); g = Image.new('RGBA', (1300, 1300), (150, 150, 150, 255)); g.alpha_composite(h, ((1300 - h.width) // 2, (1300 - h.height) // 2)); g.convert('RGB').save(f'{OUT}/{k}-ref.png')
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k in sys.argv[1:] or CUT: body(k)
