// v53: blades for hire. The Market sells no heroes any more: every hero with a number comes out of a Hero chest and there are ten
// thousand of them. What it offers are hands for a day: three a day, up to Rare, for gold. They run and raid like anyone, and
// nothing else: no number, no training, no road to another rarity, no post, no Pyre. They leave after their day, or when they are
// back from the raid they are on. Heroes bought here before v53 stay for good, with everything they have.
import { GUILD_NAMES, priceFactor } from './rivals';
import { G, type CHero, type COffer } from './ctx';
import { S, save, uidGen } from './state';
import { CLASSES, HEROES, POWERS, shortName, TIER, TIER_COLOR, type Tier } from './data';
import { REST } from './legends';
import { fmtLeft } from './econ';
import { closeBtn, esc, sheet } from './grid';
import { limg } from './grid';
import { sfx } from './sound';
import { track } from './analytics';
import { note } from './chronicle';

export const HIRE_DAY = 864e5, HIRES = 3;
const GUILDS = GUILD_NAMES.slice(0, 6);
/** Today's three: different people, about half as trained as your leader, for a quarter of what such a hero would be worth. */
export function hires(): COffer[] {
  const day = G.dayKey(), r = G.seeded('hire-' + day), gl = Math.min(20, G.level()), lead = G.riftHero()?.lvl ?? 1;
  const deck = REST.map(d => ({ d, k: r() })).sort((a, b) => a.k - b.k).map(x => x.d);
  return Array.from({ length: HIRES }, (_, i) => {
    const d = deck[i], x = r(), t = (x < .6 - .02 * gl ? 0 : x < .9 - .015 * gl ? 1 : 2) as Tier, lvl = Math.max(1, Math.round(lead * (.35 + r() * .3)));
    const hero: CHero = { id: `h${i}-${day}`, src: 'market', hid: d.id, cls: d.cls, name: d.name, rarity: t, base: 10 + t * 6 + d.rarity * 2 + Math.floor(r() * 4), lvl, lvl0: lvl };
    const guild = GUILDS[Math.floor(r() * GUILDS.length)];
    return { id: hero.id, hero, guild, price: Math.max(15, Math.round(G.heroValue(hero) * (.26 + r() * .1) * priceFactor(guild))) }; // a guild that trusts you asks less
  }).filter(o => !(S.bought ?? []).includes(o.id));
}
/** What the lender thinks of you, and what that did to the price. */
export function hireWhy(guild: string) {
  const f = priceFactor(guild), p = Math.round(Math.abs(1 - f) * 100); if (!p) return `${guild} asks its usual price. Answer their letters well and it falls.`;
  return f < 1 ? `${guild} trusts you and asks ${p}% less.` : `${guild} is cold to you and asks ${p}% more.`;
}
export function hire(id: string) {
  const o = hires().find(x => x.id === id); if (!o || S.gold < o.price) return false;
  S.gold -= o.price; (S.bought ??= []).push(id); S.heroes.push({ ...o.hero, id: uidGen(), since: Date.now(), hire: Date.now() + HIRE_DAY } as typeof S.heroes[number]);
  (S.trades ??= []).unshift({ at: Date.now(), text: `Hired ${shortName(o.hero.name)} from ${o.guild} for a day, ${o.price} gold.` });
  note('hired', { name: o.hero.name }, { guild: o.guild }); track('hero_hired', { tier: o.hero.rarity, gold: o.price }); save(); return true;
}
/** Sends home whoever's day is over. Someone out on a raid or in a run stays until they are back. */
export function dayOver(busy: (id: string) => boolean, now = Date.now()) {
  const out = S.heroes.filter(h => h.hire && h.hire <= now && !busy(h.id)); if (!out.length) return [];
  const ids = new Set(out.map(h => h.id)); S.heroes = S.heroes.filter(h => !ids.has(h.id)); save(); return out;
}
export const hireLeft = (h: { hire?: number }) => { const ms = (h.hire ?? 0) - Date.now(); return ms > 0 ? `Yours for ${fmtLeft(ms)} more` : 'Leaves when back home'; };
/** A hired blade's own card: who it is, how long it stays, and the way into the Rift. */
export function hireSheet(id: string) {
  const at = () => S.heroes.find(x => x.id === id) as CHero | undefined; if (!at()) return;
  sheet('lst', () => {
    const h = at(); if (!h) return `${closeBtn()}<p class="g16-empty">The day is over and the blade went home. Your gear stayed.</p>`; const sp = POWERS[h.hid ?? ''], away = G.onExped(h.id);
    return `${closeBtn()}<div class="sh16-art k-hero" style="--tc:${TIER_COLOR[h.rarity]}"><span class="g16-bd bg59 t${h.rarity}" aria-hidden="true"></span>${limg(G.heroCut(h, false), 'g16-hero', '')}</div>
      <div class="sh16-body"><h2>${esc(shortName(h.name))}</h2><p class="sh16-facts"><span>For hire</span><span class="r" style="--tc:${TIER_COLOR[h.rarity]}">${TIER[h.rarity]}</span><span>${CLASSES[h.cls].name}</span><span>Power <b>${G.heroPower(h)}</b></span></p>
      <p class="sh16-line"><b>${hireLeft(h)}.</b> A hired blade fights and raids for you. It has no number, cannot be trained or raised, and takes nothing along when it goes.</p>
      ${sp ? `<p class="sh16-line"><b>${sp.name}.</b> ${sp.text}</p>` : ''}<p class="sh16-line">${esc(HEROES.find(d => d.id === h.hid)?.line ?? '')}</p></div>
      <div class="sh16-act"><button class="btn" data-act="hgear" ${away ? 'disabled' : ''}>Gear</button><button class="btn primary big" data-act="hrun" ${away ? 'disabled' : ''}>${away ? 'Away now' : 'Take into the Rift'}</button></div>`;
  }, m => {
    const shut = (f: () => void) => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); setTimeout(f, 240); };
    m.querySelector<HTMLButtonElement>('[data-act="hrun"]')?.addEventListener('click', () => { sfx('tap'); shut(() => G.runHero(id)); });
    m.querySelector<HTMLButtonElement>('[data-act="hgear"]')?.addEventListener('click', () => { S.flags.gearHero = id; void import('./heroes-grid').then(x => { x.openGear(); shut(() => { G.go('squad'); G.render(); }); }); });
  });
}

// Heroes that were on sale when the Market stopped selling heroes come home. A pasted save may hold any hire date.
if (S.listings?.some(l => l.kind === 'hero')) S.listings = S.listings.filter(l => l.kind !== 'hero');
for (const h of S.heroes) if (h.hire !== undefined && !(Number.isFinite(h.hire) && h.hire > 0)) h.hire = 1; else if (h.hire && h.hire > Date.now() + HIRE_DAY) h.hire = Date.now() + HIRE_DAY;
