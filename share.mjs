// The public page of one number, /hero/<rarity>/<number>, and its picture for link previews, /hero/<rarity>/<number>.jpg.
// A light page of its own: no script, no game code. It says only what the devnet record knows (ledger.mjs) and what is fixed for
// ever: who a number is (shared/places.mjs) and the story's words for it (build/words.mjs, made from src by `npm run build`).
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { hidOf, SUPPLY } from './shared/places.mjs';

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
  return `One of ${num(k.of)} ${TIER[a.t]} heroes who are ${a.name}, each from another moment of the same night: ${parts.join(', ')}.`;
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
async function draw(a) {
  const W = 1200, H = 630, c = COL[a.t], ash = a.rec?.state === 'ash';
  hall ??= (await sharp(join(IMG, 'v52/pyre-wide.webp'))).resize(W + 220).extract({ left: 0, top: 60, width: W, height: H }).toBuffer(); hall.catch?.(() => { hall = undefined; });
  let fig = (await sharp(join(IMG, `v47/h/${a.hid}.webp`))).resize({ width: 560, height: 700, fit: 'inside' }); if (ash) fig = fig.grayscale().modulate({ brightness: 0.45 });
  const f = await fig.png().toBuffer({ resolveWithObject: true }), top = 22, hero = await (await sharp(f.data)).extract({ left: 0, top: 0, width: f.info.width, height: Math.min(f.info.height, H - top) }).png().toBuffer();
  const x = 566, max = W - x - 48, name = await text(a.full, 'almendra-700', 66, '#fff3d8', max), n = await text(num(a.n), 'exo2-700', 226, c, max), of = await text(`of ${num(SUPPLY[a.t])} ${TIER[a.t]}`, 'exo2-600', 46, '#fff3d8', max), foot = await text(ash ? 'Ash. This number will not come back.' : 'One of 10,000 heroes. Not one more, ever.', 'exo2-500', 27, '#d5d9e6', max), game = await text('Riftforge', 'almendra-700', 42, '#ffc247');
  const L = [{ input: svg(W, H, `<defs><linearGradient id="d"><stop offset=".1" stop-color="#0b0e15" stop-opacity=".1"/><stop offset=".52" stop-color="#0b0e15" stop-opacity=".86"/><stop offset="1" stop-color="#0b0e15" stop-opacity=".93"/></linearGradient><radialGradient id="g"><stop offset="0" stop-color="${c}" stop-opacity="${ash ? 0 : 0.42}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#d)"/><circle cx="290" cy="270" r="330" fill="url(#g)"/>`), left: 0, top: 0 }];
  if (a.seal) try { L.push({ input: await (await sharp(Buffer.from(a.seal.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" color="${c}" opacity=".2" `).replace(/xmlns="[^"]*"(.*?)xmlns="[^"]*"/, 'xmlns="http://www.w3.org/2000/svg"$1')))).resize(480, 480).png().toBuffer(), left: 700, top: 76 }); } catch (e) { console.warn('share: seal:', e.message); }
  L.push({ input: hero, left: Math.max(0, Math.round(288 - f.info.width / 2)), top });
  let y = 66; const put = (q, gap) => { L.push({ input: q.data, left: x, top: y }); y += q.h + gap; };
  put(name, 34); put(n, 26); put(of, 0); L.push({ input: foot.data, left: x, top: 506 }, { input: game.data, left: x, top: 552 });
  return (await sharp(await hall)).composite(L).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}
// Pictures are drawn one after another and the last 80 are kept, so a flood of links can not take the processor from the game.
const pics = new Map(); let turn = Promise.resolve(), waiting = 0;
function picture(a) {
  const k = `${a.t}-${a.n}-${a.rec?.state === 'ash'}`, had = pics.get(k); if (had) { pics.delete(k); pics.set(k, had); return had; }
  if (waiting > 24) return null; waiting++;
  const p = turn.then(() => draw(a)).finally(() => { waiting--; }); turn = p.catch(() => {}); p.catch(() => pics.delete(k));
  pics.set(k, p); if (pics.size > 80) pics.delete(pics.keys().next().value); return p;
}

// ---------- the page ----------
const CSS = `@font-face{font-family:Almendra;font-weight:700;font-display:swap;src:url(/fonts/almendra-700.woff2) format('woff2')}@font-face{font-family:'Exo 2';font-weight:400;font-display:swap;src:url(/fonts/exo2-400.woff2) format('woff2')}@font-face{font-family:'Exo 2';font-weight:700;font-display:swap;src:url(/fonts/exo2-700.woff2) format('woff2')}@font-face{font-family:'Exo 2';font-weight:600;font-display:swap;src:url(/fonts/exo2-600.woff2) format('woff2')}
*{box-sizing:border-box}html{background:#0f131a;color:#ece4d4;font:400 17px/1.55 'Exo 2',system-ui,sans-serif;-webkit-text-size-adjust:100%}body{margin:0;min-height:100svh;display:flex;flex-direction:column}
a{color:#ffc247;text-underline-offset:4px}:focus-visible{outline:3px solid #3fe6ff;outline-offset:3px;border-radius:8px}
.home{position:absolute;z-index:2;top:8px;left:18px;min-height:44px;display:inline-flex;align-items:center;font:700 28px/1 Almendra,serif;text-decoration:none}
.pic{position:relative;height:min(58svh,560px);background:linear-gradient(0deg,#0f131a 0,#0f131a00 34%),url(/img/v52/pyre-tall.webp?v=1) 50% 34%/cover;isolation:isolate}
.pic::before{content:'';position:absolute;inset:0;z-index:-1;background:radial-gradient(52% 46% at 50% 52%,color-mix(in srgb,var(--c) 50%,transparent),transparent)}
.pic img{position:absolute;bottom:10px;left:50%;height:88%;max-width:96vw;object-fit:contain;object-position:50% 100%;transform:translateX(-50%);filter:drop-shadow(0 16px 18px #000b)}
.ash .pic img{filter:grayscale(1) brightness(.42)}.ash .pic::before{display:none}
main{position:relative;padding:0 20px 36px;width:min(620px,100%);margin:0 auto}
h1{margin:0;font:700 clamp(36px,10vw,60px)/1.04 Almendra,serif;color:#fff3d8;text-wrap:balance}
.no{display:flex;align-items:center;gap:12px;margin:10px 0 16px;color:var(--c)}.no b{font:700 clamp(56px,16.5vw,120px)/.9 'Exo 2',sans-serif;letter-spacing:-.02em}.no span{font-weight:600;font-size:20px;line-height:1.25;color:#ece4d4}.no svg{margin-left:auto;width:clamp(60px,18vw,84px);height:auto;aspect-ratio:1;flex:none}
p{margin:0 0 14px;max-width:62ch}.vow{font-size:20px;line-height:1.45;color:#fff3d8}.now{padding:12px 16px;border-left:3px solid var(--c);background:#1b212b;border-radius:0 12px 12px 0}
.go{display:flex;align-items:center;justify-content:center;min-height:56px;margin:22px 0 6px;border-radius:14px;background:linear-gradient(100deg,#f7852f,#ffa94d);color:#1b1206;font-weight:600;font-size:18px;text-decoration:none}.go:hover{filter:brightness(1.07)}
.more{display:inline-flex;align-items:center;min-height:44px}.small{color:#aab1bf;font-size:14.5px;margin:8px 0 0}
@media(min-width:900px){body{min-height:100vh}.wrap{flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.pic{height:auto;min-height:100vh;background:linear-gradient(270deg,#0f131a 0,#0f131a00 30%),url(/img/v52/pyre-tall.webp?v=1) 50% 40%/cover}.pic img{height:min(82vh,900px);max-width:48vw;bottom:5vh}main{margin:0;align-self:center;padding:56px 48px 48px 20px}.home{top:18px;left:28px}}`;
function html(req, path, { title, desc, pic, body, cls = '', color = '#ffc247' }) {
  const h = String(req.headers['x-forwarded-host'] || req.headers.host || ''), ok = /^[a-z0-9.-]{1,120}(:\d{1,5})?$/i.test(h), base = ok ? `${String(req.headers['x-forwarded-proto'] || '').split(',')[0] === 'https' ? 'https' : 'http'}://${h}` : 'https://game-production-fbe48374.up.railway.app';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0f131a"><title>${esc(title)}, Riftforge</title><meta name="description" content="${esc(desc)}"><link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:site_name" content="Riftforge"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${base}${path}"><meta property="og:image" content="${base}${pic}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image">
<style>${CSS}</style></head><body class="${cls}" style="--c:${color}"><a class="home" href="/">Riftforge</a>${body}</body></html>`;
}
const GO = '<a class="go" href="/">Find your own hero</a><a class="more" href="/record">The record of the ten thousand</a><p class="small">There are 10,000 heroes in Riftforge and never one more. This is a prototype on a test network: a number is a place in a game’s story, and no reward is promised for it.</p>';
function heroPage(req, a) {
  const path = `/hero/${TIERS[a.t]}/${a.n}`, ash = a.rec?.state === 'ash', from = a.life || [a.home, a.mark].filter(Boolean).map(s => (/[.!?]$/.test(s) ? s : `${s}.`)).join(' ');
  return html(req, path, { title: `${a.full}. ${which(a)}`, desc: `${ash ? 'Burned in the Pyre, and gone for good. ' : ''}One of 10,000 heroes in Riftforge. No more will ever be made.`, pic: `${path}.jpg${ash ? '?ash' : ''}`, cls: ash ? 'ash' : '', color: COL[a.t],
    body: `<div class="wrap"><div class="pic"><img src="/img/v47/h/${a.hid}.webp?v=1" alt="${esc(a.full)}"></div><main><h1>${esc(a.full)}</h1><div class="no"><b>${num(a.n)}</b><span>of ${num(SUPPLY[a.t])}<br>${TIER[a.t]}</span>${a.seal.replace(/(width|height)="\d+"/g, '')}</div>
<p class="vow">${esc(a.vow)}</p>${from ? `<p>${esc(from)}</p>` : ''}${a.moment ? `<p>${a.time ? `${esc(a.time)} on the night the capital fell. ` : ''}${esc(a.moment)}</p>` : ''}${a.memory ? `<p>${esc(a.memory)}</p>` : ''}
<p class="now">${esc(stateLine(a))}</p>${kinLine(a) ? `<p>${esc(kinLine(a))}</p>` : ''}${GO}</main></div>` });
}
const lost = req => html(req, '/', { title: 'There is no such number', desc: 'There are 10,000 heroes in Riftforge, and this is not one of them.', pic: '/og.jpg', body: `<div class="wrap"><div class="pic"></div><main><h1>There is no such number</h1><p class="vow">The ten thousand are ${SUPPLY.map((n, i) => `${num(n)} ${TIER[i]}`).join(', ').replace(/, (?=[^,]*$)/, ' and ')}. Check the address, or meet one of them in the game.</p>${GO}</main></div>` });

/** Answers /hero/...; false when the address is not one of ours. */
export async function handleShare(req, res) {
  const path = (req.url || '').split('?')[0]; if (!/^\/hero(\/|$)/i.test(path) || (req.method !== 'GET' && req.method !== 'HEAD')) return false;
  const m = /^\/hero\/([a-z]{4,9})\/(\d{1,4})(\.jpg)?\/?$/i.exec(path), t = m ? TIERS.indexOf(m[1].toLowerCase()) : -1, n = m ? +m[2] : 0;
  const say = (code, type, body, more = {}) => { res.writeHead(code, { 'content-type': type, 'x-content-type-options': 'nosniff', ...more }).end(req.method === 'HEAD' ? undefined : body); return true; }, page = (code, body) => say(code, 'text/html; charset=utf-8', body, { 'cache-control': 'no-cache', 'content-security-policy': "default-src 'none'; img-src 'self'; font-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'" });
  if (t < 0 || !hidOf(t, n)) return page(404, lost(req));
  const a = await about(t, n);
  if (!m[3]) return page(200, heroPage(req, a));
  try { const p = picture(a); if (p) return say(200, 'image/jpeg', await p, { 'cache-control': 'public, max-age=3600' }); } catch (e) { console.error('share: picture:', e.message); }
  // the picture of the game stands in when this one can not be drawn
  const f = [join(HERE, 'dist/og.jpg'), join(HERE, 'public/og.jpg')].find(existsSync); return f ? say(200, 'image/jpeg', await readFile(f), { 'cache-control': 'no-store' }) : say(503, 'text/plain', 'Later');
}
