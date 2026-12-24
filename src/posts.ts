// v53: seven posts. Each of seven buildings has one keeper of its trade; a kept building works above its level, more with time.
// Any rarity keeps a post equally well, so the heroes who never lead have a place of their own, and a Common who has stood
// thirty days at the Shrine is worth more there than a Mythic who came today. A keeper does not run, raid or go on expeditions.
import './v53-gamedev.css';
import { BUILDINGS, CLASSES, shortName, TIER, TIER_COLOR, type BId, type HeroClass } from './data';
import { S, save, type Hero } from './state';
import { cx, effectLine, sheet } from './econ';
import { faceImg } from './avatars';
import { sfx } from './sound';
import { track } from './analytics';
import { note } from './chronicle';

export const POSTS: Partial<Record<BId, HeroClass>> = { furnace: 'smith', tower: 'hacker', gate: 'hunter', sluice: 'oracle', armory: 'warden', shrine: 'medic', beacon: 'scout' };
/** what the keeper does there, said on the sheet */
const DOES: Partial<Record<BId, string>> = { furnace: 'minds the fire', tower: 'listens on the slates', gate: 'reads the tracks', sluice: 'hears which silt sings', armory: 'keeps the edges keen', shrine: 'tends the spirits', beacon: 'watches the far light' };
const DAY = 864e5, STEPS = [0, 7, 30];
const posts = () => (S.posts ??= {});
export const postDays = (id: BId, now = Date.now()) => { const p = posts()[id]; return p ? Math.max(0, Math.floor((now - p.at) / DAY)) : 0; };
/** Levels the keeper adds: one at once, two after 7 days, three after 30. */
export const postAdds = (id: BId, now = Date.now()) => keeperOf(id) ? STEPS.filter(d => postDays(id, now) >= d).length : 0;
export const keeperOf = (id: BId): Hero | undefined => { const p = posts()[id]; return p && S.heroes.find(h => h.id === p.h); };
export const postOf = (heroId: string): BId | undefined => (Object.keys(posts()) as BId[]).find(b => posts()[b]!.h === heroId);
export const postHolders = () => Object.values(posts()).map(p => p!.h);
const bl = (id: BId) => S.bld?.[id] ?? 0;
/** The level a building works at. Costs, gates and its look go by the level it was built to. */
export const works = (id: BId) => { const l = bl(id); return l ? l + postAdds(id) : 0; };
const nameOf = (id: BId) => BUILDINGS.find(b => b.id === id)!.name;
/** "Keeps the Shrine", for a hero's tile and card. */
export const postLine = (heroId: string) => { const b = postOf(heroId); return b ? `Keeps the ${nameOf(b)}` : ''; };

/** Before a keeper comes or goes: what the building gathered so far is handed over at the old pace. */
let settle: (id: BId) => void = () => {}, spare: (id: string) => boolean = () => true;
export const postsInit = (x: { settle(id: BId): void; /** false when this hero is the last one who can go into the Rift */ spare(id: string): boolean }) => { settle = x.settle; spare = x.spare; };
export function setPost(id: BId, h?: Hero) {
  if (h && (h.cls !== POSTS[id] || h.hire || cx().busy(h.id) || !spare(h.id))) return false;
  settle(id); delete posts()[id]; if (h) { posts()[id] = { h: h.id, at: Date.now() }; note('post', { name: h.name, born: h.born }, { building: nameOf(id) }); }
  track('post_set', { building: id, tier: h?.rarity ?? -1 }); save(); return true;
}

const plus = (n: number) => `${n} ${n === 1 ? 'level' : 'levels'}`;
/** The row on a building's sheet. */
export function postRow(id: BId) {
  const cls = POSTS[id]; if (!cls || !bl(id)) return ''; const h = keeperOf(id), d = postDays(id), add = postAdds(id), next = STEPS.find(x => x > d), trade = CLASSES[cls].name.toLowerCase();
  return `<button class="post53 ${h ? 'on' : ''}" data-post="${id}">${h ? `<i>${faceImg(h)}</i><span><b>${shortName(h.name)} ${DOES[id]}</b><small>Works as level ${bl(id) + add}: ${effectLine(id, bl(id) + add, null)}</small><small>${d ? `${d} ${d === 1 ? 'day' : 'days'} on post` : 'Came today'}${next ? `, one level more ${next - d === 1 ? 'tomorrow' : `in ${next - d} days`}` : ''}</small></span><em>Change</em>`
    : `<i class="none" aria-hidden="true"></i><span><b>No keeper</b><small>${/^[aeiou]/.test(trade) ? 'An' : 'A'} ${trade} of any rarity lifts it by a level, by three after 30 days.</small></span><em>Choose</em>`}</button>`;
}
/** On a hero's card: the post they keep, or an empty one of their trade. Every hero has work, whatever the rarity. */
export function postCard(h: Pick<Hero, 'id' | 'cls' | 'hire' | 'name'>) {
  if (h.hire) return ''; const at = postOf(h.id), id = at ?? (Object.keys(POSTS) as BId[]).find(b => POSTS[b] === h.cls && bl(b) && !keeperOf(b)); if (!id) return ''; const d = postDays(id);
  return `<button class="post53 ${at ? 'on' : ''}" data-post-of="${id}"><span><b>${at ? `Keeps the ${nameOf(id)}` : `The ${nameOf(id)} has no keeper`}</b><small>${at ? `${d ? `${d} ${d === 1 ? 'day' : 'days'} on post` : 'Came today'}, it works as level ${works(id)}` : `${shortName(h.name)} could keep it: a level more at once, three after 30 days`}</small></span><em>${at ? 'Change' : 'See'}</em></button>`;
}
export function openPost(id: BId, done: () => void) {
  const cls = POSTS[id]!, now = keeperOf(id), trade = CLASSES[cls].name.toLowerCase(), all = S.heroes.filter(h => h.cls === cls && !h.hire && h !== now).sort((a, b) => cx().heroPower(a) - cx().heroPower(b));
  const why = (h: Hero) => { const p = postOf(h.id); return p ? `Keeps the ${nameOf(p)}` : cx().busy(h.id) ? 'Away now' : !spare(h.id) ? 'The only one left for the Rift' : ''; };
  const row = (h: Hero, on = false) => { const w = on ? '' : why(h); return `<li><button data-keep="${on ? '' : h.id}" ${w ? 'disabled' : ''} class="${on ? 'on' : ''}" style="--tc:${TIER_COLOR[h.rarity]}"><i>${faceImg(h)}</i><span><b>${shortName(h.name)}</b><small>${TIER[h.rarity]}, power ${cx().heroPower(h)}</small>${w ? `<small>${w}</small>` : on ? `<small>${postDays(id) ? `${postDays(id)} ${postDays(id) === 1 ? 'day' : 'days'} on post` : 'Came today'}</small>` : ''}</span><em>${on ? 'Call back' : w ? '' : 'Send'}</em></button></li>`; };
  const { m, close } = sheet('post53-s', `Keeper of the ${nameOf(id)}`, `<div class="ec-body"><p class="ec-line">The building works ${plus(1)} above its own at once, ${plus(2)} after 7 days, ${plus(3)} after 30. Rarity makes no difference. A keeper stays home: no runs, raids or expeditions.</p>
    ${now || all.length ? `<ul class="post53-l">${now ? row(now, true) : ''}${all.map(h => row(h)).join('')}</ul>` : `<p class="ec-line">No ${trade} in the guild yet. One may answer the next Hero chest.</p>`}</div>`);
  m.querySelectorAll<HTMLButtonElement>('[data-keep]').forEach(b => b.onclick = () => {
    const h = all.find(x => x.id === b.dataset.keep), e = b.querySelector('em')!;
    if (now && postDays(id) && !b.dataset.sure) { b.dataset.sure = '1'; e.textContent = 'Tap again'; const sm = b.querySelector('small')!; sm.textContent = `${shortName(now.name)}'s ${postDays(id)} ${postDays(id) === 1 ? 'day' : 'days'} on post end`; return; }
    if (!setPost(id, h)) return; sfx('good'); close(); cx().toast(h ? `${shortName(h.name)} keeps the ${nameOf(id)}. It works as level ${works(id)}.` : `${shortName(now!.name)} is free again.`); cx().render(); setTimeout(done, 260);
  });
}

// A pasted save may hold anything here.
if (S.posts) { const seen = new Set<string>(); for (const k of Object.keys(S.posts) as BId[]) { const p = S.posts[k], h = p && S.heroes.find(x => x.id === p.h); if (!h || h.cls !== POSTS[k] || h.hire || seen.has(h.id) || !Number.isFinite(p.at)) delete S.posts[k]; else { seen.add(h.id); p.at = Math.min(p.at, Date.now()); } } }
