# run where hero.mjs, calm.mjs and finish.mjs stand (heroes130/vovk.sh first: it leaves vovk-rig.glb)
cd /tmp/w; python3 /home/user/kuznia-ryftiv/art-src/heroes139/bohdan.py vovk-rig.glb /home/user/kuznia-ryftiv/public/img/v47/h/bohdan.webp bohdan-rig.glb 2>&1 | grep -v "INFO\|Draco" | tail -15; python3 -c "
from PIL import Image
Image.open('/tmp/w/bohdan-atlas.png').resize((1280,1280)).save('/tmp/w/t.png')"
cd /tmp/gt && sed 's/\[1536, 1536\]/[1920, 1920]/' hero.mjs > hero2.mjs; H=/home/user/kuznia-ryftiv/public/models/heroes; node hero2.mjs /tmp/w/bohdan-rig.glb $H/taras.glb h7/bohdan.glb 34000 '' 0.5 | tail -1
node calm.mjs h7/bohdan.glb h7/bohdan-a.glb keep=0.16,-0.75,0.17 tone=steel && node finish.mjs h7/bohdan-a.glb $H/bohdan.glb raw=h7/bohdan.glb back=1.8 plain=1 runes=0.2,0.42
ls -la $H/bohdan.glb
