# Warung Senja — 7 Differences

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Oksidasi13/warung-senja-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Oksidasi13/warung-senja-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

An original spot-the-difference game for the make.fun bounty
[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400).

Two pictures sit side by side, near-twins. Seven small changes hide in the
second one. Click a difference in either picture and it is circled in gold on
both, with a soft pop and a running counter of how many remain.

## The two levels

- **Level 1 · Warung Senja** — an Indonesian coffee stall at dusk: hanging
  lamp, chalk menu, a cat that will not stay put, a bicycle, a steaming
  teapot, a wall clock and a child's poster doodle.
- **Level 2 · Pasar Malam** — the night market: ferris wheel, striped tent,
  lantern string, balloons, a popcorn cart and a banner that lies about the
  time of day.

Every pixel is painted in code with canvas paths. There are no image files,
no fonts and no network requests; the sounds are synthesized with WebAudio.

## How to play

- **Mouse:** click a difference in either picture.
- **Keyboard:** arrow keys move the ring, Enter (or Space) guesses,
  `H` spends the level's one hint, `R` restarts, `M` toggles sound,
  `1` / `2` jump to a level, `Esc` returns to the menu.
- A wrong guess shakes the picture and adds 3 seconds. Finishing a level
  scores up to 1100 points: speed, accuracy and an unused hint all count.
- Best scores per level are kept in `localStorage`.

## Run it

Static files, no build step. Serve the `game/` folder with any static HTTP
server, or use the bundled one (Node 22):

```sh
node serve.ts          # http://localhost:8080
```

`main.ts` is the hand-in program: it copies `game/` and `screenshots/` to
the output directory and writes `dossier.json` with the vendored make.fun
library (`vendor/makefun-game.ts`, unchanged from the kit).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game in headless
Chrome at 1280×800 (poses via `?shot=play1|play2|win|menu`, listed in
`shots.json`): `1-play.jpg` is the cover — level 1 mid-game, three gold
rings found and four differences still hiding — followed by the night
market with a hint pulsing, the level-complete card under falling leaves,
and the menu with both levels' twin previews.

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/main.js` — game state, HUD, input, effects
- `game/src/scenes.js` — the two hand-drawn scenes and their 7 differences
- `game/src/audio.js` — synthesized pops, chimes and fanfare
- `main.ts`, `serve.ts` — hand-in program and local server
- `screenshots/` — 4 screenshots, the first is the cover

MIT licensed; see `LICENSE`.
