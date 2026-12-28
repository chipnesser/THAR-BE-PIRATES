# Sky Pirates

Fly a tired old Catalina from the cockpit and bring dinner home to Lake Monona while it's fresh. A Tempest game by Chip and Miles. Open `index.html`; nothing to install.

Each run flies four of eight waters and finishes in Madison, or fly the whole menu in nine jumps. Mind the sky pirates. They're cats.

Tilt the phone, drag a thumb, or use the arrow keys. On the water, hold for throttle. In the air, tap or press Space to fire the lemons.

| Want to change | Look in |
|---|---|
| The fish, the route, what you meet on each jump, the dock jokes | `places.js`, the `STOPS` list at the top |
| How the plane handles, and what things cost | `FEEL` and `COST` at the top of `game.js` |
| The cockpit | `cockpit.js` |
| Cats, pterodactyl, Nessie, volcanoes, canyons | `cast.js` |
| The Catalina | `plane.js` |
| Sea, sky and the colors of each place | `shared/sea.js` |
| Animals | `shared/critters.js` |
| Tilt, touch and keys | `shared/input.js` |
| The song | `tools/songs.py` writes `audio/` |

The leaderboard is shared through a small Cloudflare server, `tempest-board` (code in the tempest-games folder, under `server/`). `shared/` is the same small engine in both this game and its sister, Pelican. Fix something there and it's worth copying across.
