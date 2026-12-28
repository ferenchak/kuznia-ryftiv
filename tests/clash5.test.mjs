// The fight of five against five: it always ends, it is fair to equals, and power, soldiers and a well-timed tap matter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { begin, byHand, HELD, LONGEST, release, ROLE, step } from '../src/clash5.ts';
import { arenaText, steps5 } from '../src/powers5.ts';
import { readFileSync } from 'node:fs';
const rng = s => () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const CLS = ['smith', 'hacker', 'hunter', 'oracle', 'warden', 'medic', 'scout'];
const team = (r, power, n = 5, guard = 0) => Array.from({ length: n }, () => { const cls = CLS[Math.floor(r() * 7)]; return { cls, name: cls, power: Math.round(power * (0.7 + r() * 0.6)), guard }; });
function play(seed, a, b, { n = 5, ga = 0, gb = 0, auto = true } = {}) {
  const r = rng(seed), f = begin(team(r, a, n, ga), team(r, b, n, gb), r, auto); let k = 0;
  while (f.won < 0 && k++ < 2000) step(f, 0.1); return f;
}
const rate = (N, a, b, o) => { let w = 0, t = 0; for (let i = 1; i <= N; i++) { const f = play(i * 7919, a, b, o); w += f.won === 0; t += f.t; } return { w: w / N, t: t / N }; };
test('a fight ends, and nobody has health below zero', () => {
  for (let i = 1; i < 200; i++) { const f = play(i, 60, 60, { n: 1 + i % 5, ga: i % 4, gb: i % 3 }); assert.ok(f.won >= 0 && f.t <= LONGEST + 1); for (const u of f.units) assert.ok(u.hp >= 0 && u.hp <= u.max); }
});
test('never more than five on a side', () => { const r = rng(3); assert.equal(begin(team(r, 50, 9), team(r, 50, 6), r).units.length, 10); });
test('equals are even, and power decides more the bigger it is', () => {
  const even = rate(600, 70, 70), up = rate(400, 70, 59.5), down = rate(400, 70, 84); console.log({ even, up, down, small: rate(200, 15, 15), one: rate(300, 40, 40, { n: 1 }), big: rate(200, 400, 400) });
  assert.ok(Math.abs(even.w - 0.5) < 0.07, String(even.w)); assert.ok(up.w > 0.68, String(up.w)); assert.ok(down.w < 0.32 && down.w > 0.03, String(down.w)); assert.ok(even.t > 14 && even.t < 45, String(even.t));
});
test('soldiers help', () => { assert.ok(rate(400, 70, 70, { ga: 3 }).w > 0.62); });
test('a power goes off only when it is full', () => { const r = rng(5), f = begin(team(r, 60), team(r, 60), r), out = []; assert.equal(release(f, 0, out), false); f.units[0].charge = 1; assert.equal(release(f, 0, out), true); assert.equal(out[0].k, 'power'); assert.equal(f.units[0].charge, 0); });
test('v136: without a tap powers go off late, so an easier rival can still be beaten and a tap still pays', () => { const o = { auto: false }, idle = rate(400, 70, 64, o).w, auto = rate(400, 70, 64).w; assert.ok(idle > 0.3, String(idle)); assert.ok(auto > idle + 0.1, `${auto} ${idle}`); const f = play(11, 60, 60, o); assert.ok(f.won >= 0); assert.ok(f.units.filter(u => u.side === 0 && u.hp > 0).every(u => u.charge >= 0)); });
test('a hero in the row of their role does more', () => {
  const lone = cls => ({ cls, name: cls, power: 70, guard: 0 }), t = ['warden', 'smith', 'hunter', 'scout', 'medic'], rate2 = (a, b) => { let w = 0; for (let i = 1; i <= 500; i++) { const f = begin(a.map(lone), b.map(lone), rng(i * 101), true); let k = 0; while (f.won < 0 && k++ < 2000) step(f, 0.1); w += f.won === 0; } return w / 500; };
  const right = rate2(t, [...t].reverse()), same = rate2(t, t); console.log({ right, same }); assert.ok(Math.abs(same - 0.5) < 0.08, String(same)); assert.ok(right > 0.65, String(right));
});

const HERO = [...readFileSync(new URL('../src/data.ts', import.meta.url), 'utf8').matchAll(/id: '(\w+)'[^\n]*?cls: '(smith|hacker|hunter|oracle|warden|medic|scout)'/g)].map(m => ({ hid: m[1], cls: m[2] }));
const by = k => HERO.filter(h => ROLE[h.cls] === k), MIX = ['tank', 'tank', 'support', 'damage', 'damage'];
const squad = (r, plan) => plan.map(k => { const l = by(k), h = l[Math.floor(r() * l.length)]; return { ...h, name: h.hid, power: 70, guard: 0 }; });
const wins = (N, a, b) => { let w = 0; for (let i = 1; i <= N; i++) { const r = rng(i * 71), A = squad(r, a), B = squad(r, b), f = begin(A, B, rng(i * 13), true); let k = 0; while (f.won < 0 && k++ < 2000) step(f, 0.1); w += f.won === 0; } return w / N; };
test('v64: a squad of all three roles beats a squad of one', () => { for (const k of ['tank', 'support', 'damage']) { const w = wins(200, Array(5).fill(k), MIX); assert.ok(w < 0.3, `${k} ${w}`); } });
test('v64: the three ways a rival squad is made up are fair to each other', () => { for (const p of [MIX, ['tank', 'tank', 'damage', 'damage', 'damage'], ['tank', 'tank', 'support', 'support', 'damage']]) { const w = wins(500, p, MIX); assert.ok(w > 0.38 && w < 0.62, `${p} ${w}`); } });
test('v64: every hero has a power of their own in the ring, in words that name every step, and none decides fights alone', () => {
  assert.equal(HERO.length, 40); const seen = new Set();
  for (const h of HERO) { const t = arenaText(h.cls, h.hid); assert.ok(!/undefined|NaN/.test(t) && t.length > 20, h.hid); seen.add(t); assert.ok(steps5(h.cls, h.hid) !== steps5(h.cls), h.hid);
    const role = ROLE[h.cls]; let w = 0; for (let i = 1; i <= 160; i++) { const r = rng(i * 31 + 7), A = squad(r, MIX), B = squad(r, MIX); A[role === 'tank' ? i % 2 : role === 'support' ? 2 : 3 + i % 2] = { ...h, name: h.hid, power: 70, guard: 0 }; const f = begin(A, B, rng(i * 977), true); let k = 0; while (f.won < 0 && k++ < 2000) step(f, 0.1); w += f.won === 0; }
    assert.ok(w / 160 > 0.28 && w / 160 < 0.72, `${h.hid} ${w / 160}`); }
  assert.ok(seen.size >= 34, String(seen.size));
});
test('v136: after a tap, and after a jam, a full power leaves time to choose', () => {
  const r = rng(5), f = begin(team(r, 60), team(r, 60), r); f.units[1].charge = 1; step(f, 0.1); assert.ok(f.units[1].due > 0); byHand(f); assert.ok(Math.abs(f.units[1].due - f.t - HELD) < 1e-9);
  f.units[1].jam = f.t + 3; step(f, 0.1); assert.equal(f.units[1].due, 0);
});
