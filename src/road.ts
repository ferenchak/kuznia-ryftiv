// v53: decisions on the road, for both kinds of raid, and what comes back from them. Eight of the choices in data.ts leave
// a mark; two raids later or more the road brings it back, once. The marks live in S.tale (tale.ts).
import { img } from './cards';
import { CLASSES, ENCOUNTERS, type Choice, type Effect, type Encounter, type HeroClass } from './data';
import { note } from './chronicle';
import { allyOf, pickAlly, RIVALS, sealOf } from './rivals';
import { S, rnd, save } from './state';
import { addTrust, tale, type RivalId } from './tale';
import { track } from './analytics';

type After = { mark?: string; trust?: Partial<Record<RivalId, number>>; log?: string };
/** What a choice leaves behind: event, choice, and whether it went well. */
const LEAVES: Record<string, After> = {
  'squad:1': { trust: { salt: 1 } }, 'squad:2': {},
  'beast:0:fail': { mark: 'beast', log: 'A beast with a crystal spine got away from us, hurt.' },
  'stranger:0': { mark: 'scribe', trust: { lantern: 1 }, log: 'Gave water to a wounded man at a fire.' }, 'stranger:1': { mark: 'scribe', trust: { lantern: 1 }, log: 'Saved a stranger\'s leg.' },
  'stranger:2': { mark: 'crate', trust: { lantern: -1 }, log: 'Took a wounded man\'s crate and left him by his fire.' },
  'smithy:2': { mark: 'blade', log: 'Left a half-finished blade on a warm anvil.' },
  'wounded:0': { mark: 'squad', trust: { lantern: 1, bell: 1 }, log: 'Tended a fallen squad and walked on together.' }, 'wounded:1': { mark: 'squad', trust: { lantern: 2, bell: 1 }, log: 'Carried a fallen squad all the way out.' },
  'wounded:2': { mark: 'packs', trust: { bell: -2, lantern: -1 }, log: 'Took the packs of a fallen squad. Nobody saw. It is written here all the same.' },
  'r-crate:0': { trust: { lantern: 1 }, log: 'Paid the man for his crate.' }, 'r-crate:1': { log: 'Told the man at the fire who took his crate.' }, 'r-crate:2': { trust: { lantern: -1 }, log: 'Met the man with the crutch again, and walked on.' },
  'r-packs:0': { trust: { bell: 3 }, log: 'Gave the packs back, with what was in them.' }, 'r-packs:1': { trust: { bell: -1 }, log: 'Said that the packs were bought. She did not ask where.' },
  'r-squad:0': { trust: { bell: 1 } }, 'r-blade:0': { log: 'Somebody finished the blade that we left, and it came back to us.' }, 'r-beast:0': { log: 'The beast with the crystal spine will not trouble the road again.' }, 'r-beast:1': { log: 'Let the beast with the crystal spine go home.' }, 'r-scribe:1': { log: 'Our name is in the margin of the Book.' },
};
/** The road brings these back. They come only to a guild that carries the mark. */
export const RETURNS: (Encounter & { mark: string })[] = [
  { id: 'r-crate', mark: 'crate', art: 'enc-stranger', title: 'The same campfire', text: 'The man has a crutch now, and he knows your crest. He moves his pack behind him and says nothing.', choices: [
    { label: 'Pay him what the crate was worth', cost: 60, ok: {}, okText: 'He counts it, and gives you three coins back. "It was not that good a crate," he says.' },
    { label: 'Sit down and say that it was you', ok: { scroll: true }, okText: 'He is quiet for a long time. Then he moves the pack back. "The ore was not mine either," he says, and gives you what else was in it.' },
    { label: 'Walk on', ok: {}, okText: 'You hear the crutch for a while, on the stones. He is not following you. He is only going the same way.' } ] },
  { id: 'r-packs', mark: 'packs', art: 'enc-squad', title: 'Four at the crossing', text: 'You know the packs before you know the faces, because one of them is on your own back. The woman in front has a scar that was open when you last saw it.', choices: [
    { label: 'Take off the pack and hand it over', ok: { loot: -1, gold: 30 }, okText: '"There was a letter in it," she says. There still is. She reads it standing up, and pays you for the straps.' },
    { label: 'Say that you bought it', ok: { rare: 1 }, okText: '"From whom?" You say a name. She thanks you, and goes to look for a man who does not exist.' },
    { label: 'Hacker turns their lamp out, and you go', need: 'hacker', ok: { time: -0.1 }, okText: 'It is dark, and then you are not there. It is very neat work. Nobody talks on the way home.' } ] },
  { id: 'r-squad', mark: 'squad', art: 'enc-squad', title: 'Four lanterns, waiting', text: 'They have been waiting at the bend since morning. It is the squad you brought out of the dark. One of them has baked something, badly.', choices: [
    { label: 'Eat it, and go on together', ok: { ally: true, loot: 1 }, okText: 'It is mostly soot. You have two pieces each.' },
    { label: 'Tell them that you are even', ok: { rare: 2 }, okText: '"No," says the one with the bandage, and shows you a seam that they have been guarding for you.' } ] },
  { id: 'r-blade', mark: 'blade', art: 'enc-smithy', title: 'A loaf on the anvil', text: 'The blade is gone from the cold smithy. On the anvil lies a loaf, still warm, and your crest is scratched beside it.', choices: [
    { label: 'Look under the loaf', ok: { rare: 2, gold: 20 }, okText: 'Ore, wrapped in a clean cloth, and a note: "It needed one more heat. Thank you for not guessing."' },
    { label: 'Leave a loaf of your own next to it', ok: { scroll: true }, okText: 'When you come back this way the bread is gone, and there is a page from a smith\'s own notes in its place.' } ] },
  { id: 'r-beast', mark: 'beast', art: 'enc-beast', title: 'The one that got away', text: 'It limps now. The crystal on its spine has grown over your arrow, and it stands across the road as if it had been told that you were coming.', choices: [
    { label: 'Finish it', power: 60, ok: { rare: 3 }, okText: 'It does not run this time. You think about that on the way home.', fail: { wound: true }, failText: 'It has learned more from the last time than you have.' },
    { label: 'Lower your weapons', ok: { rare: 1 }, okText: 'It looks at each of you in turn. Then it shakes itself, like a dog, and a piece of crystal falls off. The arrow is still in it.' } ] },
  { id: 'r-scribe', mark: 'scribe', art: 'enc-stranger', title: 'The scribe is well', text: 'The man by the fire is well again, with ink on both hands and a Guild crate beside him. He has been hoping to meet you.', choices: [
    { label: 'Ask what he is writing', ok: { scroll: true }, okText: '"Recipes. This one was going to be first on the next page. You can be first instead."' },
    { label: 'Ask him to write down who helped him', ok: { gold: 40 }, okText: 'He already has. It is in the margin of the Book, very small, where nobody looks: your name, and "gave me water".' } ] },
];
export const eventOf = (id: string): Encounter | undefined => ENCOUNTERS.find(e => e.id === id) ?? RETURNS.find(e => e.id === id);

/** Which event a raid into this rift meets. A mark that is due comes first; else none of the last four. */
export function dealRoad(rift: string): string {
  const t = tale(), due = RETURNS.find(r => (t.marks[r.mark] ?? -1) >= 0 && t.roads - t.marks[r.mark] >= 2 && !t.met.includes(r.id));
  const old = String(S.flags.lastEv ?? '').split(','), pool = ENCOUNTERS.filter(e => (e.id !== 'bell' || ['bell', 'hollow', 'crack'].includes(rift)) && (e.id !== 'gears' || rift !== 'rust') && !t.met.includes(e.id) && !old.includes(e.id));
  const id = due?.id ?? pool[Math.floor(rnd() * pool.length)]?.id ?? 'squad'; t.met = [id, ...t.met].slice(0, 4); return id;
}
export const roadHome = () => { tale().roads++; };

const ODDS = (p: number, need: number) => (p >= need ? 1 : (p / need) * 0.6);
export interface Asked { eff: Effect; text: string; win: boolean; choice: Choice; ally?: number }
interface Dep { modal(html: string): HTMLElement; closeModal(m: HTMLElement): void; power: number; has(c: HeroClass): boolean; quick?: boolean; /** nobody waits behind the event: the end of the story goes to `after` */ straight?: boolean; /** the decision is made: settle and save */ done(a: Asked): void; /** the sheet has gone */ after(story?: string): void; sound(win: boolean): void }
/** What the effect means in plain words. A raid that is already home pays in ore for lost time. */
export function gainsOf(e: Effect, quick: boolean, ally?: number): string[] {
  const n = quick ? roadOre(e) : e.loot ?? 0;
  return [ally !== undefined ? `${allyOf(ally).guild} ${quick ? 'walked with you' : 'walk with you'}${quick ? '' : ', the haul is shared'}` : '', e.rare ? `+${e.rare} rare ore` : '', n ? `${n > 0 ? '+' : ''}${n} ore` : '', e.gold ? `+${e.gold} gold` : '', e.scroll ? 'Recipe scroll' : '',
    quick ? '' : e.time && e.time > 0 ? 'Slower raid' : e.time && e.time < 0 ? 'Shorter way' : '', e.wound ? (quick ? '' : 'Wounded') : ''].filter(Boolean);
}
/** Ore a quick raid gains or loses by a choice: time and wounds are counted in ore, because the squad is already home. */
export const roadOre = (e: Effect) => (e.loot ?? 0) + (e.ally ? 2 : 0) - (e.wound ? 1 : 0) - (e.time && e.time > 0 ? (e.time >= .3 ? 2 : 1) : 0) + (e.time && e.time < 0 ? 1 : 0);

/** What a choice brings when it works, as pictures with numbers: ore, rare ore, gold, a scroll. */
function winsOf(e: Effect, quick: boolean): string {
  const n = quick ? roadOre(e) : e.loot ?? 0, pic = (src: string, t: string, cls = '') => `<b class="rd-win ${cls}"><img src="/img/v44/${src}.webp?v=1" alt="" width="22" height="22">${t}</b>`;
  return `${e.rare ? pic('r-ore', `+${e.rare}`, 'rare') : ''}${n > 0 ? pic('r-ore', `+${n}`) : n < 0 ? pic('r-ore', `−${-n}`, 'less') : ''}${e.gold ? pic('r-gold', `+${e.gold}`) : ''}${e.scroll ? pic('r-book', '+1') : ''}`;
}

export function askRoad(ev: Encounter, d: Dep) {
  const m = d.modal(`<div class="panel encounter rd53">${img(ev.art, 'enc-art')}<div class="enc-body"><h2>${ev.title}</h2><p>${ev.text}</p>
    <div class="choices">${ev.choices.map((c, i) => {
      const noHero = c.need && !d.has(c.need), poor = !!c.cost && S.gold < c.cost, risk = c.power ? Math.round(ODDS(d.power, c.power) * 100) : 100, wins = winsOf(c.ok, !!d.quick), told = gainsOf(c.ok, !!d.quick).join(', ');
      const tag = c.need ? `<em style="--cc:${CLASSES[c.need].color}" class="need">${CLASSES[c.need].name}${noHero ? ', not in the squad' : ''}</em>` : c.power ? risk >= 100 ? '<em class="sure">Sure to work</em>' : `<em class="risk"><i style="--p:${risk}%"></i>${risk}%</em>` : c.cost ? poor ? `<em>${c.cost} gold, not enough</em>` : `<b class="rd-win less"><img src="/img/v44/r-gold.webp?v=1" alt="" width="22" height="22">−${c.cost}</b>` : '';
      return `<button class="choice" data-ch="${i}" ${noHero || poor ? 'disabled' : ''}><span>${c.label}</span><span class="rd-row" ${told ? `role="img" aria-label="${told}${risk < 100 ? `. ${risk}%` : c.cost ? `. Costs ${c.cost} gold` : ''}"` : ''}>${wins}${tag}</span></button>`; }).join('')}</div></div></div>`);
  let settled = false;
  const shut = () => { d.closeModal(m); d.after(); };
  /* v149: a raid that goes straight home tells the end of the story on the sheet of its haul: the gain is said once, with one button */
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape' && (settled || d.quick)) shut(); });
  if (d.quick) { const x = document.createElement('button'); x.className = 'btn ghost rd53-later'; x.textContent = 'Decide later'; x.onclick = shut; m.querySelector('.choices')!.append(x); }
  m.querySelectorAll<HTMLButtonElement>('[data-ch]').forEach(b => b.onclick = () => {
    if (settled) return; const i = +b.dataset.ch!, c = ev.choices[i], win = !c.power || rnd() < ODDS(d.power, c.power), eff = win ? c.ok : c.fail ?? {}, text = win ? c.okText : c.failText ?? ''; settled = true;
    if (c.cost) S.gold -= c.cost; const ally = eff.ally ? pickAlly(rnd) : undefined; if (ev.id === 'squad') S.flags.squad = true;
    // what stays behind: a mark, trust, a line in the chronicle
    const t = tale(), back = RETURNS.find(r => r.id === ev.id); if (back) t.marks[back.mark] = -1;
    const left = LEAVES[`${ev.id}:${i}${win ? '' : ':fail'}`]; if (left?.mark && t.marks[left.mark] === undefined) t.marks[left.mark] = t.roads; for (const [k, n] of Object.entries(left?.trust ?? {}) as [RivalId, number][]) addTrust(k, n);
    if (ally !== undefined) addTrust(allyOf(ally).id, 1); if (left?.log) note('road', undefined, { text: left.log });
    track('raid_event_choice', { event: ev.id, choice: i, win }); d.done({ eff, text, win, choice: c, ally }); save(); d.sound(win);
    if (d.straight && ally === undefined) { d.closeModal(m); d.after(text); return; }
    const gains = gainsOf(eff, !!d.quick, ally);
    m.querySelector('.enc-body')!.innerHTML = `<h2>${win ? ev.title : 'It went wrong'}</h2><p role="status">${text}</p>${ally !== undefined ? `<p class="rd53-ally">${sealOf(allyOf(ally).id, 40)}<span><b>${allyOf(ally).guild}</b>${RIVALS[allyOf(ally).id].lead} sent them.</span></p>` : ''}
      ${gains.length ? `<div class="gains">${gains.map((g, k) => `<span style="--i:${k}">${g}</span>`).join('')}</div>` : ''}<button class="btn primary big" data-go>Continue</button>`;
    const go = m.querySelector<HTMLElement>('[data-go]')!; go.onclick = shut; go.focus({ preventScroll: true });
  });
}
