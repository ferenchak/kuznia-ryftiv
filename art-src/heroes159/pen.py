# Lethiel's card: the hand with the rune pen, repainted by the picture model in a close-up of (180,190)-(400,355), goes back into the sharp old card.
import sys, numpy as np, cv2
from PIL import Image
old,new,R=sys.argv[1:4]  # old card, the close-up, folder of the cards, old card once more, old small card
im=Image.open(old).convert('RGBA'); X0,Y0,X1,Y1=180,190,400,355; K=7; G=(18,25,42)
b=Image.new('RGB',im.size,G); b.paste(im,(0,0),im); o=np.asarray(b.crop((X0,Y0,X1,Y1)).resize(((X1-X0)*K,(Y1-Y0)*K),3)); H,W=o.shape[:2]
n=np.asarray(Image.open(new).convert('RGB')); n=cv2.resize(n[:1224],(W,H),interpolation=cv2.INTER_AREA)
g=lambda i:cv2.cvtColor(i,cv2.COLOR_RGB2GRAY); sf=cv2.SIFT_create(6000); a,da=sf.detectAndCompute(g(o),None); c,dc=sf.detectAndCompute(g(n),None); m=[p for p,q in cv2.BFMatcher().knnMatch(dc,da,k=2) if p.distance<.75*q.distance]
M,i=cv2.estimateAffine2D(np.float32([c[p.queryIdx].pt for p in m]),np.float32([a[p.trainIdx].pt for p in m]),ransacReprojThreshold=6); print(len(m),i.sum(),M.round(3).tolist())
w=cv2.warpAffine(n,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
P=np.array([(355,250),(460,205),(595,235),(765,420),(880,465),(1150,465),(1195,560),(1165,760),(1135,885),(1000,905),(905,965),(860,1015),(740,1025),(540,1005),(400,1070),(375,900),(345,760),(440,690),(520,600),(590,530),(480,460),(375,385)],np.int32)
q=np.zeros((H,W),np.uint8); cv2.fillPoly(q,[P],1); q=cv2.GaussianBlur(q.astype(np.float32),(0,0),9)[...,None]
D=(w.astype(np.float32)-o)*q; d=cv2.resize(D,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA)
# the tablet's old sm picture is the same card at 560 high
A=np.asarray(im).astype(np.float32).copy(); full=np.zeros(A.shape[:2]+(3,),np.float32); full[Y0:Y1,X0:X1]=d; A[...,:3]=np.clip(A[...,:3]+full,0,255); big=Image.fromarray(A.astype(np.uint8))
s=np.asarray(Image.open(sys.argv[5]).convert('RGBA')).astype(np.float32); sw=round(im.width*560/im.height); off=86; s[:,off:off+sw,:3]=np.clip(s[:,off:off+sw,:3]+cv2.resize(full,(sw,560),interpolation=cv2.INTER_AREA),0,255); sm=Image.fromarray(s.astype(np.uint8))
big.save(R+'lesya.webp',quality=92,alpha_quality=92,method=6); sm.save(R+'lesya-sm.webp',quality=88,alpha_quality=90,method=6)
b.paste(big,(0,0),big); c=b.crop((150,100,430,380)).resize((980,980),3); z=Image.new('RGB',(1560,980),G); z.paste(c,(0,0)); z.paste(sm,(1050,200),sm); z.save('/tmp/w/z1.png'); print(z.size)
