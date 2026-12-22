// Sound cues. Every cue is a recorded effect made for this game (ElevenLabs, prompts in art-src/sfx/prompts.md),
// kept as short mono mp3 files in public/audio/sfx. Files load after the first touch, so nothing plays or
// downloads before the player acts; a cue whose file is not here yet is skipped if it would come too late.
export type Cue = 'land' | 'build' | 'done' | 'drop' | 'bolt' | 'dial' | 'reveal' | 'legend' | 'item' | 'tap' | 'go' | 'alert' | 'good' | 'bad' | 'loot' | 'hit' | 'hitGood' | 'epic' | 'coin' | 'equip' | 'tick' | 'thump' | 'lid' | 'gate';
interface Voice { f: string[]; vol: number; rate?: number; vary?: number; gap?: number }
const V = 1;
/** f: takes picked at random, vol: linear gain, vary: random pitch spread, gap: least seconds between two plays. */
const CUES: Record<Cue, Voice> = {
  tap: { f: ['tap1', 'tap2'], vol: 0.34, vary: 0.06, gap: 0.04 },
  tick: { f: ['tap1', 'tap2'], vol: 0.3, rate: 1.7, vary: 0.05, gap: 0.03 },
  coin: { f: ['coin1', 'coin2'], vol: 0.42, vary: 0.08, gap: 0.06 },
  equip: { f: ['equip1', 'equip2'], vol: 0.5, vary: 0.05 },
  item: { f: ['item1', 'item2'], vol: 0.45, vary: 0.1, gap: 0.05 },
  loot: { f: ['loot'], vol: 0.55 },
  good: { f: ['good'], vol: 0.45, gap: 0.15 },
  bad: { f: ['bad'], vol: 0.5 },
  epic: { f: ['reveal'], vol: 0.5 },
  go: { f: ['go'], vol: 0.5 },
  alert: { f: ['alert'], vol: 0.5 },
  hit: { f: ['hit1', 'hit2'], vol: 0.6, vary: 0.05 },
  hitGood: { f: ['hitgood1', 'hitgood2'], vol: 0.6, vary: 0.03 },
  gate: { f: ['gate'], vol: 0.6 },
  drop: { f: ['drop'], vol: 0.85 },
  thump: { f: ['drop'], vol: 0.45, rate: 1.25 },
  bolt: { f: ['bolt1', 'bolt2', 'bolt3'], vol: 0.65 },
  dial: { f: ['dial'], vol: 0.32 },
  lid: { f: ['lid'], vol: 0.7 },
  reveal: { f: ['reveal'], vol: 0.65 },
  legend: { f: ['legend'], vol: 0.8 },
  build: { f: ['build'], vol: 0.6 },
  done: { f: ['done'], vol: 0.65 },
  land: { f: ['land'], vol: 0.8 },
};

let ctx: AudioContext | null = null, out: AudioNode | null = null;
let muted = localStorage.getItem('riftforge-muted') === '1';
const buf = new Map<string, Promise<AudioBuffer | null>>(), last = new Map<Cue, number>(), take = new Map<Cue, number>();

function ac() {
  if (!ctx) { ctx = new AudioContext(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 6; c.connect(ctx.destination); out = c; }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
function load(name: string) {
  let p = buf.get(name);
  if (!p) {
    p = fetch(`/audio/sfx/${name}.mp3?v=${V}`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(b => ac().decodeAudioData(b)).catch(() => { setTimeout(() => buf.delete(name), 10000); return null; });
    buf.set(name, p);
  }
  return p;
}
const loadAll = () => { if (!muted) for (const c of Object.values(CUES)) c.f.forEach(load); };
let awake = false; // nothing plays, queues or downloads before the first touch or key
const wake = () => { if (awake) return; awake = true; try { ac(); loadAll(); } catch { /* audio unavailable */ } };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { once: true, capture: true });

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m; try { localStorage.setItem('riftforge-muted', m ? '1' : '0'); } catch { /* ignore */ }
  if (!m) { try { ac(); loadAll(); } catch { /* audio unavailable */ } }
}

export function sfx(c: Cue) {
  if (muted || !awake) return;
  try {
    const a = ac(), v = CUES[c], asked = a.currentTime;
    if (asked - (last.get(c) ?? -9) < (v.gap ?? 0)) return;
    last.set(c, asked);
    let i = Math.floor(Math.random() * v.f.length); if (v.f.length > 1 && i === take.get(c)) i = (i + 1) % v.f.length; // never the same take twice running
    take.set(c, i);
    void load(v.f[i]).then(b => {
      if (!b || muted || a.currentTime - asked > 0.35) return;
      const s = a.createBufferSource(), g = a.createGain();
      s.buffer = b; s.playbackRate.value = (v.rate ?? 1) * (1 + (Math.random() * 2 - 1) * (v.vary ?? 0)); g.gain.value = v.vol;
      s.connect(g).connect(out!); s.start();
    });
  } catch { /* audio unavailable */ }
}
