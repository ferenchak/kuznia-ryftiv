"""All 34 run powers (and rest, harden) on ONE stone, one light, one richness. Sources: /mnt/project-files/riftforge/v59/ (s0..s11.png, three rows a sheet, painted on black). python3 cut.py save"""
from PIL import Image, ImageFilter, ImageChops, ImageEnhance
import numpy as np, glob, sys, os
S=['ring ice quick rico bounce back sides venom orb','leaf magnet frost chain steps pierce thunder sprite mirror','mines leech hammer split nova stars hole blades slow','life wolf crown winter phoenix double wyrm rest harden']
ROOT='/home/user/kuznia-ryftiv/'; O=ROOT+'public/img/v54/'
D='/tmp/claude-tool-results/ef11f6e3-c057-512c-9235-48c2da2439f2/'
N=576
g=Image.open(glob.glob(D+'*40fdbf71.png')[0]).convert('L').crop((60,230,560,730)).resize((N,N),Image.LANCZOS)
g=np.asarray(g,float); g=(g-g.mean())/g.std()
yy,xx=np.mgrid[0:N,0:N]/(N-1)*2-1; r=np.hypot(xx,yy)
base=np.clip(34+g*9,6,90)*np.clip(1.15-.62*r**1.6,.25,1)       # one worn stone, lit from the middle, the same for all
plate=np.stack([base*.86,base*.95,base*1.12],-1)
cells={}
for n,l in enumerate(S):
  sh=Image.open(f'/tmp/w/v59/sheet{n}.png'); c=1568/3
  for i,id in enumerate(l.split()):
    x,y=i%3*c,i//3*c; e=6
    cells[id]=sh.crop((round(x+e),round(y+e),round(x+c-e),round(y+c-e)))
def card(im):
  a=np.asarray(im.resize((N,N),Image.LANCZOS),float)
  # same light on every card: the brightest tenth reaches one level, the colour one richness
  lum=a.max(-1); on=lum>26; t=np.percentile(lum[on],80); k=np.clip(205/t,.85,1.3); a=np.clip(a*k,0,255)
  m=a.mean(-1,keepdims=True); a=np.clip(m+(a-m)*1.06,0,255)
  w=(a**1).reshape(-1,3); q=w[(w.max(1)>90)&((w.max(1)-w.min(1))>50)]; hue=q.mean(0) if len(q)>400 else np.array([210,190,150.]); hue=hue/hue.max()
  glow=np.exp(-(r/.62)**2)[...,None]*hue*46
  mask=Image.fromarray(np.uint8(np.clip((a.max(-1)-8)*7,0,255))).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(1.6))
  mk=np.asarray(mask,float)[...,None]/255
  fade=np.clip((1.0-np.maximum(abs(xx),abs(yy)))/.07,0,1)[...,None]
  back=plate+glow
  out=np.maximum(back*(1-.75*mk*fade),0)+a*fade
  return Image.fromarray(np.uint8(np.clip(out,0,255)))
ORDER='ring ice quick rico bounce back sides venom orb leaf magnet frost chain steps pierce thunder sprite mirror mines leech hammer split nova stars hole blades slow life wolf crown winter phoenix double wyrm rest harden'.split()[:34]
pics={i:card(c) for i,c in cells.items()}
if len(sys.argv)>1:
  for i,p in pics.items(): p.save(f'{O}pw/{i}.webp',quality=86,method=6)
  s=Image.new('RGB',(1200,1200)); L=list(pics.values())
  for i in range(36): s.paste(L[i if i<34 else i-34].resize((200,200),Image.LANCZOS),(i%6*200,i//6*200))
  s.save(O+'reel.webp',quality=80,method=6)
j=Image.new('RGB',(9*200,4*200))
for i,p in enumerate(pics.values()): j.paste(p.resize((196,196)),(i%9*200,i//9*200))
j.save('/tmp/w/cards2.jpg',quality=88)
