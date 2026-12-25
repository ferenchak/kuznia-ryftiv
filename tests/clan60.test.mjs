// The clan: nine commanders, a boss that needs the player, a knockout of nine that always ends.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bossSize, CLAN_IDS, commanders, cup, doneBy, nextOf, RIFT_CAP, settled, STORES, strikeInf, winnerOf } from '../src/clan60.ts';
const WEEKS = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 11, 21 + 7 * i)).toISOString().slice(0, 10));
const all = f => { for (const c of CLAN_IDS) for (const w of WEEKS) f(c, w); };
test('eight commanders, the same on every device, who only ever do more', () => all((c, w) => { const l = commanders(c, w); assert.equal(l.length, 8); assert.deepEqual(l, commanders(c, w));
  for (const k of l) { let was = doneBy(c, w, k, 0); assert.equal(was.inf, 0); for (let d = 0.5; d <= 7; d += 0.5) { const now = doneBy(c, w, k, d); assert.ok(now.inf >= was.inf && now.dmg >= was.dmg); was = now; } assert.ok(was.strikes <= 12); } }));
test('without the player the boss stands, with seven usual strikes it falls', () => all((c, w) => { const eight = commanders(c, w).reduce((a, k) => a + doneBy(c, w, k, 7).dmg, 0), size = bossSize(c, w); assert.ok(eight < size && eight / size > 0.8); assert.ok(eight + 7 >= size); }));
test('a player who comes every day can take the first seat, the stores fill before Friday', () => { let first = 0, n = 0; all((c, w) => { n++; const l = commanders(c, w).map(k => doneBy(c, w, k, 4).inf), me = 4 * RIFT_CAP(c) + 12 * strikeInf(c, 1, 1) + 40; first += me > Math.max(...l); assert.ok(l.reduce((a, b) => a + b, 0) > STORES); }); assert.ok(first / n > 0.8, `${first}/${n}`); });
test('the cup: from every seat three or four fights to the title, one loss is the end', () => all((c, w) => { for (let at = 0; at < 9; at++) { const seats = [0, 1, 2, 3, 4, 5, 6, 7]; seats.splice(at, 0, -1); let mine = '', fights = 0;
  while (nextOf(cup(c, w, seats, mine))) { mine += 'w'; fights++; } assert.equal(fights, at >= 7 ? 4 : 3); assert.equal(winnerOf(cup(c, w, seats, mine)), -1);
  const lost = cup(c, w, seats, 'l'); assert.equal(nextOf(lost), undefined); assert.ok(winnerOf(lost) >= 0); assert.equal(winnerOf(settled(c, w, seats, '')), winnerOf(lost)); assert.equal(lost.length, 8); } }));
