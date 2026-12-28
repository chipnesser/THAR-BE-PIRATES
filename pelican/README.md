# Gulp!

One pelican, three hungry chicks, and a bald eagle who wants your lunch. A Tempest game by Chip and Miles. Open `index.html`; nothing to install.

She's a brown pelican, the kind that dives, and she lives on Florida's mangrove coast. Feed the nest and the chicks grow up and fly with you: mangrove lagoon, then pier and surf, then reef, then home at dusk for the eagle.

Tilt the phone, drag a thumb, or use the arrow keys. Tap or press Space to dive.

| Want to change | Look in |
|---|---|
| How she flies, how much the pouch holds, what fish are worth | `FEEL` and `WORTH` at the top of `game.js` |
| Her shape, feathers and habits | `shared/pelican.js` |
| Which fish live how deep, and what they're worth | `DEEP` and `WORTH` in `game.js` |
| How many fish before each chick flies, their names, the four places | `NEED`, `KIDS`, `ZONES`, `WHERE` in `game.js` |
| When the eagle comes | `hunt` in `game.js` |
| Sea, sky and the colors of each place | `shared/sea.js` |
| Animals | `shared/critters.js` |
| Tilt, touch and keys | `shared/input.js` |
| The song | `tools/songs.py` writes `audio/` |

The leaderboard is shared through a small Cloudflare server, `tempest-board` (code in the tempest-games folder, under `server/`). `shared/` is the same small engine in both this game and its sister, Sky-Pirates. Fix something there and it's worth copying across.
