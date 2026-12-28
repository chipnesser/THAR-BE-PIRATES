# Gulp!

One pelican, three hungry chicks, and a bald eagle who wants your lunch. A Tempest game by Chip and Miles. Open `index.html`; nothing to install.

Tilt the phone, drag a thumb, or use the arrow keys. Tap or press Space to dive.

| Want to change | Look in |
|---|---|
| How she flies, how much the pouch holds, what fish are worth | `FEEL` and `WORTH` at the top of `game.js` |
| When the eagle comes | `hunt` in `game.js` |
| Sea, sky and the colors of each place | `shared/sea.js` |
| Animals | `shared/critters.js` |
| Tilt, touch and keys | `shared/input.js` |
| The song | `tools/songs.py` writes `audio/` |

The leaderboard is shared through a small Cloudflare server, `tempest-board` (code in the tempest-games folder, under `server/`). `shared/` is the same small engine in both this game and its sister, Sky-Pirates. Fix something there and it's worth copying across.
