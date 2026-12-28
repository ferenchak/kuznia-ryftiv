"""Dolgrim's card: the painted hand and handle stay as they are, only the pickaxe's head gives way to the battle axe's (render.cjs)."""
import sys;sys.path.insert(0,'/tmp/w')
from PIL import Image
import numpy as np,cv2
from cut5 import poly
def go(at,M=300,src='/tmp/w/wp-sava.png'):
    o=Image.open('/tmp/w/orig/sava.webp').convert('RGBA');O=np.asarray(o).copy()
    cut=poly(o.size,[(-5,520),(112,515),(110,560),(103,600),(103,660),(97,704),(89,711),(104,763),(130,775),(132,930),(-5,930)],.8);O[...,3]=(O[...,3]*(1-cut)).astype('u1')
    C=Image.new('RGBA',(o.width+2*M,o.height+M));w=Image.open(src).resize((900,900),Image.LANCZOS);t=Image.new('RGBA',C.size);t.paste(w,(M+at[0]-450,at[1]-450))
    T=np.asarray(t).copy();Y,X=np.mgrid[:T.shape[0],:T.shape[1]]
    # the axe's own handle goes into the painted one: nothing of it past the brass ring, and the ring's shadow on it
    d=((X-M-97)*np.cos(np.radians(23))-(Y-737)*np.sin(np.radians(23)));T[...,3]=(T[...,3]*np.clip((14-d)/2,0,1)).astype('u1');s=np.clip(1-np.abs(d)/16,0,1)*.6*(d<6);T[...,:3]=(T[...,:3]*(1-s[...,None])).astype('u1')
    # the light of the card: warmer and brighter than the render, the runes left alone
    F=T[...,:3].astype('f4');cy=(F[...,1]>F[...,0]*1.35)&(F[...,2]>F[...,0]*1.35);G=255*(F/255)**.78*np.array([1.0,.95,.9]);T[...,:3]=np.where(cy[...,None],np.clip(F*1.1,0,255),np.clip(G,0,255)).astype('u1')
    C.alpha_composite(Image.fromarray(T));b=Image.new('RGBA',C.size);b.paste(Image.fromarray(O),(M,0));C.alpha_composite(b);C.save('/tmp/w/nc-sava.png');return C
if __name__=='__main__': go((int(sys.argv[1]),int(sys.argv[2])))
