# what did not change between two renders keeps the paint of the first picture: same.py render1 render2 painted1 painted2 out
import cv2,numpy as np,sys
a,b,p,q=[cv2.imread(f) for f in sys.argv[1:5]]; H,W=p.shape[:2]
d=cv2.GaussianBlur(cv2.absdiff(a,b).max(2).astype(np.float32),(0,0),4)
m=(d>7).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); m=cv2.dilate(m,np.ones((25,25),np.uint8)); m=cv2.GaussianBlur(cv2.resize(m.astype(np.float32),(W,H)),(0,0),9)[...,None]
print('changed %.2f'%m.mean()); cv2.imwrite(sys.argv[5],(q*m+p*(1-m)).astype(np.uint8)); cv2.imwrite('/tmp/w/v6/mask.png',cv2.resize(m*255,None,fx=.3,fy=.3))
