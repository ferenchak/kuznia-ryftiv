// The story player (v36, still pictures since v38): one picture for every paragraph, the narrator, and the text writing
// itself word by word with his voice.
// The clock is the recording. With the sound off it still runs (muted), and if the file cannot play at all, the page's own clock does.
// Nothing is heard before the player presses a button. With reduced motion the pictures change at once and each paragraph is there whole.
import { VOICE } from './storyvoice';
import { tr } from './lang/lang';
import { duckMusic, isMuted, setMuted } from './sound';

export interface StoryPart { id: string; title: string; text: string[] }
interface Opt {
  /** The opening tale: waits for one press, then runs its parts one after another. */
  tale?: boolean; /** The tap that opened it already asked for the story: play at once. */ begin?: boolean; /** Said when the last open chapter ends: how the next one opens. */ after?: string; first?: number; endLabel?: string; svg(d: string, s?: number): string;
  /** A chapter begins (it counts as read). */
  onPart?(id: string): void; /** The chapter was heard to its end, or nearly. */ onHeard?(id: string): void; onClose(): void;
}
const I = {
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', next: '<path d="M9 5l7 7-7 7"/>',
  on: '<path d="M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 010 8"/>', off: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/>', again: '<path d="M5 12a7 7 0 107-7H7M10 2L7 5l3 3"/>',
};
const TAIL = 1.3; // seconds the last picture holds after the last word
/** v60: a chapter without a recording is read, not heard. */
export const isRead = (id: string) => !VOICE[id];
export const storyLength = (id: string) => { const s = Math.round((VOICE[id]?.d ?? 0) / 100); return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} seconds`; };
/** Chapters whose first picture repeats another chapter's are shown on the Story page by a later one. */
const COVER: Record<string, number> = { bottom: 1 };
/** A chapter that borrows its pictures from others. */
const FROM: Record<string, string[]> = { charge: ['edge-0', 'ground-0', 'night-2'] };
const picOf = (id: string, i: number) => FROM[id]?.[i] ?? `${id}-${i}`;
export const storyPoster = (id: string, big = false) => `/img/v38/story/${picOf(id, COVER[id] ?? (FROM[id] ? 1 : 0))}-${big ? 'w' : 's'}.webp?v=4`;
/** A paragraph's picture: tall for a phone held upright, wide for anything else, and the 4K file where the screen has the pixels for it. */
const shotOf = (id: string, i: number) => { const wide = innerWidth >= 760 || innerWidth > innerHeight; return `/img/v38/story/${picOf(id, i)}-${!wide ? 't' : innerWidth * devicePixelRatio > 2700 ? '4k' : 'w'}.webp?v=4`; };
/** Splits a paragraph into the words the times are counted in; a dash or a bare mark sticks to the word before it. */
const words = (p: string) => p.split(/\s+/).reduce<string[]>((a, w) => { if (/[\p{L}\p{N}]/u.test(w) || !a.length) a.push(w); else a[a.length - 1] += ` ${w}`; return a; }, []);

export function storyPlayer(el: HTMLElement, parts: StoryPart[], o: Opt) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, audio = new Audio(); audio.preload = 'auto';
  let began = o.begin ? performance.now() : 0, began0 = false, k = Math.max(0, Math.min(parts.length - 1, o.first ?? 0)), playing = false, waiting = !!o.tale && !o.begin, t = 0, silent = false, dead = false, last = performance.now(), para = -1, shown = 0, ended = false, loading = 0, spans: HTMLElement[] = [], times: number[] = [], starts: number[] = [0, 1], end = 1;
  el.innerHTML = `<div class="sp-stage"><img class="sp-poster" alt=""><img class="sp-poster gone" alt=""></div><div class="sp-foot">
      <h2 class="sp-title"></h2><div class="sp-read"></div><p class="sp-text" aria-hidden="true"></p>
      <p class="sp-after" role="status"></p><div class="sp-bar"><button class="iconbtn sp-play" type="button"></button><div class="sp-segs"></div><button class="iconbtn sp-voice" type="button"></button><button class="btn sp-next" type="button"></button></div></div>
    <button class="iconbtn sp-close" type="button">${o.svg(I.close, 20)}</button>`;
  const $ = <T extends HTMLElement>(q: string) => el.querySelector<T>(q)!, text = $('.sp-text'), read = $('.sp-read'), segs = $('.sp-segs'), bPlay = $<HTMLButtonElement>('.sp-play'), bVoice = $<HTMLButtonElement>('.sp-voice'), bNext = $<HTMLButtonElement>('.sp-next'), bClose = $<HTMLButtonElement>('.sp-close'), pics = [...el.querySelectorAll<HTMLImageElement>('.sp-poster')];
  // Two sheets take turns: the next picture is loaded on the hidden one and shown once it can be drawn whole.
  let front = 0, want = '';
  const show = (id: string, i: number) => {
    const src = shotOf(id, i); if (src === want) return Promise.resolve(); want = src; const back = pics[1 - front], paint = /^tale(\d)$/.exec(id); back.src = paint ? `/art/v3/story-${paint[1]}.webp?r=11` : src; // the opening has its three paintings
    return back.decode().catch(() => { back.src = src.replace('-4k.', '-w.'); return back.decode(); }).catch(() => { /* a missing picture leaves the last one standing */ }).then(() => { if (dead || want !== src || !back.naturalWidth) return; front = 1 - front; const next = pics[front]; next.style.animation = 'none'; void next.offsetWidth; next.style.animation = ''; next.classList.remove('gone'); /* its slow approach starts now; the leaving one keeps its own */ pics[1 - front].classList.add('gone'); });
  };
  const ahead = (id: string, i: number) => { if (i < (parts.find(p => p.id === id)?.text.length ?? 0)) new Image().src = shotOf(id, i); };
  bClose.setAttribute('aria-label', 'Close'); if (o.tale) bClose.hidden = true; // v92: the opening has one way out, the button that says Skip
  const controls = () => {
    bPlay.innerHTML = o.svg(ended && !o.tale ? I.again : playing ? I.pause : I.play, 22); bPlay.setAttribute('aria-label', ended && !o.tale ? 'Play again' : playing ? 'Pause' : 'Play');
    bVoice.innerHTML = o.svg(isMuted() ? I.off : I.on, 20); bVoice.setAttribute('aria-label', isMuted() ? 'Turn the voice on' : 'Turn the voice off'); bVoice.setAttribute('aria-pressed', String(!isMuted()));
    const more = k < parts.length - 1; $('.sp-after').textContent = !ended || o.tale ? '' : more ? `Next: ${parts[k + 1].title}` : o.after ?? 'That is the whole story so far.'; el.classList.toggle('wait', waiting); el.classList.toggle('done', ended);
    bNext.textContent = waiting ? 'Play the story' : o.tale ? (ended && !more ? o.endLabel ?? 'Done' : 'Skip') : more ? 'Next chapter' : 'Back to the list'; bNext.classList.toggle('primary', waiting || ended);
  };
  /** Seconds to read a text aloud in the head: words, or signs where a language writes without spaces. */
  const readTime = (s: string) => Math.max(words(s).length * 0.32, /[\u4e00-\u9fff]/.test(s) ? s.length * 0.16 : 0);
  const startsOf = (P: StoryPart) => { const v = VOICE[P.id]; if (v) return [...v.w.map((p, i) => i ? Math.max(0, p[0] / 100 - 0.25) : 0), v.d / 100 + TAIL]; const s = [0]; for (const p of P.text) s.push(s[s.length - 1] + readTime(tr(p)) + 3); return s; };
  function showPara(i: number) {
    para = i; const P = parts[k]; void show(P.id, i); ahead(P.id, i + 1); const ws = words(tr(P.text[i])), tm = VOICE[P.id]?.w[i] ?? []; text.replaceChildren(); text.translate = false; spans = ws.map(w => { const s = document.createElement('span'); s.textContent = w; text.append(s, ' '); return s; });
    times = ws.map((_, j) => tm.length === ws.length ? tm[j] / 100 : tm.length ? tm[Math.floor(j / ws.length * tm.length)] / 100 : starts[i] + j / ws.length * readTime(tr(P.text[i]))); shown = 0; if (still) { spans.forEach(s => s.classList.add('on')); shown = spans.length; }
    text.style.animation = 'none'; void text.offsetWidth; text.style.animation = '';
  }
  function bars() {
    const sg = segs.querySelectorAll<HTMLElement>('.sp-seg i'); if (o.tale) sg.forEach((b, i) => { b.style.transform = `scaleX(${i < k ? 1 : i > k ? 0 : Math.min(1, t / end)})`; });
    else sg.forEach((b, i) => { b.style.transform = `scaleX(${Math.max(0, Math.min(1, (t - starts[i]) / (starts[i + 1] - starts[i])))})`; });
  }
  let loud = () => {}; // the narrator speaks over a quiet hall; a chapter that is only read leaves the music be
  const heard = () => { if (began0 && t > end * 0.8) o.onHeard?.(parts[k].id); };
  async function load(i: number, go: boolean) {
    heard();
    k = i; const P = parts[k], me = ++loading; ended = false; t = 0; starts = startsOf(P); end = starts[P.text.length]; $('.sp-title').textContent = P.title;
    read.replaceChildren(...P.text.map(p => { const e = document.createElement('p'); e.textContent = p; return e; }));
    segs.innerHTML = o.tale ? parts.map(() => '<span class="sp-seg"><i></i></span>').join('') : P.text.map((_, j) => `<button type="button" class="sp-seg" data-j="${j}" aria-label="Go to part ${j + 1} of ${P.text.length}"><i></i></button>`).join('');
    segs.querySelectorAll<HTMLButtonElement>('button').forEach(b => { b.onclick = () => seek(starts[+b.dataset.j!]); }); showPara(0); bars(); o.onPart?.(P.id);
    silent = isRead(P.id); audio.pause(); bVoice.hidden = silent; loud(); loud = silent ? () => {} : duckMusic(0.3); if (silent) audio.removeAttribute('src'); else audio.src = `/audio/story/${P.id}.mp3?v=3`; audio.muted = isMuted(); if (go && !silent) { const p = audio.play(); audio.pause(); p?.catch(() => { /* stopped on purpose: it waits for the picture */ }); }
    playing = false; controls();
    const ready = show(P.id, 0);
    await Promise.race([ready, new Promise(r => setTimeout(r, 4500))]); if (dead || me !== loading) return; if (go) start();
  }
  function start() { if (dead) return; began0 = true; if (ended) { ended = false; t = 0; showPara(0); } playing = true; last = performance.now(); if (audio.readyState && Math.abs(audio.currentTime - t) > 0.2) audio.currentTime = t; audio.muted = isMuted(); const me = loading; if (!isRead(parts[k].id)) audio.play().catch(e => { if (me === loading && (e as Error)?.name !== 'AbortError') silent = true; }); /* a pause or a new chapter also ends a play(): that is no broken file */ controls(); }
  function pause() { playing = false; audio.pause(); controls(); }
  function seek(v: number) { t = v; ended = false; if (audio.readyState) audio.currentTime = Math.min(v, (audio.duration || v + 1) - 0.05); let i = 0; while (i < parts[k].text.length - 1 && t >= starts[i + 1]) i++; showPara(i); bars(); if (!playing) start(); }
  function finish() { if (o.tale && k < parts.length - 1) { void load(k + 1, true); return; } heard(); playing = false; ended = true; audio.pause(); controls(); bNext.focus({ preventScroll: true }); }
  audio.onerror = () => { silent = true; }; audio.onplaying = () => { silent = false; };
  function tick(now: number) {
    if (dead) return; requestAnimationFrame(tick); const dt = Math.min(0.25, (now - last) / 1000); last = now; if (!playing) return;
    const live = !silent && !audio.paused && !audio.ended && audio.readyState >= 2; if (silent || live || audio.ended || t >= end - TAIL - 0.05) t += dt; if (live && Math.abs(audio.currentTime - t) > 0.12) t = audio.currentTime; // the file is the master, the page only smooths it
    let i = 0; while (i < parts[k].text.length - 1 && t >= starts[i + 1]) i++; if (i !== para) showPara(i);
    while (shown < spans.length && t >= times[shown] - 0.04) spans[shown++].classList.add('on'); bars(); if (t >= end) finish();
  }
  const hide = () => { if (document.hidden && playing) pause(); }; document.addEventListener('visibilitychange', hide);
  const close = () => { if (dead) return; heard(); dead = true; loading++; document.removeEventListener('visibilitychange', hide); audio.pause(); audio.removeAttribute('src'); audio.load(); loud(); o.onClose(); };
  
  const begin = () => { waiting = false; began = performance.now(); void load(k, true); bPlay.focus({ preventScroll: true }); };
  bPlay.onclick = () => { if (waiting) begin(); else if (playing) pause(); else start(); };
  bNext.onclick = () => { if (waiting) begin(); else if (performance.now() - began < 700) return; /* the second half of a double tap */ else if (o.tale) close(); else if (k < parts.length - 1) void load(k + 1, true); else close(); };
  bVoice.onclick = () => { setMuted(!isMuted()); audio.muted = isMuted(); controls(); }; bClose.onclick = close;
  el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === ' ' && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); bPlay.click(); } });
  // focus stays inside: the page behind is inert, so only the wrap at both ends needs help
  requestAnimationFrame(tick); void load(k, !waiting); requestAnimationFrame(() => (waiting ? bNext : bPlay).focus({ preventScroll: true }));
  return { close };
}
