from PIL import Image,ImageDraw,ImageFont
import numpy as np
R='/home/user/kuznia-ryftiv/public/img/v47/h/'; G=(18,25,42); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',34)
H=1000; z=Image.new('RGB',(3*1560,H+110),G); d=ImageDraw.Draw(z); N=dict(svit='Little Lumiel',alder='Old Alder',yarko='Skarn Snare')
for k,h in enumerate(N):
  o=Image.open(R+h+'.webp').convert('RGBA'); o=o.crop(o.getbbox()); n=Image.open(h+'-cut.png'); a=np.asarray(n)[...,3]; ys,xs=np.where(a>60); n=n.crop((max(0,xs.min()-25),max(0,ys.min()-6),xs.max()+25,ys.max()+2))
  x0=k*1560; d.rectangle((x0+8,8,x0+1552,H+102),fill=(24,33,54))
  for j,i in enumerate((o,n)):
    q=min((H-30)/i.height,740/i.width); i=i.resize((round(i.width*q),round(i.height*q)),3); z.paste(i,(x0+20+j*770+(750-i.width)//2,H-i.height),i)
  d.text((x0+395,H+50),'було',font=f,fill=(150,160,185),anchor='mm'); d.text((x0+1165,H+50),N[h],font=f,fill=(255,214,130),anchor='mm')
z.save('/mnt/project-files/riftforge/tripo/stories/three-old-new.png'); z.resize((2000,round(z.height*2000/z.width)),3).save('/tmp/w/z1.png')

w=1560; v=Image.new('RGB',(w,3*(H+110)),G)
for k in range(3): v.paste(z.crop((k*w,0,(k+1)*w,H+110)),(0,k*(H+110)))
v.save('/mnt/project-files/riftforge/tripo/stories/three-heroes.jpg',quality=92); v.resize((780,1665),3).save('/tmp/w/z1.png')
