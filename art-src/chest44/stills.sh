cd /tmp/w; mkdir -p cs
J=(); for k in hero gear res; do for o in "" -open; do
q="kind=$k&yaw=-0.5&env=1"; [ -n "$o" ] && q="$q&lid=1.85"; [ $k = hero ] && q="$q&dais=1&zoom=0.8&ay=0.45"
J+=("$k$o|$q"); done; J+=("$k-s|kind=$k&yaw=-0.42&env=1.5" "$k-open-s|kind=$k&yaw=-0.42&env=1.5&lid=1.85"); done
printf '%s\n' "${J[@]}" | xargs -P 3 -I{} bash -c 'IFS="|" read n q <<< "{}"; node still.cjs cs/$n.png "$q" 1800 1500 >/dev/null'
python3 - <<'P'
from PIL import Image
import os
out='/home/user/kuznia-ryftiv/public/img/v44/'
for k in ['hero','gear','res']:
  for o in ['','-open']:
    im=Image.open(f'cs/{k}{o}.png').convert('RGBA'); b=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox(); im=im.crop(b); im.save(out+f'chest-{k}{o}.webp',quality=88,method=6); print(k,o,im.size,os.path.getsize(out+f'chest-{k}{o}.webp'))
from PIL import ImageEnhance
for k in ['hero','gear','res','hero-open','gear-open','res-open']:
    im=Image.open(f'cs/{k}-s.png').convert('RGBA'); im=im.crop(im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox()); im.thumbnail((240,240),Image.LANCZOS); im=ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.35)).enhance(1.08); c=Image.new('RGBA',(256,256)); c.alpha_composite(im,((256-im.width)//2,(256-im.height)//2)); c.save(out+f'chest-{k}-s.webp',quality=90,method=6)
P
