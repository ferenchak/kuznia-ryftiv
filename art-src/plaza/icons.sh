#!/bin/sh
# the dock icons: icons.py -> bake -> paint -> one row of pictures out of plaza3d -> six webp. usage: icons.sh <work dir>  (needs `npx vite --port 5199`)
set -e; H=$(cd "$(dirname "$0")" && pwd); D=$1; P=$H/../../public
python3 "$H/icons.py" "$D"; python3 "$H/bake.py" "$D" icons 1536; python3 "$H/paint.py" "$D" icons "$P/tex/_icons.webp"
npx -y @gltf-transform/cli@4 resample "$D/icons_raw.glb" "$D/icons_a.glb" >/dev/null; npx -y @gltf-transform/cli@4 meshopt "$D/icons_a.glb" "$P/models/plaza/_icons.glb" --level medium >/dev/null
mv "$P/tex/_icons.webp" "$P/models/plaza/_icons.webp"; cp "$D/icons.json" "$P/models/plaza/_icons.json"
node "$H/icons.cjs" "$D"; python3 "$H/icons_cut.py" "$D" "$P/img/v31"; rm "$P"/models/plaza/_icons.*   # only the pictures ship
