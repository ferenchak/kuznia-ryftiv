# a render cut into three wide pieces for the painter: tiles6.py render prefix
import sys
from PIL import Image,ImageFilter
k=Image.open(sys.argv[1]).convert('RGB').resize((1080,2160),3)
c=Image.new('RGB',(1216,2160)); c.paste(k.crop((0,0,68,2160)).transpose(0),(0,0)); c.paste(k.crop((1012,0,1080,2160)).transpose(0),(1148,0)); c.paste(k,(68,0))
for i,y in enumerate((0,594,1188)): c.crop((0,y,1216,y+972)).save('/home/user/kuznia-ryftiv/art-src/base3d/v2/shots/%s%d.png'%(sys.argv[2],i+1))
