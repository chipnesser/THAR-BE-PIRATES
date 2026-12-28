# Tempest Tales

A pirate story told in one-minute chapters, built for guests waiting on their first round.
All three acts are built (chapters 1–12). Served at https://pirates.tempestoysterbar.com (the root redirects here). The original Thar Be Pirates game now lives at `classic.html`.

## Play

Open `tales/index.html` (no build step, no dependencies). On GitHub Pages it is served at
`pirates.tempestoysterbar.com/tales/` (old `chipnesser.github.io/THAR-BE-PIRATES/...` links redirect there). Portrait phone first; on a wide screen it sits in a phone-shaped frame.
Desktop testing: arrow keys swipe/steer, Space taps or holds.

## Chapters

| # | Chapter | Verb | Length |
| --- | --- | --- | --- |
| 1 | Last Call at the Rusty Anchor | Swipe (or tap a side) to dodge tankards | 45s |
| 2 | Haul Away | Tap on the beat to raise the sail | 44s |
| 3 | The Tempest | Drag to steer; rocks show in the lightning | 45s |
| 4 | Overboard | Hold to dive under waves, release to breathe | up to 50s |
| 5 | The Oyster Beds | Slice oysters (not crabs); one glints with the black pearl | 45s |
| 6 | The Parrot Knows | Repeat the parrot's pattern on four carved stones | 50s |
| 7 | The Dark Cave | Drag the lantern to find chalk marks; don't linger on skeletons | 45s |
| 8 | Mutiny | Tap the side Crane's blade comes from; ten parries disarm him | 45s |
| 9 | The Sea Witch | Answer three riddles, then choose: keep, trade or return the pearl | up to 80s |
| 10 | Cannon Fire | Pull back like a slingshot, aim the arc, let go to fire | 45s |
| 11 | The Kraken | Tap the tentacles before they grab your crew | 45s |
| 12 | The Harbor Run | Drag the ship along the chart home; dodge the serpents | up to 45s |

## Tavern games

Always open from the chapter list, outside the story and the treasure count. Register a chapter with
`bonus: true` (and a string `id`) to add one; best stars are saved under `save.bonus`.

- **Liar's Dice** (`chapters/bonus-liars-dice.js`) — three dice each against One-Eyed Mags. Bid on the
  whole table, or call LIAR!; whoever's wrong loses a die. Mags bids from her own dice plus the odds.

The choice in chapter 9 is saved and picks one of three endings in the Act III finale.

Every chapter ends on a cliffhanger, saves progress on the phone, and can't be failed:
a bad run costs stars and earns a roast, but the story moves on.

## Look and sound

Scratchy pen and ink with the occasional coarse brush of acrylic. Chapters draw with ordinary
canvas path calls; `kit.shape` in `engine.js` re-renders them as bold, wobbly double pen lines
that "boil" (shimmer) about 7 times a second. Mid-tone fills become woodcut hatching, very dark
fills solid ink, and only a few accent colors (red, teal, gold, blue, amber) are painted, with a
dry-brush texture. Helpers: `kit.face` (moods: angry, grin, shock, puff, calm), `kit.splash`
(acrylic washes and glows), `kit.burst` (shards and spray), `kit.jolt` (screen jerk).

Music is "Drunken Sailor" (traditional, public domain) as a small chiptune loop, on by default
with a toggle on the title and pause screens. In Haul Away a drum thumps exactly as each knot
reaches your hand. iPhones don't let web pages vibrate, so cues are sound plus screen jolts.

## Files

- `engine.js` — everything shared: screens, input (taps, swipes, holds, drags), the ghost-finger
  hint, timer, stars, end cards, share card, pirate names, saving, optional sound and haptics.
- `chapters/NN-name.js` — one file per chapter. Each registers its title, verb, log line,
  cliffhanger, quips per star level, and a `create(api)` returning `update`, `draw` and `result`.
- `style.css`, `index.html` — the screens.

## Adding a chapter

Copy a chapter file, change the text and the one mechanic, and add a `<script>` tag for it in
`index.html` after the others. `result()` returns `{ score: 0..1, stat }`; stars come from
`CONFIG.starThresholds` in `engine.js` (0.3 / 0.6 / 0.85).

## Silent-film vignettes

`films.js` holds short grayscale "silent film" scenes that carry the story between chapters:
a scene, an intertitle card, a scene, a card — about 12 seconds, tap to skip. They play when
moving forward (Set sail, Next chapter, end of the act), not when replaying from the chapter list.
Film ids: `before-N` plays before chapter N; `act-N-end` plays after the act's last chapter.
Actors: `person()` (hats: tricorn, captain, bandana, hood; moods; mug, lantern, spyglass) and `ship()`.

Act I story: you spill Captain Blackwater's rum (1), she hires you for your footwork (2), the ship
flees something with black sails and the helmsman gets bonked so you steer (3), the ship breaks up
on a rock and only you swim for the light (4), and a hooded stranger with a lantern finds you.

## Act II story

The lantern belongs to Fenwick, a castaway twenty years on the island, and his parrot, the Admiral.
He's hungry, so you shuck the oyster beds and find a warm black pearl (5). Fenwick knows that pearl
and goes quiet; the Admiral knows the way inland (6). The way ends at a cave Fenwick won't enter;
he marked the path in chalk years ago (7). Blackwater's first mate, Silas Crane, washed up too and
wants the pearl (8). After the duel, something rises from the sea: "Give back what you took."
Act III (The Pearl): the sea-witch, the cannon duel, the Kraken, and the way home.

## Happy hour card QR and the doubloon

The QR code on the happy hour card opens `tales/card/`: the same game (`card/index.html` is a copy
of `index.html` with `<base href="../">`; keep them in sync), counted as its own page. Finishing every chapter currently in the game shows a gold doubloon that says
"Ask your server what you've won." It stays reachable from the title screen afterward. Today
that means finishing Act I; when Acts II and III are added it moves to the end of Chapter 12.

Cloudflare Web Analytics (free, Tempest's Cloudflare account, site chipnesser.github.io) counts page
views and visits via a snippet at the bottom of `index.html` and `card/index.html`; card scans show as
/THAR-BE-PIRATES/tales/card/. Optional GoatCounter (`CONFIG.goatcounter`) would also record: page visits, `scan-happy-hour-card`, `chapter-N-finished`, and `doubloon-won`.
No cookies and no personal data; it counts visits, not people's names.

The QR code rotates: a short script at the top of `card/index.html` (not in `index.html`) gives new guests
Tempest Tales, Mollusk Melee, Sky Pirates or Pelican at random, never the same one twice running. The last two
are copied from their own repos (Sky-Pirates, Pelican). Happy Hour Shuck (`../shuck/`) is resting. Play counting for every game is switched on by putting a
GoatCounter site code in `../counter.js`.

## Tuning knobs

- `CONFIG.perkText` in `engine.js`: optional line on the Act-complete card (for example
  "Show your server for a sticker"). Blank by default. Keep prizes away from alcohol.
- Each chapter's difficulty lives at the top of its `create()`: throw gaps, beat pattern,
  rock spawn rate, breath and wave timing.
- Saves are in `localStorage` under `tempestTales.v1`.
