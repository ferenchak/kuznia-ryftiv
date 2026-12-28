// The walk before every release: a phone, a save from the middle of the game, and every screen opened as a player would open it.
//   npm run walk                      the build in dist/, on a server this script starts itself
//   npm run walk -- --url https://…   any other address; the save lives in its own slot, and test slots are not counted as players
// Three players walk on every release: `new`, the middle of the game (most steps), and `late`; `small` looks at the tabs on 360 by 640 and on a phone on its side.
//   npm run walk -- --only arena,run  some steps;  --lang fr  another language for the screens;  --out <folder>  where the pictures go;  --query base=3d  the same walk with the base in 3D
// The step `new` starts with no save at all (title, first fight, result, story, first chest), `late` with one from the far side of the map.
// A step fails on an error in the page, a missing file, an empty or black picture, or English left in another language.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const here = import.meta.dirname, args = process.argv.slice(2), arg = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const need = createRequire(import.meta.url), { chromium } = (() => { try { return need('playwright'); } catch { return createRequire('/opt/node22/lib/node_modules/')('playwright'); } })();
const PORT = 4390, url = arg('url', `http://localhost:${PORT}`).replace(/\/$/, ''), out = arg('out', join(tmpdir(), 'riftforge-walk')), only = arg('only', '').split(',').filter(Boolean), other = arg('lang', 'uk'), more = arg('query', '') && `&${arg('query', '')}`;
const save = readFileSync(join(here, 'save.json'), 'utf8'), local = url.includes('localhost'), WAIT = 20_000;
mkdirSync(out, { recursive: true });

const tap = async (p, s) => { await p.waitForSelector(s, { timeout: WAIT, state: 'attached' }); await p.evaluate(q => [...document.querySelectorAll(q)].pop().click(), s); };
const still = (p, ms = 900) => p.waitForTimeout(ms);
/** The walk plays for the hero: it keeps them alive, moves the clock and walks to the open door; everything else is the game's own. */
const fight = (p, stop) => p.evaluate(async stop => { const R = window.__run; if (!R) return -1; const t0 = performance.now(); let n = 0;
      while (R.room < stop && !R.done && performance.now() - t0 < 45_000) { document.querySelector('.hr-over button:not([hidden]):not(#hr-resume)')?.click(); R.P.hp = R.P.max; const hx = +(document.querySelector('[data-hx]')?.dataset.hx ?? 0), foe = R.enemies.filter(e => e.hp > 0).sort((a, b) => Math.hypot(a.x - R.P.x, a.y - R.P.y) - Math.hypot(b.x - R.P.x, b.y - R.P.y))[0];
        for (const e of R.enemies) e.hp = Math.min(e.hp, 20); // one hit each
        if (R.open) R.joy(Math.max(-1, Math.min(1, -hx / 40)), -1); else if (foe && n % 8 < 3) { const d = Math.hypot(foe.x - R.P.x, foe.y - R.P.y) || 1; R.joy((foe.x - R.P.x) / d, (foe.y - R.P.y) / d); } else R.joy(0, 0);
        R.adv(.25); if (++n % 6 === 0) await new Promise(f => setTimeout(f)); } R.joy(0, 0); return R.room; }, stop);
/** name: [tab, language, what to do there]. `shot` looks at the screen: it takes a picture and checks it. */
const STEPS = {
  town: ['home', other, async (p, shot) => { await still(p, 2500); await shot(); await tap(p, '[data-b="keep"], [data-b=keep]'); await still(p); await shot('keep'); }],
  rift: ['rift', other, async (p, shot) => { await still(p, 1500); await shot(); await tap(p, '[data-rs-side="tasks"], [data-rsside="tasks"]').catch(() => tap(p, '.rs-side, [data-rs-map]')); await still(p); await shot('tasks'); await tap(p, '.modal [data-close], .modal .x'); await still(p); await tap(p, '[data-rs-more]'); await still(p); await shot('other'); }],
  heroes: ['squad', other, async (p, shot) => { await still(p, 1500); await shot(); await tap(p, '[data-sq="card"]'); await still(p); await shot('card'); await tap(p, '[data-act="3d"]'); await p.waitForSelector('.on3d', { timeout: WAIT }); await still(p, 1500); await shot('model'); }],
  pyre: ['squad', other, async (p, shot) => { await still(p, 1200); await tap(p, '#hs-heroes, [data-hs="heroes"]'); await still(p); await shot('all'); await tap(p, '[data-pyre]'); await still(p); await shot();
    // one hero burns: a short press must do nothing, a long one lights a flame
    await tap(p, '[data-pick]'); await still(p, 500); const b = await p.locator('[data-burn]').boundingBox(), press = async ms => { await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await still(p, ms); await p.mouse.up(); };
    await press(200); if (await p.$('[data-on]')) throw new Error('a short press burned a hero'); await still(p, 300); await shot('pick'); await press(1700); await p.waitForSelector('[data-on]', { timeout: WAIT }); await still(p); await shot('lit'); }],
  forge: ['forge', other, async (p, shot) => { await still(p, 2000); await shot(); }],
  market: ['market', other, async (p, shot) => { await still(p, 1200); await shot(); }],
  clan: ['clan', other, async (p, shot) => { await still(p, 1000); await shot('join'); await tap(p, '[data-join]'); await still(p); await shot();
    for (const v of ['guild', 'centre']) { await tap(p, `[data-seg="pl"][data-v="${v}"]`); await still(p); await shot(v); }
    // nine spots, a neighbour behind a tap, and the full page behind Details
    const n = await p.locator('[data-spot]').count(); if (n !== 9) throw new Error(`${n} spots on the map, not nine`); await tap(p, '[data-spot]'); await still(p); await shot('near'); await tap(p, '.modal [data-close]'); await still(p);
    for (const v of ['centre', 'guild', 'clan']) { await tap(p, `[data-seg="pl"][data-v="${v}"]`); await still(p, 400); await tap(p, '[data-more]'); await still(p); await shot(`${v}-page`); } }],
  chest: ['chests', other, async (p, shot) => { await still(p, 2500); await shot('temple'); await tap(p, '#open'); await p.waitForSelector('.co-ov', { timeout: WAIT }); await still(p, 1800); await shot('opening');
    for (let i = 0; i < 14 && await p.$('.co-ov'); i++) { await p.mouse.click(195, 420); await still(p, 900); } await shot('hero'); }],
  arena: ['arena', other, async (p, shot) => { await still(p, 1000); await shot(); await tap(p, '#ar-go'); await p.waitForSelector('.b5', { timeout: WAIT }); await still(p, 3000); await shot('fight'); await tap(p, '[data-fast]');
    await p.waitForSelector('.b5', { state: 'detached', timeout: 60_000 }); await still(p, 1200); await shot('result'); }],
  run: ['rift', other, async (p, shot) => { await still(p, 1000); await tap(p, '#rs-start'); await p.waitForSelector('.hr-pause', { timeout: 40_000 }); await still(p, 3000); await shot('room1');
    const room = await fight(p, 3);
    if (room < 3) { const at = await p.evaluate(() => { const R = window.__run; return R ? { room: R.room, kind: R.kind, task: R.rt, open: R.open, paused: R.paused, done: R.done, hero: [R.P.x | 0, R.P.y | 0], foes: R.enemies.map(e => [e.x | 0, e.y | 0, e.hp | 0]), cover: R.props.map(q => [q.x | 0, q.y | 0, q.r | 0]), over: document.querySelector('.hr-over')?.innerText.slice(0, 80) } : 'no run'; });
      writeFileSync(join(out, 'run-stopped.json'), JSON.stringify({ at, console: p.lines }, null, 1)); throw new Error(`the run stopped at room ${room}: ${JSON.stringify(at)}`); } await still(p, 1200); await p.evaluate(() => document.querySelector('.hr-over button:not([hidden]):not(#hr-resume)')?.click()); await still(p, 1200); await shot('room3'); }],
  // the smallest phone and a phone on its side: every tab, no sideways scroll, nothing too small for a thumb
  small: ['home', other, async (p, shot) => { for (const [w, h] of [[360, 640], [844, 390]]) { await p.setViewportSize({ width: w, height: h }); await still(p, 900);
    for (const t of ['home', 'squad', 'rift', 'forge', 'chests', 'market', 'arena']) { await tap(p, t === 'home' ? '.dock #hold, .dock [data-tab="home"]' : `.dock [data-tab="${t}"]`); await still(p, 1300); await shot(`${t}-${w}`);
      const wrong = await p.evaluate(() => { const o = []; if (document.documentElement.scrollWidth > innerWidth + 1) o.push(`the page is ${document.documentElement.scrollWidth - innerWidth} px too wide`);
        for (const b of document.querySelectorAll('button, a[href], select, input')) { const r = b.getBoundingClientRect(); if (!r.width || b.closest('[inert]') || !b.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || b.matches('.t-link, .tb')) continue; /* a caption over a building: the building itself is the button */ if (Math.min(r.width, r.height) < 32) o.push(`too small for a thumb, ${Math.round(r.width)} by ${Math.round(r.height)}: ${b.id || b.className || b.textContent.trim().slice(0, 20)}`); } return [...new Set(o)].slice(0, 6); });
      if (wrong.length) p.wrong = [...p.wrong ?? [], ...wrong.map(x => `small-${t}-${w}: ${x}`)]; } } }],
  // a player who has never been here: everything they meet is pressed the way it asks to be pressed, by the lit button
  new: ['', other, async (p, shot) => { await p.waitForSelector('#t-go', { timeout: WAIT }); await still(p, 1200); await shot('title'); await tap(p, '#t-go'); await p.waitForSelector('.hr-pause', { timeout: 40_000 }); await still(p, 2500); await shot('fight');
    for (let i = 0; i < 40 && !await p.$('.holdres'); i++) { await fight(p, 99).catch(() => {}); await still(p, 400); } await p.waitForSelector('.holdres', { timeout: WAIT }); await still(p, 1500); await shot('result');
    const next = () => p.evaluate(() => { const v = [...document.querySelectorAll('button')].filter(x => { if (x.disabled || !x.offsetParent) return false; const q = x.getBoundingClientRect(), t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return t && x.contains(t); });
      const e = v.find(x => x.matches('.primary')) ?? v.find(x => x.matches('.sp-next')); e?.click(); return !!e; });
    let story = false; for (let i = 0; i < 25 && !await p.$('.co-ov'); i++) { if (!story && await p.$('.story-play')) { story = true; await still(p, 700); await shot('story'); } await next(); await still(p, 700); }
    if (!story) throw new Error('the story did not come after the first run'); if (!await p.$('.co-ov')) throw new Error('the lit buttons do not lead to the first chest'); await still(p, 1800); await shot('chest');
    for (let i = 0; i < 14 && await p.$('.co-ov'); i++) { await p.mouse.click(195, 420); await still(p, 900); } for (let i = 0; i < 3 && await p.$('.co-ov'); i++) { await next(); await still(p, 1500); } await still(p, 900); await shot('after'); }, { fresh: true }],
  late: ['rift', other, async (p, shot0) => { const shot = async n => { for (let i = 0; i < 3 && await p.$('.modal :is([data-close], [data-x])'); i++) { await tap(p, '.modal :is([data-close], [data-x])'); await still(p, 700); } await shot0(n); }; await still(p, 1500); await shot('rift'); for (const [t, n] of [['squad', 'heroes'], ['forge', 'forge'], ['market', 'market'], ['chests', 'temple'], ['arena', 'arena']]) { await tap(p, t === 'home' ? '.dock #hold, .dock [data-tab="home"]' : `.dock [data-tab="${t}"]`); await still(p, 1100); await shot(n); }
    await tap(p, '.dock #hold, .dock [data-tab="home"]'); await still(p, 2200); await shot('town'); await tap(p, '.res .rz'); await still(p); await tap(p, '.pu-flip'); await still(p); await shot0('purse'); await tap(p, '.modal [data-close]'); await still(p); await tap(p, '.dock [data-tab="rift"]'); await still(p);
    // the sheets that only a late player opens
    for (const s of ['far', 'season']) { await tap(p, '[data-rs-more]'); await still(p); await tap(p, `.modal [data-rs-side="${s}"]`); await still(p, 1200); await shot0(s); await tap(p, '#hx'); await still(p); } await tap(p, '#rs-start'); await p.waitForSelector('.hr-pause', { timeout: 40_000 }); await still(p, 3000); await shot('fight'); }, { late: true }],
};
/** Day sixty and later: every floor cleared, strong heroes, high buildings. */
const lateSave = () => { const s = JSON.parse(save); Object.assign(s, { gold: 1_840_000, dust: 312_000, xp: 900_000, hearts: 4 }); for (const k of Object.keys(s.bld)) s.bld[k] = Math.max(s.bld[k], 14); s.bld.keep = 30;
  Object.assign(s.hold, { depth: 30, runs: 640, deep: 41, rooms: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, 20])), c5: Array.from({ length: 30 }, (_, i) => i + 1) }); for (const h of s.heroes) h.lvl = 60; return JSON.stringify(s); };

/** Words that only English has: a text in Latin letters with two of them was not translated. Names alone do not have them. */
const EN = /\b(the|your|you|are|with|for|and|from|this|that|of|have|every|by|at|has|will|when)\b/gi; // not `to`, `a`, `on`, `in`: Polish, Italian and German have them too
const leftovers = p => p.evaluate(([re, uk]) => { const R = new RegExp(re, 'gi'), seen = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const e = w.currentNode.parentElement, t = w.currentNode.data.trim(); if (!e || !e.getClientRects().length || e.closest('script,style,.r53 h2')) continue; // a hero's name is never translated
    if (!/[^\u0000-\u024f\u2000-\u206f]/.test(t) && !!t && (t.split(/\s+/).length > 3 && (t.match(R) ?? []).length >= 2 || (uk && /\b[a-z]{3,}[ -][a-z]{3,}/.test(t)))) seen.add(t.slice(0, 90)); }
  return [...seen]; }, [EN.source, other === 'uk']);
/** Buttons whose words run out of them. Rows that scroll and lines that end in an ellipsis are meant to be cut. */
const cut = p => p.evaluate(() => { const out = new Set(); for (const b of document.querySelectorAll('button.btn, .btn')) { const r = b.getBoundingClientRect(); if (!r.width || !b.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
  const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (!w.currentNode.data.trim() || getComputedStyle(w.currentNode.parentElement).textOverflow === 'ellipsis') continue; const g = document.createRange(); g.selectNodeContents(w.currentNode); const t = g.getBoundingClientRect(); if (t.width > 2 && t.height > 2 && (t.left < r.left - 2 || t.right > r.right + 2)) out.add(b.innerText.trim().replace(/\s+/g, ' ').slice(0, 60)); } } return [...out]; });
/** Words that lie on other words: both can be seen, and nothing solid is between them. */
const overlaps = p => p.evaluate(() => { const all = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '*{pointer-events:auto!important}' })), L = [], top = [...document.querySelectorAll('.modal')].pop() ?? document.body, w = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.data.trim() || !e || e.closest('script,style,.toast,.dmg,canvas') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; let far = false; for (let n = e; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if ((n.offsetWidth <= 2 || n.offsetHeight <= 2) && c.overflow !== 'visible' || c.clipPath !== 'none' && n.offsetHeight < 4) { far = true; break; } } if (far) continue; // said aloud, not shown
    const g = document.createRange(); g.selectNodeContents(w.currentNode); let T = 0, B = innerHeight, l = 0, R = innerWidth; for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).overflow !== 'visible') { const q = n.getBoundingClientRect(); T = Math.max(T, q.top); B = Math.min(B, q.bottom); l = Math.max(l, q.left); R = Math.min(R, q.right); }
    for (const q of g.getClientRects()) { const r = { left: Math.max(q.left, l), right: Math.min(q.right, R), top: Math.max(q.top, T), bottom: Math.min(q.bottom, B) }; r.width = r.right - r.left; r.height = r.bottom - r.top; if (r.width > 4 && r.height > 6 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) L.push({ e, r, t: w.currentNode.data.trim().slice(0, 40) }); } }
  const solid = e => { const c = getComputedStyle(e), a = c.backgroundColor.match(/[\d.]+/g) ?? []; return (a.length === 3 || +a[3] > .55) && a.length > 2 || c.backgroundImage !== 'none' || e.matches('img, canvas, video'); }, out = new Set();
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue; const x = Math.max(a.r.left, b.r.left), X = Math.min(a.r.right, b.r.right), y = Math.max(a.r.top, b.r.top), Y = Math.min(a.r.bottom, b.r.bottom); if (X - x < 8 || Y - y < 7) continue;
    const at = document.elementsFromPoint((x + X) / 2, (y + Y) / 2), ia = at.findIndex(n => a.e === n || n.contains(a.e)), ib = at.findIndex(n => b.e === n || n.contains(b.e)); if (ia < 0 || ib < 0 || at.slice(0, Math.max(ia, ib)).some(solid)) continue; out.add(`${a.t} / ${b.t}`); }
  all.remove(); return [...out]; });
/** The pictures that are meant to show a sheet; on any other, a sheet hides what the step came to see. */
const SHEETS = new Set(['town-keep', 'rift-tasks', 'rift-other', 'heroes-card', 'heroes-model', 'clan-near', 'arena-fight', 'arena-result', 'pyre', 'pyre-pick', 'pyre-lit', 'chest-opening', 'chest-hero', 'late-purse', 'late-far', 'late-season']);
/** Light and variety of a picture: a black screen has no light, an empty one has no variety. */
async function flat(eye, png) {
  return eye.evaluate(async b => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement('canvas'); c.width = 78; c.height = 168; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 78, 168); const d = g.getImageData(0, 12, 78, 130).data, l = [], n = {};
    for (let k = 0; k < d.length; k += 4) { const v = d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; l.push(v); const q = (d[k] >> 3) + ',' + (d[k + 1] >> 3) + ',' + (d[k + 2] >> 3); n[q] = (n[q] ?? 0) + 1; }
    const m = l.reduce((a, x) => a + x, 0) / l.length, s = Math.sqrt(l.reduce((a, x) => a + (x - m) ** 2, 0) / l.length), one = Math.max(...Object.values(n)) / l.length;
    return m < 9 || s < 7 ? `the picture is black or empty (light ${m.toFixed(0)}, variety ${s.toFixed(0)})` : one > .8 ? `one colour fills ${Math.round(one * 100)}% of the picture` : ''; }, png.toString('base64'));
}

async function walk(browser, name) {
  const [tab, lang, act, how = {}] = STEPS[name], bad = [], slot = `walk-${name}`, ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await ctx.newPage(), eye = await ctx.newPage(), t0 = Date.now(), shut = []; let shots = 0;
  const art = u => local && /\/art\//.test(u); // the pictures under /art/ are fetched by the live server
  p.on('pageerror', e => bad.push(`error: ${e.message.slice(0, 200)}`));
  p.lines = []; p.on('console', m => { p.lines.push(`${m.type()}: ${m.text().slice(0, 300)}`); if (p.lines.length > 60) p.lines.shift(); if (m.type() === 'error' && !/Failed to load resource|net::ERR|WebSocket/.test(m.text())) bad.push(`console: ${m.text().slice(0, 200)}`); });
  p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(url) && !art(r.url())) bad.push(`${r.status()}: ${r.url().slice(url.length, url.length + 120)}`); });
  await p.addInitScript(([k, s, l]) => { localStorage.setItem('riftforge-lang', l); if (!s) return; sessionStorage.setItem('rf-title', '1'); sessionStorage.setItem('rf-coach', '1'); if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [`riftforge-state-v3:${slot}`, how.fresh ? '' : how.late ? lateSave() : save, lang]);
  const shot = async (part = '') => { const n = part ? `${name}-${part}` : name, png = await p.screenshot({ path: join(out, `${n}.png`) }), f = await flat(eye, png); shots++; if (f) bad.push(`${n}: ${f}`);
    if (!SHEETS.has(n) && !how.fresh && await p.$('.modal, .story-play, .fg-duel, .co-ov')) bad.push(`${n}: a sheet covers the screen: “${(await p.locator('.modal, .story-play, .fg-duel, .co-ov').last().innerText()).trim().replace(/\s+/g, ' ').slice(0, 60)}”`);
    if (await p.$('.dock') && !await p.$('main.v-home') && await p.$('.toast.epic')) bad.push(`${n}: news outside the Town: “${(await p.locator('.toast.epic').first().innerText()).slice(0, 70)}”`);
    for (const t of await overlaps(p)) bad.push(`${n}: words on words: ${t}`);
    for (const t of await cut(p)) bad.push(`${n}: a button cuts its words: “${t}”`);
    if (lang !== 'en') for (const t of await leftovers(p)) bad.push(`${n}: English left: “${t}”`); };
  // a test address makes every run a practice one; the first run must pay, or nothing comes after it
  if (how.fresh) await p.route('**/assets/main-*.js', async r => { const q = await r.fetch(), t = await q.text(), n = t.replace(/\/\[\?&\]debug3d\/\.test\(location\.search\)/, 'false'); if (n === t) bad.push('the practice switch was not found in the code'); await r.fulfill({ response: q, body: n }); });
  try { await p.goto(`${url}/?slot=${slot}&stage=0&debug3d${more}#${tab}`, { timeout: 40_000 }); await p.waitForSelector(how.fresh ? '#t-go' : 'main.view', { timeout: 40_000 }); if (!how.fresh) { await still(p, 1600); for (let i = 0; i < 4 && await p.$('.modal :is([data-close], [data-x])'); i++) { shut.push((await p.locator('.modal').last().innerText()).trim().replace(/\s+/g, ' ').slice(0, 50)); await tap(p, '.modal :is([data-close], [data-x])'); await still(p, 700); } } await act(p, shot); }
  catch (e) { bad.push(`stopped: ${e.message.split('\n')[0].slice(0, 600)}`); await p.screenshot({ path: join(out, `${name}-stopped.png`) }).catch(() => {}); }
  bad.push(...p.wrong ?? []); await ctx.close(); const list = [...new Set(bad)]; console.log(`${list.length ? 'FAIL' : 'ok  '} ${name.padEnd(7)} ${shots} screens, ${((Date.now() - t0) / 1000).toFixed(0)} s${shut.length ? `, closed first: ${shut.join('; ')}` : ''}${list.map(x => `\n       ${x}`).join('')}`); return { name, bad: list };
}

const server = arg('url') ? null : spawn('node', [join(here, '../../server.mjs')], { env: { ...process.env, PORT: String(PORT), LEDGER_DIR: join(out, 'ledger') }, stdio: 'ignore' });
if (server) for (let i = 0; i < 40; i++) { try { await fetch(url); break; } catch { await new Promise(f => setTimeout(f, 250)); } }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), todo = Object.keys(STEPS).filter(n => !only.length || only.includes(n)), res = [];
await Promise.all([0, 1, 2].map(async () => { for (let n; (n = todo.shift());) res.push(await walk(browser, n)); }));
await browser.close(); server?.kill(); writeFileSync(join(out, 'walk.json'), JSON.stringify({ url, when: new Date().toISOString(), res }, null, 1));
if (!res.length) { console.log(`No such step. The steps: ${Object.keys(STEPS).join(', ')}`); process.exit(1); }
const fails = res.filter(r => r.bad.length).length; console.log(fails ? `${fails} of ${res.length} steps failed. Pictures: ${out}` : `All ${res.length} steps passed. Pictures: ${out}`); process.exit(fails ? 1 : 0);
