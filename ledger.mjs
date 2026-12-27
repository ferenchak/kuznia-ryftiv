// The devnet record of the ten thousand: who called which number, what burned, what still sleeps. One file, one process.
//
// What it proves: no number is held twice, the total can only fall, and every draw follows from a secret that was fixed before
// the first draw and from a number the player's own device chose. Anyone can check that with shared/record.mjs.
// What it can NOT prove: that a key was earned (keys live in the player's browser), that the operator did not play himself knowing
// the secrets, or that the operator did not withhold a draw. It is not a blockchain and must never be described as one.
//
// Storage: LEDGER_DIR, or /data/ledger where the Railway volume is, or ./data. Exactly ONE server may write to it: keep one replica.
//   ledger.jsonl  the record, only ever added to, flushed to disk before a player hears the answer
//   secrets.json  the secrets of draws to come. Whoever reads it knows them. Never served, never logged
//   near.json     how much each address asked for, under salted marks: no address is written down. Never served
//   sign.pem      the key that signs the head and the snapshots
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, sign, verify } from 'node:crypto';
import { closeSync, existsSync, fstatSync, fsyncSync, ftruncateSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import bs58 from 'bs58';
import { callerOf } from './client.mjs';
import { openGate } from './gate106.mjs';
import { GATE } from './mode106.mjs';
import { countOf, hidOf, placesText, SUPPLY } from './shared/places.mjs';
import { apply, freshState, key, lineOf, MARKET, pickCall, pickClaim, replay, rowsOf, RULES, sha, TIERS } from './shared/record.mjs';

const DAY = 864e5, HEX32 = /^[0-9a-f]{32}$/;
/** A guild's key costs nothing to make, so what counts is the address. Families and phone networks share one: 24 is two full guilds a day. */
export const LIMITS = { guildDay: 12, /** v100: a week brings about two heroes to the keenest base, so ten times that is no longer play */ guildWeek: 20, ipDay: 24, worldDay: 500, /** calls waiting for a choice */ ipOpen: 8, worldOpen: 300, /** first-age heroes, over the whole thirty days */ ipClaim: 5, ipClaimHigh: 1, /** wallets shown a day; hiding one is always allowed */ guildLinks: 3, ipLinks: 6, /** old snapshots made again, for everybody together */ shotMinute: 10, /** v114: heroes bought from the Market's shelf, a base in seven days and an address a day */ buyWeek: 2, ipBuy: 4, /** how many the Market keeps on its shelf by itself, and the most that stand there */ shelf: 4, shelfMost: 12, postMinute: 30, getMinute: 240, body: 4096 };
export const linkText = (id, g, wallet) => `Riftforge devnet record\nShow this wallet next to the heroes of guild ${g}.\nWallet: ${wallet}\nRecord: ${id}\nThis is public. It moves no funds.`;
class Refusal extends Error { constructor(status, code, text) { super(text); this.status = status; this.code = code; } }
const no = (status, code, text) => { throw new Refusal(status, code, text); };
const chain = (seed, len) => { const s = Array(len + 1); s[len] = seed; for (let i = len; i > 0; i--) s[i - 1] = createHash('sha256').update(s[i]).digest('hex'); return s; };

export function openLedger(opt = {}) {
  const L = { ...LIMITS, ...opt.limits }, clock = opt.now ?? Date.now, len = opt.secrets ?? 20000;
  const dir = opt.dir ?? process.env.LEDGER_DIR ?? (existsSync('/data') ? '/data/ledger' : join(process.cwd(), 'data'));
  // On Railway without its volume the disk is thrown away at each deploy: a record opened there would be a lie.
  if (!opt.dir && process.env.RAILWAY_ENVIRONMENT_NAME && !process.env.LEDGER_DIR && !existsSync('/data')) throw new Error('no volume at /data, the record stays closed');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const FILE = join(dir, 'ledger.jsonl'), SECRETS = join(dir, 'secrets.json'), PEM = join(dir, 'sign.pem'), NEAR = join(dir, 'near.json');
  const put = (f, text) => { const fd = openSync(`${f}.new`, 'w', 0o600); try { writeSync(fd, text); fsyncSync(fd); } finally { closeSync(fd); } renameSync(`${f}.new`, f); const d = openSync(dir, 'r'); try { fsyncSync(d); } finally { closeSync(d); } };
  const pem = process.env.LEDGER_KEY?.replace(/\\n/g, '\n');
  if (!pem && !existsSync(PEM)) put(PEM, generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }));
  const priv = createPrivateKey(pem || readFileSync(PEM)), pub = createPublicKey(priv).export({ type: 'spki', format: 'der' }).toString('base64');
  const signed = text => sign(null, Buffer.from(text), priv).toString('base64');

  // ---------- reading what is there ----------
  const st = freshState(); let lines = [], size = 0, shut = '', fd = 0, bank = [], secrets = [];
  const close = why => { if (!shut) { shut = why; console.error('ledger: read only:', why); } };
  const raw = existsSync(FILE) ? readFileSync(FILE) : Buffer.alloc(0);
  let good = raw.lastIndexOf(10) + 1;
  if (good < raw.length) { // a line cut short by a crash: nobody was told about it, so it is set aside and dropped
    writeFileSync(join(dir, `torn-${clock()}.txt`), raw.subarray(good), { mode: 0o600 }); console.error(`ledger: dropped a torn last line of ${raw.length - good} bytes`);
  }
  lines = raw.subarray(0, good).toString('utf8').split('\n').filter(Boolean); size = good;
  const r = replay(lines, st);
  if (!r.ok) { close(`event ${r.at}: ${r.why}`); lines = lines.slice(0, st.i + 1); }
  const evs = lines.map(l => JSON.parse(l)), dayOf = t => Math.floor(t / DAY);
  let today = { d: -1, world: 0, guild: new Map(), links: new Map() };
  const count = ev => { if (ev.op !== 'call' && ev.op !== 'link') return; /* first-age claims have caps of their own */ const d = dayOf(Date.parse(ev.at)); if (d !== today.d) today = { d, world: 0, guild: new Map(), links: new Map() }; if (ev.op === 'link') { today.links.set(ev.g, (today.links.get(ev.g) ?? 0) + 1); return; } today.world++; today.guild.set(ev.g, (today.guild.get(ev.g) ?? 0) + 1); };
  evs.forEach(count);

  // ---------- writing ----------
  const now = () => new Date(Math.max(clock(), st.at ? Date.parse(st.at) : 0)).toISOString();
  function append(ev) {
    if (shut) no(503, 'closed', 'The record is closed for writing. Nothing was changed.');
    const full = { i: st.i + 1, at: now(), ...ev, prev: st.head }, { line, hash } = lineOf(full); apply(st, full, hash, true);
    const buf = Buffer.from(`${line}\n`);
    try {
      if (fstatSync(fd).size !== size) throw new Error('someone else wrote to the file');
      let o = 0; while (o < buf.length) o += writeSync(fd, buf, o); fsyncSync(fd);
    } catch (e) { try { if (e.message !== 'someone else wrote to the file') { ftruncateSync(fd, size); fsyncSync(fd); } } catch { /* the next start drops the torn line */ } close(e.message); no(503, 'closed', 'The record could not be written. Nothing was changed.'); }
    size += buf.length; apply(st, full, hash); const done = { ...full, hash }; evs.push(done); lines.push(line); count(done); headCache = null; return done;
  }
  const newBank = () => { const seed = randomBytes(32).toString('hex'), s = chain(seed, len); secrets.push({ seed, len, root: s[0] }); put(SECRETS, JSON.stringify(secrets)); bank = s; return s[0]; };
  /** v106: on the test server the first chest of a base asks for a wallet, one base a wallet. */
  const door = (opt.gate ?? GATE) ? openGate({ dir, record: () => st.id }) : null, woke = g => evs.some(e => e.op === 'call' && e.g === g);
  let headCache = null, placesCache = { i: -2, t: '' };
  if (!shut) {
    try {
      secrets = existsSync(SECRETS) ? JSON.parse(readFileSync(SECRETS, 'utf8')) : [];
      if (lines.length) { for (const x of [...secrets].reverse()) { const s = chain(x.seed, x.len); if (s[st.k] === st.root) { bank = s; break; } } if (!bank.length) throw new Error('the secrets of this record are missing'); }
      else if (secrets.length && !existsSync(FILE)) throw new Error('the record is missing but its secrets are here: put the file back, or empty the directory to open a new record');
      if (good < raw.length) { const f = openSync(FILE, 'r+'); ftruncateSync(f, good); fsyncSync(f); closeSync(f); }
      fd = openSync(FILE, 'a', 0o600);
      if (!lines.length) { append({ op: 'open', id: `devnet-${randomBytes(5).toString('hex')}`, supply: SUPPLY, rules: RULES, places: sha(placesText()), root: newBank(), len, key: pub }); put(PEM + '.pub', pub); }
    } catch (e) { close(e.message); }
  }
  /** The secret of the next draw. A new chain of secrets is promised in the record before any of it is used. */
  const nextSecret = () => { if (shut) no(503, 'closed', 'The record is closed for writing. Nothing was changed.'); if (!st.left) append({ op: 'root', root: newBank(), len }); return { k: st.k + 1, reveal: bank[st.k + 1] }; };
  const release = () => { const t = clock(); for (const i of [...st.openCall.values()]) { const c = st.calls.get(i); if (t - c.at >= RULES.holdHours * 36e5) append({ op: 'release', call: i }); } };

  // ---------- limits ----------
  let minute = { m: 0, n: new Map() }, shotsMade = { m: 0, n: 0 };
  // What each address did is kept through a restart, or every new version of the game would open the gates again.
  const plain = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}); let near = {}; try { near = plain(JSON.parse(readFileSync(NEAR, 'utf8'))); } catch { /* none yet */ }
  near = { salt: /^[0-9a-f]{32}$/.test(near.salt) ? near.salt : randomBytes(16).toString('hex'), d: near.d | 0, calls: plain(near.calls), links: plain(near.links), buys: plain(near.buys), open: plain(near.open), first: plain(near.first) };
  const keepNear = () => { try { put(NEAR, JSON.stringify(near)); } catch (e) { console.error('ledger: limits not saved:', e.message); } };
  const waits = i => { const c = st.calls.get(i); return !!c && !c.done; };
  const freshDay = () => { const d = dayOf(clock()); if (near.d === d) return; near.d = d; near.calls = {}; near.links = {}; near.buys = {}; near.open = Object.fromEntries(Object.entries(near.open).filter(([, l]) => l.some(waits))); if (st.open && clock() - Date.parse(st.open.at) >= RULES.claimDays * DAY) near.first = {}; };
  const who = ip => createHash('sha256').update(near.salt).update(String(ip)).digest('base64').slice(0, 16);
  const slow = (ip, kind, max) => { const m = Math.floor(clock() / 6e4); if (m !== minute.m) minute = { m, n: new Map() }; const k = kind + who(ip), n = (minute.n.get(k) ?? 0) + 1; minute.n.set(k, n); if (n > max) no(429, 'slow', 'Too many questions in one minute. Wait a moment.'); };
  /** Heroes a guild woke in the six days before today. */
  const weekOf = (g, d) => { let n = 0; for (let i = evs.length; i--;) { const x = dayOf(Date.parse(evs[i].at)); if (x <= d - 7) break; if (x < d && evs[i].op === 'call' && evs[i].g === g) n++; } return n; };
  /** May this guild, from this address, wake one more? Answers with what to note down once it is written. */
  function gate(g, ip) {
    freshDay(); const d = near.d, w = ip && who(ip), mine = today.d === d ? today.guild.get(g) ?? 0 : 0, all = today.d === d ? today.world : 0, here = near.calls[w] ?? 0, open = (near.open[w] ?? []).filter(waits);
    if (mine >= L.guildDay) no(429, 'guild-day', `A guild can wake at most ${L.guildDay} heroes a day. Your key is safe, come back tomorrow.`);
    if (mine + weekOf(g, d) >= L.guildWeek) no(429, 'guild-week', `A guild can wake at most ${L.guildWeek} heroes a week. Your key is safe, come back in a few days.`);
    if (w && here >= L.ipDay) no(429, 'ip-day', 'Too many heroes were called from this connection today. Your key is safe, come back tomorrow.');
    if (w && open.length >= L.ipOpen) no(429, 'ip-open', 'Too many calls from this connection wait for a choice. Your key is safe, try again when some are settled.');
    if (all >= L.worldDay) no(429, 'world-day', `The record wakes at most ${L.worldDay} heroes a day, and today's are gone. Your key is safe, come back tomorrow.`);
    if (st.openCall.size >= L.worldOpen) no(429, 'world-open', 'Too many heroes stand waiting for a choice. Your key is safe, try again later.');
    return i => { if (!w) return; near.calls[w] = here + 1; near.open[w] = [...open, i]; keepNear(); };
  }

  // ---------- the Market's shelf (v114) ----------
  const shelf = () => { const l = []; for (const [k, o] of st.owner) if (o === MARKET) { const [t, n] = k.split('-').map(Number); if (st.st[t][n - 1] === 2) l.push({ t, n, i: st.since.get(k) }); } return l.sort((a, b) => b.t - a.t || a.i - b.i); };
  /** Did this base bring this number to the Market, and has not had it since? */
  const sold = (g, k) => evs[(st.trail.get(k) ?? []).findLast(i => evs[i].op === 'pass' && (evs[i].g === g || evs[i].to === g))]?.g === g;
  /** A full shelf: the one of the lowest rarity that stands there longest goes back to sleep. */
  const trim = () => { for (let l = shelf(); l.length > L.shelfMost; l = shelf()) { const t = Math.min(...l.map(x => x.t)), x = l.filter(y => y.t === t)[0]; append({ op: 'rest', t: x.t, n: x.n }); } };
  /** A shelf nobody has filled: the Market opens a chest of its own, by the same draw as everybody, four at the start and then one a day. */
  function stock() {
    if (shut || !st.open) return; for (;;) {
      const mine = evs.filter(e => e.op === 'call' && e.g === MARKET), last = mine.at(-1), open = st.openCall.get(MARKET); let c = open;
      if (c === undefined) { if (shelf().length >= L.shelf || (mine.length >= L.shelf && clock() - Date.parse(last.at) < DAY)) return; const nonce = randomBytes(16).toString('hex'), s = nextSecret(), p = pickCall(st, s.reveal, { g: MARKET, nonce, k: s.k }); if (!p) return; c = append({ op: 'call', g: MARKET, nonce, ...s, ...p }).i; }
      const x = st.calls.get(c); append({ op: 'keep', g: MARKET, call: c, t: x.t, n: x.ns[0] });
    }
  }

  // ---------- what players ask for (all of it runs without a pause between the check and the write, so two requests can not cross) ----------
  const callView = c => ({ id: String(c.i), t: c.t, ns: c.ns, kept: c.kept, until: new Date(c.at + RULES.holdHours * 36e5).toISOString() });
  const placeView = (t, n) => { const k = key(t, n); return { t, n, i: st.since.get(k), how: st.how.get(k) }; };
  const DO = {
    call(g, b, ip) {
      if (!HEX32.test(b.nonce ?? '')) no(400, 'bad', 'That arrived damaged. Try again.');
      release();
      const seen = st.nonces.get(`${g}:${b.nonce}`); if (seen !== undefined) { const c = st.calls.get(seen); if (!c) no(409, 'nonce', 'This nonce was used for something else.'); return callView(c); }
      const open = st.openCall.get(g); if (open !== undefined) return callView(st.calls.get(open));
      if (door && !door.has(g) && !woke(g)) no(403, 'wallet-first', 'On this test server the first chest asks for a wallet. Nothing was spent.');
      const pass = gate(g, ip), s = nextSecret(), p = pickCall(st, s.reveal, { g, nonce: b.nonce, k: s.k });
      if (!p) no(410, 'empty', 'Nobody is left to call. Every one of the ten thousand is awake or gone.');
      const ev = append({ op: 'call', g, nonce: b.nonce, ...s, ...p }); pass(ev.i); return callView(st.calls.get(ev.i));
    },
    /** v106: the wallet's word for the first chest. The record itself says nothing of it. */
    first(g, b) {
      if (!door) return { ok: true }; const why = door.take(g, b.wallet, b.sig); if (!why) return { ok: true };
      return why === 'used' ? no(409, 'wallet-used', 'This wallet has already opened the first chest of another base. One wallet, one first chest.') : no(401, 'wallet', 'The wallet did not sign this.');
    },
    keep(g, b) {
      const c = st.calls.get(Number(b.call)); if (!c || c.g !== g) no(404, 'no-call', 'The record does not know this call.');
      if (c.kept) return placeView(c.t, c.kept); // the answer got lost, or another device was faster: what was kept stays kept
      release(); if (c.done) no(410, 'expired', 'This call ran out after 48 hours and its heroes went back to sleep. Call again, it costs nothing.');
      if (!c.ns.includes(b.n)) no(400, 'bad', 'This number did not answer the call.');
      // v57: a chest brings one hero. The first number of the draw is the one, whatever an old page asks for.
      // v92: a guild's first four numbers go to somebody it does not have yet (every guild starts with Bor), if the draw of three holds one. Still not the page's choice.
      const met = new Set(['bor']); let own = 0; for (const [k, o] of st.owner) if (o === g) { own++; met.add(hidOf(...k.split('-').map(Number))); }
      const n = (own < 4 ? c.ns.find(x => !met.has(hidOf(c.t, x))) : 0) || c.ns[0];
      append({ op: 'keep', g, call: c.i, t: c.t, n }); return placeView(c.t, n);
    },
    claim(g, b, ip) {
      if (door) no(410, 'over', 'On the test server nobody brings heroes from the first age.');
      if (!HEX32.test(b.nonce ?? '') || !Number.isInteger(b.t) || !SUPPLY[b.t] || typeof b.hid !== 'string') no(400, 'bad', 'That arrived damaged. Try again.');
      const seen = st.nonces.get(`${g}:${b.nonce}`); if (seen !== undefined) { const e = evs[seen]; if (e.op !== 'claim') no(409, 'nonce', 'This nonce was used for something else.'); return placeView(e.t, e.n); }
      const mine = st.guildClaims.get(g) ?? { n: 0, high: 0 };
      if (clock() - Date.parse(st.open.at) >= RULES.claimDays * DAY) no(410, 'over', 'The thirty days for heroes from the first age are over.');
      if (mine.n >= RULES.claimGuild) no(409, 'guild-cap', `A guild can bring in at most ${RULES.claimGuild} heroes from the first age.`);
      if (b.t > 2 && mine.high >= RULES.claimHigh) no(409, 'guild-high', 'A guild can bring in one hero above Rare from the first age.');
      if (st.claimed[b.t] >= RULES.claimCap[b.t]) no(409, 'cap', 'All places kept for first-age heroes of this rarity are taken.');
      freshDay(); const w = ip && who(ip), here = near.first[w] ?? [0, 0];
      if (w && here[0] >= L.ipClaim) no(429, 'ip-claim', `At most ${L.ipClaim} heroes from the first age can come from one connection.`);
      if (w && b.t > 2 && here[1] >= L.ipClaimHigh) no(429, 'ip-claim', 'One hero above Rare from the first age can come from one connection.');
      const s = nextSecret(), n = pickClaim(st, s.reveal, { g, nonce: b.nonce, k: s.k, t: b.t, hid: b.hid });
      if (!n) no(409, 'none', 'No place of this rarity is this hero.');
      append({ op: 'claim', g, nonce: b.nonce, ...s, t: b.t, hid: b.hid, n }); if (w) { near.first[w] = [here[0] + 1, here[1] + (b.t > 2 ? 1 : 0)]; keepNear(); } return placeView(b.t, n);
    },
    burn(g, b) {
      const P = x => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && Number.isInteger(x[1]) && !!hidOf(x[0], x[1]);
      if (!Array.isArray(b.gone) || !b.gone.length || b.gone.length > 60 || !b.gone.every(P)) no(400, 'bad', 'That arrived damaged. Try again.');
      const holds = (t, n) => st.owner.get(key(t, n)) === g && st.st[t][n - 1] === 2, heir = P(b.heir) && holds(...b.heir) ? b.heir : undefined, done = [], not = [];
      for (const [t, n] of b.gone) {
        if (st.owner.get(key(t, n)) === g && st.st[t][n - 1] === 3) { done.push([t, n]); continue; }
        if (!holds(t, n) || (heir && key(...heir) === key(t, n))) { not.push([t, n]); continue; }
        append({ op: 'burn', g, t, n, ...(heir ? { heir } : {}) }); done.push([t, n]);
      }
      return { done, not };
    },
    /** v114: a hero goes to the Market's shelf. Asked twice, it is sold once. What is paid for it is gold in the player's save: the record knows nothing of prices. */
    sell(g, b) {
      if (!Number.isInteger(b.t) || !Number.isInteger(b.n) || !hidOf(b.t, b.n)) no(400, 'bad', 'That arrived damaged. Try again.'); const k = key(b.t, b.n);
      if (st.owner.get(k) === g && st.st[b.t][b.n - 1] === 2) { append({ op: 'pass', g, t: b.t, n: b.n, to: MARKET }); trim(); return { t: b.t, n: b.n }; }
      if (!sold(g, k)) no(409, 'not-yours', 'The record does not know this hero as yours.'); return { t: b.t, n: b.n };
    },
    /** v114: one of those on the shelf goes to a base. The first who asks has it. */
    buy(g, b, ip) {
      if (!Number.isInteger(b.t) || !Number.isInteger(b.n) || !hidOf(b.t, b.n)) no(400, 'bad', 'That arrived damaged. Try again.'); const k = key(b.t, b.n), own = st.owner.get(k);
      if (own === g && st.how.get(k) === 'pass' && st.st[b.t][b.n - 1] === 2) return placeView(b.t, b.n); if (own !== MARKET) no(409, 'taken', 'Somebody was faster. This hero is with another base now.');
      if (!woke(g)) no(403, 'first-chest', 'Open your first Hero chest before you buy a hero.');
      freshDay(); const w = ip && who(ip), here = near.buys[w] ?? 0; let n = 0; for (let i = evs.length; i-- && clock() - Date.parse(evs[i].at) < 7 * DAY;) if (evs[i].op === 'pass' && evs[i].to === g) n++;
      if (n >= L.buyWeek) no(429, 'buy-week', `A base can buy at most ${L.buyWeek} heroes in seven days.`); if (w && here >= L.ipBuy) no(429, 'ip-day', 'Too many heroes were bought from this connection today. Come back tomorrow.');
      append({ op: 'pass', g: MARKET, t: b.t, n: b.n, to: g }); if (w) { near.buys[w] = here + 1; keepNear(); } return placeView(b.t, b.n);
    },
    link(g, b, ip) {
      const had = st.walletAt.get(g) ?? 0; if (b.last !== had) no(409, 'stale', 'The record has moved on. Try again.');
      if (b.wallet === null) { if (st.wallets.has(g)) append({ op: 'unlink', g }); return guildView(g); }
      let ok = false; try { const pk = bs58.decode(b.wallet), sg = bs58.decode(b.sig); ok = pk.length === 32 && verify(null, Buffer.from(linkText(st.id, g, b.wallet)), createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), pk]), format: 'der', type: 'spki' }), sg); } catch { /* not a wallet or not a signature */ }
      if (!ok) no(401, 'wallet', 'The wallet did not sign this.');
      if (st.wallets.get(g) === b.wallet) return guildView(g);
      if (!guildView(g).holds.length) no(409, 'no-hero', 'A wallet stands next to heroes. Your guild holds none with a number yet.');
      freshDay(); const w = ip && who(ip), here = near.links[w] ?? 0;
      if ((today.d === near.d ? today.links.get(g) ?? 0 : 0) >= L.guildLinks || (w && here >= L.ipLinks)) no(429, 'link-day', 'The wallet was changed too often today. Come back tomorrow. Hiding it is always possible.');
      append({ op: 'link', g, wallet: b.wallet, sig: b.sig }); if (w) { near.links[w] = here + 1; keepNear(); }
      return guildView(g);
    },
  };

  // ---------- what anyone can read ----------
  const head = () => headCache ??= (h => ({ ...h, sig: signed(`${h.id}|${h.i}|${h.hash}`) }))({ id: st.id, i: st.i, hash: st.head, at: st.at });
  function worldView() {
    const left = Date.parse(st.open.at) + RULES.claimDays * DAY - clock(), d = dayOf(clock());
    return { id: st.id, opened: st.open.at, supply: SUPPLY, asleep: st.asleep, called: st.called, held: st.held, ash: st.ash, drawn: st.drawn, guilds: new Set([...st.owner.values()].filter(g => g !== MARKET)).size, shelf: shelf(), today: today.d === d ? today.world : 0, limits: { guild: L.guildDay, world: L.worldDay },
      firstAge: { open: left > 0, until: new Date(Date.parse(st.open.at) + RULES.claimDays * DAY).toISOString(), taken: st.claimed, of: RULES.claimCap }, recent: evs.slice(-20).reverse().filter(e => e.op !== 'release' && e.op !== 'root').map(pub1), head: head(), key: st.open.key, closed: !!shut };
  }
  const pub1 = e => ({ i: e.i, at: e.at, op: e.op, ...(e.g ? { g: e.g } : {}), ...(e.t !== undefined ? { t: e.t } : {}), ...(e.n ? { n: e.n } : {}), ...(e.ns ? { ns: e.ns } : {}), ...(e.heir ? { heir: e.heir } : {}), ...(e.to ? { to: e.to } : {}) });
  /** Everything the record knows of one number, or null when there is no such number. */
  function placeRecord(t, n) {
    const hid = hidOf(t, n); if (!hid || !st.open) return null; const k = key(t, n), kin = { of: countOf(hid, t), asleep: 0, held: 0, ash: 0 };
    for (let q = 1; q <= SUPPLY[t]; q++) if (hidOf(t, q) === hid) kin[['asleep', 'asleep', 'held', 'ash'][st.st[t][q - 1]]]++;
    const w = st.st[t][n - 1], g = w > 1 ? st.owner.get(k) : null, since = st.since.get(k), heir = st.heir.get(k)?.split('-').map(Number) ?? null, trail = (st.trail.get(k) ?? []).map(i => pub1(evs[i]));
    return { record: st.id, t, n, rarity: TIERS[t], hid, state: ['asleep', 'asleep', 'held', 'ash'][w], guild: g, how: w > 1 ? st.how.get(k) : null, event: since ?? null, /** the line it was drawn on, also after it changed hands */ drawn: w > 1 ? (st.trail.get(k) ?? []).findLast(i => evs[i].op === 'keep' || evs[i].op === 'claim') ?? null : null, onSale: g === MARKET, since: since !== undefined ? evs[since].at : null, ashAt: w === 3 ? trail.findLast(e => e.op === 'burn' && e.n === n && e.t === t).at : null, heir, burnedFor: st.fed.get(k) ?? 0, kin, trail };
  }
  function guildView(g) {
    const holds = [], ash = []; for (const [k, o] of st.owner) if (o === g) { const [t, n] = k.split('-').map(Number); (st.st[t][n - 1] === 2 ? holds : ash).push({ t, n, i: st.since.get(k), how: st.how.get(k), ...(st.how.get(k) === 'claim' ? { nonce: evs[st.since.get(k)].nonce } : {}) }); }
    const open = st.openCall.get(g); const gave = [...new Set(evs.filter(e => e.op === 'pass' && e.g === g && g !== MARKET).map(e => key(e.t, e.n)))].filter(k => st.owner.get(k) !== g).map(k => { const [t, n] = k.split('-').map(Number); return { t, n }; });
    return { id: st.id, guild: g, holds, ash, sold: gave, call: open === undefined ? null : callView(st.calls.get(open)), wallet: st.wallets.get(g) ?? null, walletAt: st.walletAt.get(g) ?? 0, claims: st.guildClaims.get(g) ?? { n: 0, high: 0 } };
  }
  const shots = new Map();
  /** All holders as they stood after event `at`. The same `at` gives the same bytes for ever. */
  function snapshot(at) {
    let s = shots.get(at); if (s) return s;
    let v = st; if (at < st.i) {
      const m = Math.floor(clock() / 6e4); if (shotsMade.m !== m) shotsMade = { m, n: 0 }; if (++shotsMade.n > L.shotMinute) no(429, 'slow', 'Too many old lists were asked for in this minute. Wait a moment.');
      v = freshState(); for (let i = 0; i <= at; i++) apply(v, evs[i], evs[i].hash, false, true); }
    const rows = rowsOf(v);
    const body = JSON.stringify({ game: 'Riftforge', kind: 'holders', network: 'devnet prototype', note: 'A list of who holds which hero. No reward is promised for it.', record: st.id, event: at, hash: v.head, time: v.at, count: rows.length, holders: rows });
    const cols = ['rarity', 'number', 'character', 'guild', 'wallet', 'came_by', 'since_event', 'burned_for_it'], csv = `${cols.join(',')}\n${rows.map(x => cols.map(c => x[c]).join(',')).join('\n')}\n`;
    s = { json: `${body.slice(0, -1)},"sig":"${signed(body)}"}`, csv, csvSig: signed(csv) }; shots.set(at, s); if (shots.size > 6) shots.delete(shots.keys().next().value); return s;
  }

  // ---------- HTTP ----------
  /** Answers everything under /api/ledger. Returns false when the address is not its own. */
  async function handle(req, res) {
    const u = new URL(req.url || '/', 'http://x'), path = u.pathname; if (path !== '/api/ledger' && !path.startsWith('/api/ledger/')) return false;
    const say = (status, body, type = 'application/json; charset=utf-8', more = {}) => { const b = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)); res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-length': b.length, ...(req.method === 'POST' ? {} : { 'access-control-allow-origin': '*' }), ...more }).end(b); return true; };
    try {
      const ip = opt.ip?.(req) ?? callerOf(req), part = path.slice(12).split('/').filter(Boolean);
      if (req.method === 'POST') {
        slow(ip, 'p', L.postMinute); const act = DO[part[0]] && Object.hasOwn(DO, part[0]) && part.length === 1 ? DO[part[0]] : no(404, 'path', 'No such address.');
        const chunks = []; let n = 0; for await (const c of req) { n += c.length; if (n > L.body) no(413, 'big', 'That is too long. Make it shorter.'); chunks.push(c); } const raw = Buffer.concat(chunks);
        const pk = Buffer.from(String(req.headers['x-rf-key'] ?? ''), 'base64url'), sg = Buffer.from(String(req.headers['x-rf-sig'] ?? ''), 'base64url'); let ok = false;
        try { ok = pk.length === 65 && sg.length === 64 && verify('sha256', Buffer.concat([Buffer.from(`riftforge|${st.id}|${path}|`), raw]), { key: createPublicKey({ key: Buffer.concat([Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex'), pk]), format: 'der', type: 'spki' }), dsaEncoding: 'ieee-p1363' }, sg); } catch { /* not a key */ }
        if (!ok) no(401, 'sig', 'The guild\'s signature does not fit.');
        let b; try { b = JSON.parse(raw.toString('utf8')); } catch { b = null; } if (!b || typeof b !== 'object' || Array.isArray(b)) no(400, 'bad', 'That arrived damaged. Try again.');
        return say(200, act(createHash('sha256').update(pk).digest('hex').slice(0, 16), b, ip));
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') no(405, 'method', 'Only GET and POST.');
      if (part[0] === 'status' && part.length === 1) return say(shut || !st.open ? 503 : 200, { closed: !!shut || !st.open, lines: st.i + 1 }); // for a monitor: 503 while nothing can be written
      slow(ip, 'g', L.getMinute); if (!st.open) no(503, 'closed', 'The record can not be read.');
      const whole = (name, def) => { const v = u.searchParams.get(name); if (v === null) return def; if (!/^\d{1,9}$/.test(v)) no(400, 'bad', `${name} must be a whole number.`); return +v; };
      switch (part[0]) {
        case undefined: return say(200, worldView());
        case 'head': { const at = whole('at', st.i); if (at > st.i) no(404, 'later', 'No such event yet.'); return say(200, { ...head(), ...(at < st.i ? { at_event: at, at_hash: evs[at].hash } : { at_event: st.i, at_hash: st.head }) }); }
        case 'hero': { const t = /^[0-4]$/.test(part[1]) ? +part[1] : TIERS.indexOf(part[1]), v = /^\d{1,4}$/.test(part[2] ?? '') ? placeRecord(t, +part[2]) : null; return v ? say(200, v) : no(404, 'number', 'There is no such number.'); }
        case 'guild': return /^[0-9a-f]{16}$/.test(part[1] ?? '') ? say(200, guildView(part[1])) : no(400, 'bad', 'A guild\'s code has 16 letters and digits.');
        case 'log': { const from = whole('from', 0), some = lines.slice(from, from + 1000); return say(200, some.length ? `${some.join('\n')}\n` : '', 'application/x-ndjson; charset=utf-8', { 'x-events': String(lines.length), 'access-control-expose-headers': 'x-events' }); }
        case 'places': { if (placesCache.i !== st.i) placesCache = { i: st.i, t: st.st.map(x => Array.from(x, v => (v === 1 ? 0 : v)).join('')).join('\n') }; return say(200, placesCache.t, 'text/plain; charset=utf-8'); }
        case 'snapshot.json': case 'snapshot.csv': { slow(ip, 's', 20); const at = whole('at', st.i); if (at > st.i) no(404, 'later', 'No such event yet.'); const s = snapshot(at); return part[0].endsWith('csv') ? say(200, s.csv, 'text/csv; charset=utf-8', { 'x-record-event': String(at), 'x-record-signature': s.csvSig, 'content-disposition': `attachment; filename="riftforge-holders-${at}.csv"` }) : say(200, s.json); }
        default: return no(404, 'path', 'No such address.');
      }
    } catch (e) {
      if (!(e instanceof Refusal)) console.error('ledger:', e);
      if (res.headersSent) { res.destroy(); return true; }
      return say(e.status ?? 500, { error: e.code ?? 'server', text: e instanceof Refusal ? e.message : 'The record had an accident. Nothing was changed.' });
    }
  }
  const timer = setInterval(() => { if (!shut) try { release(); if (opt.stock) stock(); } catch (e) { console.error('ledger:', e.message); } }, 36e5); timer.unref();
  if (opt.stock) try { stock(); } catch (e) { console.error('ledger:', e.message); }
  return { handle, placeRecord, shelf, stock, guild: guildView, world: () => (st.open ? worldView() : null), do: DO, snapshot, get lines() { return lines; }, get closed() { return shut; }, state: st, dir, stop() { clearInterval(timer); if (fd) closeSync(fd); fd = 0; shut ||= 'stopped'; } };
}

let one = null, tried = false;
/** The record of this server, opened at first use; null when it can not be opened. */
export function ledger() { if (!tried) { tried = true; try { one = openLedger({ stock: true }); console.log(`ledger: ${one.dir}, ${one.lines.length} events${one.closed ? ', read only' : ''}`); } catch (e) { console.error('ledger: closed:', e.message); } } return one; }
/** What the record knows of one number (rarity 0 to 4, number from 1), or null when it is unknown or the record can not be read. */
export const placeRecord = (t, n) => { try { return ledger()?.placeRecord(t, n) ?? null; } catch { return null; } };
export async function handleLedger(req, res) {
  if (!/^\/api\/ledger(\/|\?|$)/.test(req.url || '')) return false; const l = ledger(); if (l) return l.handle(req, res);
  res.writeHead(503, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end('{"error":"closed","closed":true,"text":"The record can not be reached."}'); return true;
}
