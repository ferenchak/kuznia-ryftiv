# Riftforge

**Run the Rift, open what you earn, grow your island.** A dark-fantasy action RPG for the browser and the phone, built on Solana. Forged by skill, not by wallet.

Play the devnet playtest: https://game-production-fbe48374.up.railway.app
X: [@handle] (coming soon)

Seven years ago the sky split over the Marches, and the old capital fell into the Rift. What falls through is worth forging, if your squad comes back.

## The game

- **Rift runs.** Each floor is 50 rooms of fast 3D combat in five stretches, with a guardian at the end of each stretch and a page of the floor's tale on the way. In the Deep run five full guardians stand in a row. Level-up picks change how each run plays.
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

- Your first run brings the first Hero chest. It needs no key.
- After that, a key opens a Hero chest. A key is made of ten shards, which come from playing, at most twelve a week.
- Nothing is sold for real money, and no profit, token or reward is promised for a hero, a key or a place in a list.

### The devnet record

`ledger.mjs` keeps one record for all players: a text file, one event a line, each line carrying the hash of the line before. The page `/record` shows it and checks it in the browser; `record/verify.mjs` does the same from a terminal.

- **It proves** that no number is held twice, that the count only falls, and that every draw follows from a secret fixed before the first draw and a number from the player's device.
- **It does not prove** that a key was earned (keys live in the player's browser), that the operator did not withhold a draw, or that he did not play knowing the secrets. It is not on-chain and not VRF.
- Storage: `LEDGER_DIR`, else `/data/ledger` when a volume is mounted at `/data`, else `./data`. On Railway without the volume it refuses to open. Run exactly one replica. `secrets.json` in that directory must stay private; back up the whole directory, because it can not be rebuilt from the public log.
- Limits: 12 heroes a guild, 24 an address and 500 for the world each day; 8 unanswered calls an address and 300 in all, each for 48 hours; 5 first-age heroes an address, one of them above Rare. An address is an IPv4 address or an IPv6 /64, on Railway as its edge gives it in `X-Real-IP`; only a salted mark of it is kept. They slow bots down; they do not stop them.
- `/health` says that the game runs. `/api/ledger/status` says whether the record can be written: 200, or 503 with `"closed": true`.
- Tests: `npm test`.

Supply chests (Gear and Resources) are separate. You win them in the Rift, and they open without a key. They never contain heroes.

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
