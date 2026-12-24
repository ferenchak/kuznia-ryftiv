// Duels (v37): one against one in a small hall, for now against fighters the game runs. Three rivals wait at a time, each
// from another trade, one a little weaker than your hero, one even, one stronger. Winning pays gold, dust and renown;
// the third win of a day pays a Guild key, so duels feed the Hero chest.
import { G, type CHero } from './ctx';
import { isLegend } from './legends';
import { shortName, CLASSES, HEROES, POWERS, TIER_COLOR, type HeroDef, type Power, type Tier } from './data';
import { lookOf, rivalText } from './powerfx';
import { track } from './analytics';
import { sfx } from './sound';
import { faceImg } from './avatars';
import './duels.css';
import { GUILD_NAMES } from './rivals';
import { note } from './chronicle';

export interface DuelState { renown: number; best: number; wins: number; losses: number; streak: number; day: string; today: number; keyDay?: string; /** a duel that has begun and has no result yet */ /** the highest rank whose gift has been paid */ paid?: number; open?: { hid: string; m: number }; picks?: { hid: string; m: number; g: number }[]; seed?: number }
export interface Rival { hid: string; def: HeroDef; sp: Power; tier: Tier; power: number; m: number; guild: string; stake: number; gold: number; dust: number }
const GUILDS = GUILD_NAMES; // v53: one list of guilds for the whole game
export const RANKS: [number, string][] = [[0, 'Newcomer'], [60, 'Sworn blade'], [160, 'Hall fighter'], [320, 'Oathkeeper'], [560, 'Champion'], [900, 'Riftlord']];
/** what reaching each rank pays, once */
export const RANK_PAY: { gold?: number; dust?: number; keys?: number }[] = [{}, { gold: 150, dust: 20 }, { keys: 2 }, { gold: 400, dust: 60 }, { keys: 5 }, { gold: 1500, keys: 5 }];
/** a day's paid wins; past them a duel gives renown only */
export const PAID_WINS = 5, KEY_WINS = 3;
const MULT = [0.85, 1, 1.2], KIND = ['Easier', 'Even', 'Harder'];

export function duelState(): DuelState {
  const S = G.S as typeof G.S & { duel?: DuelState }, d = (S.duel ??= { renown: 0, best: 0, wins: 0, losses: 0, streak: 0, day: '', today: 0 });
  if (d.day !== G.dayKey()) { d.day = G.dayKey(); d.today = 0; } return d;
}
export const rankOf = (r: number) => { let i = 0; while (i + 1 < RANKS.length && r >= RANKS[i + 1][0]) i++; return { i, name: RANKS[i][1], from: RANKS[i][0], to: RANKS[i + 1]?.[0] }; };
function reroll(me: CHero) {
  const d = duelState(), rnd = G.seeded(`duel${d.seed = (d.seed ?? Math.floor(Math.random() * 1e6)) + 1}`), out: DuelState['picks'] = [], cls = new Set<string>([me.cls]);
  for (let i = 0; i < 3; i++) { let h = HEROES[0]; for (let k = 0; k < 40; k++) { h = HEROES[Math.floor(rnd() * HEROES.length)]; if (!cls.has(h.cls) && (isLegend(h.id) ? i === 2 && rankOf(d.renown).i >= 3 : h.rarity <= 1 + i + Math.floor(rankOf(d.renown).i / 2))) break; } cls.add(h.cls); out.push({ hid: h.id, m: MULT[i], g: Math.floor(rnd() * GUILDS.length) }); }
  d.picks = out; G.save();
}
export function rivals(me: CHero): Rival[] {
  const d = duelState(); if (!d.picks?.length || d.picks.some(p => p.hid === me.hid)) reroll(me); const pw = G.heroPower(me);
  return d.picks!.map(p => { const def = HEROES.find(h => h.id === p.hid) ?? HEROES[0]; return { hid: def.id, def, sp: POWERS[def.id], tier: (isLegend(def.id) ? 4 : Math.min(3, def.rarity + (p.m > 1 ? 1 : 0))) as Tier, power: Math.max(8, Math.round(pw * p.m)), m: p.m, guild: GUILDS[p.g % GUILDS.length], stake: p.m < 1 ? 12 : p.m > 1 ? 30 : 20, gold: Math.round((p.m < 1 ? 40 : p.m > 1 ? 110 : 70) * (1 + rankOf(d.renown).i * 0.2)), dust: p.m < 1 ? 4 : p.m > 1 ? 12 : 8 }; });
}

const lossOf = (m: number) => m < 1 ? 14 : m > 1 ? 6 : 10;
/** Called as a fight starts: leaving the page in the middle counts as a loss. */
export function duelBegins(r: Rival) { duelState().open = { hid: r.hid, m: r.m }; G.save(); }
function settle() {
  const d = duelState(); if (!d.open) return; const lost = Math.min(d.renown, lossOf(d.open.m)), n = shortName(HEROES.find(h => h.id === d.open!.hid)?.name ?? 'Rival');
  d.open = undefined; d.losses++; d.streak = 0; d.renown -= lost; d.picks = undefined; G.save(); G.toast(`You left the hall, so ${n} won that duel.${lost ? ` ${lost} renown lost.` : ''}`, 'warn');
}
export interface DuelDeps { /** ways to more power, after a loss */ stronger?(): void; hero(): CHero | undefined; pool(): CHero[]; pick(h: CHero): void; fight(me: CHero, r: Rival): void }
const close = '<path d="M6 6l12 12M18 6L6 18"/>';
const payText = (i: number, got: boolean) => { const p = RANK_PAY[i], t = [p.gold && `<i class="coin"></i>${p.gold}`, p.dust && `<i class="dust"></i>${p.dust}`, p.keys && `<img src="/img/v44/r-key.webp?v=1" alt="Guild keys">${p.keys}`].filter(Boolean).join(' '); return !t ? '' : got ? `<span class="got">Received</span> ${t}` : t; };
export function openDuels(dep: DuelDeps, sel = 1) {
  let me = dep.hero(); if (!me) { G.toast('All your heroes are away. Wait for them to come back.', 'warn'); return; }
  settle(); const m = G.modal('');
  const done = () => { G.closeModal(m); };
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') done(); });
  let swap = false; // the row of your own heroes is open
  const draw = () => {
    const d = duelState(), rk = rankOf(d.renown), list = rivals(me!), r = list[sel], pw = G.heroPower(me!), left = Math.max(0, KEY_WINS - d.today), pool = dep.pool();
    const pay = d.today < PAID_WINS, risk = Math.min(d.renown, lossOf(r.m));
    m.innerHTML = `<div class="panel du"><button class="iconbtn x" data-x aria-label="Close">${G.svg(close, 18)}</button>
      <header class="du-head"><h2>Duels</h2><button class="du-rank" data-ranks aria-expanded="false" aria-controls="du-ranks"><b>${rk.name}</b><span>${rk.to ? `${rk.to - d.renown} renown to ${RANKS[rk.i + 1][1]}` : `${d.renown} renown`}</span><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
        <span class="du-bar" role="progressbar" aria-label="Renown to the next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${rk.to ? Math.round((d.renown - rk.from) / (rk.to - rk.from) * 100) : 100}"><i style="width:${rk.to ? (d.renown - rk.from) / (rk.to - rk.from) * 100 : 100}%"></i></span></header>
      <ol class="du-ranks" id="du-ranks" hidden><li class="du-rk">Reach a rank to get its gift, once.</li>${RANKS.map(([n, name], i) => `<li class="${i === rk.i ? 'now' : i <= (d.paid ?? 0) || i < rk.i ? 'got' : ''}"><b>${name}</b><span>${n ? `${n} renown` : 'Everyone starts here'}</span><em>${payText(i, i > 0 && i <= (d.paid ?? 0))}</em></li>`).join('')}</ol>
      <div class="du-ring">
        <div class="du-side me"><span class="du-3d m3d" data-me>${G.img(G.heroCut(me!, false), 'du-cut', '')}</span><div class="du-name"><b>${shortName(me!.name)}</b><span>Power ${pw}</span></div></div>
        <div class="du-side foe"><span class="du-3d m3d" data-foe>${G.img(G.heroCut({ cls: r.def.cls, hid: r.hid }, false), 'du-cut', '')}</span><div class="du-name"><b>${shortName(r.def.name)}</b><span>Power ${r.power}</span></div></div>
      </div>
      <p class="du-sp"><img class="pw-img" src="/img/v37/pw-${lookOf(r.hid, r.sp.kind).prop}.webp" alt="" width="44" height="44"><span><b>${shortName(r.def.name)}'s superpower, ${r.sp.name}.</b> ${rivalText(r.sp, r.hid)}</span></p>
      <div class="du-list" role="radiogroup" aria-label="Choose a rival">${list.map((q, i) => `<button role="radio" aria-checked="${i === sel}" class="du-r ${i === sel ? 'on' : ''}" data-r="${i}" style="--tc:${TIER_COLOR[q.tier]}" aria-label="${KIND[i]}: ${q.def.name}, ${CLASSES[q.def.cls].name}, power ${q.power}, ${q.stake} renown">
        <span class="du-face">${faceImg({ cls: q.def.cls, hid: q.hid })}</span><b>${shortName(q.def.name)}</b><small>${KIND[i]}<i>, </i><span>power ${q.power}</span></small><em>+${q.stake} renown</em></button>`).join('')}</div>
      ${swap ? `<div class="du-pool" role="radiogroup" aria-label="Choose your hero">${[...pool].sort((a, b) => G.heroPower(b) - G.heroPower(a)).map(h => `<button role="radio" aria-checked="${h.id === me!.id}" class="du-h ${h.id === me!.id ? 'on' : ''}" data-h="${h.id}" style="--tc:${TIER_COLOR[h.rarity]}"><span class="du-face">${faceImg(h)}</span><b>${shortName(h.name)}</b><small>${G.heroPower(h)}</small></button>`).join('')}</div>` : ''}
      <div class="du-win"><span>${pay ? `Win: ${r.gold} gold and ${r.dust} dust. Lose: ${risk ? `${risk} renown` : 'nothing'}.` : 'Today\'s paid wins are done. A win still gives renown.'}</span><span class="du-key ${d.keyDay === d.day ? 'got' : ''}"><img src="/img/v44/r-key.webp?v=1" alt="">${d.keyDay === d.day ? 'Guild key won today' : `${left} more ${left === 1 ? 'win' : 'wins'} for a Guild key`}</span></div>
      <button class="btn primary big du-go" data-go>Fight ${shortName(r.def.name)}</button>
      <div class="du-foot"><button class="btn ghost sm" data-swap aria-expanded="${swap}" ${pool.length < 2 ? 'hidden' : ''}>Change hero</button><button class="btn ghost sm" data-new>New rivals</button></div>
      <p class="du-note">The game leads these rivals for now. Leaving a fight counts as a loss. The first ${PAID_WINS} wins of a day pay gold and dust.</p></div>`;
    G.bindArt(m);
    m.querySelector<HTMLButtonElement>('[data-ranks]')!.onclick = e => { const b = e.currentTarget as HTMLElement, l = m.querySelector<HTMLElement>('.du-ranks')!; l.hidden = !l.hidden; b.setAttribute('aria-expanded', String(!l.hidden)); m.querySelector('.du')!.classList.toggle('ranks', !l.hidden); sfx('tap'); };
    m.querySelector('[data-x]')!.addEventListener('click', done);
    m.querySelectorAll<HTMLButtonElement>('[data-r]').forEach(b => b.onclick = () => { sel = +b.dataset.r!; sfx('tap'); draw(); m.querySelector<HTMLElement>(`[data-r="${sel}"]`)?.focus(); });
    m.querySelector('[data-new]')!.addEventListener('click', () => { reroll(me!); sfx('tap'); draw(); m.querySelector<HTMLElement>('[data-new]')?.focus(); });
    m.querySelector('[data-swap]')!.addEventListener('click', () => { swap = !swap; sfx('tap'); draw(); m.querySelector<HTMLElement>(swap ? '.du-h.on' : '[data-swap]')?.focus(); });
    m.querySelectorAll<HTMLButtonElement>('[data-h]').forEach(b => b.onclick = () => { me = pool.find(h => h.id === b.dataset.h) ?? me!; swap = false; dep.pick(me); sfx('tap'); draw(); m.querySelector<HTMLElement>('[data-go]')?.focus(); });
    m.querySelector('[data-go]')!.addEventListener('click', () => { done(); dep.fight(me!, r); });
  };
  draw(); requestAnimationFrame(() => m.querySelector<HTMLElement>('[data-go]')?.focus());
}

/** Books the result and shows it. */
export function duelResult(me: CHero, r: Rival, won: boolean, seconds: number, dep: DuelDeps, payGold: (n: number) => number) {
  const d = duelState(), was = rankOf(d.renown), S = G.S; let gold = 0, dust = 0, key = false, lost = 0; const pay = d.today < PAID_WINS;
  if (won) { d.wins++; d.streak++; d.renown += r.stake + Math.min(10, (d.streak - 1) * 2); d.today++; if (pay) { gold = payGold(r.gold); dust = r.dust; S.gold += gold; S.dust = (S.dust ?? 0) + dust; } if (d.today >= KEY_WINS && d.keyDay !== d.day) { d.keyDay = d.day; key = true; S.bkeys = (S.bkeys ?? 0) + 1; } }
  else { d.losses++; d.streak = 0; lost = Math.min(d.renown, lossOf(r.m)); d.renown -= lost; }
  const gifts: number[] = []; { const i = rankOf(Math.max(d.best, d.renown)).i; for (let k = (d.paid ?? 0) + 1; k <= i; k++) { const p = RANK_PAY[k]; S.gold += p.gold ?? 0; S.dust = (S.dust ?? 0) + (p.dust ?? 0); S.bkeys = (S.bkeys ?? 0) + (p.keys ?? 0); d.paid = k; gifts.push(k); } }
  d.best = Math.max(d.best, d.renown); d.picks = undefined; d.open = undefined; G.save(); track('duel_finished', { won, hero: me.hid ?? me.cls, rival: r.hid, seconds }); const now = rankOf(d.renown), up = now.i > was.i; if (won) note('duel', me, up ? { rank: now.name } : { rival: r.def.name });
  const m = G.modal(`<div class="panel holdres du-res ${won ? 'won' : 'lost'}"><h2 class="${won ? 'best' : ''}">${won ? `You beat ${shortName(r.def.name)}` : `${shortName(r.def.name)} wins this one`}</h2>
    <p class="du-rank"><b>${now.name}</b><span>${won ? `+${r.stake + Math.min(10, (d.streak - 1) * 2)} renown${d.streak > 1 ? `, ${d.streak} wins in a row` : ''}` : lost ? `${lost} renown lost` : 'No renown lost'}</span></p>
    ${gold || dust || key ? `<div class="haul-grid">${gold ? `<span class="htile gold" style="--i:0"><i class="coin big"></i><small>+${gold} gold</small></span>` : ''}${dust ? `<span class="htile tdust" style="--i:1"><i class="dust big"></i><small>+${dust} dust</small></span>` : ''}${key ? '<span class="htile gkey" style="--i:2"><img class="mimg" src="/img/v44/r-key.webp?v=1" alt=""><small>Guild key</small></span>' : ''}</div>` : ''}
    ${(up && won) || gifts.length ? `<div class="du-up"><b>${up && won ? `New rank: ${now.name}` : 'Rank gifts'}</b>${gifts.length ? gifts.map(k => `<span>${RANKS[k][1]} gift <em>${payText(k, false)}</em></span>`).join('') : '<span>Wins pay more gold now.</span>'}</div>` : ''}${won ? '' : `<p class="hr-note">${r.sp.name}: ${rivalText(r.sp, r.hid)}</p>`}
    <div class="bs-act">${won || !dep.stronger ? '' : '<button class="btn primary big" data-up>Get stronger</button>'}<button class="btn ${won || !dep.stronger ? 'primary big' : ''}" data-again>${won ? 'Next rival' : 'Try another'}</button><button class="btn ghost" data-home>Back to the Rift</button></div></div>`);
  sfx(won ? 'good' : 'bad'); G.render();
  m.querySelector('[data-up]')?.addEventListener('click', () => { G.closeModal(m); setTimeout(() => dep.stronger!(), 240); });
  m.querySelector('[data-again]')!.addEventListener('click', () => { G.closeModal(m); setTimeout(() => openDuels(dep), 240); });
  m.querySelector('[data-home]')!.addEventListener('click', () => G.closeModal(m));
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') G.closeModal(m); });
}
