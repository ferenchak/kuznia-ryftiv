# the old sharp card laid onto the new pose wherever both show the same thing
import cv2,numpy as np,sys
from PIL import Image
G=np.array([18,25,42],np.float32); out=[]
for k in ('orysia','vixen'):
    n=np.asarray(Image.open(f'/tmp/w/c150/{k}.png').convert('RGB')).astype(np.float32); o=np.asarray(Image.open(f'/tmp/w/c150/old-{k}.webp').convert('RGBA')).astype(np.float32); a=o[...,3:]/255; o=o[...,:3]*a+G*(1-a)
    H,W=n.shape[:2]
    if k=='orysia': q=np.array([[0.86,-0.003,237.604-300],[0.001,0.873,259.898-300]]); M=np.linalg.inv(np.vstack([q,[0,0,1]]))[:2]
    else:
        # old px -> new px from points seen in both: ear tips, collar, feet
        s=1/.49; A=np.float32([[380-0,608],[290,610],[335,1120],[232,1118],[430,1118],[312,745]]); B=np.float32([[1043,614],[950,620],[0,0],[838,1128],[1078,1118],[968,752]]); keep=[0,1,3,4,5]
        A=(A[keep]-[0,572])*s-[300,20-0]; B=(B[keep]-[667,572])*s-[0,0]
        q=np.array([[0.978,-0.057,301.183],[-0.074,0.888,285.536]]); q3=np.vstack([q,[0,0,1]]); B=np.c_[B+[0,280],np.ones(5)]@np.linalg.inv(q3).T; M,_=cv2.estimateAffine2D(np.float32(A),np.float32(B[:,:2])); print(M)
    w=cv2.warpAffine(o,M,(W,H),flags=cv2.INTER_AREA if 0 else cv2.INTER_CUBIC,borderValue=tuple(map(float,G)))
    g=lambda i:cv2.GaussianBlur(cv2.cvtColor(np.clip(i,0,255).astype(np.uint8),cv2.COLOR_RGB2GRAY),(0,0),1.5)
    D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); D.setFinestScale(0); D.setPatchSize(16); D.setPatchStride(4); D.setVariationalRefinementIterations(10)
    f=D.calc(g(n),g(w),None); fb=D.calc(g(w),g(n),None); f=cv2.GaussianBlur(f,(0,0),2.5); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); mx,my=xx+f[...,0],yy+f[...,1]
    r=cv2.remap(np.clip(w,0,255),mx,my,cv2.INTER_CUBIC,borderValue=tuple(map(float,G))); b=cv2.remap(fb,mx,my,cv2.INTER_LINEAR); inc=np.hypot(*(np.moveaxis(b+f,-1,0)))
    bl=lambda i,s:cv2.GaussianBlur(i,(0,0),s); d=np.abs(bl(r,4)-bl(n,4)).max(-1); d2=bl(np.abs(bl(r,1.5)-bl(n,1.5)).max(-1),5)
    m=((d<16)&(d2<20)&(bl(inc,3)<6)).astype(np.float32); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((13,13))); m=cv2.erode(m,np.ones((7,7))); m=bl(m,4)[...,None]; print(k,m.mean())
    low=bl(n,14)-bl(r,14); us=np.clip(n+(n-bl(n,1.6))*.9,0,255); res=np.clip((r+low*.6)*m+us*(1-m),0,255); np.savez(f'/tmp/w/c150/{k}-r.npz',res=res.astype(np.uint8),r=np.clip(r,0,255).astype(np.uint8),m=m,us=us.astype(np.uint8))
    out.append(np.concatenate([n,res,np.repeat(m*255,3,2)],1))
i=np.concatenate(out); Image.fromarray(np.clip(i,0,255).astype(np.uint8)).resize((2000,int(i.shape[0]*2000/i.shape[1])),3).save('/tmp/w/c.png')
