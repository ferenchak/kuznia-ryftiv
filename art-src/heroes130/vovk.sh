cd /tmp/w && python3 /home/user/kuznia-ryftiv/art-src/heroes130/rig.py vovk vovk-body-p.glb taras-rig-p.glb vovk-rig.glb 2>&1 | grep -v "INFO\|Draco\|MeshOpt"
cd /tmp/gt && H=/home/user/kuznia-ryftiv/public/models/heroes; node hero.mjs /tmp/w/vovk-rig.glb $H/taras.glb h7/vovk.glb 30000 '' 0.5 | tail -1
node calm.mjs h7/vovk.glb h7/vovk-a.glb keep=0.16,-0.75,0.17 tone=steel && node cream.mjs h7/vovk-a.glb h7/vovk-b.glb 0.25 && node finish.mjs h7/vovk-b.glb $H/vovk.glb raw=h7/vovk.glb violet=1 back=1.8 plain=1 tab=1 runes=0.09,0.26
