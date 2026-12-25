// The air of a place: a quiet recorded bed under the music (the Town's street, the Forge, the Temple, the caves). It sits on
// the effects bus, so the Effects slider and mute rule it, and it is silent while nobody looks at the page.
import { audio, isMuted, load, onSound, volumeOf, whenAwake } from './sound';
export type Air = 'town' | 'forge' | 'temple' | 'cave';
const VOL: Record<Air, number> = { town: 0.17, forge: 0.2, temple: 0.17, cave: 0.2 };
/** Each file holds its loop and then its own first second again, so the loop's ends never fall on the file's ends. */
const FROM = 0.5, LOOP = 16;
let want: Air | null = null, now: { a: Air; s: AudioBufferSourceNode; g: GainNode } | null = null, asked = 0;
function leave() { if (!now) return; const { s, g } = now, t = audio().ctx.currentTime; now = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.35); s.stop(t + 2); s.onended = () => g.disconnect(); }
function settle() {
  const a = isMuted() || volumeOf('effects') === 0 || document.hidden ? null : want, mine = ++asked; if (now?.a === a) return;
  if (!a) { leave(); return; }
  void load(`air-${a}`).then(b => {
    if (mine !== asked) return; leave(); if (!b) { setTimeout(() => { if (mine === asked) settle(); }, 11000); return; }
    const { ctx, effects } = audio(), s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = FROM; s.loopEnd = FROM + LOOP;
    g.gain.value = 0; g.gain.setTargetAtTime(VOL[a], ctx.currentTime, 0.9); s.connect(g).connect(effects); s.start(0, FROM + Math.random() * LOOP); now = { a, s, g };
  });
}
export function air(a: Air | null) { if (want === a) return; want = a; whenAwake(settle); }
onSound(() => { if (want) whenAwake(settle); }); document.addEventListener('visibilitychange', () => { if (want) whenAwake(settle); });
/** Tests ask for this. */
if ('__heard' in globalThis) (globalThis as { __air?: unknown }).__air = () => now?.a ?? null;
