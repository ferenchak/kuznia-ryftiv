// v42 (owner): what a hero's rarity is for. Every hero has six skills; the first two are there from the start and each
// rarity opens one more. This file is only the list and the words, so the hero card and the run read the same thing:
//   Common     the superpower (data.ts POWERS) and the hero's own trait (its `passive`)
//   Uncommon   a skill that works by itself (ARTS)
//   Rare       the superpower learns something new (MASTERY, by kind)
//   Mythic     a second skill that works by itself
//   Legendary  Awakening: a stretch of strength after every superpower
// The numbers below are used by arts.ts (the run) as they stand.
import { HEROES, POWERS, type HeroClass, type PKind, type Power, type Tier } from './data';

export type ArtId = 'fire' | 'swords' | 'blood' | 'frost' | 'storm' | 'heat' | 'ward' | 'stone' | 'light' | 'star' | 'echo' | 'seal';
export interface Art { name: string; text: string; /** its picture: /img/v42/<pic>.webp, taken from the skill's own light (art-src/skills42) */ pic: string; col: string; /** seconds between, 0 = always there */ every: number; /** share of the hero's attack */ dmg: number; r: number }
export const ARTS: Record<ArtId, Art> = {
  fire: { name: 'Ring of fire', text: 'Every 7\u00a0s a ring of fire bursts outwards: 140% damage, and foes keep burning.', pic: 'sk-fire', col: '#ff6a22', every: 7, dmg: 1.4, r: 190 },
  swords: { name: 'Circling swords', text: 'Three swords circle the hero and cut what they touch for 45%.', pic: 'sk-swords', col: '#7fd4ff', every: 0, dmg: 0.45, r: 104 },
  blood: { name: 'Blood aura', text: 'Foes close by lose 30% a second. It heals the hero, up to 1.6% of full health a second.', pic: 'sk-blood', col: '#a80f22', every: 0, dmg: 0.3, r: 150 },
  frost: { name: 'Frost ring', text: 'Every 8\u00a0s ice bursts outwards: 100% damage and foes slow for 3\u00a0s.', pic: 'sk-frost', col: '#8fdcff', every: 8, dmg: 1, r: 200 },
  storm: { name: 'Storm crown', text: 'Every 3\u00a0s lightning strikes the two nearest foes for 110%.', pic: 'sk-storm', col: '#6fc6ff', every: 3, dmg: 1.1, r: 420 },
  heat: { name: 'Battle heat', text: 'After 12 hits: 30% more damage and attack speed for 5\u00a0s.', pic: 'sk-heat', col: '#ffb52e', every: 0, dmg: 0.3, r: 70 },
  ward: { name: 'Rune ward', text: 'A shield stops one hit, then gathers again in 9\u00a0s.', pic: 'sk-ward', col: '#48e0ff', every: 9, dmg: 0, r: 60 },
  stone: { name: 'Stone answer', text: 'When the hero is hit, spikes burst up around them for 160%, at most once in 1.6\u00a0s.', pic: 'sk-stone', col: '#c98cff', every: 1.6, dmg: 1.6, r: 150 },
  light: { name: 'Healing light', text: 'Every 10\u00a0s a pillar of light heals 6% of full health.', pic: 'sk-light', col: '#6ff0a0', every: 10, dmg: 0, r: 70 },
  star: { name: 'Falling star', text: 'Every 8\u00a0s a star falls on the toughest foe in sight for 260%.', pic: 'sk-star', col: '#ffd45e', every: 8, dmg: 2.6, r: 110 },
  echo: { name: 'Blade echo', text: 'Every fifth attack sends a blade of light down the line for 150%.', pic: 'sk-echo', col: '#ffc247', every: 0, dmg: 1.5, r: 0 },
  seal: { name: 'Rune seal', text: 'Every 9\u00a0s a seal opens under the nearest foes: 70% a second for 3\u00a0s.', pic: 'sk-seal', col: '#a066ff', every: 9, dmg: 0.7, r: 130 },
};
export const HEAT_HITS = 12, HEAT_T = 5, ECHO_N = 5, BLOOD_HEAL = 0.2;
export const AWAKE = { t: 7, dmg: 0.35, aspd: 0.25 };

/** What the superpower learns at Rare. */
export const MASTERY: Record<PKind, { name: string; text: string }> = {
  burst: { name: 'Second wave', text: 'The superpower strikes twice: a second wave at 60%.' },
  cone: { name: 'Side throws', text: 'Two more fly to the sides at 60%.' },
  fan: { name: 'Fuller fan', text: 'The superpower throws half as many again.' },
  zone: { name: 'Wide ground', text: 'The superpower reaches 25% wider and lasts 50% longer.' },
  summon: { name: 'One more friend', text: 'The superpower calls one more helper.' },
  shield: { name: 'Bursting shield', text: 'When the shield ends it bursts for 250% around the hero.' },
  control: { name: 'Bitter grip', text: 'Every foe the superpower holds also takes 120%.' },
  dash: { name: 'Longer trail', text: 'The dash leaves two more marks.' },
  heal: { name: 'Guarding hands', text: 'The superpower also stops the next 2 hits.' },
  buff: { name: 'Slow burn', text: 'The superpower lasts 4\u00a0s longer and heals 15%.' },
};

/** Each hero's own two: the Uncommon skill, then the Mythic one. */
const OWN: Record<string, [ArtId, ArtId]> = {
  bor: ['heat', 'fire'], hnat: ['fire', 'star'], ostap: ['echo', 'fire'], yevka: ['fire', 'heat'], stepan: ['stone', 'heat'], mykyta: ['stone', 'seal'],
  lira: ['storm', 'echo'], mia: ['ward', 'storm'], vira: ['seal', 'storm'], myron: ['storm', 'ward'], lesya: ['seal', 'ward'],
  wren: ['echo', 'swords'], danka: ['heat', 'blood'], vixen: ['blood', 'echo'], yarko: ['stone', 'echo'], bila: ['frost', 'echo'], vovk: ['blood', 'frost'],
  eos: ['light', 'star'], nyx: ['swords', 'blood'], alder: ['light', 'stone'], taras: ['frost', 'star'], zoryana: ['star', 'seal'], svit: ['fire', 'light'], orysia: ['seal', 'blood'],
  tor: ['ward', 'swords'], bohdan: ['stone', 'ward'], kael: ['swords', 'fire'], halyna: ['ward', 'stone'], iryna: ['swords', 'frost'],
  olena: ['light', 'ward'], ruzha: ['light', 'heat'], marta: ['light', 'storm'], zina: ['blood', 'seal'], fedir: ['ward', 'light'], lada: ['seal', 'light'],
  pylyp: ['echo', 'storm'], kit: ['fire', 'swords'], ivo: ['swords', 'storm'], oles: ['blood', 'swords'], sava: ['star', 'echo'],
};
const BY_CLASS: Record<HeroClass, [ArtId, ArtId]> = { smith: ['heat', 'fire'], hacker: ['storm', 'echo'], hunter: ['echo', 'swords'], oracle: ['light', 'star'], warden: ['ward', 'swords'], medic: ['light', 'ward'], scout: ['echo', 'storm'] };
export const ownArts = (h: { hid?: string; cls: HeroClass }) => (h.hid && OWN[h.hid]) || BY_CLASS[h.cls];
/** The skills that work by themselves for a hero of this rarity. */
export const artsOf = (h: { hid?: string; cls: HeroClass; rarity: number }): ArtId[] => { const [a, b] = ownArts(h); return h.rarity >= 3 ? [a, b] : h.rarity >= 1 ? [a] : []; };

/** Power that comes with the rarity itself, on top of what its levels add. */
export const TIER_POW = [0, 6, 14, 26, 42];
/** The superpower grows with rarity too: this much harder, and a second sooner, with each step. */
export const SUPER_STEP = 0.15;

export interface Skill { at: Tier; name: string; text: string; pic: string; kind: 'super' | 'trait' | 'art' | 'mastery' | 'awake' }
export function skillsOf(h: { hid?: string; cls: HeroClass }, sp: Power, superPic: string): Skill[] {
  const [a, b] = ownArts(h), m = MASTERY[sp.kind];
  return [
    { at: 0, name: sp.name, text: sp.text, pic: superPic, kind: 'super' },
    { at: 0, name: 'Own trait', text: `${sp.passive}.`, pic: '', kind: 'trait' },
    { at: 1, name: ARTS[a].name, text: ARTS[a].text, pic: ARTS[a].pic, kind: 'art' },
    { at: 2, name: m.name, text: m.text, pic: superPic, kind: 'mastery' },
    { at: 3, name: ARTS[b].name, text: ARTS[b].text, pic: ARTS[b].pic, kind: 'art' },
    { at: 4, name: 'Awakening', text: `For ${AWAKE.t}\u00a0s after the superpower: ${AWAKE.dmg * 100}% more damage, ${AWAKE.aspd * 100}% faster attacks, and both skills work twice as fast.`, pic: 'sk-awake', kind: 'awake' },
  ];
}
export const SKILLS = 6;
export const openSkills = (rarity: number) => 2 + Math.max(0, Math.min(4, rarity));

/** v53: raising a hero's rarity asks for what it did itself, halls cleared and days it went into the Rift, and gold and dust. No other
 *  hero is used up for it: the Pyre is the one place where a hero ends. The pace is tried out in art-src/balance/sim.mjs. */
export const RAISE_COST = [{ gold: 150, dust: 30, halls: 60, days: 2 }, { gold: 500, dust: 120, halls: 500, days: 8 }, { gold: 1500, dust: 400, halls: 1500, days: 18 }, { gold: 4000, dust: 1200, halls: 3500, days: 36 }];
/** Base power a step adds (chest heroes start 6 higher with each rarity, so a raised one ends level with them). */
export const RAISE_BASE = 6;

if (import.meta.env.DEV) for (const h of HEROES) { const o = OWN[h.id]; if (!o || o[0] === o[1] || !POWERS[h.id]) console.error('skills.ts: check', h.id); }
