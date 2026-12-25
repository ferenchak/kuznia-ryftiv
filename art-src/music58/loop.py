"""Finds where a recorded tune can go back to its own beginning, and cuts it there.
   python3 loop.py <folder of recordings> find          best pairs for every tune
   python3 loop.py <folder of recordings> cut <out>     writes the files named in CUT and prints the table for music.ts
At `end` the next pass comes in from `back` over the recording's own next `seam` seconds, so what is heard on both sides
must match in beat and in harmony."""
import os, subprocess, sys
import numpy as np
SR = 22050; H = 256
BPM = dict(town=76, run=112, deep=96, guardian=132, temple=58, raids=88, duel=140)
# name: (first second kept, end, seam, back), seconds in the file that is written; from `find`, or whole bars where two tunes take turns
CUT = dict(town=(.2, 81.6, 5, 0), town2=(.35, 78.6, 6, 0), run=(0, 85.71, 4.28, 0), run2=(0, 85.71, 4.28, 0), guardian=(0, 72.69, 3.63, 0), guardian2=(0, 72.69, 3.63, 0),
           deep=(0, 64.78, 5, 19.78), temple=(0, 54.19, 8.4, 12.25), raids=(0, 59.93, 5.45, 16.29), duel=(0, 52.21, 3.43, .78))
# what a phone's speaker needs: less under 110 Hz, more where these recordings are dull
TONE = dict(raids='equalizer=f=1400:t=q:w=0.7:g=3,treble=g=4:f=2800', deep='equalizer=f=1200:t=q:w=0.7:g=2,treble=g=2:f=3000')
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
def features(x):
    n = 2048; w = np.hanning(n); fr = np.fft.rfftfreq(n, 1 / SR); k = 1 + (len(x) - n) // H; m = np.empty((k, len(fr)), np.float32)
    for a in range(0, k, 2000): i = np.arange(a, min(k, a + 2000))[:, None] * H + np.arange(n); m[a:a + 2000] = np.abs(np.fft.rfft(x[i] * w, axis=1))
    edges = np.geomspace(60, 9000, 41); mel = np.stack([m[:, (fr >= a) & (fr < b)].sum(1) + 1e-3 if ((fr >= a) & (fr < b)).any() else m[:, np.argmin(abs(fr - a))] for a, b in zip(edges, edges[1:])], 1)
    lm = np.log(mel); on = np.maximum(0, np.diff(lm, axis=0, prepend=lm[:1])).sum(1)
    ok = (fr > 100) & (fr < 2500); pc = np.round(12 * np.log2(fr[ok] / 440)).astype(int) % 12; ch = np.stack([m[:, ok][:, pc == p].sum(1) for p in range(12)], 1); ch = np.sqrt(ch); ch /= np.linalg.norm(ch, axis=1, keepdims=True) + 1e-9
    return lm, on, ch
def tempo(on, bpm):
    o = on - on.mean(); ac = np.fft.irfft(np.abs(np.fft.rfft(o, 2 * len(o))) ** 2)[:len(o)]; best = max((sum(np.interp(b * k * 60 / t * SR / H, np.arange(len(ac)), ac) for k in (1, 2, 4, 8, 16) for b in (1,)), t) for t in np.arange(bpm * .93, bpm * 1.07, .05))
    return best[1]
def pairs(name, x):
    lm, on, ch = features(x); t = tempo(on, BPM[name]); bar = 240 / t; W = int(min(8, 2 * bar) * SR / H); lo = lm.mean(1); out = []
    F = np.concatenate([(lm - lm.mean(0)) / lm.std(0) / 6.3, (ch - ch.mean(0)) * 3, ((on - on.mean()) / on.std())[:, None] * 1.0], 1); total = len(F)
    for bars in range(int(40 / bar), int((len(x) / SR - 5) / bar) + 1):
        for j in range(-6, 7):
            L = round(bars * bar * SR / H) + j
            if L + W >= total: continue
            d = ((F[:-L] - F[L:]) ** 2).sum(1) / ((F ** 2).mean(0).sum() * 2); c = np.cumsum(np.r_[0, d]); m = (c[W:] - c[:-W]) / W
            for s in np.argsort(m)[:3]:
                peak = on[max(0, s - 8):s + 8]; out.append((float(m[s]), round(s * H / SR, 3), round(L * H / SR, 3), bars, float(lo[s:s + W].mean() - lo.mean()), float(peak.max() / on.std())))
    out.sort(); keep = []
    for p in out:
        if all(abs(p[1] - q[1]) > .4 or p[3] != q[3] for q in keep): keep.append(p)
        if len(keep) == 7: break
    return t, bar, keep
if __name__ == '__main__':
    src, what = sys.argv[1:3]
    if what == 'find':
        for name in sys.argv[3:] or BPM:
            x = load(f'{src}/{name}.mp3'); t, bar, ps = pairs(name, x); print(name, 'tempo %.2f bar %.3f' % (t, bar)); [print('   miss %.3f start %.2f loop %.2f bars %d level %+.2f beat %.1f' % p) for p in ps]
    else:
        def one(name):
            a, end, seam, back = CUT[name]; n = end + seam; af = f'bass=g=-2.5:f=110,{TONE.get(name, "treble=g=1.5:f=3500")},loudnorm=I=-18:TP=-1.5:LRA=8,afade=t=out:st={n - .4:.2f}:d=0.4'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(n), '-i', f'{src}/{name}.mp3', '-af', af, '-ar', '44100', '-ac', '2', '-b:a', '112k', f'{sys.argv[3]}/{name}.mp3'], check=True)
            return f"  {name}: {{ end: {end}, seam: {seam}{f', back: {back}' if back else ''} }},"
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(4) as p: print(*p.map(one, sys.argv[4:] or CUT), sep='\n')
