// v61: the player's side of a shared clan. The server counts (clanhost.ts behind /api/clan/), this file asks, keeps the last answer, sends
// again what an answer was lost for, and pays into the save what the server says was earned, each prize once. The page is clanhall61.ts.
import { G } from './ctx';
import { ask, nonce, refused, type Refused } from './ledger';
import { ring } from './five59';
import { sendFirst } from './save71';
import { CUP_PAY, PAYS, RIFT_CAP, STORES, type WorkId } from './clan60';
import type { View } from './clanhost';
import { payReady, paySteps } from './clanhall60';
import { HELP_PAY, SAT_PAY, SUN_PAY, seasonNo } from './guild66';
import { closeDue, closeWeek, season } from './season';
import { SYSTEMS } from './worlds';
import { cupInf, noteLight } from './centre67';
import { owe102 } from './post102';

/** S.clan61. An empty code: the player is in no shared clan now, but what was paid stays known. */
export interface Net { /** v111: what the guild's Bastion held when the server last answered, and in which season */ hall?: { no: number; n: number }; /** the week this person came to the clan */ from?: string; code: string; /** prizes already in the save: week:25…100 of the boss, week:c0…c3 of the cup */ paid: string[]; /** not answered yet */ todo: { op: 'run' | 'hit'; b: { id: string } & Record<string, unknown>; t: number }[]; /** the work that runs, and until when */ work?: { id: WorkId; till: number }; /** a strike that has asked to begin and has no answer yet: asked again with the same id */ start?: { id: string; t: number }; /** influence from rifts, for the word after a run */ rift?: { day: string; n: number } }
const save = () => G.S as typeof G.S & { clan61?: Net; clan?: { week: string; got: number[] } }, today = () => new Date().toISOString().slice(0, 10), AT = '/api/clan/', ALIVE = 10 * 60e3;
export const net = (): Net | undefined => save().clan61;
/** The player is in a clan with other people. */
export const shared = () => !!net()?.code;
let view: View | null = null, at = 0, skew = 0, asking: Promise<View | Refused> | null = null; let trouble = '';
/** The last answer, or null while there is none; a sentence when the server could not be reached. */
/** Laurels the cup has brought since the page was last left. */
export let cupNews = 0; export const cupRead = () => { cupNews = 0; };
export const lastView = () => view, netTrouble = () => trouble, viewAge = () => Date.now() - at;
/** Days since Monday, UTC, by the server's clock. */
export const netDay = () => view ? Math.min(7, view.day + (Date.now() + skew - view.now) / 864e5) : 0;
/** Boss prizes of a week that a shared clan has paid already: a clan led by the game does not pay them again. */
export const paidSteps = (week: string) => PAYS.map(s => s.at).filter(n => net()?.paid.includes(`${week}:${n}`));

const mark = (id: string) => { const n = net()!; n.paid.push(id); if (n.paid.length > 80) n.paid.splice(0, n.paid.length - 80); };
const unpaid = (id: string) => !!view?.me.won.includes(id) && !net()!.paid.includes(id);
export const netReady = (n: number) => !!view && unpaid(`${view.week}:${n}`), netGot = (n: number) => !!view && net()!.paid.includes(`${view.week}:${n}`);
export function takeStep(n: number) { const s = PAYS.find(x => x.at === n); if (!s || !netReady(n)) return false; mark(`${view!.week}:${n}`); paySteps(s); G.save(); return true; }
/** The cup pays at once; a boss of a past week waits in the week's letter (post102.ts), because its button is gone. */
function settle() {
  let laurels = 0;
  for (const id of view!.me.won) { if (!unpaid(id)) continue; const [week, what, star, light] = id.split(':'), k = +what.slice(1);
    // v66: the guild. A Sunday is paid once a week, whichever clan it was fought in.
    if (what[0] === 's') { const again = net()!.paid.some(x => x.startsWith(`${week}:s`)); mark(id); if (!again && SYSTEMS.some(s => s.id === star)) closeWeek(season(), { week, sys: star, rank: k, light: +light || 0, cup: true }); }
    else if (what[0] === 'g' || what[0] === 'm' || what[0] === 'h') { laurels += what[0] === 'h' ? HELP_PAY * k : (what[0] === 'g' ? SAT_PAY : SUN_PAY)[k] ?? 0; if (what[0] !== 'h') cupInf(1, week); mark(id); }
    else if (what[0] === 'c') { laurels += CUP_PAY[+what[1]] ?? 0; cupInf(1, week); mark(id); } else if (week !== view!.week) { const s = PAYS.find(x => x.at === +what); mark(id); if (s) owe102(week, view!.kind, [s.at]); } }
  closeDue(week => view!.week > week && net()!.from === week);
  if (laurels) { G.S.laurels = (G.S.laurels ?? 0) + laurels; cupNews += laurels; }
}
function take(v: View) {
  const n = net()!; if (view && v.code === view.code && v.now < view.now) return; view = v; at = Date.now(); skew = v.now - at; trouble = ''; n.code = v.code; n.rift = { day: today(), n: v.me.rift };
  if (v.work && v.stores >= STORES) n.work = { id: v.work, till: Date.parse(`${v.week}T00:00:00Z`) + 7 * 864e5 }; else delete n.work;
  if (v.guild?.hall !== undefined) n.hall = { no: seasonNo(v.week), n: v.guild.hall }; else delete n.hall;
  if (v.guild && SYSTEMS.some(s => s.id === v.guild.star)) season().sys = v.guild.star; if (v.guild) noteLight(v.week, v.guild.light);
  settle(); G.save();
}
const isView = (x: object): x is View => 'code' in x && 'me' in x && !('error' in x);
let line: Promise<unknown> = Promise.resolve();
/** One question about the clan, one after another. A good answer is kept as the clan's state. */
export const call = (op: string, b: object = {}): Promise<View | Refused> => { const p = line.then(() => put(op, b)); line = p.catch(() => {}); return p; };
async function put(op: string, b: object): Promise<View | Refused> {
  if ('five' in b) await sendFirst();
  const r = await ask<View>(op, b, AT); if (isView(r)) take(r);
  else if (refused(r)) { if (r.code === 'none' && shared()) out('You are no longer in this clan: three weeks went by without you.'); else if (r.code === 'offline') trouble = r.error; }
  return r;
}
function out(why: string) { const n = net()!; for (const s of PAYS) takeStep(s.at); // what was earned is not left behind
  closeDue(() => true); n.code = ''; n.todo = []; delete n.work; view = null; G.save(); if (why) G.toast(why, 'warn'); }
/** Asks how the clan stands, once at a time, after sending what was left. */
export const refresh = () => asking ??= (async () => { try { await flush(); return await call('view', { five: ring(), ...far108(), base: baseNow() }); } finally { at = Date.now(); asking = null; dispatchEvent(new Event('rf-clan')); } })();
/** v108: the farthest room of this week's Deep run goes along with the question. */
const far108 = () => { const w = (G.S as { hold?: { deepW?: { week: string; top: number } } }).hold?.deepW; return w && w.top > 0 ? { deep: { w: w.week, n: w.top } } : {}; };
/** v111: what guests of the clan may see of this base, or null while it is closed to them. */
const baseNow = () => { const S = G.S as typeof G.S & { hold?: { depth?: number }; far81?: { a?: number } }; return S.flags.openBase ? { b: { ...S.bld }, floor: S.hold?.depth ?? 0, far: S.far81?.a ?? 0, heroes: S.heroes.length } : null; };
/** Opens or closes the base to the clan; the server hears of it at once. */
export async function openBase(on: boolean): Promise<boolean> {
  const set = (x: boolean) => { if (x) G.S.flags.openBase = true; else delete G.S.flags.openBase; G.save(); }; set(on); if (asking) await asking; // an answer already asked for carries the old wish
  const r = await refresh(); if (!('error' in r)) return true; set(!on); G.toast(r.error, 'warn'); return false;
}
export const visit = (who: string) => ask<import('./clanhost').Visit>('visit', { who }, AT);
let soon = 0;
let sending: Promise<void> | null = null;
export const flush = () => sending ??= (async () => {
  try { for (const n = net(); n?.code && n.todo.length;) {
    const q = n.todo[0]; if (q.op === 'run' ? new Date(q.t).toISOString().slice(0, 10) === today() : Date.now() - q.t < ALIVE) { const r = await call(q.op, q.b); if (refused(r) && ['offline', 'slow', 'tab', 'server', 'closed'].includes(r.code ?? '')) return; }
    const i = n.todo.indexOf(q); if (i >= 0) n.todo.splice(i, 1); G.save();
  } } finally { sending = null; if (net()?.code && net()!.todo.length) { clearTimeout(soon); soon = window.setTimeout(() => void flush(), 15e3); } }
})();
addEventListener('online', () => { if (net()?.code && net()!.todo.length) void flush(); });
const later = (op: 'run' | 'hit', b: { id: string } & Record<string, unknown>) => { const n = net()!; n.todo.push({ op, b, t: Date.now() }); if (n.todo.length > 20) n.todo.shift(); G.save(); };
/** A strike's damage, sent until it is heard. */
export async function sendHit(id: string, share: number, fell: boolean) { later('hit', { id, share: +share.toFixed(4), fell }); await flush(); }
/** Influence from a run; the word for the player is given at once, the server keeps the same limit. */
export function netRun(all: number): number {
  const n = net()!, d = today(), had = n.rift?.day === d ? n.rift.n : 0, got = Math.min(all, (view ? RIFT_CAP(view.kind) : 40) - had); if (got <= 0) return 0;
  n.rift = { day: d, n: had + got }; later('run', { id: nonce(), n: got }); void flush(); return got;
}
export const netWork = (id: WorkId) => { const w = net()?.work; return !!w && w.id === id && Date.now() < w.till; };

export async function enter(op: 'found' | 'join', b: { kind?: string; code?: string; name: [number, number] }): Promise<string> {
  const S = save(), had = S.clan61, solo = S.clan; S.clan61 ??= { code: '', paid: [], todo: [] };
  let r = await call(op, { ...b, five: ring() }); if (refused(r) && r.code === 'in') { r = await call('view', { five: ring() }); if (!refused(r)) G.toast('You are in this clan already. To join another one, leave it first.', 'warn'); } // an answer was lost before, or an old save came back
  if (refused(r)) { if (!had) delete S.clan61; if ((r.code === 'code' || r.code === 'full') && S.flags.invite) { delete S.flags.invite; G.save(); } return r.error; }
  payReady(); for (const x of solo?.got ?? []) if (!S.clan61.paid.includes(`${solo!.week}:${x}`)) mark(`${solo!.week}:${x}`); // prizes a clan led by the game has paid
  delete S.clan; delete S.flags.invite; S.clan61.todo = []; S.clan61.from = view!.week; S.flags.openBase = true; G.save(); void refresh(); return '';
}
export async function leave(): Promise<string> { const v = await call('view', { five: ring() }); if (refused(v)) return v.code === 'none' ? '' : v.error; // what the last week earned is taken along
  const r = await ask<{ left: true }>('leave', {}, AT); if (refused(r) && r.code !== 'none') return r.error; out(''); return ''; }
/** The same for a fight of the guild. */
export const guildBout = (d: 'sat' | 'sun', i: number) => ask<import('./clanhost').Bout>('gbout', { d, i }, AT);
/** A finished fight of the cup with both squads and its seed. */
export const bout = (i: number) => ask<import('./clanhost').Bout>('bout', { i }, AT);

// ---------- the link of an invitation: /?clan=CODE ----------
/** The code out of whatever was pasted: the code itself, the link, or the whole invitation. */
export function cleanCode(x: string): string {
  const s = x.toUpperCase(), link = /[?&]CLAN=([A-Z0-9]{8})/.exec(s)?.[1], bare = s.replace(/[^A-Z0-9]/g, ''); if (link) return link; if (bare.length === 8) return bare;
  const l = [...s.matchAll(/(?<![A-Z0-9])([A-HJKMNP-Z2-9]{4})[ -]?([A-HJKMNP-Z2-9]{4})(?![A-Z0-9])/g)].pop(); return l ? l[1] + l[2] : '';
}
export const inviteLink = (code: string) => `${location.origin}/?clan=${code}`;
/** Read once as the game starts. True when a new invitation has come. */
export function readInvite(): boolean {
  const q = new URLSearchParams(location.search), c = cleanCode(q.get('clan') ?? ''); if (!q.has('clan')) return false; q.delete('clan'); const s = q.toString(); history.replaceState(null, '', location.pathname + (s ? `?${s}` : '') + location.hash);
  if (!c || net()?.code === c) return false; G.S.flags.invite = c; G.save(); return true;
}
