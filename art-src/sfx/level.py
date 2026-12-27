#!/usr/bin/env python3
"""v104: how loud each recording is to the ear, and the small trims that make the takes of one cue equal.
Loudness is the loudest 0.4 s (momentary, BS.1770), measured with silence around it, because most cues are shorter than
the programme meter needs. Writes src/trims104.ts and prints every cue's loudness in the mix.   python3 art-src/sfx/level.py"""
import json, re, subprocess, sys, math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]; SFX = ROOT / 'public/audio/sfx'
def loud(f):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(f), '-af', 'aresample=48000,adelay=500:all=1,apad=pad_dur=1,ebur128=framelog=info', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return max(float(x) for x in re.findall(r' M:\s*(-?[\d.]+)', r))
src = (ROOT / 'src/cues.ts').read_text(); cues = {}
for name, f, rest in re.findall(r"^  (\w+): \{ f: (n\('\w+', \d+\)|\[[^\]]*\]),(.*)\}", src, re.M):
    m = re.match(r"n\('(\w+)', (\d+)\)", f); takes = [f'{m[1]}{i + 1}' for i in range(int(m[2]))] if m else re.findall(r"'(\w+)'", f)
    cues[name] = (takes, float(re.search(r'vol: ([\d.]+)', rest)[1]))
files = sorted({t for ts, _ in cues.values() for t in ts})
with ThreadPoolExecutor(4) as ex: L = dict(zip(files, ex.map(lambda t: loud(SFX / f'{t}.mp3'), files)))
trim = {}
for ts, _ in cues.values():
    if len(ts) < 2: continue
    mid = sorted(L[t] for t in ts)[len(ts) // 2] if len(ts) % 2 else sum(L[t] for t in ts) / len(ts)
    for t in ts:
        d = max(-6, min(6, mid - L[t]))
        if abs(d) >= .7: trim[t] = round(10 ** (d / 20), 2)
(ROOT / 'src/trims104.ts').write_text('// Written by art-src/sfx/level.py: what makes the takes of one cue equally loud. A share of the gain, 1 where it is missing.\nexport const TRIM: Record<string, number> = ' + json.dumps(trim).replace('"', '') + ';\n')
for n, (ts, v) in sorted(cues.items(), key=lambda c: -(sum(L[t] for t in c[1][0]) / len(c[1][0]) + 20 * math.log10(c[1][1]))):
    a = sum(L[t] for t in ts) / len(ts); print(f'{a + 20 * math.log10(v):6.1f}  {n:9} raw {a:6.1f} spread {max(L[t] for t in ts) - min(L[t] for t in ts):4.1f} vol {v}')
