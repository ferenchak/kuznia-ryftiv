// v54 (owner): the powers of a run are things you see, not percentages. Each belongs to one rarity; taking it again raises its
// level, and a level adds an orb, a bounce, a wider blast. This file is the list, the draw and the words; live54.ts does the work.
// Damage, health, crit, gold and experience are no longer cards: every level-up adds a little by itself (GROW54).
export type R54 = 0 | 1 | 2 | 3;
export interface Power { id: string; name: string; r: R54; hue: string; max: number; line(level: number): string; pair?: { with: string; /** v108: what the two are called together */ name: string; line: string }
  /** today's icon until /img/v54/pw/<id>.webp is painted: the cell in the old sheets, in the old card order */ pic: number }

const num = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], Num = (n: number) => { const w = num[n] ?? String(n); return w[0].toUpperCase() + w.slice(1); };
const by = (...s: string[]) => (l: number) => s[Math.max(0, Math.min(s.length, l) - 1)];
const P = (id: string, name: string, r: R54, hue: string, max: number, pic: number, line: (l: number) => string, pair?: Power['pair']): Power => ({ id, name, r, hue, max, pic, line, pair });

export const POWERS54: Power[] = [
  // ---------- Common ----------
  P('ring', 'Ember ring', 0, '#ff7a2c', 5, 17, l => `${Num(l + 1)} fire orbs circle you and burn what they touch.`, { with: 'frost', name: 'Scalding steam', line: 'With your Frost ring: scalding steam between the two.' }),
  P('ice', 'Ice bolts', 0, '#7fd4ff', 3, 16, by('Every third attack is ice and may freeze a foe.', 'Every second attack is ice and may freeze a foe.', 'Every attack is ice and may freeze a foe.'), { with: 'chain', name: 'Frozen lightning', line: 'With your lightning: it leaps on from frozen foes.' }),
  P('quick', 'Quicker hands', 0, '#ffd27a', 5, 1, by('You attack faster, and every blow leaves a trail.', 'Faster again. The trails grow longer.', 'Your hands blur. Blow follows blow.', 'Hardly a breath between two blows.', 'One long blow that never ends.')),
  P('rico', 'Ricochet', 0, '#ffb35a', 4, 27, l => `Each hit leaps on to ${num[l]} more ${l === 1 ? 'foe' : 'foes'} close by.`),
  P('bounce', 'Wall bounce', 0, '#3fe6ff', 3, 12, by('Shots fly through a foe and bounce off a wall once.', 'Shots fly through foes and bounce off two walls.', 'Shots fly through foes and bounce off three walls.')),
  P('back', 'Back shot', 0, '#c9b8ff', 3, 29, by('Each attack also sends a shot behind you.', 'Each attack sends two shots behind you.', 'Each attack sends three shots behind you.')),
  P('sides', 'Side shots', 0, '#ffd27a', 3, 28, by('Each attack also strikes left and right.', 'Two shots to each side with every attack.', 'Three shots to each side with every attack.')),
  P('venom', 'Venom', 0, '#7ad13a', 4, 20, by('Your hits poison a foe for three seconds.', 'Poisoned foes burst into a green cloud when they fall.', 'Stronger poison, and the green clouds spread wider.', 'Deadly poison, and clouds that fill half a hall.'), { with: 'steps', name: 'Green fire', line: 'With your Burning steps: poison catches fire and blows up.' }),
  P('orb', 'Guard orb', 0, '#4f9dff', 3, 13, by('A glass orb takes one hit for you, then grows back.', 'Two glass orbs take a hit each, then grow back.', 'Three glass orbs take a hit each, then grow back.')),
  P('leaf', 'Red leaf', 0, '#ff4f5e', 3, 8, by('Now and then a healing leaf falls near you.', 'Healing leaves fall more often and heal more.', 'A healing leaf falls every few seconds.')),
  P('magnet', 'Loot magnet', 0, '#ffc247', 2, 21, by('Loot flies to you, and each gem darts at a foe.', 'Loot comes from the whole hall, and gems hit harder.')),
  // ---------- Rare ----------
  P('frost', 'Frost ring', 1, '#9fe4ff', 3, 31, by('A ring of ice slows and cuts foes who come close.', 'A wider ring of ice with more splinters.', 'The ring of ice freezes the foes who cross it.'), { with: 'ring', name: 'Scalding steam', line: 'With your Ember ring: scalding steam between the two.' }),
  P('chain', 'Chain lightning', 1, '#8fc7ff', 4, 15, l => `Every ${l > 2 ? 'third' : 'fourth'} hit throws lightning into ${num[l + 1]} more foes.`, { with: 'ice', name: 'Frozen lightning', line: 'With your Ice bolts: lightning leaps on from frozen foes.' }),
  P('steps', 'Burning steps', 1, '#ff5a1e', 3, 14, by('Your steps leave fire that burns whoever crosses it.', 'The fire behind you burns wider and longer.', 'You leave a road of fire behind you.'), { with: 'venom', name: 'Green fire', line: 'With your Venom: poison catches fire and blows up.' }),
  P('pierce', 'Piercing', 1, '#ffe6b0', 3, 4, by('Your shots pass through one foe and hit the next.', 'Your shots pass through three foes.', 'Nothing stops your shots but stone.')),
  P('thunder', 'Thunder call', 1, '#dff4ff', 4, 19, l => `Every three seconds lightning strikes ${num[l]} ${l === 1 ? 'foe' : 'foes'}.`, { with: 'hammer', name: 'Storm hammer', line: 'With your Falling hammer: it brings lightning down.' }),
  P('sprite', 'Forge sprite', 1, '#3fe6ff', 3, 25, by('A small drone flies with you and shoots.', 'Two small drones fly with you and shoot.', 'Three small drones fly with you and shoot.')),
  P('mirror', 'Mirror ward', 1, '#b9f3ff', 3, 9, by('Now and then a ward throws foe shots back.', 'The ward comes back sooner and turns more shots.', 'The ward is almost always up.')),
  P('mines', 'Spike mines', 1, '#ff9a2c', 3, 10, by('You drop spiked mines that burst under foes.', 'More mines, and each bursts wider.', 'A mine field follows you through the hall.')),
  P('leech', 'Leech', 1, '#ff3f5f', 3, 26, l => `Red threads drain ${l === 1 ? 'a foe' : `${num[l]} foes`} near you and heal you.`, { with: 'blades', name: 'Red blades', line: 'With your Blade storm: each sword brings health back.' }),
  P('hammer', 'Falling hammer', 1, '#ffb347', 3, 0, by('A giant hammer falls on the toughest foe.', 'The hammer falls sooner and shakes a wider ring.', 'Two hammers fall, one after the other.'), { with: 'thunder', name: 'Storm hammer', line: 'With your Thunder call: lightning falls with the hammer.' }),
  // ---------- Mythic ----------
  P('split', 'One more shot', 2, '#fff0b8', 2, 2, by('Every attack sends one more shot or swings wider.', 'Every attack sends two more shots or swings wider.')),
  P('nova', 'Rift nova', 2, '#2fd8c8', 3, 18, by('Every five seconds a wave of light bursts from you.', 'Two waves burst from you, one behind the other.', 'Three great waves burst from you in a row.'), { with: 'slow', name: 'Still water', line: 'With your Slow time: waves come faster while it lasts.' }),
  P('stars', 'Falling stars', 2, '#b48cff', 3, 24, l => `Every few seconds ${num[l + 2]} stars fall on your foes.`, { with: 'hole', name: 'Falling sky', line: 'With your Black star: the stars fall right into it.' }),
  P('hole', 'Black star', 2, '#8a5cff', 3, 22, by('A black star drags foes together, then bursts.', 'A larger black star that drags from further away.', 'Half the hall falls into your black star.'), { with: 'stars', name: 'Falling sky', line: 'With your Falling stars: they fall right into it.' }),
  P('blades', 'Blade storm', 2, '#cfe3f7', 3, 3, l => `${Num(4 + 2 * l)} swords fly out from you and come back.`, { with: 'leech', name: 'Red blades', line: 'With your Leech: each sword brings health back.' }),
  P('slow', 'Slow time', 2, '#5fd0c0', 3, 7, by('When you are hurt, foes and their shots slow down.', 'When you are hurt, time slows for longer.', 'When you are hurt, the hall almost stands still.'), { with: 'nova', name: 'Still water', line: 'With your Rift nova: waves come faster while it lasts.' }),
  P('life', 'Second life', 2, '#ffe2a0', 1, 11, () => 'When you fall, you rise once and fight on.'),
  P('wolf', 'Spirit wolf', 2, '#7fe6ff', 3, 6, l => `${l === 1 ? 'A wolf of light hunts' : `${Num(l)} wolves of light hunt`} beside you.`),
  // ---------- Legendary ----------
  P('crown', 'Crown of storms', 3, '#7fb4ff', 2, 30, by('Four storm orbs joined by lightning circle above you.', 'Six storm orbs in a wider crown of lightning.')),
  P('winter', 'Heart of winter', 3, '#c8f2ff', 2, 23, by('Your hits freeze, and frozen foes burst into shards.', 'The shards freeze whoever they strike.')),
  P('phoenix', 'Phoenix', 3, '#ff8a24', 2, 5, by('When you fall, you rise once in a burst of fire.', 'You can rise from the fire once more.')),
  P('double', 'Your double', 3, '#9a7cff', 2, 11, by('A shadow stands beside you and repeats your attacks.', 'Two shadows beside you repeat your attacks.')),
  P('wyrm', 'Wyrm of fire', 3, '#ff6a1e', 2, 14, by('A dragon of fire sweeps the hall every few seconds.', 'Two dragons of fire cross the hall together.')),
];
export const BY54: Record<string, Power> = Object.fromEntries(POWERS54.map(p => [p.id, p]));

/** Odds of a card's rarity, as before v54. */
export const RAR54 = [{ n: 'Common', w: 60 }, { n: 'Rare', w: 28 }, { n: 'Mythic', w: 10 }, { n: 'Legendary', w: 2 }];
export const rollRarity = (rnd: () => number, min = 0): R54 => { let tot = 0; for (let i = min; i < 4; i++) tot += RAR54[i].w; let x = rnd() * tot, r = min; for (; r < 3; r++) { if (x < RAR54[r].w) break; x -= RAR54[r].w; } return r as R54; };
/** A power for one card: the rarity is rolled first, then a power of it. One you carry, or the other half of a pair, comes up twice as often.
 *  When a rarity has nothing left to give, the one below it does, then the one above; below `min` only when nothing finer is left. */
export function pickPower(rnd: () => number, lv: Record<string, number>, skip: Power[], r: R54, min = 0): Power | null {
  const order = [r, r - 1, r - 2, r - 3, r + 1, r + 2, r + 3];
  for (const q of [...order.filter(q => q >= min), ...order.filter(q => q < min)]) {
    if (q < 0 || q > 3) continue; const pool = POWERS54.filter(p => p.r === q && (lv[p.id] ?? 0) < p.max && !skip.includes(p)); if (!pool.length) continue;
    const w = (p: Power) => lv[p.id] || (p.pair && lv[p.pair.with]) ? 2 : 1; let x = rnd() * pool.reduce((a, p) => a + w(p), 0); for (const p of pool) { x -= w(p); if (x < 0) return p; } return pool[0];
  }
  return null;
}
/** The first offer of a run always holds one that suits the hero's trade. */
export const FIRST54: Record<string, string> = { smith: 'ring', warden: 'orb', hunter: 'rico', scout: 'quick', medic: 'venom', hacker: 'ice', oracle: 'sides' };
/** What every level-up adds by itself: shares of damage and health. */
export const GROW54 = { dmg: 0.02, hp: 0.02 };
/** Card ids from before v54 (a test link, an old record of picks) and what they are now. Those that were only a number have no card any more. */
export const OLD54: Record<string, string> = { spark: 'chain', shards: 'ring', ember: 'steps', rime: 'frost', glance: 'rico', flank: 'sides', rear: 'back', cinder: 'ring', wind: 'life', regen: 'leaf', thorns: 'mirror' };
export const id54 = (id: string) => BY54[id] ? id : OLD54[id];
/** ?debug3d&powers=ring,frost:3 : what a test run starts with. */
export function powersFromUrl(q: string): [string, number][] {
  return (new URLSearchParams(q).get('powers') ?? '').split(',').map(s => s.trim().split(':')).flatMap(([a, n]) => { const id = id54(a); return id ? [[id, Math.max(1, Math.min(BY54[id].max, Math.round(+n) || 1))] as [string, number]] : []; });
}
if (import.meta.env?.DEV) for (const p of POWERS54) for (let l = 1; l <= p.max; l++) if (p.line(l).length > 60 || (p.pair && (p.pair.line.length > 60 || BY54[p.pair.with]?.pair?.with !== p.id)) || p.name.split(' ').length > 3) console.error('powers54', p.id, l, p.line(l).length);
