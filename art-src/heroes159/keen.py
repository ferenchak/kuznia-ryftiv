# The Old Vixen's repainted card: the old sharp head laid over the new one, finer detail everywhere, no stray cyan strokes, no pink fringe on the tail.
import sys, subprocess, numpy as np, cv2
from PIL import Image
src,old,dst=sys.argv[1:4]; G=np.array([13,20,37],np.float32)
n=np.asarray(Image.open(src).convert('RGB')).astype(np.float32); o=np.asarray(Image.open(old).convert('RGBA')).astype(np.float32); a=o[...,3:]/255; o=o[...,:3]*a+G*(1-a); H,W=n.shape[:2]; bl=lambda i,s:cv2.GaussianBlur(i,(0,0),s)
g8=lambda i:cv2.cvtColor(np.clip(i,0,255).astype(np.uint8),cv2.COLOR_RGB2GRAY)
sf=cv2.SIFT_create(4000); k0,d0=sf.detectAndCompute(g8(bl(o,1)),None); k1,d1=sf.detectAndCompute(g8(n),None); mt=[p for p,q in cv2.BFMatcher().knnMatch(d0,d1,k=2) if p.distance<.78*q.distance]; A=np.float32([k0[p.queryIdx].pt for p in mt]); B=np.float32([k1[p.trainIdx].pt for p in mt])
def lay(box,mn):  # the old picture bent onto the new one inside a box
    x0,y0,x1,y1=box; q=(B[:,0]>x0)&(B[:,0]<x1)&(B[:,1]>y0)&(B[:,1]<y1); M,inl=cv2.estimateAffinePartial2D(A[q],B[q],ransacReprojThreshold=8); print(box,q.sum(),None if inl is None else inl.sum(),None if M is None else M.round(3).tolist())
    if M is None or inl.sum()<mn: return None
    w=cv2.warpAffine(o,M,(W,H),flags=cv2.INTER_CUBIC,borderValue=tuple(map(float,G))); D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); D.setFinestScale(0); D.setVariationalRefinementIterations(10)
    gn,gw=g8(bl(n,1.2)),g8(bl(w,1.5)); f=bl(D.calc(gn,gw,None),2.5); b=D.calc(gw,gn,None); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); mx,my=xx+f[...,0],yy+f[...,1]; r=cv2.remap(np.clip(w,0,255),mx,my,cv2.INTER_CUBIC,borderValue=tuple(map(float,G))); inc=np.hypot(*np.moveaxis(cv2.remap(b,mx,my,cv2.INTER_LINEAR)+f,-1,0))
    low=bl(n,9)-bl(r,9); r=r+low*.8; d=np.abs(bl(r,2.5)-bl(n,2.5)).max(-1); m=((bl(d,2)<22)&(bl(inc,3)<5)).astype(np.float32); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5))); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((11,11))); m=cv2.erode(m,np.ones((5,5))); bx=np.zeros((H,W),np.float32); bx[y0:y1,x0:x1]=1; m=bl(m*bx,3); m*=bl(bx,6); print('  kept',(m[y0:y1,x0:x1]).mean().round(2)); return r,m[...,None]
us=n+(n-bl(n,1.0))*1.0+(n-bl(n,2.6))*.35; lum=n.mean(-1,keepdims=True); flat=np.abs(bl(n,2)-G).max(-1)<9; us[flat]=n[flat]; res=us
rng=np.random.default_rng(1); gr=rng.normal(0,1,(H,W)).astype(np.float32); gr=(gr-bl(gr,1.3)); cy=(n[...,2]>n[...,0]+50); res=res*(1+np.clip(.035*gr*(~flat)*(~cy),-.09,.09))[...,None]
for box in ((300,20,530,250),(180,200,380,420),(330,230,560,470),(480,200,680,440),(180,640,360,1010),(160,980,400,1260),(440,700,640,1010),(450,980,720,1260),(300,560,500,1000)):
    z=lay(box,8)
    if z: res=res*(1-z[1])+z[0]*z[1]
# the tail without the pink, the strokes beside the lower arm of the bow gone
yy,xx=np.mgrid[0:H,0:W]; tail=np.zeros((H,W),np.uint8); cv2.fillPoly(tail,[np.array([(602,712),(640,718),(700,782),(770,830),(748,888),(690,900),(616,884),(606,800)],np.int32)],1); L=res.mean(-1); pink=(res[...,2]>res[...,1]+np.where(xx<690,-9,4))&(tail>0)&~flat; pk=bl(pink.astype(np.float32),2)[...,None]; t=(L/255)[...,None]; tip=np.clip((xx+(yy-800)*.35-682)/22,0,1)[...,None]; fur=(.58*L+22)[...,None]*np.array([1.5,.84,.47])*(1-tip)+np.array([1.06,.99,.93])*L[...,None]*tip; res=res*(1-pk)+fur*pk
st=np.zeros((H,W),np.uint8); [cv2.fillPoly(st,[np.array(p,np.int32)],1) for p in ([(536,610),(552,613),(552,629),(536,632)],[(548,632),(556,639),(573,670),(558,670),(546,646)])]; sc=cv2.dilate((((res[...,2]-res[...,0])>22)&(st>0)).astype(np.uint8),np.ones((3,3))); sc=bl(sc.astype(np.float32),.8)[...,None]; res=res*(1-sc)+np.array([17,20,26.])*sc
Image.fromarray(np.clip(res,0,255).astype(np.uint8)).save(dst)
