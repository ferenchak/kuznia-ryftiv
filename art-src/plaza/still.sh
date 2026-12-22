#!/bin/sh
# stills and sheet thumbnails of the live plazas, drawn by the game's renderer. usage: still.sh <work dir> <name>...  (needs vite on 5199)
H=$(cd "$(dirname "$0")" && pwd); D=$1; shift; node "$H/still.cjs" "$D" "$@" && python3 "$H/still.py" "$D" "$H/../../public/img/v31" "$@"
