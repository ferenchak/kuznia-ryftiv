// v71: what a save is worth, counted by the server from the save itself (saves.mjs). Plain JavaScript without the game's state.
// The numbers repeat those of the page: heroPower in src/main.ts, skills.ts, flames.ts, relics.ts, data.ts, upgrades.ts, econ55.ts.
// tests/saves71.test.mjs holds them against the sources, so a price changed there and forgotten here fails the test.
import { hidOf } from './places.mjs';

const int = (x, max) => { const n = Math.floor(Number(x)); return n > 0 ? Math.min(n, max) : 0; };
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const list = (x, max) => (Array.isArray(x) ? x.slice(0, max).filter(e => e && typeof e === 'object') : []);
const sum = (n, f) => { let a = 0; for (let i = 1; i <= n; i++) a += f(i); return a; };

export const TIER_POW = [0, 6, 14, 26, 42], GROW = [2, 3, 4, 6, 8], STEP_MAX = 10, STATS = ['atk', 'hp', 'crit', 'aspd', 'mspd'];
export const FIRE_AT = [1, 3, 6, 10, 20], /** before v83, in a save not yet opened since */ FIRE_OLD = [2, 6, 15, 35, 80], FLAME_POW = [8, 12, 20, 30, 50], RELIC_POW = [1, 1, 2, 3, 5];
/** Finished relic sets that add power, by set number. */
export const SET_POW = { 1: 4, 4: 4, 6: 4, 8: 4, 10: 4, 13: 4, 15: 8, 17: 8, 18: 10 };
export const KEEP_GOLD = { 6: 2400, 7: 3200, 8: 4200, 9: 5400, 10: 7000 };
const TRADES = ['warden', 'smith', 'medic', 'hacker', 'oracle', 'scout', 'hunter'];
export const MAX = { lvl: 33, base: 120, ember: 200, item: 260, heroes: 400, items: 3000 };

const relicRarity = id => (Math.floor(id / 5) < 14 ? [0, 0, 1, 2, 3] : [1, 1, 2, 3, 4])[id % 5];
function relics(s) {
  const own = obj(s.relics), has = i => int(own[i]?.[0], 1) > 0; let p = 0;
  for (let i = 0; i < 100; i++) { const lv = has(i) ? int(own[i][1], 5) : 0; if (lv) p += Math.round(RELIC_POW[relicRarity(i)] * (1 + 0.5 * (lv - 1))); }
  for (const [set, v] of Object.entries(SET_POW)) if ([0, 1, 2, 3, 4].every(j => has(set * 5 + j))) p += v; return p;
}
const itemPower = it => { const p = int(it.power, MAX.item), n = int(it.plus, 10); return p + Math.max(n, Math.round(p * 0.08 * n)) + 4 * int(it.heat, 10); };
const guard = (h, now) => Math.min(60, int(h.guard, 60) + (Number(h.drill?.ends) <= now ? 1 : 0));

/** Power of every hero of a save, by the same sum as on the page, each part held to what the game can give. */
export function powersOf(save, now = Date.now()) {
  const s = obj(save), items = new Map(list(s.items, MAX.items).map(i => [i.id, i])), arms = new Set(Array.isArray(s.arms) ? s.arms : []), all = relics(s) + int(s.ember, MAX.ember), new83 = !!obj(s.flags).fire83;
  return list(s.heroes, MAX.heroes).map(h => {
    const r = int(h.rarity, 4), up = obj(h.up), upv = obj(h.upv); let p = Math.min(MAX.base, Number(h.base) || 0) + TIER_POW[r] + GROW[r] * (Math.max(1, int(h.lvl, MAX.lvl)) - 1) + all;
    for (const k of STATS) p += int(upv[k] ?? up[k], 5 * Math.max(int(up[k], STEP_MAX), upv[k] === undefined ? STEP_MAX : 0));
    if (TRADES.includes(h.cls)) for (let a = 0; a < 5; a++) if (arms.has(h.cls + a)) p += 2;
    p += int(obj(s.seals)[h.id], 10) + 2 * guard(h, now) + (!h.hire && int(obj(s.roads65)[h.hid]?.s, 9) >= 4 ? 20 : 0);
    const flames = new83 && h.crown ? 5 : Math.min(new83 ? 5 : r + 1, h.crown ? 5 : 4, (new83 ? FIRE_AT : FIRE_OLD).filter(n => Number(h.fire) >= n).length); for (let i = 0; i < flames; i++) p += FLAME_POW[i];
    const gear = Object.values(obj(h.gear)).slice(0, 4).reduce((a, id) => a + (items.has(id) ? itemPower(items.get(id)) : 0), 0);
    return { id: String(h.id), hid: typeof h.hid === 'string' ? h.hid : '', born: h.born, power: p + Math.round(gear * (h.hid === 'bor' ? 1.1 : h.hid === 'zoryana' ? 1.2 : 1)) };
  });
}
/** The strongest a hero of each name stands at: what a squad shown to other people may say at most. `holds(t, n)`: the record knows this number as the base's own. */
export function bestPowers(save, holds = () => true, now) {
  const out = {}; for (const h of powersOf(save, now)) { if (!h.hid || (h.born && !holds(h.born.t, h.born.n))) continue; out[h.hid] = Math.max(out[h.hid] ?? 0, h.power); } return out;
}

/** v106: the same for the ranking (board106.mjs), and stricter: only heroes whose number the record gives to this base, each number once and as the hero
 *  the record says it is, none born stronger than the game makes them, none of them a hired hand. */
export function numberedPowers(save, holds, now) {
  const used = new Set(), heroes = [];
  for (const h of list(obj(save).heroes, MAX.heroes)) {
    const t = h.born?.t, n = h.born?.n, hid = hidOf(t, n), k = `${t}/${n}`; if (!hid || used.has(k) || !holds(t, n)) continue; used.add(k);
    heroes.push({ ...h, hid, hire: undefined, base: Math.min(Number(h.base) || 0, 21 + 6 * int(t, 4)) });
  }
  return bestPowers({ ...obj(save), heroes }, holds, now);
}

export const levelDust = n => 5 * n + Math.round(1.5 * Math.max(0, n - 10) ** 2);
export const emberGold = n => Math.round(50 * 1.1 ** n) * 100;
/** Gold and dust a save holds or has turned into levels, steps, soldiers, buildings, talents and embers. v100: and what is rare: keys (counted in shards, with
 *  every Hero chest held or opened), Minisol (with what went into tempered gear and fifth flames) and the Laurels at hand. */
export function worthOf(save, strict = false) { // strict: a level from before v59 costs nothing (`lvl0`), and on a server that starts from nothing only a hired hand has one
  const s = obj(save); let gold = Math.max(0, Number(s.gold) || 0) + (obj(obj(s.rec).deal).op === 'buy' ? int(s.rec.deal.gold, 5e6) : 0) /* v114: on its way to the Market and may come back */, dust = Math.max(0, Number(s.dust) || 0); const add = (n, g, d) => { gold += sum(n, g); dust += sum(n, d); };
  for (const h of list(s.heroes, MAX.heroes)) {
    const l = int(h.lvl, 200), l0 = strict && (!h.hire || h.born) ? 0 : int(h.lvl0, 200); add(l, n => (n > Math.max(1, l0) ? 20 * n : 0), n => (n > Math.max(1, l0) ? levelDust(n) : 0));
    for (const k of STATS) add(int(h.up?.[k], 50), n => 30 * n * n, n => 5 * n); add(int(h.guard, 60), n => 40 * Math.min(n, 15) ** 2, n => 20 * n + 8 * n * n);
  }
  for (const [id, l] of Object.entries(obj(s.bld))) add(int(l, 50), n => (id === 'keep' ? KEEP_GOLD[n] ?? 100 * n * n : 40 * n * n), n => (id === 'keep' ? (n > 5 ? 60 : 20) : 10) * n);
  for (const l of Object.values(obj(s.talents))) add(int(l, 50), n => 100 * n * n, n => 40 * n * n);
  const e = int(s.ember, 400); for (let n = 0; n < e; n++) { gold += emberGold(n); dust += Math.round(emberGold(n) / 130) * 10; }
  for (const i of list(s.items, MAX.items)) { dust += sum(int(i.plus, 50), n => 6 + 6 * n); gold += sum(int(i.heat, 10), n => 400 * n); }
  const n = x => Math.min(1e9, Math.max(0, Math.floor(Number(x)) || 0)), keys = 10 * (n(s.called) + n(s.bkeys) + n(s.hchest)) + n(obj(s.shards).n);
  const glass = n(s.glass) + 300 * list(s.heroes, MAX.heroes).filter(h => h.crown).length + list(s.items, MAX.items).reduce((a, i) => a + sum(int(i.heat, 10), k => 40 + 10 * k), 0);
  return { gold: Math.round(Math.min(1e15, gold)), dust: Math.round(Math.min(1e15, dust)), keys, glass, laurels: n(s.laurels) };
}

/** What a day can bring at most: five times the keenest player of the sixty simulated days (art-src/balance, 24 runs a day).
 *  Keys come at two shards a day, Minisol at eighty, Laurels at sixty-five, but in lumps: their limits are ten times that. */
export const DAY_MAX = { gold: 150000, dust: 25000, keys: 20, glass: 800, laurels: 650 };
const DAY = 864e5, FULL = 14, FIRST = { gold: 2, dust: 2, keys: 8, glass: 2, laurels: 2 }; // days in hand at the start; keys: a wallet may buy ten at once, and the first gifts come on top
/** The allowance a base has saved up: it fills with real time by the server's clock and is spent by growth. `was` null: the first look.
 *  A copy that is not believed starts a line of its own (`alt`): two weeks of honest growth on it and it is believed, as an old save brought
 *  back from a text would otherwise stay in doubt for good. Not on a strict server. */
export function judge(was, now, worth, strict = false) {
  const r = line(was, now, worth, strict); if (r.ok || strict || !was) return r;
  const old = was.alt, alt = old && line(old, now, worth); if (alt?.ok && now - old.from >= FULL * DAY) return { ok: true, seen: alt.seen };
  r.seen.alt = alt?.ok ? { ...alt.seen, from: old.from } : { ...line(null, now, worth).seen, from: now }; return r;
}
const KINDS = Object.keys(DAY_MAX);
function line(was, now, worth, strict = false) {
  const all = f => Object.fromEntries(KINDS.map(k => [k, f(k)])), have = k => worth[k] ?? 0; if (!was) { // the first copy: old progress moves over as it is; on the server of a test that starts from nothing it may not
    const ok = !strict || KINDS.every(k => have(k) <= DAY_MAX[k] * FIRST[k]); return { ok, seen: { t: now, worth: all(k => ok ? have(k) : 0), left: all(k => DAY_MAX[k] * FIRST[k]) } }; }
  const then = k => was.worth[k] ?? have(k); /* a copy from before v100 did not count this yet: it starts from now */
  const left = all(k => Math.min(DAY_MAX[k] * FULL, (was.left[k] ?? DAY_MAX[k] * FIRST[k]) + Math.max(0, now - was.t) / DAY * DAY_MAX[k])), more = k => Math.max(0, have(k) - then(k)), ok = KINDS.every(k => more(k) <= left[k]);
  return ok ? { ok, seen: { t: now, worth: all(have), left: all(k => left[k] - more(k)) } } : { ok, seen: { t: now, worth: all(then), left } };
}
/** The line two devices are told apart by. */
export const briefOf = save => { const s = obj(save), p = powersOf(s).map(h => h.power); return { heroes: p.length, best: p.length ? Math.max(...p) : 0, gold: Math.round(Number(s.gold) || 0), keep: int(obj(s.bld).keep, 10), floor: int(obj(s.hold).depth, 999) }; };
