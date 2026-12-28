// v71: the player's progress lives on the server (saves.mjs); this browser holds the copy that is played. Sent about once a minute while
// something changes, when the page is left, and before a clan is asked. Another device opens the base with its code or with the wallet:
// the base's key is locked with it here, and the server keeps only the locked box.
// Two devices: whoever played last wins without a question as long as the other has nothing new; if both have, the player chooses.
import './save71.css';
import './block112.css';
import { S, SLOT, KEY, save, tabAsleep, takeSave } from './state';
import { ask, handOf, isSeal, refused, type Me, type Seal } from './ledger';
import { briefOf } from '../shared/worth.mjs';
import { track } from './analytics';
import { svg, ICON } from './icons';
import { toast } from './notices';
import { sfx } from './sound';

const AT = '/api/save/', PLACE = `${KEY}:cloud`, ASIDE = `${KEY}:aside`, NEWS = `${KEY}:news`, EVERY = 60e3;
type Brief = import('../shared/worth.mjs').Brief;
interface Face { rev: number; at: number; dev: string; brief: Brief; /** number of the locked box by kind */ boxes: { code?: string; wallet?: string }; gone?: boolean }
/** Kept beside the save and never inside it: the code must not reach the server. */
interface Cloud { /** this browser */ dev: string; /** the copy this browser and the server agree on */ rev?: number; at?: number; mark?: string; /** the player did something the server has not seen */ news?: boolean; code?: string; /** a code on its way, until the server has said it is the one */ next?: string; /** whose they are: the open half of the base's key */ base?: string; /** the player asked the server to forget this base */ off?: boolean }
const hex = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const cloud: Cloud = (() => { try { const c = JSON.parse(localStorage.getItem(PLACE) || '') as Cloud; if (/^[0-9a-f]{8,32}$/.test(c?.dev)) return c; } catch { /* the first time */ } return { dev: hex(8) }; })();
const keep = () => { try { localStorage.setItem(PLACE, JSON.stringify(cloud)); } catch { /* the save itself says so */ } dispatchEvent(new Event('rf-cloud')); };
/** Test saves stay out of the server unless a test asks for it. */
const on = () => (!SLOT || /[?&]cloud\b/.test(location.search)) && !cloud.off && typeof crypto.subtle === 'object';
const begun = () => S.intro && ((S.xp ?? 0) > 0 || (S.hold?.runs ?? 0) > 0);
/** What tells played time apart from a page that was only opened: the save without what changes by itself. */
const IDLE = new Set(['wallet', 'seal', 'rec', 'pool', 'ledger', 'charges', 'sluiceAt', 'daily', 'ar', 'exch', 'clan', 'clan61', 'flags', 'day', 'call', 'shop94']);
const markOf = () => { const t = JSON.stringify(S, (k, v) => (v && IDLE.has(k) && (S as unknown as Record<string, unknown>)[k] === v ? undefined : v)); let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; };

let hand = false; for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, () => { hand = true; }, { capture: true, passive: true });
/** Is there news the server has not seen? Only what followed a touch counts: a raid that came home by itself or a new day is no news, or two devices would quarrel every morning. */
function news() { const m = markOf(); if (m !== cloud.mark) { if (hand || !cloud.rev) cloud.news = true; cloud.mark = m; keep(); } hand = false; return !!cloud.news; }

// ---------- sending ----------
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
async function packed(text: string): Promise<{ gz: string } | { save: string }> {
  if (typeof CompressionStream !== 'function') return { save: text };
  return { gz: b64(new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())) };
}
/** The save as it goes out: without the wallet and without the secret half of the key. */
const out = () => { const { wallet: _w, seal, ...rest } = S; void _w; return JSON.stringify({ ...rest, seal: seal && { x: seal.x, y: seal.y } }); };
let last = 0, trouble = '', busy: Promise<boolean> | null = null;
let back = false;
async function push(over?: number): Promise<boolean> {
  if (!on() || !begun() || tabAsleep()) return false; if (!news() && cloud.rev && over === undefined) return true; last = Date.now(); const mark = cloud.mark, text = out();
  const r = await ask<Face>('put', { rev: over ?? cloud.rev ?? 0, dev: cloud.dev, over: over !== undefined, back, ...await packed(text) }, AT);
  if (refused(r)) { if (r.code === 'newer') { void meet(r as unknown as Face); return false; } if (r.code === 'gone') { forgotten(); return false; } if (r.code !== 'tab') { trouble = r.code === 'full' ? r.error : 'The server can not be reached now. Your progress is safe in this browser and will be sent later.'; dispatchEvent(new Event('rf-cloud')); } return false; }
  trouble = ''; back = false; Object.assign(cloud, { rev: r.rev, at: Date.now(), base: S.seal?.x, news: cloud.mark !== mark }); keep(); return true;
}
/** The base was removed from the server, here or on another device: nothing more is sent until the player wants it kept again. */
function forgotten() { for (const k of ['rev', 'at', 'mark', 'news', 'code', 'next'] as const) delete cloud[k]; cloud.off = true; keep(); }
/** Sends what is new. Asked twice at once, it goes once. */
export const send = (over?: number) => busy ??= push(over).catch(() => false).finally(() => { busy = null; });
/** Before the server judges this base's squad (clannet.ts): it believes the powers of the save it holds. */
export const sendFirst = async () => { if (on()) await send(); };

// ---------- two devices ----------
/** v112: the copy that was not chosen, kept in this browser for seven days, so that a wrong pick can be taken back once. */
interface Aside { save: string; brief: Brief; /** when it was last played */ at: number; /** when it was put away */ put: number; base: string }
const ASIDE_FOR = 7 * 864e5;
function putAside(save: string, brief: Brief, at: number) { dropAside(); try { localStorage.setItem(ASIDE, JSON.stringify({ save, brief, at, put: Date.now(), base: S.seal!.x } satisfies Aside)); dispatchEvent(new Event('rf-cloud')); } catch { /* no room: the choice itself still holds */ } }
function dropAside(): boolean { try { const had = !!localStorage.getItem(ASIDE); localStorage.removeItem(ASIDE); return had; } catch { return false; } }
/** The copy put away, if it is of the base played here. One of another base waits for that base to come back. */
function aside(): Aside | null { try { const t = localStorage.getItem(ASIDE); if (!t) return null; const a = JSON.parse(t) as Aside; if (typeof a.save === 'string' && Object.values(a.brief).every(Number.isFinite) && Date.now() - a.put < ASIDE_FOR) return a.base === S.seal?.x ? a : null; dropAside(); } catch { dropAside(); } return null; }
// the browser has no room left: playing on matters more than the way back
addEventListener('rf-save-failed', () => { if (dropAside()) save(); });
type Side = [id: string, name: string, b: Brief, when: string];
/** Two copies side by side. The higher number is bright, and the copy that is ahead in everything says so. */
function twoHTML(a: Side, b: Side): string {
  const KEYS = ['floor', 'keep', 'best', 'heroes', 'gold'] as const, n = (k: typeof KEYS[number], x: Brief, y: Brief, text: string) => `<span class="${x[k] > y[k] ? 'hi' : ''}">${text}</span>`, far = (x: Brief, y: Brief) => KEYS.slice(0, 4).every(k => x[k] >= y[k]) && KEYS.slice(0, 4).some(k => x[k] > y[k]);
  const one = ([id, name, x, when]: Side, y: Brief) => `<button class="s71-pick ${far(x, y) ? 'far' : ''}" data-pick="${id}"><b>${name}</b><span>${when}</span>${n('floor', x, y, `Floor ${x.floor}`)}${n('keep', x, y, `Keep level ${x.keep}`)}${n('best', x, y, `Strongest hero ${x.best}`)}${n('heroes', x, y, `Heroes: ${x.heroes}`)}${n('gold', x, y, `${x.gold.toLocaleString('en')} gold`)}${far(x, y) ? '<em>Further ahead</em>' : ''}</button>`;
  return `<div class="s71-two">${one(a, b[2])}${one(b, a[2])}</div>`;
}
/** The way back from a choice, once. */
function asideSheet() {
  const a = aside(); if (!a) return; sfx('tap');
  const d = sheet('Bring back the other copy?', `<p>What you have now makes way for it, and this can be done only once.</p>${twoHTML(['now', 'What you have now', briefOf(S), 'Now'], ['put', 'The copy put away', a.brief, clock(a.at)])}<p class="s71-why" role="alert"></p>`);
  d.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => { if (b.dataset.pick === 'now') { d.close(); return; }
    const bad = takeSave(a.save, S.seal); if (bad) { d.querySelector('.s71-why')!.textContent = bad; return; } localStorage.removeItem(ASIDE); Object.assign(cloud, { mark: undefined, news: true }); keep(); track('save_back'); try { sessionStorage.setItem(NEWS, 'The other copy is back.'); } catch { /* it goes without a word */ } location.reload(); });
}
const screenBusy = () => !!document.querySelector('.modal, .story-play, dialog[open], .tale, .holdrun, .co-ov, .fg-duel');
let waiting: Face | null = null, asked: HTMLDialogElement | true | null = null; // `true`: the player decides at the next visit, and nothing is sent until then
/** The server holds something newer than this browser. */
async function meet(f: Face) {
  if (f.dev === cloud.dev) { cloud.rev = f.rev; keep(); return; } // only the answer was lost
  if (cloud.rev && f.rev < cloud.rev) { await (busy ?? Promise.resolve()); await send(f.rev); return; } // the server went back to an older copy: this one is newer
  if (asked === true) return; asked?.remove(); asked = null; if (screenBusy()) { waiting = f; return; } waiting = null;
  if (!news()) { if (!(await take('Your progress from the other device is here.', false))) waiting = f; return; }
  const d = sheet('Which progress do you want to keep?', `<p>You played this base on two devices, and both have something new. Pick one. The other stays with you for seven days.</p>${twoHTML(['here', 'This device', briefOf(S), 'Now'], ['there', 'The other device', f.brief, clock(f.at)])}<p class="s71-why" role="alert"></p><button class="t-link" data-later>Decide later</button>`, false); asked = d;
  let theirs: (Face & { save: string }) | null = null; // asked for once: after an answer that was lost the server would give back our own copy
  d.querySelector<HTMLButtonElement>('[data-later]')!.onclick = () => { asked = true; d.remove(); toast('Until you decide, your progress stays in this browser only. We ask again at your next visit.', 'warn'); };
  d.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = async () => {
    d.querySelectorAll('button').forEach(x => x.disabled = true); const ok = b.dataset.pick === 'here' ? await (busy ?? Promise.resolve()).then(async () => { if (!theirs) { const r = await ask<Face & { save: string }>('get', {}, AT); if (refused(r)) return false; theirs = r; } const done = await send(f.rev); if (done && theirs.dev !== cloud.dev) putAside(theirs.save, briefOf(JSON.parse(theirs.save)), theirs.at); return done; }) : await take('The progress from the other device is here.', true, () => putAside(out(), briefOf(S), Date.now()));
    if (ok) { asked = null; d.remove(); track('save_chosen', { kept: b.dataset.pick! }); return; } if (!d.isConnected) return; d.querySelectorAll('button').forEach(x => x.disabled = false); d.querySelector('.s71-why')!.textContent = 'The server can not be reached now. Try again in a moment.';
  });
}
/** The server's copy takes the place of the one here, and the page starts again from it. */
async function take(word: string, chosen = true, before = () => {}): Promise<boolean> {
  const r = await ask<Face & { save: string }>('get', {}, AT); if (refused(r)) return false;
  if (!chosen && (screenBusy() || news())) return false; // the player went on while the answer was on its way
  before(); return settle(r, S.seal!, word);
}
function settle(r: Face & { save: string }, seal: Seal, word: string, code = cloud.code): boolean {
  if (takeSave(r.save, seal) && !(dropAside() && !takeSave(r.save, seal))) return false; Object.assign(cloud, { rev: r.rev, at: r.at, code, next: undefined, off: undefined, mark: undefined, news: false, base: seal.x }); keep();
  try { sessionStorage.setItem(NEWS, word); if (document.querySelector('.title') && S.intro) sessionStorage.removeItem('rf-title'); } catch { /* it goes without a word */ } location.reload(); return true;
}
/** Asks the server which copy is the newest. */
async function check() {
  if (!on() || !isSeal(S.seal) || tabAsleep()) return; const r = await ask<Face>('meta', {}, AT); if (refused(r)) return; looked = Date.now();
  if (r.gone) { if (!back) forgotten(); else void send(); return; } if (!r.rev) { cloud.rev = 0; void send(); return; } if (r.rev === cloud.rev) return; await meet(r);
}
let looked = 0;

// ---------- the code ----------
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', enc = new TextEncoder();
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => ABC[b & 31]).join('');
export const pretty = (c: string) => c.replace(/(.{4})(?=.)/g, '$1-');
/** A code as a hand types it: spaces, small letters, and the letters that look like digits. */
export const cleanCode = (x: string) => x.toUpperCase().replace(/[IL]/g, '1').replace(/O/g, '0').replace(/U/g, 'V').replace(/[^0-9A-Z]/g, '');
const digest = async (x: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(x)));
const lockOf = async (secret: string) => ({ id: Array.from((await digest(`rf-box-id|${secret}`)).slice(0, 16), b => b.toString(16).padStart(2, '0')).join(''), key: await crypto.subtle.importKey('raw', await digest(`rf-box-key|${secret}`), 'AES-GCM', false, ['encrypt', 'decrypt']) });
const url64 = (b: Uint8Array) => b64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/** Locks the base's key with a secret and leaves the box on the server. */
async function lock(kind: 'code' | 'wallet', secret: string): Promise<string> {
  if (!(await send())) return trouble || GONE; const l = await lockOf(secret), iv = crypto.getRandomValues(new Uint8Array(12)), shut = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, l.key, enc.encode(JSON.stringify(S.seal))));
  const all = new Uint8Array(12 + shut.length); all.set(iv); all.set(shut, 12); const r = await ask<Face>('box', { kind, id: l.id, box: url64(all) }, AT); return refused(r) ? r.error : '';
}
const GONE = 'The server can not be reached now. Try again in a moment.';
async function openBase(secret: string, code: string | undefined, none: string): Promise<string> {
  const l = await lockOf(secret); let box = '';
  try { const r = await fetch(`${AT}open`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: l.id }) }), j = await r.json(); if (r.status === 404) return none; if (!r.ok) return r.status < 500 && typeof j.text === 'string' ? j.text : GONE; box = j.box; } catch { return GONE; }
  let seal: unknown, hand: Me; try { const b = un64(box); seal = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, l.key, b.slice(12)))); if (!isSeal(seal)) return none; hand = await handOf(seal); } catch { return none; }
  const r = await ask<Face & { save: string }>('get', {}, AT, hand); if (refused(r)) return r.code === 'none' ? none : GONE;
  await (busy ?? Promise.resolve()); track('base_opened', { by: code ? 'code' : 'wallet' }); return settle(r, seal, 'Your base is open on this device.', code) ? '' : 'The copy on the server could not be read. Nothing was changed here.';
}
/** The wallet's signature of one fixed sentence is the same every time, so it can be the lock. */
const WORDS = () => `Riftforge: open my base on this device.\n\nSign this only on ${location.host}. Whoever has this signature has your base.\nIt moves no funds and costs nothing.`;
async function walletSecret(): Promise<string | null> {
  const { connectWallet } = await import('./wallet'), a = S.wallet ?? await connectWallet(); if (!a) return null;
  try { return `wallet|${a}|${await (await import('./chain')).signText(WORDS())}`; } catch { return null; }
}
const hasWallet = () => !!((window as { phantom?: { solana?: unknown } }).phantom?.solana ?? window.solana?.isPhantom);

// ---------- what the player sees ----------
const clock = (t: number) => { const d = new Date(t), hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; return d.toDateString() === new Date().toDateString() ? `Today at ${hm}` : `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}, ${hm}`; };
export function sheet(title: string, body: string, shut = true): HTMLDialogElement {
  const d = document.createElement('dialog'), back = document.activeElement as HTMLElement | null; d.className = 's71'; d.setAttribute('aria-labelledby', 's71-h');
  d.innerHTML = `<div class="s71-top"><h2 id="s71-h" tabindex="-1">${title}</h2>${shut ? `<button class="iconbtn x" data-x aria-label="Close">${svg(ICON.close, 18)}</button>` : ''}</div><div class="s71-body">${body}</div>`;
  if (shut) { d.querySelector('[data-x]')!.addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => { d.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); }); } else d.addEventListener('cancel', e => e.preventDefault());
  document.body.append(d); d.showModal(); d.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true }); return d;
}
const line = () => cloud.off ? 'The server keeps nothing of this base. It lives in this browser only.' : trouble || (!on() ? 'This browser can not send your progress. Copy it as text.' : cloud.at ? `Kept on the server. Last sent: ${clock(cloud.at)}.` : 'Your progress goes to the server after your first run.');
/** The box on the Base page (guild.ts). */
export const saveBox = () => `<div class="box save51 s71-box"><h3>Your progress</h3><p class="s71-line" id="s71-line" role="status">${line()}</p>
      <div class="save51-a"><button class="btn" id="s71-code">Open on another device</button><button class="btn ghost" id="install2" hidden>Install</button></div>
      <button class="btn ghost" id="s71-aside" ${aside() ? '' : 'hidden'}>Bring back the other copy</button><details class="s71-more"><summary>More</summary><div class="save51-a"><button class="btn ghost" id="s71-have">I have a code</button><button class="btn ghost" id="save-copy">Copy as text</button><button class="btn ghost" id="save-put">Restore from text</button>${cloud.off ? '<button class="btn ghost" id="s71-on">Keep it on the server again</button>' : '<button class="btn ghost" id="s71-wipe">Remove it from the server</button>'}</div></details></div>`;
addEventListener('rf-cloud', () => { const e = document.getElementById('s71-line'); if (e) e.textContent = line(); const b = document.getElementById('s71-aside'); if (b) b.hidden = !aside(); });
export function bindSaveBox(render: () => void) {
  document.getElementById('s71-code')?.addEventListener('click', () => void codeSheet());
  document.getElementById('s71-aside')?.addEventListener('click', () => asideSheet());
  document.getElementById('s71-have')?.addEventListener('click', () => haveSheet());
  document.getElementById('s71-on')?.addEventListener('click', () => { delete cloud.off; back = true; keep(); render(); void check(); });
  document.getElementById('s71-wipe')?.addEventListener('click', e => { const b = e.currentTarget as HTMLButtonElement; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again. Its code will stop working'; return; }
    b.disabled = true; void ask('wipe', {}, AT).then(r => { if (refused(r)) { b.disabled = false; delete b.dataset.sure; b.textContent = 'Remove it from the server'; toast(GONE, 'warn'); return; } forgotten(); render(); toast('The server has forgotten your progress. This browser still has it. In a clan with other people your squad now counts for at most 400 power a hero.'); }); });
}
/** The code of this base, made when it is first asked for. */
export async function codeSheet() {
  sfx('tap'); if (cloud.off) { toast('First let the server keep your progress again: Base page, More.', 'warn'); return; } if (!begun()) { toast('Finish your first run. Then your base gets its code.', 'warn'); return; }
  const d = sheet('Open on another device', `<p data-say>There, press “I already have a base” and type this code. Write it down: it also brings your base back if this device is lost.</p><p class="s71-code" aria-live="polite">One moment…</p><button class="btn primary big" data-copy disabled>Copy the code</button>
    ${hasWallet() ? '<button class="btn" data-wallet>Open it with my wallet too</button>' : ''}<p class="s71-why" role="alert"></p><p class="s71-fine">Whoever has the code has your base and its heroes. Show it to nobody. We do not know it and can not send it to you again.</p><button class="t-link" data-new hidden></button>`);
  const why = d.querySelector('.s71-why')!, show = d.querySelector<HTMLElement>('.s71-code')!, copy = d.querySelector<HTMLButtonElement>('[data-copy]')!, fresh = d.querySelector<HTMLButtonElement>('[data-new]')!;
  const see = (c: string | undefined, word: string, note = '') => { show.textContent = c ? pretty(c) : ''; copy.disabled = copy.hidden = show.hidden = !c; d.querySelectorAll<HTMLElement>('[data-say], .s71-fine').forEach(x => { x.hidden = !c; }); fresh.classList.toggle('btn', !c); fresh.hidden = false; delete fresh.dataset.sure; fresh.textContent = word; fresh.dataset.again = word === 'Try again' ? '1' : ''; why.textContent = note; };
  const good = () => { S.flags.code71 = true; save(); see(cloud.code, 'Someone saw it. Make a new code'); };
  /** A code is shown only when the server says that it opens this base: another device may have changed it. */
  const look = async () => {
    show.hidden = false; show.textContent = 'One moment…'; copy.disabled = true; fresh.hidden = true; if (!(await send())) return see(undefined, 'Try again', trouble || GONE); const r = await ask<Face>('meta', {}, AT); if (refused(r)) return see(undefined, 'Try again', GONE);
    const there = r.boxes?.code; for (const c of [cloud.next, cloud.code]) if (c && there === (await lockOf(c)).id) { cloud.code = c; delete cloud.next; keep(); return good(); }
    delete cloud.code; keep(); if (there) { S.flags.code71 = true; save(); return see(undefined, 'I lost it. Make a new code', 'This base has a code already, made on another device. It works. Only that device can show it.'); } await make();
  };
  const make = async () => { const again = !!cloud.code; show.hidden = false; show.textContent = 'Making your code…'; copy.disabled = true; fresh.hidden = true; cloud.next = newCode(); keep(); const bad = await lock('code', cloud.next); if (bad) return see(undefined, 'Try again', bad); cloud.code = cloud.next; delete cloud.next; keep(); track('code_made'); good(); if (again) why.textContent = 'The old code opens nothing now. A device that has used it already keeps the base.'; };
  copy.onclick = async () => { try { await navigator.clipboard.writeText(pretty(cloud.code!)); copy.textContent = 'Copied'; sfx('good'); } catch { const r = document.createRange(); r.selectNodeContents(show); getSelection()?.removeAllRanges(); getSelection()?.addRange(r); why.textContent = 'This browser does not let the game copy. Write the code down.'; } };
  fresh.onclick = () => { if (fresh.dataset.again) { void look(); return; } if (!fresh.dataset.sure) { fresh.dataset.sure = '1'; fresh.textContent = 'Tap again. The old code will stop working'; return; } void make(); };
  const w = d.querySelector<HTMLButtonElement>('[data-wallet]'); if (w) w.onclick = async () => { w.disabled = true; why.textContent = ''; const s = await walletSecret(), bad = s ? await lock('wallet', s) : 'The wallet did not sign. Nothing was changed.'; w.disabled = !bad; if (bad) why.textContent = bad; else { w.textContent = 'Your wallet opens this base now'; sfx('good'); track('wallet_lock'); } };
  await look();
}
/** A base from another device comes here. */
export function haveSheet() {
  sfx('tap'); const mine = begun(), d = sheet('Open your base', `<p>On your other device: Base page, “Open on another device”. Type the code from there.</p><label class="s71-l" for="s71-in">Code of your base</label><input id="s71-in" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="0000-0000-0000-0000-0000" maxlength="40"><p class="s71-why" role="alert"></p>
    ${mine ? '<p class="s71-fine">The base in this browser makes way for it. If you want to come back to it, write down its own code first.</p>' : ''}<button class="btn primary big" data-ok>Open my base</button>${hasWallet() ? '<button class="btn" data-wallet>Use my wallet</button>' : ''}`);
  const i = d.querySelector('input')!, why = d.querySelector('.s71-why')!, ok = d.querySelector<HTMLButtonElement>('[data-ok]')!, w = d.querySelector<HTMLButtonElement>('[data-wallet]'); i.focus();
  const sure = (b: HTMLButtonElement) => { if (!mine || b.dataset.sure) return true; b.dataset.sure = '1'; b.textContent = 'Tap again to replace this base'; return false; };
  const calm = () => { for (const [b, t] of [[ok, 'Open my base'], [w, 'Use my wallet']] as const) if (b) { delete b.dataset.sure; b.disabled = false; b.textContent = t; } };
  const run = async (b: HTMLButtonElement, f: () => Promise<string>) => { ok.disabled = true; if (w) w.disabled = true; b.textContent = 'Opening…'; why.textContent = ''; const bad = await f().catch(() => GONE); if (bad) { calm(); why.textContent = bad; } };
  i.oninput = () => { why.textContent = ''; const c = cleanCode(i.value).slice(0, 20), end = i.selectionStart === i.value.length; if (end) i.value = pretty(c); if (ok.dataset.sure) calm(); };
  ok.onclick = () => { const c = cleanCode(i.value); if (c.length !== 20) { why.textContent = `The code has 20 letters and digits. You typed ${c.length}.`; i.focus(); return; } if (c === cloud.code) { why.textContent = 'This is the code of the base you are in.'; return; } if (sure(ok)) void run(ok, () => openBase(c, c, 'No base opens with this code. Check every letter.')); };
  i.onkeydown = e => { if (e.key === 'Enter') ok.click(); };
  if (w) w.onclick = () => { if (sure(w)) void run(w, async () => { const s = await walletSecret(); return s ? openBase(s, undefined, 'This wallet has no base yet. Open your base with its code, then add the wallet there.') : 'The wallet did not sign. Nothing was changed.'; }); };
}
/** Once, when there is something to lose: the first hero from a chest is here. */
export const codeDue = () => on() && !!cloud.at && !cloud.code && !S.flags.code71 && !!(S.called ?? 0);

/** Once, from main.ts. */
export function openCloud() {
  try { const n = sessionStorage.getItem(NEWS); if (n) { sessionStorage.removeItem(NEWS); setTimeout(() => toast(n, 'ok'), 700); } } catch { /* no word then */ }
  if (cloud.base && cloud.base !== S.seal?.x) for (const k of ['rev', 'at', 'mark', 'news', 'code', 'next', 'base'] as const) delete cloud[k]; // another base was restored here from a text
  if (cloud.mark === undefined && cloud.rev) { cloud.mark = markOf(); keep(); } // the copy that has just come in
  else if (cloud.rev) news();
  void check(); setInterval(() => { if (waiting && !screenBusy()) { void meet(waiting); return; } if (document.hidden || waiting || asked || !on() || !begun()) return; if (news() && Date.now() - last > EVERY) void send(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!waiting && !asked) void send(); } else if (Date.now() - looked > EVERY) void check(); });
  addEventListener('online', () => void check());
}
