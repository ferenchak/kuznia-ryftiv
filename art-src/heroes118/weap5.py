# each weapon alone on grey: its head from the card, the handle drawn on through the place where the hand was
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from cut5 import L, poly
def cut(im,p,b=1): a=np.asarray(im).copy();a[...,3]=(a[...,3]*poly(im.size,p,b)).astype('u1');return Image.fromarray(a)
def save(o,k,n=1500,pad=70):
    c=o.crop(o.getbbox());s=(n-2*pad)/max(c.size);c=c.resize((round(c.width*s),round(c.height*s)),3);g=Image.new('RGB',(n,n),(150,)*3);g.paste(c,((n-c.width)//2,(n-c.height)//2),c);g.save(f'five/{k}-weapon.png');return g
def big(im,m=400): o=Image.new('RGBA',(im.width+2*m,im.height+2*m));o.paste(im,(m,m));return o
def tiles(im,p,step,n,start=1):
    """repeat the piece p along step, the far ones first"""
    m=400;o=Image.new('RGBA',(im.width+2*m,im.height+2*m));t=cut(im,p,.7).resize((im.width*4,im.height*4),3)
    O=o.resize((o.width*4,o.height*4))
    for i in range(start+n-1,start-1,-1): l=Image.new('RGBA',O.size);l.paste(t,(round((m+step[0]*i)*4),round((m+step[1]*i)*4)));O.alpha_composite(l)
    return O.resize(o.size,Image.LANCZOS)
out=[]
# pick: head, its brass collar; the leather wrap goes on
s=L('sava');o=tiles(s,[(132,700),(150,692),(160,738),(146,744),(136,745)],(15,-5.0),17,0)
o.alpha_composite(big(cut(s,[(0,520),(112,520),(100,640),(82,700),(92,712),(130,700),(146,741),(95,765),(140,935),(0,935)])));
b=cut(s,[(92,712),(130,700),(146,741),(100,763)]);l=Image.new('RGBA',o.size);l.paste(b,(400+275,400-92));o.alpha_composite(l);out.append(save(o,'sava'))
# hammer: the wrap seen behind the hand goes back to the head
s=L('ostap');p=[(300,602),(322,590),(341,634),(318,644)];o=tiles(s,p,(-21,11.5),4,1)
q=tiles(s,p,(21,-11.5),6,0);q.alpha_composite(o);o=q
o.alpha_composite(big(cut(s,[(0,600),(200,600),(212,640),(230,638),(246,676),(222,700),(218,760),(236,800),(236,940),(0,940)])))
b=cut(s,[(212,640),(230,638),(246,676),(222,692)]);l=Image.new('RGBA',o.size);l.paste(b,(400+214,400-116));o.alpha_composite(l);out.append(save(o,'ostap'))
# wrench: turned level, its shank carried through the hand
s=L('kit');A=np.degrees(np.arctan2(178,213));R=big(s).rotate(A,3,center=(400+62,400+522));a=np.asarray(R).astype('f4').copy()
cx,cy=462,922
def pt(x,y): v=np.array([x-62,y-522]);t=np.radians(A);return (cx+v[0]*np.cos(t)+v[1]*np.sin(t), cy-v[0]*np.sin(t)+v[1]*np.cos(t))
x0=int(pt(95,545)[0]);x1=int(pt(168,612)[0]);print('wrench',x0,x1,pt(275,700))
Rm=R;o=Image.new('RGBA',R.size)
sh=cut(R,[(588,901),(684,901),(684,956),(588,952)],.7)
for d in (-95,): l=Image.new('RGBA',o.size);l.paste(sh,(d,0));o.alpha_composite(l)
o.alpha_composite(sh)
o.alpha_composite(cut(R,[(672,901),(683,889),(702,870),(725,860),(748,860),(771,873),(784,890),(787,902),(780,903),(731,903),(720,914),(718,931),(727,949),(740,963),(793,955),(786,968),(771,985),(744,995),(721,990),(702,975),(687,960),(672,955)],.7))
o.alpha_composite(cut(R,[(466+28*np.cos(t),920+28*np.sin(t)) for t in np.linspace(0,6.28,40)],.7));out.append(save(o,'kit'))
# syringe: a brass grip where the fist was
s=L('lada');o=Image.new('RGBA',s.size);a=np.asarray(s).astype('f4');b=np.zeros_like(a);row=a[234:238,42:62].mean(0)
for y in range(232,308):
    k=(y-232)/76;x0=42+11*k;w=19-1*k
    for x in range(int(x0),int(x0+w)+1): b[y,x]=row[min(19,max(0,int((x-x0)/w*19)))]*np.array([1,1,1,1])*(0.9 if (y//7)%2 else 1.05);b[y,x,3]=255
o.alpha_composite(Image.fromarray(np.clip(b,0,255).astype('u1')))
o.alpha_composite(cut(s,[(0,0),(95,0),(95,236),(62,238),(44,238),(0,246)],.7))
o.alpha_composite(cut(s,[(53,303),(69,303),(72,324),(68,326),(69,348),(75,352),(74,364),(70,370),(88,383),(90,408),(76,424),(54,424),(38,406),(38,386),(54,372),(55,364),(53,352),(60,348),(59,326),(53,324)],.7));out.append(save(o,'lada'))
s=L('zina');c=cut(s,[(40,0),(130,0),(128,100),(96,176),(84,176),(46,110)],1);s=s.copy();q=np.asarray(s).copy();q[...,3]=(q[...,3]*(1-poly(s.size,[(40,0),(130,0),(128,100),(96,176),(84,176),(46,110)],1))).astype('u1');s=Image.fromarray(q);l=Image.new('RGBA',s.size);l.paste(c,(0,26));s.alpha_composite(l);t=tiles(s,[(82,452),(116,452),(118,520),(84,520)],(-1.4,-66),2,1);t.alpha_composite(big(cut(s,[(0,0),(140,0),(172,60),(172,190),(125,262),(110,330),(107,362),(103,372),(78,372),(0,360)])));t.alpha_composite(big(cut(s,[(80,455),(116,455),(122,520),(130,700),(132,860),(136,960),(145,1180),(0,1180),(0,455)])));out.append(save(t,'zina'))
W=Image.new('RGB',(5000,1000))
for i,g in enumerate(out): W.paste(g.resize((1000,1000)),(1000*i,0))
W.save('five/w.jpg')
