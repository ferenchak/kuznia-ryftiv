# the bank of clouds on black -> a cut-out picture: brightness gives the wispy edge, the body below it is solid
import cv2, numpy as np
p=cv2.imread('/tmp/w/cl.png')[4:1146]; h,w=p.shape[:2]; m=p.max(2).astype(np.float32)
a=np.clip((m-10)/70,0,1); s=cv2.GaussianBlur(a,(0,0),14); low=np.clip((np.arange(h)[:,None]/h-.47)/.09,0,1)
a=np.maximum(a,np.clip((s-.45)/.4,0,1)*low); a=np.maximum(a,np.clip((np.arange(h)[:,None]/h-.58)/.06,0,1)); a=cv2.GaussianBlur(a,(0,0),1)
c=np.clip(p/np.maximum(a,.1)[...,None],0,255)*(1-low[...,None])+p*low[...,None]
c=c*.86+np.array([60,34,34])*.14          # a little of the sky's blue, so that it lies far below
top=int(h*.3); cv2.imwrite('/home/user/corner-page2/clouds.webp',np.dstack([c,a*255])[top:].astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80]); print(w,h-top)
