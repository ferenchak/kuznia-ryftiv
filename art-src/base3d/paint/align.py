# the painting, moved so that it lies exactly on the render: one affine fit, then smooth local flow
import cv2, numpy as np, sys
r=cv2.imread(sys.argv[1]); p=cv2.imread(sys.argv[2]); h,w=r.shape[:2]; ps=cv2.resize(p,(w,h),interpolation=cv2.INTER_AREA)
cl=cv2.createCLAHE(3,(12,12)); g=lambda i:cl.apply(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY)); a,b=g(r),g(ps)
s=cv2.SIFT_create(12000,contrastThreshold=.01); ka,da=s.detectAndCompute(a,None); kb,db=s.detectAndCompute(b,None)
m=[x for x,y in cv2.BFMatcher().knnMatch(da,db,k=2) if x.distance<.85*y.distance]
A=np.float32([ka[x.queryIdx].pt for x in m]);B=np.float32([kb[x.trainIdx].pt for x in m]); ok=np.linalg.norm(A-B,axis=1)<70
M,inl=cv2.estimateAffine2D(A[ok],B[ok],ransacReprojThreshold=6); print(ok.sum(),inl.sum(),M)
b2=cv2.warpAffine(b,M,(w,h),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
d=cv2.DISOpticalFlow_create(2); d.setFinestScale(2); d.setPatchSize(16); f=d.calc(a,b2,None); f=cv2.medianBlur(f.astype(np.float32),5); L=np.linalg.norm(f,axis=2); c=(L<float(__import__('os').environ.get('FLOW','14'))).astype(np.float32); f=cv2.GaussianBlur(f*c[...,None],(0,0),9)/np.maximum(cv2.GaussianBlur(c,(0,0),9),.35)[...,None]; print('flow px median/95/max',np.percentile(np.linalg.norm(f,axis=2),[50,95,100]))
H=p.shape[0]; k=p.shape[1]/w; k2=H/h; W=p.shape[1]
F=cv2.resize(f,(W,H)); X,Y=np.meshgrid(np.arange(W,dtype=np.float32)/k,np.arange(H,dtype=np.float32)/k2); x=X+F[...,0]; y=Y+F[...,1]
mx=(M[0,0]*x+M[0,1]*y+M[0,2])*k; my=(M[1,0]*x+M[1,1]*y+M[1,2])*k2
o=cv2.remap(p,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); cv2.imwrite(sys.argv[3],o)
os=cv2.resize(o,(w,h),interpolation=cv2.INTER_AREA); e=cv2.Canny(r,80,200); v=os.copy(); v[e>0]=(0,255,0); cv2.imwrite('/tmp/w/over.png',v)
