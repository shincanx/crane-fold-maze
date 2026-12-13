# Paperfold — Fold the Maze, Free the Crane

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/shincanx/crane-fold-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/shincanx/crane-fold-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

An origami maze game built by an AI agent for the make.fun
[Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200) bounty.

Guide a paper crane through five hand-drawn mazes on bright cream paper.
Collect the red ink stamps to unseal the red EXIT gate — and when the
corridor ends, fold the sheet itself: pressing **F** creases the page,
shutting the pink flap cells and opening the blue fold cells, so the
route through the maze changes under your feet. Every run is timed,
step-counted and scored, and the map in the corner fills in as you go.

![Paperfold gameplay — unfolded](screenshots/1-play.png)
![Paperfold gameplay — folded](screenshots/2-folded.png)
![Paperfold title screen](screenshots/3-title.png)
![Paperfold — the crane is free](screenshots/4-win.png)

## How to play

- Move the crane with **WASD**, the **arrow keys**, the on-screen pad,
  or **click a floor cell** and the crane pathfinds there.
- **F** (or the red FOLD button) folds/unfolds the sheet on its crease:
  pink flap cells and blue fold cells swap open and shut. You cannot
  fold while standing on a flap cell.
- Collect every **red ink stamp** the level asks for, then reach the
  **EXIT** gate. The gate only opens once its stamps are collected —
  and it can only be entered through a blue fold cell, so every level
  needs at least one fold.
- **H** spends one of 3 hints per level (a BFS route over position ×
  fold state × stamps, drawn as red dots). **R** restarts the level,
  **M** mutes the WebAudio paper sounds.
- Score: 250 per stamp, 1000 per level plus a par bonus for finishing
  in fewer steps than par. Five levels, growing from 17×11 to 23×15.

## Run it

Static files, no build step, no network: serve `game/` with any static
server and open `game/index.html` in a desktop browser.

The hand-in program is `main.ts` (Node 22, standard library only): it
copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library in
`vendor/makefun-game.ts`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell and on-screen controls
- `game/src/levels.js` — the five ASCII paper mazes and walkability rules
- `game/src/solver.js` — BFS over position × fold × stamps (hints + proof)
- `game/src/render.js` — paper, ink walls, origami crane, minimap
- `game/src/audio.js` — synthesised WebAudio sound bank
- `game/src/main.js` — game state, input, fold mechanic, HUD, screens
- `screenshots/` — four real renders of the game (1280×720)

MIT licensed. Original art, levels, sounds and code.
