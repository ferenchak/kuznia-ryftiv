"""Town v46: every building gets its own colours. The photographs stay as they are; grey slate, stone and cloth are dyed.
   PAINT: name -> [(polygon in 400ths of the original picture, target colour, strength, what it may touch)], painted in order.
   what: 'grey' = colourless material (slate, stone, lead), 'cold' = bluish slate beside warm stone, 'green' = green slate and cloth"""
import cv2
import numpy as np

FULL = [(0, 0), (400, 0), (400, 400), (0, 400)]
SAND, IVORY, ROSE = (224, 178, 118), (242, 214, 166), (240, 170, 176)
KEEP = [(FULL, IVORY, .62, 'grey')]
PAINT = {
    'keep1': KEEP, 'keep2': KEEP, 'keep3': KEEP,
    'furnace': [(FULL, (222, 184, 152), .46, 'grey')], 'vault': [(FULL, IVORY, .60, 'grey')], 'hall': [(FULL, SAND, .62, 'grey')],
    'gate': [(FULL, (222, 190, 150), .62, 'grey')], 'market': [(FULL, (226, 214, 202), .56, 'grey')], 'tower': [(FULL, (178, 196, 218), .60, 'grey')],
    'sluice': [(FULL, (206, 204, 184), .42, 'grey')], 'relics': [(FULL, (222, 200, 224), .46, 'grey')], 'armory': [(FULL, (232, 196, 178), .60, 'grey')],
    'beacon': [(FULL, (246, 224, 196), .66, 'grey')], 'workshop': [(FULL, SAND, .62, 'grey')], 'shrine': [(FULL, ROSE, .66, 'grey')], 'tap': [(FULL, SAND, .62, 'grey')],
    'land-south': [(FULL, (226, 170, 104), .66, 'grey')], 'land-far': [(FULL, (232, 172, 164), .60, 'grey')], 'pad': [(FULL, (232, 200, 150), .62, 'grey')],
}
BLUE, TEAL, CRIMSON, COPPER, MEADOW = (40, 92, 220), (8, 138, 130), (196, 52, 40), (206, 104, 52), (92, 158, 62)
ROOF = {
    'keep2': [([(108, 60), (190, 62), (300, 60), (304, 142), (244, 138), (200, 126), (156, 138), (92, 142)], BLUE, .95, 'cold'), ([(58, 8), (138, 8), (138, 46), (92, 92), (58, 92)], BLUE, .95, 'cold'), ([(262, 8), (344, 8), (344, 92), (306, 92), (262, 46)], BLUE, .95, 'cold')],
    'keep1': [([(92, 106), (308, 106), (308, 204), (250, 196), (200, 186), (150, 196), (92, 204)], BLUE, .95, 'cold')], 'keep3': [([(100, 55), (300, 55), (300, 208), (100, 208)], BLUE, .95, 'cold')],
    'furnace': [([(144, 6), (304, 6), (300, 168), (240, 164), (140, 172)], COPPER, .85, 'grey')],
    'vault': [([(84, 80), (285, 80), (320, 268), (268, 266), (248, 230), (202, 172), (160, 228), (140, 270), (80, 270)], (16, 142, 122), .95, 'cold')],
    'hall': [([(38, 130), (104, 20), (208, 96), (136, 214)], CRIMSON, .95, 'cold'), ([(228, 104), (326, 194), (316, 204), (226, 122)], CRIMSON, .9, 'cold'), ([(188, 32), (248, 32), (248, 72), (188, 72)], CRIMSON, .9, 'cold')],
    'gate': [([(40, 78), (86, 78), (86, 176), (40, 176)], (178, 40, 120), .95, 'green'), ([(304, 78), (352, 78), (352, 176), (304, 176)], (178, 40, 120), .95, 'green')],
    'market': [([(280, 110), (350, 118), (376, 196), (284, 190)], (232, 148, 44), .95, 'cold')],
    'tower': [([(84, 180), (150, 180), (150, 280), (84, 280)], (226, 96, 32), .95, 'green'), ([(218, 200), (264, 200), (264, 284), (218, 284)], (226, 96, 32), .95, 'green')],
    'sluice': [([(140, 10), (248, 10), (248, 56), (140, 56)], TEAL, .95, 'grey'), ([(60, 165), (208, 165), (208, 224), (60, 224)], TEAL, .95, 'grey'), ([(222, 78), (256, 78), (256, 110), (222, 110)], TEAL, .95, 'grey')],
    'armory': [([(50, 90), (350, 90), (350, 168), (50, 168)], (48, 82, 168), .95, 'green')],
    'workshop': [([(74, 100), (366, 100), (366, 244), (74, 244)], (226, 150, 40), .95, 'green')],
    'land-south': [([(30, 90), (120, 60), (290, 60), (370, 100), (366, 210), (300, 250), (100, 250), (36, 200)], MEADOW, .72, 'soil')],
    'land-far': [([(20, 150), (90, 70), (300, 70), (376, 150), (330, 250), (250, 262), (120, 262), (60, 220)], MEADOW, .72, 'soil')],
    'shrine': [([(80, 230), (320, 230), (320, 290), (80, 290)], (176, 44, 116), .9, 'green')],
}


# how much lighter the stone gets
LIFT = {'furnace': .42, 'beacon': .8, 'keep1': .72, 'keep2': .72, 'keep3': .72, 'vault': .72, 'shrine': .7, 'land-south': .3, 'land-far': .3}


def lab(rgb):
    return cv2.cvtColor(np.clip(rgb, 0, 255).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)


def sm(lo, hi, x):
    k = np.clip((x - lo) / (hi - lo), 0, 1); return k * k * (3 - 2 * k)


def dye(o, name):
    """o: RGBA after the key, in the original picture's frame. What a thing is made of is read from the photograph itself; roofs and cloth first, the stone gets the rest"""
    H, W = o.shape[:2]; q = lab(o[..., :3].astype(np.float32)); L, a, b = q[..., 0], q[..., 1] - 128, q[..., 2] - 128; C = np.hypot(a, b)
    soft = cv2.GaussianBlur(C, (0, 0), W / 1000); left = np.ones((H, W), np.float32); out = np.zeros_like(q)
    for poly, col, k, what in ROOF.get(name, []) + PAINT.get(name, []):
        m = np.ones((H, W), np.float32)
        if poly is not FULL:
            m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(np.float32(poly) * [W / 400, H / 400]).astype(np.int32)], 255); m = cv2.GaussianBlur(m, (0, 0), W / 700).astype(np.float32) / 255
        if what == 'grey': m *= 1 - sm(13, 26, soft)
        elif what == 'cold': m *= (1 - sm(4, 12, b)) * (1 - sm(30, 46, C))
        elif what == 'green': m *= sm(1, 6, -a) * (1 - sm(150, 200, L)) * (1 - sm(30, 44, C))
        elif what == 'soil': m *= sm(5, 10, b) * (1 - sm(17, 22, soft)) * (1 - sm(120, 160, L))  # bare earth: grass grows over it
        m = np.minimum(m * (min(k * 1.3, .92) if poly is FULL else k), left); left -= m
        t = lab(np.uint8([[col]]))[0, 0]; f = np.sqrt(np.clip(L / max(t[0], 1), 0, 1.25))  # deep shade keeps less colour
        lift = 1 + (LIFT.get(name, .66) if poly is FULL else .42) * sm(20, 90, L)
        out += np.dstack([np.clip(L * lift, 0, 250), 128 + (t[1] - 128) * f, 128 + (t[2] - 128) * f]) * m[..., None]
    q = q * left[..., None] + out; o = o.copy(); o[..., :3] = cv2.cvtColor(np.clip(q, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB); return o
