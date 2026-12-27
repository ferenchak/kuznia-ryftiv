// Sound engine. Cues (cues.ts) → effects bus, music.ts → music bus; both → one limiter. Nothing plays or downloads
// before the player's first touch. Mute silences everything; music and effects have a slider each.
import { CUES, FIGHT, MENU, PLACE, type Cue } from './cues';
import { TRIM } from './trims104';
export type { Cue } from './cues';
const V = 3; // bump when a recording changes: the server lets browsers keep it for a year
type Bus = 'music' | 'effects';
interface Desk { ctx: AudioContext; music: GainNode; duck: GainNode; effects: GainNode }
let desk: Desk | null = null;
const store = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private mode */ } return null; };
let muted = store('riftforge-muted') === '1';
const level: Record<Bus, number> = { music: num('riftforge-music', 0.7), effects: num('riftforge-effects', 0.85) };
function num(k: string, d: number) { const s = store(k), v = s === null ? NaN : +s; return v >= 0 && v <= 1 ? v : d; }
/** The ear hears loudness by its square, so half a slider is a quarter of the gain. */
const gainOf = (b: Bus) => muted ? 0 : level[b] ** 2 * (b === 'music' ? 1.6 : 1.4);

export function audio(): Desk {
  if (!desk) {
    const ctx = new AudioContext(), lim = ctx.createDynamicsCompressor(), music = ctx.createGain(), duck = ctx.createGain(), effects = ctx.createGain();
    lim.threshold.value = -9; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.18; lim.connect(ctx.destination);
    music.gain.value = gainOf('music'); effects.gain.value = gainOf('effects'); duck.connect(music).connect(lim); effects.connect(lim);
    desk = { ctx, music, duck, effects };
  }
  if (desk.ctx.state !== 'running' && !document.hidden) void desk.ctx.resume().catch(() => { /* asks for a touch first */ });
  return desk;
}

const buf = new Map<string, Promise<AudioBuffer | null>>(), last = new Map<Cue, number>(), take = new Map<Cue, number>();
/** A recording, fetched once. Null when it could not be had. */
export function load(name: string) {
  let p = buf.get(name);
  if (!p) {
    p = fetch(`/audio/sfx/${name}.mp3?v=${V}`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(b => audio().ctx.decodeAudioData(b)).catch(() => { setTimeout(() => buf.delete(name), 10000); return null; });
    buf.set(name, p);
  }
  return p;
}
const loadSet = (set: object) => { if (!muted && awake) for (const c of Object.keys(set) as Cue[]) CUES[c].f.forEach(load); };
/** The fight's recordings, asked for when a run is being set up. */
export const loadFight = () => loadSet(FIGHT);
let awake = false;
/** v105: what the first presses need; the other menu sounds wait until the first scene has had the line to itself. */
const FIRST: Cue[] = ['tap', 'go', 'good', 'bad', 'coin'];
const first: (() => void)[] = [];
/** Runs f now, or at the first touch or key. */
export const whenAwake = (f: () => void) => { if (awake) f(); else first.push(f); };
const wake = () => { if (awake) return; awake = true; try { audio(); FIRST.forEach(c => CUES[c].f.forEach(load)); setTimeout(() => { loadSet(MENU); loadSet(PLACE); }, 4000); first.splice(0).forEach(f => f()); } catch { /* audio unavailable */ } };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { once: true, capture: true });
// A phone may put the sound to sleep behind a call or another app: the next touch wakes it.
for (const e of ['touchend', 'click']) addEventListener(e, () => { if (awake && desk && desk.ctx.state !== 'running' && !muted) audio(); }, { capture: true, passive: true });

export const isMuted = () => muted, volumeOf = (b: Bus) => level[b];
const watchers = new Set<() => void>();
/** Called after mute or a slider changes. */
export const onSound = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f); }; };
function settle() { if (desk) for (const b of ['music', 'effects'] as const) desk[b].gain.setTargetAtTime(gainOf(b), desk.ctx.currentTime, 0.05); watchers.forEach(f => f()); }
export function setMuted(m: boolean) {
  muted = m; store('riftforge-muted', m ? '1' : '0');
  if (!m) { try { audio(); loadSet(MENU); loadSet(PLACE); } catch { /* audio unavailable */ } }
  settle();
}
export function setVolume(b: Bus, v: number) { level[b] = Math.max(0, Math.min(1, v)); store(`riftforge-${b}`, level[b].toFixed(2)); if (muted && level[b] > 0) setMuted(false); else settle(); }

let holds = 0;
/** The music steps back by k (0..1) under a loud moment and returns over `len` seconds. */
function dip(k: number, len = 0.9) { if (!desk || holds) return; const g = desk.duck.gain, t = desk.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1 - 0.75 * k, t, 0.03); g.setTargetAtTime(1, t + 0.25 + len * k, 0.5); }
/** The music stays low while someone speaks. Returns what lets it back. */
export function duckMusic(to = 0.25) { let on = true; holds++; const go = () => { if (!desk) return; const g = desk.duck.gain, t = desk.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(holds ? to : 1, t, 0.3); }; go(); return () => { if (!on) return; on = false; holds--; go(); }; }

/** What sounds now. The hall holds this many at once; a newcomer takes the place of the least important one. */
const FULL = 16, live: { c: Cue; rank: number; at: number; s: AudioBufferSourceNode; g: GainNode }[] = [];
const cut = (i: number, t: number) => { const [q] = live.splice(i, 1); q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, 0.015); q.s.stop(t + 0.08); };
/** Stops what is left of a cue: the player has gone past it. */
export const hushCue = (c: Cue) => { if (desk) for (let i = live.length - 1; i >= 0; i--) if (live[i].c === c) cut(i, desk.ctx.currentTime); };
/** pan: -1 left .. 1 right; k: a share of the cue's loudness; rate: pitch, for big and small bodies. */
let asked69 = -1, tone = 1, body = 1;
/** v104: the button under the finger gives its plain click a pitch of its own (answer69.ts): one family, five voices. */
export const setTone = (rate: number, k = 1) => { tone = rate; body = k; };
/** When a sound was last asked for (performance.now), played or not: answer69.ts gives a voice to the buttons that have none. */
export const heardAt = () => asked69;
export function sfx(c: Cue, o?: { pan?: number; k?: number; rate?: number; after?: number }) {
  asked69 = performance.now(); if (muted || !awake || document.hidden) return;
  try {
    const { ctx: a, effects } = audio(), v: { f: string[]; vol: number; rate?: number; vary?: number; gap?: number; max?: number; rank?: number; duck?: number } = CUES[c], asked = a.currentTime, clock = performance.now();
    if (asked - (last.get(c) ?? -9) < (v.gap ?? 0)) return;
    last.set(c, asked); (globalThis as { __heard?: string[] }).__heard?.push(c); // tests ask for this list
    let i = Math.floor(Math.random() * v.f.length); if (v.f.length > 1 && i === take.get(c)) i = (i + 1) % v.f.length;
    take.set(c, i); const plain = c === 'tap' && !o, pitch = plain ? tone : o?.rate ?? 1, share = plain ? body : o?.k ?? 1; // read now: by the time a file has come, another button may be under the finger
    void load(v.f[i]).then(b => {
      if (!b || muted || performance.now() - clock > 350 || a.state !== 'running') return; // too late, or the phone has put the sound to sleep: nothing piles up
      const t = a.currentTime, rank = v.rank ?? 6;
      if (v.max) { const own = live.filter(q => q.c === c); if (own.length >= v.max) cut(live.indexOf(own[0]), t); }
      if (live.length >= FULL) { let w = 0; for (let j = 1; j < live.length; j++) if (live[j].rank < live[w].rank) w = j; if (live[w].rank > rank) return; cut(w, t); }
      const s = a.createBufferSource(), g = a.createGain(), at = t + (o?.after ?? 0);
      s.buffer = b; s.playbackRate.value = (v.rate ?? 1) * pitch * (1 + (Math.random() * 2 - 1) * (v.vary ?? 0)); g.gain.value = v.vol * share * (TRIM[v.f[i]] ?? 1) * (v.vary ? 0.88 + Math.random() * 0.24 : 1);
      s.connect(g); if (o?.pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, o.pan)); g.connect(p).connect(effects); } else g.connect(effects);
      const q = { c, rank, at: t, s, g }; live.push(q); s.onended = () => { const j = live.indexOf(q); if (j >= 0) live.splice(j, 1); g.disconnect(); };
      s.start(at); if (v.duck) dip(v.duck, Math.max(0.9, b.duration * 0.6)); // the music waits for most of a long cue, so a victory is heard whole
    });
  } catch { /* audio unavailable */ }
}
/** Tests ask for this: how far the music is let through now, and whether the engine has been made at all. */
if ('__heard' in globalThis) (globalThis as { __mix?: unknown }).__mix = () => ({ made: !!desk, duck: desk?.duck.gain.value ?? 1, state: desk?.ctx.state });
