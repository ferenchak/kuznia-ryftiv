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

## Stack
Vite + TypeScript, no framework. `npm run dev`, `npm run build && npm start`. Devnet only, nothing touches mainnet.
