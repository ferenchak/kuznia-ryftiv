# one tone for the three paintings: lifts the mid-tones so a phone in daylight still shows the stone; tone.py in out ...
import cv2,numpy as np,sys
for a,b in zip(sys.argv[1::2],sys.argv[2::2]):
    l=cv2.cvtColor(cv2.imread(a).astype(np.float32)/255,cv2.COLOR_BGR2LAB); L=l[...,0]/100
    base=cv2.GaussianBlur(cv2.resize(L,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),10); base=cv2.resize(base,L.shape[::-1])
    t=.25  # local mid-tone target
    k=np.clip((t/np.maximum(base,.08))**.35,1,1.5)   # shadows open, sunlit parts stay
    N=np.clip(L**.84*k**.6,0,1); l[...,1:]*=(1.12*np.clip(N/np.maximum(L,.03),1,1.35))[...,None]; l[...,0]=N*100
    o=cv2.cvtColor(l,cv2.COLOR_LAB2BGR).clip(0,1); h=cv2.cvtColor(o,cv2.COLOR_BGR2HSV); H,S,V=h[...,0],h[...,1],h[...,2]
    # one grade: canvas red to dark crimson, grass to olive, the neon a little quieter
    w=lambda c,r:np.clip(1.6-np.abs((H-c+180)%360-180)/r,0,1); f=lambda m:cv2.GaussianBlur(m,(0,0),1.2)
    red=f(w(6,11)*np.clip((S-.55)*5,0,1)*(V<.93)); green=w(78,26)*np.clip((S-.2)*4,0,1); cy=w(188,24)*np.clip((S-.3)*4,0,1)
    h[...,0]=(H-8*red-9*green)%360; h[...,1]=S*(1-.26*green-.14*cy); h[...,2]=V*(1-.24*red-.06*green-.07*cy)
    cv2.imwrite(b,(cv2.cvtColor(h,cv2.COLOR_HSV2BGR).clip(0,1)*255).astype(np.uint8))
