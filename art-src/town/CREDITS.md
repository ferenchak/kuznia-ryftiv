# Town environment: sources and licence

All textures and props for the 3D town (`src/town3d.ts`) come from [Poly Haven](https://polyhaven.com), released under
**CC0** (public domain, no attribution required; credited here anyway). Raw 1k downloads are not in the repo; only the
reworked, optimized files ship.

| Shipped file | Poly Haven source |
| --- | --- |
| `public/tex/town/grass.webp` | grass_ground |
| `public/tex/town/grass2.webp` | sparse_grass |
| `public/tex/town/path.webp`, `path_n.webp` | cobblestone_floor_04 |
| `public/tex/town/dirt.webp` | dry_ground_rocks |
| `public/tex/town/cliff.webp` | dark_rock |
| `public/tex/town/wood.webp` | medieval_wood |
| `public/tex/town/metal.webp` | metal_plate |
| `public/models/town/props.glb` | wooden_crate_01, wooden_barrels_01, wooden_lantern_01, metal_tool_chest, stone_fire_pit, rock_moss_set_01, rock_moss_set_02, stone_01, grass_medium_01, fern_02 |

Rework: `build_tex.py` (ground textures) and `build_props.py` (Blender: join, decimate to 160-1200 triangles, drop the
ARM maps, recolour the base colour toward the world palette with `stylize.py`), then
`npx @gltf-transform/cli@4 optimize ... --texture-size 512 --texture-compress webp --compress meshopt` (see the
docstring in `build_props.py` for the exact flags). The grass card atlas has no alpha in the JPG download, so
`stylize.py` cuts the blades out by brightness.
