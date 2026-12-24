// v53: what the guild's days leave behind: the letter of the day, who trusts us, marks left on the road, and the lines of
// the chronicle. One optional field of the save (S.tale), cleaned here once. No screens and no words: letters.ts,
// chronicle.ts, rivals.ts and road.ts write those.
import { S, dayKey, localDay } from './state';

export type RivalId = 'ferry' | 'lantern' | 'choir' | 'gate' | 'salt' | 'bell';
export const RIVAL_IDS: RivalId[] = ['ferry', 'lantern', 'choir', 'gate', 'salt', 'bell'];
/** One line of the chronicle. b: the number the hero was drawn with. keep: never thrown away. */
export interface Line { k: string; at: number; t: string; hid?: string; keep?: boolean }
export interface Tale {
  /** the letter on the table, and whether its seal is broken */ cur?: { id: string; day: string; open?: boolean; /** the number a letter is about: rarity, number */ b?: [number, number] };
  /** the day the last letter was answered */ last?: string;
  /** letters read, and when */ seen: Record<string, string>;
  /** letters on their way */ due: { id: string; at: string; who?: string }[];
  trust: Partial<Record<RivalId, number>>;
  /** what was done on the road: the raid it happened on, -1 once it has come back */ marks: Record<string, number>;
  /** raids that came home */ roads: number;
  /** road events met lately */ met: string[];
  /** a hero helping somebody else */ lent?: { h: string; to: string; until: number };
  /** heroes given to the Pyre since the book was opened */ burned: number;
  log: Line[];
}
const num = (x: unknown, d = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : d), str = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length < 400;
const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : {}), arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
export const TRUST_MAX = 6;
const clamp = (n: number) => Math.max(-TRUST_MAX, Math.min(TRUST_MAX, Math.round(n)));

/** A save may be old, copied by hand or damaged: whatever does not fit is dropped, nothing else is touched. */
export function cleanTale(x: unknown): Tale {
  const o = obj(x), cur = obj(o.cur), lent = obj(o.lent), today = dayKey(), later = localDay(Date.now() + 864e5), t: Tale = { seen: {}, due: [], trust: {}, marks: {}, roads: Math.max(0, num(o.roads)), met: arr(o.met).filter(str).slice(0, 6), burned: Math.max(0, num(o.burned)), log: [] };
  if (str(cur.id) && isDay(cur.day)) t.cur = { id: cur.id, day: cur.day, open: cur.open === true, ...(Array.isArray(cur.b) && cur.b.length === 2 && cur.b.every(Number.isInteger) ? { b: cur.b as [number, number] } : {}) };
  if (isDay(o.last)) t.last = o.last > later ? today : o.last; // a clock that ran ahead does not stop the post
  for (const [k, v] of Object.entries(obj(o.seen))) if (isDay(v)) t.seen[k] = v;
  for (const d of arr(o.due).map(obj)) if (str(d.id) && isDay(d.at)) t.due.push({ id: d.id, at: d.at, ...(str(d.who) ? { who: d.who } : {}) });
  for (const id of RIVAL_IDS) { const n = clamp(num(obj(o.trust)[id])); if (n) t.trust[id] = n; }
  for (const [k, v] of Object.entries(obj(o.marks))) if (Number.isFinite(v)) t.marks[k] = num(v);
  if (str(lent.h) && Number.isFinite(lent.until)) t.lent = { h: lent.h, to: str(lent.to) ? lent.to : '', until: Math.min(num(lent.until), Date.now() + 864e5) };
  for (const l of arr(o.log).map(obj)) if (str(l.k) && str(l.t) && Number.isFinite(l.at)) t.log.push({ k: l.k, at: num(l.at), t: l.t, ...(str(l.hid) ? { hid: l.hid } : {}), ...(l.keep === true ? { keep: true } : {}) });
  t.log = t.log.slice(0, 600); return t;
}
/** true the first time a save meets this file: the chronicle then writes down what the save can prove. */
export const newBook = !S.tale;
S.tale = cleanTale(S.tale);
export const tale = (): Tale => (S.tale ??= cleanTale(null));

// ---------- trust ----------
export const trustOf = (id: RivalId) => tale().trust[id] ?? 0;
export const moodAt = (n: number) => (n <= -4 ? 0 : n <= -2 ? 1 : n < 2 ? 2 : n < 4 ? 3 : 4);
export const MOOD = ['Enemies', 'Cold', 'Strangers', 'Warm', 'Sworn friends'];
/** Moves trust and says whether the guild now feels differently. */
export function addTrust(id: RivalId, n: number): boolean { const was = trustOf(id), now = clamp(was + n); tale().trust[id] = now; return moodAt(was) !== moodAt(now); }

// ---------- a hero lent to somebody ----------
export const isLent = (id: string) => { const l = tale().lent; return !!l && l.h === id && l.until > Date.now(); };
export const lentNow = () => { const l = tale().lent; return l && l.until > Date.now() ? l : null; };

// ---------- a word given to one of the ten thousand ----------
const vowKey = (b: { t: number; n: number }) => `word:${b.t}:${b.n}`;
export const giveWord = (b: { t: number; n: number }) => { tale().marks[vowKey(b)] = tale().roads; };
export const gaveWord = (b?: { t: number; n: number }) => !!b && tale().marks[vowKey(b)] !== undefined;
