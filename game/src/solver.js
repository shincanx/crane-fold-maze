// Breadth-first search over the full state space: position x fold x stamps.
// Used for the limited HINT path and to prove every level can be finished.
import { isWalkable } from './levels.js';

const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

function stampMaskAt(level, x, y, mask) {
  let next = mask;
  level.stamps.forEach((stamp, i) => {
    if (stamp.x === x && stamp.y === y) next |= 1 << i;
  });
  return next;
}

function countBits(mask) {
  let n = 0;
  while (mask) {
    n += mask & 1;
    mask >>= 1;
  }
  return n;
}

// Shortest winning route from a state, as a list of actions:
// {type:'move',x,y} steps and {type:'fold'} crease flips. Null if stuck.
export function solveFrom(level, from, folded, heldMask, allowFold = true) {
  const startMask = stampMaskAt(level, from.x, from.y, heldMask);
  const key = (x, y, f, m) => `${x},${y},${f ? 1 : 0},${m}`;
  const seen = new Map();
  const queue = [{ x: from.x, y: from.y, folded, mask: startMask }];
  seen.set(key(from.x, from.y, folded, startMask), null);
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === level.exit.x && cur.y === level.exit.y) {
      const actions = [];
      let node = cur;
      let link = seen.get(key(node.x, node.y, node.folded, node.mask));
      while (link) {
        actions.unshift(link.action);
        node = link.prev;
        link = seen.get(key(node.x, node.y, node.folded, node.mask));
      }
      return actions;
    }
    const neighbours = [];
    for (const d of DIRS) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (isWalkable(level, nx, ny, cur.folded, countBits(cur.mask))) {
        neighbours.push({
          x: nx,
          y: ny,
          folded: cur.folded,
          mask: stampMaskAt(level, nx, ny, cur.mask),
          action: { type: 'move', x: nx, y: ny },
        });
      }
    }
    // Folding is impossible while standing on a cell that would shut.
    const here = level.cells[cur.y][cur.x];
    if (allowFold && here !== 'A' && here !== 'B') {
      neighbours.push({
        x: cur.x,
        y: cur.y,
        folded: !cur.folded,
        mask: cur.mask,
        action: { type: 'fold', x: cur.x, y: cur.y },
      });
    }
    for (const next of neighbours) {
      const k = key(next.x, next.y, next.folded, next.mask);
      if (!seen.has(k)) {
        seen.set(k, { prev: cur, action: next.action });
        queue.push(next);
      }
    }
  }
  return null;
}

// Whole-level proof: solvable at all, and whether the fold is truly needed.
export function solveLevel(level) {
  const route = solveFrom(level, level.start, false, 0, true);
  const withoutFold = solveFrom(level, level.start, false, 0, false);
  return {
    solvable: route !== null,
    moves: route ? route.filter((a) => a.type === 'move').length : -1,
    folds: route ? route.filter((a) => a.type === 'fold').length : -1,
    needsFold: route !== null && withoutFold === null,
  };
}
