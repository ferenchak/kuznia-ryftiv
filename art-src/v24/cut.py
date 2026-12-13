import numpy as np
from PIL import Image
from rembg import remove, new_session
from scipy import ndimage
sess = new_session('isnet-general-use')
def cut(path, tag):
    im = Image.open(path).convert('RGB')
    out = remove(im, session=sess); a = np.array(out)
    m = a[:, :, 3] > 40
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=3))
    objs = ndimage.find_objects(lab); sizes = ndimage.sum(m, lab, range(1, n + 1))
    keep = [i for i in np.argsort(-sizes) if sizes[i] > 20000]
    res = []
    for k, i in enumerate(sorted(keep, key=lambda i: objs[i][1].start)):
        sl = objs[i]; sub = a[sl].copy(); sub[:, :, 3] = np.where(lab[sl] == i + 1, sub[:, :, 3], 0)
        Image.fromarray(sub).save(f'/tmp/nb/{tag}-{k}.png'); res.append(sub.shape)
    print(tag, res)
cut('/mnt/project-files/riftforge/design/base-concept/owner-v1/03-Growth.png', 'grow')
cut('/mnt/project-files/riftforge/design/base-concept/owner-v1/01-Town.png', 'town')
cut('/mnt/project-files/riftforge/design/base-concept/owner-v1/09-Rift.png', 'rift')
