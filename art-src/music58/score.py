"""v58: the game's own score, written as notes and played by calculated instruments (no samples, no paid service).
python3 score.py <out dir> [tune ...]. Every tune is a perfect loop: the hall's echo wraps round, and the file repeats its
first SEAM bars at the end, so music.ts can cross from the end into the beginning on the same beat (`seam` there = these bars).
One motif runs through them all: D F G A, C A G, D (the Rift's call), slow in the Temple, broken in a fight."""
import sys, os, subprocess, json, numpy as np
from scipy.signal import butter, sosfilt, lfilter
SR = 44100; rng = np.random.default_rng(1258); U = rng.uniform
NAME = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}; NAME.update(Eb=3, Ab=8, Bb=10, Db=1, Gb=6)
def hz(n): return 440 * 2 ** ((NAME[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
def flt(x, f, kind='low', o=2): f = np.atleast_1d(f) / (SR / 2); return sosfilt(butter(o, f if len(f) > 1 else f[0], kind, output='sos'), x)
def env(d, a, r, s=1.0): t = T(d); return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / r) * (s + (1 - s) * np.exp(-t / .4))

# ---- instruments: (frequency, seconds, 0..1 how hard)
def lute(f, d, v):  # a plucked gut string (Karplus and Strong), dark when soft
    n = int(max(d, 1.1) * 1.5 * SR); N = SR / f; k = int(N); fr = N - k; b = flt(rng.uniform(-1, 1, k), 1400 + 5200 * v); x = np.zeros(n); x[:k] = b - b.mean(); g = .5 * .9965 ** (220 / f)
    a = np.zeros(k + 3); a[0] = 1; a[k] = -g * (1 - fr); a[k + 1] = -g; a[k + 2] = -g * fr  # delay of N samples between, averaged with its neighbour
    y = lfilter([1], a, x); return flt(y, 90, 'high') * v * .9 * np.minimum(1, (n - np.arange(n)) / 3000)
def harp(f, d, v): t = T(2.6); return sum(np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * a * np.exp(-t * (1.6 + .9 * h)) for h, a in ((1, 1), (2, .45), (3, .22), (4, .1), (6, .05))) * v * .5 * np.minimum(1, t / .002)
def strings(f, d, v, a=.35, cut=5.0):  # six bows, none quite in tune
    D = d + .5; t = T(D); y = 0
    for k in range(6): vib = 1 + .0035 * np.sin(2 * np.pi * U(4.7, 5.9) * t + U(0, 6)) * np.minimum(1, t / .7); p = f * 2 ** (U(-9, 9) / 1200) * np.cumsum(vib) / SR + U(0, 1); y = y + (2 * (p % 1) - 1)
    return flt(flt(y, min(9000, f * cut)), [max(60, f * .8), 6000], 'band', 1) * env(D, min(a, d * .6), .5) * v * .16
def bass(f, d, v): return strings(f, d, v, .05, 7) * 1.3 + np.sin(2 * np.pi * f * T(d + .5)) * env(d + .5, .02, .4, .5) * v * .3
def spicc(f, d, v):  # short bow, the engine of a fight
    D = .24; t = T(D); y = sum(2 * ((f * 2 ** (U(-10, 10) / 1200) * t + U(0, 1)) % 1) - 1 for _ in range(5)); return flt(y, 700 + 3400 * v) * np.exp(-t / .075) * np.minimum(1, t / .006) * v * .28
def choir(f, d, v, vowel='a'):  # voices far back in the hall
    D = d + .9; t = T(D); y = 0; F = {'a': ((750, 1), (1150, .6), (2700, .18)), 'o': ((430, 1), (830, .5), (2500, .1)), 'u': ((320, 1), (680, .3), (2300, .06))}[vowel]
    for _ in range(7): vib = 1 + .006 * np.sin(2 * np.pi * U(4.6, 5.8) * t + U(0, 6)); y = y + (2 * ((f * 2 ** (U(-13, 13) / 1200) * np.cumsum(vib) / SR + U(0, 1)) % 1) - 1)
    y = y + .5 * rng.standard_normal(len(t)); return sum(flt(y, [c * .86, c * 1.16], 'band', 1) * g for c, g in F) * env(D, min(.7, d * .5), .9) * v * .30
def flute(f, d, v):  # a wooden pipe: breath, then the note
    D = d + .15; t = T(D); vib = 1 + .006 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t / .5); p = 2 * np.pi * f * np.cumsum(vib) / SR; return ((np.sin(p) + .28 * np.sin(2 * p) + .12 * np.sin(3 * p)) * .5 + flt(rng.standard_normal(len(t)), [f * .9, f * 2.6], 'band', 1) * (.10 + .3 * np.exp(-t / .05))) * env(D, .06, .15) * v * .5
def horn(f, d, v): D = d + .25; t = T(D); p = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5 * t) - .02 * np.exp(-t * 28))) / SR; return sum(np.sin(h * p) * a * np.minimum(1, t / (.025 + .02 * h * (1.4 - v))) for h, a in enumerate((1, .85, .65, .45 * v, .32 * v, .2 * v, .12 * v), 1)) * env(D, .03, .25, .75) * v * .26
def bell(f, d, v): t = T(5); return sum(np.sin(2 * np.pi * f * r * t + U(0, 6)) * a * np.exp(-t / q) for r, a, q in ((.5, .5, 2.4), (1, 1, 1.9), (1.19, .5, 1.3), (1.56, .3, 1), (2, .5, .9), (2.74, .22, .5), (3.76, .14, .3))) * v * .32
def glass(f, d, v):  # the sky over the shards
    D = d + 1.6; t = T(D); return sum(np.sin(2 * np.pi * f * m * t + 1.6 * np.sin(2 * np.pi * f * m * 2.001 * t) * np.exp(-t / 1.2) + U(0, 6)) for m in (.999, 1.0015, 2.003)) * env(D, min(1.4, d * .5), 1.6) * (.8 + .2 * np.sin(2 * np.pi * .23 * t + U(0, 6))) * v * .13
def drone(f, d, v): D = d + 1; t = T(D); return flt(sum(2 * ((f * m * t + U(0, 1)) % 1) - 1 for m in (1, 1.003, 1.5, 2.004)), 320) * env(D, 1, 1) * (.75 + .25 * np.sin(2 * np.pi * .11 * t)) * v * .2
# ---- drums
def drum(f, d, v, bend=2.2, tau=.24, skin=.35): t = T(.9); p = 2 * np.pi * np.cumsum(f * (1 + (bend - 1) * np.exp(-t * 34))) / SR; return (np.sin(p) + .35 * np.sin(1.59 * p) * np.exp(-t * 14)) * np.exp(-t / tau) * v + flt(rng.standard_normal(len(t)), 2600) * np.exp(-t / .013) * v * skin
taiko = lambda f, d, v: drum(58, d, v, 2.0, .34, .5) * 1.1
frame = lambda f, d, v: drum(96, d, v, 1.7, .15, .45) * .7
tom = lambda f, d, v: drum(f, d, v, 1.6, .2, .4) * .8
def shaker(f, d, v): t = T(.12); return flt(rng.standard_normal(len(t)), 5200, 'high') * np.minimum(1, t / .018) * np.exp(-t / .028) * v * .16
def anvil(f, d, v): t = T(1.4); return sum(np.sin(2 * np.pi * f * r * t + U(0, 6)) * np.exp(-t / q) * a for r, q, a in ((1, .5, 1), (1.52, .35, .7), (2.63, .2, .5), (3.9, .12, .35), (5.3, .06, .3))) * v * .16
def boom(f, d, v): t = T(2.6); return np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-t * 16)) / SR) * np.exp(-t / .75) * v * 1.1

class Song:
    def __init__(s, bpm, bars, beats=4): s.b = 60 / bpm; s.bars = bars; s.beats = beats; s.n = int(round(bars * beats * s.b * SR)); s.dry = np.zeros((2, s.n)); s.wet = np.zeros((2, s.n))
    def put(s, inst, beat, note, d, v, pan=0.0, wet=.3):
        x = inst(hz(note) if isinstance(note, str) else note, d * s.b, v * U(.92, 1.06)); i = int((beat * s.b + U(0, .007)) * SR) % s.n; idx = (i + np.arange(len(x))) % s.n
        for c, g in ((0, np.cos((pan + 1) * np.pi / 4)), (1, np.sin((pan + 1) * np.pi / 4))): np.add.at(s.dry[c], idx, x * g * (1 - wet * .4)); np.add.at(s.wet[c], idx, x * g * wet)
    def line(s, inst, beat, text, v, pan=0.0, wet=.3):  # "D4:2 F4 .:1": note:beats, a dot rests; the length stays until changed
        d = 1.0
        for w in text.split():
            n, _, q = w.partition(':'); d = float(q) if q else d
            if n != '.':
                for m in n.split('+'): s.put(inst, beat, m, d, v, pan, wet)
            beat += d
        return beat
    def beat(s, inst, bar, text, v, f=0, pan=0.0, wet=.25):  # 16 steps a bar: X hard, x soft, . none
        st = s.beats / len(text)
        for i, c in enumerate(text):
            if c != '.': s.put(inst, bar * s.beats + i * st, f or 100, .2, v * (1 if c == 'X' else .55), pan, wet)
    def out(s, size, tone, seam):
        n = int(size * SR); L = s.n; y = np.zeros((2, L)); t = np.arange(n) / SR
        for c in range(2):
            ir = flt(rng.standard_normal(n), tone) * np.exp(-t / (size * .2)) * np.minimum(1, t / .012); ir = flt(ir, 160, 'high'); ir /= np.sqrt((ir ** 2).sum()); k = np.zeros(L); k[:min(n, L)] = ir[:L]
            y[c] = s.dry[c] + 1.5 * np.fft.irfft(np.fft.rfft(s.wet[c]) * np.fft.rfft(k), L)
        y = np.stack([flt(np.concatenate([q[-SR:], q]), 34, 'high')[SR:] for q in y]); y /= np.percentile(abs(y), 99.9); y = np.tanh(y * 1.1) * .8; e = int(seam * s.beats * s.b * SR); return np.concatenate([y, y[:, :e]], 1)

def pad(s, inst, bar, chords, v, bars=1, wet=.5, pans=(-.5, .5, -.2, .25)):
    for i, c in enumerate(chords.split()):
        for k, n in enumerate(c.split('+')): s.put(inst, (bar + i * bars) * s.beats, n, bars * s.beats, v, pans[k % 4], wet)

def town():  # evening on the island: a lute, a pipe, bells far off
    s = Song(76, 28); ch = [('D3', 'A3 D4 F4 A4 F4 D4'), ('C3', 'G3 C4 E4 G4 E4 C4'), ('Bb2', 'F3 Bb3 D4 F4 D4 Bb3'), ('F3', 'A3 C4 F4 A4 F4 C4'), ('G2', 'G3 B3 D4 G4 D4 B3'), ('D3', 'A3 D4 F4 A4 F4 D4'), ('A2', 'G3 C4 E4 G4 E4 C4'), ('A2', 'E3 A3 C#4 E4 C#4 A3')]
    for bar in range(28):
        r, arp = ch[bar % 8]; q = arp.split(); full = 4 <= bar < 24
        s.put(lute, bar * 4, r, 2, .75, -.2, .25); pat = [None, q[0], q[1], q[2], q[3], q[2], q[4], q[5]]
        for i, n in enumerate(pat):
            if n and (full or i % 2 or bar % 2 == 0): s.put(lute, bar * 4 + i * .5, n, .8, .42 + .12 * (i == 4), -.25 + .06 * i, .3)
        s.put(drone, bar * 4, r, 4, .45, 0, .2)
        if full: s.beat(frame, bar, 'X.....x.x...x...' if bar % 4 != 3 else 'X.....x.x.x.x.x.', .32, 0, .1); s.beat(shaker, bar, '..x...x...x...x.', .5, 0, .4)
    pad(s, strings, 4, 'D4+F4+A4 C4+E4+G4 D4+F4+Bb4 C4+F4+A4 B3+D4+G4 D4+F4+A4 C4+E4+G4 C#4+E4+A4', .38); pad(s, strings, 12, 'D4+F4+A4 C4+E4+G4 D4+F4+Bb4 C4+F4+A4 B3+D4+G4 D4+F4+A4 C4+E4+G4 C#4+E4+A4', .55); pad(s, choir, 20, 'D4+A4 C4+G4 D4+F4 C4+A4', .32, 1, .7)
    m = 'D5:1.5 F5:.5 G5:1 A5:1 C6:1.5 A5:.5 G5:2 F5:1 G5:.5 F5:.5 D5:2 C5:1 D5:.5 F5:.5 A4:2 '; m2 = 'G5:1.5 A5:.5 B5:1 G5:1 A5:1.5 G5:.5 F5:1 D5:1 E5:1 F5:.5 G5:.5 E5:1 C5:1 C#5:3 .:1'
    s.line(flute, 16, m, .34, .3, .5); s.line(flute, 32, m2, .34, .3, .5); s.line(harp, 48, m, .4, -.4, .5); s.line(flute, 64, m2, .36, .3, .5); s.line(harp, 80, 'D6:2 A5:2 C6:2 G5:2 Bb5:2 F5:2 A5:2 E5:2', .3, .45, .6)
    for b in (0, 24, 56, 88, 104): s.put(bell, b, 'D4', 4, .30, .5, .8)
    return s.out(2.6, 5200, 2), 2 * 4 * s.b
def temple():  # the altar: voices, bells, sky
    s = Song(58, 18); pr = 'D3+A3+F4 Bb2+F3+D4 G2+D3+Bb3 A2+E3+C#4 D3+A3+F4 C3+G3+E4 Bb2+F3+D4 A2+E3+A3 D3+A3+D4'
    pad(s, choir, 0, pr, .5, 2, .75); pad(s, glass, 0, 'A5+D6 F5+Bb5 D5+G5 E5+A5 A5+D6 G5+C6 F5+Bb5 E5+A5 F5+D6', .45, 2, .7)
    for i, c in enumerate(pr.split()): s.put(drone, i * 8, c.split('+')[0], 8, .8, 0, .3); s.put(boom, i * 8, 40, 1, .22, 0, .5)
    s.line(bell, 8, 'D5:3 F5:1 G5:2 A5:2 .:8 C6:3 A5:1 G5:4 .:8 D5:3 F5:1 G5:2 A5:2 .:8 C6:3 A5:1 G5:2 F5:2 D5:8', .34, -.3, .8)
    for i in range(36):
        if i % 4 != 3: s.put(harp, i * 2 + 1, ['D5', 'A5', 'F5', 'C6', 'G5', 'E5', 'Bb5', 'D6'][int(rng.integers(8))] if i % 2 else 'A4', 1, .22, U(-.7, .7), .8)
    return s.out(4.2, 4400, 2), 2 * 4 * s.b
def raids():  # the map: a march that is still far away
    s = Song(88, 28); pr = ['E3+B3+G4', 'E3+B3+G4', 'D3+A3+F#4', 'A2+E3+C#4', 'C3+G3+E4', 'G2+D3+B3', 'D3+A3+F#4', 'B2+F#3+D#4']
    for bar in range(28):
        c = pr[bar % 8].split('+'); q = 4 <= bar < 26
        s.put(bass, bar * 4, c[0][:-1] + str(int(c[0][-1]) - 1) if c[0][-1] == '3' else c[0], 3.6, .6, 0, .2); s.beat(taiko, bar, 'X.......X.....x.' if bar % 4 != 3 else 'X.......X...x.x.', .42 if q else .26, 0, -.1, .4); s.beat(frame, bar, '....x..x....x.xx' if q else '....x.......x...', .34, 0, .3)
        for i in range(8): s.put(lute, bar * 4 + i * .5, [c[0], c[1], c[2], c[1]][i % 4], .5, .36 + .1 * (i % 4 == 0), .35 - .1 * (i % 4), .3)
        if bar % 4 == 0: s.put(anvil, bar * 4, 880, 1, .28, .5, .6)
    pad(s, strings, 4, ' '.join(pr), .42); pad(s, strings, 12, ' '.join(pr), .6); pad(s, choir, 20, 'E4+B4 D4+A4 E4+G4 D4+F#4', .4, 2, .7)
    a = 'E4:1.5 G4:.5 A4:1 B4:1 D5:1.5 B4:.5 A4:2 F#4:1 A4:.5 F#4:.5 D4:2 C#4:1 E4:1 A4:2 '; b = 'G4:1.5 E4:.5 G4:1 C5:1 B4:1.5 A4:.5 G4:1 D4:1 F#4:1 A4:1 D5:1 F#5:1 B4:3 .:1'
    s.line(horn, 32, a + b, .40, -.25, .55); s.line(horn, 64, a, .44, -.25, .55); s.line(strings, 80, b.replace('5:', '6:').replace('4:', '5:'), .42, .3, .5)
    return s.out(2.8, 4800, 2), 2 * 4 * s.b
def run():  # a room of the Rift: always forward
    s = Song(112, 36); pr = [('D2', 'D3 D3 F3 D3 A3 D3 F3 G3'), ('D2', 'D3 D3 F3 D3 A3 D3 C4 A3'), ('Bb1', 'Bb2 Bb2 D3 Bb2 F3 Bb2 D3 F3'), ('C2', 'C3 C3 E3 C3 G3 C3 E3 G3')]; pd = 'D4+F4+A4 D4+F4+A4 D4+F4+Bb4 C4+E4+G4 '
    for bar in range(36):
        r, o = pr[bar % 4]; part = bar // 4; hot = part in (2, 3, 5, 6, 7)
        s.put(bass, bar * 4, r, 3.8, .55 if hot else .4, 0, .15)
        for i, n in enumerate(o.split()): s.put(spicc, bar * 4 + i * .5, n, .3, .72 if i % 3 == 0 else .5, -.3, .22); hot and s.put(spicc, bar * 4 + i * .5 + .25, n, .3, .3, .3, .22)
        s.beat(taiko, bar, 'X.....X...X.....' if bar % 4 != 3 else 'X.....X...X.XxXx', .55 if hot else .34, 0, 0, .28); s.beat(frame, bar, '....X..x....X.x.', .42, 0, .25); s.beat(shaker, bar, 'x.xxx.xxx.xxx.xx', .6 if hot else .3, 0, -.4)
        if bar % 8 == 0: s.put(boom, bar * 4, 40, 1, .55, 0, .4); s.put(anvil, bar * 4, 740, 1, .4, .5, .5)
        if bar % 8 == 7: [s.put(tom, bar * 4 + 2 + k * .5, f, .3, .6, -.3 + .2 * k, .3) for k, f in enumerate((150, 128, 108, 90))]
    pad(s, strings, 4, pd * 1, .32); pad(s, strings, 8, pd * 2, .55); pad(s, choir, 20, pd * 2, .34, 1, .6); pad(s, strings, 20, pd * 3, .5)
    m = 'D4:1 F4:.5 G4:.5 A4:2 C5:1 A4:.5 G4:.5 D4:2 F4:1 D4:.5 F4:.5 Bb4:2 G4:1 E4:.5 G4:.5 C5:2 '; up = 'A4:1.5 C5:.5 D5:2 F5:1 D5:.5 C5:.5 A4:2 D5:1.5 Bb4:.5 F4:2 E4:1 G4:1 C5:1 E5:1 '
    s.line(horn, 32, m, .42, -.2, .4); s.line(horn, 48, up, .46, -.2, .4); s.line(lute, 64, (m + m).replace(':1 ', ':1 '), .5, .35, .35); s.line(horn, 96, m, .46, -.2, .4); s.line(strings, 112, up, .62, .25, .45)
    return s.out(1.9, 5200, 2), 2 * 4 * s.b
def deep():  # far down: the pulse of something that sleeps
    s = Song(96, 28); pr = [('C#2', 'C#3 C#3 D3 C#3 G#3 C#3 D3 E3'), ('C#2', 'C#3 C#3 D3 C#3 A3 G#3 E3 D3'), ('A1', 'A2 A2 E3 A2 C#3 A2 E3 G3'), ('D2', 'D3 D3 A3 D3 F#3 E3 D3 C#3')]; pd = 'C#4+E4+G#4 C#4+D4+A4 C#4+E4+A4 D4+F#4+A4 '
    for bar in range(28):
        r, o = pr[bar % 4]; hot = bar // 4 in (2, 3, 5)
        s.put(drone, bar * 4, r[:-1] + '2', 4, .8, 0, .3); s.put(bass, bar * 4, r, 2.5, .5, 0, .2)
        for i, n in enumerate(o.split()):
            if hot or i % 2 == 0: s.put(spicc, bar * 4 + i * .5, n, .3, .55, .3 * (-1) ** i, .4)
        s.beat(taiko, bar, 'X..x....X.......' if not hot else 'X..x..X.X..x..X.', .5, 0, 0, .45); s.beat(tom, bar, '............x.xx' if bar % 2 else '................', .5, 112, .4, .5)
        if hot: s.beat(frame, bar, '....X.......X..x', .4, 0, -.3); s.beat(shaker, bar, 'x.x.x.x.x.x.x.x.', .5, 0, .45)
        if bar % 4 == 0: s.put(boom, bar * 4, 36, 1, .7, 0, .6); s.put(bell, bar * 4 + 2, 'C#4', 4, .3, -.5, .9)
    pad(s, choir, 0, pd * 2, .38, 1, .75); pad(s, strings, 8, pd * 2, .5); pad(s, glass, 16, 'G#5+C#6 A5+D6', .5, 2, .8); pad(s, choir, 20, pd * 2, .48, 1, .7)
    s.line(horn, 32, 'C#4:2 E4:1 F#4:1 G#4:3 B4:1 A4:2 G#4:1 E4:1 D4:4 C#4:2 E4:1 F#4:1 G#4:3 C#5:1 A4:2 E4:2 F#4:4', .40, -.3, .6); s.line(harp, 64, 'G#5:.5 E5 C#5 E5 A5 E5 D5 E5 ' * 4, .28, .4, .6)
    return s.out(3.0, 3800, 2), 2 * 4 * s.b
def guardian():  # it stands up
    s = Song(132, 40); pr = [('E2', 'E3 E3 F3 E3 G#3 E3 F3 E3'), ('E2', 'E3 E3 B3 E3 A3 G#3 F3 E3'), ('F2', 'F3 F3 A3 F3 C4 F3 A3 C4'), ('D2', 'D3 D3 F3 D3 A3 D3 G#3 B3')]; pd = 'E4+G#4+B4 E4+G#4+B4 F4+A4+C5 D4+F4+A4 '
    for bar in range(40):
        r, o = pr[bar % 4]; part = bar // 4; calm = part in (0, 5)
        s.put(bass, bar * 4, r, 3.8, .62, 0, .15)
        for i, n in enumerate(o.split()): s.put(spicc, bar * 4 + i * .5, n, .3, .8 if i in (0, 3, 6) else .52, -.35, .2); calm or s.put(spicc, bar * 4 + i * .5 + .25, n, .3, .42, .35, .2)
        s.beat(taiko, bar, ('X..X..X.X..X..X.' if bar % 4 != 3 else 'X..X..X.XxXxXXXX') if not calm else 'X.......X.....X.', .62, 0, 0, .28); calm or s.beat(frame, bar, '....X..x....X.xx', .5, 0, .3); calm or s.beat(shaker, bar, 'xxxxxxxxxxxxxxxx', .5, 0, -.4)
        if bar % 4 == 0: s.put(boom, bar * 4, 40, 1, .7, 0, .4); s.put(anvil, bar * 4, 660, 1, .55, .45, .5)
        if not calm and bar % 2 == 0: s.line(horn, bar * 4, pd.split()[bar % 4] .replace('4', '3').replace('5', '4') + ':.5', .55, -.2, .35); s.line(horn, bar * 4 + 1.5, pd.split()[bar % 4].replace('4', '3').replace('5', '4') + ':.5', .5, -.2, .35)
    pad(s, strings, 4, pd * 3, .55); pad(s, choir, 8, pd * 3, .55, 1, .55); pad(s, choir, 20, pd, .5, 1, .8); pad(s, strings, 24, pd * 4, .62); pad(s, choir, 28, pd * 3, .62, 1, .55)
    m = 'E4:1.5 G#4:.5 A4:1 B4:1 D5:1.5 C5:.5 B4:2 C5:1.5 A4:.5 F4:2 F4:1 A4:1 G#4:1 B4:1 '; hi = 'E5:3 D5:1 B4:2 G#4:2 C5:3 A4:1 D5:2 F5:2 '
    s.line(horn, 32, m + m, .55, -.25, .4); s.line(strings, 64, hi, .75, .3, .45); s.line(horn, 96, m + m, .58, -.25, .4); s.line(strings, 128, hi + hi, .78, .3, .45)
    return s.out(2.0, 5000, 2), 2 * 4 * s.b
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or ['town', 'temple', 'raids', 'run', 'deep', 'guardian']:
        y, seam = globals()[name](); f = f'{out}/{name}.mp3'
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', {'town': 'treble=g=1:f=3000', 'temple': 'treble=g=4:f=2500'}.get(name, 'bass=g=-4:f=110,equalizer=f=1100:t=q:w=0.8:g=3,treble=g=6:f=2600') + ',loudnorm=I=-18:TP=-1.5:LRA=9', '-ar', '44100', '-b:a', '112k', f], input=(y.T * 32767).astype('<i2').tobytes(), check=True)
        print(name, 'seconds', round(y.shape[1] / SR, 2), 'seam', round(seam, 3), flush=True)
