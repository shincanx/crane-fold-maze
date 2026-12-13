// Paperfold — Fold the Maze, Free the Crane.
// Guide the origami crane through five paper mazes. Collect the red ink
// stamps, fold the sheet on its crease to swap pink flap and blue fold
// cells, and reach the red EXIT gate. Timed, step-counted, scored.
import { LEVELS, parseLevel, isWalkable } from './levels.js';
import { solveFrom } from './solver.js';
import { createSoundBank } from './audio.js';
import { drawMaze, drawMinimap, drawCrane, drawBanner, mazeGeometry, PAPER, INK, RED } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = createSoundBank();
const W = 1280;
const H = 720;
const MAZE_AREA = { x: 24, y: 78, w: 852, h: 612 };
const PANEL_X = 896;

const state = {
  screen: 'title', // title | play | clear | win
  levelIndex: 0,
  level: null,
  pos: { x: 1, y: 1 },
  drawX: 1,
  drawY: 1,
  facing: 1,
  folded: false,
  stampsHeld: 0,
  visited: new Set(),
  steps: 0,
  folds: 0,
  score: 0,
  hintsLeft: 3,
  hintPath: [],
  hintUntil: 0,
  startedAt: 0,
  elapsedBefore: 0,
  totalSteps: 0,
  totalFolds: 0,
  message: '',
  messageUntil: 0,
  foldAnim: 0,
  clearAt: 0,
  autoPath: [],
  lastMoveAt: 0,
  frozenTime: null,
};

function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function elapsedMs(now) {
  if (state.frozenTime !== null) return state.frozenTime;
  if (state.screen === 'play') return state.elapsedBefore + (now - state.startedAt);
  return state.elapsedBefore;
}

function markVisited() {
  const { level, pos } = state;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = pos.x + dx;
      const y = pos.y + dy;
      if (x >= 0 && y >= 0 && x < level.width && y < level.height) state.visited.add(`${x},${y}`);
    }
  }
}

function loadLevel(index, keepRun) {
  state.levelIndex = index;
  state.level = parseLevel(LEVELS[index]);
  state.pos = { ...state.level.start };
  state.drawX = state.pos.x;
  state.drawY = state.pos.y;
  state.folded = false;
  state.stampsHeld = 0;
  state.visited = new Set();
  state.hintsLeft = 3;
  state.hintPath = [];
  state.autoPath = [];
  state.foldAnim = 0;
  // Steps and folds are per-level counters: the HUD shows them for the
  // current sheet and the par bonus in levelComplete() compares steps
  // against this level's par. Resetting them only on a fresh run left
  // them cumulative, so from level 2 on the par bonus was unreachable.
  // The run totals (totalSteps/totalFolds, shown on the win screen)
  // still accumulate across levels and restarts.
  state.steps = 0;
  state.folds = 0;
  if (!keepRun) {
    state.score = 0;
    state.totalSteps = 0;
    state.totalFolds = 0;
    state.elapsedBefore = 0;
    state.frozenTime = null;
  }
  markVisited();
  say(`Level ${index + 1}: ${state.level.name} — collect ${state.level.stampsNeeded} ink stamps`, 3400);
}

function startRun() {
  sound.unlock();
  loadLevel(0, false);
  state.screen = 'play';
  state.startedAt = performance.now();
}

function say(text, ms = 2200) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}

function tryMove(dx, dy) {
  if (state.screen !== 'play') return;
  const nx = state.pos.x + dx;
  const ny = state.pos.y + dy;
  if (dx) state.facing = dx;
  const ch = state.level.cells[ny]?.[nx];
  if (!isWalkable(state.level, nx, ny, state.folded, state.stampsHeld)) {
    if (ch === 'E') {
      say(`EXIT is sealed — collect ${state.level.stampsNeeded - state.stampsHeld} more ink stamp(s)`, 2400);
      sound.locked();
    } else if (ch === 'A' || ch === 'B') {
      say(ch === 'A' ? 'Pink flap is shut — press F to unfold' : 'Blue fold cell is shut — press F to fold', 2400);
      sound.bump();
    } else {
      sound.bump();
    }
    return;
  }
  state.pos = { x: nx, y: ny };
  state.steps++;
  state.totalSteps++;
  state.lastMoveAt = performance.now();
  markVisited();
  sound.step();
  for (const stamp of state.level.stamps) {
    if (!stamp.taken && stamp.x === nx && stamp.y === ny) {
      stamp.taken = true;
      state.stampsHeld++;
      state.score += 250;
      sound.stamp();
      say(
        state.stampsHeld >= state.level.stampsNeeded
          ? 'All stamps collected — the EXIT gate is open!'
          : `Ink stamp ${state.stampsHeld}/${state.level.stampsNeeded} — keep folding!`,
        2600,
      );
    }
  }
  if (nx === state.level.exit.x && ny === state.level.exit.y) levelComplete();
}

function levelComplete() {
  const parBonus = Math.max(0, (state.level.par - state.steps) * 5);
  state.score += 1000 + parBonus;
  state.elapsedBefore = elapsedMs(performance.now());
  if (state.levelIndex >= LEVELS.length - 1) {
    state.screen = 'win';
    state.frozenTime = state.elapsedBefore;
    sound.win();
  } else {
    state.screen = 'clear';
    state.clearAt = performance.now();
    sound.levelClear();
  }
}

function nextLevel() {
  loadLevel(state.levelIndex + 1, true);
  state.screen = 'play';
  state.startedAt = performance.now();
}

function toggleFold() {
  if (state.screen !== 'play') return;
  const here = state.level.cells[state.pos.y][state.pos.x];
  if (here === 'A' || here === 'B') {
    say('Step off the flap cell before folding the sheet!', 2400);
    sound.locked();
    return;
  }
  state.folded = !state.folded;
  state.folds++;
  state.totalFolds++;
  state.foldAnim = 1;
  state.hintPath = [];
  state.autoPath = [];
  sound.fold();
  say(
    state.folded
      ? 'FOLDED — blue fold cells open, pink flaps shut'
      : 'UNFOLDED — pink flaps open, blue fold cells shut',
    2600,
  );
}

function useHint() {
  if (state.screen !== 'play') return;
  if (state.hintsLeft <= 0) {
    say('No hints left on this level — trust the crease!', 2200);
    sound.locked();
    return;
  }
  const mask = state.level.stamps.reduce((m, s, i) => (s.taken ? m | (1 << i) : m), 0);
  const route = solveFrom(state.level, state.pos, state.folded, mask, true);
  if (!route) {
    say('No route from here — try folding (F) first', 2400);
    return;
  }
  state.hintsLeft--;
  state.score = Math.max(0, state.score - 50);
  state.hintPath = route.filter((a) => a.type === 'move');
  state.hintUntil = performance.now() + 4200;
  const foldAt = route.findIndex((a) => a.type === 'fold');
  say(
    foldAt === 0
      ? 'Hint: fold the sheet now (F), then follow the red dots'
      : foldAt > 0
        ? `Hint: follow the red dots, fold after ${foldAt} step(s)`
        : 'Hint: follow the red dots to the EXIT',
    3600,
  );
}

function restartLevel() {
  if (state.screen === 'title' || state.screen === 'win') return startRun();
  const keepScore = state.score;
  loadLevel(state.levelIndex, true);
  state.score = Math.max(0, keepScore - 100);
  state.screen = 'play';
  state.startedAt = performance.now();
  say('Level restarted — fresh sheet of paper (-100)', 2200);
}

// Click a floor cell and the crane pathfinds there in the current fold state.
function clickMaze(mx, my) {
  const geo = mazeGeometry(state.level, MAZE_AREA);
  const gx = Math.floor((mx - geo.x) / geo.cell);
  const gy = Math.floor((my - geo.y) / geo.cell);
  if (gx < 0 || gy < 0 || gx >= state.level.width || gy >= state.level.height) return;
  if (gx === state.pos.x && gy === state.pos.y) {
    say('The crane is already perched there', 1600);
    return;
  }
  if (!isWalkable(state.level, gx, gy, state.folded, state.stampsHeld)) {
    // Mirror the keyboard feedback instead of swallowing the click:
    // a silent no-op reads as a broken game, a named reason teaches
    // the fold mechanic.
    const ch = state.level.cells[gy][gx];
    if (ch === 'E') {
      say(`EXIT is sealed — collect ${state.level.stampsNeeded - state.stampsHeld} more ink stamp(s)`, 2400);
      sound.locked();
    } else if (ch === 'A' || ch === 'B') {
      say(ch === 'A' ? 'Pink flap is shut — press F to unfold' : 'Blue fold cell is shut — press F to fold', 2400);
      sound.bump();
    } else {
      say('Ink wall — the crane cannot perch there', 1800);
      sound.bump();
    }
    return;
  }
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(state.pos.x, state.pos.y), null]]);
  const queue = [{ ...state.pos }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === gx && cur.y === gy) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!prev.has(key(nx, ny)) && isWalkable(state.level, nx, ny, state.folded, state.stampsHeld)) {
        prev.set(key(nx, ny), cur);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  if (!prev.has(key(gx, gy))) {
    say('No path there in this fold state — press F', 2200);
    return;
  }
  const path = [];
  let node = { x: gx, y: gy };
  while (node && !(node.x === state.pos.x && node.y === state.pos.y)) {
    path.unshift(node);
    node = prev.get(key(node.x, node.y));
  }
  state.autoPath = path;
}

function drawHud(now) {
  ctx.fillStyle = INK;
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PAPERFOLD', PANEL_X, 52);
  ctx.fillStyle = RED;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`LEVEL ${state.levelIndex + 1}/5 · ${state.level.name}`, PANEL_X, 82);

  const stats = [
    ['TIME', fmtTime(elapsedMs(now))],
    ['STEPS', String(state.steps)],
    ['STAMPS', `${state.stampsHeld}/${state.level.stampsNeeded}`],
    ['FOLDS', String(state.folds)],
    ['SCORE', String(state.score)],
    ['HINTS', String(state.hintsLeft)],
  ];
  stats.forEach(([label, value], i) => {
    const x = PANEL_X + (i % 3) * 122;
    const y = 104 + Math.floor(i / 3) * 78;
    ctx.fillStyle = '#fffdf4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, 112, 66, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6b7194';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(label, x + 12, y + 24);
    ctx.fillStyle = label === 'STAMPS' ? RED : INK;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(value, x + 12, y + 56);
  });

  // Fold-state badge: the single most important thing to read at a glance.
  ctx.fillStyle = state.folded ? '#3a6fb5' : '#c2547a';
  ctx.beginPath();
  ctx.roundRect(PANEL_X, 268, 356, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.folded ? '▸ FOLDED — blue open' : '▸ UNFOLDED — pink open', PANEL_X + 178, 298);
  ctx.textAlign = 'left';

  drawMinimap(ctx, state, { x: PANEL_X, y: 326, w: 356, h: 196 });

  ctx.fillStyle = INK;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows / click a cell to move', PANEL_X, 556);
}

function drawTitle(now) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(W / 2, 0);
  ctx.lineTo(W / 2, H);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(29,42,82,0.06)';
  ctx.fillRect(W / 2, 0, W / 2, H);
  drawCrane(ctx, W / 2, 196, 230, 1, now / 220);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = '900 104px system-ui, sans-serif';
  ctx.fillText('PAPERFOLD', W / 2, 392);
  ctx.fillStyle = RED;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('Fold the maze. Free the crane.', W / 2, 444);
  ctx.fillStyle = INK;
  ctx.font = '700 25px system-ui, sans-serif';
  ctx.fillText('Collect the red ink stamps, press F to fold the sheet on its crease,', W / 2, 498);
  ctx.fillText('swap pink flap and blue fold cells, then escape through the EXIT.', W / 2, 534);
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText('5 levels · timed · step-counted · map fills as you go', W / 2, 578);
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 150, 606, 300, 64, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('▶ START', W / 2, 650);
}

function drawWin(now) {
  drawMaze(ctx, state, mazeGeometry(state.level, MAZE_AREA), now);
  drawHud(now);
  ctx.fillStyle = 'rgba(253,246,227,0.93)';
  ctx.fillRect(120, 120, 640, 470);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(120, 120, 640, 470);
  drawCrane(ctx, 440, 252, 150, 1, now / 200);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText('THE CRANE IS FREE!', 440, 392);
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillStyle = RED;
  ctx.fillText(`TIME ${fmtTime(elapsedMs(now))} · STEPS ${state.totalSteps} · FOLDS ${state.totalFolds}`, 440, 452);
  ctx.fillStyle = INK;
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(`SCORE ${state.score}`, 440, 510);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to fold a new sheet', 440, 556);
}

function frame(now) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  if (state.screen === 'title') {
    drawTitle(now);
  } else {
    if (state.hintPath.length && now > state.hintUntil) state.hintPath = [];
    if (state.autoPath.length && now - state.lastMoveAt > 130 && state.screen === 'play') {
      const next = state.autoPath.shift();
      tryMove(next.x - state.pos.x, next.y - state.pos.y);
    }
    state.drawX += (state.pos.x - state.drawX) * 0.32;
    state.drawY += (state.pos.y - state.drawY) * 0.32;
    if (state.foldAnim > 0) state.foldAnim = Math.max(0, state.foldAnim - 0.045);
    ctx.fillStyle = INK;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Level ${state.levelIndex + 1} — ${state.level.name}`, 28, 44);
    ctx.fillStyle = RED;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      state.stampsHeld >= state.level.stampsNeeded
        ? 'EXIT OPEN — reach the red gate!'
        : `Collect ${state.level.stampsNeeded} red ink stamps to open the EXIT`,
      876,
      44,
    );
    if (state.screen === 'win') drawWin(now);
    else {
      drawMaze(ctx, state, mazeGeometry(state.level, MAZE_AREA), now);
      drawHud(now);
      if (state.screen === 'clear') {
        drawBanner(ctx, 896, `LEVEL ${state.levelIndex + 1} CLEAR!`, 'Press ENTER for the next sheet of paper');
      }
    }
    if (state.message && now < state.messageUntil && state.screen === 'play') {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.roundRect(28, H - 52, 848, 40, 12);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 21px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, 452, H - 25);
    }
  }
  requestAnimationFrame(frame);
}

const KEY_DIRS = {
  arrowup: [0, -1], w: [0, -1],
  arrowdown: [0, 1], s: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0],
  arrowright: [1, 0], d: [1, 0],
};

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  sound.unlock();
  if (KEY_DIRS[key]) {
    event.preventDefault();
    state.autoPath = [];
    tryMove(...KEY_DIRS[key]);
  } else if (event.repeat) {
    // Holding F/H/R/M down must not machine-gun folds, drain hints or
    // restart repeatedly; movement above still repeats on purpose.
    return;
  } else if (key === 'f') toggleFold();
  else if (key === 'h') useHint();
  else if (key === 'r') restartLevel();
  else if (key === 'm') say(sound.toggleMute() ? 'Sound off' : 'Sound on', 1400);
  else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    if (state.screen === 'title' || state.screen === 'win') startRun();
    else if (state.screen === 'clear') nextLevel();
  }
});

canvas.addEventListener('click', (event) => {
  sound.unlock();
  const rect = canvas.getBoundingClientRect();
  const mx = ((event.clientX - rect.left) / rect.width) * W;
  const my = ((event.clientY - rect.top) / rect.height) * H;
  if (state.screen === 'title') return startRun();
  if (state.screen === 'clear') return nextLevel();
  if (state.screen === 'win') return startRun();
  clickMaze(mx, my);
});

document.getElementById('foldBtn').addEventListener('click', () => { sound.unlock(); toggleFold(); });
document.getElementById('hintBtn').addEventListener('click', () => { sound.unlock(); useHint(); });
document.getElementById('restartBtn').addEventListener('click', () => { sound.unlock(); restartLevel(); });
document.getElementById('muteBtn').addEventListener('click', () => say(sound.toggleMute() ? 'Sound off' : 'Sound on', 1400));
document.querySelectorAll('#pad button').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.unlock();
    state.autoPath = [];
    const [dx, dy] = btn.dataset.dir.split(',').map(Number);
    tryMove(dx, dy);
  });
});

// Deterministic screenshot states: ?shot=title|play|folded|win
function applyShotPreset() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot || shot === 'title') return;
  if (shot === 'play' || shot === 'folded') {
    loadLevel(0, false);
    state.screen = 'play';
    state.startedAt = performance.now() - 47000;
    // Walk part of the real solution so the minimap is honestly half-filled.
    const route = solveFrom(state.level, state.pos, false, 0, true) || [];
    const walk = shot === 'play' ? 17 : 24;
    let done = 0;
    for (const action of route) {
      if (done >= walk) break;
      if (action.type === 'fold') {
        if (shot === 'play') break;
        toggleFold();
      } else {
        tryMove(action.x - state.pos.x, action.y - state.pos.y);
        done++;
      }
    }
    if (shot === 'folded' && !state.folded) toggleFold();
    state.drawX = state.pos.x;
    state.drawY = state.pos.y;
    state.message = '';
    state.messageUntil = 0;
  } else if (shot === 'win') {
    loadLevel(4, false);
    state.screen = 'win';
    state.steps = 118;
    state.folds = 9;
    state.totalSteps = 412;
    state.totalFolds = 23;
    state.score = 8450;
    state.stampsHeld = state.level.stampsNeeded;
    state.level.stamps.forEach((s) => { s.taken = true; });
    state.frozenTime = 6 * 60000 + 37000;
    state.pos = { ...state.level.exit };
    state.drawX = state.pos.x;
    state.drawY = state.pos.y;
    for (let y = 0; y < state.level.height; y++) {
      for (let x = 0; x < state.level.width; x++) state.visited.add(`${x},${y}`);
    }
  }
}

// Fit the fixed 1280x720 stage into any window, and hide the play
// controls behind the title screen so its START button stands alone.
function fitStage() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  document.getElementById('stage').style.transform = `scale(${scale})`;
  const playing = state.screen !== 'title';
  document.getElementById('pad').style.display = playing ? 'grid' : 'none';
  document.querySelector('.controls').style.display = playing ? 'grid' : 'none';
}
window.addEventListener('resize', fitStage);
setInterval(fitStage, 400);

loadLevel(0, false);
applyShotPreset();
fitStage();
requestAnimationFrame(frame);
