from PIL import Image
import numpy as np,sys,cv2
sys.path.insert(0,'/tmp/w')
from cut5 import poly
R='/tmp/w/orig/'
def leg(A,O):
    """the trousers behind the wrench: only what it covered is taken from the other leg, turned over"""
    size=(O.shape[1],O.shape[0]);W=[(150,585),(200,600),(240,646),(258,638),(279,633),(300,637),(318,646),(330,664),(334,685),(333,714),(322,728),(300,765),(272,774),(235,763),(216,730),(205,700)]
    m=cv2.dilate((poly(size,W,.5)>.5).astype('u1'),np.ones((17,17),'u1'));m[:,:196]=0;m[:604]=0
    f=O[:,::-1].copy();f=np.roll(f,690-(O.shape[1]-1),1);src=O[...,:3].copy();ok=(f[...,3]>250);v=f[...,:3].mean(-1);bl=f[...,2]>f[...,0]*.95;f3=f[...,:3].astype('f4');f3[bl]=(38+np.maximum(v-38,-20)*np.where(v>38,.22,1))[bl][:,None]*np.array([1.25,.95,.75])
    k=(m>0)&(O[...,3]>0);inner=O[...,:3].astype('f4');src=inner.copy();src[ok]=f3[ok];src*=(.8+.35*np.clip((665-np.arange(size[1]))/50,0,1))[:,None,None]
    R=A.copy();reg=np.zeros(m.shape,bool);reg[612:800,196:380]=True;R[reg]=O[reg];w=np.clip(cv2.distanceTransform(k.astype('u1'),cv2.DIST_L2,5)/8,0,1)[...,None];R[...,:3]=(R[...,:3]*(1-w)+src*w).astype('u1');e=poly(size,[(362,612),(345,667),(336,692),(327,717),(315,737),(330,760),(372,700),(376,612)],1);R[...,3]=np.where((e>0)&(m>0),R[...,3]*(1-e),R[...,3]).astype('u1')
    # the knee plate where the wrench's jaw lay: its own metal, turned over; and the seam of the thigh, dark like the cloth beside it
    y=slice(716,750);n=30;f4=R[y,242-n:242,:3].astype('f4');mir=R[y,242:242+n,:3][:,::-1].astype('f4');g=(np.clip(np.minimum(np.arange(34),33-np.arange(34))/4,0,1)[:,None]*np.clip((n-np.arange(n))/3,0,1)[None])[...,None];R[y,242-n:242,:3]=(f4*(1-g)+mir*g).astype('u1');R[y,242-n:242,3]=np.maximum(R[y,242-n:242,3],250)
    z=R[640:704,312:345].astype('f4');l=z[...,:3].mean(-1,keepdims=True);z[...,:3]=np.where(l>44,z[...,:3]*(44+(l-44)*.15)/np.maximum(l,1),z[...,:3]);z[...,:3]=cv2.GaussianBlur(z[...,:3],(0,0),1);z[...,3]=np.clip((cv2.GaussianBlur(z[...,3],(0,0),2.5)-128)*2.2+128,0,255);R[640:704,312:345]=z.astype('u1');return R
def go(k,ats,hand,keep,M=300):
    o=Image.open(R+k+'.webp').convert('RGBA');b=Image.open(f'/tmp/w/five/{k}-cut.png').convert('RGBA')
    A=np.asarray(b).copy();O=np.asarray(o)
    for p in keep: m=poly(o.size,p,.5)>.5;A[m]=O[m]
    if k=='kit': A=leg(A,O)
    b=Image.fromarray(A);C=Image.new('RGBA',(b.width+2*M,b.height+M));C.paste(b,(M,0))
    w=Image.open(f'/tmp/w/wp-{k}.png').resize((900,900),Image.LANCZOS);t=Image.new('RGBA',C.size)
    for n,at in enumerate([ats] if isinstance(ats[0],int) else ats):
        u=Image.new('RGBA',C.size);u.paste(w,(M+at[0]-450,at[1]-450));t.alpha_composite(u)
    H=np.asarray(b).copy();m=np.zeros(b.size[::-1])
    for p in hand: m=np.maximum(m,poly(b.size,p,1))
    sh=cv2.GaussianBlur(cv2.warpAffine(np.pad(m*H[...,3]/255.,((0,M),(M,M))).astype('f4'),np.float32([[1,0,3],[0,1,6]]),C.size),(0,0),6)
    T=np.asarray(t).astype('f4').copy();T[...,:3]*=(1-.6*np.clip(sh*1.3,0,1))[...,None];g=T[...,:3].mean(-1,keepdims=True);T[...,:3]=np.clip(g+(T[...,:3]-g)*np.where((T[...,:1]>T[...,2:3]*1.3),.78,1),0,255);C.alpha_composite(Image.fromarray(T.astype('u1')))
    H[...,3]=(H[...,3]*m).astype('u1');h=Image.new('RGBA',C.size);h.paste(Image.fromarray(H),(M,0));C.alpha_composite(h);C.save(f'/tmp/w/nc-{k}.png');return C
S=dict(
 sava=(((174,703),(788,716)),[[(742,640),(742,665),(726,690),(716,725),(712,760),(717,790),(732,797),(750,780),(761,752),(759,780),(742,818),(748,836),(772,841),(870,830),(890,640)],[(163,630),(151,655),(149,675),(157,697),(166,716),(152,728),(145,745),(160,765),(200,765),(262,735),(262,655),(215,640),(192,645)]],[[(660,0),(987,0),(987,290),(660,290)]]),
 kit=((136,594),[[(80,520),(160,530),(164,560),(163,580),(154,600),(152,620),(160,648),(80,660)]],[[(455,120),(689,120),(689,330),(455,330)]]),
 lada=((41,265),[[(8,243),(92,243),(90,310),(8,330)]],[]))
if __name__=='__main__':
    W=Image.new('RGB',(2700,1300),(120,)*3)
    for i,k in enumerate(S):
        c=go(k,*S[k]);c=c.crop((300,0,1300,1300)).resize((900,1170)) if k=='sava' else c.crop((150,0,1050,1300)) if k!='lada' else c.crop((0,0,900,1300));W.paste(c,(900*i,0),c)
    W.save('/tmp/w/nc.jpg',quality=88)
