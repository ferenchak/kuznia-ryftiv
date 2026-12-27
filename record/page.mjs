// The page of the devnet record: the field of ten thousand points, the look-up and the check. It trusts nothing it can compute.
import { hidOf, SUPPLY } from './places.mjs';
import { freshState, MARKET, pickCall, pickClaim, replay, RULES, sha, TIERS } from './record.mjs';

const $ = id => document.getElementById(id), num = n => n.toLocaleString('en'), sum = a => a.reduce((x, y) => x + y, 0), cap = s => s[0].toUpperCase() + s.slice(1);
const COLOR = ['#b9b3a6', '#4fcf8b', '#58a6ff', '#b57bff', '#ffc247'];
const NAME = { bor: 'Bor Anvilson', lira: 'Lira Null', wren: 'Wren Greycoat', eos: 'Mother Eos', tor: 'TR-6, the Wall', olena: 'Ilunae Bandage', pylyp: 'Pikkin Lamp', hnat: 'Durgan Soot', danka: 'Danael Fang', bohdan: 'Belthar Bell', ruzha: 'Rosael Salve', sava: 'Dolgrim Burrow', mia: 'Miael Signal', nyx: 'Nyra Threefold', vixen: 'Old Vixen', ostap: 'HM-4 Hammerhand', marta: 'Stitch-9', kael: 'Kael, the Last Gate', vira: 'Viriel Cipher, the Unwritten', yevka: 'Brunna Bellows', taras: 'Kordrin Quench', zoryana: 'Zoriel Starcatcher', kit: 'Fizzwick Wirecut', myron: 'MR-10 Static', lesya: 'Lethiel Glyph', yarko: 'Skarn Snare', bila: 'Strixa the Owl', vovk: 'Gorhak, Grey Pack', zina: 'Zinael Tealeaf', iryna: 'Irisae Mirror', svit: 'Little Lumiel', stepan: 'Gromdin Millstone', halyna: 'Halanor Palisade', fedir: 'Tobbin Splint', lada: 'Laedra Moss', ivo: 'Harrok Rope', orysia: 'Orisae Chalk', mykyta: 'Mogrin Mole', oles: 'Vesper Nightwalk', alder: 'Old Alder, Root of the Crack' };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
const get = async (p, as = 'json') => { const r = await fetch(`/api/ledger${p}`, { cache: 'no-store' }); if (!r.ok) throw new Error((await r.json().catch(() => null))?.text ?? 'The record can not be reached.'); return r[as](); };
const when = at => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), day = at => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
// The story's own names, the same as in the game. Without them the plain name of the hero stands.
const words = await import('./words.mjs').catch(() => null);
const nameOf = (t, n) => { try { const p = words.personOf(t, n), b = p.byname, a = p.name.replace(/,$/, ''); return b ? `${a}${/^(the|of|from|with|who)\b/i.test(b) ? ', ' : ' '}${b}` : NAME[hidOf(t, n)]; } catch { return NAME[hidOf(t, n)]; } };
const who = (t, n) => `${nameOf(t, n)}, ${cap(TIERS[t])} ${num(n)}`;

// ---------- the field ----------
const cv = $('sky'), P = []; let states = null, chosen = null, size = 0;
{ let k = 0; for (const t of [4, 3, 2, 1, 0]) for (let n = 1; n <= SUPPLY[t]; n++, k++) { const r = Math.sqrt((k + .5) / 10000), a = k * 2.399963229728653; P.push({ t, n, x: Math.cos(a) * r, y: Math.sin(a) * r }); } }
function draw() {
  const w = cv.clientWidth, d = Math.min(3, devicePixelRatio || 1); if (!w) return; size = w; cv.width = cv.height = Math.round(w * d); const c = cv.getContext('2d'), R = w * .49, s = w / 100 * .42; c.scale(d, d); c.translate(w / 2, w / 2);
  for (const lit of [false, true]) for (const p of P) { const q = states?.[p.t][p.n - 1] ?? '0'; if ((q === '2') !== lit) continue;
    c.globalAlpha = q === '2' ? 1 : q === '3' ? .9 : p.t > 2 ? .85 : .72; c.fillStyle = q === '3' ? '#3a2220' : COLOR[p.t]; c.beginPath(); c.arc(p.x * R, p.y * R, q === '2' ? s * 1.25 : s * .8, 0, 7); c.fill();
    if (q === '2') { c.globalAlpha = .28; c.beginPath(); c.arc(p.x * R, p.y * R, s * 2.6, 0, 7); c.fill(); } }
  c.globalAlpha = 1; if (chosen) { c.strokeStyle = '#fff3d8'; c.lineWidth = 2; c.beginPath(); c.arc(chosen.x * R, chosen.y * R, 9, 0, 7); c.stroke(); }
}
new ResizeObserver(() => { if (cv.clientWidth !== size) draw(); }).observe(cv);
cv.addEventListener('click', e => { const b = cv.getBoundingClientRect(), R = b.width * .49, x = (e.clientX - b.left - b.width / 2) / R, y = (e.clientY - b.top - b.height / 2) / R; let best = P[0], d = 9; for (const p of P) { const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < d) { d = q; best = p; } } $('r').value = String(best.t); $('n').value = String(best.n); void show(best.t, best.n); });
$('find').addEventListener('submit', e => { e.preventDefault(); void show(+$('r').value, Math.trunc(+$('n').value)); });
$('copy').addEventListener('submit', async e => {
  e.preventDefault(); const out = $('copysay'), mint = $('mint').value.trim(); if (!mint) return; out.className = ''; out.textContent = 'Looking.';
  try {
    const r = await fetch(`/api/mirror/check/${encodeURIComponent(mint)}`, { cache: 'no-store' }), c = await r.json(); if (!r.ok) throw new Error(c.text);
    out.className = c.is === 'true' ? 'ok' : 'bad';
    out.textContent = c.is === 'true' ? `Real. This is the copy of ${who(c.t, c.n)}, and the hero is held in the game now.` : c.is === 'old' ? `This was a copy of ${who(c.t, c.n)}, but it counts no more: ${c.state === 'ash' ? 'the hero has burned' : 'a newer copy took its place, or the hero is with another base'}.` : 'Not ours. The game never put this token on its list, whatever its name and picture say.';
  } catch (x) { out.className = 'bad'; out.textContent = x.message || 'The list can not be reached.'; }
});
let asked = 0, go = false;
/** Repeats one draw from the record's own lines, one step at a time. Everything said here was computed in this browser. */
async function retrace(h, b, out) {
  b.disabled = true; out.replaceChildren(el('li', 'Reading the record up to this draw.')); const add = (t, c) => out.append(el('li', t, c));
  try {
    const st = freshState(), all = []; const at = h.drawn ?? h.event; while (all.length <= at) { const p = (await get(`/log?from=${all.length}`, 'text')).split('\n').filter(Boolean); if (!p.length) throw new Error('The record is shorter than it should be.'); all.push(...p); }
    const own = JSON.parse(all[at]), i = own.op === 'keep' ? own.call : at, ev = JSON.parse(all[i]);
    for (let k = 0; k < i; k += 100) { const r = replay(all.slice(k, Math.min(i, k + 100)), st); if (!r.ok) throw new Error(`Line ${num(r.at)} does not hold: ${r.why}.`); await new Promise(f => setTimeout(f)); }
    out.replaceChildren(); if (sha(ev.reveal) !== st.root) throw new Error('The secret is not the one that was promised.');
    add(`Before the first chest was opened, the server fixed a long row of secrets and published a mark that seals them. This draw used secret number ${num(ev.k)}, and it fits the seal.`);
    add(`The player's device added a random number of its own, ${ev.nonce.slice(0, 8)} and so on, so the server could not know the result beforehand.`);
    if (own.op === 'keep') { const p = pickCall(st, ev.reveal, ev); if (p.t !== ev.t || String(p.ns) !== String(ev.ns)) throw new Error('The secret gives other heroes.'); add(`Both together point to ${p.ns.map(n => `${nameOf(p.t, n)} (${cap(TIERS[p.t])} ${num(n)})`).join(', ')}.`); add(`${nameOf(h.t, h.n)} came in on ${day(own.at)}. ${ev.ns.length > 1 ? 'The others went back to sleep.' : ''}`); }
    else { if (pickClaim(st, ev.reveal, ev) !== ev.n) throw new Error('The secret gives another number.'); add(`Both together point to number ${num(ev.n)} among the sleeping ${cap(TIERS[ev.t])} heroes of this name.`); add('This one replaced a number from the first age. That older draw happened in one browser, and nobody can prove it.'); }
    add('Your browser has just repeated the draw and got the same answer.', 'ok');
  } catch (e) { add(e.message, 'bad'); } finally { b.disabled = false; }
}
async function show(t, n) {
  const box = $('one'), me = ++asked; box.replaceChildren(); if (!hidOf(t, n)) { box.append(el('p', `${cap(TIERS[t])} heroes have numbers from 1 to ${num(SUPPLY[t])}.`)); return; }
  chosen = P.find(p => p.t === t && p.n === n); draw(); box.style.setProperty('--c', COLOR[t]); const line = s => box.append(el('p', s)); { const h = el('b', nameOf(t, n)); box.append(h); } line(`${cap(TIERS[t])} ${num(n)} of ${num(SUPPLY[t])}`);
  try {
    const h = await get(`/hero/${t}/${n}`); if (me !== asked) return;
    line(h.state === 'asleep' ? 'Still asleep. Nobody has woken this one.' : h.onSale ? `On the Market's shelf since ${day(h.since)}, line ${num(h.event)}.` : h.state === 'held' ? `Held by guild ${h.guild} since ${day(h.since)}, line ${num(h.event)}${h.how === 'claim' ? ', as a hero from the first age' : h.how === 'pass' ? ', bought in the Market' : ''}.` : `Ash since ${day(h.ashAt)}.${h.heir ? ` Burned for ${who(...h.heir)}.` : ''}`);
    if (h.burnedFor) line(`${h.burnedFor === 1 ? 'One numbered hero' : `${num(h.burnedFor)} numbered heroes`} burned for this one.`);
    line(`One of ${num(h.kin.of)} ${cap(TIERS[t])} heroes of this name: ${num(h.kin.asleep)} asleep, ${num(h.kin.held)} held, ${num(h.kin.ash)} ash.`);
    if (h.state !== 'asleep') { const b = el('button', 'See how this number was drawn'); b.type = 'button'; const out = el('ol', undefined, 'steps'); b.addEventListener('click', () => void retrace(h, b, out)); box.append(b, out); if (go) { go = false; b.click(); } }
    const a = el('a', 'Open this hero\'s page'); a.href = `/hero/${TIERS[t]}/${n}`; const p = el('p'); p.append(a); box.append(p);
  } catch (e) { if (me === asked) line(e.message); }
}

// ---------- the counts and the last lines ----------
const said = e => { const g = e.g === MARKET ? 'The Market' : e.g ? `Guild ${e.g.slice(0, 4)}` : ''; switch (e.op) {
  case 'open': return 'The record opens. Ten thousand sleep.'; case 'call': return `${g} calls. ${e.ns.length} ${cap(TIERS[e.t])} ${e.ns.length > 1 ? 'heroes answer' : 'hero answers'}: ${e.ns.map(num).join(', ')}.`; case 'keep': return `${g} takes in ${who(e.t, e.n)}.`;
  case 'claim': return `${g} brings ${who(e.t, e.n)} from the first age.`; case 'burn': return `${who(e.t, e.n)}, burns${e.heir ? ` for ${who(...e.heir)}` : ''}.`; case 'pass': return e.to === MARKET ? `${g} sells ${who(e.t, e.n)} to the Market.` : `Guild ${e.to.slice(0, 4)} buys ${who(e.t, e.n)} in the Market.`; case 'rest': return `${who(e.t, e.n)}, left the Market's shelf and sleeps again.`; case 'link': return `${g} shows a wallet.`; case 'unlink': return `${g} hides its wallet.`; default: return ''; } };
async function load() {
  try {
    const w = await get(''), p = await get('/places', 'text'); states = p.split('\n'); draw();
    $('now').textContent = `${num(sum(w.asleep))} asleep, ${num(sum(w.held))} held, ${num(sum(w.ash))} ash.`;
    $('count').replaceChildren(...[4, 3, 2, 1, 0].map(t => { const r = el('tr'), h = el('th', cap(TIERS[t])); h.scope = 'row'; h.style.color = COLOR[t]; r.append(h, ...[w.asleep[t], w.held[t], w.ash[t], SUPPLY[t]].map(n => el('td', num(n)))); return r; }));
    $('last').replaceChildren(...w.recent.slice(0, 12).map(e => { const l = el('li'); l.append(el('span', num(e.i)), el('div', said(e))); l.lastChild.append(document.createElement('br'), el('span', when(e.at))); return l; }));
    $('rules').textContent = `It opened on ${day(w.opened)}. A guild can wake at most ${w.limits.guild} heroes a day, the whole world ${w.limits.world}. An unanswered call waits ${RULES.holdHours} hours. Heroes from the first age, before one record was kept, took ${sum(w.firstAge.taken)} of ${sum(w.firstAge.of)} places kept for them${w.firstAge.open ? `, open until ${day(w.firstAge.until)}` : ', and that time is over'}. Nobody could prove those old draws.`;
    $('head').textContent = `Record ${w.id}. Last line ${w.head.i}, hash ${w.head.hash}`; $('json').href = `/api/ledger/snapshot.json?at=${w.head.i}`; $('csv').href = `/api/ledger/snapshot.csv?at=${w.head.i}`; if (w.closed) $('now').textContent += ' The record is closed for writing just now.';
  } catch (e) { $('now').textContent = e.message; }
}
$('cmd').textContent = `node verify.mjs ${location.origin}`; draw(); void load();

// ---------- the check ----------
$('check').addEventListener('click', async () => {
  const b = $('check'), bar = $('bar'), out = $('result'), st = freshState(); b.disabled = true; bar.hidden = false; bar.value = 0; out.replaceChildren(el('p', 'Downloading and repeating every line.'));
  try {
    const head = await get('/head'); let r = { ok: true };
    while (st.i < head.i && r.ok) { const part = (await get(`/log?from=${st.i + 1}`, 'text')).split('\n').filter(Boolean); if (!part.length) { r = { ok: false, at: st.i + 1, why: 'the line is missing' }; break; } for (let i = 0; i < part.length && r.ok; i += 100) { r = replay(part.slice(i, i + 100), st, head.i); bar.value = (st.i + 1) / (head.i + 1); await new Promise(f => setTimeout(f)); } }
    if (r.ok && st.head !== head.hash) r = { ok: false, at: head.i, why: 'the last line is not the one the server signed' };
    if (!r.ok) { out.replaceChildren(el('p', `Line ${num(r.at)} does not hold: ${r.why}. Do not trust this record.`, 'bad')); return; }
    let sig = 'This browser can not check the signature, the terminal can.';
    try { const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), k = await crypto.subtle.importKey('spki', raw(st.open.key), { name: 'Ed25519' }, false, ['verify']); sig = await crypto.subtle.verify({ name: 'Ed25519' }, k, raw(head.sig), new TextEncoder().encode(`${head.id}|${head.i}|${head.hash}`)) ? 'The last line is signed by the key from the first.' : 'BAD'; } catch { /* no Ed25519 here */ }
    if (sig === 'BAD') { out.replaceChildren(el('p', 'The last line is not signed by the key from the first. Do not trust this record.', 'bad')); return; }
    const draws = [...st.calls.values()].length, all = st.asleep.map((n, t) => n + st.held[t] + st.ash[t]);
    out.replaceChildren(el('p', `All ${num(st.i + 1)} lines hold.`, 'ok'), el('p', `${num(draws)} calls repeated, each with the same answer. ${num(sum(all))} heroes counted: ${num(sum(st.asleep))} asleep, ${num(sum(st.held))} held, ${num(sum(st.ash))} ash. ${sig}`));
  } catch (e) { out.replaceChildren(el('p', e.message, 'bad')); } finally { b.disabled = false; bar.hidden = true; }
});

// /record?hero=mythic-113 opens on that hero and repeats its draw
{ const m = /^([a-z]+)-(\d{1,4})$/.exec(new URLSearchParams(location.search).get('hero') ?? ''), t = m ? TIERS.indexOf(m[1]) : -1; if (t >= 0 && hidOf(t, +m[2])) { $('r').value = String(t); $('n').value = m[2]; go = true; void show(t, +m[2]).then(() => { go = false; $('one').scrollIntoView({ block: 'center' }); }); } }
