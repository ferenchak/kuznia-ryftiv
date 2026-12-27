# The settings of batch v120, one line per hero: sh go.sh <id> , from the hero file of heroes117/hero.mjs (h7/<id>.glb) to the game.
H=/home/user/kuznia-ryftiv/public/models/heroes; k=$1; s=h7/$k.glb
case $k in
 ruzha) node calm.mjs $s h7/$k-a.glb head=1; node cream.mjs h7/$k-a.glb h7/$k-b.glb 0.5; cp h7/$k-b.glb $H/$k.glb;;
 yevka) node calm.mjs $s h7/$k-a.glb keep=0.2,-0.75,0.15; node cream.mjs h7/$k-a.glb $H/$k.glb 0.5;;
 taras) node calm.mjs $s h7/$k-a.glb keep=0.22,-0.75,0.1; node glove.mjs h7/$k-a.glb h7/$k-b.glb Right even; node cream.mjs h7/$k-b.glb $H/$k.glb 0.6;;
 danka) node calm.mjs $s h7/$k-a.glb pale=1 rough=0.45; node cream.mjs h7/$k-a.glb $H/$k.glb 0.7;;
 ivo) node belt.mjs $s h7/$k-0.glb 0:0.365,0.1:0.3,0.2:0.25,0.3:0.25,0.34:0.225 Right 0.05; node calm.mjs h7/$k-0.glb h7/$k-a.glb head=1; node cream.mjs h7/$k-a.glb $H/$k.glb 0.6; mv $H/ivo.glb h7/ivo-c.glb; node cloth.mjs h7/ivo-c.glb $H/ivo.glb ivo-stretch.json -0.36,-0.1,0.18,0.35,-0.5,0.02;;
esac
