#!/bin/sh
# furnace.py -> bake.py -> paint.py -> compressed GLB. usage: export.sh <work dir> <name>
set -e; H=$(dirname "$0"); P=$H/../../public/models/plaza
python3 "$H/paint.py" "$1" "$2" "$P/$2.webp"
npx -y @gltf-transform/cli@4 resample "$1/$2_raw.glb" "$1/$2_a.glb" >/dev/null
npx -y @gltf-transform/cli@4 meshopt "$1/$2_a.glb" "$P/$2.glb" --level medium >/dev/null
cp "$1/$2.json" "$P/$2.json"; ls -la "$P"
