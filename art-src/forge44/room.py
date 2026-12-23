"""The Forge's picture for the scene: the room itself and the anvil on its stump as a layer of its own (the smith stands between them).

usage: python3 room.py <forge.png> <public/img/v44/forge>
"""
import sys

import cv2
import numpy as np
from PIL import Image

im = Image.open(sys.argv[1]).convert('RGB'); im.save(f'{sys.argv[2]}/room.webp', quality=88, method=6); W, H = im.size
ANVIL = [(1106, 625), (1130, 621), (1190, 619), (1378, 632), (1382, 635), (1485, 647), (1491, 650), (1478, 660), (1420, 688), (1380, 701), (1364, 704), (1363, 725), (1372, 750), (1382, 759), (1383, 773), (1408, 776), (1411, 800), (1420, 823), (1421, 850), (1418, 862), (1424, 935), (1428, 945), (1428, 970), (1410, 986),
         (1380, 999), (1310, 1011), (1260, 1009), (1180, 996), (1135, 976), (1121, 960), (1117, 940), (1121, 922), (1127, 915), (1131, 850), (1127, 830), (1130, 809), (1136, 800), (1138, 772), (1147, 765), (1148, 747), (1170, 727), (1176, 700), (1165, 673), (1130, 655), (1106, 645)]
big = cv2.fillPoly(np.zeros((H * 4, W * 4), np.uint8), [np.array(ANVIL, np.int32) * 4], 255); a = cv2.GaussianBlur(cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA), (0, 0), .7)
x0, y0, x1, y1 = 1100, 612, 1500, 1016; Image.fromarray(np.dstack([np.asarray(im), a])[y0:y1, x0:x1]).save(f'{sys.argv[2]}/anvil.webp', quality=90, method=6)
