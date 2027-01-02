# soft.py <file 1088x1456 picture> <out> : cut with the light round a lantern or glowing hair kept as light, and every hole between branches open
import sys; sys.path.insert(0,'/home/user/kuznia-ryftiv/art-src/heroes124'); import cards, cv2, numpy as np
from PIL import Image
def soft(path, glow=False, holes=None):
    im=np.asarray(Image.open(path).convert('RGB').resize((1088,1456),3)).astype(np.float32); base=cards.cut(im); H,W=im.shape[:2]
    y,x=np.mgrid[0:H,0:W].astype(np.float32); y=y/H-.5; x=x/W-.5; A=np.stack([np.ones_like(x),x,y,x*y,x*x,y*y],-1); s=base[...,3]==0
    c=np.linalg.lstsq(A[s][::17],im[s][::17],rcond=None)[0]; bg=A@c; D=im-bg; d=np.abs(D).max(-1); a=base[...,3].astype(np.float32)/255; col=base[...,:3].astype(np.float32)
    if holes is not None:
        m=np.zeros((H,W),np.uint8); [cv2.fillPoly(m,[np.array(p,np.int32)],1) for p in holes]
        t=((cv2.GaussianBlur(d,(0,0),.8)<9)&(m>0)).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(t); k=np.isin(l,[i for i in range(1,n) if st[i,4]>14])
        k=cv2.dilate(k.astype(np.uint8),np.ones((3,3)))*(d<22); a=np.minimum(a,1-cv2.GaussianBlur(k.astype(np.float32),(0,0),.9)); col=np.where((k>0)[...,None],col,col)
    if glow:
        g=cv2.GaussianBlur(im.mean(-1),(0,0),.7); gx=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3)/8; gr=np.hypot(gx,gy)
        t=((gr<4.2)&(d<100)).astype(np.uint8)|(base[...,3]<20).astype(np.uint8); n,l=cv2.connectedComponents(t,connectivity=4); k=(l==l[3,3]).astype(np.uint8)
        k[780:]=0; cv2.fillPoly(k,[np.array([(735,318),(768,328),(790,352),(776,366),(742,400),(725,392)],np.int32)],0); k[560:,325:715]=0; k[530:560,560:700]=0; cv2.fillPoly(k,[np.array([(640,440),(700,400),(750,420),(770,480),(800,520),(805,600),(760,640),(690,610),(650,560)],np.int32)],0)
        k=cv2.morphologyEx(k,cv2.MORPH_OPEN,np.ones((3,3))); k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((3,3)))
        k=np.maximum(k,cv2.dilate(k,np.ones((9,9)))*(d<85)); e=np.clip(np.maximum(D,0).max(-1)-3,0,255)/225; w=cv2.GaussianBlur(k.astype(np.float32),(0,0),1.0); gl=np.clip((im-bg*(1-e[...,None]))/np.maximum(e[...,None],.02),0,255)
        a2=a*(1-w)+e*w; col=np.where((w>.5)[...,None],gl,col); a=np.where(w>.01,a2,a)
    return Image.fromarray(np.dstack([col,a*255]).clip(0,255).astype(np.uint8))
def light():
    """Old Alder: the thin crown a little lighter, the staff's own crystal quieter than his heart."""
    n=np.asarray(Image.open('alder-cut.png')).astype(np.float32).copy(); y,x=np.mgrid[0:1456,0:1088]
    m=np.zeros((1456,1088),np.float32); cv2.fillPoly(m,[np.array([(100,0),(960,0),(900,280),(700,260),(655,150),(500,150),(450,250),(100,280)],np.int32)],1); m=cv2.GaussianBlur(m,(0,0),14)[...,None]
    c=n[...,:3]; c=c*(1-m)+255*(c/255)**.74*m; r=np.clip(1-np.hypot((x-912)/95,(y-215)/105),0,1)**.35; v=((c[...,2]>c[...,1]*1.35)&(c[...,2]>70)).astype(np.float32); q=(cv2.GaussianBlur(v,(0,0),2)*r)[...,None]
    g=c.mean(-1,keepdims=True); c=c*(1-q)+(g*.35+c*.65)*.72*q; n[...,:3]=c.clip(0,255); Image.fromarray(n.astype(np.uint8)).save('alder-cut.png')
if __name__=='__main__':
    soft('/tmp/k/st/src/svit.png',glow=True).save('svit-cut.png')
    f=1.09; soft('/tmp/k/st/src/alder.png',holes=[[(110,20),(880,20),(880,260),(700,260),(660,120),(500,120),(440,210),(330,260),(110,260)],[(800,150),(1000,150),(1000,340),(800,340)],[(90,950),(480,950),(480,1300),(90,1300)],[(600,950),(1000,950),(1000,1300),(600,1300)],[(400,1180),(620,1180),(620,1415),(400,1415)],[(760,1250),(900,1250),(900,1415),(760,1415)]]).save('alder-cut.png')
    light()
    soft('/tmp/k/st/src/yarko.png',holes=[[(240,20),(470,20),(470,230),(410,330),(290,360),(240,330)],[(620,20),(800,20),(800,360),(700,360),(620,230)],[(240,660),(500,660),(500,930),(240,930)],[(820,560),(1040,560),(1040,720),(820,720)],[(230,950),(480,950),(480,1130),(230,1130)],[(600,900),(850,900),(850,1130),(600,1130)]]).save('yarko-cut.png')
    n=np.asarray(Image.open('yarko-cut.png')).astype(np.float32).copy(); m=np.zeros(n.shape[:2],np.float32); m[20:345,620:800]=1; m[660:740,680:800]=1; m=cv2.GaussianBlur(m,(0,0),6)
    c=n[...,:3]; p=np.clip((np.minimum(c[...,0],c[...,2])-c[...,1])/8,0,1)*m; g=c[...,1:2]; c+= (np.concatenate([np.minimum(c[...,:1],g*1.05),g,np.minimum(c[...,2:],g)],-1)-c)*p[...,None]; Image.fromarray(n.astype(np.uint8)).save('yarko-cut.png')
