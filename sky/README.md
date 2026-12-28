# Sky Pirates

Fly The Flying Flounder, a much-repaired old flying boat, from the left seat and bring dinner home to Lake Monona while it's fresh. A Tempest game by Chip and Miles. Open `index.html`; nothing to install.

Each run flies four of eight waters and finishes in Madison, or fly the whole menu in nine jumps. Mind the sky pirates. They're cats. Balloons, crates and pirate ships can all be shot at.

Tilt the phone, drag a thumb, or use the arrow keys. On the water, hold for throttle. In the air, tap or press Space to fire the lemons.

| Want to change | Look in |
|---|---|
| The ports, the fish, what you meet on each jump, the dock jokes | `places.js`, the `STOPS` list at the top |
| How the plane handles, and what things cost | `FEEL` and `COST` at the top of `game.js` |
| The cockpit | `cockpit.js` |
| Dollie: her looks and moods | `dollie.js` |
| What Dollie says when she wants petting | `NEEDS` in `game.js` |
| Cats, pterodactyl, Nessie, volcanoes, canyons | `cast.js` |
| The Flying Flounder's paint and patches | `plane.js` |
| The pen line and hatching (all the 3D games share it) | `shared/ink.js` |
| The "Add to Home Screen" note | `shared/full.js` |
| Each port's version of the tune | `tools/songs.py`, then `audio/` |
| Sea, sky and the colors of each place | `shared/sea.js` |
| Animals | `shared/critters.js` |
| Tilt, touch and keys | `shared/input.js` |
| The song | `tools/songs.py` writes `audio/` |

The leaderboard is shared through a small Cloudflare server, `tempest-board` (code in the tempest-games folder, under `server/`). `shared/` is the same small engine in both this game and its sister, Pelican. Fix something there and it's worth copying across.
