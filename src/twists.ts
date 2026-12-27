// v37: today's twist. Each day the Rift behaves a little differently, the same way for everyone, so a familiar floor asks
// for another choice of hero or powers. rift.ts applies the numbers, main.ts shows the day and pays the dust.
export interface Twist { id: string; name: string; text: string; tip: string; /** multipliers, 1 when left out */ foeSpd?: number; foeHp?: number; hitAll?: number; cd?: number; gold?: number; ore?: number; xp?: number; heal?: number; dust?: number;
  /** v73, the season's halls (halls73.ts): a law of its own instead of the day's; every room of one kind, or all kinds in turn; how many more foes; an elite in every room; a star's law */
  own?: boolean; rooms?: 'pillars' | 'bridge' | 'spikes' | 'dark' | 'ambush' | 'crystal' | 'mix'; crowd?: number; elites?: boolean; star?: 'ember' | 'salt' | 'verge' | 'first' }
export const TWISTS: Twist[] = [
  { id: 'quick', name: 'Quick blood', text: 'Foes run 15% faster. Rooms pay 40% more gold.', tip: 'Take a hero with reach, or one who slows a crowd.', foeSpd: 1.15, gold: 1.4 },
  { id: 'thin', name: 'Thin veil', text: 'Your superpower comes back 30% faster.', tip: 'A good day for a hero whose power hits hard.', cd: 0.7 },
  { id: 'ore', name: 'Ore tide', text: 'Foes and crystals drop ore twice as often.', tip: 'Break every crystal you pass.', ore: 2 },
  { id: 'glass', name: 'Glass hour', text: 'You and your foes hit 30% harder.', tip: 'Keep moving. Close calls bring your superpower back sooner.', hitAll: 1.3 },
  { id: 'fire', name: 'Kind fire', text: 'Foes leave healing four times as often.', tip: 'Try the floor you did not dare yesterday.', heal: 4 },
  { id: 'heavy', name: 'Heavy air', text: 'Foes have 25% more health and leave 50% more experience.', tip: 'Powers come faster, so choose the ones that grow.', foeHp: 1.25, xp: 1.5 },
  { id: 'dust', name: 'Falling dust', text: 'Runs bring back double dust.', tip: 'Dust pays for levels and upgrades.', dust: 2 },
];
/** The day a key like 2026-12-22 stands for, `ahead` days later. */
export function twistOf(dayKey: string, ahead = 0): Twist {
  const [y, m, d] = dayKey.split('-').map(Number), n = Math.floor(Date.UTC(y, m - 1, d) / 864e5) + ahead;
  return TWISTS[((n % TWISTS.length) + TWISTS.length) % TWISTS.length];
}
/** v108: Survival has a tide of its own, the same for everybody from Monday to Sunday, so a week's times can be compared. */
export const TIDES: Twist[] = [
  { id: 'swift', own: true, name: 'Swift tide', text: 'Foes run a fifth faster and have a quarter less health.', tip: '', foeSpd: 1.2, foeHp: 0.75 },
  { id: 'stone', own: true, name: 'Stone tide', text: 'Foes have a third more health and walk slower.', tip: '', foeSpd: 0.82, foeHp: 1.33 },
  { id: 'glass', own: true, name: 'Glass tide', text: 'You and your foes hit 40% harder.', tip: '', hitAll: 1.4 },
  { id: 'spirit', own: true, name: 'Spirit tide', text: 'Your superpower comes back 40% faster. Foes have 15% more health.', tip: '', cd: 0.6, foeHp: 1.15 },
  { id: 'red', own: true, name: 'Red tide', text: 'Foes leave healing four times as often and have a quarter more health.', tip: '', heal: 4, foeHp: 1.25 },
  { id: 'wise', own: true, name: 'Wise tide', text: 'Powers come faster: 60% more experience. Foes run 12% faster.', tip: '', xp: 1.6, foeSpd: 1.12 },
];
/** The tide of the week that begins on this Monday, a key like 2026-12-21. */
export const tideOf = (monday: string): Twist => { const [y, m, d] = monday.split('-').map(Number), n = Math.floor(Date.UTC(y, m - 1, d) / 6048e5); return TIDES[((n % TIDES.length) + TIDES.length) % TIDES.length] ?? TIDES[0]; };
