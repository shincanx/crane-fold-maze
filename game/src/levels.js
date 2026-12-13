// Five hand-drawn paper mazes. Legend:
//   # ink wall        . paper floor      S crane start     E red EXIT gate
//   * red ink stamp   A pink flap cell (open unfolded, shut when folded)
//   B blue fold cell  (shut unfolded, open when folded)
// Folding the sheet swaps every A and B cell, so the route itself changes.
export const LEVELS = [
  {
    name: 'First Crease',
    stampsNeeded: 2,
    par: 52,
    rows: [
      '#################',
      '#S....#.....*...#',
      '#.##..#..##.###.#',
      '#..#.....#......#',
      '##.#.#####.####.#',
      '#..#...A...#....#',
      '#.####.#.###..B.#',
      '#....#.#.....#E##',
      '#.##.#.#####.##.#',
      '#*...B......#...#',
      '#################',
    ],
  },
  {
    name: 'Stamp Garden',
    stampsNeeded: 3,
    par: 86,
    rows: [
      '###################',
      '#S....#.......#*..#',
      '#.##..#..###..#.#.#',
      '#..#.....#....#.#.#',
      '##.#####.#.####.#.#',
      '#......#.#......#.#',
      '#.####.#.######.#.#',
      '#.#..*.#......#...#',
      '#.#.####.####.###.#',
      '#.#......A....#...#',
      '#.######.####.#..B#',
      '#*.....B......#.#E#',
      '###################',
    ],
  },
  {
    name: 'Two Rivers',
    stampsNeeded: 3,
    par: 96,
    rows: [
      '#####################',
      '#S...#......#...*...#',
      '#.##.#.####.#.#####.#',
      '#.#....#....#.....#.#',
      '#.#.####.######.#.#.#',
      '#.#......A....#.#.#.#',
      '#.######.####.#.#.#.#',
      '#......#....#...#...#',
      '#.####.####.#######.#',
      '#.#..*....#.......#.#',
      '#.#.#####.#.#####..B#',
      '#...B.....#.....*.#E#',
      '#####################',
    ],
  },
  {
    name: 'Crane Shrine',
    stampsNeeded: 4,
    par: 150,
    rows: [
      '#####################',
      '#S....#.......#....*#',
      '#.###.#.#####.#.###.#',
      '#...#...#*..#.#...#.#',
      '###.#.###.#.#.###.#.#',
      '#...#.....#.#.....#.#',
      '#.#####.###.#####.#.#',
      '#.....#...A.....#...#',
      '#.###.#####.###.#####',
      '#.#...#...#...#.....#',
      '#.#.#.#.#.#.#####.#.#',
      '#.#.#...#.#.....#.#.#',
      '#.#.#####.#####.#..B#',
      '#*....B.......*.#.#E#',
      '#####################',
    ],
  },
  {
    name: 'The Thousandth Fold',
    stampsNeeded: 4,
    par: 112,
    rows: [
      '#######################',
      '#S....#.........#....*#',
      '#.##..#.#######.#.###.#',
      '#..#....#..*..#.#...#.#',
      '##.####.#.###.#.###.#.#',
      '#.....#.#...#.#.....#.#',
      '#.###.#.###.#.#######.#',
      '#.#...#...A.#.......#.#',
      '#.#.#####.#.#######.#.#',
      '#.#.....#.#.......#.#.#',
      '#.#####.#.#######.#.#.#',
      '#.....#.#.......#.#.#.#',
      '#.###.#.#######.#.#..B#',
      '#*..#...B.....*...#.#E#',
      '#######################',
    ],
  },
];

// Turn one ASCII level into cells plus the places the game cares about.
export function parseLevel(level) {
  const height = level.rows.length;
  const width = level.rows[0].length;
  const cells = [];
  let start = { x: 1, y: 1 };
  let exit = { x: width - 2, y: height - 2 };
  const stamps = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const ch = level.rows[y][x] || '#';
      row.push(ch);
      if (ch === 'S') start = { x, y };
      if (ch === 'E') exit = { x, y };
      if (ch === '*') stamps.push({ x, y, taken: false });
    }
    cells.push(row);
  }
  return { ...level, width, height, cells, start, exit, stamps };
}

// Is this cell walkable in the given fold state? The EXIT needs its stamps.
export function isWalkable(level, x, y, folded, stampsHeld) {
  if (x < 0 || y < 0 || x >= level.width || y >= level.height) return false;
  const ch = level.cells[y][x];
  if (ch === '#') return false;
  if (ch === 'A') return !folded;
  if (ch === 'B') return folded;
  if (ch === 'E') return stampsHeld >= level.stampsNeeded;
  return true;
}
