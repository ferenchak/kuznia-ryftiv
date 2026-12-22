// Small synthesized sound kit (Web Audio): no files to load, works offline.
type Cue = 'tap' | 'go' | 'alert' | 'good' | 'bad' | 'loot' | 'hit' | 'hitGood' | 'epic' | 'chest' | 'coin' | 'equip' | 'tick' | 'thump' | 'lid' | 'gate';
let ctx: AudioContext | null = null;
let muted = localStorage.getItem('riftforge-muted') === '1';
export const isMuted = () => muted;
export function setMuted(m: boolean) { muted = m; try { localStorage.setItem('riftforge-muted', m ? '1' : '0'); } catch { /* ignore */ } }

function ac() { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); return ctx; }
function tone(freq: number, dur: number, type: OscillatorType, vol: number, at = 0, slide = 0) {
  const a = ac(), t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur: number, vol: number, at = 0, hp = 2000) {
  const a = ac(), t = a.currentTime + at;
  const b = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol; s.buffer = b;
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}
export function sfx(c: Cue) {
  if (muted) return;
  try {
    switch (c) {
      case 'tick': tone(1400, 0.025, 'square', 0.025); break;
      case 'thump': noise(0.09, 0.14, 0, 300); tone(90, 0.18, 'sine', 0.09, 0, -30); break;
      case 'gate': for (let i = 0; i < 4; i++) noise(0.03, 0.06, i * 0.09, 1800); noise(0.5, 0.09, 0.4, 180); tone(70, 0.6, 'sine', 0.10, 0.4, -20); tone(392, 0.5, 'triangle', 0.04, 0.55, 200); break; // the wheel's clicks, then iron leaves on stone
      case 'lid': noise(0.25, 0.1, 0, 1500); tone(262, 0.5, 'triangle', 0.06, 0.05, 260); tone(523, 0.7, 'sine', 0.05, 0.15, 260); break;
      case 'tap': tone(660, 0.06, 'triangle', 0.05); break;
      case 'go': tone(330, 0.15, 'triangle', 0.08); tone(495, 0.2, 'triangle', 0.07, 0.08); break;
      case 'alert': tone(880, 0.12, 'square', 0.04); tone(660, 0.18, 'square', 0.04, 0.14); break;
      case 'good': tone(523, 0.12, 'triangle', 0.07); tone(784, 0.22, 'triangle', 0.07, 0.1); break;
      case 'bad': tone(220, 0.3, 'sawtooth', 0.04, 0, -80); break;
      case 'loot': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.06, i * 0.07)); break;
      case 'hit': noise(0.12, 0.12, 0, 1200); tone(180, 0.12, 'square', 0.05, 0, -60); break;
      case 'hitGood': noise(0.16, 0.16, 0, 2500); tone(1320, 0.25, 'sine', 0.06); tone(1980, 0.3, 'sine', 0.03, 0.02); break;
      case 'epic': [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.06, i * 0.09)); noise(0.6, 0.04, 0.3, 4000); break;
      case 'chest': for (let i = 0; i < 6; i++) noise(0.05, 0.08, i * 0.13, 800); tone(196, 1.2, 'sine', 0.06, 0.8, 400); break;
      case 'coin': tone(988, 0.08, 'square', 0.04); tone(1319, 0.18, 'square', 0.04, 0.07); break;
      case 'equip': noise(0.08, 0.08, 0, 3000); tone(440, 0.1, 'triangle', 0.05, 0.03); break;
    }
  } catch { /* audio unavailable */ }
}
