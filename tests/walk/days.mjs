#!/usr/bin/env node
// The dress rehearsal (v106): a new player lives ten days on a test server that runs on this machine. The clock of the page and of the server
// is moved on by a day each time; everything else is the game's own: the first run, the story, the wallet's signature for the first chest,
// runs, chests, the arena, the lit button of every page, and a save on the server that the next day has to find again.
//   npm run build && node tests/walk/days.mjs [--days 10] [--runs 3] [--lang uk] [--out <dir>]
// It ends with an error when a page breaks, a save is lost or not believed, or a day cannot be begun. The wallet is made here and forgotten.
import { spawn } from 'node:child_process';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import bs58 from 'bs58';

const here = dirname(fileURLToPath(import.meta.url)), arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const DAYS = +arg('days', 10), RUNS = +arg('runs', 3), LANG = arg('lang', 'uk'), PORT = 4297, url = `http://127.0.0.1:${PORT}`, work = mkdtempSync(join(tmpdir(), 'rf-days-')), out = resolve(arg('out', join(work, 'shots')));
mkdirSync(out, { recursive: true }); const SHIFT = join(work, 'shift'); writeFileSync(SHIFT, '0');
writeFileSync(join(work, 'clock.mjs'), `import { readFileSync } from 'node:fs'; const D = Date; let off = 0; const look = () => { off = +readFileSync(${JSON.stringify(SHIFT)}, 'utf8') || off; }; setInterval(look, 100).unref();
globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };`);
const { chromium } = await (async () => { const r = createRequire(import.meta.url); try { return r('playwright'); } catch { return createRequire('/opt/node22/lib/node_modules/')('playwright'); } })();
const server = spawn('node', ['--import', join(work, 'clock.mjs'), join(here, '../../server.mjs')], { cwd: join(here, '../..'), env: { ...process.env, PORT: String(PORT), RF_TEST: '1', WORDS_QUIET: '1', LEDGER_DIR: join(work, 'ledger') }, stdio: ['ignore', 'pipe', 'pipe'] });
const bad = [], say = []; for (const s of [server.stdout, server.stderr]) s.on('data', b => { for (const l of String(b).split('\n')) if (/saves: base|Error|error/.test(l) && !/art |devnet/.test(l)) bad.push(`server: ${l.slice(0, 200)}`); });
for (let i = 0; i < 60; i++) { if (await fetch(url).then(r => r.ok, () => false)) break; await new Promise(f => setTimeout(f, 250)); }

const key = generateKeyPairSync('ed25519'), address = bs58.encode(key.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32)); let asked = 0;
const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' });
await ctx.exposeFunction('__sign', text => { asked++; return [...sign(null, Buffer.from(text), key.privateKey)]; });
await ctx.addInitScript(([lang, a]) => {
  localStorage.setItem('riftforge-lang', lang); const off = +(localStorage.getItem('days-shift') ?? 0), D = Date;
  window.Date = class extends D { constructor(...x) { if (x.length) super(...x); else super(D.now() + off); } static now() { return D.now() + off; } };
  const publicKey = { toString: () => a, toBase58: () => a }; window.phantom = { solana: { isPhantom: true, publicKey, connect: async () => ({ publicKey }), disconnect: async () => {}, signMessage: async m => ({ signature: new Uint8Array(await window.__sign(new TextDecoder().decode(m))), publicKey }) } };
}, [LANG, address]);
await ctx.route(/posthog|devnet\.solana/, r => r.abort());
// `debug3d` opens the run to this script; the switch that would make such a run a practice one is taken out
await ctx.route('**/assets/main-*.js', async r => { const q = await r.fetch(), t = await q.text(), n = t.replace(/\/\[\?&\]debug3d\/\.test\(location\.search\)/, 'false'); if (n === t) bad.push('the practice switch was not found in the code'); await r.fulfill({ response: q, body: n }); });

const T0 = Date.now(), log = arg('talk') !== undefined ? x => console.log(`      ${((Date.now() - T0) / 1000).toFixed(0)} s: ${x}`) : () => {};
const wait = (p, ms) => p.waitForTimeout(ms), shut = async p => { for (let i = 0; i < 6; i++) { if (!await p.evaluate(() => { const x = [...document.querySelectorAll('.modal :is([data-close], [data-x], .x)')].filter(b => b.offsetParent).pop(); x?.click(); return !!x; })) return; await wait(p, 450); } };
/** Presses the lit button, as somebody who does not read would. Buttons that ask for a decision which cannot be taken back are left alone. */
const lit = p => p.evaluate(() => { const v = [...document.querySelectorAll('button, a.btn')].filter(x => { if (x.disabled || !x.offsetParent) return false; const q = x.getBoundingClientRect(), t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return t && x.contains(t); }), e = v.find(x => x.matches('.primary')) ?? v.find(x => x.matches('.sp-next')) ?? v.find(x => x.id === 'guide' || x.id === 'goal38'); if (!e) return ''; const w = e.innerText.replace(/\s+/g, ' ').trim(); e.click(); return w || e.id || 'button'; });
const fight = p => p.evaluate(async () => { const R = window.__run, t0 = performance.now(); let n = 0; if (!R) return; const g = R.r3?.(); if (g) g.render = () => {}; /* the hall is not drawn meanwhile */ while (!R.done && !document.querySelector('.holdres') && performance.now() - t0 < 20_000) { document.querySelector('.hr-over button:not([hidden]):not(#hr-resume)')?.click(); R.P.hp = R.P.max; const hx = +(document.querySelector('[data-hx]')?.dataset.hx ?? 0), foe = R.enemies.filter(e => e.hp > 0).sort((a, b) => Math.hypot(a.x - R.P.x, a.y - R.P.y) - Math.hypot(b.x - R.P.x, b.y - R.P.y))[0];
  for (const e of R.enemies) e.hp = Math.min(e.hp, 20); if (R.open) { const by = R.P.y > R.spot.y - 60 && R.P.y < R.spot.y + 190 && Math.abs(R.P.x - R.spot.x) < 110; /* round the camp fire, not into it */ R.joy(by ? 1 : Math.max(-1, Math.min(1, -hx / 40)), by ? -.3 : -1); } else if (foe && n % 8 < 3) { const d = Math.hypot(foe.x - R.P.x, foe.y - R.P.y) || 1; R.joy((foe.x - R.P.x) / d, (foe.y - R.P.y) / d); } else if (!foe) { const x = R.spot.x - R.P.x, y = R.spot.y - R.P.y, d = Math.hypot(x, y) || 1; R.joy(x / d, y / d); } else R.joy(0, 0); R.adv(.25); if (++n % 6 === 0) await new Promise(f => setTimeout(f)); } R.joy(0, 0); }).catch(() => {});
const finish = async p => { log('a run begins'); await p.waitForSelector('.hr-pause', { timeout: 40_000 }); for (let i = 0; i < 40 && !await p.$('.holdres'); i++) { await fight(p); await wait(p, 300); if (i > 1) { log(await p.evaluate(() => { const R = window.__run; return R ? JSON.stringify({ room: R.room, kind: R.kind, open: R.open, done: R.done, paused: R.paused, at: [R.P.x | 0, R.P.y | 0], foes: R.enemies.map(e => [e.x | 0, e.y | 0, e.hp | 0]), hx: document.querySelector('[data-hx]')?.dataset.hx, over: document.querySelector('.hr-over')?.innerText.slice(0, 80) }) : 'no run'; })); await p.screenshot({ path: join(out, 'slow.png') }); } } await p.waitForSelector('.holdres', { timeout: 15_000 }); await wait(p, 700); log('a run ends'); };
const opened = async p => { log('a chest'); await wait(p, 300); for (let i = 0; i < 30 && await p.$('.co-ov, .r53'); i++) { await p.mouse.click(195, 420); await wait(p, 600); if (i > 4) { await lit(p); await wait(p, 500); } } };
const state = p => p.evaluate(() => JSON.parse(localStorage.getItem('riftforge-state-v3')));

try {
  for (let day = 1; day <= DAYS; day++) {
    const p = await ctx.newPage(), t0 = Date.now(), pressed = []; p.on('pageerror', e => bad.push(`day ${day}: ${e.message.slice(0, 200)}`)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|WebSocket/.test(m.text())) bad.push(`day ${day}: console: ${m.text().slice(0, 200)}`); });
    await p.goto(`${url}/?stage=0&debug3d`, { timeout: 40_000 }); await p.waitForSelector('#t-go, main.view', { timeout: 40_000 }); await wait(p, 1200); await p.screenshot({ path: join(out, `day${day}-a.png`) });
    if (await p.$('#t-go')) { await p.click('#t-go'); await wait(p, 1500); }
    if (day === 1) { await finish(p); await p.screenshot({ path: join(out, 'day1-result.png') }); for (let i = 0; i < 30 && !await p.$('.co-ov'); i++) { pressed.push(await lit(p)); await wait(p, 700); if (await p.$('.sh16-gate106')) await p.screenshot({ path: join(out, 'day1-wallet.png') }); } if (!await p.$('.co-ov')) throw new Error(`day 1: the lit buttons do not lead to the first chest: ${pressed.join(' | ')}`); await opened(p); }
    await shut(p); await p.screenshot({ path: join(out, `day${day}-b.png`) });
    for (let r = day === 1 ? 1 : 0; r < RUNS; r++) { for (let i = 0; i < 6; i++) { await shut(p); if (await p.click('.dock [data-tab="rift"]', { timeout: 2500 }).then(() => true, () => i > 4 && Promise.reject(new Error(`day ${day}: the way to the Rift stays covered`)))) break; } await wait(p, 700); await shut(p); const go = await p.$('#rs-start'); if (!go) { bad.push(`day ${day}: no button to start a run`); break; } await go.click(); try { await p.waitForSelector('.hr-pause', { timeout: 25_000 }); } catch { say.push(`day ${day}: run ${r + 1} did not start (energy or a question)`); await p.screenshot({ path: join(out, `day${day}-norun.png`) }); break; } await finish(p); if (r === RUNS - 1) await p.screenshot({ path: join(out, `day${day}-c.png`) }); for (let i = 0; i < 6 && await p.$('.holdres'); i++) { await lit(p); await wait(p, 600); if (await p.$('.hr-pause')) { await finish(p); r++; } await opened(p); } }
    for (const tab of ['home', 'squad', 'forge', 'chests', 'arena', 'market']) { await shut(p); const b = p.locator(tab === 'home' ? '.dock #hold' : `.dock [data-tab="${tab}"]`).first(); if (!await b.count()) continue; await b.click({ timeout: 2500 }).catch(() => {}); await wait(p, 900);
      for (let i = 0, was = ''; i < (tab === 'home' ? 12 : 3); i++) { if (tab !== 'home' || i % 4 === 0) await shut(p); if (tab === 'home' && i && i % 4 === 0) { await p.locator('.dock #hold:not([aria-current])').click({ timeout: 1200 }).catch(() => {}); await wait(p, 500); } const w = await lit(p); if (!w) { if (tab === 'home') { log(`home: nothing lit at ${await p.evaluate(() => location.hash + ' ' + [...document.querySelectorAll('.modal, .toast')].map(x => x.className + ': ' + x.innerText.slice(0, 60)).join(' / '))}`); continue; } break; } if (w === was) i -= .7; /* the smith strikes several times */ else { was = w; pressed.push(`${tab}: ${w}`); } log(`${tab}: ${w}`); await wait(p, 900); await p.screenshot({ path: join(out, `day${day}-${tab}.png`) }); if (await p.$('.b5')) { await p.click('[data-fast]').catch(() => {}); await p.waitForSelector('.b5', { state: 'detached', timeout: 60_000 }).catch(() => bad.push(`day ${day}: an arena fight did not end`)); break; } if (await p.$('.co-ov')) await opened(p); if (await p.$('.hr-pause')) { await finish(p); break; } } }
    await shut(p); await wait(p, 2500); const s = await state(p); await p.evaluate(d => localStorage.setItem('days-shift', String(d)), day * 864e5); await p.close({ runBeforeUnload: true }); await wait(await ctx.newPage(), 300); for (const x of ctx.pages()) await x.close();
    const board = await fetch(`${url}/api/board`).then(r => r.json()); if (!board.bases) bad.push(`day ${day}: the base stands in no list, so its save did not arrive or was not believed`);
    say.push(`day ${String(day).padStart(2)}: Keep ${s.bld?.keep ?? 1}, floor ${s.hold?.depth ?? 0}, ${s.hold?.runs ?? 0} runs, ${s.heroes.length} heroes (${s.heroes.filter(h => h.born).length} numbered), gold ${Math.round(s.gold)}, dust ${Math.round(s.dust)}, shards ${s.shards?.n ?? 0}, board ${board.top[0]?.score ?? 0}, ${Math.round((Date.now() - t0) / 1000)} s`); console.log(say.at(-1)); console.log('   ', pressed.join(' | ').slice(0, 600));
    writeFileSync(SHIFT, String(day * 864e5)); await new Promise(f => setTimeout(f, 300));
  }
  if (asked !== 1) bad.push(`the wallet was asked ${asked} times, not once`);
} catch (e) { bad.push(`stopped: ${e.message.split('\n')[0]}`); for (const x of ctx.pages()) await x.screenshot({ path: join(out, 'stopped.png') }).catch(() => {}); }
await browser.close(); server.kill();
console.log([...new Set(say.filter(x => /did not start/.test(x)))].join('\n')); console.log(bad.length ? `FAIL\n  ${[...new Set(bad)].join('\n  ')}` : 'ok: every day began, the save was found again and nothing broke', `\npictures: ${out}`); process.exit(bad.length ? 1 : 0);
