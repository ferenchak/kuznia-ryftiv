// v53: the game's side of the devnet record, the one count of the ten thousand (server: ledger.mjs, rules: shared/record.mjs).
// A guild is a key pair made on the player's device and kept in the save: whoever has the save has the guild. The record knows a
// guild by a code of 16 letters, never by a name. No answer from the record means no draw: nothing is ever guessed or made up here.
import { hidOf, SUPPLY } from '../shared/places.mjs';
import { S, save, tabAsleep, type Hero } from './state';
import { shortName, type Tier } from './data';
import { heroOf, payWith } from './calling';
import { spendKey } from './keys62';
import { G } from './ctx';
import { BUY, SELL } from '../shared/price114.mjs';

/** `pass`: bought in the Market (v114) */
export type How = 'draw' | 'claim' | 'pass';
export interface World { /** by rarity */ asleep: number[]; held: number[]; ash: number[]; drawn: number; at: number }
export interface Place { t: Tier; n: number; i: number; how: How }
export interface Call { id: string; t: Tier; ns: number[] }
/** `code` says why, `text` never blames the player; `error` is the sentence to show. */
export interface Refused { error: string; code?: string }
export interface Full extends World { /** v114: heroes on the Market's shelf */ shelf?: { t: Tier; n: number; i: number }[]; id: string; opened: string; guilds: number; firstAge: { open: boolean; until: string; taken: number[]; of: number[] } }

// ---------- what is kept in the save ----------
type Spot = [number, How];
/** v114: a hero being bought or sold. It is settled when the record has answered, also after a lost answer. */
export interface Deal { op: 'buy' | 'sell'; t: Tier; n: number; gold: number; /** half of what a sold hero's levels cost */ dust?: number }
export interface Rec { id?: string; /** v114: gold for a bought hero that an old save no longer had; new gold pays it first */ owe?: number; /** numbers the record says this base holds */ places: Record<string, Spot>; /** the question on its way: asked again word for word after a lost answer */ nonce?: string; claims?: Record<string, string>; queue: { gone: [number, number][]; heir?: [number, number]; /** Minisol paid for each, given back when the record refuses it */ fee?: number[] }[]; head?: { i: number; hash: string }; /** the record no longer holds a line seen before */ broken?: boolean; wallet?: string | null; walletAt?: number; claimed?: { n: number; high: number }; deal?: Deal }
const obj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);
const pair = (x: unknown): x is [number, number] => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && !!hidOf(x[0], x[1]);
const seat = (x: { t: number; n: number }) => `${x.t}-${x.n}`;
/** A pasted save may hold anything: only what has the right shape stays. */
function rec(): Rec {
  if (checked && S.rec) return S.rec; checked = true;
  const r: Record<string, any> = obj(S.rec) ? S.rec : {}, places: Record<string, Spot> = {};
  if (obj(r.places)) for (const [k, v] of Object.entries(r.places)) if (pair(k.split('-').map(Number)) && Array.isArray(v) && Number.isInteger(v[0])) places[k] = [v[0], v[1] === 'claim' || v[1] === 'pass' ? v[1] : 'draw'];
  const hex = (x: unknown) => typeof x === 'string' && /^[0-9a-f]{32}$/.test(x);
  return S.rec = { id: typeof r.id === 'string' ? r.id.replace(/[^\w-]/g, '') : undefined, places, nonce: hex(r.nonce) ? r.nonce : undefined, claims: obj(r.claims) ? Object.fromEntries(Object.entries(r.claims).filter(([, v]) => hex(v))) as Record<string, string> : {},
    queue: Array.isArray(r.queue) ? r.queue.filter(q => obj(q) && Array.isArray(q.gone) && q.gone.length && q.gone.every(pair)).map(q => ({ gone: q.gone, heir: pair(q.heir) ? q.heir : undefined, fee: Array.isArray(q.fee) && q.fee.length === q.gone.length && q.fee.every((x: unknown) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 100) ? q.fee : undefined })) : [],
    head: obj(r.head) && Number.isInteger(r.head.i) && typeof r.head.hash === 'string' ? { i: r.head.i, hash: r.head.hash } : undefined, broken: r.broken === true, wallet: typeof r.wallet === 'string' ? r.wallet : null, walletAt: Number.isInteger(r.walletAt) ? r.walletAt : 0, deal: obj(r.deal) && ['buy', 'sell'].includes(r.deal.op) && pair([r.deal.t, r.deal.n]) && Number.isInteger(r.deal.gold) && r.deal.gold >= 0 && r.deal.gold <= 6e6 ? { op: r.deal.op, t: r.deal.t, n: r.deal.n, gold: r.deal.gold, dust: Number.isInteger(r.deal.dust) ? Math.min(1e6, Math.max(0, r.deal.dust)) : 0 } : undefined, claimed: obj(r.claimed) && Number.isInteger(r.claimed.n) && Number.isInteger(r.claimed.high) ? { n: r.claimed.n, high: r.claimed.high } : undefined, ...(Number.isInteger(r.owe) && r.owe > 0 ? { owe: Math.min(5e7, r.owe) } : {}) };
}
let checked = false;
/** Counts what this page itself brought in, so that a slow answer from the start never undoes it. */
let moves = 0;
const nonce = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

// ---------- the guild's key ----------
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export type Seal = { x: string; y: string; d: string };
export interface Me { key: CryptoKey; pub: string; code: string }
const ALG = { name: 'ECDSA', namedCurve: 'P-256' };
export const isSeal = (s: unknown): s is Seal => obj(s) && [s.x, s.y, s.d].every(v => typeof v === 'string' && /^[\w-]{43}$/.test(v));
/** The signing hand of a base, out of its key. */
export async function handOf({ x, y, d }: Seal): Promise<Me> {
  const raw = new Uint8Array(65); raw[0] = 4; raw.set(un64(x), 1); raw.set(un64(y), 33);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', raw));
  return { key: await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y, d }, ALG, false, ['sign']), pub: b64(raw), code: Array.from(h.slice(0, 8), b => b.toString(16).padStart(2, '0')).join('') };
}
let me: Promise<Me> | null = null;
/** The guild's key, made at the first question that needs one. */
const mine = () => me ??= (async () => {
  if (tabAsleep()) throw new Error(AWAY); // a key made here could never be kept
  if (!crypto.subtle) throw new Error('This browser can not sign for your base. Open the game over https.');
  if (!isSeal(S.seal)) { const j = await crypto.subtle.exportKey('jwk', (await crypto.subtle.generateKey(ALG, true, ['sign'])).privateKey); S.seal = { x: j.x!, y: j.y!, d: j.d! }; save(); }
  return handOf(S.seal!);
})().catch(e => { me = null; throw e; });
/** The guild's code in the record, or '' when it has never asked for anything. */
export const guildCode = async () => { if (!S.seal) return ''; try { return (await mine()).code; } catch { return ''; } };

// ---------- asking ----------
const GONE = 'The record can not be reached. Nothing was spent, try again in a moment.';
const AWAY = 'The game is open in another tab. Continue there, or load this page again.';
const wait = (ms: number) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
async function read<T>(path: string): Promise<T> { const r = await fetch(`/api/ledger${path}`, { signal: wait(9000), cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); return await r.json() as T; }
/** A question signed with the base's key. `at`: the record, the shared clans (v61, clannet.ts) or the saves (v71, save71.ts).
 *  `by`: another base's hand, when a base is opened on this device. */
export async function ask<T extends object>(op: string, body: object, at = '/api/ledger/', by?: Me): Promise<T | Refused> {
  try {
    if (tabAsleep()) return { error: AWAY, code: 'tab' };
    if (!full && !(await look())) return { error: GONE, code: 'offline' };
    const m = by ?? await mine(), raw = JSON.stringify(body), sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, m.key, new TextEncoder().encode(`riftforge|${full!.id}|${at}${op}|${raw}`));
    const r = await fetch(at + op, { method: 'POST', body: raw, keepalive: raw.length < 60000, signal: wait(12000), headers: { 'content-type': 'application/json', 'x-rf-key': m.pub, 'x-rf-sig': b64(new Uint8Array(sig)) } }), j = await r.json().catch(() => null);
    if (r.ok && obj(j)) return j as T; if (r.status === 401) void look(); // another record may stand there now
    return obj(j) && typeof j.text === 'string' && (r.status < 500 || r.status === 507) ? { ...j, error: j.text, code: String(j.error) } : { error: GONE, code: 'offline' };
  } catch (e) { return { error: ((m: string) => m === AWAY || m.startsWith('This browser'))((e as Error).message) ? (e as Error).message : GONE, code: 'offline' }; }
}
export { nonce };
export const refused = (x: object): x is Refused => 'error' in x;

// ---------- the world's count ----------
let full: Full | null = null;
/** The world's true counts, or null while they are not known: show a dash, never a guess. */
export const world = (): Full | null => full;
/** Runs f whenever the counts change. Returns a function that stops it. */
export function onWorld(f: () => void) { addEventListener('rf-ledger', f); return () => removeEventListener('rf-ledger', f); }
const tell = () => dispatchEvent(new Event('rf-ledger'));
let looking: Promise<boolean> | null = null;
/** Reads the counts again. True when the record answered. */
export const look = () => looking ??= (async () => {
  try {
    const w = await read<Omit<Full, 'at'> & { head: { i: number; hash: string } }>(''); if (!Array.isArray(w.asleep) || w.asleep.length !== 5) throw new Error('shape');
    const r = rec(); if (r.id && r.id !== w.id) otherRecord();
    r.id = w.id;
    // A line seen before must still be there, word for word. This is how a rewritten record gives itself away.
    if (r.head && !r.broken) { let same = w.head.i > r.head.i || w.head.hash === r.head.hash; if (w.head.i > r.head.i) { const h = await read<{ at_hash: string }>(`/head?at=${r.head.i}`); same = h.at_hash === r.head.hash; } else if (w.head.i < r.head.i) same = false; if (!same) r.broken = true; }
    if (!r.broken) r.head = { i: w.head.i, hash: w.head.hash };
    full = { ...w, at: Date.now() }; S.pool = [...w.asleep]; save(); return true;
  } catch { return false; } finally { looking = null; tell(); }
})();

/** What the record says of every number: a line of digits for each rarity (0 asleep, 2 held, 3 ash), or null while it is not known. */
export async function places(): Promise<string[] | null> {
  try { const r = await fetch('/api/ledger/places', { signal: wait(9000), cache: 'no-store' }); if (!r.ok) return null; const l = (await r.text()).trim().split('\n'); return l.length === 5 && l.every((x, t) => x.length === SUPPLY[t] && /^[023]+$/.test(x)) ? l : null; } catch { return null; }
}

/** The hero's place among the ten thousand, or null for one who has none. */
export const placeOf = (h: Pick<Hero, 'born'>): Place | null => { const p = h.born && rec().places[seat(h.born)]; return p ? { t: h.born!.t, n: h.born!.n, i: p[0], how: p[1] } : null; };
/** The page that repeats the draw of this number, step by step. */
export const proofUrl = (t: number, n: number) => `/record?hero=${['common', 'uncommon', 'rare', 'mythic', 'legendary'][t]}-${n}`;
export const passportUrl = (t: number, n: number) => `/hero/${['common', 'uncommon', 'rare', 'mythic', 'legendary'][t]}/${n}`;

// ---------- a Hero chest ----------
let calling: Promise<Call | Refused> | null = null;
/** Up to three sleeping numbers of one rarity are drawn for a Hero chest; since v57 the first of them is the one who comes. An open call is answered again the same, at no cost.
 *  Spend the key only after this has returned a call. A call waits 48 hours, then its heroes go back to sleep: `choose` then answers
 *  with code 'expired', and the next callThree() brings three of the same rarity. It must not cost a second key. */
export const callThree = () => calling ??= (async (): Promise<Call | Refused> => {
  try {
    for (let k = 0; k < 2; k++) {
      const r = rec(), n = r.nonce ??= nonce(); save();
      const a = await ask<Call & { kept: number }>('call', { nonce: n }); if (refused(a)) return a;
      delete r.nonce; save(); if (a.kept) continue; // the lost answer of a call that was settled since
      void look(); return { id: a.id, t: a.t, ns: a.ns };
    }
    return { error: GONE, code: 'offline' };
  } finally { calling = null; }
})();
/** The first of the draw comes in; the others go back to sleep. Use the number that comes back: if another device was faster, it is the one kept there. */
export async function choose(call: Call, n: number): Promise<Place | Refused> {
  const a = await ask<Place>('keep', { call: call.id, n }); if (refused(a)) return a;
  moves++; rec().places[seat(a)] = [a.i, a.how]; save(); void look(); return { t: a.t, n: a.n, i: a.i, how: a.how };
}

// ---------- ash ----------
/** Called by toAsh for every hero that is gone for good. Works without a connection: the news waits in the save. */
export function reportAsh(gone: Pick<Hero, 'born'>[], heir?: Pick<Hero, 'born'>) {
  const r = rec(), out = gone.filter(h => placeOf(h)).map(h => [h.born!.t, h.born!.n] as [number, number]); if (!out.length) return;
  const to = heir && placeOf(heir) ? [heir.born!.t, heir.born!.n] as [number, number] : undefined;
  for (const [t, n] of out) delete r.places[`${t}-${n}`]; for (let i = 0; i < out.length; i += 60) r.queue.push({ gone: out.slice(i, i + 60), heir: to }); setTimeout(() => void flush(), 0);
}
/** Before v83 a rare burning took Minisol: what was paid for one the record did not take goes back. Only old saves still hold such news. */
export const unpaid = (q: Rec['queue'][number], not: unknown) => { const no = new Set((Array.isArray(not) ? not : []).filter(pair).map(p => p.join())); return q.gone.reduce((a, p, i) => a + (no.has(p.join()) ? q.fee?.[i] ?? 0 : 0), 0); };
let flushing = false;
async function flush() {
  const r = rec(); if (flushing) return; flushing = true;
  if (r.deal) { const d = r.deal, own = !settling, a = await settle(), who = shortName(heroOf(d.t, d.n).name); if (own && !r.deal) { G.render(); if (a) G.toast(a.error, 'warn'); else G.toast(d.op === 'buy' ? `${who} joins your squad.` : `${who} sold: +${d.gold.toLocaleString('en')} gold`, 'epic'); } }
  try { let any = false; while (r.queue.length) { const q = r.queue[0], a = await ask<{ not?: [number, number][] }>('burn', { gone: q.gone, heir: q.heir }); if (refused(a) && !['bad', 'big'].includes(a.code ?? '')) return; if (r.queue[0] !== q) continue; const back = unpaid(q, refused(a) ? q.gone : a.not); if (back) S.glass = (S.glass ?? 0) + back; r.queue.shift(); any = true; save(); } if (any) await look(); } finally { flushing = false; }
}

// ---------- the Market's shelf (v114) ----------
/** Heroes for sale right now, the same for every player; null while the record is not reached. */
export const onShelf = () => full?.shelf ?? null;
export const dealing = () => rec().deal;
/** A hero whose sale waits for an answer: it can not be sent out, burned or led into a run. */
export const leaving = (h?: Pick<Hero, 'born'>) => { const d = rec().deal; return d?.op === 'sell' && !!h?.born && seat(h.born) === seat(d); };
/** What a sold hero brings on the day it goes, set by heromarket114.ts: its level may have grown since the question was sent. */
export const pays: { of?: (h: Hero) => { gold: number; dust: number } } = {};
/** New gold pays an old debt first. */
export function repay() { const r = rec(), n = Math.min(r.owe ?? 0, Math.floor(S.gold)); if (!(n > 0)) return; S.gold -= n; r.owe! -= n; if (!r.owe) delete r.owe; save(); }
let settling: Promise<Refused | null> | null = null;
/** Asks the record about the hero being bought or sold. Without an answer the deal waits and is asked again: the record moves a number once, however often it is asked. */
const settle = () => settling ??= (async (): Promise<Refused | null> => {
  const d = rec().deal; if (!d) return null;
  try {
    const a = await ask<Place>(d.op, { t: d.t, n: d.n }), k = seat(d), r = rec(); if (r.deal !== d) return null;
    if (refused(a)) { if (['offline', 'tab', 'slow', 'closed', 'server'].includes(a.code ?? '')) return a; delete r.deal; if (d.op === 'buy') S.gold += d.gold; save(); void look(); return a; }
    moves++; delete r.deal; if (full?.shelf) full.shelf = full.shelf.filter(x => seat(x) !== k); const here = S.heroes.find(h => h.born && seat(h.born) === k);
    if (d.op === 'buy') { r.places[k] = [a.i, 'pass']; if (!here) S.heroes.push(heroOf(d.t, d.n)); }
    else { delete r.places[k]; if (here) { const b = pays.of?.(here) ?? { gold: d.gold, dust: d.dust ?? 0 }; S.heroes = S.heroes.filter(h => h !== here); S.gold += b.gold; S.dust = (S.dust ?? 0) + b.dust; } }
    save(); void look(); return null;
  } finally { settling = null; }
})();
/** Starts a deal. The gold of a purchase leaves at once and comes back when the record says no. */
export async function deal(d: Deal): Promise<Refused | null> {
  if (rec().deal) { const w = await settle(); if (rec().deal) return w ?? { error: GONE, code: 'offline' }; }
  if (d.op === 'buy') { repay(); if (S.gold < d.gold) return { error: 'Not enough gold.' }; S.gold -= d.gold; }
  rec().deal = d; save(); return settle();
}

// ---------- heroes from the first age ----------
/** Another record stands here than the one this save knows: its numbers mean nothing in the new one. */
function otherRecord() { const r = rec(); if (r.deal?.op === 'buy') S.gold += r.deal.gold; delete r.deal; delete r.owe; for (const h of S.heroes) putBack(h); Object.assign(r, { places: {}, nonce: undefined, claims: {}, queue: [], head: undefined, broken: false, wallet: null, walletAt: 0, claimed: undefined }); delete S.flags.firstAge;
  if (S.call) S.call = {}; /* the key was paid, so the next call is free */ }
/** The number was counted in one browser only, or in a record that is gone: it stays as a keepsake. The hero loses nothing else. */
function putBack(h: Hero) { if (!h.born) return; h.old = { t: h.born.t, n: h.born.n }; delete h.born; delete h.serial; }
/** Heroes with a number from before the record who may still get a true one. */
export const firstAge = () => S.heroes.filter(h => h.old && !h.born);
/** An old hero takes the number the record gave it. */
function seatClaim(h: Hero, p: { t: Tier; n: number; i: number }) { const r = rec(); r.places[seat(p)] = [p.i, 'claim']; h.born = { t: p.t, n: p.n }; h.src = 'pool'; if (h.rarity === p.t) h.serial = p.n; delete r.claims?.[h.id]; }
export async function claim(h: Hero): Promise<Place | Refused> {
  if (!h.old || h.born) return { error: 'This hero has no old number to change.' };
  const r = rec(), c = (r.claims ??= {}), n = c[h.id] ??= nonce(); save();
  const a = await ask<Place>('claim', { nonce: n, t: h.old.t, hid: h.hid }); if (refused(a)) return a;
  if (S.heroes.some(x => x !== h && x.born && seat(x.born) === seat(a))) { delete c[h.id]; save(); return { error: 'This number is already with another of your heroes. Try again.' }; }
  moves++; seatClaim(h, a); r.claimed = { n: (r.claimed?.n ?? 0) + 1, high: (r.claimed?.high ?? 0) + (a.t > 2 ? 1 : 0) }; save(); tell(); return { t: a.t, n: a.n, i: a.i, how: 'claim' };
}

// ---------- a wallet next to the guild (only if the player asks) ----------
export const shownWallet = () => rec().wallet ?? null;
export async function showWallet(on: boolean): Promise<Refused | null> {
  const m = await mine().catch(() => null), r = rec(); if (!m || (!full && !(await look()))) return { error: GONE, code: 'offline' };
  if (on && !S.wallet) return { error: 'Connect a wallet first.' };
  const g = await read<{ walletAt: number }>(`/guild/${m.code}`).catch(() => null); if (!g) return { error: GONE, code: 'offline' };
  let sig: string | undefined; const wallet = on ? S.wallet : null;
  if (on) try { sig = await (await import('./chain')).signText(`Riftforge devnet record\nShow this wallet next to the heroes of guild ${m.code}.\nWallet: ${wallet}\nRecord: ${full!.id}\nThis is public. It moves no funds.`); } catch { return { error: 'The wallet did not sign. Nothing was changed.' }; }
  const a = await ask<{ wallet: string | null; walletAt: number }>('link', { wallet, sig, last: g.walletAt }); if (refused(a)) return a;
  r.wallet = a.wallet; r.walletAt = a.walletAt; save(); tell(); return null;
}

// ---------- at the start ----------
interface Mine { holds: { t: Tier; n: number; i: number; how: How; /** of a claim */ nonce?: string }[]; ash: { t: number; n: number }[]; /** v114: went to the Market */ sold?: { t: number; n: number }[]; wallet: string | null; walletAt: number; claims: { n: number; high: number } }
/** Makes the save and the record agree. Only at the start, before any chest is opened. */
async function agree() {
  if (!S.seal) return; const at = moves, m = await mine().catch(() => null), g = m && await read<Mine>(`/guild/${m.code}`).catch(() => null); if (!g || at !== moves) return;
  const r = rec(), left = new Set([...r.queue.flatMap(q => q.gone.map(([t, n]) => `${t}-${n}`)), ...(r.deal ? [seat(r.deal)] : [])]), back: string[] = [];
  r.places = Object.fromEntries(g.holds.filter(p => !left.has(seat(p))).map(p => [seat(p), [p.i, p.how] as Spot])); r.wallet = g.wallet; r.walletAt = g.walletAt; r.claimed = g.claims;
  // An old save can not bring a number back: a burned one is gone (and is no first-age hero either), one never held here becomes a keepsake.
  const ash = new Set([...g.ash, ...(g.sold ?? [])].map(seat)), sold = new Set((g.sold ?? []).map(seat));
  // v114: a save from before a sale still holds the hero: it goes again, and its gold comes again with it.
  for (const h of [...S.heroes]) if (h.born && sold.has(seat(h.born)) && !r.places[seat(h.born)] && !(r.deal && seat(r.deal) === seat(h.born)) && S.heroes.length > 1) { const b = pays.of?.(h) ?? { gold: SELL[h.born.t], dust: 0 }; S.heroes = S.heroes.filter(x => x !== h); S.gold += b.gold; S.dust = (S.dust ?? 0) + b.dust; }
  for (const h of S.heroes) if (h.born && !r.places[seat(h.born)] && !(r.deal && seat(r.deal) === seat(h.born))) { const burned = ash.has(seat(h.born)); putBack(h); if (burned) delete h.old; }
  const here = new Set(S.heroes.flatMap(h => (h.born ? [seat(h.born)] : [])));
  for (const p of g.holds) {
    if (here.has(seat(p)) || left.has(seat(p))) continue;
    // A first-age hero whose answer was lost is still here without a number: it takes the number, no second hero appears.
    const old = p.how === 'claim' ? S.heroes.filter(x => x.old && !x.born && x.hid === hidOf(p.t, p.n) && x.old.t === p.t && r.claims?.[x.id]) : [], own = p.nonce ? old.find(x => r.claims![x.id] === p.nonce) : old[0];
    if (own) { seatClaim(own, p); continue; }
    const h = heroOf(p.t, p.n), c = S.call?.c; S.heroes.push(h) /* when the squad is full, the player chooses who goes (calling.ts, tooMany) */; back.push(shortName(h.name));
    if (c && c.t === p.t && c.ns.includes(p.n)) delete S.call; // the choice had reached the record, only its answer was lost
    // v63: a copy of the save from before the chest still holds the key that called this hero, so the key goes too.
    else if (p.how === 'draw') { const by = payWith(); if (by === 'gift') S.hchest!--; else if (by === 'bridge') S.keys--; else if (by) spendKey(); }
    else if (p.how === 'pass') r.owe = (r.owe ?? 0) + BUY[p.t]; // v114: a save from before the purchase still holds its gold; what it has not is owed
  }
  const due = r.owe ?? 0; repay(); save(); if (due) setTimeout(() => G.toast(r.owe ? `${r.owe.toLocaleString('en')} gold is still owed for a bought hero. New gold pays it first.` : `A bought hero is paid: ${due.toLocaleString('en')} gold.`, 'warn'), 1200);
  if (back.length) { G.render(); G.toast(`The record says ${back.length > 1 ? `${back.length} more heroes are` : `${back[0]} is`} yours. ${back.length > 1 ? 'They are' : 'The hero is'} back at the base.`, 'epic'); } else if (S.heroes.some(h => h.born)) tell();
}
/** Once, from main.ts, before the first render. */
export function openRecord() {
  const known = rec().places; for (const h of S.heroes) { if (h.born && !known[seat(h.born)]) putBack(h); if (h.old && !pair([h.old.t, h.old.n])) delete h.old; }
  if (!rec().id) S.pool = [...SUPPLY]; // the count of one browser, never the world's
  void look().then(async ok => { if (ok) { await agree(); void flush(); } });
  addEventListener('online', () => void look().then(ok => { if (ok) void flush(); }));
  setInterval(repay, 4000);
  setInterval(() => { if (!document.hidden) void look().then(ok => { if (ok) void flush(); }); }, 3e5);
}
