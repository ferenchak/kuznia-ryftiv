# Where things live

- `main.ts`: the shell (top bar, dock, routing), the Town, the Rift screen, the Forge and all button bindings.
- `state.ts`: the save. Its shape, a fresh one, fixes for older saves, `save()`. New saved fields go here, with a default for old saves.
- `data.ts`: heroes, recipes, rifts, buildings, chapters and help texts. Balance numbers and words live here, not in the screens.
- `raids57.ts`: the Raids page (map, party, raids that are out) and their hauls; `combat.ts` the guardian fight, `road.ts` a question from the road, `prizes.ts` the first win of a day.
- `runsetup.ts`: the sheet before a run: kind of run, hero, floor, power asked
- `notices.ts`: the small notices: queue, pictures, gains, one button; an answer to a tap goes before news, and a notice with a button leaves once its job is done elsewhere
- `cards.ts`, `icons.ts`: pictures by name, hero cards, line icons. `pages.ts`: Book, Story page, Help. `guild.ts`: guild level, name, crest, portrait, Profile.
- Screens with their own file: `market`, `heroes-grid`, `inventory`, `vaulthall`, `relics`, `neighbours`, `riftscreen`, `forge35`, `chest35`, `gifts`, `duels`, `grow`. They reach the shared helpers through `ctx.ts` (`G`).
- Heroes by rarity: `skills.ts` (the six skills, numbers), `skillview.ts` (ladder, raising a hero), `perks.ts` (what weapons do).
- Names follow the hero's or monster's people (`HERO_KIN` in `data.ts`): dwarves, elves, orcs, machines and so on; never Ukrainian. Legends: `legends.ts` (the seven, their gifts); they drop only from the Hero chest, any other hero can be raised to Legendary.
- 3D heroes: `model3d.ts` loads the class model, `herolook.ts` dresses it as that hero (heads, colours, props), `herourl.ts` names the look, `weapons3d.ts` the weapon.
- Endless: `endless.ts` (weekly prizes, which wave a run starts at), waves and halls in `rooms.ts`, the run itself is `rift.ts` with `endless` on.
- Economy: `refine.ts` (four ores of one rarity melt into one of the next); `art-src/balance/sim.mjs` plays 60 days of it, run it after changing any price (`v53 flow` against `flow` compares the purse before and after v55).
- `guardfx.ts` (guardians' strikes), `wordcache.ts` (numbers over the fight, drawn once and reused), `avatars.ts` (where each hero's face is on their picture; use `faceImg` for any small portrait).
- The run: `rift.ts` (rules), `foeai.ts` (how foes think), `room3d.ts` and `roomlife.ts` (the room), `foes3d.ts` (figures), `powerfx.ts` and `arts.ts` (looks of superpowers; skills that work by themselves), `auras3d.ts` (rings, circles, domes of light), `twists.ts`, `rooms.ts`.
- The Town: `town2d.ts` (painting, plots, labels), `photoplaza.ts` (the photographed buildings that move; sizes and motion in `photos.json`, made by `art-src/town45`; its colours are in `colour.py`, raise `?v=` on /img/v45 after a change), `towntypes.ts` (what main.ts may ask of it). Story player: `storyplayer.ts`, voice timings `storyvoice.ts`.
- The chest: `chestreal.ts` (the realistic chest and its stone, `art-src/chest44`), `chest35.ts` (the opening). The Forge: `forge3d.ts` moves photographed layers (`art-src/forge44`), `forge35.ts` is the screen. Icons: `art-src/icons44` cuts them from sheets on flat grey. Fonts: Almendra for titles, Exo 2 for the rest (`fonts.css`).
- Pictures and models come from `art-src/`; each folder says how its files are made.

A new screen: its own file, HTML out of a function that reads the save, buttons bound in one `bind…` function, one line in `main.ts`. A finished picture or model that changes needs a new `?v=`, because the server lets browsers keep files for a year.

Styles: each screen's file, then `v40.css` and the newest `v4x.css` last. The compiler refuses unused code (`noUnusedLocals`), so what is no longer called has to go.

## v47: rooms, heroes and the altar
- `rooms47.ts` + `v47.css`: each screen is one photographed hall (`public/img/v47/<room>-tall|wide.webp`). Things stand in the hall at measured points, with their own shadow and light. Never lay a cut-out over a blurred backdrop.
- `chest35.ts`: the chest opens on the Temple's own altar. `SPOT` holds the altar's place in each picture, `aim()` moves picture and chest as one camera. The `altar` pictures are the Temple without its chest (`art-src/heroes47/altar.py` lines them up pixel for pixel).
- `chest-<kind>[-open].webp`: stills of the same model for phones without 3D (`art-src/chest44/altar-stills.sh`).
- Files in `/img/v47` are cached for a year: raise `?v=` when one changes.

## v50: the galaxy, guild seasons, Minisol and the pace of growth
- `worlds.ts`: thirty worlds under six stars (one floor each); `rooms.ts` holds the advised power up to floor 30. In `rift.ts` `depthVt()` sets how fast foes harden with depth, so advised power means the same thing on every floor.
- `galaxy.ts` + `v50.css`: the star map. The galaxy, one star system, or a flight between them. `place()` stands the worlds by their real order and size, `placeSky()` fits the galaxy between the header and the card. Opens with the second world.
- `season.ts`: the weekly guild season. Light (rooms, guardians, Endless waves, paid duels) sets the place, the first three hang banners, three banners take the star, a held star pays daily. A week only rolls forwards. The other guilds are run by the game; everything is kept in the save.
- `premium.ts`: Minisol buys only upgrades. 500 a week can be bought, the rest is won. Energy refills cost Rift Dust.
- One building first: `PLACES`, `placeOpen`, `placeShown` in `main.ts`. New guilds start with the Keep, each other place comes with its own card. Older saves keep all they have (`flags.staged` is only on new ones).
- Art: `public/img/v50`, cut by `art-src/galaxy50/cut.py`.

## v49: photoreal foes and guardians
- `foes3d.ts`: the 27 moving figures keep their shapes and motion and wear a painted sheet each (`public/img/v49/foe-<art>.webp`, `-s` for phones): five views projected on the body. The skin (made in `art-src/foes/whole/skin.bin`, then cut with the shapes into one file a figure by `art-src/foes/split.py`, v105) holds, for every corner, its share of each view and a flat colour where no view reaches.
- Made by `art-src/foes49/views.html` (the views), a repaint of each sheet, then `art-src/foes49/paint.py` (lines the paint up, evens the light, tints look-alikes in `TINT`). Raise `SKIN_V` or `V` in `foes3d.ts` when those files change.
- Loading: `floorArts()` in `rift.ts` names a floor's figures; the cover waits for the first room's sheets, all under one deadline (`wait()` in `room3d.ts`). The old flat sprites are only for devices without WebGL.
- `photoplaza.ts` checks each building's frame (`sane()`): iOS can drop a texture silently and WebGL then paints solid black. A bad frame is cleared, the photograph stands in, and the context is rebuilt.

## v48: photographed battle halls
- `halls.ts` (no three.js): which floor has which of the six halls, their pictures and light. `hall48.ts` builds one: the deck is a single photograph from above, the gate wall one from the front, the two leaves are cut from the same picture. `room3d.ts` lights it and stands cover in it; `roomlife.ts` runs light through the carved channels.
- Cyan in a hall picture means rune light and nothing else: the shader finds it and gives it the hall's colour.
- No drawn outlines on heroes, foes or things. What separates them from the stone: a deck kept darker than the figures, a dark foot under everything, and a dark edge on every floor ring and warning.
- `?debug3d&hall=glass` shows any hall. Pictures are cached for a year: raise `V` in `halls.ts` when one changes. Art scripts: `art-src/halls48`.
- A scene never opens on an older stand-in: `warmNext` and `warmFloor` (main.ts) fetch the next scene ahead of the tap.

## v51: worlds are shards of rock, 50 improvements
- **Shards**: `public/img/v51/<star>-<1..5>.webp` (640 px) and `-s.webp` (256 px); each shows the place of its fight. `worldShard()` in `worlds.ts`; `place()` in `galaxy.ts` sets size and names. Originals and `cut.py`: `art-src/shards51` on the project disk.
- **Star laws** (`rift.ts` `LAWS`): from the third star each has one rule, told in the first room; its guardians get a second wind at 40% health.
- **Pace**: `runPay()` and `raidPay()` (`econ55.ts`: what a run or raid of today still pays), `runOre()`, `taskGift()`, the Keep's ember (`emberCost`), the day's repeat chest. `art-src/balance/sim.mjs` carries the same numbers, except the ore odds.
- **Tasks**: three a day from a pool of nine (`TASKS` in `main.ts`).
- **Save as text**: `saveText`/`putSave` in `state.ts`. Input is stripped of markup and checked; the old save stays under `<key>:bak`; the wallet is never in the text.
- **Styles**: `v50.css` belongs to the lazy star map, `v51.css` to the rest.
- The open-field mode is gone from `rift.ts`: every run is rooms.
- Test hook: add `?debug3d` only after the run has started to get `__run` in a paid run.

## v52: heroes worth keeping
- `flames.ts`: all the rules. Since v83 there is one: whoever burns gives fire by rarity (`FIRE`: 1, 2, 4, 8, 16) and the fire they carried; flames light at 1, 3, 6, 10 and 16 (`AT`), whatever the hero's rarity. See section v83.
- `pyre.ts`: the hall, the choice, the burning. The save is written before the show starts. The button is held (`longPress`), twice as long for a Mythic or a Legendary.
- `bound(h)`: Founders and hired blades never burn. The oath of v52 is gone.
- `holder.ts`: the record on the hero card, the roll, the plate (a picture drawn on a canvas). `voices.ts`: what a hero says when tapped.
- In a run (`rift.ts`): second flame heals 4% at every door, third keeps the superpower ready, fourth hits 12% harder, fifth gets up once at half health. None of it counts in duels.
- No text in the game promises tokens or a drop. Art: `public/img/v52/`, cut by `art-src/pyre52/cut.py`.

## v53: exactly ten thousand
Canon: the Rift's heart beat 10,000 times in the night the capital fell; every beat kept one of forty people as they were at that moment. A number is one beat plus one person. Heroes without a number are Founders.
- `shared/places.mjs`: who stands at each number (frozen, never change it). `shared/night.mjs`, `night.ts`: the moment of a beat. `people.ts`, `peopletext.ts`: name, home, mark, vow, memory. `cast.ts`: the look.
- `ledger.mjs` (server) and `ledger.ts` (client): the shared devnet record. One replica only; files in `/data/ledger`. `/api/ledger/status` answers 503 when the record closed itself after a failed write. `secrets.json` there is private, back the folder up as a whole.
- A Hero chest: `calling.ts` asks `callThree()`, `reveal53.ts` shows three, `choose()` settles it. An open call waits 48 hours and costs no second key.
- `ten.ts` the wall of ten thousand, `ashbook.ts` the book of ash and the thirty, `recordsheet.ts` first-age claims (30 days from the opening of the record).
- `hire.ts` heroes for a day (heroes are never sold), `posts.ts` keepers of buildings, `muster.ts` five seats a week, `letters.ts`, `chronicle.ts`, `rivals.ts`.
- `share.mjs`: `/hero/<rarity>/<n>`, `/hero/day`, link previews; its words come from `share/words-entry.ts`, bundled to `build/words.mjs` by `npm run build`.

## v54: living powers and the reels
- `powers54.ts`: the 34 powers of a run (name, rarity, levels, lines, pairs), the odds of a card, `pickPower`. No card is only a number; each is something you see.
- `live54.ts` runs them, `lights54.ts` draws their light. Stage: `/art-src/powers54/stage.html?debug3d&powers=ring,frost:3`.
- `picks54.ts` + `picks54.css`: the choice turns like reels. The result is drawn first, the show never changes the odds. Rare is struck again once, Mythic twice, Legendary three times with the whole screen in gold. First tap ends the show, the next one chooses. Reduced motion: no show. Stage: `/art-src/powers54/picks.html?ids=orb,stars,phoenix`.
- Pictures: `public/img/v54/pw/<id>.webp` and one sheet for the reels, cut by `art-src/powers54/cut.py` from nine painted 2x2 sheets.
- In a test run `&offer=ring,chain,wyrm` sets the first choice.

## v55: the economy and the arena
- Seven resources, each with a use and a burn: energy, gold, Rift Dust, ore, key, Laurels, Minisol. `purse55.ts` is the sheet a tap on any of them opens (next step, uses, sources, today's limit).
- `econ55.ts`: the day's soft limits. Runs pay in full 6 times, half 6 times, then a tenth; raids in full 6 times, then a quarter. Runs are never refused and records always count. Day counters go through `sameDay`/`newDay` in `state.ts`, which only move forward.
- `exchange55.ts`: gold to Minisol, one way, 200 each for ten a day, 400 for ten more, inside the weekly stock of 500. Minisol pays for the rarest: the fifth flame (300), a Legendary piece (60).
- Talents: nine, among them building speed, cheaper calls and more fire. Ore can be stoked into a building (30 minutes each, 5 a day) and feeds the Keep's ember.
- `arena55.ts`: PvP as its own tab. Five counted fights a day against rivals the game leads, Laurels 10/15/25, 3 for a loss, 0 for giving up; the shop is the only place that takes them. Seals add 1 power each, up to 10 a hero.
- Numbers: `node art-src/balance/sim.mjs` (v55 rules), `v53` for the old ones, `flow` for the purse by day.
- Minisol is a game number on devnet. Gold and deeds live in the browser, so nothing here may be tied to a token with value before the server counts them.

## v55: languages
The game goes on writing English. `src/lang/lang.ts` turns every text that appears into the chosen language before it is painted and keeps the English one next to it, so a switch in the profile works at once. English loads nothing extra; every other language is one file, fetched when it is chosen. A first visit is English unless the browser asks for a finished language; `?lang=de` tries one out.
- **A new or changed text:** write it in English as always, then run `node src/lang/extract.mjs`. It adds the text to `src/lang/en/`. Translate it in the same file name under every other language; `npm test` names what is missing. A hole is `{0}`, a plural is `{0} {0|foe|foes}` (three forms for uk and pl, two for the others; the form does not print the number, so write `{0}` in front), `{-|…}` takes the number that stands before the text. The full format is in the head of `src/lang/books.mjs`.
- **A new language:** put its code and its own name in `LANGS` (`lang.ts`), copy the files of `src/lang/en/` to `src/lang/<code>/` and put your text in the place of every value (in `en` a value only says where the text is used). It shows up in the profile by itself once nothing is missing. In `match.ts` add how it writes quotes and joins (`JOIN`), its ordinals (`NTH`) and, if it has more than two plural forms, `FORMS`. Then look at the screens at 360 px: prefer a shorter word, use `lang.css` only when there is none.
- **Kept as they are:** names of people and places, and what the player typed. Wrap a typed name in `asIs()` (`guildName()` does it), or put `translate="no"` on its element.
- A text the book does not know stays English as a whole. The server pages `/hero` and `/record` are English for now.

## v56: the top bar and the dock
- `bar56.css`: the purse tray (all seven resources in one row from 360 px, `purseHTML` in `purse55.ts`) and the seven-bay dock (Market is the last bay; bays are as wide as their words). On a phone the wallet button is on the Guild page and in the Market.

## v57: one hero a chest, five seats, raids by party
- `calling.ts` holds the rule: a Hero chest brings one hero; a guild has five seats for numbered heroes, opened by the Keep at levels 1, 3, 5, 7 and 10 (`SEATS`); each of the first five costs 10 Guild keys, later ones 30. A burning in the Pyre frees a seat. Heroes from before v57 (`old57`), the founder and hired blades take none. The record still draws up to three numbers (`RULES.pick`, so old lines replay the same) and `ledger.mjs keep` always gives the first.
- `vaulthall.ts` + `temple57.css`: the Temple. Three chests stand in one picture (`altar` room), the chosen one on the altar; `chestCeremony` in `main.ts` starts on the same picture. Gear and Resource chests won in play open free, any other for one Guild key.
- `raids57.ts`: a rift asks for 1, 3 or 5 heroes and a power (`RIFTS` in `data.ts`). One hero may bring a question from the road; a party of three or five fights the guardian on return, and a lost fight pays a third. `prizes.ts` gives the prize of a day's first win. Hired blades (`hire.ts`) fill empty places.
- `combat.ts` + `clash57.css`: the fight fills the screen. The guardian says its next move, the best answer is lit. `public/img/v57/guard-*.webp` are cut from the photoreal foe sheets of v49.
- `market.ts`: Buy and Sell. Rewritten in v94, see "The 60 rounds".
- A keeper of a building (`posts.ts`) runs and raids like anyone.

## v58: sound and falling
- `cues.ts`: every cue, its takes, loudness, how many may sound at once and what gives way (`rank`). `sound.ts`: the engine (effects bus, music bus, limiter, mute, two loudness levels, `dip` of the music under big moments, `duckMusic` under the narrator). `music.ts`: one tune at a time, streamed; passes cross on the beat over `seam` seconds. `fightsound.ts`: what each foe is made of, which weapon, which power. `soundset.ts`: the two sliders.
- The fight's sounds and the ten tunes are recordings (ElevenLabs, prompts in `art-src/sfx58/prompts.md`). `art-src/sfx58/cut.py` trims and levels the takes to the loudness `cues.ts` is mixed for, `beds.py` makes the air files, `art-src/music58/loop.py` finds where a tune goes round and prints `FILES` for `music.ts`. After replacing a file raise `V` in `sound.ts` or `music.ts`. The calculated first versions (`synth.py`, `score.py`) stay as sources; only `reel` still uses one.
- The Town, a run and a guardian have two recordings that take turns; the others go back to `back` inside their own file. `air.ts`: a quiet bed under each place (Town, Forge, Temple, caves) on the effects bus.
- Tunes by place: `TUNE_OF` in `main.ts`; a run asks for `run` (floors 1 to 5) or `deep`, a guardian for `guardian`, a duel for `duel`.
- Deaths: `dying()` in `foes3d.ts` says how each body goes down; `deaths58.ts` when it meets the floor (dust, shake and thud in `landed58`, rift.ts). Hits rock a body on a spring. The hero and a duel's rival fall by `fall()` in `hero3d.ts`.
- Tests can set `globalThis.__heard = []` before the page loads to get the list of cues, `__tune()` and `__skip(second)` for the music, `__air()` for the bed.

## v61: a clan with real people
- `clanhost.ts` counts shared clans, with the rules of `clan60.ts`; `share/build.mjs` packs it into `build/clanhost.mjs`, `clans.mjs` serves it at `/api/clan/<op>` (questions signed with the base's key, as for the record) and keeps `clans.json` next to the ledger. If it fails to open, only shared clans are closed.
- The server counts seats, strikes, gifts, rift influence, the boss, the stores and the cup. It takes on trust how hard a strike was (two usual ones at most) and how strong a squad is (within bounds). So nothing of value may hang on a clan until heroes are counted on the server.
- Weeks are UTC. The cup is fought at `ROUND_AT` by the squads as they are then, with a seed, so `battle5` can show a fight again step for step (`replay`). A clan founded after Friday has no cup until the next week. The game's commanders keep the empty places; the boss is measured for the people there on Monday.
- `clannet.ts` asks one question at a time, keeps what had no answer (`todo`) and pays each prize once (`paid`). `clanhall61.ts` is the page; its parts come from `clanhall60.ts` through `Board`. `/?clan=CODE` is the invitation.
- Names come from two lists (`names61.ts`): no free text, nothing to moderate. They are not translated.

## v76: the heroes of v47 are back
- Pictures are `public/img/v47/h` again (`?v=1`) with the painter that belongs to them (`castpaint.ts`: metal, cloth, light), because the battle models (`herolook.ts`) were made after them: the card and the run must show the same person. The v60 pictures stay in `public/img/v60/h`, unused; what the v60 section says about pictures and `castpaint.ts` is history.
- A new look for a hero goes in only together: picture, face, battle model, weapon and moves.

## v60: heroes in their own colours
- All forty are painted anew (the last 17 came with v62). `cut.py`: `WIPE` takes away a neighbour's light, `CLOSE` closes gaps the key ate into grey steel, `BEAM` draws a lamp's beam anew, `HARD` keeps only what is solid.
- Roles: `clash5.ts` (`ROLE`, `ROW`) holds the numbers, `roles60.ts` the marks and words. `five()` stands heroes by role until the player orders them by hand (`S.ord5`).
- Survival (once Endless): `survival60.ts` has the rules by the minute (strength, crowd, guardians), `rift.ts` runs one hall with `nextMinute()` and `surviveTick()`, `endless.ts` the ladder of prizes. The record is `hold.surv`, in seconds.
- Clan: `clan60.ts` is pure and seeded by clan and week, so every device sees the same eight commanders; `clanhall60.ts` is the page and the save (`S.clan`). Damage is counted in usual strikes of the player's own squad, so the boss fits any strength. A strike pays its base influence as it begins; leaving a cup fight is a loss. `?debug3d&clanday=5.4` shows another day of the week. The eight are run by the game: real players need the count on the server first.
- Pictures: `public/img/v60/h/<id>.webp` (big), `-sm`, `f-<id>` (face). Cut from sheets of three with `art-src/heroes60/cut.py` (`KEEP` and `FILL` save grey feathers and plates that look like the background), faces with `faces.py`, which prints the `FACE` table of `castpaint.ts`. A changed picture needs a higher `?v=` in `avatars.ts`, `cast.ts`, `cards.ts` and `share.mjs`: they are cached for a year.
- `castpaint.ts`: a number changes only the bare metal, the finish of the hero's own colours and the light. Skin, hair, paper and leather keep their colour. A hero with no light of their own (no row in `GLOW`) gets a rim of it on the left edge.
- `marshals60.ts`: the land and tale of each of the forty, on the hero card under the name.
- Chapter `charge` ("The charge") has no recording: `isRead()` in `storyplayer.ts` times it by reading speed, hides the voice button and leaves the music alone.
- The 3D view on the hero card is off (`SEEN3D` in `heroes-grid.ts`) until there are models made after the new pictures. Runs still use the older models.

## v59: the squad of five
- **Rules** `five59.ts`: `S.five` (up to five hero ids in order), `S.off5` (sent off by hand), `hero.guard` (barracks 0 to 10). Free places fill with the strongest; the squad is never empty and never six. `clash5.ts` is the fight without a screen, seeded, tested in `tests/clash5.test.mjs`.
- **Screens** `squad59.ts` (Heroes, first tab), `arena55.ts` (the two squads, shop, booking), `arena59.ts` (the fight). A fight is booked through `over()` at the last blow, before its end picture.
- **Rivals** `duels.ts`: three squads led by the game, as many heroes as the player brings.
- **Pictures** `public/img/v59/` (arena field, five grounds by rarity: `.bg59.t0` to `.t4`), `public/img/v54/pw/` (34 run powers on one stone plate, cutter `art-src/powers59/cut.py`; raise `?v=` when they change).
- **Words**: the player's own place is a base, the five are Marshals in a squad, a guild is only the shared union. The save key `S.guild` keeps its name.

## v62: key shards, tired Marshals, places by the Keep
- `keys62.ts`: ten shards make a key, one key opens one Hero chest. Twelve shards a week, two keys at most, the rest becomes 15 dust. Every source gives through `giveShards(n, once)`; `once` is for prizes won a single time, outside the week.
- `rest62.ts`: a Marshal's first two runs of a day pay in full, two more half, then a tenth. The squad together has two full runs for each Marshal and two for each rest, so swapping heroes brings none. Rest costs dust, twice a day.
- `five59.ts`: places open at Keep 1, 1, 3, 5, 7. A full squad may still call from three places on, then one goes into the Pyre (`calling.ts`, `tooMany`). Barracks take ore, dust and time.
- `econ55.ts` `emberCost`: less dust and more ore than before, because gold and ore used to pile up on a full Keep.
- Numbers: `node art-src/balance/sim.mjs v62 flow` plays sixty days. `tests/econ62.test.mjs` fails when a price in the game differs from the simulation, so change both.

## v63: a new base's first minutes
- `main.ts` `inDock()`: a new base's dock holds the open places and the one that opens next, not seven bays with five locks. `firstRun()`: the how-to card and the line in Town start the first run at once.
- `bar56.css`, end: the line that says what to do next takes the place of "Enter the Rift" at every width. Chapters and the arena notice wait until the first gear is forged.
- `sim.mjs v62 flow` also counts energy, Laurels and Minisol. Laurels stay scarce. Minisol gathers slowly after day 30 for busy players.

## v64: always five on five, and a power of one's own
- `five59.ts` `ring()`: the squad in every fight of squads (arena, clan boss, clan cup). Places without a Marshal are held by recruits: 60% of the average Marshal, no soldiers, in the roles that are missing. `five()` is still only the Marshals.
- `powers5.ts`: what each of the 40 heroes' powers does in the ring, as steps, and the words made from those steps. `clash5.ts` `release()` and `second()` play them. Change a number there and run `tests/clash5.test.mjs`: every hero wins 28 to 72% of even fights, and a squad of one role loses to a mixed one.
- `duels.ts` `PLANS`: rival squads always have two tanks, a support or two and damage dealers. `MULT`: easier, even and harder rivals are won about 85, 55 and 25% of the time without a tap.
- `clan60.ts` `squadOf()`: commanders bring the same roles.
- `data.ts` `POWERS`: texts say what happens and when to use it. The code reads the flags `heal` and `near`, never the words.
- The duel of one against one is gone from the arena. Its code in `rift.ts` (option `duel`) has no caller any more and can be taken out.

## v65: the roads home
- `tales65.ts`: the rules. Each of the forty has three things to do while one of the five Marshals, then a land to join for gold and Minisol (`joinCost`). A joined land gives `LAND_POWER` to every hero of that name and 1% more gold from runs. Saved in `S.roads65` by hero, not by number.
- `talewords65.ts`: the forty tales, each `[kind, how many, why]` three times and an ending. Kinds are counted in `roadStep()` calls: after a run (`main.ts`), a paid arena win (`ARENA.won`) and a raid that is home (`raids57.ts`). `men` and `lvl` are read from the hero.
- `lands65.ts` + `lands65.css`: the box on the Squad page and the hero card, and the map of the Marches. The forty pieces come from `art-src/lands65/pieces.py`; piece number = place in `HEROES`.
- `sim.mjs v62 flow` counts it (`no65` leaves it out): four or five lands in sixty days, building pace unchanged. `tests/road65.test.mjs` keeps the join price equal to the simulation. The Gear chest of the third step is not in the simulation.

## v66: the guild and Sunday's star
- The week: Monday to Thursday the clan's boss, Friday the clan's cup (all four rounds), Saturday the champions of nine clans fight for the master's chair, Sunday the master fights eight guilds for the star.
- `guild66.ts`: the rules without a screen (seats, brackets, prizes in Laurels, light of the other guilds). `guildhall66.ts` + `guild66.css`: the page beside the clan's (`Your clan | Your guild`), save `S.guild66`.
- Shared clans: `clanhost.ts` keeps guilds (`Store.guilds`), up to nine clans by code, moved Monday to Thursday by the chief. Other clans' codes are never sent, only `pub` marks. Fights there are played without a hand, where a tenth more power wins nine of ten, so the game's squads are squeezed by `soft()` and measured by the strongest squad of the guild. By simulation one person alone holds the star about every fifth to seventh week, a full clan that helps about every second.
- `season.ts`: `closeWeek()` closes a week once (`closed`), whoever tells of it; `due` waits for the server's answer. Light sets the seat and the share: 800 all, 50 half the Minisol. A base without a clan is paid as third at best (`ALONE`). Only the star brings a Hero chest.
- `sim.mjs v62 flow` counts it (`no66` leaves it out): building pace unchanged, Minisol held on day 60 about 355 / 908 / 1,468.

## v67: the season of the Centre
- `centre67.ts`: rules and save (`S.centre67`). Seasons of 13 weeks from Monday 2026-12-21; the last week counts twice. Influence: light of runs and the arena (150 a day at most), wins in cups, joined lands, gifts. A guild's week = its light up to 1,500 + the place of Sunday.
- The prize is counted in even parts (`EVEN`): 50% by the guild's influence (no guild for more than 20% of all), 30% by one's own (at most twice the usual), 20% to those with 8 weeks of 100 influence. The other eight guilds follow from the season and their names.
- A finished season waits in `due`; it is paid once (`last`), waits for the server's word of the last Sunday, and goes back into the running season if the clock had only jumped ahead. Late wins of a shared clan count for the week they were won in.
- `centrehall67.ts`: the third page of the clan (`Your clan | Your guild | The Centre`) and the sheet of the share, which also opens after the week's prize on Town and the map.

## v70: every fifth level, nothing idle
- `marks70.ts`: every fifth hero level is a mark, at most six; each makes the superpower 5% stronger. In the ring `steps5(cls, hid, mark)` in `powers5.ts` grows the steps and the words (a power of wards alone also mends the worst hurt a little); in a run it is `spMul` in `rift.ts` (a shield counted in blows comes back sooner). Squads led by the game take the floor of your squad's average (`midMark`), so equals stay equal. `RULES` is 70: older shared fights are not replayed.
- The Goals sheet has "Standing idle" (`idleNow()` in `main.ts`): a free builder, raid, barracks, a full patrol, full energy. A start that spends always shows its price (`costLine`).
- One of the day's tasks can be swapped once a day (`swapFor`, `Daily.swap`). A run's last page shows the nearest unfinished aim, from 60% on, only one that can still be earned.
- Sheets open at their top and clear words that rose on the page below.

## v69: every press answers
- `answer69.ts`: any button gives a click and a short buzz (`initAnswers`), words rise from what was pressed (`rise`), numbers roll (`roll`), quick repeats sound higher (`climb`), a held button buys on (`holdBuy`). A held press or a held key never spends Minisol; a tap that would, asks twice (`minisolYes`). A button that is off nods and says `data-why`.
- `levelup69.ts`: one level button (what it brings, what it costs, how far the purse reaches) for the squad, the hero's card and Upgrades.
- The hero's card has three pages: Power, Skills, Story. The reel comes out only for a Mythic or Legendary step.
- A gear level always adds at least 1 power (`itemPower`). Each of the day's tasks pays a fifth of the gold and dust at once; what was paid is kept in `Daily.part` and taken off the rest, so the day's total is the same.

## v68: a faster first battle
- `warmNext()` in `main.ts`: a player who has not fought yet gets the battle's files first (`warmBattle()`: foes, hall, hero), while the title and the story are read; halls of closed places are not fetched until they open.
- `forge3d.ts` gives its pictures to the graphics card one a frame, so opening the Forge no longer freezes a slow phone at once.
- `notices.ts` finds the notice's place again 250 and 700 ms after it appears: a closing sheet used to hide the main button from it.
- Economy looked at again with `sim.mjs v62 flow`, no number changed: late gold is saved for the next Ember, and Minisol's stock is an upper bound (finishing buildings and hero steps of the other four Marshals are not counted).

## v71: progress on the server
- `saves.mjs` keeps every base's save (`/api/save/<op>`, signed as the record's questions are): `<record's directory>/saves/bases/<2>/<base>.gz`, `.old` beside it (the last copy of an earlier day, or the one a player chose to replace), `boxes/` the locked keys. Files are renamed into place. Limits in `SAVE_LIMITS`; one server only.
- `src/save71.ts` sends the save about once a minute when something changed, on leaving the page and before a clan is asked. `news()`: only a change that follows a touch counts as news, so a raid that came home or a new day never sets two devices against each other.
- Another device: the base's key is locked in the browser with a 20-character code (100 bits) or the wallet's signature of one sentence; the server has the locked box only and never sees the code. `KEY:cloud` in localStorage holds the code, the revision and this browser's number, never inside the save.
- Two devices: the server refuses an older revision (409). No news here: the newer copy comes in without a word. News on both: the player picks.
- `shared/worth.mjs` counts the save's powers and worth by the page's own numbers; the test compares them with the sources. `judge()` lets a base grow at most `DAY_MAX` a day by the server's clock, with 14 days saved up. A save that grew faster is kept as it is, but clans see its last believed powers (`hold`, called by `clans.mjs`), until two weeks of honest growth from there. A base without a copy here counts at most 400 a hero. `SAVES_STRICT=1` also distrusts a grown first copy, for a server whose players start from nothing.
- What it can not do: the run is played in the browser, so a cheat within these limits passes. Say so where it matters.

## v72: what players tell us
- `words.mjs` (`POST /api/word`) writes a message to `<record's directory>/words/<month>.jsonl` and passes it to PostHog as `feedback_text`. `src/word72.ts`: the box on the Base page, the sheet, and one question on the result of the third run (`S.flags.ask72`), never asked twice.
- Mistakes of the code go out as PostHog `$exception` events (Error tracking), at most five different ones a visit; browser extensions and lost connections are left out. The stacks point into the built files.
- Every event carries `game: 'riftforge'`, `version` (`src/version.ts`, raise it with each release), `lang` and `phone`: the project is shared with Rift Breaker, so filter by `game`.
- `vite:preloadError` (a page older than the server) asks the player to load the page again.

## v73: the season's halls and goals
- `halls73.ts` holds the rules and the save (`S.halls73`): thirteen halls, one more every Monday (`HALLS73`, shuffled by the season's number, the last one fixed), what each of the three seals asks for (`ASK`), and twelve goals of four steps (`GOALS`). `grow73(id, n)` counts, called where the thing happens; steps nobody took are paid when the season changes. `hallpage73.ts` is the sheet, loaded with the first tap.
- A hall's law is a `Twist` with `own: true` (`twists.ts`): it stands in for the day's twist and the star's law, and may force one kind of room, more foes, an elite in every room or a star's law.
- A run in a hall is mode `'hall'` with a `HallPick`: foes come from the floor nearest below what the seal asks (`foesOf73`), pay from the deepest open floor at most. It never touches the floors, their chests or the way down (`side` in `holdResult`).
- Influence of seals and goals is the same in every week (`goalInf`), so nobody keeps it for the last one, which counts twice. `USUAL` rose from 600 to 680 for it.
- Pace: `node art-src/balance/season73.mjs`. Hardness: `once({ twist, short })` of the autopilot, one run a page; with twice the asked power it gets through 16 to 20 of 20 rooms in every hall, as on a floor without a law.
- The Arena button left the Rift screen: the arena has its own place in the dock.

## v74: a hero's copy on Solana devnet
- A base may make a copy of a numbered hero in the player's own wallet: a Token-2022 token, supply one, no mint or freeze hand, not transferable, its words final. `shared/mirror.mjs` writes the instructions by hand (checked byte for byte against `@solana/spl-token`, and run in LiteSVM: sending it on or making a second one fails) and judges a finished token (`wrongCopy`).
- The server signs nothing and has no key on the chain. Anybody can write a token with our words, so `mirror.mjs` keeps the list of the true ones in `<record's directory>/mirror.jsonl`: it reads the token from devnet and adds a line only for the base that holds the hero in the record. The newest line counts, and only while that base holds the hero. The list is no part of the record and changes none of its rules.
- `/chain/<record>/<rarity>-<n>.json` is what wallets and explorers read. The address is inside the token for good: keep it answering, also after a move to another domain.
- `src/mirror74.ts` is the sheet (hero's card, page Story), `makeCopy` in `chain.ts` signs. The token's address is kept in `S.copies` before it is sent, so a page that closes in between looks for it again.
- The server needs an RPC: `VITE_SOLANA_RPC`, then the public devnet one. Devnet only; both sides refuse another chain by its genesis hash.

## v75: how the fight runs on real phones
- Every run with more than five seconds of fighting sends `battle_pace` (PostHog): `fps`, `slow` (percent of frames over 34 ms), `stalls` (frames over 100 ms), `sharp` (percent of sharpness `crisp.ts` left), `flat` (no 3D), `touch`, `cores`. Menus, hidden tabs and loading are not counted. Read it by `phone` and `version` before changing anything about speed: the workspace has no graphics card, so numbers from here say nothing.

## v77: five heroes with models of their own
- Mother Eos, Bor, Kael, Old Vixen and Wren no longer wear a class body. `src/ownmodels.ts` lists them: the body is `/models/heroes/<id>.glb` (made in Meshy from the hero's card picture; clips run, walk, idle, hit, victory), the weapon its own GLB with its points in `weapons.json`, and Kael carries his gate on the back. To add a hero: put the files there, add a line to `OWN` and take the hero out of `LOOKS`.
- Raise `OWN_V` when a body or a back item changes and `GLB_V` (`weapons3d.ts`) when a weapon or `weapons.json` does: the server lets browsers keep these files for a year.
- Files are prepared with `art-src/heroes77/{hero,weapon,glow}.mjs`; the raw exports are in the project's files (`riftforge/art-src/heroes77/`). `art-src/heroes77/moves.html?ids=eos,bor` on the vite dev server shows every move.
- The strike stays procedural (`weapons3d.ts`). Own weapons keep their painted colours: the tier shows in the floor ring and, with an equipped weapon, in the ornaments. In the run `OWN_GRADE` (`room3d.ts`) lights them.
- The hero's card has the button "View in 3D" again, only for heroes in `OWN`.
- `.rz` of the bar was also the class of "The road to ..." in the hero's card and squashed it to 48 px since v56: the bar's rules now say `button.rz`.

## v78: five more own models, and colour without the haze
- Lira Null, TR-6, Ilunae Bandage, Pikkin Lamp and Nyra Threefold joined `OWN`. Lira's great hammer is held like a staff (`HERO_WEAPON` says oracle), so the beam leaves its head; TR-6 swings like a smith; Pikkin aims his hook like the medic's injector. `strike` in `OWN` keeps the strike at the time of the hero's own class, so a borrowed motion changes no fight number.
- In a run every hero looked half see-through: the plate's sheen under a steep camera, plus a wide blue edge light, lay on the colours like fog. `room3d.ts` now takes most of the specular light off heroes and gives them a thin warm edge; foes get an edge in the colour of their own runes (`foes3d.ts`) instead of a grey one.
- On the hero's card `cardLook` (`model3d.ts`) does the same for own models only, with deeper colours: the card's lights were set for the darker class bodies.
- Heroes are drawn 15% larger in a run (`HERO_K`, `ownmodels.ts`); what can hit them has not grown. A weapon that loads late gets the run's light when it comes (`HeroActor.ready`).
- On the card all own models stand at one size with room above for a raised weapon; in the cheer it is raised outward (`OWN_CHEER`), clear of the face.
- `glow.mjs` also has `emerald()`: a plain lime glass from Meshy becomes liquid with bubbles.

## v79: one of each, and a hero easy to find
- (The rule that a rival never fields a hero from your squad was lifted in v80.)
- In a run the disc under the hero is brighter, and numbers over a foe close to the hero leave outward and higher.

## v80: hands that hold, shadows, a rival with your hero
- `grip80.ts` turns the hand to the handle and closes the fingers round it; `place()` in `weapons3d.ts` uses it with the `HANDLE` table (thickness and place of each weapon's handle). A new own weapon needs a line there. Bodies without finger bones get a bent mitten once (`geometry.userData.mitten`), which a clone must keep (`herolook.ts`).
- Long weapons are held in both hands (`two`, `carry`, `thin`, `hand` in `ownmodels.ts`). Bones the mixer does not write are put back each frame (`moved`), or the torso winds up.
- To look at every grip: `art-src/heroes44/grip.html` in the dev server, for example `?ids=lira,bor&m=stand,run,aim,strike&v=front,three,hands`.
- On the hero's card the key light throws shadows, each boot has a dark blot under it, and in a cheer the view opens until the raised weapon fits (`openUp`, `model3d.ts`).
- A rival may lead a hero of the same name as yours (owner's choice), with another weapon (`rivalArm`, `duels.ts`), their own power, a red mark on the card and a red ring in the fight; yours stand on teal rings.

## v81: a wide square for the five
- The places of the ten fighters are `SPOT` in `arena59.ts` (percent of the field, the feet), their size is `--f5` in `arena59.css`. The painting is taller than the screen (`--up`), so that everybody stands on the ground. A front line keeps open ground before it.

## v82: longer and harder, the far side, the walk
- `NEED` (`rooms.ts`) asks more from floor 3 on. Floor 30 by the simulation (v96): about day 62 with twelve runs a day, day 40 with twenty-four; five runs a day end a season at floor 26. The simulation used to open floors with runs of weaker heroes on lower floors, so the days it gave before v82 for floors past 10 were too early. v95: these days were too late in turn, see "The 60 rounds", round 42.
- The far side (`far81.ts`, sheet `farpage81.ts`): after floor 30 the thirty worlds once more. An anchor costs gold and opens a star's five worlds, each with the law of its star and one of its own; a mark for room 10 and one for the guardian, each paid once. `node art-src/balance/sim.mjs v62 far`. Test: `tests/far81.test.mjs`.
- `npm run walk` before every release (after `npm run build`): a phone, a save from the middle of the game (`tests/walk/save.json`), every screen. It fails on an error, a missing file, an empty picture and on English left in another language. `--url` walks the live site.
- A run in the simulation is power against what the floor asks; how the fights feel to a person is only known from people.

## v83: one rule for burning

- The owner's words: burning had become too complicated. One rule is left, see `flames.ts`. Gone: double fire for a copy, the percent of the Deep fire talent, a limit of flames by rarity, the oath, the Minisol fee for rare burnings. The fifth flame still takes 300 Minisol (`CROWN_GLASS`).
- Fire held before is counted anew once (`fireNow`, flag `fire83`): every flame stays, a part of one is rounded up. `shared/worth.mjs` on the server reads both kinds of save.
- The Pyre shows what is and what will be: one track with five flames, the new flame, power from and to. When a sixth hero came (`tooMany`), the same screen asks who leaves; the newcomer (tag New) and the one on the dais can be chosen too, and only those who hold a place are offered.
- The Deep fire talent now brings back 50% to 100% of what training cost (`refundOf`).
- The walk plays the arena, the chest and a run in the other language too, burns a hero with a long press, and fails on a button that cuts its words.
- By simulation the pace moves little: floor 30 comes 3 days earlier for a daily player who burns, and not at all for others (the simulation lights the fifth flame without counting its Minisol, so this is the upper bound).

## v84: four places, and everything a step plainer

- The owner's words: the game is gaudy and hard to work out, make it lighter and simpler everywhere; base, clan, guild and district should be places. The ten points it answers came from a walk through 25 screens.
- Four places (`places84.ts`, `place84state.ts`, `places84.css`): the switch under the Town leads to Base, Clan, Guild and District. Each of the three maps is one painting with nine spots (`YARDS`, in percent of the picture), one thing in the middle and one button. "Details" opens the full page that was there before. The tab is `clan`; the arena is only fights and its shop. `toClan()` opens the clan from anywhere.
- One screen, one job: Rift keeps the floor, the power it asks and Start, the rest is behind "Other runs"; Upgrades, Story and Galaxy are behind "More" in the Town; from Keep 4 a building shows its name only when something can be done there. News with a button is read in the Town only, and any notice lies over the top bar, never over a button.
- `tidy84.css` is loaded last: flat bone titles, plainer buttons, dimmer photographs behind words. Text keeps to 13, 14, 16, 18, 20, 26 and 32 px (bigger only for a page's one big number or name).
- The fifth flame asks for 20 fire (was 16) and the Muster feeds a hero only up to the fourth. `node art-src/balance/sim.mjs crown` counts the days: with 12 or 24 runs a day about day 60 for who burns spares and day 80 for who keeps all; with 5 runs about day 90, the end of the season.
- Floors and stars have names in every language; heroes, Minisol and rival squads keep their English names.

## v85: lighter Pyre, new hero and Details pages
- `light85.css` is loaded last. The Pyre (`pyre.ts`) and the new hero (`reveal53.ts`) show a lit picture above a slate sheet (`--sheet`), not a black fade. The pages behind Details use the same slate, and the switch of the four places hides there: "Map" leads back.
- `notices.ts`: a gold notice within 900 ms of a tap is its answer and shows anywhere; any other is news and waits for the Town, at most four without a button. A late answer (a payment) passes `news: false`.
- One line under the level button (`levelBox`): what is missing, how to hold, or the near goal.
- The rules that left the clan and guild pages are in their "How it works" sheets.

## v86: the Town as it was, light rooms, shorter results
- The owner likes the Town as it was before v84: every building shows its name and level, and Upgrades, Goals, Story, Letters and Galaxy stand at the top left. Do not hide them again. Only the row of the four places and the rule about news stayed.
- The rooms behind the Forge, Temple, squad, Market and Arena fade into slate `#1c2538`, not into black (`v47.css`, `temple57.css`, `squad59.css`, `arena55.css`).
- The end of a run shows at most two lines of text. Their order in `notes` (`main.ts`) is their importance: a prize or something new goes above a reminder.

## v87: maps for a computer screen
- The clan, guild and district have paintings of their own for a wide screen: `public/img/v84/*-w.webp` (2048) and `*-ws.webp` (1280), made in Canva, nine yards each. `YARDS[page].wide` in `places84.ts` says where the yards are; the media query stands twice, as `WIDE` there and in `places84.css`.
- A hire price wraps under its word instead of leaving the button (`light85.css`).
- Styles whose classes appear nowhere in the source were removed. Look at a class name built from pieces (`k${n}`) before you call it dead.

## v88: a cleaner fight
- 5 on 5 (`arena59.ts/css`): damage numbers stand on top of the health bar (`--f5` times the figure's size), never on a face; the second one goes towards the middle. Rows start higher on the sand, so the fighters are about 8% taller on a phone.
- Run result (`main.ts`): gold and dust have one tile each, the sum of the run, the rooms' chests, the far side and a Muster seat. Other tiles name only what is not gold or dust.
- The Pyre (`pyre.ts`): under the next flame's power stands what else it does (`FLAME[i].text`); the lines keep their height, so the row of heroes does not move when one is picked.
- The main button of a run's result stays in sight at the bottom while the loot scrolls (`light85.css`).
- Survival prizes and key shards nobody had room for are counted in the dust tile when they were paid in dust (`endless.ts held()`: `dust`, `gone`).


## v89: simpler hero cards, a calmer fight
The owner picked these two of six ideas (2026-12-26). `calm89.css` holds the look and its plan.
- Heroes list (`heroes-grid.ts`, class `h89`): two portraits a row on a phone, a large power and a name on the ground of the rarity (`bg59 t0..t4`). No class mark, pips, level, flames, number, gift or frame there: they are on the card, and the label for screen readers still says them. A word stands over the name only when somebody is away, on post or for hire.
- Card: portrait to the knees on a phone, always on the ground of its rarity (the Pyre's hall no longer replaces it), name and power side by side.
- Run (`rift.ts`, `calm89.css`): health is a wide bar with its number, experience a 6 px line under it; bars over foes and under the hero are larger; the superpower button is 104 px. One number over a foe, the last one, 0.45 s (0.6 s for a critical hit), at most three on the screen.
- 5 on 5 (`arena59.ts`): one number a fighter for 0.55 s, thicker health bars.

## v90: the one-against-one rival is gone, two small repairs
- `rift.ts`, `room3d.ts`, `fightsound.ts` and `powerfx.ts` no longer hold the rival of the old duel (v37): since v64 the arena is always 5 on 5 (`arena59.ts`) and nothing started it. The 5 on 5 fight now has the tune `duel`, which nothing else played; `guardian` belongs to guardians.
- A guardian's name stands inside its health bar (`calm89.css`), so a long name is never cut.
- Heroes list: two heroes of one name who have no number are told apart by level. The small word (level, Away, On post) stands at the left, above the name.

## The 60 rounds (owner, 2026-12-26): simpler, better finished, clear without reading
Palette stays: slate panels, one orange action a screen, cyan only for focus and "yours", red only for foes and alerts, gold for money. The Town, the dock and the resource bar are not touched.
- Round 1 (v91): a hero's rarity at a glance. Five grounds with one sign each: stone, green glow, ring of marks, lightning, sun with rays (`art-src/grounds91/make.cjs` → `public/img/v91`; classes in `sign91.css`, `.bg59.tN`, `hall53()`). In the list the frame grows with the rarity and the word stands above the name. The new hero steps out of the chest before the same ground.
- Rounds 2-6 (v92), the first five minutes without reading: `hand91.ts` is a finger that points at the one next button after two still seconds, three times at most, and never again once the button was used; only bases founded after v92 see it (`S.flags.hands`); add a stop with `points()` in main.ts. The first run is taught by `teach()` in rift.ts: pull, stop, the gate, the superpower, each gone when done. The opening story has one way out, the title one sentence, the first card one line. The Forge button is never dead: "Pick for me" puts the best ore in, "Take it out" undoes a dead mix. The record gives a guild's first four numbers to somebody it does not have yet (`ledger.mjs`, keep).
- Round 7 (v92), the superpower button (circled by the owner): a forged socket, `super92.css`, metal from `art-src/super92/make.cjs` (variants b and c are drawn too), 14 painted powers in `public/img/v92/pw` (Canva, media MAHe2q1bRzs and MAHe2nsmozc), the same pictures on the skill cards.
- Rounds 8-13 (v93), sheets that show instead of tell (`rounds93.css`): the day's tasks have a picture of their place and the prize as three segments and signs; Sell without "Fair price"; a raid's panel names the pay only when it is about to fall; "Standing idle" rows are named by what can start; the galaxy card in two short sentences; the odds begin with the bars.
- Rounds 14-19 (v93): chapters stand first on the Story page, the night after them; the Purse says one thing once; the first clan led by the game has the orange button; the line on how to move goes after five runs (`known` in RunOpts).
- Rounds 20-22 (v93), answers: the cyan ring only while the keyboard is in use (`html.keys`, answer69.ts); more switched-off buttons say why on a tap (`data-why`); a notice carries a tick or a mark by its kind.
- Rounds 23-26 (v94): the arena shows a balance bar between the two squads, and its shop has the shared buttons. A building or a hero's level that lacks gold, dust or ore offers one orange "Start a run for it" instead of a dead button. `points()` got stops for a level, a fight, the superpower and a raid. A level that changes nothing by itself says when the next change comes.
- Rounds 27-30 (v94): empty and small lists hide their filters; waiting times drop the seconds from ten minutes up; texts of the arena shop are shorter.
- Rounds 31-38 (v94), the Market (owner: "change it clearly: filters, types, comfort"). `shop94.ts` lays out goods and prices, `market.ts` draws them, `market94.css` dresses them. Types are one row of pictures; the switch "For <hero>" leaves only what makes that hero stronger; every tile carries the green gain, or a face when it helps another of the five, or the merge or furnace mark. A tap compares worn and new and buys and dresses in one press. Four pieces a day at half price, six more and three lots of ore every six hours, kept in the save (`S.shop94`). Limits: never Legendary, Mythic from floor 11, power up to 16 + 4 a floor; price grows with the square of power; resale never pays (`tests/market94.test.mjs`). Sell picks several pieces, "All weaker" picks what none of the five needs, Mythic and Legendary ask for a held press.
- Rounds 39-41 (v95), the Market over a season: the simulation buys in it too (`market(day)` in `sim.mjs`; `purse` prints the gold held). It never offers a rarity below what the hero owns (`ownRank`), and names take two lines.
- Round 42 (v95), the floors. The simulation had given a leader 47 power of gear, the Forge really gives about 240, so floor 30 fell about day 29 with twelve runs a day and day 20 with twenty-four. `NEED` now adds that gear from floor 4 (+27) to floor 12 and on (+240): day 47 and day 32; five runs a day reach floor 29 in a season. The far side (`farAsk`) and the seals of the season's halls (`ASK`) moved with it; Survival did not (`gearRise` in `rooms.ts`, `holdAsk` in `rift.ts`), so its records keep their meaning. A base already past floor 3 is told once (`S.flags.need95`). `market94.test.mjs` holds the simulation's gear against the real recipes.
- Rounds 43-48 (v95): figures in titles come from Exo 2 (the 1 of the title face read as I); the Temple opens on a chest that can be opened now, the Hero chest first (`enterTemple`); three equal chest tabs; whole words on gear tiles and on the three rivals in every language.
- Rounds 49-56 (v95): with nothing picked, Sell shows one line and no dead button; the Temple fits a 360 x 640 phone; on a phone on its side Raids, Story and Your base start higher and the main button is in sight; crests are 44 px wide.
- Rounds 57-60 (v95): repairs after a separate review (the halls, Survival, the note about the floors, links to the Hero chest, the galaxy's card).

## Rounds 61-80 (owner, 2026-12-26 22:16 Kyiv): the game lasts two months, then the seasons carry it
- Rounds 61-63 (v96), pace. `NEED` asks up to 170 more on floors 11 to 30, the far side starts from 1430 (`farAsk`). The simulation: floor 30 about day 62 with twelve runs a day, day 40 with twenty-four; the far side day 71 and 41. Survival keeps its old ask (`askRise` in `rift.ts`).
- Season halls (`halls73.ts`): `ASK` follows the real weekly power of three kinds of players. From the second season on the halls are set from the leader's own power on the day the season turned (`Run73.p`, hired blades left out), so each season is a new climb. One notice says so (`S.flags.season`).
- The hero's number as an old rune is gone (owner: "I do not understand this sign"). A number is figures everywhere, and the chest writes them in the air (`reveal53.ts`).
- Rounds 64-67, the Rift and the arena: a ring and chevrons point at the chest, the spirit or the broker (`drawBeckon`); a lost run shows the foe that did it with one piece of advice, or the hall's own advice; far below the floor's ask the orange button is "Get stronger". The arena result shows who dealt, held and healed the most (`Deed`, `arena59.ts`).
- Rounds 68-71: gear is shown, sorted and compared by its true strength with its level (`itemPower`); an empty Forge offers "Pick for me" in orange.
- Rounds 72-78: "Open all" from three gifts on, the clan boss has a health bar, the halls lost two lines of text.
- Rounds 79-80: repairs after a separate review.

## Left for later
Weak spots seen on the way; tick or remove a line when it is done. After the 100 rounds the owner wants 50 more improvements, and this list feeds them.
- Dust still gathers a little for a player with 24 runs a day (26k held on day 60, 17k on day 90, was 52k and 42k before v101).
- A real phone has not been checked: speed, touch, safe areas. The arena tune has not been heard by ear.
- 30 of 40 heroes still use the seven class bodies in 3D (paid work, only after the owner's yes).
- The story chapter "The Rift Heart" says nothing of key shards; text and voice change together (credits and the owner's yes).
- Rarity words in Ukrainian stand in the masculine beside any ore ("Залізо (Рідкісний)").
- Flying companions of TR-6 and Pikkin, a thinner staff for Ilunae.
- The pictures of road events in raids (the beast from the Crack and its kind) are still the old low-poly ones.
- The nine towers on the guild's map are one castle in nine colours: small differences by influence are still missing.
- Old cup fights from before v99 cannot be replayed.

## The 100 rounds (from 2026-12-26)
The plan is the overseer's: ten blocks, each ends with a release. Already covered by v96: 14 (cards since v91), 17, 18, 26, 40, and part of 31 and 52.
- Block 1 (v97), rounds 1-10, light. In the hall the key light had been drowned by five others, so no shadow showed: now it leads from the upper left (`room3d.ts`), the floors are lighter, and figures, crates and piers throw real shadows to the lower right. `flare()` is the light of a superpower on the floor and on foes. Foes have a stronger rim. `depth97.css` (last sheet): one edge and one lift for panels, one press for all buttons, shadows under the clan boss, arena fighters and Temple chests. The altar gets no reflection: its stone is dull. Speed is that of v96 in the software renderer; a weak phone was not at hand.
- With it: a loss far below the ask shows the foe, the power bar, two buttons and a cross. The question about the game waits for a better moment.
- Block 1 again (v98), after a close look at 2x. Cover is a flat photograph, so it threw the shadow of a card beside its round foot: each piece now has an unseen solid body (`casters` in `room3d.ts`) that throws it. The map is finer (2048 on a phone, 3072 on a desktop), the edge firm, the bias small enough to start at the foot, the contact patches round. What the powers throw casts too (`powers3d.ts`). Every hall's stone is a middle grey (`deck` in `halls.ts`) and calmer (`roomlife.ts`), or no shadow can be read on it.
- Block 2 (v98), rounds 11-20, the fight. Time stops only for a crit, an elite, a guardian and the superpower. An ordinary foe dies in one burst of embers. All ten guardians open with a different attack.
  - Rooms 4, 14, 24... hold a task (`tasks98.ts`, played by `taskTick` in `rift.ts`): hold out 18 s, beat the clock, or stand in the circle 11 s. Double gold; no more foes come than the room has twice over, then the circle fills by itself. Season halls with a room type of their own have none.
  - One hand: the stick follows the thumb, a drag may start on the superpower button, and the pause has a switch that puts that button on the left (`S.flags.lefty`).
  - The Deep run has its own prizes each week at rooms 10, 20, 30, 40 and 50 (`DEEP_LADDER` in `endless.ts`). Survival had its ladder already.
- Block 3 (v99), rounds 21-30, the arena five on five.
  - The fight reads without words: a role mark and a power bar stand by every health bar (`.b5-hp` in `arena59.css`), the dark veil of a superpower lies on the picture only, never on fighters or numbers. Figures throw their own silhouette to the lower right.
  - `fx99.ts` plays each hero's superpower on one canvas over the ring: 19 moves, and what is thrown is the Rift's own model, photographed (`public/img/v99/`; to photograph again: `art-src/arena99/`). A new hero needs a line in `MOVE` and a picture; `tests/arena99.test.mjs` says which is missing. The hit is shown `LAND` seconds after the cast. Reduced motion: rings only.
  - Rivals have a style (`STYLES` in `duels.ts`): fire, chains, shields, blades, pack, with their own heroes and roles. No style wins by itself.
  - The squad's order is the player's: drag or arrow keys (`swapRing` in `five59.ts`), kept in the save.
  - Every next win of a day pays more (`WIN_MORE`). The result names who hit most, held most and saved most (`Unit.saved` in `clash5.ts`). Shop: three things a week and a short list to save for.
  - By simulation (`even` fights): every hero wins 42-54 % (was 38-59 %).
  - The Rift's floor: joints and cracks go deeper, the middle tone stays light (`dip` in `roomlife.ts`); a device that cannot keep up gets a 1024 shadow (`shadowPx` in `room3d.ts`).
- Block 4 (v100), rounds 31-40, resources and the economy.
  - Rarity always means strength: `gearpower.ts` holds one band of power per rarity (10-40, 41-60, 61-86, 87-110), used by the Forge, merging and the Market. `lift` keeps every Legendary above the strongest Mythic of the base. Old pieces keep their power.
  - A Legendary piece can be tempered ten times, 4 power each (`temper100.ts`): the standing use of late gold, Minisol and Mythic ore.
  - The Forge opens in steps (`recipes100.ts`): a third socket at level 2, a fourth at 4, Legendary at 6. A known recipe stays open.
  - All three daily tasks pay one thing more, the one the player lacks (`lack100.ts`). The purse shows every source and use as a picture. The tired box says when everyone is fresh and what the next rest costs.
  - Floors 12-30 ask 15 more each, as gear is stronger. The server also counts keys, Minisol, Laurels and tempering (`shared/worth.mjs`), and lets a guild wake 20 heroes a week.
  - Resources held at the end of the day, from `node art-src/balance/sim.mjs v62 flow` (no real players yet), counted again in v101:

    | Held on day 30 / 60 / 90 | 5 runs a day | 12 runs | 24 runs |
    |---|---|---|---|
    | Gold | 1.3k / 5.0k / 4.8k | 2.0k / 14.3k / 13.5k | 4.7k / 24.3k / 23.6k |
    | Rift Dust | 0.5k / 2.1k / 1.8k | 0.8k / 3.4k / 3.2k | 0.9k / 26k / 17k |
    | Ore | 136 / 174 / 173 | 1.2k / 2.0k / 2.0k | 2.2k / 2.5k / 2.7k |
    | Laurels | 96 / 132 / 156 | 238 / 310 / 326 | 308 / 320 / 358 |
    | Minisol | 43 / 389 / 85 | 417 / 67 / 182 | 146 / 71 / 817 |
    | Floor 30 | not in 90 days | day 58 | day 39 |

    Weak spot until v101: at 24 runs a day dust piled up from day 50 on (52k on day 60).
- Rounds 41-49 (v101), heroes. Code: `card101.ts`, `skillview.ts`, `heroes-grid.ts`, `ashbook.ts`, `ten.ts`.
  - Card: a raise that is ready stands on top and is the only orange button. Skills are six pictures with one figure each (`figureOf`); a tap tells one in full. Rarity is a path of five stones.
  - Every fifth level lights a cut stone on the portrait and sets one into the ring under the hero in a run (`tierRing`, `mk=` in the model's url).
  - Story opens in parts: a friend after 3 guardians, the road after 40 halls (`PART_AT`). Two heroes side by side: `compareSheet`.
  - The book of ash keeps what each burned hero gave (`f`, `g`, `d` of a Grave); the total counts each hero's own fire once. The ten thousand can be narrowed to a race.
  - The copy on devnet says first that it is a test network and costs nothing.
  - The barracks goes to level 15 once the Hall of Oaths stands at 10: the late use of dust. The rest box is a line and a button, more behind a tap; the extra of the daily tasks is a sign on the prize.
  - Round 50 (own models for more heroes) waits for the owner's yes: it is paid.
- Rounds 51-60 (v102), clan, guild, district. Pictures: `clan102.ts` and its css; the numbers stay in `clanhall60.ts`, `guildhall66.ts`, `centrehall67.ts`.
  - A tower tells whose it is, their part of the whole, today's strikes and gift, their squad (`towerSheet`). On the map a sword marks who struck today.
  - The boss shows what is left on the picture and the nine under it. A cup shows the next fight as two faces with powers; the season is one bar of thirteen weeks with the prize at its end (the last week counts twice, so it is wider).
  - "Invite a friend" opens a clan and shares one link; `/?clan=CODE` opens "A friend calls you" with one button. A dead link falls back to the field for a code.
  - Words of the clan (`words102.ts`): eight ready phrases, sent by number (`say` in `clanhost.ts`), twenty a day, one in ten seconds. No free chat.
  - What last week's boss owes waits in `S.post102` (`post102.ts`) and is paid by "Take all" of the week's letter (`resultSheet` in `galaxy.ts`), together with Sunday's star.
  - From 2026-12-28 commanders of the game have hours and a day off (`habitOf` in `clan60.ts`); a clan's sum stays within 2 %.
  - The server believes a strike only as far as its time allows (a full one takes 12 s), and a fall only if the blow brought most of what was missing.
- Rounds 61-70 (v103), first minutes. Code: `langs103.ts`, `scene103.ts`, `back103.ts`, `wallet103.ts`; the rest is in `main.ts`.
  - "Play free" leads straight into the first fight. The voiced story is told on the way back, before the first chest (`S.flags.taleDue`); whoever closes the game before it hears it at the next "Continue". It stays in the Town and on the base page under "Story".
  - Languages stand on the first screen: the device's own one is one press away, the flag opens all eight. English stays the default.
  - While there is one floor and fewer than four runs, "Start" is the run itself; the run sheet comes when there is something to choose, and it lost its explaining line.
  - A new place opens with one scene (`openScene`): its room lights up, one sentence, one button. The scene of the Forge and the arena waits in `S.flags.due103` until the screen is free, also over a reload.
  - A lock in the dock shows how far the way is (1/2, 6/10); a press on it shows a picture of what opens it.
  - After six hours away one card shows what waits (`watchBack`), and "Take all" pays it all.
  - The first defeat of a new player leads to "Get stronger" (`S.flags.fell103`), once.
  - The wallet is explained before it opens: the game works without it, no real money. Without Phantom the orange button is "Play without a wallet".
  - Sound, language, the side of the superpower button, progress and wallet stand together at the top of the base page.
- Block 8 (v104), rounds 71-80, sound. No new recordings were bought. 71: the takes of one cue differed by up to 4 LU; `art-src/sfx/level.py` measures every file (loudest 0.4 s), writes `trims104.ts` and prints the loudness of each cue in the mix. The narrator stands at -18, effects from -17 to -38, music at about -27 with the sliders as they come. 72: under the narrator the music goes to 0.3; under a long cue it waits for 60% of the recording, so a victory is heard whole.
- 73: nine airs from the four recorded beds (`air.ts`): market, arena, barracks, star map and clan hear one of them filtered and slower or quicker. 74: steps are louder, go left and right and are as heavy as the class; the third death of a guardian is in use. 75: one click in five voices (`TONES` in `answer69.ts`): main button deep, way back low, switch high, dock between.
- 76: the chest. Music steps back at once, the three bolts climb, `swell` (the chime of `reveal` played backwards) ends on the lid, then all comes back; a tap that skips stops the swell too. 77: a blow rings on the frame the hammer meets the steel (`strike(score, down)`), each of the three a little higher.
- 78: the arena's page plays the ring's tune through a low door (1500 Hz, per player in `music.ts`); when a fight begins the same tune goes on and the door opens. In 5v5 a superpower is heard as it is called, by its thing and colour as in the Rift, and its blow as it lands; a rival's is a shade lower. Hits sound by armour.
- 79 waits for the owner's yes (ElevenLabs credits, about 2027-01-01). 80: a sound button on the title and in the 5v5 footer, M on a keyboard; on a phone's base it stays one tap away, on the profile, because the resource bar is not to change. Before the first touch nothing is made or downloaded (checked in a browser). News now waits until the title is gone.
- Block 9 (v105), rounds 81-90, speed and reliability. Measured on a new phone player at 6 Mbps with 150 ms: from Play to the first fight 15.5 s before, 9 to 10 s after; the page asks for 3.4 MB in its first seconds instead of 5.3.
- 81: in a fight the scripts take about 1% of a frame and the pixels nearly all of it, so on a weak phone sharpness is the one lever. `crisp.ts` judges by time (2.5 s, not 90 long frames), takes two steps when frames are over 45 ms and keeps the step for the day. A real weak phone was not at hand.
- 82: a new player has no page under the title (`bare` in main.ts), the Town's painting is not asked for there, portraits far below wait (`data-late`), menu sounds come 4 s after the first touch, foes are one file a figure. 83: `art-src/avif/make.py` puts an .avif twin beside a heavy .webp where it saves a fifth at a block SSIM of 0.98; `server.mjs` sends it by the Accept header under the same address. After a picture changes, run it again: the test compares marks (`of.json`).
- 84: a run writes what it has won at every door (`onRoom`, `hold.cut`); if the page closes, the next visit shows and pays it once, as Leave would. `line105.ts` says when the line drops and comes back, hides torn pictures and asks for them again. 85 (Sentry) waits for the owner's yes to a new account.
- 86, 87: `npm run release` is the build and then the walk; two new steps, `new` (no save: title, fight, result, story, first chest) and `late` (30 floors cleared, high buildings). 88: every screen read in eight languages at 360 px, cuts mended in `fit105.css`. 89: contrast measured on the pictures; no endless motion is left with reduced motion on. 90: unused code and styles are gone. 926 texts in `unused.json` stay: some come from the server.
- Block 10 (v106), rounds 91-100, ready for the players' test. Starting it is the owner's word alone; how to do it: `docs/test-server.md`.
- One switch, `RF_TEST=1` (`mode106.mjs`, read by the page through `src/server106.ts`), makes the same build a test server: an invitation page instead of the title, the first Hero chest asks once for the wallet's signature (`gate106.mjs`, `gate106.ts`), a list of the top hundred bases (`board106.mjs`, `board106.ts`), a feedback button on every screen, no devnet purchases. The public game does not change.
- 91: chances, the numbered ten thousand and what a key is stand in plain words in the Temple; nowhere a price in SOL, a profit, a token or a prize for a place. 92: one wallet, one base. The list counts a base's five strongest numbered heroes from the server's own record, and a base has room to grow only so much a day (`ROOM`), so an edited save cannot jump to the top.
- 93: `mirror.mjs` marks a hero's copy on devnet as a mirror and says when it does not match the record. 95: the way of a new player and the week in numbers are two tables on the PostHog dashboard. 96: words from players come to the server's own file; the weekly note has five lines (docs).
- 98: the list for a lawyer is a Claude Doc of the owner's. 99: `node tests/walk/days.mjs --days 10 --runs 3` lives ten days on a local test server with the clock moved on: it plays, presses the lit button of every page as somebody who does not read would, and each day has to find its save again. It fights with a helping hand, so it proves that nothing breaks, not that the balance is right (that is `sim.mjs`). First full pass 2026-12-27: Keep 6, floor 6 of the open way, 37 runs, no error. It showed that a full key was forgotten after a run, so the Town's strip now names the Hero chest first (`chestCalls`).
- Pictures under `/art/` come from links that expire after a week; a new server therefore copies the finished ones from the public game (`copyArt` in `server.mjs`).

## The next 50 (from 2026-12-27)

The list is `/mnt/project-files/riftforge/plan100/next50.md`. Same limits as the 100 rounds.

- v106.1: the feedback line lay on the captions of the three maps. It had passed the walk because a one-time sheet covered those pictures, so the walk now fails on a sheet nobody asked for, on words over words and on news outside the Town. A sheet closed at the start of a step is named in its line.
- v107, group A, detail:
  - 1: every yard of the clan holds a keep (`keepOf` in `places84.ts`, pictures from `v45`): a watchtower without influence, then three keeps by place among the nine.
  - 2: the two strongest islands of the guild and the district are larger and brighter, the weak ones dark (`isle`; a cut of the same painting over itself, no new file).
  - 4, 5: every picture on fourteen screens was measured at three pixels to one: none is stretched. 6: the hero chest stands on its altar with all four feet. 9, 10: hero grounds and empty screens looked at, left as they are.
  - 3, 7, 8: people, lamps and lights already move in the Town, the piece already cools on the anvil, and the Market's airship is hidden behind its buttons on a phone. Nothing added.
- 29, the first week: day 2 brings a Gear chest, day 3 a Resource chest, day 7 a Gear chest and two shards. The first Gear chest always holds a Rare or better weapon for the leader (`gear107`).
- v108, group B, the fight:
  - 11: three more tasks in the task room, `lamps` (stand by three lamps), `thief` (catch the one with a coin over his head) and `light` (under three blows). They come in turn (`tasks98.ts`).
  - 12: `foes108.ts` holds the foes, the waves and `FAMILY`: storm, fire, ice and venom each hit two or three kinds x1.4. A power's card shows the heads it is strong against; the number takes the element's colour. A power's element is read from its colour (`MADE` in `live54.ts`), so a new power needs its colour there.
  - 13: a guardian below half health turns the hall's light and its bar to embers. 14: seven named combinations (`pair.name` in `powers54.ts`). 15: the strongest burst of a run is kept as a still behind the result, never in the save.
  - 16: dust under the feet has the hall's colour. 17: marks at the screen edge for foes about to strike from outside it, and a red edge on the side a blow came from.
  - 18: second waves grow evenly, room by room (`second`), checked in `tests/block108.test.mjs`. 19: the Deep run sheet lists the clan's people this week, two or more, never the game's commanders. The page's week turns at local midnight and the server's at UTC, so rooms cleared in between stay off the list.
  - 20: Survival has a tide of the week, one of six (`TIDES`).
- v109, group C, economy. `node art-src/balance/sim.mjs v62 table` prints one table for 5, 12 and 24 runs a day over 90 days; `season2` goes on for 182 days.
  - 21: dust held on day 60 with 24 runs a day fell from 26k to 5k, because the barracks go on to level 20 and the levels above 10 ask for more dust. The pace of the floors did not change.
  - 22, season 2. What starts again: the seals of the halls, the twelve goals, the gifts for seals, influence. What stays: heroes, gear, buildings, gold, far side, records. What is new: ten more barracks levels for every season a base has lived through, up to 60 (`guardMax`).
  - 23: twelve gifts for seals instead of three (`ROAD73`, taken ones as bits in `pass`). They are won by play only. 24: a second ring of six stars on the far side with six laws of its own, 60 marks in all.
  - 25: a strike colour for a hero, 120 Minisol, no strength (`strike109.ts`, `h.strike`, `wg=` in the model's address). A burnt hero's colours go on to the one who takes the fire.
  - 26: up to five shards above the week's twelve wait and are the first of the next week (`shards.wait`). 27: a wish list of three pieces in the Market; a wished piece fills one stall at the next change of goods and lights the dock.
  - 28: the Book of Recipes shows one ore of every recipe still to find; a press opens the Forge with it. 29: base gifts are counted for good, and the 14th and 30th bring more (`FAR_DAYS`).
  - Also: four clear sizes of the clan's keeps, a combination on a power card is two pictures and a name, and the Survival sheet has one sentence.
- v110, group D, words:
  - 31: a rarity word agrees with its thing. Ores bend in `src/lang/gender.ts` (Ukrainian and Polish, inside `[data-of=ore]`); pieces are whole phrases, `kindName` and `oreName` in `data.ts`.
  - 32: the walk was run in all eight languages. 33, the rule for names: heroes, Minisol and rival squads stay as they are written; places, buildings, things and powers are translated.
  - 34: the second part of "The Rift Heart" lost the sentence on bridge keys, in the text and in the sound (`heart.mp3` cut, nothing recorded anew). A spoken line about key shards still needs the owner's yes.
  - 35: a superpower is told in one line with its number and its seconds. If the code gives it a limit, the line says so.
  - 36, the rule for numbers (`econ.ts`): whole up to 9,999, then 24k, then 1.4M. What you have rounds down (`fmtN`), what it costs rounds up (`costN`). Market prices stay whole.
  - 37: errors say what to do next. 38: "All seven" in the purse shows every resource on one screen, where it comes from and where it goes.
  - Also: the captions over the Town no longer cover each other on a phone 360 wide.
- v111, group E, people:
  - 39, the goal of the week: one of three (influence from the Rift, strikes, gifts), chosen by the chief until Tuesday night, 120 dust and 20 Laurels for whoever helped (`clan60.ts` GOAL_*). Every kind is counted from Monday, so a change loses nothing.
  - 40, the Bastion (`bastion111.ts`, rules in `guild66.ts`): the guild's influence of the season raises it, five floors at 1,500 to 18,000, +2% gold of a run each. It begins anew each season.
  - 41, the season's end opens with the three best guilds; every shared season leaves a stone in the hall of fame (`centre67.past`, 24 at most).
  - 42, a neighbour's base (`visit111.ts`): levels, floor, squad. Whoever joined before v111 stays closed until they open it; a new member is told at the door.
  - 43, a heart for a ready phrase, taken back by the same press.
  - 44, real squads in the arena: `GET /api/rivals`, only when twelve bases have five numbered heroes; brought to the exact power of the band; the owner loses nothing. Until then the game leads all rivals, as before.
  - Found on the way: since v109 the server had counted a barracks above level 15 too dear and too weak (`shared/worth.mjs`); it now follows the game.
- v112, group F, the last pass:
  - 45: waits for the owner's own list from his phone. Done without it: the step `small` of the walk, every tab at 360 by 640 and on a phone on its side; it found the Temple's tabs over each other there.
  - 46: three players walk on every release: `new`, the middle of the game, `late`.
  - 47: `npm run pace`, a part of `npm run release`: a limit for every screen at rest and for a frame of the fight (`tests/walk/budget.json`).
  - 48: two devices: the higher numbers are bright, the copy that is ahead says so, and the one not chosen stays in this browser for seven days and can be brought back once (`save71.ts`, `aside`).
  - 49: `docs/weekly-review.md`, how the numbers choose the next round. With one person in the data no step was judged.

## The owner's notes of 2026-12-27
His words: heroes to buy and sell at extreme prices; dust that just lies there; ten rounds of simpler goals and gifts without story in them; a strike spot that runs from the hammer; recipes too hard, so a fixed set of ore, pure chance, a hammer worth up to 20%.
- v113, the Forge (`recipes100.ts`, `forge35.ts`). Four ore of one rarity, filled in by themselves; the kind is drawn, each ore makes its own kind a little wider (25% to 46%), the piece inside a kind is pure chance. One rarity better: 5%, the hammer up to 20%, a pinch of Rift Dust 5%. Mythic to Legendary is 2%, 5% and 1%, because by simulation more would flood the base; four Mythic ore with a Heart or 60 Minisol stay the sure way. Rare, Mythic and Legendary sets open at Forge level 2, 4 and 6. The hot spot slides away from the hammer, faster with every blow; with reduced motion it stands still and is narrower. Everything is paid and the dice are thrown before the first blow (`S.strike`), so a reload takes nothing back. The Book is a collection now.
  - By simulation, 90 days: floor 30 on the same day as before (59 and 39), one to two Legendary pieces by luck, 700 to 1,200 dust in the fire.
- v114, heroes on the Market (`heromarket114.ts`, prices `shared/price114.mjs`). One shelf for all players; the Market holds the number in the record meanwhile, so one of ten thousand is in one place (`pass` and `rest` in `shared/record.mjs`, `sell`, `buy` and `stock` in `ledger.mjs`). 120k, 250k, 600k, 1.5M, 5M gold; a sale brings a tenth and opens at floor 10; two purchases a week.
  - A lost answer is asked again (`rec.deal`). An old copy of the save changes nothing: a sold hero goes again, and what the copy lacks for a bought one is owed (`rec.owe`) and paid from new gold.
  - By simulation the sale of spare heroes moves no floor to an earlier day.
- v114, Goals (`goals114.ts`): one big goal (what it needs, an arrow, what it opens), three tasks and their box, what is ready now, what comes later. Sentences appear only when a picture is pressed. No story, no names of floors.
- v114, Gifts (`gifts.ts`): boxes instead of rows; gifts of one kind stand in one pile, small pictures show what is inside, the sum stands above "Open all". The purse comes only while things fly into it.
- v114, the Forge: a press on the diamond says what the luck is.
- v115, Sentry (`sentry115.ts`): the mistakes that already go to PostHog also go to Sentry when `VITE_SENTRY_DSN` is set on the `game` service. No package, no wallet, no base code, no query strings. Checked against a stand-in address.

## The day, the week and the month (v116)
He asked on 2026-12-27 for bonuses, weekly and monthly events to be made anew after the model of Archero 2. Sketch and sources: `/mnt/project-files/riftforge/events/sketch.md`.
- `rhythm116.ts`: one thing a day (three tasks), one a week, one a month, each with one bar and its prizes in sight. Everything played fills the week (`WORTH`); the play of the week (`THEMES`, four in turn) counts twice; the 13th week of a season doubles everything and has no month. A finished day is a star, a full week two.
- What is reached and not taken waits in Gifts as "Last week" or "Last month". The month in which somebody begins gives half a star for each day already gone. On the first day only the day is shown.
- The hero of the month makes one run a day: as strong as the best hero of the base, no energy, half the pay, and nothing that belongs to a floor or a hero (`lent` in `main.ts`); light, the week, the tasks and Driftstone count as in any run.
- Gone: gift days 14 and 30, the season's road of 12 gifts, "Ready now" and "Later" on the Goals sheet, the endless circle of seven gifts. The seven gifts stay for the first seven days here.
- A bar with a prize to take stands on top; the day is second at the latest (v116.1).
- `MONTH_TOP` in `rhythm116.ts` switches the prize for 24 stars between a Hero chest and five key shards.
- By simulation of 300 bases floor 30 stays on day 59 at 12 runs a day; about one Hero chest a month more, Minisol of a season as before.
- v116.2: with the door open the hero walks round cover by themselves, also when the stick points straight at it (`slip` in `rift.ts`); before, a pillar in the middle of the hall could hold a hero who only pushed up. In a fight cover holds as it did. When a run stops in the walk, `run-stopped.json` keeps the hall, the hero, the foes and the console.

## Durgan Soot, the first hero from Tripo
- Durgan (`hnat`) has a body and a hammer of his own, made in Tripo Studio instead of Meshy. In Tripo a hero takes three paid steps: the body (HD v3.1, 2K texture, `face_limit` 150000), the rig (`mixamo` names) and the weapon (HD v3.0). Triangles, moves and compression are done here for nothing.
- `art-src/heroes117/hero.mjs rig.glb moves.glb out.glb 30000 [warm]` turns the body to +Z, carries the five moves over from a finished hero (Kael's here; choose one of a like build) and reduces it. `weapon.mjs` does the weapon; `warm` lets hot orange glow (furnace, ember runes), which `heroes77/glow.mjs` leaves dark.
- The picture given to Tripo must show the hero without the weapon, fists closed, arms off the body. For Durgan the hammer was cut out of the card picture and the hidden fist is his other one, mirrored; the hammer's covered handle was filled from its own wrapping.
- Tripo's colours are lighter and warmer than Meshy's: in a run the usual deepening (`ownGrade`, `room3d.ts`) turned leather orange. `sat` in `OWN` sets it per hero, `lift` the light.
- Hands: a Tripo body made from the card has closed fists, so the fingers must not be bent again (they crumpled, and the handle lay beside the hand). `fist` in `OWN` gives the way a handle runs through each fist at rest and how deep it sits; `grip80.ts` then only turns the hand. `one` is for a short weapon in one hand: it hangs at the side as on the card, points ahead in a run, stands beside the shoulder on guard (`ONE` in `weapons3d.ts`).

## Five more heroes from Tripo (v120)
- Rosael (`ruzha`, vial staff), Brunna (`yevka`, hammer), Kordrin (`taras`, hammer), Danael (`danka`, harpoon launcher) and Harrok (`ivo`, boarding axe). Same steps and rules (`art-src/heroes118/rules.md`); scripts in `art-src/heroes120/`, every hero's settings in `go.sh`.
- Four of them held the weapon in the left hand on the card and the game holds it in the right one, so their pictures were turned over: first the one for Tripo (`cut7.py`), then the card, its small twin and the face (`cards7.py`, `FACE` in `castpaint.ts`). Harrok's rope gave way to his axe, Kordrin's painted hammer to the one he fights with.
- Violet and sunny paint baked in by Tripo: `calm.mjs` (`keep`, `keepz` spare a tabard or a wrap, `head=1` takes in the head, `pale` and `rough` tame a mirror-like gauntlet), then `cream.mjs`.
- A pouch, hip plate or tube beside the hanging arm gets tied to it and tears upward: `belt.mjs` gives it back to the hips. What stays torn under the arm goes, and an undershirt closes the place: `cloth.mjs` (Harrok). Recolouring the torn faces was not enough.
- New in `weapon.mjs`: `plumb` straightens a pistol grip that Tripo set askew, `long` lengthens the lower end of a staff. A staff's `foot` (weapons3d.ts) must match its lower end, or the hand slides along it between poses.
- `fist`: change the thumb and the curl by little. More than about 0.4 opens some fists while it closes others; look at every pose at both sizes after it.

## v148: Miael and Viriel, two more on Brunna's body

- `bash art-src/heroes139/kit.sh mia` and `... vira`, no model service, no credits. `brunna(face, rgb, bright, skin_rgb)` puts the face and the hair colour of a card on Brunna's head.
- `there(u, v)` is 0 where the card is empty, so that its ground is not painted on the armour. `window(mask, box)` cuts the lit windows of a bracer from the card.
- A cable (`hose('cable', ...)`) has ONE point of the atlas for all of it: when `hero.mjs` merges triangles, a strip as narrow as a cable slides off its patch and grey bands appear.
- Glowing plates (`mia-tablet`, `vira-page`) come from `pane` in `heroes127/gear.py`: a picture cut from the card, bent, beside a short rod that the fist closes on. `OWN[id].offAt` in `ownmodels.ts` says where the left hand holds it.
- Their cards are turned over, so that the weapon is in the right hand as in the fight: `python3 art-src/heroes145/turn.py <hid>`, then `python3 art-src/avif/make.py v47/h/`. The face crops (`FACE`, `faces.py`) move with them.
- On the card Viriel's page floats over an open hand; in the fight a fist holds its rod.

## v144: Halanor and Gromdin, two with bare heads

- `bash art-src/heroes139/kit.sh halyna` and `... stepan`. Halanor comes out of Brunna's rigged body (`yevka-rig.glb`, raw file of the heroes made in Tripo), Gromdin out of Gorhak's. No model service, no credits.
- New in `kit.py`: `bob` (hair as a shell of strands round the short hair of the body), `beard` (wrapped round the jaw; its upper edge sinks into the cheeks, or it reads as a mask from above), `decal` (a plate with its own picture laid over the armour by rays), `plaque` (a round boss), `panel` (a flat piece cut out of the card), `metal(pure=, spare=)` (warm light on steel stays steel).
- `collar(..., wide=1.34)`: a wide collar needs its faces turned the other way, or one looks through its front at its inside. Runes on it are drawn, on the card they are 20 points wide.
- Bare skin that turns brown on a forehead: look at the raw paint first (`bare`), the hair mask takes all that lies above the brows.
- Shields made by `gear.py` have their bar at zero, so `HANDLE` has `z: 0` for them; with the -0.15 of the class shield the bar stands beside the fist.
- Gromdin's card is the one with the hammer (`HERO_WEAPON` no longer lends him the two-handed swing of the smith); picture version `?v=5`.
- Held back: Old Vixen's card with the harpoon in both hands (the rear hand lies open on the stock).

## v142: Skarn and MR-10 in plate, by one script

- `art-src/heroes139/kit.py <id>` keeps the tools (`take`, `paint`, `metal`, `cloth`, `helm`, `collar`, `gauntlets`, `domes`, `turned`) and one short function per hero; `kit.sh <id>` runs it with the usual steps after it, about 40 s. A new hero in plate is a new function.
- Traps. `keep=u,v node hero.mjs` (heroes117) leaves the made-up plates out of the thinning. A plate needs ONE set of weights (`stiff`): weights that differ from point to point bend its straight lines once an arm is raised. What is left of Gorhak's own plates beside a new one goes under it, with its weights; the wax seals and paper hang from the breast.
- An item in the other hand: `OWN[id].off` names a weapon file and `weapons3d.ts` holds it like a shield, in front of the hero; MR-10 reads a tablet and fires with one hand.
- Weapons: `python3 art-src/heroes127/gear.py x yarko` and `x myron` (two files).

## v139: Belthar in full plate, without a model service

- The cards share one school of armour and one pose, so a hero in plate needs no body of their own from Tripo. `art-src/heroes139/bohdan.py` takes Gorhak's rigged body, takes the head off, and bakes where every point of its picture lies on the body; the card, scaled to the same height, then paints the breastplate, belt, tabard and shoulder runes straight on to it.
- New shapes come from the card's own outlines: the helm is a round grid with the card on its front half (mirrored) and plain steel behind, sunk at the slit and raised at the gold; the finials are turned on a lathe; a smooth gorget covers the cleft of the old collar and carries the runes. All are joined to the body with one bone each, or the weights of the plate under them.
- The atlas is a quarter larger than the body's picture, so the texture leaves `hero.mjs` at 1920.
- Shield and flail: `art-src/heroes127/gear.py x bohdan`. The bell is a real one. A hero with a body of their own and a `GEAR` shield strikes on the free side only (`weapons3d.ts`), or the chain goes through the plate.
- Next by the same way: MR-10, Skarn, Gromdin, Halanor.

## v137: Strixa and Gorhak with bodies of their own

- The owner saw both on a shared class body and called it horrible; a hero on such a body cannot come near the card. The rule since then: the whole figure beside the card first, then the grip, judged by a reviewer who did not make it, 9 of 10 to pass (`art-src/heroes118/rules.md`).
- Bodies: one picture each to Tripo (25 credits a body). Source pictures: Canva, cleaned with `art-src/heroes130/ref.py`. Tripo's own rig failed on Strixa's cloak, so the skeleton is made here for nothing: `art-src/heroes130/rig.py` (joints read off slices of the body; cloth, mantle, shoulder plates and seals are weighted by rule). The whole way: `bila.sh`, `vovk.sh` in the same folder, then `finish.mjs` for runes, violet cloth and a dark back.
- `hero.mjs` has a seventh word, `upright`: how much of the borrowed moves' lean stays. A head deep in a mantle or a collar needs 0.15 to 0.5.
- Bows: `art-src/heroes127/gear.py x bila vovk`. The class `archer` in `HERO_WEAPON`; the archer stands side on, the string runs to the fist (`draw` in `ownmodels.ts` for a broad chest), after the shot the hand flies open. Their arrows are of light. `cords` in `weapons.json`: how many strings.
- Shields, maces and a long syringe for Belthar, Halanor, Gromdin and Stitch-9 were made too and taken back with that release: git, see `GEAR` in `ownmodels.ts`.

## v126: the card shows the same grip as the battle
- Seven heroes with a two-handed weapon (`hnat`, `ostap`, `zoryana`, `sava`, `ivo`, `taras`, `yevka`) have new card pictures: both hands on the handle, the head of the weapon beside the left shoulder. Mogrin (`mykyta`) keeps his: a short hook is held in one hand.
- Made in Canva's image generator from two pictures, the old card (who) and the 3D pose from `grip.html` (how). Ask for: the same person and paint, "change only the arms and the weapon", both hands and where each one is, the weapon no higher than the head (or the hero gets small on the card), a flat dark blue ground (on grey, grey steel melts into it; thin gaps are then cut by hand, `SEED` in `art-src/heroes124/cards.py`). It gives a picture about every 50 minutes. The full size comes from putting the picture on a page of a design and exporting it.
- `art-src/heroes124/cards.py` cuts, frames and writes the files and the face places. The flying machines of three heroes are pasted back from the old cards (`mate-*.webp`). The painter's files: project folder `riftforge/tripo/cards/painted/`.
- On a phone these heroes no longer need to stand smaller (`calm89.css`).

## v121: a two-handed weapon is held in both hands
- The owner on the v120 picture: two-handed hammers hung crookedly from one hand. Rule 0 in `art-src/heroes118/rules.md`. No new Tripo runs: the raw weapons were fitted again.
- Handles long enough for two fists: `rod: [from, to, k, grip]` in `heroes117/weapon.mjs`; bigger heads for Dolgrim, Mogrin and Harrok. After `yevka-hammer`: `node calm.mjs in.glb out.glb keepz=-0.81,-0.215`. `heroes117/ruler.html?w=` shows where on a weapon a hand fits.
- `sup` in `weapons.json` is the second hand's place; a hero with it and without `one` holds the weapon in two. Poses `TWO` and `twoBlow` (hammers, axes, picks), the class poses for staffs and the rifle, `PROP_GUN` (`prop`: Danael). The second hand slides toward the first when the arm is too short.
- `fist` without `l`: an open left hand closes finger by finger (Dolgrim, Mogrin, Zoriel).
- The blow is drawn back over the left shoulder (`TWO_UP`), never overhead: raised arms press into the face and fold the shoulder plates. The torso bows after it (`bn`; `bend` takes less of it, Harrok). `high` lifts the carry (Dolgrim), `edge` tips a pick forward, edge on, clear of the face (Mogrin), `out` puts Fizzwick's rifle at the shoulder.
- `heroes121/tidy.mjs` cuts a loose piece (Rosael's stiff vial) or turns stray violet or cold paint in a box into leather (Zoriel's waist and left glove).
- In one hand on purpose: Irisae's mace, Vesper's pistol, Laedra's syringe; a staff while it stands on the ground.

## The next five heroes from Tripo (v119)
- Zoriel (`zoryana`, hammer), Tobbin (`fedir`, vial staff), Vesper (`oles`, hand cannon), Mogrin (`mykyta`, crescent pick) and Irisae (`iryna`, orb mace). Same steps and the same rules (`art-src/heroes118/rules.md`); the scripts of this batch are in `art-src/heroes119/`.
- **A hand that touches the body in the picture grows into it in 3D.** `arms.py` moves such arms clear before the picture goes to Tripo (Tobbin's left arm is his right one turned over, Irisae's forearms are swung out); `heel.py` paints in a palm that the weapon had hidden (Mogrin). Look at the raw model before paying for the rig.
- A gap cut between the upper arm and the bracer leaves the bracer an open tube: `elbow.mjs` puts a dark sleeve inside (both of Irisae's elbows). `cable.mjs` ties Mogrin's chest cable to the spine, not to the arm it passes.
- Paint: `cream.mjs` takes the baked sun off armour and weapons, `hood.mjs` off Irisae's hood, `glove.mjs … even` brings a whole glove to one leather.
- New settings in `ownmodels.ts`: `clear` holds the free arm off a wide belt (Tobbin); the seventh number of `fist` curls the fingers of a half-open fist further (Mogrin). In `weapon.mjs`: `cut` drops a loose scrap, `haft` makes only the handle thicker or thinner. Compare the handle with the fist at run size too: the weapon grows there and the hand does not.
- A staff rests on the ground when standing (`foot` in weapons3d.ts), so choose `grip` where the hand then is, or it slides between poses.
- `one` works for a single pistol as well (Vesper).

## Five more heroes from Tripo (v118)
- Dolgrim (`sava`, battle axe), Fizzwick (`kit`, arc blaster), Laedra (`lada`, syringe), Zinael (`zina`, staff) and HM-4 (`ostap`, hammer), made the same way as Durgan. The pictures given to Tripo come from `art-src/heroes118/cut5.py` (bodies) and `weap5.py` (weapons).
- **Before anyone shows a hero with a weapon: `art-src/heroes118/rules.md`.** Every line, every pose, close up, judged by someone who did not make it.
- Dolgrim swings like a smith (`HERO_WEAPON`), but strikes in the time of his own class (`strike`), so the numbers of a fight are the same.
- `fist` is read off the rig: the way from the little finger's first joint to the index finger's, in the rest pose. Where Tripo left the finger bones at the wrist (Laedra's left hand) it is guessed.
- `one` also works for a staff (`ONE_STAFF`): on the ground when standing, slanted up in a run, thrust at the foe with the other hand free. For a syringe it is `ONE_NEEDLE`: held up beside the shoulder while standing.
- `fist` takes three more numbers: how far along the hand the handle lies, how far out of the palm, and how far a thumb that Tripo left standing is laid over the handle (HM-4). Try values without touching the code: `grip.html?...&own={"sava":{"thin":1}}`.
- A hand that the card hid behind its weapon can come out torn (Dolgrim's right one). `art-src/heroes118/otherhand.mjs` puts the mirrored left hand in its place, from above the elbow down, and closes the join with a dark lining. Look at it from behind too (`v=back,behind` in grip.html): that is where the first tries were torn.
- `back` in `weapon.mjs` takes out the bare rod behind the hand: the end of Laedra's syringe went through her strap.
- On a phone's hero card the stones lie in a row at the feet, and Dolgrim, HM-4, Durgan and Fizzwick stand smaller (`calm89.css`), so the whole weapon shows.
- `out` holds the weapon hand further from a wide body, which would swallow it (Dolgrim's fist sank into his thigh).
- The owner wants no wrenches: a real weapon for each hero. Laedra's syringe stays, by his word (2026-12-27); a crossbow sat askew in her fist. Two pistols did not work for Dolgrim either: his fists are closed round a straight handle, so he has an axe. The blaster and the axe were made in Tripo from words (HD v3.1, 60,000 faces).
- `art-src/heroes118/glove.mjs` takes the light of a removed prop off a glove: the purple of Fizzwick's tablet, the pale end of Dolgrim's old handle.
- Fizzwick holds the blaster in one fist (`one`, `ONE_GUN` in weapons3d.ts), as on the card: his open left hand held nothing. `pair` there gives a `pistols` hero a weapon in each hand; nobody uses it now. `low` lowers the weapon.
- A prop that was cut out of the picture can leave skin between a hand and the body. `art-src/heroes118/bridges.mjs` cuts it away (Fizzwick's tablet stand); `stretch.html` lists triangles that grow long in a pose.
- `string` and `front` in `weapon.mjs` restring a crossbow that Tripo strung toward the muzzle and shorten its rail (Laedra's, no longer used).
- `hero.mjs … green` and `warm: 'green'` in `weapon.mjs` let bright potions glow; `gain` dims them where a run would wash them out.
- The cards of Dolgrim and Fizzwick (`public/img/v47/h`, `?v=2`) hold the same weapons. Nothing was drawn anew but the weapon: `art-src/heroes118/card/` renders the weapon's own GLB with the light of the card (`card.html`, put beside index.html, and `render.cjs`). Dolgrim's painted hand and handle stay and only the head changes (`axe.py`); Fizzwick's blaster goes under the painted hand (`put.py`). `sizes.py` makes both sizes and the face centres of `castpaint.ts`; then `art-src/avif/make.py v47/h/`. The scripts read a working folder `/tmp/w`; its contents are in the project files, `riftforge/tripo/five/card/`.

## Another floor in every room, another crystal on every star (v122)
- Each of the six halls has one photograph of its deck, so all 20 rooms of a floor looked alike, and the foes were violet everywhere. No new pictures were made.
- `floors122.ts` lays the deck anew on a canvas for each room: plain slabs, two or four smaller seals, half a seal at the wall, a dark crack, iron grates. A turned slab has its relief turned back (red inverted), so the light falls from one side. `floorOf` shows all eight before one comes again; a guardian has the great seal. The walls keep the photograph. `layFloor` is the same for the relief map (`relief`: it only cuts, never paints).
- What glows is painted in dim cyan and takes the room's colour in `roomlife.ts` (`dimCy`). It stays dimmer than the channels, so that a warning on the floor is the brightest line.
- `coatAt` in `worlds.ts`: the violet crystal on the foes becomes amber, ember, ice, moss light or gold, by the star (`uCoat` in `foes3d.ts`). Shapes, family signs and the violet glow of an elite stay. `calm` in `halls.ts` quiets the veins and pale gold of the glass hall.
- To look at one: `?debug3d&room=4&hall=glass&coat=ff9a1f`.

## Sheets that squeezed their words (v123)
- `tidy123.css` holds only spacing and wrapping: "Get stronger" by the width of the sheet (a container query), Growth, the galaxy, a building's sheet on a phone turned sideways.
- What is missing for a building is said by its price alone: a red chip with "0/2". The run button no longer repeats it.
- `placeSky` in `galaxy.ts` keeps the lowest star's name above the card; on a short phone only the next closed star says what opens it.

## Every foe attacks in its own way (v124)

A wind-up has two beats (`foes3d.ts`, `last`): three quarters of the pose, a hold, then in the last fifth a deep coil that trembles. Nothing is drawn on the floor before a blow except the shadow of a body in the air; the pose has to tell it.

Small foes (footprint radius up to 28, not elite) wind up with the whole body (v125, `coil` in `drawFig`, rift.ts): they draw back up to 17 px, swell by up to 30%, and snap back at the blow; the biter also hops up. It is only the picture: where they are and what they hit does not change. `atCoil` gives their lights the same place.
The owner: a foe must be seen to strike, each group in its own manner, no red circles; red only where a blow leaves something on the floor; players learn the attacks by themselves.
- **Pictures**: `foefx.ts`. `wind` is what gathers on a body before a blow, `strike` the moment it lets go, `dash` a run, `land` its end, `shot` a thing in flight, `haz` what is on its way to a spot, `spill` ground that goes on harming, `fuse` and `blast` a body that goes up. All drawn with the hall's lights (`lights54.ts`, kinds 15 to 23) and solid props; without 3D the same calls draw flat.
- **Rules**: `rift.ts`, `FOE_ATK`. New moves: `lob` (toad: a ball of acid, then a puddle), `leap` (brute: the whole body comes down). The scorpion's stings run under the floor, the chanter drops a bell, the spider leaves a web that holds the feet, imps and sappers leave fire.
- **Guardians** throw a thing of their floor (`guardShot`): crystal, glass, fire, void, slag, ghosts, lightning, rivets, acid.
- **Red** belongs to `spills` alone. Their bites spend no block and give no moment of safety. Wind-ups are 15% longer on floors 1 and 2, 8% on 3 to 5, since the marks went.
- **To look at one attack**: `/art-src/foes/attacks.html?debug3d&room=2&depth=3`, then `ATTACK('spider')`, `TO(0.9)`, `TICK(0.2)`, `SHOW()`.

## Places the walk had not reached (v163)
- Raid sent and collected, an arena fight given up, the Keep raised and both growth sheets were walked by hand.
- "Get stronger" after an arena fight opens with the hero's own power. `strongerSheet(0)` means no floor is asked for; before, a page opened straight in the arena named a power no floor has.
- The Town tells of one new place a visit; the others that came back with it just stand there. In the Temple the chest that waits steps onto the altar once the last of another kind is opened (`nextOnAltar`).
- A haul of more than twelve tiles: gold and dust make one low row, so nothing hides under the button.
- The strike in the Forge: on a phone the dark starts right above its words (`.fg-dbox::before`), so they never stand on the ore's names. Rarity names fit at 360 px in every language. The equip button says the short name.

## A new player's second run and after (v161)

Walked from "Play free" through three runs, a loss, the Forge and the first arena fight, pressing only the lit button.

- The level button on a hero at the limit names what can really be built (`hallStep`): a new base's Hall waits for the Keep's second level, so it says "Raise the Keep". While neither can be built the orange button on the squad page is the run.
- A forged piece that is no better leads on: to the next one when there is ore, else into the Rift, not to a page without a next press.
- The finger in the arena leaves a fighter who fell or whose power has gone off (`hand91.ts` asks again whether the button still fits its selector).
- The result of a run: no words of the fight in the kept picture, nothing under the sticky button, no foe and time count beside more than eight tiles, long words break inside a tile.
- A road reward that waits stands above the lock on the squad page. The Town's pill opens the Keep itself when the Keep can be raised. The Town's first toast is gone: the pill and the finger say it. In the arena's result a hero who did it all stands once.
- "Get stronger" says "Up to level 6" where it only said "6".

## The first seconds (v155)

- `index.html` has its own few lines of style and a `#door`: a dark ground at once, then the title's picture as soon as it is there, with one moving line. `boot.ts` takes it away when the game has drawn itself. On a slow line (1.6 Mbit, 150 ms) the first paint moved from 4 s of white to 0.5 s, the picture from 5.4 s to 2.7 s.
- Tried and left out: asking for `main` before the language. The button came 0.3 s sooner, the picture 1.7 s later.
- A new hero's number: one tap finishes the whole striking, not one step of it.
- The first result says one thing, the chest. The clan's "You gave today" stands where the button stood.

## A lack is not orange (v153)

- Raids: "more power needed" is a plain button, and hiring from the Market waits (plain) while a party stands at home with its haul.
- The week's and the month's bars: one press on any prize that is ready takes all that are ready on that bar. A finished week says "All taken" where its button was.
- The hero of the month's run has no "0" beside a bolt: a price of nothing is not written.

## The evening of a day (v152)

- Used-up fights: the friendly fight stays, as a plain button. Orange means there is something to win.
- The Forge's result: when a stronger free piece of the kind lies in the bag for that hero, "Forge another" leads and Equip is plain.
- A hero's page has one orange button. A level, if the purse reaches; else the barracks, if they can be raised; else a run. The way to a run stands there once.
- Three finished tasks are one press, "Open", and it pays every part not taken yet. A part is taken on its own only while a task is still open.
- Raids on the smallest phones on their side (up to 720 px): one line for the land, one for the button, the three left pins apart.

## A lighter way in (v151)

- The build ends with `share/pack.mjs`: every script, style and language file gets a brotli twin (`.br`) beside it. `server.mjs` sends the twin to a browser that reads brotli, gzip to the others. A twin that is missing is never an error.
- `src/lang/unused.json` is a list to act on, not a museum: every text a language file holds is downloaded by each player of that language. Drop what no code says any more; keep what is put together from pieces the code still has (a text can be read as one sentence on the screen although no line holds it whole). A test fails above 400.

## One way for raids to come home (v149)

- Collect on the Rift page opens the haul sheet of the raid map for every raid that has nothing to ask, after the notice with the rest. `collectAllRaids` paid them without naming what they brought and is gone. A question from the road or a guardian waits for its own press there (`raidsPlain`).
- A road event of a raid without a fight ends on the haul sheet: the end of the story stands above the tiles, the gain is said once, one button (`straight` in road.ts). A raid that still has a fight keeps the step between.
- A lost fight is titled "The guardian held" and its button is plain. Of several raids at home only the first has the orange button.
- Every road event has its own painted picture now (`tracks` was the last).
- Room chests that wait glow and keep their room's number; the word "Open" four times in a row ran into itself on a narrow phone.

## The Market does not sell what you already have (v147)

- The sheet of a piece on the stall looks into the inventory first (`better` in market.ts, `bagBest` in shop94.ts). When a free piece there is as strong or stronger, the sheet shows that one and the button is "Wear yours", without a price.
- Selling is held, not tapped, for Mythic and Legendary pieces and for any piece that would make one of the five stronger (`dear`).
- When the last helpful piece of a kind is bought, the list goes back to All by itself. Own price lives in one place: Sell on the piece's own sheet.
- Heroes, Gear: the row of the worn piece opens that piece, where levels, tempering and Unequip are.
- A pasted save says how many heroes, which Keep level and how much gold it holds before it replaces the base (`peekSave`).
- Words that rise over a button (`rise`) are measured again after the translation, so they stay on the screen in every language.

## Raids and the Deep run come home the same way (v146)

- A raid's haul follows the end of a run: the guardian's chest and a relic first, one tile per ore with a dot for each piece, gold and dust last. The chest is a tile, not a sentence.
- One press on Collect brings in every raid that has nothing to ask, on one sheet. The day's prize (`givePrize` now returns `Won`) lies among the tiles; a recipe from the road has its own. The page stays at the land they came from and offers the same squad; a gold dot on the map marks a land with its prize still open.
- The Deep run says "New best: room 33", offers another go,; its two chests are one tile. With every prize of the week taken, one line stands where the row of prizes was.

## A whole haul on one screen (v143)

- The result of a run was seen for the first time with real loot (the test address had made every run a practice one). A cleared floor brings up to twelve things; they now fit on a phone without scrolling.
- Order (`row` in main.ts, `w`): chests, shards, land and relics first, then ore, then light, gold and dust. Ore from the rooms' chests lies with the ore of the run, Minisol from several rooms is one tile. (Before, a room that gave ore and Minisol said only the ore.)
- Gold and dust are an icon and a number, no word; a screen reader gets the word. The same in a raid's haul.
- The prizes of Survival's fifth minute and the Deep run's twentieth room show their ore and relic as tiles (`Prize.ore`, `Prize.relics`). Survival offers another go like a floor does; back on the Rift page the floor that has just opened is shown.
- The question about the game waits when there are more than six tiles. On a phone on its side the haul takes two rows and the ways out one.
- The kept picture of a guardian's last moment has no gold haze over it any more (`.hres-stage.still.won`).

## The first fights in the arena can be won (v142)

- Seen in the analytics: the only player on a real phone lost every arena fight, with two or three Marshals and recruits.
- `easeOf` (duels.ts): a recruit has only the plain power of the trade and every rival has their own, so each place without a Marshal takes 1.5% off the rivals' power; each fight lost in a row takes 4% more, three at the most, and a win takes one of them back (`DuelState.low`). The power on the card is the lowered one, nothing is hidden.
- With an open place and nobody on the bench the button leads to the Temple, where the next hero comes from.
- The easier squad is the chosen one until three wins and after two losses in a row.

## A loss that leads where it says (v141)

- Arena: when the front fell first and a better order is possible (`canArrange`), the orange button puts the tanks in front (`arrange`); otherwise it opens "Get stronger".
- A Marshal's road (lands65.ts): while a reward waits (`roadDue`) the level button is quiet; after taking it the card stays where it was (`taken`, `roadUp`) and the new step lights once. "Go" names the place. The map of the lands has no introduction, what to do stands before the tale.
- A loss far below the ask, sideways: cause and power bar fit above the buttons.

## Second presses that show, a quieter pause (v140)

- `minisolYes` (answer69.ts): the first press on a price in Minisol lights the button (`.asks`) for the six seconds in which the second press counts. The words above it fly away sooner.
- The pause: two buttons in words, sound and the hand as pictures beside the sliders. Sideways the run's top bar hides while the pause is open.
- The code sheet without a code shows only why and "Try again". A listed piece leads with its listing and does not offer to be worn.

- `olds.mjs`: every version leaves the parts of its page (`dist/assets`) on the lasting disk for 36 hours, at most 200 MB, and the server looks there when a part is missing. A page opened before a release plays on instead of losing its chest or map.
- The squad: a free place is a big plus, the first of the sorted list is the lit one, the sum counts up as the new Marshal steps in. Sideways the list has two columns.
- Phones up to 780 px wide on their side: the Rift's power row ends before the start button.

## Powers that do not wait for ever, and a tidier profile (v138)

- The arena and every fight of squads (`clash5.ts`): a full power of the player goes off by itself after `IDLE` seconds until the first tap of the fight, after `HELD` seconds once the player has tapped. Before, a player who did not know about the tap lost all fights, even against the easier rival. Win rates against the easier, even and harder rival: automatic 88/49/16, no taps at all 65/21/4. Fights that play themselves are unchanged, so `RULES` stays.
- The profile opens with the base; portrait, frame and crest are folded, the wallet is a button in the last row. `.btn[hidden]` is really hidden now ("Install" and "Bring back the other copy" used to show always).
- Run setup: short tabs (the title says the whole name), prizes are a picture with its count and time. Sideways the tabs stand beside the picture.
- Guild and Centre sideways: the press of the day comes first.
- The frame kept for a won floor shows the guardian, wherever the hero stood.

## Four more painted road events (v135)

- `squad`, `storm`, `stranger` and `wounded` have their own pictures in `public/img/raids`. A return visit uses the picture of the first meeting, so its text must not contradict it (nobody "stands" who sits in the picture).
- On a phone held sideways the picture is shown whole with the title and text under it, and the answers stand on the right.
- What an answer costs is a coin with a minus, beside what it brings. "Not enough" stays in words.

## Clan, guild, raids, goals and gifts with less to read (v134)
- A bar carries its own count under it ("197 of 1,000"), so no sentence repeats it. The clan's page has no rules in its boxes; they stand behind "?" (`howRows`).
- Before the clan's cup the guild's one orange button is "Start a run" (its page and its map); from Friday it is the cup. The Centre has the same button until the day's influence is full.
- The prize of a raid is one line on short screens, upright and sideways, and stands clear of the Send button (`tidy123.css`).
- Gifts have one button: the small "Open" is there only when a single gift is ready; the box itself can always be pressed.
- A choice on the road shows what it brings when it works (`winsOf` in `road.ts`) and its odds as a bar with a number; the reader decides, nothing is lit for them.
- While a party is home, "Send" is a quiet button: the one orange press is the party that waits.
- Barracks: the next level is numbers ("8 > 10", "5% > 10%"), and what is missing leads to the Rift. The swap sheet has one arrow button a row and the power as a number.
- A raid that asked a question ends with the haul on a sheet; a plain one stays a notice, with the relic as a picture.
- `public/sw.js` keeps one copy of the page and drops the build files a new version no longer names (they used to pile up on the phone with every release).
- A phone on its side (last block of `tidy123.css`): the main press is on the first screen of gifts, clan and squad; a notice stands at the right; the choice of three gives the words two thirds of a card.
- To look at another day of the clan's week in a test page: `?debug3d&clanday=4.4`.

## Gauntlets for the furnace, a fire in the lantern (v150)
- `gauntlet()` in `foes.py` hangs a finished hero's forearm and fist from any elbow (lean, width and length to taste, `burnt()` for the colour). The furnace has two; the right one carries the ladle.
- Rivets of the furnace are laid on their plates by the plate's own radius. Before, they hung in the air round the shoulders.
- The spider's lantern: dark amber glass, tongues of fire, a cage of thin bars; its thorax is dark iron with brass veins instead of a gold dome. In the shader the lantern lights the metal that faces it, and the furnace's fire its own mouth.

## Iron that is iron, not glass (v149)
- Reviewers kept calling the guardians' iron "glass with the floor showing through". Two causes in `src/foes3d.ts`: a running-bond grid of seams, made for small foes, lay over round bodies and looked like paving; a pale blue rim lay over the metal like a film. Figures 22 to 27 (`uDeep` above 0) have neither now. Plates and rivets belong in the shape.
- In its place: a thin light on the upper edges of metal only, and soot by noise instead of along the grid.
- `views.html` leaves the grid out as well, or it is baked into a sheet that is taken from the figure itself, as the knight's is.

## The Engine Knight in a suit of plate (v147)
- Shapes built from code stop looking real at a chest, an arm and a helm. The knight's torso, arms and helm are now taken from a finished hero model (Belthar), at no cost: `art-src/foes/plate_body.py <unpacked hero .glb> art-src/foes/plate-body.npz` keeps the part above the hips, flattens the shoulder spires and bends the forearms forward; `graft()` in `foes.py` puts it on the figure's own bones, `tone()` recolours it (blued iron, brass, ember instead of cyan).
- What keeps it from being a copy of the hero: the crest, two smokestacks behind the shoulders, the gear for a shield, the drill lance, the boiler, a firebox grille at the waist and four plated legs set wider than the boiler.
- Its sheet is its own render, not a painted one, so a change of shape needs no new picture. `uDeep` .985 marks its iron in the shader: less mirrored sky, or dark plate reads as glass.
- The clan picture is taken from the figure itself: `portrait3d.cjs`, then `portrait3d.py`.
- When one figure is rebuilt with `foes.py new127`, all six come out unpainted: run `paint.py` for all six before `split.py`.

## The serpent and the abbot once more (v145)

- A new painted sheet for the two (`D`, kept outside the repo with the other sheets) did not beat the old one on the figures: smoother bone, less pattern in the cloth. The figures keep the old sheets; `D` gives only their pictures for the clan and the fall sheet (`art-src/foes49/portraits.py`).
- What a player tells apart at phone size is the face. So the serpent's fire is green with a dark rim, and the abbot's mask has dark slits with cold light in them, both in the shader (`uDeep` 1.7 and 1.015) with the abbot's slits built in `foes.py`.
- The abbot's mask and claws take their colour from the build, not from the sheet; his robe has two lighter panels in four and is no longer darker toward the floor.
- Checked side by side with the version before by a separate reviewer who was not told which was which. Darker, yellower bone was tried and looked like wood.

## Guardians: iron, bone and cloth (v138)
- Soft blots of a painted sheet on plate read as glass: iron of the six keeps its built tone, and wear (`nick`, `worn`, `oil`) is drawn in the shader at a size a phone can show. Old bone has stains, the abbot's cloth a woven figure.
- `art-src/foes/attacks.html` clears pillars from the hero and the foe before a picture, as the game pushes both out of them.

## The six new guardians, worked over (v136)
Same bodies, bones and attacks as v133; better shapes and surfaces, no paid generations.
- `foes.py`: `lame()` is a bent plate with a worn rolled edge, `scallop()` a torn wing edge. `BUILD` stretches a figure. The knight's toy key became a steam governor.
- `paint.py`: `OWN` says how far a part keeps its built colour where the painted sheet misses it.
- `foes3d.ts`: the light of the paint is held near the part's own; iron has soot and rust at its seams and mirrors the hall in bands (`steelC`, scaled by the light that falls there). Without the bands it reads as glass.
- A glass double of the abbot lays its depth first (`shellMat`), so nothing behind its own surface shows.
- A charge that lands throws the knight 100 px back and the spider 60 px, so that the hero is seen; it is clamped to the room and pushed out of pillars at once.
- Reviews compare new and old sheets side by side; one picture alone gets a point more or less from one reviewer to the next.

## Ten bodies for thirty guardians (v133)
- **Who has which body**: `body` in `worlds.ts`, 0 to 9. The first ten floors show ten different ones, no star shows one twice. The same number picks the order of attacks (`STYLES`, `foeai.ts`), the reach and size (`BOSSES`, `rift.ts`), the shot and the colour (`guardfx.ts`, `foefx.ts`). A mini-guardian and the halls of the season look it up in the same way.
- **An attack of its own**: furnace `bellows` (fire swept across the hall, it leaves burning ground), serpent `coil` (runs a ring of acid round you, then through the middle), spider `net` (webs, then a jump on them), abbot `mirror` (steps among glass doubles; one hit breaks a double, the true one stays open after the throw), engine `gears` (wheels that come back from the walls), moth `beat` (pulls you in, then the burst). Those that last keep their time in `e.chan`.
- **Figures**: `art-src/foes/foes.py <out> new127`, then `add.py` and `split.py`. Arts 22 to 27; the gear is prop 124 in `powers.bin`.
- **Pictures**: the six are painted two on a sheet in Canva (`views.html` twice, one above the other, then `paint.py`); `art-src/foes49/portraits.py` cuts the three-quarter look for the clan and the fall sheet.
- **The clan** has ten bosses too (`clan60.ts`), one a week.
- **True size**: `attacks.html` shows a guardian at the size it has in a fight; before, they stood at half of it. `lightsOf(e)` in `foefx.ts` scales a guardian's effects to its body.
- **Touch**: `crash()` is what one sees when a charge lands; `smash()` is what follows a slam. Contact with the serpent does not hurt while it runs the ring, nor for half a second after; gears do not cut for the first quarter of a second; the heartbeat never pulls a hero into contact.
- **Surface**: `uDeep` in `foes3d.ts` adds what a painted sheet cannot hold: 1 for steel and hide, 1.35 for the furnace, 1.7 for old bone (pale, with cracks). Phones get the full sheets for guardians only.
- **Paint keeps to its part**: where the sheet and the part's own colour disagree, the shader takes the light of the paint and the colour of the part. Gold trim no longer runs onto cloth, plate or bone.
- **Glass doubles**: `uDis = -1` turns the abbot (art 25) to glass. His blending is always on, so no new program is built in a fight. They stand on an arc that leaves the side of the camera open.
- **Weight**: `K54.crack` under every heavy blow; a charge that lands stops a step short; the serpent breaks the stones in its way (`crush`), with `rubble()`.
- **Is a guardian fair?** `art-src/balance/autopilot.html?debug3d&room=20`, `pilot({ depth, cls, strong: 2.5, grace: .95 })`: `bossSecs` and `hurt` against the version before.
- `tests/bosses128.test.mjs` holds these rules.

## A picture of its own for every raid event (v127)
- `public/img/raids/<id>.webp`, 1040 x 585: one large subject in the upper middle, the lowest third plain ground (the sheet fades it into the words). Words and rules for the pictures: `/mnt/project-files/riftforge/v124/prompts.md`; `art-src/raids/cut.py` cuts a 2x2 sheet.
- Nine are painted (v135 added squad, storm, stranger, wounded); only the tracks still borrow. `raidPic` in `cards.ts` lists them; until the others come, `WAITING` names the picture they borrow.
- Raids on a short phone: the heroes stand above the prize, so they are seen over the send button. The kept picture of a run's best blow has no words over it (`rift.ts`, `snapDue`).

## Forge, a piece of gear, selling (v132)
- What came off the anvil: the rarity stands first and large, then the piece, its power and the strike's bar. The ore properties ("Craft +19") are no longer shown anywhere: they never changed anything.
- The three blows are three hammers; a blow done shows its score.
- A piece's sheet: picture, rarity, power, what it does in the Rift, the gain for the hero, Equip or Sell, Level up. What one only reads, merging that lacks pieces, and Break down stand behind More (`moreOpen` keeps it open while the sheet is drawn anew). Equip closes the sheet and says the power before and after.
- The Market's sell shelf shows what the player really gets (`exchQuote().net`, the fee already off). The Exchange's daily gold is said only when it runs short.

## The end of a fight (v131)
- A guardian's fall uses the superpower's darkness round the fallen one (`castOn`, `castMs` in `rift.ts`) and one gold wave; only when no other guardian stands.
- The frame kept for the result has no bars, numbers or darkness (`snapDue`), and its subject stands above the title.
- `wayBack()` in `squad59.ts`: the squad opened from the arena has a button back; it goes as soon as the player opens another tab.
- The arena's result shows no win bonuses of later fights and no "nothing lost" line. On a sideways phone its two buttons stand side by side.
- The hero from the chest is named as they land (`.named.say`), and the whole show is about a second shorter.

## The big moment of a fight (v130)
- A superpower: 0.14 s of held breath, the hall sinks into the dark round the hero (`castAt`, `castR` in `rift.ts`) and one wave crosses the floor. No name in the air. Reduced motion keeps only the small ring.
- `heroBar()` draws the hero's bar after foes and effects, longer and with a pale edge. A blow's red edge, shake and number grow with the share of health it took (`hurtK`).
- The offer of a level that came with the last foe waits until the room has been clear for 0.6 s. Reels stop after 460 to 680 ms.
- The next room is said by its mark's colour; the words are for screen readers (Survival keeps the time).

## A player of the second week (v129)
- From a walk by a separate reviewer. Raids: after a party leaves, the card moves to the furthest rift the others can take; a rift whose party is out and that nobody else can take shows the clock, never an orange dead end.
- A notice with a button in the Town hides the building names it would cut (`shade` in `notices.ts`).
- Get stronger: three steps, the rest behind "More ways". Other runs show their pay as pictures (`pay` in `RsSide`). The ember shows have/need, and what is missing is brought by a run.
- Collect all shows more than two kinds of ore as one number.

## Fewer numbers, one lit button (v128)
- From a walk by a separate reviewer. Rift: under 60% of the floor's power "Get stronger" is the orange button and Start is quiet (`weak` in `riftscreen.ts`).
- Forge: the luck is a bar (what is there, striped what the hammer may add) with one range; the kinds speak by their width, the percentages stay in the labels for screen readers. A tap on the bar still says it in words.
- A run with more than six prizes lays them four in a row. The hero's reveal goes on with "Continue". A lost arena fight has no rank bar.
- The forge on a sideways phone: from 821 px the strike stands beside the picture, below that it takes the middle of a dark screen; the forged piece stands left, its words and buttons right.
- How a special room plays is told the first two times (`newTip`, `rift.ts`), then only its name.

## v152: the Glass Abbot in a finished hero's coat
- `art-src/foes/robe_body.py <hero.glb> robe-body.npz` cuts the cowl, coat and arms out of a hero model (`eos`): no legs, no crumbs, forearms bent forward, hands lengthened. Besides points, faces and colours it holds `k` (the kind of each face, so that hands are ice and buckles metal) and `tip` (where each finger ends and points: the talons are set there). `graft()` in `foes.py` takes both.
- Around it by hand: torn panels with gold braid, the stole, sleeves, mask, rose window, splinters. Keep splinters few and thin behind the cowl, or the window cannot be read from above.
- `views.html` draws the abbot without the rows of scales of a beast's hide and with crystals in their own colour, because his sheet is baked from that page.
- `foes.py` stops with an error and the old files stay: look at its output before judging a picture.

## v156: the Heartmoth with a real moth's wings
- `plate_body.py <hero.glb> queen-body.npz bend=55 low=1.02` gives her torso and arms (hero `nyx`); `low` is where the trunk is cut. A strap's own little bone (`Bone_…`) now goes with the limb it hangs on: before, a piece of forearm hung on the trunk and stretched when the arms rose. `graft()` leaves out a part whose bone is None.
- `art-src/foes49/wings.py <sheet> <out>` paints the wings on her sheet by rule: bands by the way from root to edge, veins from the root, eyespots. Run it between `views.html` and `paint.py`. For a portrait: `portrait3d.cjs … whole`, then `CELL=1024 python3 wings.py` on both pictures, cut out the first square, `portrait3d.py`.
- `APART` in `paint.py`: arms that hang before a wing keep their built colours, or the claws are printed on the wing behind them.
- In the shader (`uDeep` .9) her sheet is not held to the built colour any more: that hold made the old wings one flat red.

## v154: Orisae on Danael's body, and a repainted card that stays sharp
- `bash art-src/heroes139/kit.sh orysia` (`heroes139/orysia.py`), no model service, no credits: Danael's rigged body, own head and gauntlets, smoke pistol in the right hand, Oversmoke lantern in the left. An old sleeve must be shrunk inside a new gauntlet, or it comes through when the arm bends.
- A card repainted by an image model comes back softer than the old one. `art-src/heroes154/sharp.py` bends the old sharp card onto the new pose (affine from matching points, then optical flow) and `hand.py` keeps the new picture only where something changed (her fist and pistol). Then `heroes124/cards.py`; `EDGE` there leaves air beside a weapon that would touch the border.
- The Old Vixen's repainted card is held: her pose changed too much for this, and two thirds of the fine detail is lost.

## v159: fifty rooms a run (its files and flag are called 158)
- Floors, halls and the far side have 50 rooms (`ROOMS`, `rooms.ts`), the first lesson 10. Five stretches of ten: `guardDepth(depth, room, deep)` in `worlds.ts` says whose guardian stands there. Room 10 is the world's own small guardian, 20/30/40 those of other worlds of the star, 50 the guardian. In the Deep run all five are full guardians. Anything drawn or hued by the guardian asks `gd()` in `rift.ts`, never `o.depth`.
- The climb is `CA0`, `CA`, `CB` in `rift.ts`. Autopilot, rooms reached: floor 1 at 1.5 times the asked power 26 to 32, floor 3 at twice 31 to 39, floor 12 at 1.3 times 38. Few runs each, so read them as a range.
- Energy: `costOf(mode)`, 10 a run, 5 for Survival. A run that ends before `HALF_WAY` (20) gives 5 back and tires half as much (`rest62.ts`).
- The next floor: clear it, or reach room 40 twice. Six chests at 5/10/20/30/40/50 are worth what the four were.
- Pace: `sim.mjs`, `rooms20` is the game before. Floor 30 on day 62 (was 59) for a daily player, about day 40 for a keen one. `ROOM_GOLD_K` went from .6 to .42 for that. Relics come per guardian, so a long run brings about twice as many: the model counts that (`RK`).
- Old saves: `toFifty()` in `move158.ts`, once (`r158`). The older moves keep their own literal numbers: never put `ROOMS` back into them.
- Tales: `tales158.ts`, 30 of five pages, one a cache (rooms 6, 16, 26, 36, 46), once each, only on a floor's own run. Written in English and Ukrainian; the other six languages show the English page. They must agree with `shared/night.mjs` and `notebook.ts`.
- A run cut off by a closed page goes on once from the door it reached (`RunAt`, `goOnSheet`); closing the sheet pays it as it stands. If the Rift does not load then, it is paid too.

## v157: the base in 3D, on trial
- Players keep the painted Town (`town2d.ts`). `?base=3d` opens `town3d.ts` instead; `/base.html` is the way in, with its own save `base3d` (`base.html?new` starts it over). It becomes everybody's Town only on the owner's word.
- `base3d/scene.ts` and `public/base3d/` are generated by `art-src/base3d/to-game.py`; how the scene, the painting and the saves work: `art-src/base3d/into-the-game.md` and `art-src/base3d/v2/README.md`.
- Raise `V` in `art-src/base3d/to-game.ts` and `?v=` in `town3d.css` when a file in `public/base3d` changes.
- `npm run walk -- --query base=3d` is the usual walk with this base. Not measured yet: frame rate on a real phone.
- v163: three gates with their own shape and fire (`v2/gates8.py`, its `fortress()` is the wall of all three; a won gate keeps a trace of its enemy), laid into the three paintings by `v2/gatepaint.py`; `v2/pave.py` ages the yards. A round button (`.b3-more`) goes to the lower lands and back. Marks of a move: a thin line behind the building and one badge at its foot.

## v155: Lethiel, one head put on another body
- `bash art-src/heroes139/kit.sh lesya` (`heroes139/lesya.py`), no credits: Brunna's plate with narrower shoulders, the hooded head of Zinael's body grafted on it (`/tmp/w/zina-p.glb`, with its own squares of the atlas at x >= 2052), a cape, the standing collar of the card, a satchel and two flasks made there.
- `own=0.8` in `calm.mjs` and `finish.mjs` leaves alone what is painted below or to the right of that line of the atlas. Without it the violet cape turns to steel.
- A cape follows the legs only a little (weight .22) and bulges back at the knee, or the raised heel goes through it.
- Her card is still the old one, without the pen in her hand.

## v162: the lamp spider and the abbot's glass
- Spider (`lampeater()`): legs of four sleeves with bristles, a scythe for the last joint, eight black eyes with a coal in each, teeth inside the fangs, a dome of lit glass under iron tracery in place of the roof that hid the fire from the game's camera.
- `uDeep` 1.005 is his own look in the shader: glass hot low down and sooty at the crown, fire light (`warm`) and a wet sheen (`wet`) on the shell, rust on the lantern only.
- Abbot: glass, hands and mask are dark inside and bright along edges and cracks (`cold`), amethyst in place of pink. Two modelled faces (porcelain, ice) were tried and lost to the shard mask with the reviewer.
- What stands under the floor is no longer drawn as "behind a pillar" (`foe-ghost158`): tips of sunk legs were pale wedges on the stone.

## v157: the bone serpent and the Slag Marshal
- Serpent: `spine()` makes a round, swept blade (flat facets looked like glass); `aged(objects, at)` darkens old bone toward its joint, so the grime is in the shape and not in the sheet. Her crown is two open hoops, the upper one glows. In the shader (`uDeep` 1.7) only green parts burn green.
- Furnace: torso, arms and helm of hero `ostap`: `plate_body.py <ostap.glb> forge-body.npz bend=24 low=.80`, made broad in `furnace()`. The hearth is a real hollow with coals; slag has a dark crust (`lava` in the shader). Its sheet is its own view, sharpened (`go1.sh` in the project files).
- `views.html?...&painted=1` shows a figure with its sheet and wear as in the fight; `portrait3d.cjs` uses it, so a clan picture now looks like the boss itself.
- `foes.py` errors are easy to miss: the old files stay. `go1.sh` stops on them.

## v158: Stitch-9, Lumiel and Old Alder, the last heroes without a body of their own
- No model service, no credits: `bash art-src/heroes139/kit.sh marta|svit|alder`. Every hero now has an own battle body and weapon; `herolook.ts` keeps only the looks over the class bodies.
- Stitch-9: Danael's slim body, a plague helm made there, the syringe (`heroes127/gear.py x marta`) across the body in both hands.
- Lumiel and Old Alder share `heroes139/robe.py` on Zinael's body: `strip()` hangs cloth cut out of the card in front of the body, `ring_()` makes a standing collar, `drop()` and `crumbs()` take the old dress away without leaving threads. Lumiel's hood is empty: a smooth black shell with two lights hides the face.
- Alder's coat front is two such strips with the card's gold edge; the torn dress below the hem is cut off. His beard is a strip on the head bone whose edges sink into the cheeks.
- Atlas strip below y 2048 is 512 high: picture height plus offset must stay within it.

## v160: the card of Lethiel holds her pen, a sharper Old Vixen
- Method for one wrong hand on a card: cut a close-up of it, have only that repainted, lay it back by matching points with a soft mask (`art-src/heroes159/pen.py`). The rest of the card keeps every detail.
- A whole repainted card comes back soft: `keen.py` bends the old sharp head, collar, chest plate and boots onto it. `heroes124/cards.py` has GAP and GONE outlines for holes the ground cut leaves or misses.
- Folder name 159, released as v160. `?v=` of the cards is 8.
