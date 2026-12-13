import sys, numpy as np
from PIL import Image
from rembg import remove, new_session
src=sys.argv[1]; out=sys.argv[2]
im=Image.open(src).convert('RGB')
s=new_session('isnet-general-use')
m=np.array(remove(im,session=s,only_mask=True))
# also keep glow pixels that differ from bg
a=np.array(im).astype(int); bg=a[5:40,5:40].reshape(-1,3).mean(0)
d=np.abs(a-bg).sum(2)
alpha=np.maximum(m, np.clip((d-40)*4,0,255)).astype(np.uint8)
alpha[d<22]=0
cols=[tuple(map(int,c.split('-'))) for c in sys.argv[3].split(',')]
rgba=np.dstack([np.array(im),alpha])
for i,(x0,x1) in enumerate(cols):
  sub=rgba[:,x0:x1]; ys,xs=np.where(sub[:,:,3]>30)
  y0,y1,xa,xb=ys.min(),ys.max(),xs.min(),xs.max()
  c=sub[max(0,y0-6):y1+6, max(0,xa-6):xb+6]
  Image.fromarray(c).save(f'{out}/st-{i+1}.png'); print(i+1,c.shape)
