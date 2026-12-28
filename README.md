# Spudillion
*From humble spud to potato empire.*

A mobile-first incremental game about picking potatoes. Pure HTML5 canvas and ES modules, no build step, no dependencies.

(c) 2025 Busted Plugger Studios. All rights reserved. See `LICENSE`.

## Run
- **Easiest:** download `dist/spudillion.html` and open it. It is the whole game in one file and works by double-click, no server needed.
- **Dev:** browsers block ES modules on `file://`, so opening `index.html` directly shows the title screen but Play does nothing. Serve the folder instead:

      python3 -m http.server 8000     # then open http://localhost:8000

- **Online:** GitHub Pages serves `index.html` as-is. Add to home screen for fullscreen play (PWA manifest and offline cache included).

After changing anything in `js/` or `css/`, rebuild the single file with `node tools/build.mjs`.

## Features
- Tap to dig, fill the basket, haul it to the storehouse. Upgrades shrink trip time and enlarge the basket.
- Six auto-pickers (Pitchfork, Vacuum, Tractor, Drone, Harvester, Quantum Digger) with milestone doublers and tune-ups. Hand upgrades for dig power, lucky digs and cash value.
- Maps: 98% picked unlocks the next one. Six hand-tuned maps, then an endless seeded generator (names, palettes, layouts, scaling).
- Two secret spots per map (watch for glints in the yard) pay coins for the 15-node skill tree (Hands, Items, Hauling, Fortune).
- Daily challenges (seeded per day, streak bonus), offline earnings, autosave.
- Character creator: body, skin, hair style and colour, hat and colour, shirt, overalls colour and length.
- Top-100 scoreboard by total potatoes picked.

## Scoreboard
There is no server in this repo, so by default the other 99 pickers are simulated rivals. To use a real shared board, set `LEADERBOARD.apiUrl` in `js/leaderboard.js` (contract documented there).

## Test
    node test/sim.mjs 120    # headless bot plays 120 minutes, prints map unlock times

## Layout
`js/data.js` content and map generator, `js/state.js` rules, `js/sprites.js` pixel art, `js/ui.js` panels, `js/main.js` loop and input.
