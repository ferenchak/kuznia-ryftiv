// The air of a place: a quiet recorded bed under the music (the Town's street, the Forge, the Temple, the caves). It sits on
// the effects bus, so the Effects slider and mute rule it, and it is silent while nobody looks at the page.
import { audio, isMuted, load, onSound, volumeOf, whenAwake } from './sound';
export type Air = 'town' | 'forge' | 'temple' | 'cave' | 'market' | 'arena' | 'barracks' | 'stars' | 'clan';
/** v104: every hall has its own air. Four beds were recorded; the other halls hear one of them through a wall (low), up close
 *  (high), slower or quicker. vol evens out what the wall takes: all nine stand within a few LU of each other. */
const AIR: Record<Air, { f: string; vol: number; rate?: number; low?: number; high?: number }> = {
  town: { f: 'town', vol: 0.17 }, forge: { f: 'forge', vol: 0.2 }, temple: { f: 'temple', vol: 0.17 }, cave: { f: 'cave', vol: 0.2 },
  market: { f: 'town', vol: 0.21, rate: 1.08, high: 350 }, arena: { f: 'town', vol: 0.24, rate: 0.78, low: 800 }, barracks: { f: 'forge', vol: 0.24, rate: 0.82, low: 700 }, stars: { f: 'temple', vol: 0.18, rate: 0.62, low: 1200 }, clan: { f: 'town', vol: 0.18, rate: 0.92, low: 2200 },
};
/** Each file holds its loop and then its own first second again, so the loop's ends never fall on the file's ends. */
const FROM = 0.5, LOOP = 16;
let want: Air | null = null, now: { a: Air; s: AudioBufferSourceNode; g: GainNode } | null = null, asked = 0;
function leave() { if (!now) return; const { s, g } = now, t = audio().ctx.currentTime; now = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.35); s.stop(t + 2); s.onended = () => g.disconnect(); }
function settle() {
  const a = isMuted() || volumeOf('effects') === 0 || document.hidden ? null : want, mine = ++asked; if (now?.a === a) return;
  if (!a) { leave(); return; }
  void load(`air-${AIR[a].f}`).then(b => {
    if (mine !== asked) return; leave(); if (!b) { setTimeout(() => { if (mine === asked) settle(); }, 11000); return; }
    const { ctx, effects } = audio(), A = AIR[a], s = ctx.createBufferSource(), g = ctx.createGain(); s.playbackRate.value = A.rate ?? 1; s.buffer = b; s.loop = true; s.loopStart = FROM; s.loopEnd = FROM + LOOP;
    g.gain.value = 0; g.gain.setTargetAtTime(A.vol, ctx.currentTime, 0.9);
    if (A.low || A.high) { const w = ctx.createBiquadFilter(); w.type = A.low ? 'lowpass' : 'highpass'; w.frequency.value = A.low ?? A.high!; w.Q.value = 0.5; s.connect(w).connect(g).connect(effects); } else s.connect(g).connect(effects);
    s.start(0, FROM + Math.random() * LOOP); now = { a, s, g };
  });
}
export function air(a: Air | null) { if (want === a) return; want = a; whenAwake(settle); }
onSound(() => { if (want) whenAwake(settle); }); document.addEventListener('visibilitychange', () => { if (want) whenAwake(settle); });
/** Tests ask for this. */
if ('__heard' in globalThis) (globalThis as { __air?: unknown }).__air = () => now?.a ?? null;
