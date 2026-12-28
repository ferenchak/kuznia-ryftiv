# Second layout (2026-12-28), after the owner found the first one too heavy and half empty
One road runs from the Keep down to the viewer. Buildings stand beside it in rows, each on a yard of its own. The next land is always
the next step down the road, behind a gate, so there is never a question where to go on. The island fills a phone screen.
`corner.py` makes the scene (render about 2 min): `PX=1080 PY=2160 SPP=8 python3 corner.py A.png hall,forge,market,keep glb3`; cleared `,,,keep,open`;
built `hall,forge,market,keep,open,built`; `BAKE=<folder> BSPP=32` bakes for the page (about 7 min). It needs `../bake.py` beside it.
`finish.py A B C` puts bake and pictures into the page. The page's code is `../page/corner.js`. Tests: `act.mjs` (phone flow), `full.mjs`.
`../corner.py` and `src/base3d/` are still the first layout.
