import cv2,numpy as np
from PIL import Image
z=np.load('/tmp/w/c150/orysia-r.npz'); r,us=z['r'].astype(np.float32),z['us'].astype(np.float32); H,W=r.shape[:2]; k=1088/667
P=np.array([(120,238),(190,240),(249,268),(240,292),(226,318),(228,372),(233,392),(229,440),(150,470),(20,560),(5,360)],np.float32)*k
m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[P.astype(np.int32)],255); m=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),3)[...,None]
res=r*(1-m)+us*m; Image.fromarray(np.clip(res,0,255).astype(np.uint8)).save('/tmp/w/c150/s-orysia.png')
v=np.load('/tmp/w/c150/vixen-r.npz')['res']; Image.fromarray(v).save('/tmp/w/c150/s-vixen.png')
o=Image.new('RGB',(2000,1700)); A=Image.open('/tmp/w/c150/s-orysia.png'); B=Image.open('/tmp/w/c150/s-vixen.png')
o.paste(A.crop((40,330,440,880)).resize((800,1100),3),(0,0)); o.paste(A.crop((360,30,660,330)).resize((600,600),3),(0,1100)); o.paste(B.crop((100,60,760,560)).resize((1200,909),3),(800,0)); o.paste(B.crop((100,480,760,900)).resize((1200,763),3),(800,920)); o.save('/tmp/w/c.png')
