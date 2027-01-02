# The Old Vixen's new picture had a third bunch of fingers under the barrel: the barrel is drawn on and the hip plate closes below it.
import sys, numpy as np, cv2
from PIL import Image
f=sys.argv[1]; im=np.asarray(Image.open(f).convert('RGB')).astype(np.float32); H,W=im.shape[:2]; y,x=np.mgrid[0:H,0:W].astype(np.float32)
P=np.array([[494,572],[500,565],[511,565],[515,564],[526,564],[532,571],[546,573],[549,586],[559,590],[560,600],[552,618],[540,621],[522,617],[508,608],[497,597]],np.int32)
m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[P],1); wide=cv2.dilate(m,np.ones((3,3)))
u=np.array([1.,.64]); u/=np.hypot(*u); s=(x-500)*u[0]+(y-562)*u[1]; t=-(x-500)*u[1]+(y-562)*u[0]  # t>0 is below the lower edge of the barrel
out=im.copy(); prof={}
for k in range(-16,2):
    q=(np.abs(t-k)<.8)&(s>4)&(s<84)&(wide==0); prof[k]=np.median(im[q],0) if q.sum()>3 else None
ks=[k for k in prof if prof[k] is not None]; print(ks); A=np.array([prof[k] for k in ks]); bar=np.stack([np.interp(t,ks,A[:,c]) for c in range(3)],-1)
n=np.random.default_rng(2).normal(0,1,(H,W)).astype(np.float32); n=cv2.GaussianBlur(n,(0,0),1.1)*5+cv2.GaussianBlur(n,(0,0),5)*22
plate=np.array([18,21,27.])*(.35+.6*np.clip(t/26,0,1))[...,None]+n[...,None]*.55
fill=np.where((t<0)[...,None],bar+n[...,None]*.4,plate); e=np.clip(t+.5,0,1)[...,None]; fill=np.where(np.abs(t)[...,None]<1,bar*(1-e)+plate*e,fill)
a=cv2.GaussianBlur(wide.astype(np.float32),(0,0),.9)[...,None]; out=im*(1-a)+fill*a; Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(f)
