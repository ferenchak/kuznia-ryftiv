#!/usr/bin/env python3
"""v128: new figures go to the end of whole/foes.bin, whole/skin.bin and foes.json; those already there keep every byte. Run it after
`foes.py <out> <set>`, then split.py.   python3 art-src/foes/add.py <out>/<set>
A figure that is in the files already is replaced and loses its paint: run views.html and paint.py for it again."""
import json, sys
from pathlib import Path
SRC = Path(__file__).parent / 'whole'; J = Path(__file__).resolve().parents[2] / 'public/models/foes/foes.json'; new = Path(sys.argv[1])
rows, shape, skin = json.loads(J.read_text())['foes'], (SRC / 'foes.bin').read_bytes(), (SRC / 'skin.bin').read_bytes(); n_rows, n_shape = json.loads(new.with_suffix('.json').read_text())['foes'], new.with_suffix('.bin').read_bytes(); arts = {r['art'] for r in n_rows}
out, a, b, at = [], bytearray(), bytearray(), 0
for r in rows:
    n = r['v'] * 14 + r['i'] * 2; n += -n % 4; s = skin[at:at + r['v'] * 8]; at += r['v'] * 8
    if r['art'] in arts: continue
    out.append({**r, 'o': len(a)}); a += shape[r['o']:r['o'] + n]; b += s
for r in n_rows: n = r['v'] * 14 + r['i'] * 2; n += -n % 4; out.append({**r, 'o': len(a)}); a += n_shape[r['o']:r['o'] + n]; b += bytes(r['v'] * 8)
(SRC / 'foes.bin').write_bytes(a); (SRC / 'skin.bin').write_bytes(b); J.write_text(json.dumps({'foes': out}, separators=(',', ':'))); print(len(out), 'figures,', sorted(arts), 'new')
