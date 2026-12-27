import { readFileSync } from 'node:fs';
// v103: the first screen's language, and the card for a player who comes back after a break.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = join(import.meta.dirname, '..'), out = mkdtempSync(join(tmpdir(), 'rf-f-')), file = join(out, 'f.mjs'), H = 3600_000;
const cards = [], S = globalThis.S103 = { flags: {}, hold: { runs: 5 } }; let saves = 0, busy = false; globalThis.save103 = () => { saves++; };
const btn = { addEventListener() {} }; globalThis.G103 = { svg: () => '', ICON: {}, bindArt() {}, closeModal() {}, modal: h => { cards.push(h); return { querySelector: () => btn, addEventListener() {} }; } };
const doc = globalThis.document = Object.assign(new EventTarget(), { hidden: false }); const every = globalThis.setInterval; globalThis.setInterval = (...a) => every(...a).unref();
const fake = { './ctx': 'export const G = globalThis.G103;', './state': 'export const S = globalThis.S103, save = () => globalThis.save103();', './settings59': 'export const flag = () => "";', './lang/lang': 'export const lang = () => "en", ready = () => [], setLang = async () => true;', './grid': 'export const closeBtn = () => "", sheet = () => ({});', './sound': 'export const sfx = () => {};', './analytics': 'export const track = () => {};' };
await build({ stdin: { contents: `export { theirs } from './src/langs103'; export * from './src/back103';`, resolveDir: root }, bundle: true, format: 'esm', outfile: file, logLevel: 'error', loader: { '.css': 'empty' },
  plugins: [{ name: 'fake', setup(b) { b.onResolve({ filter: /^\.\/(ctx|state|settings59|lang\/lang|grid|sound|analytics)$/ }, a => ({ path: a.path, namespace: 'fake' })); b.onLoad({ filter: /.*/, namespace: 'fake' }, a => ({ contents: fake[a.path], loader: 'js' })); } }] });
const { theirs, awayHours, awayText, watchBack } = await import(pathToFileURL(file).href);
test.after(() => rmSync(out, { recursive: true, force: true }));

test('the device language stands beside English only when the game speaks it', () => {
  const can = ['en', 'uk', 'fr', 'de'];
  assert.equal(theirs(['uk-UA', 'en'], 'en', can), 'uk'); assert.equal(theirs(['pt-BR', 'de'], 'en', can), 'de');
  assert.equal(theirs(['en-GB', 'uk'], 'en', can), '', 'English first means English'); assert.equal(theirs(['ja'], 'en', can), ''); assert.equal(theirs(['uk'], 'uk', can), '');
});
test('a break counts from six hours, and never for a player who has hardly begun', () => {
  const now = 100 * H;
  assert.equal(awayHours(now - 5.9 * H, now, 9), 0); assert.equal(awayHours(now - 6 * H, now, 9), 6); assert.equal(awayHours(now - 20 * H, now, 2), 0);
  assert.equal(awayHours(0, now, 9), 0, 'a save from before v103'); assert.equal(awayHours(now + 9 * H, now, 9), 0, 'a clock that ran ahead');
  assert.equal(awayText(9), '9 hours without you'); assert.equal(awayText(50), '2 days without you');
});
test('coming back shows one card with what waits, once', () => {
  S.flags.seenAt = Date.now() - 9 * H; let got = [{ id: 'gold', pic: '', n: 1200, name: 'gold' }, { id: 'raids', pic: '', n: 0, name: 'A raid is home' }];
  watchBack({ got: () => got, take() {}, busy: () => busy, art: () => '', lead: () => '' });
  assert.equal(cards.length, 1); assert.match(cards[0], /9 hours without you/); assert.match(cards[0], /\+1,200 gold/); assert.match(cards[0], />A raid is home</); assert.equal(cards[0].match(/btn primary/g).length, 1);
  assert.ok(Date.now() - S.flags.seenAt < 1000 && saves > 0);
  doc.dispatchEvent(new Event('visibilitychange')); assert.equal(cards.length, 1, 'a short look away is no break');
  S.flags.seenAt = Date.now() - 30 * H; got = []; doc.dispatchEvent(new Event('visibilitychange')); assert.equal(cards.length, 1, 'nothing waits, nothing is said');
});

test('the second, third and seventh day of the gift road hold a chest', () => {
  const g = readFileSync(new URL('../src/gifts.ts', import.meta.url), 'utf8'), road = g.match(/DAILY: Reward\[\] = \[([\s\S]*?)\n\];/)[1].match(/\{[^}]*\}/g);
  assert.equal(road.length, 7); assert.match(road[1], /gchest: 1/); assert.match(road[2], /rchest: 1/); assert.match(road[6], /gchest: 1/); assert.match(road[6], /key: 2/);
});
