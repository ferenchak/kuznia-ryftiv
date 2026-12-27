// v114 (owner 2026-12-27): "in the shop one must be able to buy and sell heroes, and they must be extremely expensive."
// One shelf for all players. What stands on it is held by the Market in the devnet record, so a number is in one place only, and the
// first who buys it has it. The Market fills an empty shelf from the sleeping ones by the same draw as every chest (ledger.mjs, stock).
// Gold only. Prices: shared/price114.mjs. A bought hero comes as the number was born, at level 1; a sold one leaves its gear behind.
import './hero114.css';
import { G, type CHero } from './ctx';
import { CLASSES, POWERS, shortName, TIER, TIER_COLOR, type Tier } from './data';
import { cx, costN, fmtN } from './econ';
import { birthOf, bound } from './flames';
import { refundOf } from './skillview';
import { heroOf, seatsFree } from './calling';
import { deal, dealing, leaving, onShelf, pays, onWorld, passportUrl, refused } from './ledger';
import { SUPPLY } from '../shared/places.mjs';
import { BUY, SELL, SELL_FLOOR } from '../shared/price114.mjs';
import { classMark, closeBtn, coin, esc, limg, sheet } from './grid';
import { faceImg } from './avatars';
import { sfx } from './sound';
import { track } from './analytics';
import { note } from './chronicle';
import { climb } from './answer69';

const LOCK = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>';
const seen = new Map<string, CHero>();
/** The hero a number on the shelf is. Kept, so that a picture does not change its id at every drawing. */
const one = (t: number, n: number) => { const k = `${t}-${n}`; let h = seen.get(k); if (!h) seen.set(k, h = heroOf(t, n) as CHero); return h; };
/** The face on the Market's type button: whoever stands first on the shelf. */
export const shelfFace = () => { const x = onShelf()?.[0]; return x ? faceImg(one(x.t, x.n)) : '<img src="/img/v44/chest-hero-s.webp?v=1" alt="">'; };
export const shelfCount = () => onShelf()?.length ?? 0;
const mine = () => (G.S.heroes as CHero[]).filter(h => !bound(h));
/** Its number among the ten thousand; heroes from before the count have none, and are sold without asking the record. */
const born = (h: CHero) => (h as unknown as { born?: { t: Tier; n: number } }).born;
const back = (h: CHero) => { const b = refundOf([h]); return { gold: Math.round((SELL[birthOf(h as never)] + b.gold) / 1000) * 1000 /* read at a glance */, dust: Math.round(b.dust) }; };
pays.of = h => back(h as unknown as CHero);
const opened = () => cx().holdState().depth >= SELL_FLOOR;

const card = (o: { h: CHero; t: number; data: string; label: string; price: number; have?: number }) => `<li class="m94-t m114" style="--tc:${TIER_COLOR[o.t]}"><button ${o.data} aria-label="${esc(o.label)}"><span class="m94-art bg59 t${o.t}">${limg(G.heroCut(o.h), 'm94-man', '')}${classMark(o.h.cls, CLASSES[o.h.cls].name)}</span>
  <b class="m94-n">${esc(shortName(o.h.name))}</b>${coin(o.price)}${o.have === undefined ? '' : `<i class="m114-bar" aria-hidden="true"><i style="width:${Math.min(100, o.have / o.price * 100)}%"></i></i>`}</button></li>`;

export function buyHeroes() {
  const l = onShelf(); if (!l) return '<div class="m94-none"><p>The record of heroes cannot be reached right now.</p></div>';
  if (!l.length) return '<div class="m94-none"><p>No hero is for sale today. A new one comes tomorrow.</p></div>';
  return `<ul class="m94-g m114-g" aria-label="Heroes for sale">${l.map(x => { const h = one(x.t, x.n); return card({ h, t: x.t, data: `id="t-h${x.t}-${x.n}" data-hbuy="${x.t}-${x.n}"`, label: `${TIER[x.t]} ${shortName(h.name)}, ${CLASSES[h.cls].name}, ${BUY[x.t]} gold`, price: BUY[x.t], have: G.S.gold }); }).join('')}</ul>`;
}
export function sellHeroes() {
  if (!opened()) return `<div class="m94-none">${G.svg(LOCK, 34)}<p>The Market takes heroes from floor ${SELL_FLOOR}.</p><button class="btn primary" data-tab="rift">Into the Rift</button></div>`;
  const l = mine().sort((a, b) => G.heroPower(a) - G.heroPower(b)); if (!l.length) return '<div class="m94-none"><p>The Founder stays with you. Other heroes can be sold here.</p></div>';
  return `<ul class="m94-g m114-g" aria-label="Your heroes">${l.map(h => card({ h, t: h.rarity, data: `id="t-hs${h.id}" data-hsell="${h.id}"`, label: `${TIER[h.rarity]} ${shortName(h.name)}, ${back(h).gold} gold`, price: back(h).gold })).join('')}</ul>`;
}

const HOLD = 900;
/** The button that spends or gives away for good is held down; a keyboard, which cannot hold, presses twice. */
function held(b: HTMLButtonElement | null, go: () => void) {
  if (!b || b.disabled) return; let t = 0; const stop = () => { clearTimeout(t); t = 0; b.classList.remove('on'); };
  b.addEventListener('pointerdown', e => { if (e.button) return; b.classList.add('on'); t = window.setTimeout(() => { stop(); if (b.isConnected) go(); }, HOLD); for (const x of ['pointerup', 'pointercancel']) addEventListener(x, stop, { once: true }); });
  b.addEventListener('pointerleave', stop); b.addEventListener('contextmenu', e => e.preventDefault());
  b.onclick = e => { if (e.detail) return; if (b.dataset.sure) go(); else { b.dataset.sure = '1'; b.querySelector('span')!.textContent = 'Press again'; } };
}
const shut = (m: HTMLElement) => m.querySelector<HTMLButtonElement>('[data-close]')?.click();
const top = (h: CHero, t: Tier) => { const b = born(h), sp = POWERS[h.hid ?? ''];
  return `${closeBtn()}<div class="sh16-art k-hero" style="--tc:${TIER_COLOR[t]}"><span class="g16-bd bg59 t${t}" aria-hidden="true"></span>${limg(G.heroCut(h, false), 'g16-hero', '')}</div>
    <div class="sh16-body"><h2>${esc(shortName(h.name))}</h2><p class="sh16-facts"><span class="r" style="--tc:${TIER_COLOR[t]}">${TIER[t]}</span><span>${CLASSES[h.cls].name}</span><span>Power <b>${G.heroPower(h)}</b></span></p>
    ${b ? `<a class="m114-no" href="${passportUrl(b.t, b.n)}" target="_blank" rel="noopener">No. ${b.n.toLocaleString('en')} of ${SUPPLY[b.t].toLocaleString('en')}</a>` : ''}${sp ? `<p class="sh16-line"><b>${esc(sp.name)}.</b> ${esc(sp.text)}</p>` : ''}`; };
let busy = false;
/** What the record said, in words, when it was not yes. A deal without an answer is asked again by itself. */
const said = (r: { error: string }) => G.toast(dealing() ? 'No answer yet. The Market asks again by itself.' : r.error, 'warn');

function openBuy(key: string) {
  const [t, n] = key.split('-').map(Number) as [Tier, number], price = BUY[t], there = () => !!onShelf()?.some(x => x.t === t && x.n === n), h = one(t, n);
  if (!there()) { G.render(); G.toast('Somebody was faster. This hero is with another base now.', 'warn'); return; }
  sheet('hbuy', () => { const gold = G.S.gold, room = seatsFree() > 0;
    return `${top(h, t)}<p class="m114-way"><i class="m114-bar big" role="img" aria-label="${fmtN(gold)} of ${costN(price)} gold"><i style="width:${Math.min(100, gold / price * 100)}%"></i></i><b>${fmtN(gold)}</b><span>${price.toLocaleString('en')}</span></p></div>
      <div class="sh16-act">${gold < price ? '<button class="btn big" data-act="earn">Earn gold in the Rift</button>' : !room ? '<p class="sh16-state">Every place in the squad is taken.</p><button class="btn big" data-act="room">Free a place</button>'
      : `<button class="btn primary big m114-hold" data-act="buy"><i class="m94-fill" aria-hidden="true"></i><span>Hold to buy</span> ${coin(price)}</button>`}</div>`; },
  m => {
    m.querySelector('[data-act="earn"]')?.addEventListener('click', () => { shut(m); G.go('rift'); });
    m.querySelector('[data-act="room"]')?.addEventListener('click', () => { shut(m); document.querySelector<HTMLButtonElement>('[data-v="sell"]')?.click(); document.querySelector<HTMLButtonElement>('[data-sells="hero"]')?.click(); });
    held(m.querySelector('[data-act="buy"]'), async () => {
      if (busy || G.S.gold < price || !seatsFree()) return; busy = true; m.querySelector<HTMLButtonElement>('[data-act="buy"]')!.disabled = true; const r = await deal({ op: 'buy', t, n, gold: price }); busy = false; if (m.isConnected) shut(m);
      if (r && refused(r)) { G.render(); said(r); return; }
      track('hero_bought', { tier: t, gold: price }); note('drawn', { name: h.name, born: born(h)! }); (G.S.trades ??= []).unshift({ at: Date.now(), text: `Bought ${shortName(h.name)}, ${price} gold.` }); G.save(); climb(); sfx('epic'); G.render(); G.toast(`${shortName(h.name)} joins your squad.`, 'epic');
    });
  });
}
const plain = (h: CHero, b: { gold: number; dust: number }) => { G.S.heroes = G.S.heroes.filter(x => x.id !== h.id); G.S.gold += b.gold; G.S.dust = (G.S.dust ?? 0) + b.dust; return null; };
function openSell(id: string) {
  const at = () => mine().find(h => h.id === id); if (!at()) return;
  sheet('hsell', () => { const h = at(); if (!h) return `${closeBtn()}<p class="g16-empty">Sold.</p>`; const b = back(h), away = G.onExped(h.id) || G.listed(h.id), last = G.S.heroes.length < 2;
    return `${top(h, h.rarity as Tier)}<p class="m114-get"><span class="sr">You get</span>${coin(b.gold)}${b.dust ? `<span><i class="dust" aria-hidden="true"></i><b>${b.dust.toLocaleString('en')}</b></span>` : ''}</p><p class="sh16-line">Leaves for good and may join another base. The gear stays with you.</p></div>
      <div class="sh16-act"><button class="btn big m114-hold" data-act="sell" ${away || last ? `disabled data-why="${away ? 'Away now. Wait until this hero is back.' : 'Your last hero stays.'}"` : ''}><i class="m94-fill" aria-hidden="true"></i><span>Hold to sell</span></button></div>`; },
  m => held(m.querySelector('[data-act="sell"]'), async () => {
    const h = at(); if (busy || !h || G.onExped(h.id) || leaving(h as never)) return; busy = true; m.querySelector<HTMLButtonElement>('[data-act="sell"]')!.disabled = true; const b = back(h), p = born(h), r = p ? await deal({ op: 'sell', ...p, ...b }) : plain(h, b); busy = false; if (m.isConnected) shut(m);
    if (r && refused(r)) { G.render(); said(r); return; }
    track('hero_sold', { tier: birthOf(h as never), gold: b.gold }); (G.S.trades ??= []).unshift({ at: Date.now(), text: `Sold ${shortName(h.name)}, ${b.gold} gold.` }); G.save(); sfx('coin'); G.render(); G.toast(`${shortName(h.name)} sold: +${b.gold.toLocaleString('en')} gold`, 'epic');
  }));
}
export function bindHeroes(app: HTMLElement) {
  app.querySelectorAll<HTMLButtonElement>('[data-hbuy]').forEach(b => b.onclick = () => { sfx('tap'); openBuy(b.dataset.hbuy!); });
  app.querySelectorAll<HTMLButtonElement>('[data-hsell]').forEach(b => b.onclick = () => { sfx('tap'); openSell(b.dataset.hsell!); });
}
let shown = '';
onWorld(() => { const k = JSON.stringify(onShelf()); if (k === shown) return; shown = k; if (document.querySelector('.m94') && !document.querySelector('dialog[open], .sh16')) G.render(); });
