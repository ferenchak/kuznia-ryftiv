# How the 3D base goes into the game

Not in the game yet. The live Town stays `src/town2d.ts` until the owner says yes. Merge `main` first.

## What stays
`main.ts` talks to the Town only through `src/towntypes.ts`. The new base becomes `src/town3d.ts` with the same interface, so
saves, building sheets, timers, prices, notices and the labels at the top stay as they are.

## Which place is which
| Game id | In the scene | From the start |
|---|---|---|
| keep | crest, does not move | yes |
| furnace | Forge | yes |
| hall | Hall | yes |
| market | Market with the harbour | when `placeShown('market')` |
| gate | the portal beside the Keep, fixed | yes |
| vault | Temple of Keys, fixed | when `placeShown('vault')` |
| relics | Relic Hall, fixed | when `placeShown('relics')` |
| tower | Wardtower, fixed | by its own `opens` level |
| sluice | Ore Sluice at the brook, fixed | by its own `opens` level |
| armory, shrine | right front land, `new4`, `new5` | Keep 3 (`LAND[0]`) |
| workshop, beacon | left land, `new6`, `new7` | Keep 5 (`LAND[1]`) |
| tap | left front land, `new8`, `new9` | Keep 7 (`LAND[2]`) |

## Calls
- `attach`, `dispose`: move the canvas; labels are the game's own, placed with `corner.screen()`.
- `update(plots)`: `locked` or not shown = the yard is empty; `empty` = yard with the plus sign; `building` = the model at a third
  of its height behind scaffolding; `built` = full model. `lv` picks the stage (1, 4, 7): banners, then lit windows, then gold ridge.
- `levelUp(key)`: the same growth as `build()` on the page, with dust; no movement with reduced motion.
- `setLayout`, `freeSpot`, `beginMove`, `endMove`, `layoutNow`: as `lift()` and `settle()` on the page.
- `fixed(key)`: keep, gate, vault, relics, tower, sluice.

## Clearing the land
The Keep level opens the gate. Eight heaps, one run or tap each. New save field: `S.town.cleared[land] = bits of broken heaps`.
An old save with buildings on that land counts as cleared, so nobody loses anything.

## Open questions
1. **More yards are needed.** The live Town has up to ten free plots (`islePlots()` 8, plus 2) and players may hold more than two
   Rift Taps. The base has six new yards. Either four more yards, or extra Taps join as levels of the two that stand.
2. Moved buildings: old saves keep spots as `[1000 + plot, 0]` or `[2000 + pad, 0]`; each needs a yard here.
3. Growth of the old buildings by level (three stages) is drawn only for the Keep today, in `town2d`. Not modelled here.
4. Weight on a real phone is not measured. Budget: 30 frames on a middle phone, first load under 8 MB.

## Order of work
1. `town3d.ts` behind a switch in the address (`?base=3d`), read only. 2. Building states and signs. 3. Moving and saves, with tests on
old saves. 4. Clearing. 5. The owner looks at it on their phone. 6. Then it replaces `town2d.ts`, which stays as the fallback.
