#!/bin/sh
# the rune barge (16 headings, turning left from facing right) and the builders' scaffold as pictures. usage: props.sh <work dir>  (needs vite on 5199)
H=$(cd "$(dirname "$0")" && pwd); O="$H/../../public/img/v32"; mkdir -p "$O"; for n in barge scaf; do python3 "$H/bld.py" "$1" $n && python3 "$H/bake.py" "$1" $n 512 && sh "$H/export.sh" "$1" $n || exit 1; done
node "$H/props.cjs" "$1" && python3 -c "
import sys; from PIL import Image, ImageEnhance
D, O = sys.argv[1:]
b = Image.open(f'{D}/barge.png').convert('RGBA'); ImageEnhance.Brightness(b.resize((16 * 160, 160), Image.LANCZOS)).enhance(1.35).save(f'{O}/barge.webp', quality=86, method=6)
s = Image.open(f'{D}/scaf.png').convert('RGBA'); s.resize((640, round(640 * s.height / s.width)), Image.LANCZOS).save(f'{O}/scaffold.webp', quality=84, method=6)" "$1" "$O"
