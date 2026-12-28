# kit.sh id : a hero in plate made here (kit.py), then the usual steps. Needs in /tmp/w vovk-rig.glb (Gorhak rigged, heroes130/vovk.sh) and in /tmp/gt the mjs files of heroes117, heroes128 and heroes130
cd /tmp/w; H=/home/user/kuznia-ryftiv/public/models/heroes; R=/home/user/kuznia-ryftiv
python3 $R/art-src/heroes139/kit.py $1 vovk-rig.glb $R/public/img/v47/h/$1.webp $1-rig.glb 2>&1 | grep -v "INFO\|Draco\|MeshOpt" | tail -12
cd /tmp/gt; keep=.42,.802 node hero2.mjs /tmp/w/$1-rig.glb $H/taras.glb h7/$1.glb 34000 '' 0.5 | tail -1
node calm.mjs h7/$1.glb h7/$1-a.glb keep=0.16,-0.75,0.17 tone=steel && node finish.mjs h7/$1-a.glb $H/$1.glb raw=h7/$1.glb back=1.8 plain=1 runes=0.2,0.42; ls -la $H/$1.glb
