import glob,cv2,numpy as np,shutil
D='/mnt/user-data/uploads/Downloads/'
for n,pat in (('wide','Кам*під*-1.png'),('tall','Кам*із*-2.png')):
    f=sorted(glob.glob(D+pat))[-1]; shutil.copy(f,f'/tmp/w/t47/altar-{n}-raw.png'); shutil.copy(f,f'/mnt/project-files/riftforge/art-src/temple47/altar-{n}.png')
    a=cv2.imdecode(np.fromfile(f,np.uint8),1); b=cv2.imread(f'/tmp/w/t47/rooms/temple-{n}.png'); print(n,a.shape,b.shape)
    if a.shape!=b.shape: a=cv2.resize(a,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_AREA)
    o=cv2.ORB_create(6000); ka,da=o.detectAndCompute(cv2.cvtColor(a,6),None); kb,db=o.detectAndCompute(cv2.cvtColor(b,6),None)
    m=[p for p,q in cv2.BFMatcher(cv2.NORM_HAMMING).knnMatch(da,db,k=2) if p.distance<.75*q.distance]
    A=np.float32([ka[p.queryIdx].pt for p in m]); B=np.float32([kb[p.trainIdx].pt for p in m]); M,i=cv2.estimateAffinePartial2D(A,B,ransacReprojThreshold=3); print(len(m),int(i.sum()),M.round(3).tolist())
    w=cv2.warpAffine(a,M,(b.shape[1],b.shape[0]),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT); d=cv2.absdiff(w,b).max(2); cv2.imwrite(f'/tmp/w/t47/d-{n}.png',d); cv2.imwrite(f'/tmp/w/t47/w-{n}.png',w)
