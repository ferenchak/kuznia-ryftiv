# How the recorded sounds and tunes were made

ElevenLabs, 2026-12-25, with the owner's yes for up to 12,000 credits. Sound effects v3 (prompt influence 0.5 to 0.6, two to four takes each), Music v2.5 (instrumental). Raw takes are not in the repository. `cut.py` picks, trims and levels the fight's takes, `beds.py` the air of places, `../music58/loop.py` finds where a tune can go round and cuts it. The `reel` cue is still the calculated one from `synth.py`; so are the first versions of all others.

## Sounds

- `ambforge`: Forge interior ambience: deep furnace fire roaring softly, embers crackling, distant hammer on anvil, chains, no voices, no music, seamless
- `ambhall`: Ambience of a vast underground stone hall, low airy draught, distant drips, faint crackling torches, deep resonance, no music
- `ambtemple`: Temple interior ambience: vast holy stone nave, faint distant choir hum, candle flames, slow air, soft energy shimmer, no melody, seamless
- `ambtown`: Ambience of a busy medieval town square on a windy height, distant blacksmith hammer, faint crowd murmur, water, soft wind, no music
- `blade`: Steel longsword slash, sharp quick whoosh with a thin metallic ring, dry, close-mic, single swing
- `bow`: Crossbow firing, hard wooden string snap and fast arrow whoosh leaving, dry, close-mic, single shot
- `crit`: Devastating critical hit, deep punch with a bright steel clang and bone crack, very punchy, single impact
- `dagger`: Knife throw whoosh, fast sharp bright blade slicing air past the ear, loud, close, single, dry / Small throwing knife flicked through the air, very short crisp swish, dry, close-mic
- `dbeast`: Beast monster dying, short hoarse guttural yelp cut off, then a body thud on stone
- `dbig`: Gigantic monster death roar, long agonised bellow falling in pitch and fading to a gurgling breath, in a huge stone hall
- `dbug`: Giant insect dying, shrill screech breaking into clicking, then shell crunching on stone
- `dghost`: Ghost dissolving, short breathy wail sucked away into silence with a faint icy shimmer / Wraith dying, ghostly hollow wail that starts at once and falls in pitch, fading into airy whispers, eerie, short
- `dshard`: Crystal creature shattering to pieces, sharp crack then shards falling on a stone floor
- `dslime`: Slime creature bursting, thick wet pop and gooey splatter on stone
- `dstone`: Stone golem collapsing, deep crack then heavy rocks crumbling onto the floor
- `fallbig`: Colossal armoured body crashing onto a stone floor, massive thud, metal rattle and rubble settling
- `fallen`: Hero defeated, armour collapsing on stone followed by one deep mournful bell toll fading in a cathedral
- `fgrowl`: Medium sized monster growl, low raspy threatening snarl, short, close
- `flame`: Large ritual bonfire flaring up, deep roaring ignition with embers crackling
- `flask`: Glass flask thrown hard, tumbling air whoosh with a little liquid slosh, dry, single throw / Loud heavy tumbling throw whoosh, bottle of liquid spinning through air with a glug, close microphone, single, dry
- `fshot`: Monster spitting a glob of dark energy, short wet hiss and dull whoosh, single shot
- `glass`: Glass flask shattering on stone with a wet acid splash and short fizz, close-mic
- `hammer`: Heavy war hammer swung fast, thick air whoosh ending in a dull iron thud, dry, close-mic, single swing
- `hflesh`: Weapon striking leathery hide, short meaty punch impact, dry, close-mic, single hit
- `horn`: Medieval war horn, one long proud low call across a wide valley
- `hshell`: Blow on a giant beetle shell, short hollow chitin crunch, dry, close-mic, single hit
- `hstone`: Loud punchy rock impact, hard hit cracking stone with small chips flying, video game hit sound, single, close, dry / Pickaxe striking hard crystal rock, short sharp crack with small chips flying, dry, single hit
- `level`: Level up chime, quick rising harp and glass bell run ending on a bright warm chord
- `march`: Small group of armoured soldiers marching away on stone, steady boots and light armour clinks, fading
- `orb`: Magic orb launched, soft airy burst with a warm glassy hum rushing away, short, single cast
- `pfire`: Huge fire blast, roaring burst of flame with a deep whoomph and crackling tail
- `pice`: Ice magic burst, sudden freezing crackle spreading fast and sharp ice spikes breaking out
- `pistol`: Energy pistol shot, punchy electric snap with a short low kick and tiny sizzle, single shot, dry
- `plight`: Holy healing light spell, warm rising choir-like shimmer with soft crystal bells
- `psteel`: Many steel blades whirling at once, fast metallic whooshes ending in one ringing clash
- `pstorm`: Lightning strike close by, violent electric crack with a sizzling arc and short thunder
- `pvoid`: Void portal implosion, air sucked inward with a reversed whoosh into a deep hollow boom
- `rise`: Creature climbing out of a stone floor, grinding slab and trickling gravel, soft dark whoosh
- `roar`: Enormous boss monster battle roar, deep furious bellow with rough throat, echoing in a huge stone hall
- `rune`: Stone rune igniting, short crackle and a low resonant bell-like magic pulse, single cast
- `slam`: Giant fist slamming a stone floor, heavy boom with cracking slabs and a short rumble
- `step`: One single footstep of a leather boot on dry stone, soft and short
- `ward`: Energy shield deflecting a hit, bright glassy ping with a short humming ripple
- `win`: Short triumphant medieval victory fanfare, bold brass horns, drum hit and shimmering bells, D major
- `wound`: Armoured warrior taking a hard blow, dull plate armour thump with leather creak, no voice, single hit

## Tunes
All instrumental, medieval instruments with far-future synths. Seven first tunes: `town` 76 BPM D dorian, warm folk; `run` 112 D minor, driving dark fantasy; `deep` 96 C minor, ominous and low; `guardian` 132 E minor, epic boss battle; `temple` 58 A minor, sacred and slow; `raids` 88 G dorian, adventurous march; `duel` 140 A minor, fast arena. Second recordings in the same tempo and key, so two can take turns:
- `town2`: a mining town at dusk beneath a violet rift, nyckelharpa with a wistful, singable melody over plucked bouzouki and soft frame drum, cello drone, glassy synth pads, a warm lift with hurdy-gurdy in the middle.
- `run2`: running battle through crystal tunnels, galloping low strings and taiko, a distorted hurdy-gurdy riff, anvil on the off-beat, pulsing analog bass, brass answers; the middle strips down to drums and a glass choir.
- `guardian2`: an ancient machine-god of stone and starlight wakes, war drums, chugging strings, wordless male choir, a climbing three-note brass motif, church bells, a tense break with ticking strings.
