"""Town v46: lays a repainted island exactly over the old one (SIFT + homography), so plots, roads and lamps stay where they are."""
import cv2,numpy as np
A=[cv2.imread(f'/tmp/w/up46/{k}.png') for k in'ab']; A.sort(key=lambda i:-i.shape[1]/i.shape[0])
for im,old,n in((A[0],'wide.png','wide'),(A[1],'ground-tall.png','tall')):
    o=cv2.imread('/tmp/w/g/'+old); print(n,im.shape,o.shape)
    im=cv2.resize(im,(o.shape[1],o.shape[0]),interpolation=cv2.INTER_AREA) if im.shape!=o.shape else im
    g=[cv2.createCLAHE(3,(8,8)).apply(cv2.cvtColor(x,cv2.COLOR_BGR2GRAY)) for x in(o,im)]
    s=cv2.SIFT_create(6000); k1,d1=s.detectAndCompute(g[0],None); k2,d2=s.detectAndCompute(g[1],None)
    m=[p for p,q in cv2.BFMatcher().knnMatch(d1,d2,k=2) if p.distance<.8*q.distance]
    P=np.float32([k1[x.queryIdx].pt for x in m]);Q=np.float32([k2[x.trainIdx].pt for x in m])
    H,i=cv2.findHomography(Q,P,cv2.RANSAC,5); i=i.ravel()>0; print(len(m),i.sum(),H.round(3).tolist(),'median shift',np.median(np.abs(P-Q)[i],0))
    w=cv2.warpPerspective(im,H,(o.shape[1],o.shape[0]),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
    e=np.linalg.norm(cv2.perspectiveTransform(Q[None],H)[0]-P,axis=1)[i]; print('err',np.median(e),np.percentile(e,95))
    cv2.imwrite(f'/tmp/w/g/{n}46.png',w); b=w.copy(); b[::2]=o[::2]; cv2.imwrite(f'/tmp/w/g/chk-{n}.jpg',b)
