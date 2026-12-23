# Where things live

- `main.ts`: the shell (top bar, dock, routing), the Town, the Rift screen, the Forge and all button bindings.
- `state.ts`: the save. Its shape, a fresh one, fixes for older saves, `save()`. New saved fields go here, with a default for old saves.
- `data.ts`: heroes, recipes, rifts, buildings, chapters and help texts. Balance numbers and words live here, not in the screens.
- `raidmap.ts`: the raid map, road events, guardian fight and haul.
- `runsetup.ts`: the sheet before a run: kind of run, hero, floor, power asked
- `notices.ts`: the small notices: queue, pictures, gains, one button
- `cards.ts`, `icons.ts`: pictures by name, hero cards, line icons. `pages.ts`: Book, Story page, Help. `guild.ts`: guild level, name, crest, portrait, Profile.
- Screens with their own file: `market`, `heroes-grid`, `inventory`, `vaulthall`, `relics`, `neighbours`, `riftscreen`, `forge35`, `chest35`, `gifts`, `raids`, `duels`, `grow`. They reach the shared helpers through `ctx.ts` (`G`).
- Heroes by rarity: `skills.ts` (the six skills, numbers), `skillview.ts` (ladder, raising a hero), `perks.ts` (what weapons do), `sealed.ts` (raid ways that need a rarity).
- Endless: `endless.ts` (weekly prizes, which wave a run starts at), waves and halls in `rooms.ts`, the run itself is `rift.ts` with `endless` on.
- Economy: `refine.ts` (four ores of one rarity melt into one of the next); `art-src/balance/sim.mjs` plays 60 days of it, run it after changing any price.
- `guardfx.ts` (guardians' strikes), `wordcache.ts` (numbers over the fight, drawn once and reused), `avatars.ts` (where each hero's face is on their picture; use `faceImg` for any small portrait).
- The run: `rift.ts` (rules), `foeai.ts` (how foes think), `room3d.ts` and `roomlife.ts` (the room), `foes3d.ts` (figures), `powerfx.ts` and `arts.ts` (looks of superpowers; skills that work by themselves), `auras3d.ts` (rings, circles, domes of light), `twists.ts`, `rooms.ts`.
- The Town: `town2d.ts` (painting, plots, labels), `plaza3d.ts` (live buildings), `towntypes.ts` (what main.ts may ask of it). Story player: `storyplayer.ts`, voice timings `storyvoice.ts`.
- Pictures and models come from `art-src/`; each folder says how its files are made.

A new screen: its own file, HTML out of a function that reads the save, buttons bound in one `bind…` function, one line in `main.ts`. A finished picture or model that changes needs a new `?v=`, because the server lets browsers keep files for a year.

Styles: each screen's file, then `v40.css` last. The compiler refuses unused code (`noUnusedLocals`), so what is no longer called has to go.
