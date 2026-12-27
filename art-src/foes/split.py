#!/usr/bin/env python3
"""v105: foes.bin + skin.bin -> public/models/foes/f/<art>.bin, one file a figure (shape, then skin), so a floor fetches only the
ten or so figures it brings and not all 27. foes.json stays as it is. Run it after foes.py or paint.py.   python3 art-src/foes/split.py"""
import json
from pathlib import Path
D = Path(__file__).resolve().parents[2] / 'public/models/foes'; SRC = Path(__file__).parent / 'whole'
rows = json.loads((D / 'foes.json').read_text())['foes']; shape = (SRC / 'foes.bin').read_bytes(); skin = (SRC / 'skin.bin').read_bytes(); (D / 'f').mkdir(exist_ok=True); at = 0
for r in rows:
    n = r['v'] * 14 + r['i'] * 2; (D / 'f' / f"{r['art']}.bin").write_bytes(shape[r['o']:r['o'] + n] + skin[at:at + r['v'] * 8]); at += r['v'] * 8
assert at == len(skin); print(len(rows), 'figures')
