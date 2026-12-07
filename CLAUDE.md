# Riftforge: notes for Claude

## Design work
Before any change to the look of the game (layout, colours, type, buttons, cards, animation, new screens), load the `frontend-design` skill and follow it:
1. Write a short plan first: palette (4–6 hex), typefaces and roles, layout sketch, principles.
2. Check the plan against the skill's list of templated defaults and revise what reads as generic.
3. Then build. Keep the existing direction in `src/style.css` (header comment) unless the owner asks to change it.
4. Quality floor: works on mobile, visible keyboard focus, respects reduced motion, readable contrast.
5. After a design change, have a separate reviewer agent check it before reporting it done.

Known items the skill flags in the current UI, to fix in the next design pass:
- all-caps tracked labels (tabs, h2, `.kicker`, `.journal b`, `.odds th`, `.choice em`, `.btn.big`);
- meta strings joined with " · " in hero cards, items, rifts and the key button;
- motion on many elements at once (hover lifts, pulses, floats) instead of one main moment (the smelting strike / chest opening).

## Solana RPC (QuickNode)
- The game reads the chain through a QuickNode Solana **devnet** endpoint, passed as `VITE_SOLANA_RPC` (Railway variable on the `game` service, baked in at build time). Never commit the endpoint URL: it contains the access token.
- Lock the endpoint to the game's domain with a QuickNode referrer rule, since the URL ends up in the browser bundle.
- `src/wallet.ts` falls back to the public devnet RPC if the variable is missing or QuickNode fails.
- Mainnet endpoint only after the owner decides to go live.

## Tools for this project
Use what is connected; if a tool fails, try another route before saying it is unavailable. Spend money or touch real SOL only with the owner's yes.

### Build and design
- **frontend-design** skill: every visual change (see Design work above).
- **design** plugin: `design:design-critique` and `design:accessibility-review` as the separate reviewer after each design change; `design:ux-copy` for buttons, errors, empty states; `design:design-system` to keep tokens in `style.css` consistent.
- **Figma**: UI kit, screen mockups, rift/forge shaders (`create_shader`) before coding a new screen.
- **Adobe**: clean up art (remove background, vectorize, colour correction), Adobe Fonts search for type choices.
- **anthropic-skills:artifact-emulator** or Claude in Chrome: screenshot the running game (desktop and 390px mobile) and read console errors before reporting a change done.

### Game content
- **Meshy** plugin (`meshy-3d-agent:meshy-3d-generation`): 3D heroes, chests, ore, weapons as GLB with textures, rigging and animation for the Three.js layer. Paid credits: batch requests and confirm the batch with the owner. Keep models small (target < 2 MB GLB, compressed textures) and lazy-load them like Three.js.
- **3D models in the game**: always mount GLBs with `mountModel()` from `src/model3d.ts`. It recentres every model on its own vertical axis, stands it on the floor, scales it to a common size, frames the camera from the bounding sphere and plays rigged animations, so models rotate around their centre and never drift or get cropped. Never position raw GLB scenes by hand.
  Meshy export rules: GLB, PBR textures, target ≤ 30k triangles for heroes and ≤ 10k for items, textures ≤ 2K, compress with meshopt (`npx gltfpack -cc -tc`) before committing. Put files in `public/models/<kind>/<id>.glb`. Check each model in the stage (turntable + drag) on desktop and mobile before using it.
  Network note: Claude's cloud workspace and the Mac VM cannot reach meshy.ai (egress allowlist). Run the Meshy CLI in a Railway fork sandbox (`fork-create` on project `kuznia-ryftiv`, then `fork-exec`); meshy.ai is reachable there (checked 2026-12-07). Run `npx meshy-cli@0.8.9` there (0.4.0 wrongly answers 402 "free plan" on text-to-3d), log in with `auth login --device` (owner approves the link), generate, then commit the GLBs to the fork branch and merge. Owner upgraded Meshy to a paid plan on 2026-12-07 (1100 credits/month). Raw Meshy models are huge (the test chest was 2M triangles, 87 MB): always run `npx @gltf-transform/cli@4 optimize in.glb out.glb --simplify-ratio <to reach the triangle target> --texture-size 1024 --texture-compress webp --compress meshopt`, then commit with `fork-push` and pull the file from the fork branch.
- **2D art (Nano Banana Pro)**: generate through Google AI Studio / Gemini in the owner's Chrome (uses his Google AI subscription), or through Meshy's text-to-image (nano-banana-pro, 9 credits). Keep a fixed style prompt per category so heroes look like one set.
- **ElevenLabs MCP**: narrator voice for Story chapters and road events, UI and forge sound effects. Paid: confirm volume first. Store audio as compressed files, respect a mute toggle, never autoplay with sound.
- Art pipeline stays as is: sources in `art-sources.json`, converted to WebP by `server.mjs`.

### Run, measure, fix
- **Railway** (project `kuznia-ryftiv`, service `game`): deploys from `main`, logs, metrics. Check logs after each push.
- **QuickNode**: Solana devnet RPC (see Solana RPC). Use its metrics/logs to watch RPC errors and rate limits.
- **PostHog**: product analytics. Track the core loop as events: `wallet_connected`, `forge_started`, `forge_strike` (good/mid/bad), `recipe_discovered`, `raid_started`, `raid_event_choice`, `raid_finished`, `chest_opened`, `tab_viewed`. Build a funnel connect → first forge → first raid → first chest, and use it to choose the next improvement. No wallet addresses or personal data in event properties beyond a hashed id.
- **Sentry** (recommended, not connected yet): front-end error tracking.

### Promotion (when the game is ready to show)
- **Canva**: social posts and banners. **OpusClip**: cut a trailer into shorts (needs Pro plan). **Gamma**: pitch deck if needed.

### Gamedev skills (`.claude/skills/`, from gamedev-skills/awesome-gamedev-agent-skills, Apache-2.0, see LICENSE/NOTICE there)
Only these eight were installed, after reading each file (they are Markdown only, no scripts). The repo pins three.js 0.187, the same version the three.js skills target.
- `router`: at the start of a new kind of game task, to pick which of the skills below to read. Only these eight are installed here; ignore any other skill it names (Godot, Unity, genres and so on).
- `threejs-scene-setup`: changes to the renderer, camera, resize or render loop (`src/scene3d.ts`, `src/fx.ts`).
- `threejs-materials-lighting`: light rig, toon materials, shadows, colour space (`src/scene3d.ts`, arena).
- `threejs-gltf-loading`: Meshy GLB models, decoders, animation clips (`src/model3d.ts`). Use its `gltf-transform validate/optimize` check on each new model.
- `game-feel`: feedback on the main moments (forge strike, clash hits, chest opening): hit-stop, easing, small shakes.
- `game-ui-ux`: HUD, combat panel, menus, safe areas, focus order and accessibility minimums.
- `audio-design`: sound buses, volume in decibels, ducking, variation; use with the ElevenLabs work and `src/sound.ts`.
- `performance-optimization`: frame-rate problems; measure first (Chrome performance panel, `renderer.info`), fix the one bottleneck.

Where a skill disagrees with frontend-design or the Design work rules above, frontend-design wins. In practice: `game-feel` juice goes only on the one main moment of a screen (no shake or bounce on everything), `game-ui-ux` keeps the sentence-case labels and the palette from `style.css`, and every effect respects reduced motion.

### Not for this game
Unity and Unreal plugins: desktop engines, a browser game would need a full rewrite. Keep them for the Steam game. Business, sales and marketing plugins are not part of development.

## Working loop
Run the work in rounds, without waiting between steps:
1. Pick the next improvement from PostHog data, Railway/QuickNode errors or the owner's notes.
2. Plan it (design plan for visual changes).
3. Build on a branch, `npm run build` must pass.
4. Separate reviewer agents: designer review for visual changes, technical review for code.
5. Screenshot check on desktop and mobile, then merge to `main` and check the Railway deploy.
6. Write a short note of what changed and what is next.
Stop and ask the owner only for: paid generations, new accounts or keys, anything with real SOL or mainnet, deleting data.

## Stack
Vite + TypeScript, no framework. `npm run dev`, `npm run build && npm start`. Devnet only, nothing touches mainnet.
