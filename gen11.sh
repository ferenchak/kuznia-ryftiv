#!/bin/bash
# gen11.sh "<name>|<kind>|<what>": restyle one existing art file into the v10 look, keeping its layout.
IFS='|' read -r name kind what <<< "$1"; cd /work/v11; M="npx -y meshy-cli@0.8.9"
SRC="https://game-production-fbe48374.up.railway.app/art/v3/$name.webp"
STY="Restyle into the game's new art style: stylized 3D render like a top-down mobile action roguelike, chunky readable shapes, smooth stylized hand-painted PBR materials, not realistic. Grimdark gothic far future fused with cyberpunk and arcane magic: gunmetal and brass, gothic cathedral motifs, small wax seals, inlaid neon circuitry, glowing cyan and violet runes, cables. No text, no logo."
case $kind in
  G) P="$what $STY Keep it a flat seamless top-down texture.";;
  P) P="$STY Keep the same kind of object, size, camera angle and silhouette as the reference, re-made as a relic of the new world (shrine, pillar, cable stack, broken machine, crystal, standing stone). Plain light grey background.";;
  E) P="$STY This is an enemy, a $what: warp-corrupted, partly machine, with violet glow as the enemy colour. Keep the same creature type, pose, camera angle and silhouette as the reference. Plain light grey background.";;
  B) P="$STY This is a town $what: keep the same building type, footprint, size, camera angle and amount of detail as the reference, so the level progression still reads. Plain light grey background.";;
  H) P="$STY Keep the exact layout of the reference: same paths, the same round building plots in the same places, the rift crack in the same place, same camera angle. Re-make it as a forge-cathedral outpost on a broken moon at dusk, starfield and a far planet in the sky, cables and neon lamps along the paths. Empty plots stay empty.";;
esac
timeout 900 $M image-to-image create --ai-model nano-banana-pro --reference-image-urls "$SRC" --prompt "$P" --save-json $name.json -o $name > $name.out 2>&1
echo "$name $?" >> log.txt
