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
