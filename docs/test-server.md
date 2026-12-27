# The test server

A second server for invited players, next to the public game and apart from it: its own record, its own bases, its own 10,000 heroes.
**It starts only on the owner's word.** It is a second service with a disk in the same Railway project, so it adds to that bill.

## What is different there (`RF_TEST=1`, see `mode106.mjs`)

| | Public game | Test server |
|---|---|---|
| Pages | as they are | say "Test server", kept out of search engines |
| `/welcome` | goes to the title | goes to "You are among the first" |
| A save brought from elsewhere | believed within limits | kept, not believed: everybody starts from nothing |
| First Hero chest | opens after the first run | asks a Phantom wallet to sign, one base a wallet (`RF_GATE=0` switches this off) |
| Practice shop (devnet chest, Minisol packs, tester pack) | shown | hidden |
| Analytics | `server: main` | `server: test` |

## Starting it (about ten minutes)

1. Railway, project `kuznia-ryftiv`: new service `game-test` from the same repository, branch `main`. Same region as `game`.
2. Add a volume to it, mounted at `/data`, 1 GB. Without it the record stays closed on purpose. Never share the volume of `game`.
3. Variables: `RF_TEST=1`. Nothing else is needed. Do not copy `UPLOAD_TOKEN`. If heroes' copies on devnet are to be made there, the server makes its own key on its own disk, as the public one did.
4. Generate a domain. Leave one replica: exactly one server may write a record.
5. Wait for "art copied from the public game" in the log (about a minute). The pictures' first links have expired, so the public game has to be up at this moment.

## Checking it before anybody is invited

```
U=https://<the test domain>
curl -s $U/ | grep -o 'data-server="test"'          # the mark
curl -s $U/robots.txt                                # Disallow: /
curl -s $U/api/board                                 # {"bases":0,...}
curl -s -o /dev/null -w '%{redirect_url}\n' $U/welcome
node tests/walk/walk.mjs --url $U --out /tmp/walk    # every screen on a phone
```

Then by hand on a phone with Phantom: Play, finish the first run, open the chest. The wallet is asked once, shows a message and no payment.
A second base with the same wallet must be refused with a clear sentence.

## Inviting

Send `https://<the test domain>/welcome`. It says what the test is, what stays there, that nothing is sold and what is counted.
Say in the message itself that Phantom is needed for the first Hero chest. On an iPhone or an Android phone the link has to be opened inside Phantom's own browser: the game offers this button by itself.

## Every week

Dashboard [Riftforge: players and problems](https://eu.posthog.com/project/388134/dashboard/1248450): "The week in numbers", "Path of a new player", "What players write to us", "Errors in the game a day". Set the date range to the last seven days. The week's note has five lines:

1. how many came, how many came back another day;
2. the step of the path where most people stop;
3. the three most frequent things in the letters, in their own words;
4. errors: how many, in which version, mended or not;
5. one change for the next week, chosen from 2 to 4.

## Stopping it

Switch the service off, keep the volume until the week's note is written, then delete both. Nothing goes over to the public game: this is said on `/welcome`.
The volume holds letters without names and, for the first chest, salted marks of wallets. A player who shows a wallet beside the guild or makes a public copy has that address in the record too, as the game tells them before they sign.
