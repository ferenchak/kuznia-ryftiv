// The guild: Saturday's cup of nine champions, Sunday's fight for the star, and guilds of real clans on the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { CLAN_IDS, commanders, nextOf, winnerOf } from '../src/clan60.ts';
import { bannerF, besideReal, champions, clansBeside, guildCup, guildNameOf, lights, orLost, placeOf, roundsWon, seatsBy, sharedLight, starCup } from '../src/guild66.ts';

const root = join(import.meta.dirname, '..'), out = mkdtempSync(join(tmpdir(), 'rf-g-')), file = join(out, 'host.mjs');
await build({ entryPoints: [join(root, 'src/clanhost.ts')], outfile: file, bundle: true, format: 'esm', platform: 'neutral', loader: { '.css': 'empty' }, logLevel: 'error' });
const H = await import(pathToFileURL(file).href); test.after(() => rmSync(out, { recursive: true, force: true }));
const MON = Date.UTC(2026, 11, 21), DAY = 864e5, id = n => n.toString(16).padStart(16, '0'), five = (p, k = 5) => ['kael', 'bor', 'nyx', 'wren', 'danka'].slice(0, k).map((hid, i) => ({ hid, cls: ['warden', 'smith', 'oracle', 'hunter', 'hunter'][i], power: p, guard: 1 }));
const game = (s = 1) => { const w = { t: MON + 0.4 * DAY, store: { clans: {}, at: {} } }; w.h = H.host(w.store, { now: () => w.t, random: () => (s = s * 16807 % 2147483647) / 2147483647, changed() {} }); w.ask = (op, g, b = {}) => w.h.ask(op, g, b); return w; };
const refuses = (f, code) => assert.throws(f, e => e.code === code), WEEKS = Array.from({ length: 200 }, (_, i) => new Date(MON + i * 7 * DAY).toISOString().slice(0, 10)), NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
/** Clans of one person each in one guild. */
const guildOf = (w, n, power = i => 300) => { const codes = []; for (let i = 0; i < n; i++) codes.push(w.ask('found', `p${i}`, { kind: CLAN_IDS[i % 3], name: [i, i], five: five(power(i)) })); const g = codes[0].guild.code; for (let i = 1; i < n; i++) w.ask('guild', `p${i}`, { code: g }); return g; };

test('both knockouts end, and the place says how far the player came', () => { for (const w of WEEKS) { const seats = seatsBy(2800, champions('anvil', w, 5)); assert.equal(seats.length, 9); assert.equal(new Set(seats).size, 9);
  let mine = ''; while (nextOf(guildCup('anvil', w, seats, mine))) mine += 'w'; assert.equal(winnerOf(guildCup('anvil', w, seats, mine)), -1); assert.equal(placeOf(guildCup('anvil', w, seats, mine)), 1); assert.equal(roundsWon(guildCup('anvil', w, seats, mine)), mine.length);
  const late = guildCup('anvil', w, seats, orLost('')); assert.ok(winnerOf(late) >= 0); assert.ok([6, 9].includes(placeOf(late))); const s = starCup('reach', w, 2, seats, null, 1.1); assert.notEqual(winnerOf(s), null); assert.ok([1, 2, 3, 6, 9].includes(placeOf(s))); } });
test('help makes a champion win more often', () => { const n = k => WEEKS.filter(w => winnerOf(guildCup('road', w, seatsBy(2800, champions('road', w, 5)), null, bannerF(1, k))) === -1).length; assert.ok(n(5) > n(0) * 1.3, `${n(5)} against ${n(0)}`); assert.equal(bannerF(1, 9), bannerF(1, 5)); });
test('eight clans beside every clan, light only grows, idle friends take nothing away', () => { for (const c of CLAN_IDS) assert.equal(new Set(clansBeside(c).map(x => x.name)).size, 8); let was = NAMES.map(() => 0); for (let f = 0; f <= 1; f += .05) { const l = lights(NAMES, 'reach', WEEKS[0], 0, f); l.forEach((x, i) => assert.ok(x >= was[i])); was = l; }
  assert.equal(sharedLight([400, 300, 300, 300, 300, 300, 300, 300, 300, 0, 0]), sharedLight([400, 300, 300, 300, 300, 300, 300, 300, 300])); assert.equal(guildNameOf(''), 'The Wide Hearth'); });
test('a clan has a guild from the start, moves by a code, and never to a tenth place', () => { const w = game(), g = guildOf(w, 9); let v = w.ask('view', 'p0'); assert.equal(v.guild.clans.filter(c => c.inf >= 0).length, 9); assert.ok(v.guild.clans.every(c => c.inf < 0 || c.folk === 1)); assert.equal(Object.keys(w.store.guilds).length, 1);
  w.ask('found', 'late', { kind: 'lamp', name: [20, 20], five: five(100) }); refuses(() => w.ask('guild', 'late', { code: g }), 'gfull'); refuses(() => w.ask('guild', 'late', { code: 'NOPE2222' }), 'gcode'); refuses(() => w.ask('guild', 'late', { code: '__proto__' }), 'gcode'); w.ask('guild', 'p8'); assert.equal(w.ask('guild', 'late', { code: g }).guild.code, g); assert.equal(w.ask('view', 'p8').guild.clans.filter(c => c.folk).length, 1);
  w.ask('join', 'second', { code: v.code, name: [22, 22], five: five(50) }); refuses(() => w.ask('guild', 'second', {}), 'chief'); for (const c of Object.keys(w.store.clans)) if (c !== v.code) assert.ok(!JSON.stringify(w.ask('view', 'p0')).includes(c), 'the code of another clan is never sent');
  w.t = MON + 4.2 * DAY; refuses(() => w.ask('guild', 'p0'), 'cup'); });
/** Two clans of one person, a helper and an idler; the draw decides how the weekend goes. */
const weekend = seed => { const w = game(seed); guildOf(w, 2, i => i ? 40 : 600); const code = w.ask('view', 'p0').code; w.ask('join', 'h', { code, name: [20, 20], five: five(60) }); w.ask('join', 'idle', { code, name: [21, 21], five: five(60) }); for (const [k, p] of ['p0', 'h', 'p1'].entries()) { w.ask('gift', p); w.ask('run', p, { id: id(k + 1), n: 35 }); w.t += DAY; w.ask('gift', p); w.ask('run', p, { id: id(k + 11), n: 35 }); w.t -= DAY; } return w; };
/** A draw in which p0 wins the clan and the chair. The game's squads are as strong as p0's, so it takes a while to find one. */
const lucky = () => { for (let seed = 1; seed < 400; seed++) { const w = weekend(seed); w.t = MON + 4.95 * DAY; if (w.ask('view', 'h').cup.bouts[7].won !== 'u1') continue; w.ask('help', 'h'); w.t = MON + 5.9 * DAY; if (w.ask('view', 'p0').guild.sat.bouts[7].won !== 'us') continue; return seed; } throw new Error('no chair in 400 weeks'); };
test('Friday, Saturday, Sunday: a champion, a master, a star, and a clean Monday', () => { const w = weekend(lucky());
  w.t = MON + 4.1 * DAY; refuses(() => w.ask('help', 'h'), 'early'); w.t = MON + 4.95 * DAY; let v = w.ask('view', 'h'); assert.equal(v.cup.bouts[7].won, 'u1'); assert.ok(v.guild.may && !v.guild.sat); v = w.ask('help', 'h'); assert.ok(v.guild.helped); assert.equal(v.guild.helpers, 1); refuses(() => w.ask('help', 'p0'), 'early');
  w.t = MON + 5.5 * DAY; v = w.ask('view', 'p0'); assert.equal(v.guild.sat.seats.length, 9); assert.equal(v.guild.sat.bouts.length, 1); assert.ok(v.guild.champ); refuses(() => w.ask('help', 'idle'), 'late'); w.t = MON + 5.9 * DAY; v = w.ask('view', 'p0'); assert.equal(v.guild.sat.bouts.length, 8); assert.equal(v.guild.sat.bouts[7].won, 'us'); assert.ok(v.guild.lead); assert.ok(v.me.won.includes('2026-12-21:g3')); assert.ok(w.ask('view', 'h').me.won.some(x => /:h[34]$/.test(x)));
  refuses(() => w.ask('star', 'h', { star: 'lantern' }), 'master'); refuses(() => w.ask('star', 'p0', { star: 'nowhere' }), 'bad'); assert.equal(w.ask('star', 'p0', { star: 'lantern' }).guild.next, 'lantern'); const b = w.ask('gbout', 'p0', { d: 'sat', i: 7 }); assert.equal(H.duel(b.A, b.B, b.seed) ? b.a : b.b, 'us');
  w.t = MON + 6.99 * DAY; v = w.ask('view', 'p0'); assert.equal(v.guild.sun.bouts.length, 8); const paid = v.me.won.find(x => /:s\d:reach:/.test(x)), star = v.guild.sun.bouts[7].won === 'us'; assert.equal(paid.includes(':s1:'), star); assert.ok(w.ask('view', 'p1').me.won.some(x => x.startsWith(paid.slice(0, 14)))); assert.ok(!w.ask('view', 'idle').me.won.some(x => /:s\d/.test(x)), 'nobody is paid for doing nothing');
  w.t = MON + 7.1 * DAY; v = w.ask('view', 'p1'); assert.equal(v.guild.held, star ? 1 : 0); assert.equal(v.guild.star, 'lantern'); assert.ok(!v.guild.sat && !v.guild.sun); assert.equal(w.ask('view', 'p0').guild.master, 'us'); assert.ok(!w.ask('view', 'h').guild.helped); });
test('nobody looks all weekend: the first question of the next week finds everything settled', () => { const w = game(); guildOf(w, 3, i => 100 + 100 * i); for (let i = 0; i < 3; i++) { w.ask('gift', `p${i}`); w.ask('run', `p${i}`, { id: id(i + 1), n: 45 }); w.ask('begin', `p${i}`, { id: id(i + 50) }); } w.t = MON + 8 * DAY; const v = w.ask('view', 'p2'); assert.equal(v.week, '2026-12-28'); assert.ok(v.me.won.some(x => /^2026-12-21:s\d/.test(x))); assert.ok(w.ask('view', 'p0').me.won.some(x => /^2026-12-21:s\d/.test(x))); for (const c of Object.values(w.store.clans)) assert.equal(c.week, '2026-12-28'); });
test('a clan that closes leaves no hole, and a store of before v66 opens', () => { const w = game(), g = guildOf(w, 3); w.ask('leave', 'p1'); assert.equal(w.store.guilds[g].clans.length, 2); w.t = MON + 5.5 * DAY; w.ask('view', 'p0'); delete w.store.clans[w.store.guilds[g].clans[1]]; w.t = MON + 6.99 * DAY; assert.equal(w.ask('view', 'p0').guild.sun.bouts.length, 8);
  const o = game(); o.ask('found', 'a', { kind: 'road', name: [0, 0], five: five(90) }); const old = JSON.parse(JSON.stringify(o.store)); delete old.guilds; for (const c of Object.values(old.clans)) delete c.g; const h = H.host(old, { now: () => MON + 2 * DAY, random: Math.random, changed() {} }); assert.equal(h.ask('view', 'a', {}).guild.clans.length, 9); });

test('the game leaves the names real clans carry until last', () => {
  for (const n of [1, 2, 3, 5]) { const kinds = Array.from({ length: n }, (_, i) => CLAN_IDS[i % 3]), names = besideReal(kinds).map(x => x.name); assert.equal(new Set(names).size, 8);
    const used = kinds.map(k => ({ anvil: 'The Anvil Oath', road: 'The Long Road', lamp: 'Lampkeepers' })[k]); assert.ok(names.slice(0, 9 - n).filter(x => used.includes(x)).length <= 1); }
});
test('the simulation counts the prizes of the game', () => {
  const src = readFileSync(join(root, 'src/season.ts'), 'utf8'), sim = readFileSync(join(root, 'art-src/balance/sim.mjs'), 'utf8'), list = [...src.slice(src.indexOf('export const PRIZES')).slice(0, 700).matchAll(/upTo: (\d+).*?glass: (\d+)/g)].map(m => [+m[1], +m[2]]);
  const paid = [1, 2, 3, 3, 6, 6, 6, 6, 9].map(at => list.find(x => at <= x[0])[1]); assert.deepEqual(JSON.parse(sim.match(/SUNDAY = (\[.*?\])/)[1]), paid);
  assert.equal((src.match(/hero: 1/g) ?? []).length, 1, 'only the star brings a Hero chest');
});
test('weak friends do not make the week easier', () => {
  const stars = alts => { let n = 0; for (let seed = 1; seed <= 40; seed++) { const w = game(seed), c = w.ask('found', 'a', { kind: 'anvil', name: [0, 0], five: five(400) }); for (let i = 0; i < alts; i++) w.ask('join', `x${i}`, { code: c.code, name: [i + 1, i + 1], five: five(8) }); w.t = MON + 6.99 * DAY; n += w.ask('view', 'a').guild.sun.bouts[7].won === 'us'; } return n; };
  const alone = stars(0), many = stars(8); assert.ok(many <= 16, `${alone} stars alone, ${many} with eight weak accounts`);
});
test('forgotten clans of one guild close together, a few at a time', () => { const w = game(); guildOf(w, 3); w.t = MON + 30 * DAY; let n = 0; while (w.h.sweep(1)) assert.ok(++n < 10); assert.deepEqual([Object.keys(w.store.clans).length, Object.keys(w.store.guilds).length], [0, 0]); });
