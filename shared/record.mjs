// The rules of the devnet record, as one pure state machine: the server writes with it and anyone can check with it.
// The record is a text file, one event a line, each carrying the hash of the line before. No clock, no disk, no network here.
import { hidOf, placesText, SUPPLY } from './places.mjs';

export const RULES = { pick: 3, holdHours: 48, claimDays: 30, claimCap: [300, 125, 60, 13, 3], claimGuild: 5, claimHigh: 1 };
/** v114: the Market is one more holder. What stands on its shelf is held by it, so a number for sale is still in one place only. */
export const MARKET = '0'.repeat(16);
export const TIERS = ['common', 'uncommon', 'rare', 'mythic', 'legendary'];
const DAY = 864e5, HEX64 = /^[0-9a-f]{64}$/, GUILD = /^[0-9a-f]{16}$/, NONCE = /^[0-9a-f]{32}$/;

// ---------- SHA-256 and HMAC in plain JavaScript, so that the page, the server and the terminal run the same lines ----------
const K = new Uint32Array(64), H0 = new Uint32Array(8);
{ let c = 0; for (let n = 2; c < 64; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (!p) continue; const f = x => ((x - Math.floor(x)) * 4294967296) >>> 0; if (c < 8) H0[c] = f(Math.sqrt(n)); K[c++] = f(Math.cbrt(n)); } }
const W = new Uint32Array(64), enc = new TextEncoder();
const bytesOf = x => (typeof x === 'string' ? enc.encode(x) : x);
export function sha256(data) {
  const src = bytesOf(data), len = src.length, b = new Uint8Array(((len + 72) >> 6) << 6), v = new DataView(b.buffer), h = Uint32Array.from(H0);
  b.set(src); b[len] = 0x80; v.setUint32(b.length - 8, Math.floor(len / 536870912)); v.setUint32(b.length - 4, (len << 3) >>> 0);
  for (let o = 0; o < b.length; o += 64) {
    for (let i = 0; i < 16; i++) W[i] = v.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = (W[i - 16] + W[i - 7] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0; }
    let [a, B, c, d, e, f, g, q] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (q + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
      const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & B) ^ (a & c) ^ (B & c))) | 0;
      q = g; g = f; f = e; e = (d + t1) | 0; d = c; c = B; B = a; a = (t1 + t2) | 0;
    }
    h[0] += a; h[1] += B; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += q;
  }
  const out = new Uint8Array(32), dv = new DataView(out.buffer); h.forEach((x, i) => dv.setUint32(i * 4, x)); return out;
}
export const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
export const sha = data => hex(sha256(data));
export function hmac(key, msg) {
  let k = bytesOf(key); if (k.length > 64) k = sha256(k);
  const m = bytesOf(msg), i = new Uint8Array(64 + m.length), o = new Uint8Array(96); i.fill(0x36, 0, 64); o.fill(0x5c, 0, 64);
  k.forEach((x, n) => { i[n] ^= x; o[n] ^= x; }); i.set(m, 64); o.set(sha256(i), 64); return sha256(o);
}

// ---------- the pick ----------
/** Even random whole numbers from one secret and one message: 48 bits at a time, the uneven tail thrown away. */
export function dice(secret, msg) {
  let block = new Uint8Array(0), at = 0, n = 0;
  return max => { for (;;) {
    if (at + 6 > block.length) { block = hmac(secret, `${msg}|${n++}`); at = 0; }
    let x = 0; for (let i = 0; i < 6; i++) x = x * 256 + block[at++];
    if (x < Math.floor(2 ** 48 / max) * max) return x % max;
  } };
}
const free = (st, t) => { const out = [], row = st.st[t]; for (let i = 0; i < row.length; i++) if (row[i] === 0) out.push(i + 1); return out; };
const diceFor = (st, secret, ev) => dice(secret, `${st.id}|${ev.k}|${st.head}|${ev.g}|${ev.nonce}`);
/** Who answers a call: a rarity by what is still asleep (or the one kept from a call that ran out), then up to three free numbers of it, different people while there are any. */
export function pickCall(st, secret, ev) {
  const roll = diceFor(st, secret, ev), kept = st.again.get(ev.g), can = [0, 1, 2, 3, 4].filter(t => st.asleep[t] - st.called[t] > 0);
  if (!can.length) return null;
  let t = can[0];
  if (kept !== undefined && can.includes(kept)) t = kept;
  else { let x = roll(can.reduce((a, q) => a + st.asleep[q], 0)); for (const q of can) { if (x < st.asleep[q]) { t = q; break; } x -= st.asleep[q]; } }
  const all = free(st, t), ns = [], met = new Set();
  while (ns.length < RULES.pick && ns.length < all.length) {
    let from = all.filter(n => !met.has(hidOf(t, n))); if (!from.length) from = all.filter(n => !ns.includes(n));
    const n = from[roll(from.length)]; ns.push(n); met.add(hidOf(t, n));
  }
  return { t, ns };
}
/** The sleeping number an old hero gets: any free one of the same rarity and the same person. */
export function pickClaim(st, secret, ev) {
  const from = free(st, ev.t).filter(n => hidOf(ev.t, n) === ev.hid);
  return from.length ? from[diceFor(st, secret, ev)(from.length)] : null;
}

// ---------- the state ----------
export const freshState = () => ({ id: '', open: null, i: -1, head: '0'.repeat(64), at: '', root: '', k: 0, left: 0,
  /** 0 asleep, 1 called (still counted as asleep), 2 held, 3 ash */ st: SUPPLY.map(n => new Uint8Array(n)),
  asleep: [...SUPPLY], called: [0, 0, 0, 0, 0], held: [0, 0, 0, 0, 0], ash: [0, 0, 0, 0, 0], drawn: 0,
  owner: new Map(), how: new Map(), since: new Map(), heir: new Map(), fed: new Map(), calls: new Map(), openCall: new Map(), again: new Map(), nonces: new Map(),
  claimed: [0, 0, 0, 0, 0], guildClaims: new Map(), wallets: new Map(), walletAt: new Map(), trail: new Map() });
export const key = (t, n) => `${t}-${n}`;
/** The text a line's hash covers: the line without its last field. */
export const bodyOf = line => { const m = /^(.*),"hash":"([0-9a-f]{64})"\}$/s.exec(line); return m ? { body: `${m[1]}}`, hash: m[2] } : null; };
export const lineOf = ev => { const body = JSON.stringify(ev), hash = sha(body); return { line: `${body.slice(0, -1)},"hash":"${hash}"}`, hash }; };
const need = (ok, why) => { if (!ok) throw new Error(why); };
const place = (t, n) => Number.isInteger(t) && t >= 0 && t < 5 && Number.isInteger(n) && n >= 1 && n <= SUPPLY[t];

/** Checks one event against every rule, then books it. With `dry` it only checks. Throws the first rule that is broken.
 *  `known`: the line was checked before, so the slow part (repeating the draw) is skipped. */
export function apply(st, ev, hash, dry = false, known = false) {
  need(ev && typeof ev === 'object', 'not an event'); need(ev.i === st.i + 1, `event ${st.i + 1} is missing`); need(ev.prev === st.head, 'it does not follow the line before it');
  const now = Date.parse(ev.at); need(Number.isFinite(now) && (!st.at || now >= Date.parse(st.at)), 'its time runs backwards');
  need(ev.i === 0 ? ev.op === 'open' : ev.op !== 'open', 'a record opens once, on its first line');
  if (ev.g !== undefined) need(GUILD.test(ev.g), 'bad guild');
  const secret = () => { if (known) return; need(st.left > 0 && ev.k === st.k + 1, 'its secret is out of turn'); need(HEX64.test(ev.reveal ?? '') && sha(ev.reveal) === st.root, 'its secret is not the one promised'); need(NONCE.test(ev.nonce ?? '') && !st.nonces.has(`${ev.g}:${ev.nonce}`), 'its nonce was used before'); };
  const spend = () => { st.root = ev.reveal; st.k++; st.left--; st.nonces.set(`${ev.g}:${ev.nonce}`, ev.i); };
  const mark = (t, n) => { const k = key(t, n), l = st.trail.get(k); if (l) l.push(ev.i); else st.trail.set(k, [ev.i]); };
  const take = (t, n, g, how) => { const k = key(t, n); st.st[t][n - 1] = 2; st.asleep[t]--; st.held[t]++; st.drawn++; st.owner.set(k, g); st.how.set(k, how); st.since.set(k, ev.i); mark(t, n); };
  const wake = c => { for (const n of c.ns) st.st[c.t][n - 1] = 0; st.called[c.t] -= c.ns.length; c.done = true; st.openCall.delete(c.g); };
  let book;
  switch (ev.op) {
    case 'open':
      need(known || ev.places === sha(placesText()), 'its list of ten thousand is not this one'); need(JSON.stringify(ev.supply) === JSON.stringify(SUPPLY) && JSON.stringify(ev.rules) === JSON.stringify(RULES), 'its rules are not these'); need(HEX64.test(ev.root) && ev.len > 0 && typeof ev.id === 'string', 'its opening is incomplete');
      book = () => { st.id = ev.id; st.open = ev; st.root = ev.root; st.left = ev.len; }; break;
    case 'root': need(st.left === 0 && HEX64.test(ev.root) && ev.len > 0, 'new secrets came before the old ones ran out'); book = () => { st.root = ev.root; st.left = ev.len; st.k = 0; }; break;
    case 'call': {
      need(!st.openCall.has(ev.g), 'the guild already has an open call'); secret();
      const p = known ? ev : pickCall(st, ev.reveal, ev); need(p && p.t === ev.t && JSON.stringify(p.ns) === JSON.stringify(ev.ns), 'the secret and the nonce give other numbers');
      book = () => { spend(); const c = { i: ev.i, g: ev.g, t: ev.t, ns: ev.ns, at: now, done: false, kept: 0 }; st.calls.set(ev.i, c); st.openCall.set(ev.g, ev.i); st.again.delete(ev.g); for (const n of ev.ns) st.st[ev.t][n - 1] = 1; st.called[ev.t] += ev.ns.length; }; break;
    }
    case 'keep': { const c = st.calls.get(ev.call); need(c && !c.done && c.g === ev.g && c.t === ev.t && c.ns.includes(ev.n), 'the number was not in that call'); book = () => { wake(c); c.kept = ev.n; take(ev.t, ev.n, ev.g, 'draw'); }; break; }
    case 'release': { const c = st.calls.get(ev.call); need(c && !c.done && now - c.at >= RULES.holdHours * 36e5, 'the call had not run out'); book = () => { wake(c); st.again.set(c.g, c.t); }; break; }
    case 'claim': {
      const mine = st.guildClaims.get(ev.g) ?? { n: 0, high: 0 }; secret(); need(place(ev.t, ev.n), 'no such place'); need(now - Date.parse(st.open.at) < RULES.claimDays * DAY, 'the time for old heroes is over');
      need(st.claimed[ev.t] < RULES.claimCap[ev.t], 'too many old heroes of this rarity'); need(mine.n < RULES.claimGuild && (ev.t < 3 || mine.high < RULES.claimHigh), 'too many old heroes for one guild');
      need(known || pickClaim(st, ev.reveal, ev) === ev.n, 'the secret and the nonce give another number');
      book = () => { spend(); st.claimed[ev.t]++; st.guildClaims.set(ev.g, { n: mine.n + 1, high: mine.high + (ev.t > 2 ? 1 : 0) }); take(ev.t, ev.n, ev.g, 'claim'); }; break;
    }
    case 'burn': {
      need(place(ev.t, ev.n) && st.st[ev.t][ev.n - 1] === 2 && st.owner.get(key(ev.t, ev.n)) === ev.g, 'the guild does not hold this number');
      if (ev.heir) need(Array.isArray(ev.heir) && place(ev.heir[0], ev.heir[1]) && key(ev.heir[0], ev.heir[1]) !== key(ev.t, ev.n) && st.owner.get(key(ev.heir[0], ev.heir[1])) === ev.g && st.st[ev.heir[0]][ev.heir[1] - 1] === 2, 'the guild does not hold the heir');
      book = () => { st.st[ev.t][ev.n - 1] = 3; st.held[ev.t]--; st.ash[ev.t]++; mark(ev.t, ev.n); if (ev.heir) { const h = key(...ev.heir), k = key(ev.t, ev.n); st.heir.set(k, h); st.fed.set(h, (st.fed.get(h) ?? 0) + 1 + (st.fed.get(k) ?? 0)); mark(...ev.heir); } }; break;
    }
    case 'pass': need(place(ev.t, ev.n) && st.st[ev.t][ev.n - 1] === 2 && st.owner.get(key(ev.t, ev.n)) === ev.g, 'the guild does not hold this number'); need(GUILD.test(ev.to ?? '') && ev.to !== ev.g && (ev.g === MARKET || ev.to === MARKET), 'a hero changes hands through the Market only');
      book = () => { const k = key(ev.t, ev.n); st.owner.set(k, ev.to); st.how.set(k, 'pass'); st.since.set(k, ev.i); mark(ev.t, ev.n); }; break;
    case 'rest': need(place(ev.t, ev.n) && st.st[ev.t][ev.n - 1] === 2 && st.owner.get(key(ev.t, ev.n)) === MARKET, 'the Market does not hold this number');
      book = () => { const k = key(ev.t, ev.n); st.st[ev.t][ev.n - 1] = 0; st.held[ev.t]--; st.asleep[ev.t]++; for (const m of [st.owner, st.how, st.since, st.fed]) m.delete(k); mark(ev.t, ev.n); }; break;
    case 'link': need(typeof ev.wallet === 'string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(ev.wallet) && typeof ev.sig === 'string', 'bad wallet'); book = () => { st.wallets.set(ev.g, ev.wallet); st.walletAt.set(ev.g, ev.i); }; break;
    case 'unlink': need(st.wallets.has(ev.g), 'no wallet was shown'); book = () => { st.wallets.delete(ev.g); st.walletAt.set(ev.g, ev.i); }; break;
    default: need(false, 'unknown kind of event');
  }
  if (dry) return;
  book(); st.i = ev.i; st.head = hash; st.at = ev.at;
}
/** Reads the record from its first line. Stops at the first line that breaks a rule and says which and why. */
export function replay(lines, st = freshState(), upTo = Infinity) {
  for (const line of lines) {
    if (st.i >= upTo) break; const at = st.i + 1;
    try { const b = bodyOf(line); need(b, 'the line is damaged'); need(sha(b.body) === b.hash, 'its text was changed'); apply(st, JSON.parse(b.body), b.hash); }
    catch (e) { return { ok: false, at, why: e.message, st }; }
  }
  return { ok: true, st };
}
/** Who holds what right now, as plain rows. */
export function rowsOf(st) {
  const rows = [];
  for (let t = 4; t >= 0; t--) for (let n = 1; n <= SUPPLY[t]; n++) if (st.st[t][n - 1] === 2 && st.owner.get(key(t, n)) !== MARKET) { const k = key(t, n), g = st.owner.get(k); rows.push({ rarity: TIERS[t], number: n, character: hidOf(t, n), guild: g, wallet: st.wallets.get(g) ?? '', came_by: st.how.get(k) === 'claim' ? 'first age' : st.how.get(k) === 'pass' ? 'market' : 'chest', since_event: st.since.get(k), burned_for_it: st.fed.get(k) ?? 0 }); }
  return rows;
}
