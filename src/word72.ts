// v72: the player can say what is wrong (words.mjs keeps it), is asked once after the third run, and a mistake of the code reports itself.
import { toSentry } from './sentry115';
import { track, anonId } from './analytics';
import { lang } from './lang/lang';
import { S, SLOT, save } from './state';
import { sheet } from './save71';
import { toast } from './notices';
import { sfx } from './sound';
import { VERSION } from './version';
import { hush } from '../shared/hush.mjs';
import './word72.css';
import './block106.css';

type Topic = 'broken' | 'unclear' | 'idea' | 'third'; type Mood = 'more' | 'fine' | 'lost' | 'bored';
/** The screen the message is about: the Base page is opened from everywhere, so there it is the one before it. */
const placeNow = () => { const p = location.hash.slice(1) || 'home'; return p === 'profile' ? document.documentElement.dataset.from ?? p : p; };
/** v106: the last line of every page that has a foot. Rift, Forge, Temple and Town are full screens: from there the portrait leads to the same sheet. */
export const tellLine = () => '<button class="tell106" type="button">Something wrong here? Tell us</button>';
/** What helps to understand a message: facts of the game, never who wrote it. */
const about = () => ({ version: VERSION, lang: lang(), place: placeNow(), width: innerWidth, height: innerHeight, touch: matchMedia('(pointer: coarse)').matches ? 1 : 0, runs: S.hold?.runs ?? 0, floor: S.hold?.depth ?? 0, keep: S.bld?.keep ?? 0 });
async function tell(topic: Topic, text: string, mood?: Mood): Promise<boolean> {
  if (SLOT && !/[?&]cloud\b/.test(location.search)) return true; // a test save tells nothing
  try { return (await fetch('/api/word', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic, text, mood, id: anonId(), about: about() }) })).ok; } catch { return false; }
}
const TOPICS: [Topic, string, string][] = [['broken', 'Something broke', 'What did you do, and what happened then?'], ['unclear', 'I do not understand', 'What is not clear? Where were you looking for the answer?'], ['idea', 'I have an idea', 'What would make the game better for you?']];

export const wordBox = () => '<div class="box w72-box"><h3>Talk to us</h3><p class="w72-line">Something broke or makes no sense? Two lines are enough. We read every message.</p><button class="btn" id="w72">Write a message</button></div>';
export function wordSheet(first: Topic = 'broken') {
  sfx('tap'); let topic = first;
  const d = sheet('Write a message', `<div class="w72-pick" role="radiogroup" aria-label="What is it about?">${TOPICS.map(([k, n]) => `<button role="radio" data-t="${k}" aria-checked="${k === topic}" tabindex="${k === topic ? 0 : -1}">${n}</button>`).join('')}</div><label class="s71-l" for="w72-t"></label><textarea id="w72-t" rows="5" maxlength="1000"></textarea>
    <p class="s71-fine">Your floor, language and screen size go with it. Leave out your name, your address and your base code: we can not answer you here.</p><p class="s71-why" role="alert"></p><button class="btn primary big" data-ok>Send</button>`);
  const t = d.querySelector('textarea')!, why = d.querySelector('.s71-why')!, ok = d.querySelector<HTMLButtonElement>('[data-ok]')!, all = [...d.querySelectorAll<HTMLButtonElement>('[data-t]')];
  const show = () => { d.querySelector('label')!.textContent = TOPICS.find(x => x[0] === topic)![2]; all.forEach(b => { const on = b.dataset.t === topic; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; }); }; show();
  all.forEach((b, i) => { b.onclick = () => { topic = b.dataset.t as Topic; show(); }; b.onkeydown = e => { const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!n) return; e.preventDefault(); const to = all[(i + n + all.length) % all.length]; topic = to.dataset.t as Topic; show(); to.focus(); }; });
  t.oninput = () => { why.textContent = ''; };
  ok.onclick = async () => { if (t.value.trim().length < 3) { why.textContent = 'Write a few words first.'; t.focus(); return; } ok.disabled = true; ok.textContent = 'Sending…'; if (await tell(topic, t.value)) { track('feedback_sent', { topic }); d.close(); toast('Thank you. Your message has reached us.'); sfx('good'); } else { ok.disabled = false; ok.textContent = 'Send'; why.textContent = 'The message did not go out. Your text is still here, try again in a moment.'; } };
}

// ---------- the one question, on the result of the third run or the first one after it ----------
const MOODS: [Mood, string][] = [['more', 'I want more'], ['fine', 'It is all right'], ['lost', 'I am lost'], ['bored', 'It is boring']];
export const askDue = () => (S.hold?.runs ?? 0) >= 3 && !S.flags.ask72;
export const askHTML = () => askDue() ? `<div class="w72-ask" role="group" aria-labelledby="w72-q"><p id="w72-q">How do you like the game so far?</p><div>${MOODS.map(([k, n]) => `<button data-mood="${k}">${n}</button>`).join('')}</div></div>` : '';
export function bindAsk(root: ParentNode) {
  const box = root.querySelector<HTMLElement>('.w72-ask'); if (!box) return; S.flags.ask72 = 'seen'; save();
  box.querySelectorAll<HTMLButtonElement>('[data-mood]').forEach(b => b.onclick = () => {
    const mood = b.dataset.mood as Mood; S.flags.ask72 = mood; save(); sfx('tap'); track('third_run_answer', { mood }); void tell('third', '', mood);
    box.innerHTML = `<p tabindex="-1">${mood === 'more' || mood === 'fine' ? 'Glad to hear it.' : 'Thank you for telling us.'}</p><button data-more>${mood === 'lost' ? 'Tell us what is not clear' : mood === 'bored' ? 'Tell us what is missing' : 'Tell us more'}</button>`;
    box.querySelector<HTMLElement>('p')!.focus({ preventScroll: true }); box.querySelector<HTMLButtonElement>('[data-more]')!.onclick = () => wordSheet(mood === 'lost' ? 'unclear' : 'idea');
  });
}

// ---------- mistakes of the code ----------
const NOISE = /ResizeObserver loop|^Script error\.?$|AbortError|NotAllowedError|Failed to fetch|Importing a module script failed|error loading dynamically imported|Unable to preload|Load failed$|NetworkError|The play\(\) request|User rejected/i;
const bare = (u: string) => u.replace(/[?#].*$/, '');
function frames(stack = '') {
  return stack.split('\n').map(l => /^\s*at (?:(.+?) \()?(\S+?):(\d+):(\d+)\)?$/.exec(l) ?? /^(.*?)@(\S+?):(\d+):(\d+)$/.exec(l)).filter(m => !!m).slice(0, 20).map(m => ({ platform: 'web:javascript', function: m[1] || '?', filename: bare(m[2]), lineno: +m[3], colno: +m[4], in_app: m[2].startsWith(location.origin) })).reverse();
}
const told = new Set<string>();
function report(e: unknown, how: 'onerror' | 'onunhandledrejection') {
  const x = e instanceof Error ? e : null, said = x?.message ?? (e as { message?: unknown } | null)?.message ?? e, value = hush(String(said)).slice(0, 300), type = x?.name ?? 'Error', fr = frames(x?.stack); if (NOISE.test(value) || NOISE.test(type)) return;
  if (fr.length && !fr.some(f => f.in_app)) return; // an extension of the browser
  const id = `${type}${value}${fr.at(-1)?.lineno}:${fr.at(-1)?.colno}`; if (told.has(id) || told.size >= 5) return; told.add(id);
  const place = location.hash.slice(1) || 'home'; toSentry({ type, value, how, frames: fr, place });
  track('$exception', { $exception_list: [{ type, value, mechanism: { type: how, handled: false, synthetic: !x }, stacktrace: { type: 'raw', frames: fr } }], $exception_level: 'error', place });
}
addEventListener('error', e => { if (e.error || e.message) report(e.error ?? e.message, 'onerror'); });
addEventListener('unhandledrejection', e => report(e.reason, 'onunhandledrejection'));
// A new version came out while the page was open: a part of the game asked for later is no longer there under its old name.
let old = false;
const entry = (html: string) => /assets\/index-[\w-]+\.js/.exec(html)?.[0];
addEventListener('vite:preloadError', async () => {
  const mine = entry([...document.scripts].map(s => s.src).join(' ')), now = await fetch('./', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(entry, () => undefined); // a lost connection is not a new version
  if (old || !now || !mine || now === mine) return; old = true; track('old_page'); toast('The game has a new version. Load the page again to go on.', 'warn', { act: { label: 'Load it', run: () => { save(); location.reload(); } } }); });
