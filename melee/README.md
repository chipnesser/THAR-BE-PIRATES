# Mollusk Melee

A kids' slicing and slingshot game, sibling to Tempest Tales. Served at https://pirates.tempestoysterbar.com/melee/

No build step and no dependencies. Open `index.html`, or run `python3 -m http.server` from the repo root.

- Pick who you are (four characters, each with one perk).
- Eleven coves on an island map: slicing levels, three Fort cannon levels (3, 6, 10), and a secret cove for 30 stars.
- Finishing a level always earns at least one star, so nobody gets stuck.
- Progress is saved on the device only.

## Tuning

Everything is in `game.js`. `LEVELS` holds each level's length (`time`), toss spacing (`gap`), crab odds
and the scores needed for 2 and 3 stars (`marks`). `FLEETS` lays out the ships, block by block.
`kit.js` is a copy of the drawing and sound code from `tales/engine.js`.
