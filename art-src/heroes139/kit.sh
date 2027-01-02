# kit.sh id : a hero in plate made here (kit.py), then the usual steps. Needs in /tmp/w ${B:-vovk-rig.glb} (Gorhak rigged, heroes130/vovk.sh) and in /tmp/gt the mjs files of heroes117, heroes128 and heroes130
case $1 in halyna) B=yevka-rig.glb F=yevka G='runes=0.12,0.3 violet=1 ember=1';; lesya) O=0.8 P=48000 B=yevka-rig.glb F=yevka G='runes=0.12,0.3 violet=1 own=0.8';; mia|vira) B=yevka-rig.glb F=yevka G='runes=0.12,0.3 violet=1';; alder) O=0.0001 P=48000 B=zina-p.glb F=zina G='runes=0.12,0.3 violet=1 own=0.8 ember=1';; svit) O=0.0001 P=48000 B=zina-p.glb F=zina G='runes=0.12,0.3 violet=1 own=0.8';; marta) O=0.8 P=46000 B=danka-p.glb F=danka G='acid=1 runes=0.12,0.3 violet=1 own=0.8';; orysia) P=46000 B=danka-p.glb F=danka G='runes=0.12,0.3 violet=1 own=0.8';; esac  # whose body, whose moves, what shines
cd /tmp/w; H=/home/user/kuznia-ryftiv/public/models/heroes; R=/home/user/kuznia-ryftiv
C=$R/public/img/v47/h/$1.webp
python3 $R/art-src/heroes139/kit.py $1 ${B:-vovk-rig.glb} $C $1-rig.glb 2>&1 | grep -v "INFO\|Draco\|MeshOpt" | tail -12
cd /tmp/gt; keep=.42,.802 node hero.mjs /tmp/w/$1-rig.glb $H/${F:-taras}.glb h7/$1.glb ${P:-34000} '' 0.5 | tail -1
node calm.mjs h7/$1.glb h7/$1-a.glb keep=0.16,-0.75,0.17 tone=steel ${O:+own=$O} && node finish.mjs h7/$1-a.glb $H/$1.glb raw=h7/$1.glb back=1.8 plain=1 ${G:-runes=0.2,0.42}; ls -la $H/$1.glb
