# Thar Be Pirates

> **New:** [Tempest Tales](tales/) — a from-scratch redo as one-minute story chapters. Act I lives in `tales/`. The original game below is kept for reference.

Mobile-first pirate arcade mini-game for a restaurant QR-code easter egg.

## Built In This First Version

- Single-page vanilla `HTML/CSS/JS` app sized for portrait iPhone play.
- Seven connected scenes with cinematic title cards and palette shifts:
  - Pirate Chest
  - Candlelit Alley Escape
  - Wharf / Skiff / Cutter
  - Harbor Cannon Escape
  - Dawn Battle
  - Great Squall / Kraken Maelstrom
  - Tortuga ending
- One-hand touch controls built around tap, drag, and quick-release taps.
- Three lives with checkpoint restarts.
- Midpoint-gated tattoo eligibility: reach dawn and the tattoo prize locks in for the run.
- Early failures before dawn get a separate skull-and-crossbones fail screen with pirate taunts.
- Tunable reward logic with locked-per-run outcome codes.
- Tattoo reward screen with downloadable placeholder tattoo art once the player earns it.
- Lightweight sound manager with graceful no-audio fallback.

## Tuning

Top-level gameplay constants live in [script.js](./script.js):

- `CONFIG.lives`
- `CONFIG.maxHull`
- `CONFIG.runnerSceneLength`
- `CONFIG.skiffSceneLength`
- `CONFIG.harborSceneLength`
- `CONFIG.dawnSceneLength`
- `CONFIG.krakenSceneLength`
- `CONFIG.tortugaSceneLength`
- `CONFIG.playerSpeed`
- `CONFIG.laneSnap`
- `CONFIG.obstacleFrequency`
- `CONFIG.cannonReloadTime`
- `CONFIG.collisionDamage`
- `CONFIG.pickupRepair`
- `CONFIG.rewardOdds`

## Obvious Next Improvements

1. Add proper image and audio asset loading with preloading and per-scene sound beds.
2. Replace placeholder collision shapes with richer silhouette art and animated sprites.
3. Add a short attract/demo loop for unattended QR visitors before first tap.
4. Improve scene-specific fail feedback with tiny replay tips after each lost life.
5. Add a lightweight debug panel for scene skipping, balance tuning, and reward forcing.
6. Add persistent local high-level stats such as voyages completed and tattoos earned.

## Public-Domain / Smithsonian Swap Points

- Replace scene drawing helpers in `script.js`:
  - `drawTattoo`
  - `drawEnemyBoat`
  - `drawShip`
  - `drawSkiff`
  - `drawIsland`
  - `drawTentacleTarget`
  - `drawDeckTentacle`
  - backdrop helpers like `drawNightBackdrop`, `drawDawnBackdrop`, and `drawTortugaBackdrop`
- Those helpers are intentionally isolated so future public-domain engravings, maps, tattoo flash, nautical borders, and ship art can drop in without rewriting the scene logic.
- If you later add real asset files, a good next step is to create an `assets/` folder with subfolders like `tattoos/`, `ships/`, `backgrounds/`, and `audio/`, then swap the current vector helper calls for image draws.

## Games on this site

- `tales/` Tempest Tales
- `melee/` Mollusk Melee
- `shuck/` Happy Hour Shuck
- `sky/` Sky Pirates, copied from the Sky-Pirates repo. Change it there, then copy it over
- `pelican/` Pelican (Gulp!), copied from the Pelican repo. Same rule

All four share one look: cream `#faf2df`, ink `#1d1a16`, Georgia. `full.js` is the "Add to Home Screen" note (iPhone) and full screen on play (Android).
