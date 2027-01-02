// v50: the thirty worlds of the Rift, in six star systems of five. A world is what the game calls a floor (or tunnel): its number is
// `depth` everywhere else. Everything that belongs to a world or a star is here; no three.js and no state, so any screen may ask.
import type { HallName } from './halls';

/** v133: ten bodies: 0 gate breaker, 1 stone mother, 2 shell, 3 colossus, 4 furnace, 5 bone serpent, 6 lamp spider, 7 glass abbot, 8 engine knight, 9 heart moth.
 *  No star has the same one twice (tests/bosses128). */
export type Body = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export interface World {
  name: string; /** one line under the name on the Rift screen */ line: string; hall: HallName;
  /** which guardian body stands at the end (BOSSES in rift.ts), its name and its line */ body: Body; boss: string; bossLine: string;
  /** the mini-guardian in room 10, and a guest in rooms 20 to 40 of the star's other worlds */ mini: string; miniLine: string;
  /** on the star map: distance from the star (1 to 5 in even steps would look drawn), place on the orbit in degrees, size */ map: [number, number, number];
}
export interface StarSystem { id: string; name: string; /** what this star is */ line: string; /** the Keep level that opens the way there */ keep: number;
  /** the light of its star */ light: string; /** where it stands in the galaxy picture, percent */ at: [number, number]; guilds: string[]; worlds: World[] }

const w = (name: string, line: string, hall: HallName, body: Body, boss: string, bossLine: string, mini: string, miniLine: string, map: [number, number, number]): World => ({ name, line, hall, body, boss, bossLine, mini, miniLine, map });

export const SYSTEMS: StarSystem[] = [
  { id: 'reach', name: 'Shattered Reach', line: 'Where the capital fell. Your Town hangs in its light.', keep: 1, light: '#7fe6dc', at: [27, 74],
    guilds: ['Ashen Lanterns', 'Copper Choir', 'The Ninth Gate', 'Saltmarsh Wardens', 'Hollow Bell Company', 'Grey Ferrymen', 'Kiln Sisters', 'Lamplit Order'], worlds: [
    w('Breach Deck', 'Where the capital fell. Its gate still holds.', 'citadel', 0, 'Ghorzag the Breachguard', 'It held the city gate. Now it holds the way down.', 'Grukk, breach sentry', 'A sentry of the gate. It reports every step you take.', [1, 62, .72]),
    w('Cinder Nave', 'The cathedral burned a year. The ash is warm.', 'cinder', 1, 'Quorra, Mother Geode', 'She grows her children in the nave\'s ash. Break the shells first.', 'Chitra, geode brood', 'A brood from the stone mother. Crack them before they hatch more.', [1.75, 118, .9]),
    w('Cable Catacombs', 'Old tombs, new cables. Something feeds here.', 'crypt', 2, 'Skrixx the Carapace Tyrant', 'It feeds on the cables. Its shell turns blades. Strike when it charges past.', 'Skarrn, carapace knight', 'Sworn to the shell. Its charge runs in a lane: step aside.', [2.6, 70, .8]),
    w('Choir of Wires', 'Wires strung like harps. Misstep, they sing.', 'crypt', 3, 'KX-0, the Hollow Colossus', 'Empty armour, strung on wires. It never tires.', 'K-12, hollow herald', 'It announces the one below. Silence it.', [3.6, 112, 1.35]),
    w('Slag Foundry', 'The capital\'s great forge. Nobody stokes it.', 'cinder', 4, 'Morgrat the Slag Marshal', 'It walked into the capital\'s furnace in full armour and came out wearing the furnace.', 'Brakka, slag stoker', 'It feeds the furnace below. Put it out.', [4.7, 66, 1]),
  ] },
  { id: 'lantern', name: 'Lantern Deep', line: 'An old amber star. The Heart of the Rift beats beside it.', keep: 3, light: '#ffc069', at: [45, 60],
    guilds: ['Deepwatch', 'Eleventh Lamp', 'Gloam Riders', 'The Last Ferry', 'Wick and Wire', 'Old Meridian', 'Low Tide Guild', 'Candlemakers'], worlds: [
    w('Drowned Reliquary', 'Drowned saints. Keep to the walkways.', 'drowned', 5, 'Ossara, the Reliquary Mother', 'She lays her eggs among the saints\' bones, and they hatch hungry.', 'Osseth, reliquary acolyte', 'It tends her eggs among the bones. Break them first.', [1, 104, .85]),
    w('Lantern Spine', 'Follow the lamps, not the voices.', 'citadel', 6, 'Vashk the Lamp-Eater', 'It eats the lamplight and charges at what is left. Step aside.', 'Vrrsk, lamp-snuffer', 'It puts out the lamps ahead of you. Fight it in the light.', [1.8, 60, 1]),
    w('Glass Cloister', 'Violet glass walls. Minisol grows here.', 'glass', 7, 'Iridion, the Glass Abbot', 'He prayed to the first light until it answered. Minisol grows on his robes.', 'Selith, glass novice', 'A novice of the Abbot, half glass. It shatters loud.', [2.7, 120, .7]),
    w('Hollow Engine', 'The city\'s clockwork heart. It still turns.', 'engine', 8, 'VX-9, the Engine Knight', 'The city\'s heart wound it like a clock. Every third swing, it charges.', 'T-40, engine warder', 'It winds the Knight\'s gears. Break its key.', [3.6, 72, 1.2]),
    w('Heart of the Rift', 'Every Heart beats in time here.', 'glass', 9, 'Nyxatha, the Heartmother', 'She keeps the beat of the Rift. Every Heart you carry beats faster here.', 'Nhal, heart warden', 'It carries a Heart that is not its own. Take it back.', [4.8, 108, 1.3]),
  ] },
  { id: 'ember', name: 'Ember Drift', line: 'A red dwarf that rains ash on everything it lights.', keep: 5, light: '#ff7a45', at: [24, 45],
    guilds: ['Cinder Wardens', 'Brass Lantern Guild', 'The Quiet Anvil', 'Redfern Company', 'Sootborn', 'Hearthkeepers', 'Iron Psalm', 'The Long Fuse'], worlds: [
    w('Cinder Harbour', 'Ships still dock here. Nobody walks off them.', 'cinder', 2, 'Skaarn the Harbour Claw', 'It broke the first ship that landed and wears the hull. Strike when it turns.', 'Kresh, dock scuttler', 'It ties up the ships that never leave. Cut it loose.', [1, 70, .78]),
    w('Ashen Bastion', 'The garrison was ordered to wait. It waited.', 'citadel', 3, 'KV-7, the Ash Warden', 'Its last order was to let nobody in. It has never slept.', 'K-31, ash sentry', 'It still asks for a password. Nobody alive knows it.', [1.7, 124, .95]),
    w('Burning Rails', 'The last train runs on time, and on fire.', 'engine', 8, 'Brugmar the Rail Boss', 'He drives the train and swings its coupling. Mind the lane.', 'Dorga, coal thrower', 'It feeds the engine with whatever stands close.', [2.55, 64, 1.15]),
    w('Magma Cathedral', 'They sang to the fire until it sang back.', 'cinder', 1, 'Ygnara, Mother of Slag', 'Her children crawl out of the font, still glowing.', 'Ashka, font warden', 'It stirs the font. Stop it before the next one climbs out.', [3.7, 106, 1.3]),
    w('Ember Throne', 'A crown burns over an empty seat.', 'cinder', 4, 'Kzarrith the Ember King', 'It crowned itself. The crown has not cooled since.', 'Tzik, crown bearer', 'It carries the coals for the crown. Spill them.', [4.7, 74, 1.05]),
  ] },
  { id: 'salt', name: 'Saltglass Belt', line: 'Cold seas around a blue-white star.', keep: 7, light: '#9fd4ff', at: [55, 37],
    guilds: ['Tidewardens', 'Saltglass Union', 'Gull Keep', 'The Brine Lords', 'Coral Bastion', 'Wreckfinders', 'Driftmark', 'Pearl Fleet'], worlds: [
    w('Brine Locks', 'One lock gate between you and the sea.', 'drowned', 3, 'LK-16, the Lockkeeper', 'It counts every drop. You were not on the list.', 'L-4, sluice hand', 'It opens the small gates. Keep your feet dry.', [1, 116, .8]),
    w('Frostbell Abbey', 'The bell cracked once. The echo froze.', 'crypt', 0, 'Hrogg the Bell Breaker', 'He rang the bell with his head and won.', 'Ulm, bell ringer', 'When it swings, stand anywhere else.', [1.85, 62, .9]),
    w('Coral Arsenal', 'The sea took the guns and loaded them.', 'drowned', 1, 'Korallis, the Reef Mother', 'Everything she touches grows teeth.', 'Polyra, reef brood', 'It grows on the cannons. Clear it off.', [2.7, 98, 1.25]),
    w('Drift Ice Citadel', 'The walls move a little every night.', 'glass', 2, 'Thryss the Ice Shell', 'Its shell is older than the glacier. Wait for the crack.', 'Issk, floe hunter', 'It hunts under the ice. Watch the floor.', [3.65, 58, 1]),
    w('Tidemother\'s Throne', 'The tide kneels here twice a day.', 'drowned', 5, 'Thalassa, the Tidemother', 'She called the sea, and it still answers.', 'Nerisk, tide page', 'It carries her train. It weighs an ocean.', [4.8, 112, 1.35]),
  ] },
  { id: 'verge', name: 'The Hollow Verge', line: 'No star at all. A black hole, and what it has not eaten yet.', keep: 8, light: '#f2d9a0', at: [76, 52],
    guilds: ['Voidwrights', 'Pale Orchard', 'Seventh Bell', 'Glasswing Order', 'The Drowned Choir', 'Moth Court Exiles', 'Lantern Thieves', 'Starless Hall'], worlds: [
    w('Starless Cloister', 'The monks put out the stars to sleep.', 'crypt', 3, 'Brother Null, the Last Monk', 'He took a vow of silence and gave it to everyone.', 'N-2, silent novice', 'It walks the cloister in a circle. Do not join.', [1, 58, .7]),
    w('Bone Observatory', 'The lens is trained on you.', 'citadel', 6, 'Orrskel the Star Gnawer', 'It ate the telescope to see better.', 'Skrell, lens cleaner', 'It polishes the lens with a claw. Mind the shine.', [1.7, 110, .82]),
    w('Moth Court', 'They still dance for a queen of dust.', 'glass', 9, 'Luminar, the Moth Queen', 'Her court is made of light. So are her children.', 'Pallis, court moth', 'It dances around the brightest thing in the room. That is you.', [2.6, 66, .95]),
    w('Gravity Wells', 'Down is only a habit here.', 'engine', 0, 'Grond the Falling Giant', 'He has been falling for a thousand years. Do not be under him.', 'Tumm, well digger', 'It digs down in every direction.', [3.7, 118, 1.25]),
    w('Hollow Throne', 'The throne looks back.', 'crypt', 7, 'The Hollow King', 'A crown and a cloak with nobody inside. It rules well.', 'H-0, throne guard', 'It guards an empty seat, very well.', [4.75, 78, 1.1]),
  ] },
  { id: 'first', name: 'The First Light', line: 'The oldest star. Every Forge was lit from this one.', keep: 9, light: '#ffeab0', at: [69, 21],
    guilds: ['Dawn Assembly', 'The Gilt Hand', 'Sunwrights', 'Order of the First Coal', 'White Causeway', 'The Unbroken', 'Morning Company', 'Halo Menders'], worlds: [
    w('Gilded Causeway', 'A road of gold that nobody dared to steal.', 'citadel', 0, 'Aurok the Toll Lord', 'The toll is everything you carry.', 'Gild, toll taker', 'It takes a small toll before the large one.', [1, 98, .85]),
    w('Choir of Suns', 'A hundred small suns, kept in cages.', 'glass', 6, 'Solenne, Mother of Suns', 'She raised every sun by hand and knows their names.', 'Cael, cage keeper', 'It keeps the cages shut. Open one.', [1.8, 56, 1]),
    w('Clockwork Eden', 'The garden winds itself every spring.', 'engine', 2, 'Vireth the Garden Beetle', 'It prunes anything that moves.', 'Tikk, hedge cutter', 'It trims the paths. You are on one.', [2.6, 118, 1.1]),
    w('Broken Halo', 'The ring broke. Half of it still sings.', 'glass', 9, 'Seraph Nine, the Halo Knight', 'It holds the broken ring together with both hands.', 'S-8, ring mender', 'It welds the ring shut around you.', [3.6, 74, 1.3]),
    w('First Forge', 'The first hammer still lies on the first anvil.', 'cinder', 4, 'Vulkar, the First Smith', 'Every smith learned from him. Show him what you made.', 'Embrik, bellows hand', 'It keeps the first fire. Let it rest.', [4.8, 104, 1.2]),
  ] },
];
export const WORLDS: World[] = SYSTEMS.flatMap(s => s.worlds);
/** The last world there is. */
export const LAST_WORLD = WORLDS.length;
/** The world where the story of the Heart ends. */
export const HEART_WORLD = 10;
export const PER_SYSTEM = 5;
export const systemIx = (d: number) => Math.min(SYSTEMS.length - 1, Math.floor((Math.max(1, d) - 1) / PER_SYSTEM));
export const systemOf = (d: number) => SYSTEMS[systemIx(d)];
/** Past the last world (Endless goes on) they come round again. */
export const worldAt = (d: number) => WORLDS[(Math.max(1, Math.round(d)) - 1) % WORLDS.length];
/** v158: whose guardian stands in this room. Room 10 of a floor holds the world's own mini-guardian, rooms 20, 30 and 40 those of the other worlds of its
 *  star, and room 50 its guardian. On the Deep run the four others come first and the world's own last. Anything that asks for a guardian's body, name or
 *  manner asks worldAt(guardDepth(...)), not worldAt(depth). */
export const guardDepth = (d: number, room: number, deep = false) => { const k = Math.ceil(room / PER_ROOMS), step = deep ? k : k - 1; if (step <= 0 || k >= PER_SYSTEM) return d; const at = (d - 1) % PER_SYSTEM; return d - at + (at + step) % PER_SYSTEM; };
const PER_ROOMS = 10;
/** v122: each star grows its own crystal on the foes: violet, amber, ember, ice, moss light, white gold. 0 is the violet they are painted in. */
const COATS = [0, 0xff9a1f, 0xff3a22, 0x3aa8ff, 0x6fe85a, 0xffd23a];
export const coatAt = (d: number) => COATS[systemIx((Math.max(1, Math.round(d)) - 1) % WORLDS.length + 1)];
/** The Keep level a world needs before the way there opens; only the first world of a system asks. */
export const keepFor = (d: number) => (d > 1 && (d - 1) % PER_SYSTEM === 0 ? systemOf(d).keep : 1);
/** Gold and dust a world pays, against the first: steep over the first ten, then gently, so the far stars pay more without printing gold. */
export const payMul = (d: number) => 1 + 0.25 * (Math.min(d, 10) - 1) + 0.08 * Math.max(0, d - 10);
/** The picture of a world. */
/** v51: the world as a shard of rock with the place of the fight on it (640 px, or 256 px as `small`). */
export const worldShard = (d: number, small = false) => { const n = Math.max(1, Math.min(d, WORLDS.length)) - 1; return `/img/v51/${SYSTEMS[Math.floor(n / PER_SYSTEM)].id}-${n % PER_SYSTEM + 1}${small ? '-s' : ''}.webp?v=1`; };
export const worldArt = (d: number) => `/img/v50/world-${(Math.max(1, d) - 1) % WORLDS.length + 1}.webp?v=1`;

/** v51: from the third star on, each star has a law of its own. It is told in the first room and holds on every floor under it. */
export type StarLaw = '' | 'ember' | 'salt' | 'verge' | 'first';
export const LAWS: Record<Exclude<StarLaw, ''>, { name: string; text: string }> = {
  ember: { name: 'Ember law', text: 'An elite bursts where it falls. Step back.' }, salt: { name: 'Salt law', text: 'Foe shots chill you and slow your step.' },
  verge: { name: 'Hollow law', text: 'Foe shots bend towards you. Use the pillars.' }, first: { name: 'First law', text: 'Each cleared room heals you twice as much.' } };
export const lawOf = (d: number): StarLaw => (['', '', 'ember', 'salt', 'verge', 'first'] as StarLaw[])[systemIx(Math.min(d, 30))];
