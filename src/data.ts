// Game data for the Riftforge prototype.

export type El = 'iron' | 'crystal' | 'ash' | 'ether' | 'bone' | 'copper' | 'thread' | 'pearl';
export type Rarity = 0 | 1 | 2 | 3;

export const ELEMENTS: Record<El, { name: string; color: string; prop: string; glyph: string }> = {
  iron: { name: 'Iron', color: '#ff9f43', prop: 'Might', glyph: 'M12 3 L21 12 L12 21 L3 12 Z' },
  crystal: { name: 'Crystal', color: '#14f195', prop: 'Ward', glyph: 'M12 2 L19 9 L12 22 L5 9 Z' },
  ash: { name: 'Ash', color: '#ff4d6d', prop: 'Heat', glyph: 'M12 2 C16 8 20 11 12 22 C4 11 8 8 12 2 Z' },
  ether: { name: 'Ether', color: '#9945ff', prop: 'Luck', glyph: 'M12 2 A10 10 0 1 0 12.01 2 M12 7 A5 5 0 1 1 11.99 7' },
  bone: { name: 'Rift Bone', color: '#e8e2cf', prop: 'Speed', glyph: 'M6 4 L18 4 L14 12 L18 20 L6 20 L10 12 Z' },
  copper: { name: 'Copper', color: '#e07b4a', prop: 'Craft', glyph: 'M12 3 A9 9 0 1 0 12.01 3 Z' },
  thread: { name: 'Silver Thread', color: '#c9d1e0', prop: 'Grace', glyph: 'M4 12 Q12 2 20 12 Q12 22 4 12 Z' },
  pearl: { name: 'Tide Pearl', color: '#4fd6c8', prop: 'Calm', glyph: 'M12 5 A7 7 0 1 0 12.01 5 Z' },
};

// v17: one rarity scale for everything (heroes, gear, ore, market): Common, Uncommon, Rare, Mythic, Legendary,
// on one ramp from the palette: slate, moss, cyan, violet, brass. Colour is never the only cue: tiles carry 1 to 5
// pips and the rarity name is in every label.
// Hero tiers. Any of the forty heroes can come out of a chest at any tier: same person, richer card.
export type Tier = 0 | 1 | 2 | 3 | 4;
export const TIER = ['Common', 'Uncommon', 'Rare', 'Mythic', 'Legendary'] as const;
export const TIER_COLOR = ['#8e96a8', '#5fcf5a', '#3fa8ff', '#a066ff', '#ffc247']; // v27: green, blue, purple, gold (owner)
// Gear and ore keep four steps (saved as 0-3) and sit on the same scale: Common, Rare, Mythic, Legendary.
export const RARITY_TIER = [0, 2, 3, 4] as const;
export const RARITY = RARITY_TIER.map(t => TIER[t]);
export const RARITY_COLOR = RARITY_TIER.map(t => TIER_COLOR[t]);
/** Slot keys stay as saved ('armor'); players read British spelling everywhere: armour, Armoury. */
export const slotName = (slot: string) => slot === 'armor' ? 'armour' : slot;
export const SlotName = (slot: string) => { const n = slotName(slot); return n[0].toUpperCase() + n.slice(1); };

export interface Recipe { key: string; name: string; slot: 'weapon' | 'armor' | 'amulet' | 'tool'; base: number; icon: number }

const k = (...e: El[]) => [...e].sort().join('+');

export const RECIPES: Recipe[] = [
  { key: k('iron', 'ash'), name: 'Emberblade', slot: 'weapon', base: 12, icon: 0 },
  { key: k('iron', 'crystal'), name: 'Echo Shield', slot: 'armor', base: 11, icon: 1 },
  { key: k('ether', 'crystal'), name: 'Signal Amulet', slot: 'amulet', base: 10, icon: 2 },
  { key: k('bone', 'ash'), name: 'Ash Mask', slot: 'armor', base: 13, icon: 3 },
  { key: k('ash', 'ether'), name: 'Ghostfire Dagger', slot: 'weapon', base: 14, icon: 4 },
  { key: k('iron', 'bone'), name: 'Bone Cuirass', slot: 'armor', base: 15, icon: 5 },
  { key: k('iron', 'iron', 'ether'), name: 'Rune Hammer', slot: 'weapon', base: 20, icon: 6 },
  { key: k('crystal', 'ether', 'bone'), name: 'Eye of the Rift', slot: 'amulet', base: 22, icon: 7 },
  { key: k('crystal', 'crystal', 'ash'), name: 'Storm Prism', slot: 'amulet', base: 21, icon: 8 },
  { key: k('bone', 'bone', 'iron'), name: 'Titan Spine', slot: 'armor', base: 24, icon: 9 },
  { key: k('ether', 'ether', 'bone', 'ash'), name: 'Crown of the Void', slot: 'amulet', base: 32, icon: 10 },
  { key: k('iron', 'ash', 'crystal', 'ether'), name: 'Heartcleaver', slot: 'weapon', base: 34, icon: 11 },
  { key: k('copper', 'bone'), name: 'Copper Crossbow', slot: 'weapon', base: 16, icon: 12 },
  { key: k('copper', 'pearl'), name: 'Deep Lantern', slot: 'tool', base: 18, icon: 13 },
  { key: k('thread', 'iron', 'copper'), name: 'Silver Gauntlet', slot: 'armor', base: 23, icon: 14 },
  { key: k('pearl', 'ether', 'thread'), name: 'Tide Ring', slot: 'amulet', base: 26, icon: 15 },
  { key: k('copper', 'iron'), name: 'Tinker Tongs', slot: 'tool', base: 11, icon: 16 },
  { key: k('copper', 'ash'), name: 'Ember Bellows', slot: 'tool', base: 12, icon: 17 },
];
// Guild chests (from guardians, Guild keys and the tester key) draw from an open table: Common to Rare only.
// They never touch the fixed 10,000 pool, which is kept for keys bought at launch.
export const GUILD_ODDS = [70, 24, 6];

export const recipeKey = (els: El[]) => k(...els);

export interface Rift { id: string; name: string; lore: string; els: El[]; /** v57: how many heroes go, and for how many minutes */ party: 1 | 3 | 5; mins: number; minPower: number; boost: number; x: number; y: number }

// x / y: position on the world map, in percent.
export const RIFTS: Rift[] = [
  { id: 'rust', name: 'Rust Wastes', lore: 'A graveyard of old war machines, buried in red dust.', els: ['iron', 'ash', 'copper'], party: 1, mins: 4, minPower: 0, boost: 0, x: 18, y: 62 },
  { id: 'prism', name: 'Crystal Fault', lore: 'Where the crack touched the ground, green crystal grew.', els: ['crystal', 'ether', 'bone'], party: 1, mins: 6, minPower: 60, boost: 0.01, x: 36, y: 34 },
  { id: 'bell', name: 'Drowned Bell', lore: 'A flooded chapel. The bell still rings when no one touches it.', els: ['pearl', 'crystal', 'copper'], party: 3, mins: 8, minPower: 200, boost: 0.02, x: 52, y: 66 },
  { id: 'hollow', name: 'Clockwork Hollow', lore: 'An old mine where the gears never stopped turning.', els: ['thread', 'iron', 'bone'], party: 3, mins: 10, minPower: 450, boost: 0.03, x: 66, y: 30 },
  { id: 'spire', name: 'Bone Spire', lore: 'The spine of a dead titan, piercing the storm clouds.', els: ['bone', 'ether', 'ash'], party: 5, mins: 12, minPower: 900, boost: 0.04, x: 80, y: 60 },
  { id: 'crack', name: 'The Crack', lore: 'The wound in the sky, close enough to touch.', els: ['ether', 'pearl', 'thread'], party: 5, mins: 15, minPower: 1500, boost: 0.06, x: 90, y: 22 },
];

export type HeroClass = 'smith' | 'hacker' | 'hunter' | 'oracle' | 'warden' | 'medic' | 'scout';

export const CLASSES: Record<HeroClass, { name: string; color: string; skill: string; bio: string }> = {
  smith: { name: 'Smith', color: '#ff9f43', skill: 'Repairs gear on the road',
    bio: 'Ran a forge by the old bridge before the Crack. Now he forges what falls from the sky, and hates being called a hero.' },
  hacker: { name: 'Rune Hacker', color: '#4fd6c8', skill: 'Reads runes and old locks',
    bio: 'Grew up on the scrapyard outside town. Learned to talk to fragments that still hum with signal. Gets paid up front.' },
  hunter: { name: 'Hunter', color: '#d9604c', skill: 'Takes down rift beasts',
    bio: 'Hunted wolves for thirty years, and the things crawling out of the Crack for seven. Says the difference is smaller than you think.' },
  oracle: { name: 'Oracle', color: '#a58bd6', skill: 'Sees traps before they spring',
    bio: 'Went blind the night the sky cracked. Since then she hears rift ore singing, and she is rarely wrong.' },
  warden: { name: 'Warden', color: '#e8e2cf', skill: 'Holds the line under fire',
    bio: 'Used to guard the city gate. The gate is gone; the habit of standing first is not.' },
  medic: { name: 'Field Medic', color: '#7ee0a8', skill: 'Saves the wounded, even strangers',
    bio: 'Stitches wounds with green salve made from rift crystal. Never asks which squad the wounded came from.' },
  scout: { name: 'Tunnel Scout', color: '#ffb347', skill: 'Finds side passages',
    bio: 'Former miner. His clockwork spider sees in the dark better than anyone. The only thing he fears is open sky.' },
};

// Forty named heroes, each with a fixed trade. A chest rolls the tier from the public pool,
// then a hero: the first seven turn up most often, the last three least. Art lives at /art/v3/h-<id>.webp.
export interface HeroDef { id: string; cls: HeroClass; name: string; rarity: Rarity; line: string } // rarity: how often this hero turns up in chests
export const HEROES: HeroDef[] = [
  { id: 'bor', cls: 'smith', rarity: 0, name: 'Bor Anvilson', line: 'Lost an arm to the first ore that fell. Forged a better one from the second.' },
  { id: 'lira', cls: 'hacker', rarity: 0, name: 'Lira Null', line: 'Scrapyard kid. Talks to humming stone slates and gets paid up front.' },
  { id: 'wren', cls: 'hunter', rarity: 0, name: 'Wren Greycoat', line: 'Thirty years of wolves, seven of rift beasts. Says the difference is smaller than you think.' },
  { id: 'eos', cls: 'oracle', rarity: 0, name: 'Mother Eos', line: 'Went blind the night the sky cracked. Now she hears the ore singing.' },
  { id: 'tor', cls: 'warden', rarity: 0, name: 'TR-6, the Wall', line: 'The city gate fell. The machine that opened it carried the door home and never put it down.' },
  { id: 'olena', cls: 'medic', rarity: 0, name: 'Ilunae Bandage', line: 'Never asks which squad the wounded came from.' },
  { id: 'pylyp', cls: 'scout', rarity: 0, name: 'Pikkin Lamp', line: 'Former miner. His clockwork spider sees in the dark better than he does.' },
  { id: 'hnat', cls: 'smith', rarity: 1, name: 'Durgan Soot', line: 'Swept chimneys until the chimneys started glowing. Works the chain hot.' },
  { id: 'danka', cls: 'hunter', rarity: 1, name: 'Danael Fang', line: 'Raised a rift-wolf pup from a crystal egg. It bites everyone but her.' },
  { id: 'bohdan', cls: 'warden', rarity: 1, name: 'Belthar Bell', line: 'Pulled a bell out of the drowned chapel alone. The big one is still down there. His rings when he blocks.' },
  { id: 'ruzha', cls: 'medic', rarity: 1, name: 'Rosael Salve', line: 'Her bees drink rift light and make a honey that closes wounds.' },
  { id: 'sava', cls: 'scout', rarity: 1, name: 'Dolgrim Burrow', line: 'Maps every tunnel twice: once in chalk, once from memory.' },
  { id: 'mia', cls: 'hacker', rarity: 1, name: 'Miael Signal', line: 'Built a radio from a church spire. Broadcasts runes the rifts answer to.' },
  { id: 'nyx', cls: 'oracle', rarity: 2, name: 'Nyra Threefold', line: 'Three eyes of crystal watch three futures. She picks the least bad one.' },
  { id: 'vixen', cls: 'hunter', rarity: 2, name: 'Old Vixen', line: 'Hunts with a harpoon gun and a fox skull for luck. The luck is for the fox.' },
  { id: 'ostap', cls: 'smith', rarity: 2, name: 'HM-4 Hammerhand', line: 'Built to drive rivets, rebuilt to drive back the Rift. Has two hammers and no complaints.' },
  { id: 'marta', cls: 'medic', rarity: 2, name: 'Stitch-9', line: 'A field surgeon built in a lantern. Sews wounds shut with thread spun from rift light.' },
  { id: 'kael', cls: 'warden', rarity: 3, name: 'Kael, the Last Gate', line: 'The crystal grew into his armour and he let it. He carries what is left of the capital on his back.' },
  { id: 'vira', cls: 'hacker', rarity: 3, name: 'Viriel Cipher, the Unwritten', line: 'Rewrote one rune too many and became part of the script. She floats now.' },
  { id: 'yevka', cls: 'smith', rarity: 1, name: 'Brunna Bellows', line: 'Sang in the choir until the choir hall burned. Now she blows the forge by breath and sings while it roars.' },
  { id: 'taras', cls: 'smith', rarity: 2, name: 'Kordrin Quench', line: 'Tempers blades in rift water. The steel comes out cold enough to stop a charge.' },
  { id: 'zoryana', cls: 'smith', rarity: 3, name: 'Zoriel Starcatcher', line: 'Caught a falling shard bare-handed the night of the Crack. Her hand still glows.' },
  { id: 'kit', cls: 'hacker', rarity: 0, name: 'Fizzwick Wirecut', line: 'Trap-wire tinkerer from the lower town. Every pocket holds something that bites.' },
  { id: 'myron', cls: 'hacker', rarity: 1, name: 'MR-10 Static', line: 'A line machine struck by teal lightning, twice. The third time, the lightning asked permission.' },
  { id: 'lesya', cls: 'hacker', rarity: 2, name: 'Lethiel Glyph', line: 'Scribe who writes runes on enemies. They read them, then they stop moving.' },
  { id: 'yarko', cls: 'hunter', rarity: 1, name: 'Skarn Snare', line: 'Trapper who counts every step. He knows where you will put your foot.' },
  { id: 'bila', cls: 'hunter', rarity: 2, name: 'Strixa the Owl', line: 'Night archer in a cloak of white feathers. She never misses twice.' },
  { id: 'vovk', cls: 'hunter', rarity: 3, name: 'Gorhak, Grey Pack', line: 'Leads three wolves that were never tamed. They simply agree with him.' },
  { id: 'zina', cls: 'oracle', rarity: 1, name: 'Zinael Tealeaf', line: 'Reads futures in rift tea. The leaves are rarely kind, and never wrong.' },
  { id: 'iryna', cls: 'oracle', rarity: 2, name: 'Irisae Mirror', line: 'Carries a shard that shows another her. The other one fights back.' },
  { id: 'svit', cls: 'oracle', rarity: 3, name: 'Little Lumiel', line: 'A child who has glowed since the night of the Crack. The dark keeps its distance.' },
  { id: 'stepan', cls: 'warden', rarity: 0, name: 'Gromdin Millstone', line: 'Miller who rolls his stone into fights. Flour first, questions later.' },
  { id: 'halyna', cls: 'warden', rarity: 2, name: 'Halanor Palisade', line: 'Built a wall around her village, then stood on it for a week.' },
  { id: 'fedir', cls: 'medic', rarity: 0, name: 'Tobbin Splint', line: 'Bonesetter with a cart of planks. He has never lost a leg he could reach.' },
  { id: 'lada', cls: 'medic', rarity: 1, name: 'Laedra Moss', line: 'Grows healing moss in the ruins. It grows on her, too.' },
  { id: 'ivo', cls: 'scout', rarity: 0, name: 'Harrok Rope', line: 'Climber, never without a hook. If there is a ledge, he is already on it.' },
  { id: 'orysia', cls: 'scout', rarity: 1, name: 'Orisae Chalk', line: 'Smuggler with a smoke lantern. Nobody has ever seen her leave.' },
  { id: 'mykyta', cls: 'scout', rarity: 2, name: 'Mogrin Mole', line: 'Digs faster than he walks. Comes up where you least want him.' },
  { id: 'oles', cls: 'scout', rarity: 3, name: 'Vesper Nightwalk', line: 'Walked the Crack\'s edge and came back quiet. Shadows step aside for him.' },
  { id: 'alder', cls: 'oracle', rarity: 3, name: 'Old Alder, Root of the Crack', line: 'The oak that grew where the first shard fell. His heart is the shard.' },
];
/** Whose people a hero comes from; the name follows it (dwarven, elven, a machine's number and so on). */
export const HERO_KIN: Record<string, string> = { bor: 'Dwarf', lira: 'Elf', wren: 'Human', eos: 'Elf', tor: 'Automaton', olena: 'Elf', pylyp: 'Dwarf', hnat: 'Dwarf', danka: 'Elf', bohdan: 'Human', ruzha: 'Elf', sava: 'Dwarf', mia: 'Elf', nyx: 'Starborn', vixen: 'Foxkin', ostap: 'Automaton', marta: 'Automaton', kael: 'Rift-touched', vira: 'Runeborn', yevka: 'Dwarf', taras: 'Dwarf', zoryana: 'Elf', kit: 'Gnome', myron: 'Automaton', lesya: 'Elf', yarko: 'Human', bila: 'Owlkin', vovk: 'Half-orc', zina: 'Elf', iryna: 'Runeborn', svit: 'Starborn', stepan: 'Dwarf', halyna: 'Elf', fedir: 'Gnome', lada: 'Elf', ivo: 'Dwarf', orysia: 'Elf', mykyta: 'Dwarf', oles: 'Human', alder: 'Treant' };
export const COMMON_HERO: Record<HeroClass, string> = { smith: 'bor', hacker: 'lira', hunter: 'wren', oracle: 'eos', warden: 'tor', medic: 'olena', scout: 'pylyp' };
/** Heroes whose rune light is not the usual cyan and violet (model3d.ts recolour). What sets heroes of one class apart
 *  is their own head and gear (v44, herolook.ts); before that each had a hue of their own. */
export const HERO_HUE: Record<string, number> = { halyna: 12 };
export const HERO_BODY: Record<string, HeroClass> = { nyx: 'oracle', zoryana: 'hunter', myron: 'hunter' };
export const HERO_WEAPON: Record<string, HeroClass> = { nyx: 'oracle', kael: 'smith', lira: 'oracle', tor: 'smith', pylyp: 'medic', bohdan: 'smith', stepan: 'smith' };


// ---------- story ----------
export interface Chapter { id: string; title: string; unlock: string; text: string[] }
export const CHAPTERS: Chapter[] = [
  { id: 'night', title: 'The night the sky cracked', unlock: 'from the start', text: [
    'Seven years ago the sky over the Marches split like river ice in spring. No thunder. Just cold teal light, and a silence in which you could hear iron falling.',
    'The fragments that fell that night were named rift ore. It never rusts, holds heat for weeks, and if you strike it right, it remembers who forged it.',
    'Where the big shards landed, smaller rifts opened across the Marches, each with its own ore and its own guardian. The towns that survived live off them. Squads raid the rifts, forges burn all night, and the Guild writes every new alloy in its Book, with the name of whoever made it first.' ] },
  { id: 'charge', title: 'The charge', unlock: 'come back from your first run', text: [
    'When the sky broke, the Marches broke with it. Roads fell into the Rift, and every valley, mill and monastery was left alone with a hole in the ground beside it.',
    'Orindel laid a map on the anvil, cut into pieces. "This was one country," he said. "Clear the rifts between the lands, and the pieces will hold to each other again. That is your charge, commander. You will have five Marshals for it, and never a sixth."',
    'Each Marshal speaks for a land that was home once, and brings what it taught them. Where your five have stood, a road opens. When enough lands are joined, they will need one great Centre again.' ] },
  { id: 'edge', title: 'The Rift under the town', unlock: 'clear your first ten rooms', text: [
    'The Crack is in the sky. The Rift is its shadow on the ground: a hole where the old capital stood.',
    'The capital went down floor by floor, and each floor kept something: a nave, a foundry, its saints.',
    'The guardians came through with the ore. They keep the floors the way dogs keep a yard. Each one waits at the bottom of its floor. Beat it there, and the way down opens.',
    'The Keep\'s chains can hold the way down open only so long. After each run they need time to draw tight again.' ] },
  { id: 'breach', title: 'The gate crest', unlock: 'clear the Breach Deck', text: [
    'The Breachguard fell the way a gate falls: slowly, then all at once. Under its plates there was only teal light, and the capital\'s old crest.',
    '"That was our gate," said Bor. "Whatever is down there kept it."',
    'Orindel came to the edge that night with his chain and measured the way down twice. It had grown.' ] },
  { id: 'firstcraft', title: 'First smelt', unlock: 'forge your first item', text: [
    'Old Bor says ore hates being rushed. Three strikes: the first wakes the metal, the second teaches it a shape, the third decides whether it trusts you.',
    'Your first piece came out a little crooked. The Guild recorded it anyway. Here every object has a history, even the bad ones.' ] },
  { id: 'firstraid', title: 'Rust Wastes', unlock: 'come back from your first raid', text: [
    'The Wastes are a graveyard of war machines buried in dust. The ore is plain, but nobody shoots you in the back.',
    'The squad came back tired and pleased. Lira brought a rune fragment and said it was still "talking". Nobody asked what it said.' ] },
  { id: 'lanterns', title: 'Strange lanterns', unlock: 'meet another squad in the tunnels', text: [
    'You are not alone in the tunnels under the Wastes. Other squads, other forges, their own debts and their own dead.',
    'Some share water, some cut ropes. The Guild does not judge: the Book records only alloys. But people remember who did what in the dark.',
    'The Grey Ferrymen are the ones you will meet most. Their captain, Selma Spark, has never once been first into the Book, and she has never once stopped trying.' ] },
  { id: 'heart', title: 'The Rift Heart', unlock: 'open your first chest', text: [
    'Every chest from a guardian\'s hoard holds a Heart: a clot of ore that beats like something alive. Without one, no legendary piece can be forged.',
    'A chest is bound to whoever won it and can never be sold. The Guild cuts its own keys for those who serve it, and those are bound too. The workshop on the bridge cuts ten thousand more, no more ever. Bridge keys can be sold.' ] },
  { id: 'minisol', title: 'Little suns', unlock: 'find your first Minisol', text: [
    'The first light out of the Crack was not teal. It was violet, and where it cooled it left beads of glass that stay warm in the hand.',
    'The Marches call them Minisol: little suns. Builders work through the night by one. Tired squads wake to one.',
    'They are bound to whoever finds them. Orindel keeps his in a tin and says nothing in the Rift is free.' ] },
  { id: 'ground', title: 'Ground given back', unlock: 'raise the Keep to level 3', text: [
    'Riftwatch Keep was built to watch the Rift. Orindel the Surveyor taught it to hold: chains sunk deep into the Rift\'s edge.',
    'Every level drives them deeper, and every time the Rift lets go of a little of what it swallowed. Stone first. Orindel hopes for streets.' ] },
  { id: 'prism', title: 'Crystal Fault', unlock: 'reach power 30 with your strongest heroes together', text: [
    'Where the Crack touched the earth, crystal grew. It glows green and sings when a living person walks past.',
    'They say Mother Eos lost her sight here. She tells it differently: that here she saw for the first time.' ] },
  { id: 'foundry', title: 'The capital\'s forge', unlock: 'open floor 5', text: [
    'Halfway down, the Rift keeps a forge bigger than your whole town. Nobody stokes it. It burns anyway.',
    'The oldest recipes in the Book were first struck here, before the fall. Some are still on the anvils, half-finished.',
    'Bor stood at its door and took off his cap. "Whoever finishes what they started here," he said, "writes the last page of the Book."' ] },
  { id: 'spire', title: 'Bone Spire', unlock: 'reach power 110 with your strongest heroes together', text: [
    'The sky above the Spire is never clear. It is the spine of the creature that fell from the Crack first. Scavengers build bridges and huts on its ribs.',
    'Whoever reaches the top sees the Crack up close. None of them talk about what is there. But they forge differently afterwards.' ] },
  { id: 'well', title: 'The Listening Well', unlock: 'raise the Keep to level 6', text: [
    'Orindel the Surveyor has measured every stone of the town twice. The last plot, the one he never lets anyone build on, sits over a well older than the town.',
    'On quiet nights the well hums. Not water: a low note, the same pitch the Crack makes before a surge. Orindel keeps a notebook of the dates. The hum always comes a day early.',
    '"Whoever keeps this plot will hear the Rift before it moves," he says, and hands you the key. "Just do not answer it."' ] },
  { id: 'bottom', title: 'The heart beneath', unlock: 'open floor 10', text: [
    'At the bottom, the Rift beats. Every Heart from every chest beats in time with it.',
    'Some say if it stops, the Crack will close. Others say the capital will come back up. Nobody knows which would be worse.' ] },
  { id: 'skip', title: 'The skipped beat', unlock: 'clear the Heart of the Rift', text: [
    'The last guardian fell at the bottom of the Rift, and for a moment nothing down there beat at all.',
    'Every Heart in every chest in the Marches went still with it. Orindel swears his tin of Minisol went cold in his pocket.',
    'Then the beat came back. It did not stop. It skipped once, like a heart that has seen something it knows.' ] },
];

// ---------- raid events ----------
export type Effect = { loot?: number; gold?: number; time?: number; rare?: number; scroll?: boolean; ally?: boolean; end?: boolean; wound?: boolean };
export interface Choice { label: string; need?: HeroClass; power?: number; cost?: number; ok: Effect; okText: string; fail?: Effect; failText?: string }
export interface Encounter { id: string; art: string; title: string; text: string; choices: Choice[] }

export const ENCOUNTERS: Encounter[] = [
  { id: 'squad', art: 'enc-squad', title: 'Strange lanterns', text: 'Light ahead in the tunnel. Another squad, four of them, weapons ready. They have seen you too.', choices: [
    { label: 'Join forces', ok: { ally: true, loot: 2 }, okText: 'The squads move on together. Loot is split evenly, but there is more of it.' },
    { label: 'Trade 10 gold for their map', cost: 10, ok: { rare: 1, time: -0.2 }, okText: 'The map is real: a shorter path and a vein of rare ore.' },
    { label: 'Pass each other in silence', ok: {}, okText: 'The lanterns vanish around the bend. Everyone keeps what is theirs.' } ] },
  { id: 'beast', art: 'enc-beast', title: 'Beast from the Crack', text: 'Something like a wolf with a crystal spine crawls out of a fissure in the wall. It is hungry.', choices: [
    { label: 'Fight', power: 35, ok: { rare: 2, loot: 1 }, okText: 'The beast falls. You chip rare crystal from its spine.', fail: { wound: true, time: 0.3 }, failText: 'The beast escapes and the squad licks its wounds. The raid will take longer.' },
    { label: 'Hunter sets an ambush', need: 'hunter', ok: { rare: 3 }, okText: 'The hunter knew where to strike. Clean, no losses.' },
    { label: 'Take the long way round', ok: { time: 0.25 }, okText: 'You go around. Slower, but everyone is whole.' } ] },
  { id: 'stranger', art: 'enc-stranger', title: 'A lone campfire', text: 'A wounded man sits by a fire. Beside him, a crate leaking light through its seams. He asks for water.', choices: [
    { label: 'Help him', ok: { gold: 15, scroll: true }, okText: 'He turns out to be a Guild scribe. As thanks he hands you a recipe scroll.' },
    { label: 'Medic dresses his wounds', need: 'medic', ok: { gold: 25, scroll: true, rare: 1 }, okText: 'The medic saves his leg. He gives you the scroll and his own stash of ore.' },
    { label: 'Take the crate', ok: { loot: 2 }, okText: 'The crate is heavy and full of ore. The man watches you go in silence. People will remember.' } ] },
  { id: 'cavein', art: 'enc-cavein', title: 'Cave-in', text: 'The tunnel ceiling collapses right behind you. Dust, silence, and a narrow gap breathing cold air and green light.', choices: [
    { label: 'Dig through the rubble', ok: { time: 0.35 }, okText: 'You dig out. Exhausted, but with everything you carried.' },
    { label: 'Scout finds a side passage', need: 'scout', ok: { rare: 2, time: -0.15 }, okText: 'The spider finds an old shaft, and a vein of crystal in it.' },
    { label: 'Squeeze through the gap', power: 25, ok: { rare: 1, loot: 1 }, okText: 'You make it through. Behind the gap: a deposit of ore.', fail: { wound: true, loot: -1 }, failText: 'The gap caves in. You have to leave part of the haul behind.' } ] },
  { id: 'bell', art: 'enc-bell', title: 'The bell below', text: 'A flooded hall. A huge bronze bell hangs just above the water, and something under the surface is listening.', choices: [
    { label: 'Ring the bell', power: 45, ok: { rare: 2, gold: 20 }, okText: 'The water drains for a moment and shows a hoard of pearls.', fail: { wound: true, time: 0.25 }, failText: 'Something answers the bell from below. You run.' },
    { label: 'Oracle listens to the water', need: 'oracle', ok: { rare: 2, scroll: true }, okText: 'She hears where the old offerings lie, and a sealed scroll among them.' },
    { label: 'Walk past quietly', ok: {}, okText: 'You keep to the walkway. The bell stays silent.' } ] },
  { id: 'gears', art: 'enc-cavein', title: 'The turning wall', text: 'A whole wall of brass gears grinds in the dark. Between the teeth, a glint of copper and a door that opens every few turns.', choices: [
    { label: 'Time the door and dash', power: 40, ok: { rare: 2, time: -0.1 }, okText: 'Through on the third turn. Behind the door: a store room nobody has opened in years.', fail: { wound: true, loot: -1 }, failText: 'The teeth catch a pack strap. You lose part of the haul pulling it free.' },
    { label: 'Rune hacker reads the mechanism', need: 'hacker', ok: { rare: 2, gold: 20 }, okText: 'Three runes, and the whole wall stops. You walk in like owners.' },
    { label: 'Pry copper from the edge', ok: { loot: 1 }, okText: 'Slow work, but the copper comes away clean.' } ] },
  { id: 'smithy', art: 'enc-stranger', title: 'A cold smithy', text: 'An abandoned forge in a side cave. The anvil is still warm, and a half-finished blade lies across it.', choices: [
    { label: 'Smith finishes the blade', need: 'smith', ok: { scroll: true, rare: 1 }, okText: 'The smith knows this pattern. The finished blade shows its recipe in the grain.' },
    { label: 'Search the cave', ok: { loot: 1, gold: 10 }, okText: 'Some ore, a purse of coins, and a note in a hand you do not know.' },
    { label: 'Leave it as it is', ok: {}, okText: 'Someone may come back for it. You let them.' } ] },
  { id: 'wounded', art: 'enc-squad', title: 'Fallen squad', text: 'Four raiders from another guild lie by the road. Alive, barely. Their packs are full.', choices: [
    { label: 'Medic tends them', need: 'medic', ok: { ally: true, gold: 30 }, okText: 'They wake, thank you, and march with you, sharing what they carry.' },
    { label: 'Carry them out', ok: { time: 0.3, gold: 20 }, okText: 'It costs you time. Their guild pays you well for it.' },
    { label: 'Take their packs', ok: { loot: 2 }, okText: 'Heavy packs. Nobody sees. You will know, though.' } ] },
  { id: 'storm', art: 'enc-beast', title: 'Rift storm', text: 'The crack overhead flares. Teal lightning walks across the plain toward you, and the ground starts to hum.', choices: [
    { label: 'Warden holds a shield wall', need: 'warden', ok: { rare: 2 }, okText: 'The lightning breaks on the shields and leaves fused crystal all around.' },
    { label: 'Run for the rocks', power: 30, ok: { time: -0.1 }, okText: 'You make cover in time, and the storm pushes you along faster.', fail: { wound: true, time: 0.2 }, failText: 'One bolt lands close. Everyone lives, but the squad limps on.' },
    { label: 'Dig in and wait', ok: { time: 0.25 }, okText: 'You wait it out. Slow, safe.' } ] },
  { id: 'tracks', art: 'enc-beast', title: 'Fresh tracks', text: 'Huge prints in the ash, still warm. They lead to a den, and the den smells of old ore.', choices: [
    { label: 'Scout follows quietly', need: 'scout', ok: { rare: 2, loot: 1 }, okText: 'The den is empty for now. You take what the beast hoarded and leave.' },
    { label: 'Hunter waits at the den', need: 'hunter', ok: { rare: 3 }, okText: 'One shot as it returns. The hoard is yours.' },
    { label: 'Avoid the den', ok: {}, okText: 'Not today. The tracks fade behind you.' } ] },
];

// ---------- FAQ ----------
export const FAQ: [string, string][] = [
  ['What is Riftforge?', 'A forge-and-delve game under a cracked sky. Take a hero down the Rift, bring back ore, forge gear and grow your town. Whoever forges a recipe first is written into the Book. In this prototype the Book lives in your browser; at launch first forgers are recorded on-chain.'],
  ['What is the Rift?', 'The Crack is the wound in the sky. The Rift is the hole beneath it, where the old capital fell. Each floor is one layer of that city.'],
  ['What is Minisol?', 'Little suns: beads of the Crack\'s first light, cooled to violet glass. They are spent on upgrades and on the rarest fires: buildings, heroes past the Hall, the last levels of gear, a Legendary piece, the fifth flame. Win them in the guild season, from the stars you hold, floor chests and gifts. The Market gives at most 500 a week to one guild, for gold or for devnet SOL. Bound to you, never sold.'],
  ['What do guilds fight for?', 'Six stars. Each week the guilds fight over one: rooms, guardians, minutes in Survival and arena wins bring light. The first three guilds hang banners, three banners take the star, and a star you hold pays every day. Hold all six and the galaxy is yours. The game leads the other guilds for now.'],
  ['How much does it cost?', 'Playing is free. Beaten guardians leave chests, and key shards come with the daily tasks, new base levels, the clan and long runs. Ten shards make a key. In this demo nothing is sold for real money.'],
  ['What is gold for?', 'Gold is the game\'s own currency. You earn it on raids, from guardians, daily gifts and sales, and spend it on training, blades for hire and road events. Gold is never paid out in SOL.'],
  ['What are heroes for?', 'Heroes open the way down. You take one into the Rift, and every floor asks for a power: 10 on the first, 75 on the fifth, 250 on the tenth. A weaker hero may still try, but foes there are tougher and hit much harder. Raise your hero with levels, upgrades, relics and weapons. Every hero has a superpower of their own, and they use it in the Rift and in duels. Each hero carries a weapon of their own class, and the ones you find stay in that hero\'s collection.'],
  ['What is a hero\'s rarity for?', 'Skills and power. A Common hero has a superpower and a trait. Uncommon adds a skill that works by itself, Rare teaches the superpower something new, Mythic adds a second skill, and Legendary awakens after every superpower. Each step also adds power at once and makes every level worth more. A hero is raised by its own deeds: halls cleared and days in the Rift, then gold and dust. No other hero is used up for it.'],
  ['Why are there exactly ten thousand?', 'The capital fell in one night, and the Rift\'s heart beat ten thousand times before it was over. Forty people stood closest, and every beat kept one of them as they were at that moment. So a number is one beat of that night: its floor, its minute and what was happening. Two Bors are the same man from two different moments, and each has lived a life of his own since. The beat sleeps in them until a Hero chest calls; that is what asleep means. A city falls only once, so there can never be more, and each one that burns leaves fewer. Heroes without a number are Founders: they lived through that night and are alive today. Story shows the whole night, and how much of it your base remembers.'],
  ['What is the Pyre?', 'The place where a beat of that night goes quiet and somebody else carries it. Pick who receives the fire and who gives it: Common 1 fire, Uncommon 3, Rare 9, Mythic 27, Legendary 81, and the same person from another moment gives double. Fire lights up to five flames, one at Common and one more with each rarity. Whoever burns is gone for good, and a numbered hero leaves the 10,000 for ever. A hero under oath can never burn.'],
  ['What is standing?', 'A count of what a hero is and did: rarity, flames, deeds and days with you. The roll on the Heroes screen lists it for the whole base. It is not money, and no reward is promised for it.'],
  ['What do weapons do?', 'They add power, and each has a perk that works in the Rift: burning hits, circling swords, a shield and more. Weapons made for a trade have the strongest perks, and a perk grows when you merge three pieces into the next rarity.'],
  ['What changes every day?', 'The Rift does. Each day has its own twist: quicker foes and more gold, a faster superpower, more ore and so on. The Today button on the Rift screen shows it, with the next two days.'],
  ['How do arena fights work?', 'In the arena your five Marshals fight a rival squad of five. The two in front take the blows first, and a tap on a lit portrait lets its power go. For now the game leads the rivals. Pick one of three, win renown, and climb six ranks, each with a gift. Five fights a day count, and each of them pays Laurels, more for a win. After that you can still fight for practice.'],
  ['What are Laurels?', 'What the arena pays, and you get them nowhere else. A win brings 10, 15 or 25, a loss brings 3, and the third win of a day adds 10. Spend them in the arena shop on key shards, a gear chest, arena seals that make a hero stronger, frames for the hero plate, a weapon look and a title.'],
  ['How do I use a superpower well?', 'Try it first: open a hero and press Try it. In a run, every close call gives you a second back, so slip past attacks by a hand\'s breadth and the power returns sooner.'],
  ['What are relics?', 'A hundred relics in twenty sets, kept in the Relic Hall. Each one you find adds power to every hero. Spares level a relic up, and three spares of one rarity fuse into the next. Find all five of a set for its bonus. Guardians, floor clears, raids and chests bring them.'],
  ['What is inside a chest?', 'A Hero chest holds one hero, and nobody knows who before it opens. There are 10,000 heroes and never more: 6,000 Common, 2,500 Uncommon, 1,200 Rare, 270 Mythic and only 30 Legendary. The chance of each rarity is what is still asleep of it, the same for every player. Any hero who is not a Legend can still rise to Legendary by its own deeds. A Gear chest holds two pieces and a relic, a Resource chest ore, gold, dust and sometimes a recipe scroll. You win those two, and they open without a key.'],
  ['How many heroes can I have?', 'As many as the squad has places: five, and never a sixth. Two are open from the start, one of them for your founder, and the Keep opens the others at levels 3, 5 and 7. Every hero costs one key, and your first run brings a chest that needs none. When the squad is full, one more can still come: then you choose who goes into the Pyre and passes the fire on. Hired blades take no place.'],
  ['How do raids work?', 'Raids go on without you. The two nearest rifts take one hero, the next two take three, the last two take five. A party of three or five meets the guardian of the rift when it is done, and you lead that fight. The first win of a day in each rift brings its prize, the best ones in the far rifts. If you are short of people, the Market lends blades for a day.'],
  ['How do I get a key?', 'It is put together from ten shards. Shards come from the daily tasks, new base levels, the clan, the arena shop, Survival, the Deep run and the gift road, at most twelve in a week. A base holds two keys. A shard you have no room for becomes Rift Dust.'],
  ['How many runs a day are worth it?', 'Every Marshal tires alone. Two runs of a day pay their gold, dust and ore in full, the next two pay half, and after that a tenth, so send another one. Rift Dust lets a tired Marshal rest, twice a day for the whole squad. The first six raids pay in full, the later ones a quarter. Rooms cleared, records, light, shards and first chests always count in full.'],
  ['How do I get Minisol for gold?', 'From Keep level 4 the purse has an exchange. The first ten of a day cost 200 gold each, the next ten 400. It counts into the 500 a base can take in a week, and Minisol is never turned back into gold.'],
  ['What is the devnet record?', 'One list, kept on our server, of all ten thousand heroes: who sleeps, who is held, who burned. Every player sees the same count. Anyone can download it and check that no number is held twice and that the count only falls. It can not prove that every key was earned by playing. If the record can not be reached, Hero chests stay shut and your keys are safe. A launch on mainnet would open a new record.'],
  ['What is a copy on Solana devnet?', 'A token in your own wallet with your hero\'s picture and number. You make it from the Story page of a hero with a number, and your wallet pays about 0.007 devnet SOL, which is free test money. It can not be sold or sent and has no money value. The hero itself stays in the game, and our list says which copy counts.'],
  ['What is a hero from the first age?', 'One drawn before the record opened, when each browser counted on its own and numbers repeated. Such heroes keep their strength, flames and deeds. For 30 days a base can give up to five of them, one above Rare, a true number of the same hero and rarity. The places are few: 300 Common, 125 Uncommon, 60 Rare, 13 Mythic and 3 Legendary, first come, first served. Open it from the count in the Temple.'],
  ['How is randomness handled?', 'Hero chests are decided on our server, in the devnet record. Its secrets were fixed before the first draw, your device adds a number of its own, and after each draw the secret is shown, so anyone can repeat it on the page /record. This is not proof of everything: we could hold back a draw, or play ourselves knowing the secrets. A launch on mainnet should use randomness that nobody can know. Everything else in the game, such as gear chests, uses your browser\'s random numbers.'],
  ['Can I make money?', 'The game does not promise any profit. Chests and items can lose value. Only spend what you are ready to lose.'],
  ['Can I play on my phone?', 'Yes. Open the site in the Phantom app browser, or add the game to your home screen with the Install button. An Android version for the Solana dApp Store is in progress.'],
  ['Is my progress saved?', 'Yes, on our server, about once a minute while you play, after your first run. The browser keeps a copy too, so the game goes on without a connection. To open your base elsewhere, press Open on another device on the Base page and type the code there, or use your wallet. We keep your progress under the number of your base, without a name, a mail address or your wallet. The code is not kept: we can not open your base with it and can not send it to you again.'],
  ['Can someone cheat?', 'The fights are still counted in your browser, so a cheat can be tried. The server checks every copy it gets: a base can not grow faster than playing allows, and in a clan nobody can show more power than their heroes on the server have. A base that grew too fast is not deleted, but others see its last honest strength.'],
  ['Is this mainnet?', 'No. This is a devnet prototype. Your wallet signs devnet transactions only: a Hero chest costs 0.01 devnet SOL, which is free test money and goes to the Solana incinerator. No real SOL is ever charged.'],
];

// Chest hero pool: a fixed, published supply per rarity (10,000 heroes for 10,000 chests).
// The devnet record (ledger.mjs) draws from what is left, so no more than 30 Legendary heroes ever come out of the chests (heroes can still be raised to Legendary).
export const HERO_POOL = [6000, 2500, 1200, 270, 30];
export const CHEST_ODDS = { hero: HERO_POOL.map(n => n / 100), recipeScroll: 8 };
// Raid ore rarity, per piece: 74% / 22% / 3.7% / 0.3%.
export const ORE_ODDS = [0.74, 0.96, 0.997];
export const TOTAL_CHESTS = 10_000;
export const TOTAL_KEYS = 10_000;
export const KEY_LIMIT_PER_WALLET = 10;

// ---------- the Riftside: buildings around the Rift ----------
// The Keep gates every other building: nothing can pass the Keep's level.
export type BId = 'keep' | 'furnace' | 'hall' | 'tower' | 'sluice' | 'gate' | 'armory' | 'shrine' | 'workshop' | 'beacon';
export interface BDef { id: BId; name: string; el: El; what: string; opens: number; go?: string; effect: (l: number) => string }
export const BUILDINGS: BDef[] = [
  { id: 'keep', name: 'Riftwatch Keep', el: 'iron', opens: 0, what: 'Its chains pull land back out of the Rift. No building rises above the Keep.',
    effect: l => l >= 5 ? 'Buildings up to level ' + l + '. Two builders work at once.' : 'Buildings up to level ' + l + '.' },
  { id: 'furnace', name: 'Forge', el: 'iron', opens: 1, go: 'forge', what: 'Forge gear from ore. Gear is the only way your heroes start every run and raid stronger.',
    effect: l => 'The strike zone is ' + (3 * l) + '% wider, so good strikes come easier.' },
  { id: 'hall', name: 'Hall of Oaths', el: 'crystal', opens: 2, go: 'squad', what: 'Where heroes train. Each level lets your heroes grow three levels higher.',
    effect: l => 'Hero levels up to ' + (3 + 3 * l) + '.' },
  { id: 'tower', name: 'Wardtower', el: 'bone', opens: 2, go: 'hold', what: 'Reads the Rift\'s pulse. Each level holds 2 more energy for runs.',
    effect: l => 'Energy cap ' + (20 + 2 * l) + '. Runs start with +' + l + '% health.' },
  { id: 'gate', name: 'Raid Gate', el: 'thread', opens: 1, go: 'map', what: 'Sends heroes into far rifts for ore, gold and a prize every day.',
    effect: l => 'Raids ' + (4 * l) + '% faster.' },
  { id: 'sluice', name: 'Ore Sluice', el: 'copper', opens: 4, what: 'Washes ore and gold out of the Rift silt while you are away. Stores 8 hours.',
    effect: l => (l < 4 ? 1 : l < 7 ? 2 : l < 10 ? 3 : 4) + ' ore and ' + (5 * l) + ' gold an hour.' },
  // v16: buildings on the land the Rift gives back (Keep 3: the south shelf, Keep 5: the far ledge)
  { id: 'armory', name: 'Armoury', el: 'iron', opens: 3, what: 'Every hero hits harder in the Rift.',
    effect: l => '+' + (3 * l) + '% attack in runs' },
  { id: 'shrine', name: 'Spirit Shrine', el: 'crystal', opens: 3, what: 'Forge spirits heal more. From level 3, one revive a run.',
    effect: l => '+' + (4 * l) + '% spirit healing' + (l >= 3 ? ', revive at ' + (20 + 2 * l) + '% health' : '') },
  { id: 'workshop', name: 'Rune Workshop', el: 'thread', opens: 5, what: 'Lets you reroll power offers in runs.',
    effect: l => (1 + Math.floor((l - 1) / 3)) + ' extra reroll' + (l >= 4 ? 's' : '') + ' a run' },
  { id: 'beacon', name: 'Sky Beacon', el: 'copper', opens: 5, what: 'Guides more gold home from the Rift.',
    effect: l => '+' + (4 * l) + '% gold from rooms' },
];
export const B_MAX = 10;
/** v16: the island grows with the Keep. Each step raises new land with its own buildings. */
export const LAND: { keep: number; ids: BId[]; name: string; line: string }[] = [
  { keep: 3, ids: ['armory', 'shrine'], name: 'The south shelf', line: '"The Keep held, so the Rift let go. A stone shelf: room for an armoury and a shrine."' },
  { keep: 5, ids: ['workshop', 'beacon'], name: 'The far ledge', line: '"Another ledge out of the mist. A workshop here, a beacon to guide the gold home."' },
  { keep: 7, ids: [], name: 'The tapped spur', line: '"Look at the seams in this one. No walls here: two Rift Taps, and it will hum all night."' },
];
// v62: from level 6 the Keep asks for less gold, and for more ore and dust instead (art-src/balance/sim.mjs).
const KEEP_GOLD: Record<number, number> = { 6: 2400, 7: 3200, 8: 4200, 9: 5400, 10: 7000 }, KEEP_ORE: Record<number, [Rarity, number]> = { 6: [1, 4], 7: [1, 8], 8: [2, 3], 9: [2, 4], 10: [2, 6] };
export const bGold = (id: BId, l: number) => id === 'keep' ? KEEP_GOLD[l] ?? 100 * l * l : 40 * l * l;
export const bDust = (id: BId, l: number) => (id === 'keep' ? (l > 5 ? 60 : 20) : 10) * l;
// Ore for level l: common for 2-3, rare for 4-6, mythic for 7-9, legendary for 10.
export const bOre = (l: number, id?: BId): [Rarity, number] | null => id === 'keep' && KEEP_ORE[l] ? KEEP_ORE[l] : l <= 1 ? null : l <= 3 ? [0, 3] : l <= 6 ? [1, 2] : l <= 9 ? [2, 2] : [3, 1];
const KEEP_MIN = [0, 0.5, 2, 5, 15, 45, 90, 180, 300, 480, 720]; // v55: a long game wants long works, and ore, a talent and Minisol now shorten them
export const bTime = (id: BId, l: number) => Math.round((id === 'keep' ? KEEP_MIN[l] : Math.max(0.5, KEEP_MIN[l] / 2)) * 60_000);

// ---------- superpowers ----------
// Every superpower is data over a few effect kinds, so forty heroes do not need forty pieces of code.
export type PKind = 'burst' | 'cone' | 'fan' | 'zone' | 'summon' | 'shield' | 'control' | 'dash' | 'heal' | 'buff';
export interface Power { name: string; text: string; cd: number; kind: PKind; v: number; r?: number; t?: number; n?: number; passive: string; /** also heals */ heal?: true; /** the zone moves with the hero */ near?: true }
export const POWERS: Record<string, Power> = {
  bor: { name: 'Second Arm', text: 'Slams the ground: everything close by is thrown back and stands stunned. Best when you are surrounded.', cd: 14, kind: 'burst', v: 3, r: 150, t: 1.5, passive: 'Gear power +10%' },
  hnat: { name: 'Chimney Blaze', text: 'Leaves burning ground behind for 6\u00a0s. Run in circles and let the pack follow you through it.', cd: 16, kind: 'zone', v: 0.4, r: 70, t: 6, passive: 'Burn damage +20%' },
  ostap: { name: 'Twin Hammers', text: 'Both hammers at once: every blow counts double for 8\u00a0s. Save it for a guardian.', cd: 20, kind: 'buff', v: 2, t: 8, passive: '+15% damage to elites' },
  lira: { name: 'Overclock', text: 'Lightning jumps from foe to foe, up to six of them. Best against a crowd.', cd: 12, kind: 'fan', v: 2, n: 6, passive: '+1 chain on attacks' },
  mia: { name: 'Signal Jam', text: 'Everything near you moves at less than half speed for 4\u00a0s. Use it to break out of a corner.', cd: 15, kind: 'control', v: 0.6, r: 260, t: 4, passive: 'Enemy shots 15% slower' },
  vira: { name: 'Rewrite', text: 'Turns up to eight foes into glyphs that burst. The strongest answer to a full hall.', cd: 26, kind: 'burst', v: 2.5, r: 330, n: 8, passive: 'One free card reroll per run' },
  wren: { name: 'Volley', text: 'Twelve bolts at once in a wide fan. The closer the foes stand together, the more it hits.', cd: 12, kind: 'fan', v: 1.2, n: 12, passive: '+15% crit chance' },
  danka: { name: 'Wolf Call', text: 'A wolf fights beside you for 10\u00a0s and picks its own prey.', cd: 20, kind: 'summon', v: 0.8, t: 10, n: 1, passive: 'Summons last 30% longer' },
  vixen: { name: 'Harpoon', text: 'One harpoon through everything in a line, five times as hard as a normal shot. Line them up first.', cd: 15, kind: 'cone', v: 5, r: 420, passive: 'Rare drop chance +5%' },
  eos: { name: 'Hear the Ore', text: 'Pulls every drop in the room to you, and foes give more experience for 10\u00a0s. Use it as a wave falls.', cd: 18, kind: 'buff', v: 1.25, t: 10, passive: 'Ore drops +10%' },
  nyx: { name: 'Foresight', text: 'The next three blows miss you, and each miss strikes back. Step into danger with it.', cd: 18, kind: 'shield', v: 3, passive: '5% chance to dodge' },
  alder: { name: 'Rootgrip', text: 'Roots every foe on the screen for 3\u00a0s and heals a quarter of your health. Your way out when it goes wrong.', cd: 28, kind: 'control', v: 1, r: 9999, t: 3, passive: 'Revive once a run at 40%', heal: true },
  tor: { name: 'Door Wall', text: 'Nothing can hurt you for 6\u00a0s. Stand your ground and keep striking.', cd: 16, kind: 'shield', v: 99, t: 6, passive: 'Health +20%' },
  bohdan: { name: 'Bell Toll', text: 'One toll of the bell hurts and stuns everything around you for 2\u00a0s.', cd: 14, kind: 'burst', v: 1.5, r: 220, t: 2, passive: 'Reflect 10% of damage taken' },
  kael: { name: 'Last Stand', text: 'For 8\u00a0s you take less than a third of the damage, and half of every blow goes back. Let them come.', cd: 24, kind: 'buff', v: 0.3, t: 8, passive: 'Health +40%' },
  olena: { name: 'Field Dressing', text: 'Heals a third of your health over 3\u00a0s. Use it early, before the last drop.', cd: 18, kind: 'heal', v: 0.35, t: 3, passive: '+1 health a second' },
  ruzha: { name: 'Bee Swarm', text: 'Bees sting three foes at a time for 8\u00a0s while you keep your distance.', cd: 20, kind: 'summon', v: 0.5, t: 8, n: 3, passive: 'Heal pickups +30%' },
  marta: { name: 'Lightstitch', text: 'Ties five foes together for 6\u00a0s: whoever you strike, the others feel most of it.', cd: 20, kind: 'zone', v: 0.6, r: 200, t: 6, passive: 'Heal pickups +50%' },
  pylyp: { name: 'Spider Drone', text: 'A drone shoots for you and gathers what falls for 15\u00a0s.', cd: 20, kind: 'summon', v: 0.6, t: 15, n: 1, passive: 'Pickup radius +40%' },
  yevka: { name: 'Bellows Blast', text: 'A gust of forge wind hurts everything around you and throws it far back.', cd: 12, kind: 'burst', v: 1.5, r: 200, passive: 'Strike zone in the Forge +5%' },
  taras: { name: 'Quench', text: 'Freezes every foe on the screen for 2.5\u00a0s. A free moment to strike or to run.', cd: 22, kind: 'control', v: 1, r: 9000, t: 2.5, passive: 'Frozen enemies drop ore 10% more' },
  zoryana: { name: 'Shardfall', text: 'Five shards fall from the sky on the nearest foes, each four times as hard as a normal blow.', cd: 25, kind: 'fan', v: 4, n: 5, passive: 'Her gear counts 20% stronger' },
  kit: { name: 'Wire Mines', text: 'Leaps away and leaves four mines that burst under whoever follows.', cd: 14, kind: 'dash', v: 2.5, r: 160, passive: 'Pickup radius +15%' },
  myron: { name: 'Live Wire', text: 'Lightning runs around you for 6\u00a0s and burns whoever comes close. Stay near them.', cd: 18, kind: 'zone', v: 0.6, r: 170, t: 6, passive: '+10% crit chance', near: true },
  lesya: { name: 'Glyph Lock', text: 'Runes lock every foe near you for 3\u00a0s. Good against those who charge.', cd: 16, kind: 'control', v: 1, r: 260, t: 3, passive: '+20% damage to elites' },
  yarko: { name: 'Snare Field', text: 'Snares hold every foe around you for 3\u00a0s. Step back and shoot.', cd: 16, kind: 'control', v: 1, r: 230, t: 3, passive: 'Speed +10%' },
  bila: { name: 'Owl Sight', text: 'For 8\u00a0s every shot lands half as hard again. Save it for a guardian.', cd: 22, kind: 'buff', v: 1.5, t: 8, passive: '+15% crit chance' },
  vovk: { name: 'Pack Howl', text: 'Three wolves fight beside you for 12\u00a0s and keep the pack off you.', cd: 26, kind: 'summon', v: 1, t: 12, n: 3, passive: 'Summons last 30% longer' },
  zina: { name: 'Dark Leaves', text: 'Dark leaves circle you for 8\u00a0s: whoever comes close slows down and loses health.', cd: 16, kind: 'zone', v: 0.3, r: 220, t: 8, passive: 'One free card reroll per run', near: true },
  iryna: { name: 'Mirror Twin', text: 'A reflection fights beside you for 8\u00a0s, with blows of its own.', cd: 20, kind: 'summon', v: 0.6, t: 8, n: 1, passive: 'Superpower comes back 8% faster' },
  svit: { name: 'Lantern Bloom', text: 'One burst of light hits everything on the screen six times as hard as a normal blow. Keep it for the worst moment.', cd: 30, kind: 'burst', v: 6, r: 9000, passive: 'Heal pickups +30%' },
  stepan: { name: 'Millstone', text: 'A millstone rolls ahead and crushes everything in a line.', cd: 12, kind: 'cone', v: 3, r: 420, passive: 'Health +20%' },
  halyna: { name: 'Palisade', text: 'A wall of stakes stops every blow for 5\u00a0s. Nothing gets through.', cd: 20, kind: 'shield', v: 99, t: 5, passive: 'Health +30%' },
  fedir: { name: 'Splint Up', text: 'Heals a quarter of your health at once, and you run faster for 8\u00a0s.', cd: 15, kind: 'heal', v: 0.25, t: 8, passive: '+1 health a second' },
  lada: { name: 'Moss Bed', text: 'A bed of moss slows whoever steps on it and drains them. Lay it where they come from.', cd: 22, kind: 'zone', v: 0.4, r: 200, t: 8, passive: 'Heal pickups +50%' },
  ivo: { name: 'Grapple', text: 'A hook pulls you out of trouble, and three bursts go off where you pass. Ready again very soon.', cd: 9, kind: 'dash', v: 2.5, r: 240, passive: 'Speed +10%' },
  orysia: { name: 'Smoke Lantern', text: 'Smoke hides you: the next four blows miss.', cd: 16, kind: 'shield', v: 4, passive: '8% chance to dodge' },
  mykyta: { name: 'Tunnel', text: 'Goes under the ground and bursts out: everything around is hurt and stunned.', cd: 18, kind: 'burst', v: 3.5, r: 160, t: 1, passive: 'Ore drops +15%' },
  oles: { name: 'Nightwalk', text: 'Twelve shadow blades fly out at once in a wide fan.', cd: 22, kind: 'fan', v: 1.5, n: 12, passive: '+10% crit chance' },
  sava: { name: 'Chalk Dash', text: 'A quick dash that leaves three marks behind, and each explodes. Ready again soon.', cd: 10, kind: 'dash', v: 2, r: 240, passive: 'Speed +10%' },
};

/** What people call a hero: the first name, or both words where the first is only a title (Old Vixen, Mother Eos). */
export const shortName = (n: string) => { const w = n.split(',')[0].split(' '); return /^(Old|Mother|Little|Sister|Unit)$/.test(w[0]) ? w.slice(0, 2).join(' ') : w[0]; };
