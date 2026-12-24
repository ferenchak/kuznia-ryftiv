// v16 raids you send and forget: pick heroes, pick a rift, go. They come back with ore, gold and dust.
// The Raid Gate's level sets how many can be out at once (1, 2 at level 3, 3 at level 6, 4 at level 9).
// Guardian raids with road events stay on the Raids map; this sheet links there.
import { countRaid, partOf, raidLine, raidPay } from './econ55';
import { works } from './posts';
import { faceImg } from './avatars';
import { grantRelics, rollRelic } from './relics';
import { cx, sheet, redraw, fmtClock, fmtLeft, raidSlots, talent, type QRaid, type EHero } from './econ';
import { RIFTS, RARITY, type El, type Rarity } from './data';
import { sfx } from './sound';
import { canOpen, givePrize, sealedUsed, SEALED_TIME, spendSealed, waysHTML, wayTag, wayWhy } from './sealed';
import { track } from './analytics';
import type { Gain } from './notices';
import { askRoad, dealRoad, eventOf, roadHome, roadOre } from './road';
import { RECIPES, type HeroClass } from './data';
import { S as SAVE, pick, rnd } from './state';

export const raidMs = (riftId: string, sealed = false) => { const x = RIFTS.find(r => r.id === riftId)!; return Math.round(x.seconds * 20_000 * (sealed ? SEALED_TIME : 1) * (1 - 0.04 * works('gate'))); };
/** What the open road brings a squad of this power. */
const haul = (riftId: string, power: number, pay = 1) => { const x = RIFTS.find(r => r.id === riftId)!, k = 1 + 0.08 * talent('raid'); return { ore: Math.max(1, Math.round(Math.min(10, 2 + Math.floor(power / 30)) * pay)), gold: Math.round((20 + x.minPower / 3 + Math.min(power / 2, 100 + power / 6)) * k * pay), dust: Math.round((5 + power / 15) * k * pay) }; };
const qraids = () => (cx().S().qraids ??= []);
export const slots = () => raidSlots(works('gate'));
export const onRaid = (heroId: string) => (cx().S().qraids ?? []).some(r => r.heroes.includes(heroId));
export const raidsReady = () => (cx().S().qraids ?? []).filter(r => Date.now() >= r.ends).length;
export const raidsOut = () => (cx().S().qraids ?? []).length;
export const nextRaidBack = () => Math.min(...(cx().S().qraids ?? []).map(r => r.ends));

export function sendRaid(riftId: string, heroIds: string[], sealed = false) {
  const S = cx().S(), x = RIFTS.find(r => r.id === riftId);
  const hs = heroIds.map(id => S.heroes.find(h => h.id === id)).filter((h): h is EHero => !!h && !cx().busy(h.id)).slice(0, 3);
  if (!x || !hs.length || qraids().length >= slots()) return null;
  const power = hs.reduce((a, h) => a + cx().heroPower(h), 0);
  if (power < x.minPower) return null;
  if (sealed) { if (sealedUsed(x.id) || !canOpen(x.id, hs)) return null; spendSealed(x.id); }
  const r: QRaid = { id: Math.random().toString(36).slice(2, 8), rift: x.id, heroes: hs.map(h => h.id), power, starts: Date.now(), ends: Date.now() + raidMs(x.id, sealed), pay: raidPay(), sealed: sealed || undefined, ...(rnd() < 1 / 3 ? { ev: dealRoad(x.id) } : {}) };
  countRaid(); qraids().push(r); cx().save(); sfx('go'); track('raid_started', { rift: x.id, quick: true, heroes: hs.length, sealed });
  return r;
}
/** Collects one finished raid. Returns a short line of what it brought. */
export function collectRaid(id: string): { text: string; gains: Gain[] } | null {
  const S = cx().S(), r = qraids().find(q => q.id === id); if (!r || Date.now() < r.ends || waits(r)) return null;
  const x = RIFTS.find(q => q.id === r.rift)!, pay = r.pay ?? 1, h = haul(r.rift, r.power, pay), n = Math.max(1, h.ore + Math.round((r.got?.ore ?? 0) * pay)), gold = h.gold + Math.round((r.got?.gold ?? 0) * pay), dust = h.dust;
  const best: Rarity[] = [];
  for (let i = 0; i < n; i++) { const el = x.els[Math.floor(Math.random() * x.els.length)] as El, rr = cx().oreRarity(x.boost); cx().addMat(el, rr); best.push(rr); }
  for (let i = partOf(r.got?.rare ?? 0, pay); i > 0; i--) { const rr: Rarity = rnd() < .25 ? 2 : 1; cx().addMat(pick(x.els) as El, rr); best.push(rr); }
  let scroll = ''; if (r.got?.scroll) { const left = RECIPES.filter(q => !SAVE.found[q.key] && !SAVE.scrolls.includes(q.key)); if (left.length) { const q = pick(left); SAVE.scrolls.push(q.key); scroll = q.name; } }
  S.gold += gold; S.dust = (S.dust ?? 0) + dust; S.flags.oreRun = true; roadHome();
  S.qraids = qraids().filter(q => q !== r); cx().gainXp('raid', pay);
  track('raid_finished', { rift: x.id, quick: true, items: n });
  const top = Math.max(...best) as Rarity;
  // v20: a raid finds a relic a third of the time, a strong squad on a far rift more often
  const rel = Math.random() < (0.33 + Math.min(0.3, r.power / 600)) * pay ? grantRelics([rollRelic(1 + x.minPower / 30)])[0] : undefined;
  const prize = r.sealed ? givePrize(r.rift, S.heroes.filter(h => r.heroes.includes(h.id))) : '';
  return { text: `Back from ${x.name}${prize ? `, from the sealed way ${prize}` : ''}${rel ? `, a relic: ${rel.name}` : ''}${scroll ? `, the recipe scroll of ${scroll}` : ''}`,
    gains: [{ icon: cx().matImg(x.els[0] as El), n: best.length, name: top ? `ore, best ${RARITY[top].toLowerCase()}` : 'ore' }, { icon: '<i class="coin"></i>', n: gold, name: 'gold' }, { icon: '<i class="dust"></i>', n: dust, name: 'dust' }] };
}
export function collectAllRaids() {
  const lines = qraids().filter(r => Date.now() >= r.ends).map(r => collectRaid(r.id)).filter(r => !!r);
  if (lines.length) { cx().save(); sfx('loot'); }
  const open = qraids().find(r => Date.now() >= r.ends && waits(r)); if (open) decideSoon(open.id); // never answered for the player
  return lines;
}

// ---------- v53: a squad that met something comes home with a question ----------
/** Its haul waits for a decision about what it met on the road. */
const waits = (r: QRaid) => !!r.ev && !r.got && !!eventOf(r.ev);
let soon = 0;
/** Asks as soon as nothing else has the screen. */
function decideSoon(id: string, n = 0) { clearTimeout(soon); soon = window.setTimeout(() => { if (document.querySelector('.modal, .holdrun, .story-play, .title, .toast')) { if (n < 120) decideSoon(id, n + 1); } else decide(id); }, n ? 500 : 60); }
export function decide(id: string, then?: () => void) {
  const r = qraids().find(q => q.id === id); if (!r || !waits(r)) return; const crew = SAVE.heroes.filter(h => r.heroes.includes(h.id));
  askRoad(eventOf(r.ev!)!, { modal: cx().modal, closeModal: cx().closeModal, power: r.power, has: (c: HeroClass) => crew.some(h => h.cls === c), quick: true, sound: win => sfx(win ? 'good' : 'bad'),
    done: a => { r.got = { ore: roadOre(a.eff), rare: a.eff.rare ?? 0, gold: a.eff.gold ?? 0, scroll: a.eff.scroll }; },
    after: () => { if (r.got) { const t = collectRaid(id); cx().save(); if (t) { sfx('loot'); cx().toast(t.text, 'epic', { gains: t.gains }); } } cx().render(); setTimeout(() => then?.(), 240); } });
}

/** The raid sheet: running raids with timers and Collect, then pick heroes and a rift and send them. */
export function openRaidSend(heroId?: string) {
  const S = cx().S();
  const free = () => [...S.heroes].filter(h => !cx().busy(h.id)).sort((a, b) => cx().heroPower(b) - cx().heroPower(a));
  let pickH: string[] = heroId && !cx().busy(heroId) ? [heroId, ...free().filter(h => h.id !== heroId).slice(0, 2).map(h => h.id)] : free().slice(0, 3).map(h => h.id);
  const powerOf = () => pickH.reduce((a, id) => a + cx().heroPower(S.heroes.find(h => h.id === id)!), 0);
  let sealed = false;
  const squad = () => pickH.map(id => S.heroes.find(h => h.id === id)).filter((h): h is EHero => !!h);
  let pickR = [...RIFTS].reverse().find(x => x.minPower <= powerOf())?.id ?? RIFTS[0].id;
  const body = () => {
    const gate = cx().bl('gate'), n = slots(), out = qraids(), p = powerOf(), rift = RIFTS.find(x => x.id === pickR)!, list = free();
    if (!gate) return `<div class="ec-body"><p class="ec-line">Build the Raid Gate in Town to send heroes on raids.</p><button class="btn primary big" data-town>Go to Town</button></div>`;
    const running = out.map(r => { const x = RIFTS.find(q => q.id === r.rift)!, done = Date.now() >= r.ends;
      return `<li class="rd-run ${done ? 'ready' : ''}"><span class="rd-faces">${r.heroes.map(id => { const h = S.heroes.find(q => q.id === id); return h ? faceImg(h) : ''; }).join('')}</span>
        <span class="ec-what"><b>${x.name}</b><small>${r.sealed ? 'Sealed way. ' : ''}${done && waits(r) ? 'Back, and they met something on the road' : done ? 'Back with the haul' : `Back in <span data-rd-t="${r.ends}">${fmtClock(r.ends - Date.now())}</span>`}</small></span>
        ${done ? `<button class="btn sm primary" data-collect="${r.id}">${waits(r) ? 'Decide' : 'Collect'}</button>` : `<span class="rd-bar" aria-hidden="true"><i style="width:${Math.max(3, 100 * (Date.now() - r.starts) / (r.ends - r.starts))}%"></i></span>`}</li>`; }).join('');
    const canSend = out.length < n;
    const heroes = list.length ? `<div class="rd-heroes" role="group" aria-label="Heroes, up to 3">${list.map(h => { const on = pickH.includes(h.id);
      return `<button class="up-h ${on ? 'on' : ''}" aria-pressed="${on}" data-rh="${h.id}" aria-label="${h.name}, power ${cx().heroPower(h)}">${faceImg(h)}<b>${cx().heroPower(h)}</b></button>`; }).join('')}</div>` : '<p class="ec-line">Every hero is busy.</p>';
    const wants = cx().keepWants();
    const rifts = `<ul class="rd-rifts" role="radiogroup" aria-label="Rift">${RIFTS.map(x => { const lock = p < x.minPower, on = x.id === pickR;
      return `<li><button role="radio" aria-checked="${on}" class="rd-rift ${on ? 'on' : ''} ${lock ? 'lock' : ''}" data-rr="${x.id}" ${lock ? 'aria-disabled="true"' : ''}>
        <span class="rd-els" aria-hidden="true">${x.els.map(e => cx().matImg(e as El)).join('')}</span><span class="ec-what"><b>${x.name}</b><small>${lock ? `Needs power ${x.minPower}` : fmtLeft(raidMs(x.id))}</small>${lock ? '' : (q => `<small class="rd-pay"><i class="coin"></i>${q.gold}<span>${q.ore} ore</span></small>`)(haul(x.id, p))}${wants && x.els.includes(wants) ? '<small class="rd-keep">For the Keep</small>' : ''}${lock ? '' : wayTag(x.id, squad())}</span></button></li>`; }).join('')}</ul>`;
    if (sealed && (sealedUsed(pickR) || !canOpen(pickR, squad()))) sealed = false;
    const hl = haul(pickR, p, raidPay());
    const ways = pickH.length && p >= rift.minPower ? waysHTML(pickR, squad(), sealed, { ore: [hl.ore, hl.ore], r: { gold: hl.gold, dust: hl.dust }, best: 'Now and then a relic too. More power brings more.' }, [fmtLeft(raidMs(pickR)), fmtLeft(raidMs(pickR, true))]) : '';
    const why = !pickH.length ? 'Pick a hero' : p < rift.minPower ? `Needs power ${rift.minPower}` : '';
    return `<div class="ec-body">
      ${out.length ? `<ul class="ec-rows rd-list">${running}</ul>` : ''}
      ${canSend ? `<h3 class="rd-h">Heroes <small>${pickH.length}/3, power ${p}</small></h3>${heroes}
        <h3 class="rd-h">Rift</h3>${rifts}${ways}<p class="ec-fine rd-pay">${raidLine()}</p>
        <button class="btn primary big rd-go" data-send ${why ? 'disabled' : ''}>${why || `Send to ${rift.name}`}<small>${why ? '' : `${fmtLeft(raidMs(rift.id, sealed))}, they go alone`}</small></button>`
        : `<p class="ec-line">${n === 1 ? 'Your one raid is out' : `All ${n} raids are out`}.${n < 4 ? ` Raid Gate level ${3 * n} lets one more go.` : ''}</p>`}
      ${expedRow()}
      <p class="ec-fine">${canSend ? `${n} raid ${n === 1 ? 'slot' : 'slots'}${n < 4 ? `, one more at Raid Gate level ${3 * n}` : ''}. ` : ''}<button class="ec-link" data-map>Guardian raids on the map</button></p></div>`;
  };
  // v47: the four-hour expedition of everyone who stays home, in the same sheet as the raids
  const expedRow = () => { const e = cx().exped(); if (!e.out && !e.bench) return '';
    const left = e.out ? e.out.ends - Date.now() : 0;
    return `<div class="rd-exp"><span class="ec-what"><b>Expedition</b><small>${e.out ? `${e.out.n} ${e.out.n === 1 ? 'hero' : 'heroes'}, ${left > 0 ? `back in <span data-rd-t="${e.out.ends}">${fmtClock(left)}</span>` : 'back with ore and gold'}` : `4 hours, ${e.bench} ${e.bench === 1 ? 'hero' : 'heroes'} outside your squad. They bring ore and gold.`}</small></span>${!e.out ? '<button class="btn sm" data-exp="go">Send</button>' : left <= 0 ? '<button class="btn sm primary" data-exp="take">Collect</button>' : ''}</div>`; };
  const { m, close } = sheet('rd-sheet', 'Send on a raid', body());
  const again = (f?: string) => { redraw(m, body(), f); bindAll(); };
  const timer = setInterval(() => {
    if (!m.isConnected) { clearInterval(timer); return; }
    let flip = false;
    m.querySelectorAll<HTMLElement>('[data-rd-t]').forEach(e => { const left = +e.dataset.rdT! - Date.now(); if (left <= 0) flip = true; else e.textContent = fmtClock(left); });
    if (flip) again();
  }, 1000);
  const bindAll = () => {
    m.querySelector('[data-town]')?.addEventListener('click', () => { close(); cx().go('home'); });
    m.querySelector<HTMLElement>('[data-exp]')?.addEventListener('click', e => { if ((e.currentTarget as HTMLElement).dataset.exp === 'go') { cx().exped().send(); pickH = pickH.filter(id => !cx().busy(id)); pickR = [...RIFTS].reverse().find(q => q.minPower <= powerOf())?.id ?? RIFTS[0].id; again(); } else { close(); cx().exped().take(); } });
    m.querySelector('[data-map]')?.addEventListener('click', () => { close(); cx().go('map'); });
    m.querySelectorAll<HTMLButtonElement>('[data-collect]').forEach(b => b.onclick = () => { const q = qraids().find(z => z.id === b.dataset.collect); if (q && waits(q)) { decide(q.id, () => { if (m.isConnected) again(); }); return; } const t = collectRaid(b.dataset.collect!); if (t) { cx().save(); sfx('loot'); cx().toast(t.text, 'epic', { gains: t.gains }); again(); cx().render(); } });
    m.querySelectorAll<HTMLButtonElement>('[data-rh]').forEach(b => b.onclick = () => {
      const id = b.dataset.rh!; sfx('tap');
      if (pickH.includes(id)) pickH = pickH.filter(x => x !== id);
      else { if (pickH.length >= 3) { const hero = (q: string) => S.heroes.find(h => h.id === q)!, out = [...pickH].sort((a, z) => cx().heroPower(hero(a)) - cx().heroPower(hero(z)))[0]; pickH = pickH.filter(x => x !== out); cx().toast(`${hero(out).name.split(',')[0]} stays home. A raid takes three.`); } pickH = [...pickH, id]; } again(`[data-rh="${id}"]`);
    });
    m.querySelectorAll<HTMLButtonElement>('[data-rr]').forEach(b => b.onclick = () => { const x = RIFTS.find(r => r.id === b.dataset.rr)!; if (powerOf() < x.minPower) { cx().toast(`${x.name} needs power ${x.minPower}. Add a hero.`, 'warn'); return; } pickR = x.id; sfx('tap'); again(`[data-rr="${x.id}"]`); });
    m.querySelectorAll<HTMLButtonElement>('[data-way]').forEach(b => b.onclick = () => { const want = b.dataset.way === 'sealed'; if (want && b.getAttribute('aria-disabled')) { cx().toast(wayWhy(pickR), 'warn'); return; } sealed = want; sfx('tap'); again(`[data-way="${b.dataset.way}"]`); });
    m.querySelector('[data-send]')?.addEventListener('click', () => {
      const r = sendRaid(pickR, pickH, sealed); if (!r) return; sealed = false;
      const x = RIFTS.find(q => q.id === r.rift)!; cx().toast(`${r.heroes.length === 1 ? 'Your hero is' : 'Your heroes are'} off to ${x.name}. Back in ${fmtLeft(r.ends - Date.now())}.`);
      pickH = free().slice(0, 3).map(h => h.id); pickR = [...RIFTS].reverse().find(q => q.minPower <= powerOf())?.id ?? RIFTS[0].id; again(); cx().render();
    });
  };
  bindAll();
}
