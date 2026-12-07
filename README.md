# Riftforge

A dark-fantasy crafting game on Solana (prototype, devnet only).

Seven years ago the sky cracked. Squads raid the rifts for ore, smiths forge it in a three-strike smelting mini-game, and the Guild records whoever discovers each recipe first.

- **Forge**: combine 2–4 materials, hit the heat zone, discover recipes. Legendary items need a Rift Heart.
- **Rifts**: send your three strongest heroes. Every raid has a road event (another squad, a beast, a stranger, a cave-in) with choices; some need a specific class. Join forces with other squads for co-op raids.
- **Chests**: soulbound, opened with keys (1 SOL, 10 per wallet, 10,000 total). Heroes come from a fixed public pool: 8,000 Common, 1,700 Rare, 270 Epic, 30 Legendary.
- **Story, Squad dossiers, Book of Recipes, FAQ.**

## Stack
Vite + TypeScript, no UI framework. Three.js (lazy-loaded) for the ember sky and 3D bursts. PWA manifest + service worker for the Android TWA build. Node static server (`server.mjs`) for Railway; art is pulled from `art-sources.json` into the `/data` volume and converted to WebP with sharp.

```
npm install
npm run dev      # local dev
npm run build && npm start
```

Nothing here touches mainnet. Keys are simulated; the wallet only reads a devnet balance.
