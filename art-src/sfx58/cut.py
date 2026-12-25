"""Recorded takes -> game files. python3 cut.py <folder of takes> <old files, for loudness> <public/audio/sfx>
Each take: dead air before the sound off, a short fade in, the tail faded where it is no longer heard, lows a phone cannot
play turned down, loudness of its loudest tenth of a second set to what cues.ts was mixed for."""
import glob, os, subprocess, sys
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter, sosfilt
SR = 44100
# cue: takes (their first six letters), most seconds kept, lead-in kept before the loud part
TAKES = {
  'hammer': ('Cf7PdA M0uOpJ ukGuLy wnDPgF', .7, .12), 'blade': ('v2x19o qjCWFs JqU2Yc', .6, .03), 'dagger': ('CAzpBB MABlki dfiKNY qZ9Pkg', .4, .06),
  'pistol': ('1yGGN7 7970Xn RBNGys b7zSFc', .5, .01), 'bow': ('2tFQV6 RiU48o qmubSO', .5, .02), 'flask': ('5G3zXj xzNxVi', .5, .08),
  'orb': ('KKwaO4 YYvGSJ fKc6yP', .7, .02), 'rune': ('mv5gCW yJhJ5U', .75, .02),
  'hflesh': ('FllfSq J33hiW S4KkW8 x02JQ5', .3, .01), 'hstone': ('1iFCUe KBvXMA aj6cpd xAx9FI', .35, .01), 'hshell': ('6a3DFF al7n9m dZLYu4 f7zmk7', .3, .01),
  'crit': ('2z0aSH 3KlRo8 B2Yxdy rlHqfU', .7, .02), 'glass': ('CtmX3Q IEVlP3 PWDbp5 iMNgl5', .8, .01),
  'dshard': ('3GQeK3 78v0dy dqjShU wAelLx', 1.0, .02), 'dbeast': ('10CoML DmFWe6 dOyV4q rcUN7W', 1.2, .02), 'dbug': ('BQ07Mn KKlX7E Of539P fbYLCN', .9, .02),
  'dslime': ('4E1sDS 6o8BlW ACQFJ1 xOvkoY', .7, .02), 'dstone': ('LU3zlT pvYGBF uGImtd yWcyNn', 1.3, .02), 'dghost': ('67feGx F9goIa gzIBig qts2pv', 1.3, .05),
  'dbig': ('euPn1Q pMwZ2c', 2.8, .03), 'fallbig': ('M2RKXQ iz55Nk ltJaEi', 1.3, .03),
  'fshot': ('FbrMJD Oc55sF dXij74 fbDyng', .55, .01), 'fgrowl': ('kSTMW4 krx1Pz TOHMX8 cWpT0t', .95, .05), 'slam': ('5xBAIS EvNZVB MUeI0b Z0JKNU', .8, .03),
  'roar': ('ATbh0n E37P9H Kryarc f89pK4', 2.2, .05), 'rise': ('4oG0Qw 8WJJuX LeXN0v', .9, .05), 'wound': ('1moqVj 7Kf9H0 apQlPb xTRdrV', .45, .02),
  'ward': ('Gj630S OfvwCQ wj6efh', .75, .02), 'step': ('BXiVdM QogFZl w4SkAk xnc7Dm', .25, .01), 'fallen': ('eyTidK', 2.9, .05),
  'pfire': ('4ACi3m 8YTcck x87Tfc', 1.6, .05), 'pice': ('BnqxAY ONUKB6 R98XZl', 1.4, .16), 'pstorm': ('2RGwz2 2VweVZ U3T2Yn', 1.4, .03),
  'plight': ('GhxKUs Kahr4s ZyCIq2', 1.7, .1), 'psteel': ('48Jzj5 bkabnz w5zyt0', 1.3, .08), 'pvoid': ('0zeVJ0 GYl6Wj e3E18z', 1.0, .12),
  'win': ('ff5t0P', 3.4, .03), 'level': ('3lYjZV', 1.55, .01), 'flame': ('LGQI2Y ZWMwXF nFLbLn', 2.3, .08), 'horn': ('7lUyh4', 2.4, .05), 'march': ('hGJ5qt', 2.9, .05),
}
KEEP = {'fallen', 'win', 'level', 'horn', 'march'}  # one take: no number in the name
HP = butter(2, 200, 'hp', fs=SR, output='sos')
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
def rms(x, n): return np.sqrt(np.maximum(0, np.convolve(x ** 2, np.ones(n) / n, 'same')) + 1e-14)
def loud(x): return rms(sosfilt(HP, x), 4410).max()  # as a phone gives it
def cut(name, f, most, lead, target, out):
    x = load(f); e = rms(sosfilt(HP, x), 441); a = max(0, int(np.argmax(e > e.max() * .16)) - int(lead * SR)); x = x[a:]; e = e[a:]
    end = min(len(x) - int(np.argmax(e[::-1] > e.max() * .012)) + 1500, int(most * SR), len(x)); x = x[:end]
    y = sosfilt(butter(2, 45, 'hp', fs=SR, output='sos'), x); y = y - .35 * (y - sosfilt(butter(1, 150, 'hp', fs=SR, output='sos'), y))
    k = min(int(.004 * SR), len(y) // 8); y[:k] *= np.linspace(0, 1, k); k = int(len(y) * .35); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 1.5
    g = target / loud(y); p = np.abs(y).max() * g; y = y * g
    if p > .8: y = np.where(np.abs(y) > .55, np.sign(y) * (.55 + .33 * np.tanh((np.abs(y) - .55) / .33)), y)  # rounds the peaks instead of turning all down
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', out], input=y.astype('<f4').tobytes(), check=True)
    return f'{os.path.basename(out)[:-4]:9} {len(y) / SR:.2f}s gain {20 * np.log10(g):+.0f} peak {np.abs(y).max():.2f} off by {20 * np.log10(loud(y) / target):+.1f}'
if __name__ == '__main__':
    src, old, out = sys.argv[1:]; jobs = []
    for name, (ids, most, lead) in TAKES.items():
        was = [f for f in glob.glob(f'{old}/{name}*.mp3') if os.path.basename(f)[len(name):-4].isdigit() or name in KEEP]; t = float(np.exp(np.mean([np.log(loud(load(f))) for f in was])))
        for i, q in enumerate(ids.split()): jobs.append((name, f'{src}/{name}_{q}.mp3', most, lead, t, f'{out}/{name}{"" if name in KEEP else i + 1}.mp3'))
    with ThreadPoolExecutor(4) as p: print(*p.map(lambda j: cut(*j), jobs), sep='\n')
