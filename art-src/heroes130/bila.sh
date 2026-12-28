cd /tmp/w && python3 /home/user/kuznia-ryftiv/art-src/heroes130/rig.py bila bila-body-p.glb taras-rig-p.glb bila-rig.glb 2>&1 | grep -v "INFO\|Draco\|MeshOpt"
cd /tmp/gt && H=/home/user/kuznia-ryftiv/public/models/heroes; node hero.mjs /tmp/w/bila-rig.glb $H/taras.glb h7/bila.glb 30000 '' 0.15 | tail -1
node calm.mjs h7/bila.glb h7/bila-a.glb keep=0.12,-0.75,0.15 tone=steel && node cream.mjs h7/bila-a.glb h7/bila-b.glb 0.25 && node finish.mjs h7/bila-b.glb $H/bila.glb lining=1 raw=h7/bila.glb
