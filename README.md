# Riftforge

**Run the Rift, open what you earn, grow your island.** A dark-fantasy action RPG for the browser and the phone, built on Solana. Forged by skill, not by wallet.

Play the devnet playtest: https://game-production-fbe48374.up.railway.app
X: [@handle] (coming soon)

Seven years ago the sky split over the Marches, and the old capital fell into the Rift. What falls through is worth forging, if your squad comes back.

## The game

- **Rift runs.** Each floor is 20 rooms of fast 3D combat with elites, a forge spirit, a treasure cache and a guardian at the end. There is also a 50-room Deep run for the brave. Level-up picks change how each run plays.
- **The Forge.** Smelt ore from your runs into weapons and armour in a timed three-strike mini-game. Then level the gear up, or merge three pieces into a higher rarity.
- **Your island.** A floating town that grows as you play. Build anywhere, upgrade the Keep, raid the Rift and visit your neighbours' stations.
- **Heroes.** 40 heroes in 7 classes. Each hero can come out at any of five tiers, and you choose how to upgrade them.

## One Hero chest, one public pool

Every player opens the same Hero chest. It holds one hero, drawn from a fixed pool of 10,000 that is never refilled:

| Tier | In the pool | Starting odds |
|---|---:|---:|
| Common | 6,000 | 60% |
| Uncommon | 2,500 | 25% |
| Rare | 1,200 | 12% |
| Mythic | 270 | 2.7% |
| Legendary | 30 | 0.3% |

The odds are the pool itself. The game shows how many of each tier are left and the live chance of drawing each one.

- You earn your first Hero chest by passing the testnet trial: drive back the guardian of floor 3.
- After that, a Bridge key opens a Hero chest. At launch there will be 10,000 keys, at about 1 SOL each, with a limit of 10 per wallet. Draws will use on-chain VRF.
- A hero drawn from a Hero chest cannot be traded for 30 days.

Supply chests (Gear and Resources) are separate. You win them in the Rift and open them with Guild keys, which you earn by playing. They never contain heroes.

## Status

This is a playtest on Solana **devnet** only. Nothing here touches mainnet, and keys are simulated for now. Planned next:

- MagicBlock Ephemeral Rollups for fast on-chain run results.
- An Android build for the Solana dApp Store.
- VRF draws for the Hero chest.

## Stack

- Vite and TypeScript, no UI framework. Three.js renders the 3D run rooms, the island and the chest moments, and is lazy-loaded.
- `@solana/web3.js` for the wallet, on devnet only.
- A Node static server (`server.mjs`) on Railway. Art is pulled from `art-sources.json` into a volume and converted to WebP.

```
npm install
npm run dev              # local dev
npm run build && npm start
```

## Licence

The code is shared for review and learning. The art, characters and story are © Riftforge, all rights reserved.
