// v62 (owner 2026-12-25): a key is rare and is put together from pieces. Ten shards make one key by themselves, and one key opens one
// Hero chest. A week brings at most twelve shards and a base holds at most two keys, so nobody piles them up. Whatever comes above that
// is still worth something: it turns into Rift Dust. Gear and Resource chests are won, and need no key at all.
// Every place that used to give a key gives shards through giveShards(). The numbers are copied into art-src/balance/sim.mjs.
import { G } from './ctx';
import { S, newDay, rnd, WEEK_AHEAD } from './state';
import { weekOf } from './season';

export const KEY_SHARDS = 10, WEEK_SHARDS = 12, KEYS_HELD = 2, SHARD_DUST = 15;
/** v109: shards above the week's twelve are not lost: up to five wait for Monday and are the first of the new week. Only what is above that turns into dust. */
export const SHARD_WAIT = 5;
export const SHARD_PIC = '/img/v62/shard.webp?v=1', KEY_PIC = '/img/v44/r-key.webp?v=1';
const whole = (x: unknown, max = 1e6) => { const n = Math.floor(Number(x)); return n > 0 ? Math.min(n, max) : 0; };

/** The shards at hand and the week they are counted in. */
function box() {
  const b = (S.shards ??= { n: 0, week: '', got: 0 }); if (newDay(b, 'week', weekOf(), WEEK_AHEAD)) b.got = 0;
  // the waiting ones go in as soon as the week counts from the start again and there is room: on Monday, or later when a key is spent
  if (b.wait && b.got < WEEK_SHARDS && !full()) { const was = keysHeld(); while (b.wait > 0 && b.got < WEEK_SHARDS && !full()) { b.wait--; b.got++; b.n++; join(); } if (keysHeld() > was) setTimeout(() => G.toast('Ten shards came together into a key. It opens a Hero chest.', 'epic'), 1600); }
  return b;
}
/** Shards that wait for Monday. */
export const shardsWait = () => box().wait ?? 0;
const waitRoom = () => SHARD_WAIT - shardsWait();
export const shards = () => box().n;
export const keysHeld = () => S.bkeys ?? 0;
/** How many shards this week can still bring. */
export const weekLeft = () => Math.max(0, WEEK_SHARDS - box().got);
/** Would a shard bought or won now stay a shard? */
export const shardFits = () => weekLeft() > 0 && !full();
/** Nothing more fits: two keys and nine shards. */
const full = () => keysHeld() >= KEYS_HELD && (S.shards?.n ?? 0) >= KEY_SHARDS - 1;

/** Shards that would still fit, outside the week's count. */
export const room = () => Math.max(0, KEYS_HELD - keysHeld()) * KEY_SHARDS + KEY_SHARDS - 1 - box().n;

export interface Got { shards: number; keys: number; dust: number; /** how many of `shards` wait for Monday */ wait: number }
/** Puts shards into the box. Returns what really came of them, and tells the player when a key is made or a shard became dust. */
export function giveShards(n: number, /** a prize won once ever: it stays outside the week's count */ once = false): Got {
  const b = box(), got: Got = { shards: 0, keys: 0, dust: 0, wait: 0 };
  const put = () => { b.n++; got.shards++; join(got); };
  for (let i = 0; i < n; i++) {
    if (!once && b.got >= WEEK_SHARDS && waitRoom() > 0) { b.wait = (b.wait ?? 0) + 1; got.wait++; got.shards++; continue; }
    if ((!once && b.got >= WEEK_SHARDS) || full()) { got.dust += SHARD_DUST; continue; }
    if (!once) b.got++; put();
    if (!once && !full() && rnd() < clearCall()) put(); // the Clear call talent: a second one, outside the week's count
  }
  if (got.dust) S.dust = (S.dust ?? 0) + got.dust;
  if (got.keys) setTimeout(() => G.toast('Ten shards came together into a key. It opens a Hero chest.', 'epic'), 1200);
  else if (got.wait) setTimeout(() => G.toast(`You have all ${WEEK_SHARDS} shards of this week. The rest waits for you until Monday.`), 1200);
  else if (got.dust) setTimeout(() => G.toast(full() ? `You hold all the keys a base can. The shard became ${got.dust} dust.` : `You have all ${WEEK_SHARDS} shards of this week. The rest became ${got.dust} dust.`), 1200);
  return got;
}
/** Ten shards become a key as long as there is room for it. */
function join(got?: Got) { const b = S.shards!; while (b.n >= KEY_SHARDS && keysHeld() < KEYS_HELD) { b.n -= KEY_SHARDS; S.bkeys = keysHeld() + 1; if (got) got.keys++; } }
/** Chance of a second shard: 2% for a level of the talent. */
const clearCall = () => 0.02 * (S.talents?.call ?? 0);
/** Spends the key of one call. */
export function spendKey() { S.bkeys = Math.max(0, keysHeld() - 1); join(); box(); }

export const shardsText = () => `${shards()} of ${KEY_SHARDS} shards`;
export const weekText = () => weekLeft() ? `${WEEK_SHARDS - weekLeft()} of ${WEEK_SHARDS} shards found this week.` : `You found all ${WEEK_SHARDS} shards of this week. More come on Monday.`;
/** The week as twelve marks: found ones lit, the ones that wait for Monday beside them. */
export const weekRow = () => { const n = WEEK_SHARDS - weekLeft(), w = shardsWait(); return `<div class="wk109"><p><span>This week</span><b>${n} of ${WEEK_SHARDS}</b></p><span class="sh62 w" aria-hidden="true">${Array.from({ length: WEEK_SHARDS }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}${w ? `<u></u>${'<i class="wait"></i>'.repeat(w)}` : ''}</span>${w ? `<small>${w} more come on Monday.</small>` : n >= WEEK_SHARDS ? '<small>All found. What you win now waits until Monday.</small>' : ''}</div>`; };
/** Ten small marks, lit for every shard at hand. */
export const shardRow = () => `<span class="sh62" role="img" aria-label="${shardsText()}">${Array.from({ length: KEY_SHARDS }, (_, i) => `<i class="${i < shards() ? 'on' : ''}"></i>`).join('')}</span>`;

// ---------- a save from before ----------
S.bkeys = whole(S.bkeys);
if (S.shards && (typeof S.shards !== 'object' || typeof S.shards.week !== 'string')) delete S.shards;
if (S.shards) { S.shards.n = whole(S.shards.n, KEY_SHARDS + KEY_SHARDS - 1); S.shards.got = whole(S.shards.got, WEEK_SHARDS); if (S.shards.wait !== undefined) S.shards.wait = whole(S.shards.wait, SHARD_WAIT); }
// A Hero chest used to take ten keys, so each old key is one shard. What does not fit becomes dust, and the player is told once.
if (!S.flags.k62) {
  S.flags.k62 = true; const old = S.bkeys; S.bkeys = 0;
  if (old) { const fit = Math.min(old, KEYS_HELD * KEY_SHARDS + KEY_SHARDS - 1); box().n = fit; join(); const dust = (old - fit) * SHARD_DUST; S.dust = (S.dust ?? 0) + dust; S.flags.k62say = dust || 1; }
}
/** Once, after the first page: what became of the old keys. */
export function sayMoved() {
  const d = Number(S.flags.k62say ?? 0); if (!d) return; delete S.flags.k62say;
  G.toast(d > 1 ? `Keys are made of shards now. Yours became ${shardsText()}, ${keysHeld()} of 2 keys and ${d.toLocaleString('en')} dust.` : `Keys are made of shards now. Yours became ${shardsText()} and ${keysHeld()} of 2 keys.`, 'epic');
}
