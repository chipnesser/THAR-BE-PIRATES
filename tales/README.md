# Tempest Tales

A pirate story told in one-minute chapters, built for guests waiting on their first round.
This is Act I (chapters 1–4). The original Thar Be Pirates game still lives at the repo root.

## Play

Open `tales/index.html` (no build step, no dependencies). On GitHub Pages it is served at
`/THAR-BE-PIRATES/tales/`. Portrait phone first; on a wide screen it sits in a phone-shaped frame.
Desktop testing: arrow keys swipe/steer, Space taps or holds.

## Act I

| # | Chapter | Verb | Length |
| --- | --- | --- | --- |
| 1 | Last Call at the Rusty Anchor | Swipe (or tap a side) to dodge tankards | 45s |
| 2 | Haul Away | Tap on the beat to raise the sail | 44s |
| 3 | The Tempest | Drag to steer; rocks show in the lightning | 45s |
| 4 | Overboard | Hold to dive under waves, release to breathe | up to 50s |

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

## Happy hour card QR and the doubloon

The QR code on the happy hour card opens `tales/?hh`, so scans from the card can be told apart
from other visits. Finishing every chapter currently in the game shows a gold doubloon that says
"Ask your server what you've won." It stays reachable from the title screen afterward. Today
that means finishing Act I; when Acts II and III are added it moves to the end of Chapter 12.

Counting is off until `CONFIG.goatcounter` in `engine.js` is set to a GoatCounter site code.
Then it records: page visits, `scan-happy-hour-card`, `chapter-N-finished`, and `doubloon-won`.
No cookies and no personal data; it counts visits, not people's names.

## Tuning knobs

- `CONFIG.perkText` in `engine.js`: optional line on the Act-complete card (for example
  "Show your server for a sticker"). Blank by default. Keep prizes away from alcohol.
- Each chapter's difficulty lives at the top of its `create()`: throw gaps, beat pattern,
  rock spawn rate, breath and wave timing.
- Saves are in `localStorage` under `tempestTales.v1`.
