#!/bin/sh
# the dock icons: icons.py -> bake -> paint -> one row of pictures out of plaza3d -> six webp. usage: icons.sh <work dir> <icons|icons_side>  (needs `npx vite --port 5199`)
set -e; N=${2:-icons}; H=$(cd "$(dirname "$0")" && pwd); D=$1; P=$H/../../public
python3 "$H/$N.py" "$D"; python3 "$H/bake.py" "$D" $N 1536; python3 "$H/paint.py" "$D" $N "$P/tex/_$N.webp"
npx -y @gltf-transform/cli@4 resample "$D/${N}_raw.glb" "$D/${N}_a.glb" >/dev/null; npx -y @gltf-transform/cli@4 meshopt "$D/${N}_a.glb" "$P/models/plaza/_$N.glb" --level medium >/dev/null
mv "$P/tex/_$N.webp" "$P/models/plaza/_$N.webp"; cp "$D/$N.json" "$P/models/plaza/_$N.json"
node "$H/icons.cjs" "$D" $N; python3 "$H/icons_cut.py" "$D" "$P/img/v31" $N; rm "$P"/models/plaza/_$N.*   # only the pictures ship
