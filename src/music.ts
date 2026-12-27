// The music. One tune at a time, streamed, with a long cross-fade between tunes and over its own seam, so it never stops
// and starts. It waits for the first touch, follows the mute button and the music slider, and sleeps with the page.
import { audio, isMuted, onSound, volumeOf, whenAwake } from './sound';
export type Tune = 'town' | 'temple' | 'raids' | 'run' | 'deep' | 'guardian' | 'duel' | 'arena';
const V = 2;
/** The recordings. end: the second at which the next pass comes in; the file goes on for `seam` seconds more, so the two
 *  overlap. back: where in the file a tune with one recording goes back to (its opening is heard once). Found and cut by
 *  art-src/music58/loop.py: the bars on both sides match in beat and harmony. All files stand at one loudness. */
const FILES: Record<string, { end: number; seam: number; back?: number }> = {
  town: { end: 81.6, seam: 5 },
  town2: { end: 78.6, seam: 6 },
  run: { end: 85.71, seam: 4.28 },
  run2: { end: 85.71, seam: 4.28 },
  guardian: { end: 72.69, seam: 3.63 },
  guardian2: { end: 72.69, seam: 3.63 },
  deep: { end: 64.78, seam: 5, back: 19.78 },
  temple: { end: 54.19, seam: 8.4, back: 12.25 },
  raids: { end: 59.93, seam: 5.45, back: 16.29 },
  duel: { end: 52.21, seam: 3.43, back: 0.78 },
};
/** Two recordings take turns; a fight begins with either of them. vol: how far back a place's tune sits. */
const TUNES: Record<Tune, { f: string[]; vol: number }> = {
  town: { f: ['town', 'town2'], vol: 0.5 }, temple: { f: ['temple'], vol: 0.5 }, raids: { f: ['raids'], vol: 0.48 },
  run: { f: ['run', 'run2'], vol: 0.42 }, deep: { f: ['deep'], vol: 0.45 }, guardian: { f: ['guardian', 'guardian2'], vol: 0.5 }, duel: { f: ['duel'], vol: 0.46 },
  arena: { f: ['duel'], vol: 0.4 }, // v104: the arena's page hears the ring's own drums from outside the gate; when a fight begins they go on, and the gate opens
};
/** What a tune lets through, in hertz, where it is not all of it. */
const LOW: Partial<Record<Tune, number>> = { arena: 1500 };
interface Deck { el: HTMLAudioElement; g: GainNode; /** its own door: a tune that leaves stays as it was heard */ low: BiquadFilterNode; f: string; live: boolean; stamp: number; /** heard since it was taken */ begun?: boolean; going?: boolean; /** the phone lets it play without a tap */ open?: boolean }
const decks: Deck[] = [], OPEN = 20000;
let want: Tune | null = null, now: { tune: Tune; deck: Deck } | null = null, muffle: BiquadFilterNode | null = null, soft = OPEN, timer = 0;
const kept = new Map<string, number>(); // where each recording was left, so the Town's theme goes on instead of starting over
const turn = new Map<Tune, string>(); // which recording a tune was on

/** Three players, made and touched once inside the player's own tap: a phone lets only those play later without one. */
function pool() {
  if (decks.length) return; const { ctx, duck } = audio();
  muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = soft; muffle.Q.value = 0.4; muffle.connect(duck);
  for (let i = 0; i < 3; i++) { const el = new Audio(), g = ctx.createGain(), low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = OPEN; low.Q.value = 0.4; el.preload = 'auto'; g.gain.value = 0; ctx.createMediaElementSource(el).connect(low).connect(g).connect(muffle); decks.push({ el, g, low, f: '', live: false, stamp: 0 }); }
}
// 44 bytes of silence: enough for a phone to count the player as started by a tap
const HUSH = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAAA';
const TOUCH = ['touchend', 'click', 'keydown'];
let unlocked = false;
/** A touch that ends a scroll does not count as a tap for a phone, so this goes on asking until every player has been let in. */
function unlock() {
  try { pool(); for (const d of decks) if (!d.open) { if (!d.f) d.el.src = HUSH; void d.el.play().then(() => { d.open = true; if (!d.live) d.el.pause(); if (decks.every(q => q.open)) for (const e of TOUCH) removeEventListener(e, unlock, true); }).catch(() => { /* not a tap yet */ }); } } catch { /* audio unavailable */ }
  if (!unlocked) { unlocked = true; check(); }
}
for (const e of TOUCH) addEventListener(e, unlock, { capture: true, passive: true });
/** An idle player that already holds the file, else an idle one, else one still loading, else one that is leaving. */
const loud = (d: Deck) => !d.begun ? 0 : d.going ? 1 : 2;
function deck(f: string): Deck {
  pool(); const idle = decks.filter(q => !q.live), d = idle.find(q => q.f === f) ?? idle[0] ?? decks.filter(q => q !== now?.deck).sort((a, b) => loud(a) - loud(b) || a.stamp - b.stamp)[0];
  d.stamp = ++stamps; d.live = true; d.going = d.begun = false; d.g.gain.cancelScheduledValues(0); d.g.gain.value = 0; d.el.pause(); hold(d, f); return d;
}
function hold(d: Deck, f: string) { if (d.f !== f) { d.f = f; d.el.src = `/audio/music/${f}.mp3?v=${V}`; } }
/** Asks for the next pass ahead of time, so a slow line leaves no hole between two recordings. */
function ready(f: string) { const idle = decks.filter(q => !q.live); if (idle.length && !idle.some(q => q.f === f)) hold(idle[0], f); }
let stamps = 0;
function fade(d: Deck, to: number, sec: number) { const { ctx } = audio(), t = ctx.currentTime, p = d.g.gain; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.setTargetAtTime(to, t, sec / 3); }
function leave(d: Deck, sec: number) { if (!d.live || d.going) return; d.going = true; if (d.begun) kept.set(d.f, d.el.currentTime); fade(d, 0, sec); const mine = d.stamp; setTimeout(() => { if (d.stamp !== mine) return; d.el.pause(); d.live = false; }, sec * 1000 + 200); }
/** Every player but this one fades: a tune asked for and dropped before it loaded must not leave the one before it playing. */
const hush = (but: Deck | null, sec: number) => decks.forEach(q => { if (q !== but) leave(q, sec); });
/** from: where in the tune to begin, asked for once the file is ready, so a slow line does not put it off the beat. */
function start(tune: Tune, f: string, from: () => number, sec: number) {
  const d = deck(f), mine = d.stamp; d.low.frequency.cancelScheduledValues(0); d.low.frequency.value = LOW[tune] ?? OPEN; now = { tune, deck: d }; turn.set(tune, f);
  const lost = () => { d.live = false; if (now?.deck === d) now = null; };
  const go = () => { if (d.stamp !== mine || now?.deck !== d) return; try { d.el.currentTime = from(); } catch { /* not seekable yet */ }
    d.el.play().then(() => { if (d.stamp !== mine) return; d.begun = true; if (now?.deck === d) fade(d, TUNES[now.tune].vol, sec); }).catch(() => { if (d.stamp === mine) lost(); }); hush(d, sec); };
  if (d.el.readyState > 0) go(); else { d.el.addEventListener('loadedmetadata', go, { once: true }); d.el.addEventListener('error', () => { if (d.stamp !== mine) return; d.f = ''; lost(); hush(null, sec); }, { once: true }); d.el.load(); }
}
/** Silence: muted, slider at nothing, nobody looking, or no tune asked for. */
const quiet = () => isMuted() || volumeOf('music') === 0 || document.hidden || !want;
let failed = 0;
function check() {
  if (!unlocked) return;
  if (quiet()) { now = null; hush(null, 0.4); return; }
  if (now?.tune === want) { // near its end the next pass comes in over the last seconds
    const { el, f } = now.deck, T = FILES[f], all = TUNES[now.tune].f, next = all[(all.indexOf(f) + 1) % all.length], back = FILES[next].back ?? 0;
    if (el.currentTime > T.end + 0.1) { start(now.tune, next, () => Math.max(0, back + el.currentTime - T.end), T.seam * 0.6); kept.delete(f); }
    else { if (el.currentTime > T.end - 15) ready(next); if (el.paused && el.readyState > 2) void el.play().catch(() => { /* asks for a touch first */ }); }
    return;
  }
  if (performance.now() < failed) return;
  const still = decks.find(d => d.live && d.begun && !d.going && TUNES[want!].f.includes(d.f) && d.el.currentTime < FILES[d.f].end); // asked for again before the other tune came in
  if (still) { now = { tune: want!, deck: still }; { const q = still.low.frequency, t = audio().ctx.currentTime; q.cancelScheduledValues(t); q.setTargetAtTime(LOW[want!] ?? OPEN, t, 0.25); } hush(still, 1); fade(still, TUNES[want!].vol, 1); return; }
  failed = performance.now() + 1500; const calm = want === 'town' || want === 'temple' || want === 'raids' || want === 'arena';
  const all = TUNES[want!].f, f = calm ? turn.get(want!) ?? all[0] : all[Math.floor(Math.random() * all.length)], left = calm ? kept.get(f) ?? 0 : 0, at = left < FILES[f].end ? left : FILES[f].back ?? 0; start(want!, f, () => at, want === 'guardian' || want === 'duel' ? 0.8 : 2.4);
}
/** The tune for the place the player is in now. */
export function play(t: Tune | null) { if (want === t) return; want = t; failed = 0; whenAwake(() => { check(); timer ||= window.setInterval(check, 400); }); }
/** Under a menu the fight's music sounds as if from behind a door. */
export function muffled(on: boolean) { const to = on ? 520 : OPEN; if (to === soft) return; const shut = to < soft; soft = to; if (!muffle) return; const { ctx } = audio(); muffle.frequency.cancelScheduledValues(ctx.currentTime); muffle.frequency.setTargetAtTime(to, ctx.currentTime, shut ? 0.12 : 0.25); }
onSound(() => { if (timer) check(); }); document.addEventListener('visibilitychange', () => { if (timer) check(); });
const playing = () => ({ want, now: now?.tune ?? null, at: now?.deck.el.currentTime ?? 0, decks: decks.map(d => [d.f, d.live, +d.g.gain.value.toFixed(3)]), low: Math.round(now?.deck.low.frequency.value ?? OPEN) });
/** Tests ask for this. */
if ('__heard' in globalThis) Object.assign(globalThis, { __tune: playing, __skip: (s: number) => { if (now) now.deck.el.currentTime = s; } });
