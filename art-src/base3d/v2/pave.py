# the new yards are as old as the rest of the town: darker stones, moss in the joints; pave.py in render_wild render_cleared out
import cv2,numpy as np,sys
p,a,b=[cv2.imread(f) for f in sys.argv[1:4]]; H,W=p.shape[:2]; d=cv2.GaussianBlur(cv2.absdiff(a,b).max(2).astype(np.float32),(0,0),4); m=(d>7).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); m=cv2.GaussianBlur(cv2.resize(m.astype(np.float32),(W,H)),(0,0),7)
l=cv2.cvtColor(p.astype(np.float32)/255,cv2.COLOR_BGR2LAB); L=l[...,0]; C=np.hypot(l[...,1],l[...,2]); stone=np.clip((L-30)/14,0,1)*np.clip((34-C)/10,0,1)*np.clip((l[...,1]+2)/3,0,1)*m; stone=cv2.GaussianBlur(stone,(0,0),1.2)
r=np.random.default_rng(8); n=sum(cv2.resize(r.normal(0,1,(H//s,W//s)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*w for s,w in ((150,.5),(60,.35),(24,.25))); n=np.clip(.5+.5*n,0,1); fine=L-cv2.GaussianBlur(L,(0,0),5); joint=np.clip(-fine/7,0,1)
l[...,0]=L-stone*(6+13*n)-stone*joint*4; l[...,1]-=stone*(1.5+3.5*n); l[...,2]-=stone*3.5*(1-n)
cv2.imwrite(sys.argv[4],(cv2.cvtColor(l,cv2.COLOR_LAB2BGR).clip(0,1)*255).astype(np.uint8))
