# Where things live

- `main.ts`: the shell (top bar, dock, routing), the Town, the Rift screen, the Forge and all button bindings.
- `state.ts`: the save. Its shape, a fresh one, fixes for older saves, `save()`. New saved fields go here, with a default for old saves.
- `data.ts`: heroes, recipes, rifts, buildings, chapters and help texts. Balance numbers and words live here, not in the screens.
- `cards.ts`, `icons.ts`: pictures by name, hero cards, line icons. `pages.ts`: Book, Story list, Help.
- Screens with their own file: `market`, `heroes-grid`, `inventory`, `vaulthall`, `relics`, `neighbours`, `riftscreen`, `forge35`, `chest35`, `gifts`, `raids`, `duels`, `grow`. They reach the shared helpers through `ctx.ts` (`G`).
- The run: `rift.ts` (rules), `foeai.ts` (how foes think), `room3d.ts` and `roomlife.ts` (the room), `foes3d.ts` (figures), `powerfx.ts`, `twists.ts`, `rooms.ts`.
- The Town in 3D: `town2d.ts`, `plaza3d.ts`. Story player: `storyplayer.ts`, voice timings `storyvoice.ts`.
- Pictures and models come from `art-src/`; each folder says how its files are made.

A new screen: its own file, HTML out of a function that reads the save, buttons bound in one `bind…` function, one line in `main.ts`. A finished picture or model that changes needs a new `?v=`, because the server lets browsers keep files for a year.
