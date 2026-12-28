# Second layout (2026-12-28), after the owner found the first one too heavy and half empty
One road runs from the Keep down to the viewer. Buildings stand beside it in rows, each on a yard of its own. The next land is always
the next step down the road, behind a gate, so there is never a question where to go on. The island fills a phone screen.
`corner.py` makes the scene (render about 2 min): `PX=1080 PY=2160 SPP=8 python3 corner.py A.png hall,forge,market,keep glb3`; cleared `,,,keep,open`;
built `hall,forge,market,keep,open,built`; `BAKE=<folder> BSPP=32` bakes for the page (about 7 min). It needs `../bake.py` beside it.
`finish.py A B C` puts bake and pictures into the page. The page's code is `../page/corner.js`. Tests: `win.mjs` (gate, clearing, building by taps), `siege.mjs` (the gate with motion), `full.mjs` (pictures).
`../corner.py` is the first layout; the game (`src/base3d/scene.ts`, `public/base3d/`) already has this one: `python3 ../to-game.py <page folder>`.

## Painting (Gemini, free with the owner's plan)
`tiles.py render PREFIX` cuts a render into three overlapping 5:4 pieces (a whole tall picture comes back small and soft). Each piece goes into its own
new Gemini chat with "Edit this image: this is a rough 3D blockout of a fantasy game map, turn it into the finished realistic photographic matte
painting of the same place, 5:4 landscape, highest resolution. Every building ... stays in exactly the same place, size and outline; add nothing,
remove nothing. What must change is the surface: ..." (materials, light and "no cartoon look, no toy look, no blur, no text" follow).
Then `stitch.py A.png sA.png p1 p2 p3` lays the pieces exactly on the render, `same.py` keeps the first paint wherever two renders agree (so a building never changes colour when land is won), `tone.py sA.png tA.png ...` gives the three pictures one grade,
`finish.py tA.png tB.png tC.png` puts them on the page. The stitched pictures: /mnt/project-files/riftforge/design/base3d/v7-src/.
