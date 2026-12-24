#!/bin/bash
# v47: the stills of the three chests as they stand on the altar of the Temple (same camera as src/chest35.ts), shown until
# the 3D chest is ready and where 3D cannot run. Needs `npm run dev -- --port 4190` and still.cjs (a page shot with alpha).
# altar-stills.sh <still.cjs> <work folder>
set -e; still=$1; W=$2; mkdir -p "$W"; out=$(cd "$(dirname "$0")/../.." && pwd)/public/img/v47
printf '%s\n' hero gear res | xargs -P3 -I{} bash -c "node $still $W/{}.png 'kind={}&hall=1&tilt=.09&yaw=-.2&zoom=.8&ay=.45' 1900 1500; node $still $W/{}-open.png 'kind={}&hall=1&tilt=.09&yaw=-.2&zoom=.9143&ay=.45&lid=1.85' 1900 1500"
python3 - "$W" "$out" <<'P'
import sys
from PIL import Image
for k in ('hero', 'gear', 'res'):
    for o in ('', '-open'): Image.open(f'{sys.argv[1]}/{k}{o}.png').convert('RGBA').crop((250, 60, 1600, 1200)).save(f'{sys.argv[2]}/chest-{k}{o}.webp', quality=88, method=6)
P
