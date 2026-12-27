import { readFileSync } from 'node:fs';
// v108: every room of every floor counted, families, combinations, tides.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, FAMILY, foesOf, POWER_ELEMENT, preyOf, wavesOf } from '../src/foes108.ts';
import { roomKind, floorRooms } from '../src/rooms.ts';
import { POWERS54, BY54 } from '../src/powers54.ts';
import { TIDES, tideOf } from '../src/twists.ts';
import { SPOTS, taskAt, THIEF } from '../src/tasks98.ts';
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** What a room asks: health to cut through, and the harm that stands in it, as one number. */
const ask = (depth, room, type = '') => { let n = 0; const T = 60; for (let i = 0; i < T; i++) for (const k of wavesOf({ depth, room, kind: roomKind(room, false, false), type, twist: {}, rnd: seeded(room * 977 + depth * 31 + i * 7 + 1) }).flat()) { const e = ENEMIES[k === 'mini' ? 'boss' : k]; n += e.hp * (k === 'mini' ? 0.42 : 1) + e.dmg * 1.5; } return n / T; };
test('inside a floor every plain room asks for no less than a fifth under the one before it, and never doubles it', () => { for (const d of [1, 2, 3, 5, 8, 12, 20, 30]) { let was = 0, at = 0; for (let r = 1; r < floorRooms(false, false); r++) { if (roomKind(r, false, false) || r % 10 === 2 || r % 10 === 3) continue; const n = ask(d, r); if (was) assert.ok(n > was * 0.8 && n < was * (r - at > 1 ? 2.25 : 1.7), `floor ${d} room ${r}: ${was.toFixed(0)} then ${n.toFixed(0)}`); was = n; at = r; } } });
test('the second half of a floor asks for more than the first', () => { for (let d = 1; d <= 30; d++) assert.ok(ask(d, 17) > ask(d, 5) * 1.1, `floor ${d}`); });
test('every foe belongs to one family, and each floor meets at least two of them', () => { for (const k in ENEMIES) if (k !== 'boss') assert.ok(FAMILY[k], k); for (let d = 1; d <= 30; d++) { const F = foesOf(d); assert.ok(new Set(['shard', F.foe, F.late, F.elite, F.elite2].map(k => FAMILY[k])).size >= 2); } });
test('powers of an element name their prey, the others none', () => { for (const id in POWER_ELEMENT) assert.ok(BY54[id], id); assert.deepEqual(preyOf('split', 5), []); assert.ok(preyOf('ring', 3).length); for (let d = 1; d <= 30; d++) assert.ok(preyOf('ice', d).length <= 2); });
test('a combination has one name on both cards', () => { const l = POWERS54.filter(p => p.pair); assert.equal(l.length, 14); for (const p of l) { const q = BY54[p.pair.with]; assert.equal(q.pair.with, p.id); assert.equal(q.pair.name, p.pair.name); assert.ok(p.pair.line.length <= 60); } });
test('six tides, one after another', () => { assert.equal(new Set(TIDES.map((_, i) => tideOf(new Date(Date.UTC(2026, 11, 21) + i * 6048e5).toISOString().slice(0, 10)).id)).size, 6); });
test('six tasks take turns; lamps stand apart; the thief can be caught', () => { assert.equal(new Set([1, 2, 3, 4, 5, 6].map(d => taskAt(d, 0))).size, 6); const [a, b, c] = SPOTS.lamps; assert.ok(a.x + .2 < b.x && c.y > a.y + .2); assert.ok(THIEF.rest > 0.6 && THIEF.s > 15); });

test('a power that names its prey really carries its element', () => {
  const live = readFileSync('src/live54.ts', 'utf8'), rift = readFileSync('src/rift.ts', 'utf8'), pow = readFileSync('src/powers54.ts', 'utf8');
  const hue = /P\('winter'.*?(#[0-9a-f]{6})/.exec(pow)?.[1]; assert.ok(hue, 'winter has a colour'); assert.ok(live.includes(`'${hue}': 'ice'`), `${hue} is not known as ice`);
  for (const line of rift.split('\n')) if (/LV\.onIce\(/.test(line)) assert.match(line, /el: [^}]*'ice'/, line.trim().slice(0, 120));
});
