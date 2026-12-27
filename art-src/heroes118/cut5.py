# the five heroes of v118: the weapon is taken out of the hand, what it covered is painted in; the weapon is laid out alone
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, cv2, sys
S=4
def L(k): return Image.open(f'/home/user/kuznia-ryftiv/public/img/v47/h/{k}.webp').convert('RGBA')
def poly(size,ps,blur=1):
    x0=min(p[0] for p in ps)-4;y0=min(p[1] for p in ps)-4;w=int(max(p[0] for p in ps)-x0)+8;h=int(max(p[1] for p in ps)-y0)+8
    k=Image.new('L',(w*S,h*S),0);ImageDraw.Draw(k).polygon([((x-x0)*S,(y-y0)*S) for x,y in ps],fill=255);k=k.filter(ImageFilter.GaussianBlur(S*blur/2)).resize((w,h),Image.LANCZOS)
    f=Image.new('L',size,0);f.paste(k,(int(x0),int(y0)));return np.asarray(f)/255
CUT={
 'sava':dict(erase=[[(0,520),(112,520),(112,585),(108,650),(102,703),(122,703),(150,692),(120,706),(133,742),(140,772),(140,935),(0,935)],[(232,640),(290,630),(279,655),(263,716),(252,712),(248,690),(238,668),(230,660)],[(765,80),(975,80),(975,268),(765,268)]],fill=[[(103,699),(122,700),(150,690),(166,700),(166,738),(148,745),(133,744),(118,722)]]),
 'kit':dict(erase=[[(20,470),(106,503),(100,526),(92,560),(85,580),(20,580)],[(470,300),(513,303),(511,318),(470,318)],[(595,236),(620,236),(608,281),(597,283)],[(151,628),(151,604),(157,588),(166,584),(205,606),(207,640),(203,668),(196,692),(180,692)],[(346,640),(346,730),(316,730),(319,712),(329,690),(338,655)],[(500,130),(700,130),(637,262),(630,270),(616,263),(607,272),(615,287),(600,289),(585,283),(575,287),(560,297),(530,312),(490,312)]],
   fill=[[(192,656),(216,650),(222,722),(206,718),(196,702)]]),
 'lada':dict(erase=[[(0,0),(95,0),(95,240),(66,247),(44,247),(36,250),(0,250)],[(30,374),(60,367),(76,381),(94,394),(94,430),(30,430)]],fill=[[(50,302),(73,302),(74,348),(80,352),(76,385),(52,368),(52,340)]]),
 'zina':dict(erase=[[(0,0),(140,0),(172,60),(172,190),(125,262),(110,330),(108,363),(103,372),(103,378),(80,376),(72,372),(0,372)],[(82,454),(100,446),(113,442),(118,449),(122,520),(130,700),(132,860),(136,960),(145,1180),(0,1180),(0,454)]],fill=[]),
 'ostap':dict(erase=[[(0,600),(200,600),(204,634),(212,652),(222,668),(238,684),(236,690),(236,940),(0,940)],[(284,612),(300,600),(320,588),(345,572),(362,556),(372,556),(358,612),(354,640),(320,645),(305,641),(297,645),(292,630)]],fill=[[(204,634),(214,638),(240,632),(258,634),(264,650),(264,662),(250,673),(238,685),(222,668),(212,652)]]),
}
def body(k):
    im=L(k);a=np.asarray(im).astype('f4').copy()
    if k=='kit': # the thigh behind the wrench: the other one, turned over
        m=poly(im.size,[(204,612),(222,618),(260,628),(300,632),(345,640),(334,690),(318,716),(312,740),(303,768),(280,776),(235,772),(208,740),(196,700),(188,684)],1.5);f=np.zeros_like(a);xs=np.arange(150,380);f[:,xs]=a[:,690-xs];ok=(f[...,3]>250)&(m>0);v=f[...,:3].mean(-1);f[...,:3]=np.where((f[...,2]>f[...,0]*.95)[...,None],np.minimum(v,55)[...,None]*np.array([1.25,.95,.75]),f[...,:3]);a[...,:3]=np.where(ok[...,None],a[...,:3]*(1-m[...,None])+f[...,:3]*m[...,None]*.92,a[...,:3])
    c=CUT[k];e=np.zeros(im.size[::-1])
    for p in c['erase']: e=np.maximum(e,poly(im.size,p))
    if c['fill']:
        m=np.zeros(im.size[::-1]);
        for p in c['fill']: m=np.maximum(m,poly(im.size,p,.5))
        mm=((m>.15)|(e>.3)|(a[...,3]<200)).astype('u1')
        ys,xs=np.where(m>.15);y0,y1,x0,x1=ys.min()-40,ys.max()+40,max(0,xs.min()-40),xs.max()+40
        src=a[y0:y1,x0:x1,:3].astype('u1').copy();r=cv2.inpaint(cv2.cvtColor(src,cv2.COLOR_RGB2BGR),mm[y0:y1,x0:x1],7,cv2.INPAINT_TELEA);r=cv2.cvtColor(r,cv2.COLOR_BGR2RGB)
        rng=np.random.default_rng(1);r=np.clip(r+cv2.GaussianBlur(rng.normal(0,14,r.shape[:2]).astype('f4'),(0,0),1.2)[...,None]*1.6,0,255)
        w=(m[y0:y1,x0:x1]>.15)[...,None];a[y0:y1,x0:x1,:3]=np.where(w,r,a[y0:y1,x0:x1,:3])
    a[...,3]*=1-e;o=Image.fromarray(a.astype('u1'));o.save(f'five/{k}-cut.png')
    # one figure, nothing loose
    al=(np.asarray(o)[...,3]>40).astype('u1');n,lab,st,_=cv2.connectedComponentsWithStats(al);keep=1+np.argmax(st[1:,4]);b=np.asarray(o).copy();b[...,3]=np.where((lab==keep)|(cv2.dilate((lab==keep).astype('u1'),np.ones((5,5)))>0),b[...,3],0);o=Image.fromarray(b)
    h=o.crop(o.getbbox());g=Image.new('RGBA',(1300,1300),(150,150,150,255));g.alpha_composite(h,((1300-h.width)//2,(1300-h.height)//2));g.convert('RGB').save(f'five/{k}-ref.png')
if __name__=="__main__":
  for k in (sys.argv[1:] or CUT): body(k)
if __name__=='__main__':
  W=Image.new("RGB",(6500,1300))
  for i,k in enumerate(CUT): W.paste(Image.open(f'five/{k}-ref.png'),(1300*i,0))
  W.resize((3000,600),3).save('five/all.jpg',quality=92)
  Z=Image.new('RGB',(2500,600),(150,)*3)
  for i,(k,b) in enumerate({'sava':(80,540,300,790),'kit':(60,480,360,800),'lada':(0,220,150,430),'zina':(30,330,240,480),'ostap':(180,540,380,720)}.items()):
      c=Image.open(f'five/{k}-cut.png').crop(b);s=min(490/c.width,590/c.height);c=c.resize((int(c.width*s),int(c.height*s)),3);Z.paste(c,(500*i,0),c)
  Z.save('five/hands.jpg')
