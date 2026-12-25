// The public page of one number, /hero/<rarity>/<number>, its picture for link previews (.jpg) and its figure in its own casting (.webp);
// and the hero of a birthday, /hero/day and /hero/day/<day>-<month>, for people who have no hero yet. The day is in the address only.
// A light page of its own: no script, no game code. It says only what the devnet record knows (ledger.mjs) and what is fixed for
// ever: who a number is (shared/places.mjs) and the story's words for it (build/words.mjs, made from src by `npm run build`).
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { callerOf } from './client.mjs';
import { hidOf, rng, SUPPLY } from './shared/places.mjs';
import { BEATS, beatOf } from './shared/night.mjs';

const HERE = import.meta.dirname, IMG = [join(HERE, 'dist/img'), join(HERE, 'public/img')].find(existsSync);
const TIERS = ['common', 'uncommon', 'rare', 'mythic', 'legendary'], TIER = ['Common', 'Uncommon', 'Rare', 'Mythic', 'Legendary'], COL = ['#b4bccd', '#6fdb69', '#5bb5ff', '#bd93ff', '#ffc247'];
const num = n => n.toLocaleString('en'), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// ---------- what is known ----------
let words = null, wordsAt = 0;
/** The story's words: none (a plain name is shown) while the build has not made them. */
async function story() {
  if (words || Date.now() - wordsAt < 1e4) return words; wordsAt = Date.now();
  try { words = await import('./build/words.mjs'); } catch (e) { console.warn('share: no words yet:', e.message); } return words;
}
let record;
/** The record of this server; a server without one answers null for every number. */
async function place(t, n) {
  if (record === undefined) try { record = (await import('./ledger.mjs')).placeRecord; } catch (e) { record = null; if (e.code !== 'ERR_MODULE_NOT_FOUND') console.error('share:', e.message); }
  try { return await record?.(t, n) ?? null; } catch { return null; }
}
/** Everything the page and the picture say about one number. */
export async function about(t, n) {
  const hid = hidOf(t, n), w = await story(), safe = f => { try { return f() ?? {}; } catch { return {}; } };
  const base = safe(() => w.heroOf(hid)), p = safe(() => w.personOf(t, n)), m = safe(() => w.momentOf(t, n));
  const name = (p.name || base.name || 'A hero').replace(/,$/, ''), by = p.byname || '';
  return { t, n, hid, name, by, full: by ? `${name}${/^(the|of|from|with|who)\b/i.test(by) ? ', ' : ' '}${by}` : base.short || name, vow: p.vow || base.line || '', home: p.home || '', mark: p.mark || '', life: safe(() => ({ s: w.lifeOf({ ...p, vow: '' }) })).s || '', memory: p.memory || '', moment: m.line || '', time: m.line ? m.time : '', beat: m.line ? m.beat : 0, seal: safe(() => ({ s: w.sealSVG(t, n, 480) })).s || '', rec: await place(t, n) };
}
const called = p => (p.byname ? `${p.name}${/^(the|of|from|with|who)\b/i.test(p.byname) ? ', ' : ' '}${p.byname}` : p.name);
const which = a => `${TIER[a.t]} ${num(a.n)} of ${num(SUPPLY[a.t])}`;
/** One sentence on where this number is now, from the record alone. */
export function stateLine(a) {
  const r = a.rec, by = r?.heir, to = by && Number.isInteger(by[0]) && Number.isInteger(by[1]) ? `${TIER[by[0]]} ${num(by[1])}` : '';
  if (!r) return 'The devnet record can’t be reached right now, so this page can’t say whether this number is asleep, held or ash.';
  if (r.state === 'ash') return `Burned${r.ashAt ? ` on ${day(r.ashAt)}` : ''}${to ? `, and ${to} carries the fire` : ''}. This number will not come back.`;
  if (r.state === 'held') return `${r.how === 'claim' ? 'A guild claimed this place' : 'Answered a guild’s chest'}${r.since ? ` on ${day(r.since)}` : ''}, and is held by that guild today.${r.burnedFor ? ` ${r.burnedFor === 1 ? 'One numbered hero has' : `${num(r.burnedFor)} numbered heroes have`} burned for this one.` : ''}`;
  return 'Still asleep. No guild holds this number yet.';
}
/** How many of the same person there are at this rarity, when the record knows. */
function kinLine(a) {
  const k = a.rec?.kin; if (!k?.of) return ''; if (k.of === 1) return `The only ${TIER[a.t]} ${a.name} there will ever be.`;
  const parts = [k.asleep && `${num(k.asleep)} asleep`, k.held && `${num(k.held)} held`, k.ash && `${num(k.ash)} ash`].filter(Boolean);
  return `One of ${num(k.of)} ${TIER[a.t]} heroes who are ${a.name}, each from another moment of the same night: ${parts.length === 1 && k.asleep ? 'all still asleep' : parts.join(', ')}.`;
}

// ---------- the night in order, and the days of the year ----------
const ALL = SUPPLY.reduce((a, b) => a + b, 0), START = SUPPLY.map((_, i) => SUPPLY.slice(0, i).reduce((a, b) => a + b, 0));
const seatAt = i => { let t = 4; while (i < START[t]) t--; return [t, i - START[t] + 1]; };
let beats = null;
/** Whose beat it was: the place that stands at this second of the night. */
function atBeat(b) { if (!beats) { beats = new Uint16Array(BEATS + 1); for (let i = 0; i < ALL; i++) { const [t, n] = seatAt(i); beats[beatOf(t, n)] = i; } } return seatAt(beats[(b - 1 + BEATS) % BEATS + 1]); }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], LONG = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const isDay = (d, m) => m >= 1 && m <= 12 && d >= 1 && d <= LONG[m - 1], dayWords = (d, m) => `${d} ${MONTHS[m - 1]}`;
let days = null;
/** Every day of the year has a hero of its own, the same for ever and for everybody: 366 different places out of the ten thousand. */
export function heroOfDay(d, m) {
  if (!days) { const x = Array.from({ length: ALL }, (_, i) => i), q = rng('riftforge/days/1'); for (let i = 0; i < 366; i++) { const j = i + Math.floor(q() * (ALL - i)); [x[i], x[j]] = [x[j], x[i]]; } days = x.slice(0, 366); }
  return seatAt(days[LONG.slice(0, m - 1).reduce((a, b) => a + b, 0) + d - 1]);
}

// ---------- the picture ----------
let sharpP; const sharp = async (...x) => (await (sharpP ??= import('sharp'))).default(...x);
const FONT = { 'almendra-700': 'Almendra', 'exo2-500': 'Exo 2 Medium', 'exo2-600': 'Exo 2 SemiBold', 'exo2-700': 'Exo 2 Bold' };
/** One line of text as a picture, no wider than `max`. */
export async function text(s, font, px, color, max = 1200) {
  for (;;) { const r = await (await sharp({ text: { text: `<span foreground="${color}">${esc(s)}</span>`, font: `${FONT[font]} ${px}px`, fontfile: join(HERE, 'share', `${font}.ttf`), rgba: true, dpi: 72 } })).png().toBuffer({ resolveWithObject: true }); if (r.info.width <= max || px < 20) return { data: r.data, w: r.info.width, h: r.info.height }; px = Math.floor(px * Math.max(0.8, Math.min(0.96, max / r.info.width))); }
}
const svg = (w, h, s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${s}</svg>`);
let hall;
/** The figure as this number is cast, its own metal, finish and light: the same painter as in the game. */
async function figure(a) {
  const file = join(IMG, `v60/h/${a.hid}.webp`), w = await story(); if (!w?.paint) return sharp(file);
  const { data, info } = await (await sharp(file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), px = new Uint8ClampedArray(data);
  w.paint(px, info.width, info.height, a.hid, w.lookOf(a.t, a.n), 'big'); return sharp(Buffer.from(px.buffer), { raw: { width: info.width, height: info.height, channels: 4 } });
}
async function draw(a, day) {
  const W = 1200, H = 630, c = COL[a.t], ash = a.rec?.state === 'ash';
  hall ??= (await sharp(join(IMG, 'v52/pyre-wide.webp'))).resize(W + 220).extract({ left: 0, top: 60, width: W, height: H }).toBuffer(); hall.catch?.(() => { hall = undefined; });
  let fig = (await figure(a)).resize({ width: 560, height: 700, fit: 'inside' }); if (ash) fig = fig.grayscale().modulate({ brightness: 0.45 });
  const f = await fig.png().toBuffer({ resolveWithObject: true }), top = 22, hero = await (await sharp(f.data)).extract({ left: 0, top: 0, width: f.info.width, height: Math.min(f.info.height, H - top) }).png().toBuffer();
  const x = 566, max = W - x - 48, name = await text(a.full, 'almendra-700', 66, '#fff3d8', max), n = await text(num(a.n), 'exo2-700', 226, c, max), of = await text(`of ${num(SUPPLY[a.t])} ${TIER[a.t]}`, 'exo2-600', 46, '#fff3d8', max), foot = await text(day ? `The hero of ${day}. Who is yours?` : ash ? 'Ash. This number will not come back.' : 'One of 10,000 heroes. Not one more, ever.', 'exo2-500', 27, '#d5d9e6', max), game = await text('Riftforge', 'almendra-700', 42, '#ffc247');
  const L = [{ input: svg(W, H, `<defs><linearGradient id="d"><stop offset=".1" stop-color="#0b0e15" stop-opacity=".1"/><stop offset=".52" stop-color="#0b0e15" stop-opacity=".86"/><stop offset="1" stop-color="#0b0e15" stop-opacity=".93"/></linearGradient><radialGradient id="g"><stop offset="0" stop-color="${c}" stop-opacity="${ash ? 0 : 0.42}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#d)"/><circle cx="290" cy="270" r="330" fill="url(#g)"/>`), left: 0, top: 0 }];
  if (a.seal) try { L.push({ input: await (await sharp(Buffer.from(a.seal.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" color="${c}" opacity=".2" `).replace(/xmlns="[^"]*"(.*?)xmlns="[^"]*"/, 'xmlns="http://www.w3.org/2000/svg"$1')))).resize(480, 480).png().toBuffer(), left: 700, top: 76 }); } catch (e) { console.warn('share: seal:', e.message); }
  L.push({ input: hero, left: Math.max(0, Math.round(288 - f.info.width / 2)), top });
  let y = 66; const put = (q, gap) => { L.push({ input: q.data, left: x, top: y }); y += q.h + gap; };
  put(name, 34); put(n, 26); put(of, 0); L.push({ input: foot.data, left: x, top: 506 }, { input: game.data, left: x, top: 552 });
  return (await sharp(await hall)).composite(L).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}
/** Files on a disk that never take more than `cap` bytes together: the one unused for longest goes first. */
export function shelf(dir, cap) {
  const had = new Map(); let sum = 0, ok = true; const file = k => join(dir, createHash('sha256').update(k).digest('hex').slice(0, 32));
  try { mkdirSync(dir, { recursive: true, mode: 0o700 }); for (const [f, s] of readdirSync(dir).map(n => join(dir, n)).map(f => [f, statSync(f)]).sort((x, y) => x[1].mtimeMs - y[1].mtimeMs)) { had.set(f, s.size); sum += s.size; } } catch (e) { ok = false; console.warn('share: no shelf:', e.message); }
  const drop = f => { sum -= had.get(f) ?? 0; had.delete(f); rmSync(f, { force: true }); }, room = n => { while (had.size && sum + n > cap) drop(had.keys().next().value); };
  room(0);
  return { get size() { return sum; }, has: k => had.has(file(k)),
    get(k) { const f = file(k), n = had.get(f); if (n === undefined) return null; try { const b = readFileSync(f); had.delete(f); had.set(f, n); return b; } catch { drop(f); return null; } },
    put(k, b) { if (!ok || b.length > cap) return; const f = file(k); try { if (had.has(f)) drop(f); room(b.length); writeFileSync(`${f}.new`, b, { mode: 0o600 }); renameSync(`${f}.new`, f); had.set(f, b.length); sum += b.length; } catch (e) { rmSync(`${f}.new`, { force: true }); console.warn('share: shelf:', e.message); } } };
}
// Drawn pictures are kept: 80 in memory, 60 MB in the temp folder and never on the volume, where a full disk would close the record.
// A new version of the painter has a shelf of its own. One is drawn after another and an address may ask for 12 new ones a minute,
// so a flood of links can not take the processor from the game.
const mark = [import.meta.filename, join(HERE, 'build/words.mjs')].filter(existsSync).reduce((h, f) => h.update(readFileSync(f)), createHash('sha256')).digest('hex').slice(0, 12);
export const NEW_A_MINUTE = 12; let disk; const pics = new Map(); let turn = Promise.resolve(), waiting = 0, minute = { m: 0, n: new Map() };
/** The picture under this key, or null when too many are waiting or this address has had its share. */
export function once(k, make, ip = '') {
  const had = pics.get(k); if (had) { pics.delete(k); pics.set(k, had); return had; }
  const keep = p => { pics.set(k, p); if (pics.size > 80) pics.delete(pics.keys().next().value); return p; };
  disk ??= shelf(join(process.env.PICS_DIR || join(tmpdir(), 'riftforge-pics'), mark), 60e6); const old = disk.get(k); if (old) return keep(Promise.resolve(old));
  if (waiting > 24) return null; const m = Math.floor(Date.now() / 6e4); if (minute.m !== m) minute = { m, n: new Map() };
  if (ip) { const n = minute.n.get(ip) ?? 0; if (n >= NEW_A_MINUTE) return null; minute.n.set(ip, n + 1); } waiting++;
  const p = turn.then(make).then(b => { disk.put(k, b); return b; }).finally(() => { waiting--; }); turn = p.catch(() => {}); p.catch(() => pics.delete(k)); return keep(p);
}

// ---------- the page ----------
const CSS = `@font-face{font-family:Almendra;font-weight:700;font-display:swap;src:url(/fonts/almendra-700.woff2) format('woff2')}@font-face{font-family:'Exo 2';font-weight:400;font-display:swap;src:url(/fonts/exo2-400.woff2) format('woff2')}@font-face{font-family:'Exo 2';font-weight:700;font-display:swap;src:url(/fonts/exo2-700.woff2) format('woff2')}@font-face{font-family:'Exo 2';font-weight:600;font-display:swap;src:url(/fonts/exo2-600.woff2) format('woff2')}
*{box-sizing:border-box}html{background:#0f131a;color:#ece4d4;font:400 17px/1.55 'Exo 2',system-ui,sans-serif;-webkit-text-size-adjust:100%}body{margin:0;min-height:100svh;display:flex;flex-direction:column}
a{color:#ffc247;text-underline-offset:4px}:focus-visible{outline:3px solid #3fe6ff;outline-offset:3px;border-radius:8px}
.home{position:absolute;z-index:2;top:8px;left:18px;min-height:44px;display:inline-flex;align-items:center;font:700 28px/1 Almendra,serif;text-decoration:none}
.pic{position:relative;height:min(58svh,560px);background:linear-gradient(0deg,#0f131a 0,#0f131a00 34%),url(/img/v52/pyre-tall.webp?v=1) 50% 34%/cover;isolation:isolate}
.pic.front{height:min(46svh,520px);background:linear-gradient(0deg,#0f131a 0,#0f131a00 40%),url(/img/v53/title-tall.webp?v=1) 50% 22%/cover}.pic::before{content:'';position:absolute;inset:0;z-index:-1;background:radial-gradient(52% 46% at 50% 52%,color-mix(in srgb,var(--c) 50%,transparent),transparent)}
.pic img{position:absolute;bottom:10px;left:50%;height:88%;max-width:96vw;object-fit:contain;object-position:50% 100%;transform:translateX(-50%);filter:drop-shadow(0 16px 18px #000b)}
.ash .pic img{filter:grayscale(1) brightness(.42)}.ash .pic.front{background:linear-gradient(0deg,#0f131a 0,#0f131a00 40%),url(/img/v53/title-tall.webp?v=1) 50% 22%/cover}.pic::before{display:none}
main{position:relative;padding:0 20px 36px;width:min(620px,100%);margin:0 auto}
h1{margin:0;font:700 clamp(36px,10vw,60px)/1.04 Almendra,serif;color:#fff3d8;text-wrap:balance}
.no{display:flex;align-items:center;gap:12px;margin:10px 0 16px;color:var(--c)}.no b{font:700 clamp(56px,var(--z,16.5vw),120px)/.9 'Exo 2',sans-serif;letter-spacing:-.02em}.no span{font-weight:600;font-size:20px;line-height:1.25;color:#ece4d4}.no svg{margin-left:auto;width:clamp(60px,18vw,84px);height:auto;aspect-ratio:1;flex:none}
p{margin:0 0 14px;max-width:62ch}h1+.vow{margin-top:12px}.vow{font-size:20px;line-height:1.45;color:#fff3d8}.now{padding:12px 16px;border-left:3px solid var(--c);background:#1b212b;border-radius:0 12px 12px 0}
.go{display:flex;align-items:center;justify-content:center;min-height:56px;margin:22px 0 6px;border-radius:14px;background:linear-gradient(100deg,#f7852f,#ffa94d);color:#1b1206;font-weight:600;font-size:18px;text-decoration:none}.go:hover{filter:brightness(1.07)}
.two{display:flex;flex-wrap:wrap;gap:0 24px}.day{margin:0 0 6px;font-size:20px;color:#ffd98a}.mem{font-style:italic;color:#d9d3c6}
.send{width:100%;min-height:52px;margin:0;padding:0 18px;border:1px solid #56617a;border-radius:14px;background:#222a38;color:#fff3d8;font:600 17px/1.2 'Exo 2',sans-serif;cursor:pointer}.send:hover{border-color:#ffc247}.send[hidden]{display:none}
.near{margin:30px 0 4px;padding-top:20px;border-top:1px solid #ffffff24}h2{margin:0 0 6px;font:700 27px/1.1 Almendra,serif;color:#fff3d8}.near a{display:flex;align-items:center;gap:14px;min-height:64px;padding:6px 0;color:#ece4d4;text-decoration:none}.near a:hover b{text-decoration:underline}.near img{width:52px;height:52px;border-radius:50%;object-fit:cover;background:#222a38;flex:none}.near b{display:block;font-weight:600;color:#fff3d8}.near span{font-size:15px;line-height:1.35;color:#b9bfcc}
form{display:grid;grid-template-columns:1fr 2fr;gap:12px;margin:18px 0 0}label{font-weight:600}select{display:block;width:100%;min-height:52px;margin-top:6px;padding:0 12px;border:1px solid #56617a;border-radius:12px;background:#1b212b;color:#fff3d8;font:600 18px 'Exo 2',sans-serif}form button{grid-column:1/-1;border:0;width:100%;cursor:pointer;font-family:'Exo 2',sans-serif}.bad{color:#ffb0a0}
.more{display:inline-flex;align-items:center;min-height:44px}.small{color:#aab1bf;font-size:14.5px;margin:8px 0 0}
@media(min-width:900px){.pic.front{height:auto;background:linear-gradient(270deg,#0f131a 0,#0f131a00 30%),url(/img/v53/title-tall.webp?v=1) 50% 30%/cover}body{min-height:100vh}.wrap{flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.pic{height:auto;min-height:100vh;background:linear-gradient(270deg,#0f131a 0,#0f131a00 30%),url(/img/v52/pyre-tall.webp?v=1) 50% 40%/cover}.pic img{height:min(82vh,900px);max-width:48vw;bottom:5vh}main{margin:0;align-self:center;padding:56px 48px 48px 20px}.home{top:18px;left:28px}}`;
function html(req, path, { title, desc, pic, body, cls = '', color = '#ffc247', js = false }) {
  const h = String(req.headers['x-forwarded-host'] || req.headers.host || ''), ok = /^[a-z0-9.-]{1,120}(:\d{1,5})?$/i.test(h), base = ok ? `${String(req.headers['x-forwarded-proto'] || '').split(',')[0] === 'https' ? 'https' : 'http'}://${h}` : 'https://game-production-fbe48374.up.railway.app';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0f131a"><title>${esc(title)}, Riftforge</title><meta name="description" content="${esc(desc)}"><link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:site_name" content="Riftforge"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${base}${path}"><meta property="og:image" content="${base}${pic}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image">
<style>${CSS}</style></head><body class="${cls}" style="--c:${color}"><a class="home" href="/">Riftforge</a>${body}${js ? '<script src="/hero/send.js" defer></script>' : ''}</body></html>`;
}
const SMALL = '<p class="small">There are 10,000 heroes in Riftforge and never one more. This is a prototype on a test network: a number is a place in a game’s story, and no reward is promised for it.</p>';
const GO = `<a class="go" href="/">Find your own hero</a><div class="two"><a class="more" href="/hero/day">The hero of your birthday</a><a class="more" href="/record">The record of the ten thousand</a></div>${SMALL}`;
const dot = s => (/[.!?”"]$/.test(s) ? s : `${s}.`);
/** Who stood there a second before and a second after: from any hero the whole night can be walked, one person at a time. */
async function nearby(a) {
  const w = await story(); if (!w) return ''; const b = beatOf(a.t, a.n), row = (k, words) => { const [t, n] = atBeat(k), p = w.personOf(t, n); return `<a href="/hero/${TIERS[t]}/${n}"><img src="/img/v60/h/f-${p.hid}.webp?v=3" alt="" width="52" height="52" loading="lazy"><span>${words}<b>${esc(called(p))}</b>${TIER[t]} ${num(n)}</span></a>`; };
  return `<section class="near"><h2>The same night</h2>${b > 1 ? row(b - 1, 'A second earlier') : ''}${b < BEATS ? row(b + 1, 'A second later') : ''}</section>`;
}
async function heroPage(req, a, day) {
  const own = `/hero/${TIERS[a.t]}/${a.n}`, path = day ? `/hero/day/${day.id}` : own, ash = a.rec?.state === 'ash', from = a.life || [a.home, a.mark].filter(Boolean).map(dot).join(' '), oath = a.vow ? dot(a.vow) : '';
  const say = day ? `The hero of ${day.words} in Riftforge is ${a.full}, ${which(a)}. Who is yours?` : `${a.full}, ${which(a)}. ${ash ? 'Burned, and gone for good.' : 'One of 10,000 heroes in Riftforge, and never one more.'}`;
  return html(req, path, { title: day ? `The hero of ${day.words}: ${a.full}` : `${a.full}. ${which(a)}`, desc: day ? `${which(a)}. ${oath} Every day of the year has its own hero among the 10,000. Find yours.` : `${ash ? 'Burned in the Pyre, and gone for good. ' : `${oath} `}One of 10,000 heroes in Riftforge. No more will ever be made.`, pic: `${path}.jpg${ash ? '?ash' : ''}`, cls: ash ? 'ash' : '', color: COL[a.t], js: true,
    body: `<div class="wrap"><div class="pic"><img src="${own}.webp" alt="${esc(a.full)}"></div><main>${day ? `<p class="day">The hero of ${day.words}</p>` : ''}<h1>${esc(a.full)}</h1><div class="no" style="--z:${a.n < 100 ? 28 : a.n < 1000 ? 22 : 16.5}vw"><b>${num(a.n)}</b><span>of ${num(SUPPLY[a.t])}<br>${TIER[a.t]}</span>${a.seal.replace(/(width|height)="\d+"/g, '')}</div>
<p class="vow">${esc(oath)}</p>${from ? `<p>${esc(from)}</p>` : ''}${a.moment ? `<p>${a.time ? `${esc(a.time)} on the night the capital fell. ` : ''}${esc(a.moment)}</p>` : ''}${a.memory ? `<p class="mem">“${esc(a.memory)}”</p>` : ''}
<p class="now">${esc(stateLine(a))}</p>${kinLine(a) ? `<p>${esc(kinLine(a))}</p>` : ''}<button class="send" type="button" hidden data-text="${esc(say)}">${day ? `Send the hero of ${day.words}` : 'Send this hero to a friend'}</button>${day ? `<a class="go" href="/">Find your own hero</a><div class="two"><a class="more" href="/hero/day">Another day</a><a class="more" href="${own}">This hero’s own page</a></div>${SMALL}` : GO}${await nearby(a)}</main></div>` });
}
/** The question before the answer. Works without a script; nothing is stored. */
function dayPage(req, bad) {
  const opt = (n, f) => Array.from({ length: n }, (_, i) => `<option value="${i + 1}">${f(i)}</option>`).join('');
  return html(req, '/hero/day', { title: 'Which of the 10,000 heroes has your birthday?', desc: 'Every day of the year has its own hero in Riftforge, the same for ever. Find yours and see who they were on the night the capital fell.', pic: '/og.jpg',
    body: `<div class="wrap"><div class="pic front"></div><main><h1>The hero of your birthday</h1><p class="vow">Every day of the year has its own hero among the ten thousand. It never changes.</p>${bad ? '<p class="bad" role="alert">There is no such day. Choose it again.</p>' : ''}<form action="/hero/day" method="get"><label>Day<select name="d">${opt(31, i => i + 1)}</select></label><label>Month<select name="m">${opt(12, i => MONTHS[i])}</select></label><button class="go">Show me who</button></form><p class="small">The day is not stored. It shows a hero, it does not give one: a hero is held by the guild whose chest it answers.</p><a class="more" href="/">Play Riftforge</a></main></div>` });
}
const lost = req => html(req, '/', { title: 'There is no such number', desc: 'There are 10,000 heroes in Riftforge, and this is not one of them.', pic: '/og.jpg', body: `<div class="wrap"><div class="pic"></div><main><h1>There is no such number</h1><p class="vow">The ten thousand are ${SUPPLY.map((n, i) => `${num(n)} ${TIER[i]}`).join(', ').replace(/, (?=[^,]*$)/, ' and ')}. Check the address, or meet one of them in the game.</p>${GO}</main></div>` });

const SEND = `const b=document.querySelector('.send');if(b){const text=b.dataset.text,url=document.querySelector('meta[property="og:url"]').content,own=b.textContent;b.hidden=false;if(!navigator.share)b.textContent='Copy the link';b.addEventListener('click',async()=>{try{if(navigator.share){await navigator.share({text,url});return}await navigator.clipboard.writeText(text+'\\n'+url);b.textContent='Link copied'}catch(e){if(e.name!=='AbortError')b.textContent=url}setTimeout(()=>{b.textContent=navigator.share?own:'Copy the link'},4000)})}`;
/** Answers /hero/...; false when the address is not one of ours. */
export async function handleShare(req, res) {
  const [path, query = ''] = (req.url || '').split('?'); if (!/^\/hero(\/|$)/i.test(path) || (req.method !== 'GET' && req.method !== 'HEAD')) return false;
  const say = (code, type, body, more = {}) => { res.writeHead(code, { 'content-type': type, 'x-content-type-options': 'nosniff', ...more }).end(req.method === 'HEAD' ? undefined : body); return true; }, page = (code, body) => say(code, 'text/html; charset=utf-8', body, { 'cache-control': 'no-cache', 'content-security-policy': "default-src 'none'; img-src 'self'; font-src 'self'; script-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'" });
  if (path === '/hero/send.js') return say(200, 'text/javascript; charset=utf-8', SEND, { 'cache-control': 'no-cache' });
  if (/^\/hero\/day\/?$/i.test(path)) { const q = new URLSearchParams(query), d = +q.get('d'), m = +q.get('m'); if (!q.has('d')) return page(200, dayPage(req)); return isDay(d, m) && Number.isInteger(d) && Number.isInteger(m) ? say(302, 'text/plain', '', { location: `/hero/day/${d}-${m}`, 'cache-control': 'no-store' }) : page(200, dayPage(req, true)); }
  const dm = /^\/hero\/day\/(\d{1,2})-(\d{1,2})(\.jpg)?\/?$/i.exec(path); if (dm && !isDay(+dm[1], +dm[2])) return page(404, dayPage(req, true));
  const m = /^\/hero\/([a-z]{4,9})\/(\d{1,4})(\.jpg|\.webp)?\/?$/i.exec(path), [t, n] = dm ? heroOfDay(+dm[1], +dm[2]) : m ? [TIERS.indexOf(m[1].toLowerCase()), +m[2]] : [-1, 0], ext = dm ? dm[3] : m?.[3], day = dm && { id: `${+dm[1]}-${+dm[2]}`, words: dayWords(+dm[1], +dm[2]) };
  if (t < 0 || !hidOf(t, n)) return page(404, lost(req));
  if (ext === '.webp') { const hid = hidOf(t, n);
    try { const p = once(`f-${t}-${n}`, async () => (await figure({ t, n, hid })).webp({ quality: 86, effort: 2 }).toBuffer(), callerOf(req)); if (p) return say(200, 'image/webp', await p, { 'cache-control': 'public, max-age=86400' }); } catch (e) { console.error('share: figure:', e.message); }
    return say(302, 'text/plain', '', { location: `/img/v60/h/${hid}.webp?v=3`, 'cache-control': 'no-store' }); }
  const a = await about(t, n);
  if (!ext) return page(200, await heroPage(req, a, day));
  try { const p = once(`${t}-${n}-${a.rec?.state === 'ash'}-${day?.id ?? ''}`, () => draw(a, day?.words), callerOf(req)); if (p) return say(200, 'image/jpeg', await p, { 'cache-control': 'public, max-age=3600' }); } catch (e) { console.error('share: picture:', e.message); }
  // the picture of the game stands in when this one can not be drawn
  const f = [join(HERE, 'dist/og.jpg'), join(HERE, 'public/og.jpg')].find(existsSync); return f ? say(200, 'image/jpeg', await readFile(f), { 'cache-control': 'no-store' }) : say(503, 'text/plain', 'Later');
}
