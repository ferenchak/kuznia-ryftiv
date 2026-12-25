// The music. One tune at a time, streamed, with a long cross-fade between tunes and over its own seam, so it never stops
// and starts. It waits for the first touch, follows the mute button and the music slider, and sleeps with the page.
import { audio, isMuted, onSound, volumeOf, whenAwake } from './sound';
export type Tune = 'town' | 'temple' | 'raids' | 'run' | 'deep' | 'guardian' | 'duel';
const V = 1;
/** loop: seconds of one pass; seam: the file goes on with its own first bars for this long, so the next pass comes in on the
 *  beat (both from art-src/music58/score.py). All files stand at one loudness; vol sets how far back a place's tune sits. */
const TUNES: Record<Tune, { f: string; vol: number; loop: number; seam: number }> = {
  town: { f: 'town', vol: 0.5, loop: 88.42, seam: 6.32 }, temple: { f: 'temple', vol: 0.52, loop: 74.48, seam: 8.28 }, raids: { f: 'raids', vol: 0.48, loop: 76.36, seam: 5.45 },
  run: { f: 'run', vol: 0.42, loop: 77.14, seam: 4.29 }, deep: { f: 'deep', vol: 0.45, loop: 70, seam: 5 }, guardian: { f: 'guardian', vol: 0.5, loop: 72.73, seam: 3.64 }, duel: { f: 'guardian', vol: 0.46, loop: 72.73, seam: 3.64 },
};
interface Deck { el: HTMLAudioElement; g: GainNode; f: string; live: boolean; stamp: number; going?: boolean }
const decks: Deck[] = [];
let want: Tune | null = null, now: { tune: Tune; deck: Deck } | null = null, muffle: BiquadFilterNode | null = null, soft = false, timer = 0;
const kept = new Map<string, number>(); // where each tune was left, so the Town's theme goes on instead of starting over

/** Three players, made and touched once inside the player's own tap: a phone lets only those play later without one. */
function pool() {
  if (decks.length) return; const { ctx, duck } = audio();
  muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = soft ? 520 : 20000; muffle.Q.value = 0.4; muffle.connect(duck);
  for (let i = 0; i < 3; i++) { const el = new Audio(), g = ctx.createGain(); el.preload = 'auto'; g.gain.value = 0; ctx.createMediaElementSource(el).connect(g).connect(muffle); decks.push({ el, g, f: '', live: false, stamp: 0 }); }
}
// 44 bytes of silence: enough for a phone to count the player as started by a tap
const HUSH = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAAA';
let unlocked = false;
function unlock() { if (unlocked) return; unlocked = true; for (const e of ['touchend', 'click', 'keydown']) removeEventListener(e, unlock, true);
  try { pool(); for (const d of decks) if (!d.live && !d.f) { d.el.src = HUSH; void d.el.play().then(() => { if (!d.live) d.el.pause(); }).catch(() => { /* this phone will ask again at the next tune */ }); } } catch { /* audio unavailable */ } check(); }
for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, unlock, { capture: true, passive: true });
/** An idle player that already holds the file, else an idle one, else the one that began to leave first. */
function deck(f: string): Deck {
  pool(); const idle = decks.filter(q => !q.live), d = idle.find(q => q.f === f) ?? idle[0] ?? decks.filter(q => q !== now?.deck).sort((a, b) => a.stamp - b.stamp)[0];
  d.stamp = ++stamps; d.live = true; d.going = false; d.g.gain.cancelScheduledValues(0); d.g.gain.value = 0; d.el.pause();
  if (d.f !== f) { d.f = f; d.el.src = `/audio/music/${f}.mp3?v=${V}`; } return d;
}
let stamps = 0;
function fade(d: Deck, to: number, sec: number) { const { ctx } = audio(), t = ctx.currentTime, p = d.g.gain; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.setTargetAtTime(to, t, sec / 3); }
function leave(d: Deck, sec: number) { if (!d.live || d.going) return; d.going = true; kept.set(d.f, d.el.currentTime); fade(d, 0, sec); const mine = d.stamp; setTimeout(() => { if (d.stamp !== mine) return; d.el.pause(); d.live = false; }, sec * 1000 + 200); }
/** Every player but this one fades: a tune asked for and dropped before it loaded must not leave the one before it playing. */
const hush = (but: Deck | null, sec: number) => decks.forEach(q => { if (q !== but) leave(q, sec); });
/** from: where in the tune to begin, asked for once the file is ready, so a slow line does not put it off the beat. */
function start(tune: Tune, from: () => number, sec: number) {
  const T = TUNES[tune], d = deck(T.f), mine = d.stamp; now = { tune, deck: d };
  const lost = () => { d.live = false; if (now?.deck === d) now = null; };
  const go = () => { if (d.stamp !== mine || now?.deck !== d) return; try { d.el.currentTime = from(); } catch { /* not seekable yet */ }
    d.el.play().then(() => { if (d.stamp !== mine) return; if (now?.deck === d) fade(d, TUNES[now.tune].vol, sec); }).catch(() => { if (d.stamp === mine) lost(); }); hush(d, sec); };
  if (d.el.readyState > 0) go(); else { d.el.addEventListener('loadedmetadata', go, { once: true }); d.el.addEventListener('error', () => { if (d.stamp !== mine) return; d.f = ''; lost(); hush(null, sec); }, { once: true }); d.el.load(); }
}
/** Silence: muted, slider at nothing, nobody looking, or no tune asked for. */
const quiet = () => isMuted() || volumeOf('music') === 0 || document.hidden || !want;
let failed = 0;
function check() {
  if (!unlocked) return;
  if (quiet()) { now = null; hush(null, 0.4); return; }
  if (now?.tune === want) { // near its end the next pass comes in over the last seconds
    const { el, f } = now.deck, T = TUNES[now.tune]; if (el.currentTime > T.loop + 0.1) { start(now.tune, () => Math.max(0, el.currentTime - T.loop), T.seam * 0.6); kept.delete(f); }
    else if (el.paused && el.readyState > 2) void el.play().catch(() => { /* asks for a touch first */ });
    return;
  }
  if (performance.now() < failed) return;
  if (now && TUNES[now.tune].f === TUNES[want!].f) { now.tune = want!; fade(now.deck, TUNES[want!].vol, 1); return; }
  failed = performance.now() + 1500; const calm = want === 'town' || want === 'temple' || want === 'raids';
  const at = calm ? (kept.get(TUNES[want!].f) ?? 0) % TUNES[want!].loop : 0; start(want!, () => at, want === 'guardian' || want === 'duel' ? 0.8 : 2.4);
}
/** The tune for the place the player is in now. */
export function play(t: Tune | null) { if (want === t) return; want = t; failed = 0; whenAwake(() => { check(); timer ||= window.setInterval(check, 400); }); }
/** Under a menu the fight's music sounds as if from behind a door. */
export function muffled(on: boolean) { if (on === soft) return; soft = on; if (!muffle) return; const { ctx } = audio(); muffle.frequency.cancelScheduledValues(ctx.currentTime); muffle.frequency.setTargetAtTime(on ? 520 : 20000, ctx.currentTime, on ? 0.12 : 0.25); }
onSound(() => { if (timer) check(); }); document.addEventListener('visibilitychange', () => { if (timer) check(); });
const playing = () => ({ want, now: now?.tune ?? null, at: now?.deck.el.currentTime ?? 0, decks: decks.map(d => [d.f, d.live, +d.g.gain.value.toFixed(3)]) });
/** Tests ask for this. */
if ('__heard' in globalThis) (globalThis as { __tune?: unknown }).__tune = playing;
