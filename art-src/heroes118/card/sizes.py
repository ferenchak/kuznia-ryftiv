import sys,re;sys.path.insert(0,'/tmp/w')
import cardput as c,axe,numpy as np
from PIL import Image
P='/home/user/kuznia-ryftiv/';D=P+'public/img/v47/h/';M=300
t=open(P+'src/castpaint.ts').read()
for k in ('sava','kit'):
    o=Image.open(c.R+k+'.webp').convert('RGBA');n=(axe.go((324,641)) if k=='sava' else c.go(k,*c.S[k])).crop((0,0,o.width+2*M,1180));a=np.asarray(n).copy();a[a[...,3]<8]=0;n=Image.fromarray(a);bb=n.getbbox()
    half=o.width/2;cx=M+half;h2=int(np.ceil(max(cx-bb[0],bb[2]-cx)))+2;x0=int(round(cx))-h2
    big=n.crop((x0,0,x0+2*h2,1180));big.save(D+k+'.webp',quality=90,alpha_quality=92,method=6)
    b=n.crop((bb[0],0,bb[2],1180));fw=max(b.width,885);s=Image.new('RGBA',(fw,1180));off=(fw-b.width)//2;s.paste(b,(off,0));s=s.resize((round(fw*560/1180),560),Image.LANCZOS);s.save(D+k+'-sm.webp',quality=86,alpha_quality=90,method=6)
    m=re.search(r'\b'+k+r': \[([^\]]+)\]',t);v=[float(x) for x in m[1].split(',')]
    X=v[0]*o.width;ob=o.getbbox();V=v[:];V[0]=(X+M-x0)/big.width;ofw=max(ob[2]-ob[0],885);X2=v[3]*ofw-(ofw-(ob[2]-ob[0]))//2+ob[0];V[3]=(X2+M-bb[0]+off)/fw
    print(k,o.size,'->',big.size,s.size,v,[round(x,3) for x in V],'check big/small x',round(X),round(X2))
    t=t.replace(m[0],f"{k}: [{', '.join(str(round(x,3)) for x in V)}]")
open(P+'src/castpaint.ts','w').write(t)
