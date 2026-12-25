"""v58: the fight's sounds, made by calculation (no recordings, no paid service). python3 synth.py <out dir> [name ...]
Each sound is a few physical layers: air moved by a weapon, a blow, resonant bodies, grit that falls. `level` brings every
file to one loudness; cues.ts sets the mix. Recorded takes replace these file by file under the same names."""
import sys, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
SR = 44100
rng = np.random.default_rng(58)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
U = rng.uniform
def band(x, lo, hi, o=2): return sosfilt(butter(o, [max(20, lo) / (SR / 2), min(20000, hi) / (SR / 2)], 'band', output='sos'), x)
def low(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'low', output='sos'), x)
def high(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def dec(d, tau, att=.002): t = T(d); return np.minimum(1, t / att) * np.exp(-t / tau)
def bump(d, peak, w1, w2): t = T(d); return np.where(t < peak, np.exp(-((t - peak) / w1) ** 2), np.exp(-((t - peak) / w2) ** 2))
def mix(d, *parts):
    out = np.zeros(int(d * SR))
    for at, x in parts:
        i = int(at * SR); n = min(len(x), len(out) - i)
        if n > 0: out[i:i + n] += x[:n]
    return out
def sweep(d, f):  # air whose pitch moves along f(t): a resonant filter stepped over short overlapping grains
    n = int(d * SR); x = noise(d); out = np.zeros(n); h = 1024; w = np.hanning(h * 2)
    for i in range(0, n - h * 2, h):
        c = f(i / SR); out[i:i + h * 2] += band(x[i:i + h * 2], c * .72, c * 1.35, 1) * w
    return out
def tone(d, f0, f1=None, k=8, shape=np.sin):
    t = T(d); f1 = f1 or f0; f = f1 + (f0 - f1) * np.exp(-t * k); return shape(2 * np.pi * np.cumsum(f) / SR)
def modal(d, freqs, taus, amps=None):
    t = T(d); out = 0
    for i, (f, q) in enumerate(zip(freqs, taus)): out = out + (amps[i] if amps else 1 / (1 + i * .5)) * np.sin(2 * np.pi * f * t + U(0, 6)) * np.exp(-t / q)
    return out
def thud(d, f, tau): return tone(d, f * 2.6, f, 38) * dec(d, tau) + .35 * low(noise(d), f * 7) * dec(d, tau * .4)
def click(d=.03, f=3000): return band(noise(d), f * .5, f * 1.8) * dec(d, .005, .0005)
def grit(d, n, lo, hi, tau, spread=1.8):  # n small stones, crowded at the start
    p = []
    for _ in range(n): f = U(lo, hi); q = U(.008, .03); p.append((d * .85 * U(0, 1) ** spread, modal(.12, [f, f * U(1.4, 1.9), f * U(2.2, 3.1)], [q, q * .6, q * .4]) * U(.2, 1)))
    return mix(d, *p) * np.exp(-T(d) / tau)
def throat(d, f0, f1, rough, formants, breath=.4):  # a voice: a rough buzz through a throat
    t = T(d); f = f0 + (f1 - f0) * (t / d); jit = low(rng.standard_normal(len(t)), 30) ; jit = jit / (abs(jit).max() + 1e-9); ph = np.cumsum(f * (1 + .10 * jit)) / SR
    buzz = 2 * (ph % 1) - 1; am = 1 - rough * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(U(24, 34) + 9 * jit) / SR)); src = buzz * am + breath * rng.standard_normal(len(t)) * am
    return sum(band(src, c * .82, c * 1.2) * a for c, a in formants)
def hall(x, wet=.16, size=.5):  # a short stone room
    n = int(size * SR); ir = low(rng.standard_normal(n), 4200) * np.exp(-T(size)[:n] / (size * .22)); ir /= np.sqrt((ir ** 2).sum()); L = len(x) + n
    y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L); out = np.concatenate([x, np.zeros(n)]); return out + wet * y[:len(out)]
def air(d, peak, lo, top, end, w1=.05, w2=.09): return sweep(d, lambda t: lo + (top - lo) * np.exp(-((t - peak) / .06) ** 2) if t < peak else end + (top - end) * np.exp(-((t - peak) / .09) ** 2)) * bump(d, peak, w1, w2)

def hammer(i): return hall(mix(.6, (0, air(.3, .09, 180, 700 + 90 * i, 200, .05, .07) * 1.4), (.09, thud(.4, 62 - 4 * i, .11) * 1.1), (.09, modal(.4, [410 + 30 * i, 733, 1190], [.05, .035, .02]) * .3), (.1, grit(.4, 9, 500, 1700, .14) * .5)))
def blade(i): return hall(mix(.42, (0, air(.36, .10 + .01 * i, 500, 2900 + 350 * i, 700, .045, .08)), (.06, modal(.34, [3150 + 160 * i, 4720, 6900], [.10, .07, .04]) * .05)), .1)
def dagger(i): return mix(.24, (0, air(.2, .05, 1200, 4600 + 500 * i, 1600, .025, .04)), (.045, modal(.15, [5200 + 300 * i, 7700], [.03, .02]) * .06))
def pistol(i): return hall(mix(.4, (0, click(.03, 2400) * 1.4), (0, tone(.2, 1500 - 120 * i, 170, 26, lambda p: np.tanh(3 * np.sin(p))) * dec(.2, .05) * .55), (0, low(noise(.25), 900) * dec(.25, .05) * .8), (0, thud(.2, 95, .05) * .8)), .22)
def bow(i): return mix(.42, (0, modal(.25, [148 + 9 * i, 297, 452, 610], [.05, .04, .03, .02]) * .8), (0, click(.02, 1800)), (.012, air(.36, .05, 900, 3400 + 250 * i, 1300, .02, .11) * .8))
def flask(i): return mix(.42, (0, air(.38, .13, 350, 1250 + 120 * i, 500, .06, .1)), (.05, modal(.2, [2100 + 170 * i, 3300], [.03, .02]) * .08), (.17, modal(.2, [2350 + 170 * i, 3700], [.03, .02]) * .06))
def orb(i): t = T(.5); return hall(mix(.5, (0, tone(.5, 250 + 40 * i, 640 + 60 * i, 9) * dec(.5, .13, .02) * .6), (0, np.sin(2 * np.pi * (930 + 70 * i) * t + 5 * np.sin(2 * np.pi * 61 * t)) * dec(.5, .09, .015) * .3), (0, air(.4, .06, 500, 1900, 800, .03, .1) * .7)), .25)
def rune(i): return mix(.34, *[(q * .075, tone(.13, 2100 + 150 * i, 520, 24, lambda p: np.tanh(2 * np.sin(p) + np.sin(2.01 * p))) * dec(.13, .035) * (1 - .22 * q) * .6) for q in range(3)], *[(q * .075, click(.025, 4200) * .7) for q in range(3)], (0, thud(.2, 120, .04) * .5))
def hflesh(i): return mix(.2, (0, low(noise(.16), 850 + 160 * i) * dec(.16, .028)), (0, thud(.18, 105 + 9 * i, .035)), (.004, band(noise(.08), 1500, 3400) * dec(.08, .012) * .4))
def hstone(i): f = 760 + 130 * i; return mix(.24, (0, modal(.2, [f, f * 1.71, f * 2.63], [.022, .015, .01])), (0, click(.02, 2600)), (0, thud(.14, 150, .025) * .6), (.02, grit(.2, 5, 1500, 4200, .07) * .5))
def hshell(i): f = 1250 + 190 * i; return mix(.2, (0, modal(.12, [f, f * 1.47, f * 2.9], [.012, .01, .006])), (0, click(.02, 3600) * 1.2), (.012, click(.02, 2500) * .6), (0, thud(.12, 190, .02) * .5))
def crit(i): return hall(mix(.55, (0, click(.03, 3200) * 1.3), (0, thud(.35, 74, .09) * 1.2), (0, modal(.5, [1480 + 140 * i, 2310, 3590, 5230], [.13, .10, .07, .05]) * .28), (.01, air(.3, .02, 1500, 3800, 900, .01, .08) * .6)), .2)
def glass(i): return hall(mix(.7, (0, click(.03, 5200) * 1.2), *[(U(0, .05), modal(.3, [U(2300, 7600), U(5200, 9800)], [U(.02, .08), .03]) * U(.2, .6)) for _ in range(11)], (.03, grit(.6, 24, 3200, 9000, .2) * .6), (.03, high(noise(.5), 3500) * dec(.5, .13, .02) * .22)), .14)
def dshard(i): return hall(mix(.95, (0, thud(.3, 120, .05)), (0, modal(.5, [1130 + 90 * i, 1870, 2950, 4410], [.10, .08, .06, .05]) * .35), (.02, grit(.9, 34, 1200, 5600, .3) * 1.1), (.30, thud(.2, 85, .05) * .7), (.31, grit(.5, 12, 700, 2600, .15))), .2)
def dbeast(i): return hall(mix(.95, (0, throat(.55, 205 + 26 * i, 78, .75, [(520, 1), (1180, .7), (2300, .3)], .5) * bump(.55, .06, .05, .24) * 1.2), (.30, thud(.3, 72, .07)), (.31, low(noise(.2), 600) * dec(.2, .05) * .6)), .18)
def dbug(i): 
    ch = [(.02 + k * U(.022, .034), modal(.05, [2600 + 300 * i + U(-400, 500), 4700], [.007, .005]) * (1 - k / 13)) for k in range(12)]
    return hall(mix(.9, (0, throat(.4, 720 + 70 * i, 260, .9, [(1900, 1), (3300, .8), (5200, .4)], .9) * bump(.4, .05, .04, .13) * .8), *ch, (.30, click(.03, 1700) * 1.3), (.30, thud(.2, 110, .04)), (.33, grit(.4, 12, 1500, 4300, .13) * .8)), .14)
def dslime(i):
    b = [(U(.02, .5), tone(.09, U(170, 420), U(480, 980), 22) * dec(.09, .022, .008) * U(.25, .8)) for _ in range(13)]
    return hall(mix(.9, (0, tone(.24, 150 + 20 * i, 380, 6) * bump(.24, .15, .09, .03) * .6), (.20, band(noise(.3), 300, 2100) * dec(.3, .06) * 1.2), (.20, thud(.3, 80, .06)), *b, (.34, low(noise(.4), 750) * dec(.4, .1, .02) * .5)), .1)
def dstone(i): return hall(mix(1.35, (0, modal(.3, [330 + 30 * i, 610, 980], [.05, .04, .03])), (0, grit(.5, 14, 600, 2400, .2)), (.40, thud(.6, 50 - 2 * i, .16) * 1.6), (.40, low(noise(.7), 420) * dec(.7, .16) * .9), (.42, grit(.9, 36, 350, 2000, .28) * 1.1)), .22)
def dghost(i): d = 1.05; return hall(sum(sweep(d, lambda t, c=c: c * (1.25 - .55 * t / d)) * a for c, a in ((640 + 50 * i, 1), (1500 + 90 * i, .7), (2700, .35))) * bump(d, .10, .07, .36) + throat(d, 420 + 40 * i, 170, .25, [(700, 1), (1500, .6)], .2) * bump(d, .10, .07, .28) * .35, .4, .9)
def dbig(i): d = 2.6; return hall(mix(d, (0, throat(1.5, 96 + 8 * i, 38, .8, [(230, 1), (560, .9), (1150, .5), (2200, .2)], .7) * bump(1.5, .16, .12, .62) * 1.5), (0, thud(.6, 46, .2)), (.25, grit(2.2, 60, 250, 1700, .8) * .8), (.9, low(noise(1.6), 140) * bump(1.6, .2, .16, .6) * 1.3)), .35, 1.2)
def fallbig(i): return hall(mix(1.7, (0, thud(1.2, 34 + 3 * i, .34) * 2), (0, low(noise(1.2), 260) * dec(1.2, .24) * 1.3), (.03, grit(1.6, 55, 280, 2100, .45) * .9), (.16, thud(.6, 48, .1) * .6)), .3, 1.1)
def fshot(i): return mix(.36, (0, tone(.3, 520 + 60 * i, 210, 12) * dec(.3, .07, .008) * .7), (0, band(noise(.3), 500, 1900) * dec(.3, .06, .01) * .8))
def fgrowl(i): return throat(.7, 92 + 13 * i, 118 + 10 * i, .85, [(420, 1), (960, .7), (2050, .3)], .6) * bump(.7, .34, .17, .12)
def slam(i): return hall(mix(.85, (0, thud(.6, 47 + 4 * i, .15) * 1.7), (0, low(noise(.4), 700) * dec(.4, .07)), (.02, grit(.8, 24, 450, 2600, .22) * .9)), .24, .8)
def roar(i): d = 1.7; return hall(mix(d, (0, throat(d, 74 + 9 * i, 98, .7, [(300, 1), (680, 1), (1350, .6), (2600, .3)], .9) * bump(d, .55, .30, .44) * 1.4), (0, low(noise(d), 160) * bump(d, .5, .3, .5))), .4, 1.3)
def rise(i): d = 1.0; return hall(mix(d, (0, sweep(d, lambda t: 220 + 900 * (t / d) ** 2) * bump(d, .72, .34, .08)), (0, grit(d, 26, 400, 1900, 1.4, .8) * .6)), .2)
def wound(i): return hall(mix(.5, (0, thud(.35, 88 - 6 * i, .07) * 1.4), (0, modal(.3, [690 + 60 * i, 1120, 1910], [.05, .04, .03]) * .45), (0, click(.03, 1500)), (.02, band(noise(.2), 500, 1700) * dec(.2, .04) * .7)), .14)
def ward(i): return hall(mix(.7, (0, modal(.7, [880 + 60 * i, 1322, 1985, 2970], [.17, .14, .10, .07]) * .6), (0, click(.02, 3000)), (0, air(.4, .05, 700, 2400, 900, .03, .1) * .5)), .25)
def step(i): return mix(.16, (0, low(noise(.1), 480 + 70 * i) * dec(.1, .018)), (0, thud(.1, 120 + 9 * i, .018) * .6), (.03, grit(.12, 4, 1200, 3300, .05) * .35))
def fallen(i): return hall(mix(2.8, (0, thud(.6, 58, .14) * 1.2), (0, modal(2.7, [98, 146.8, 196.4, 293], [1.1, .9, .7, .5]) * .5), (.05, sweep(2.2, lambda t: 1300 * np.exp(-t * 1.1) + 160) * bump(2.2, .12, .1, .8) * .7)), .4, 1.6)
def pfire(i): d = 1.4; return hall(mix(d, (0, sweep(d, lambda t: 260 + 1100 * np.exp(-((t - .16) / .12) ** 2)) * bump(d, .16, .1, .4) * 1.4), (.12, thud(.8, 44, .2) * 1.3), (.15, high(noise(1.1) * (rng.random(int(1.1 * SR)) > .992), 900) * dec(1.1, .35) * 2.6)), .25, .9)
def pice(i): return hall(mix(1.4, (0, air(.5, .1, 900, 5200, 1800, .06, .14) * .8), *[(.08 + U(0, .35), modal(.6, [U(1800, 5600), U(4200, 9000)], [U(.08, .25), .08]) * U(.15, .5)) for _ in range(13)], (.10, thud(.5, 66, .1)), (.12, grit(.9, 30, 2100, 6800, .3) * .6)), .3, 1)
def pstorm(i): 
    x = noise(1.2); gate = (low(rng.standard_normal(len(x)), 60) > .004) * 1.0
    return hall(mix(1.4, (0, click(.04, 3400) * 2.2), (0, high(x * low(gate, 900), 700) * dec(1.2, .16) * 1.3), (.02, low(noise(1.3), 230) * bump(1.3, .12, .08, .42) * 1.8), (0, thud(.6, 50, .16) * 1.2)), .3, 1.1)
def plight(i): return hall(mix(1.6, *[(k * .075, modal(1.1, [f * (1 + .001 * i), f * 2.004, f * 3.01], [.42, .22, .12]) * .5) for k, f in enumerate([523.3, 659.3, 784, 1046.5])], (0, air(1, .28, 500, 2600, 1000, .16, .3) * .5)), .4, 1.2)
def psteel(i): return hall(mix(1.3, (0, air(.3, .1, 400, 2600, 600, .05, .07) * 1.2), (.11, thud(.6, 55, .15) * 1.6), (.11, modal(1.2, [612 + 40 * i, 1013, 1667, 2790, 4310], [.4, .32, .22, .15, .1]) * .5), (.12, grit(.8, 18, 700, 3000, .2) * .6)), .28, .9)
def pvoid(i): d = 1.5; return hall(mix(d, (0, tone(d, 260 - 20 * i, 41, 3.2) * bump(d, .4, .3, .4) * 1.2), (0, sweep(d, lambda t: 1700 * np.exp(-t * 2.2) + 130) * bump(d, .34, .22, .3)), (.42, thud(.9, 37, .24) * 1.6)), .4, 1.3)
def level(i): return hall(mix(1.5, *[(k * .07, modal(1.2, [f, f * 2, f * 2.99], [.36, .2, .1]) * .5) for k, f in enumerate([392, 587.3, 784])], (0, air(.8, .2, 500, 2300, 1100, .12, .2) * .5), (.14, thud(.4, 80, .08) * .5)), .3, 1)
def reel(i): return mix(.09, (0, modal(.08, [1750 + 170 * i, 2900], [.010, .007]) * .8), (0, click(.015, 2600) * .6), (0, air(.085, .03, 900, 1900, 1200, .02, .03) * .3))
def win(i):  # a bronze fanfare over a deep drum: D, A, D, F sharp
    def horn(f, d): t = T(d); vib = 1 + .003 * np.sin(2 * np.pi * 5.2 * t); ph = 2 * np.pi * np.cumsum(f * vib) / SR; return sum(np.sin(ph * h) * a * np.minimum(1, t / (.03 + h * .008)) for h, a in enumerate([1, .8, .6, .42, .28, .18, .1], 1)) * np.minimum(1, (d - t) / .3) * .3
    return hall(mix(3.6, (0, horn(146.8, .3)), (.26, horn(220, .3)), (.52, horn(293.7, 2.7)), (.52, horn(370, 2.7) * .8), (.52, horn(220, 2.7) * .7), (.52, horn(146.8, 2.7) * .8), (0, thud(.7, 48, .16) * 1.4), (.52, thud(1.2, 42, .3) * 1.8), (.52, modal(2.8, [1174, 1760, 2350], [.9, .6, .4]) * .16)), .4, 1.6)
def flame(i): d = 2.4; return hall(mix(d, (0, sweep(d, lambda t: 200 + 900 * np.exp(-((t - .5) / .35) ** 2)) * bump(d, .5, .28, .75) * 1.5), (0, low(noise(d), 130) * bump(d, .5, .3, .8) * 1.4), (.2, high(noise(2.1) * (rng.random(int(2.1 * SR)) > .994), 800) * dec(2.1, .8, .1) * 2.4)), .3, 1.1)
def horn(i): d = 2.2; t = T(d); f = 110 * (1 + .012 * np.exp(-t * 6)); ph = 2 * np.pi * np.cumsum(f) / SR; return hall(sum(np.sin(ph * h + U(0, 6)) * a for h, a in enumerate([1, .9, .8, .6, .45, .3, .2, .12], 1)) * bump(d, .5, .25, .8), .5, 1.8)
def march(i): return hall(mix(2.2, *[(k * .46 + U(0, .02), mix(.3, (0, thud(.2, 88, .035)), (.01, grit(.25, 9, 900, 3800, .08) * .9), (.03, modal(.2, [2400, 3650], [.03, .02]) * .1))) for k in range(4)]), .25, .8)
COUNT = dict(hammer=3, blade=3, dagger=3, pistol=3, bow=3, flask=3, orb=3, rune=3, hflesh=4, hstone=4, hshell=4, crit=3, glass=3, dshard=4, dbeast=4, dbug=4, dslime=4, dstone=4, dghost=4, dbig=3, fallbig=2, fshot=3, fgrowl=4, slam=3, roar=3, rise=2, wound=3, ward=2, step=4, fallen=0, pfire=2, pice=2, pstorm=2, plight=2, psteel=2, pvoid=2, level=0, reel=2, win=0, flame=2, horn=0, march=0)
if __name__ == '__main__':
    out, want = sys.argv[1], sys.argv[2:] or list(COUNT); os.makedirs(out, exist_ok=True)
    for name in want:
        for i in range(max(1, COUNT[name])):
            x = high(np.asarray(globals()[name](i), float), 32); x = np.tanh(x / (np.percentile(abs(x), 99.7) + 1e-9) * .9)
            deep = low(x, 170); x = np.tanh((deep * .5 + (x - deep) * 1.5 + .25 * band(np.tanh(4 * deep), 200, 900)) * 1.1)  # a phone's speaker plays nothing under 200 Hz: the weight has to be heard above it too
            env = np.sqrt(np.convolve(high(x, 220) ** 2, np.ones(2205) / 2205, 'same')); x *= min(.17 / env.max(), .89 / abs(x).max())
            end = np.nonzero(np.convolve(abs(x), np.ones(441) / 441, 'same') > .0025)[0][-1]; x = x[:end + 1]; n = min(len(x) // 5, 6000); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
            f = f'{out}/{name}{i + 1 if COUNT[name] else ""}.mp3'
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', f], input=(x * 32767).astype('<i2').tobytes(), check=True)
