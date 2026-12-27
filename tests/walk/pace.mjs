// The frame budget of every screen, held on every release: what a screen may ask of a phone while nobody touches it.
//   npm run pace                  the build in dist/;  --only home,rift  some screens;  --show  only the numbers, no verdict
// What is counted does not depend on the graphics card: `ms` of scripts, styles and layout in one second, `styles` recalculated in one second,
// `nodes` of the page, `loops` (animations that never end). A desktop here is about six times as fast as a weak phone, so 40 ms a second
// is 240 there, a quarter of its time; the living Town may take twice that. The fight is counted per frame: 11 ms here, on software graphics.
// budget.json holds the limits, about one and a half times what v112 needs. A screen that needs more is made lighter first; the limit is raised only with a reason in the README.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const here = import.meta.dirname, args = process.argv.slice(2), only = (args[args.indexOf('--only') + 1] ?? '').split(','), some = args.includes('--only');
const need = createRequire(import.meta.url), { chromium } = (() => { try { return need('playwright'); } catch { return createRequire('/opt/node22/lib/node_modules/')('playwright'); } })();
const BUDGET = JSON.parse(readFileSync(join(here, 'budget.json'), 'utf8')), PORT = 4391, url = `http://localhost:${PORT}`, save = readFileSync(join(here, 'save.json'), 'utf8');
const tmp = mkdtempSync(join(tmpdir(), 'rf-pace-')), server = spawn('node', [join(here, '../../server.mjs')], { env: { ...process.env, PORT: String(PORT), LEDGER_DIR: tmp }, stdio: 'ignore' });
process.on('exit', () => { server.kill(); rmSync(tmp, { recursive: true, force: true }); });
for (let i = 0; i < 40; i++) { try { await fetch(url); break; } catch { await new Promise(f => setTimeout(f, 250)); } }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), wait = ms => new Promise(f => setTimeout(f, ms)); let fails = 0;
// one screen at a time, or they would count each other's work
for (const [tab, may] of Object.entries(BUDGET)) { if (some && !only.includes(tab)) continue;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await ctx.newPage();
  await p.addInitScript(([k, s]) => { sessionStorage.setItem('rf-title', '1'); sessionStorage.setItem('rf-coach', '1'); if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, ['riftforge-state-v3:pace', save]);
  await p.goto(`${url}/?slot=pace&live=0#${tab === 'fight' ? 'rift' : tab}`); await p.waitForSelector('main.view'); await wait(1800);
  for (let i = 0; i < 4 && await p.evaluate(() => { const x = [...document.querySelectorAll('.modal :is([data-close], [data-x])')].pop(); x?.click(); return !!x; }); i++) await wait(600);
  if (tab === 'fight') { await p.evaluate(() => document.querySelector('#rs-start').click()); await p.waitForSelector('.hr-pause', { timeout: 40_000 }); }
  await wait(4000); const c = await ctx.newCDPSession(p); await c.send('Performance.enable');
  const read = async () => { const m = Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); return { ms: (m.ScriptDuration + m.LayoutDuration + m.RecalcStyleDuration) * 1000, styles: m.RecalcStyleCount, t: m.Timestamp }; };
  await p.evaluate(() => { window.__f = 0; const f = () => { window.__f++; requestAnimationFrame(f); }; f(); }); const f0 = await p.evaluate(() => window.__f), a = await read(); await wait(4000); const b = await read(), f1 = await p.evaluate(() => window.__f), s = b.t - a.t;
  const got = tab === 'fight' ? { ms: (b.ms - a.ms) / Math.max(1, f1 - f0) } : { ms: (b.ms - a.ms) / s, styles: (b.styles - a.styles) / s };
  Object.assign(got, await p.evaluate(() => ({ nodes: document.querySelectorAll('*').length, loops: document.getAnimations().filter(x => x.playState === 'running' && x.effect?.getComputedTiming().iterations === Infinity && x.effect.target?.checkVisibility()).length })));
  const over = Object.entries(may).filter(([k, v]) => got[k] > v); if (over.length) fails++;
  console.log(`${over.length ? 'OVER' : 'ok  '} ${tab.padEnd(7)} ${Object.entries(got).map(([k, v]) => `${k} ${v < 10 ? v.toFixed(1) : Math.round(v)}${may[k] ? ` of ${may[k]}` : ''}`).join(', ')}`); await ctx.close(); }
await browser.close(); console.log(fails ? `${fails} screens are over their budget.` : 'Every screen is inside its budget.'); process.exit(fails && !args.includes('--show') ? 1 : 0);
