import { mulberry32 } from './solver.js';

export const BLOCK_GRID = 8;
export const BLOCK_COLORS_COUNT = 7;

export const BLOCK_CALLOUTS = [
  'NICE!',
  'GREAT!',
  'DOUBLE!',
  'TRIPLE!',
  'UNSTOPPABLE!',
  'GODLIKE!',
];

// Each shape is a list of [dr, dc] offsets normalized to start at (0,0) top-left
const SHAPE_TEMPLATES = [
  { id: 'dot1', cells: [[0, 0]], weight: 4 },
  { id: 'h2', cells: [[0, 0], [0, 1]], weight: 7 },
  { id: 'v2', cells: [[0, 0], [1, 0]], weight: 7 },
  { id: 'h3', cells: [[0, 0], [0, 1], [0, 2]], weight: 9 },
  { id: 'v3', cells: [[0, 0], [1, 0], [2, 0]], weight: 9 },
  { id: 'h4', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], weight: 6 },
  { id: 'v4', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], weight: 6 },
  { id: 'sq2', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], weight: 10 },
  { id: 'sq3', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], weight: 4 },
  { id: 'l3a', cells: [[0, 0], [1, 0], [1, 1]], weight: 8 },
  { id: 'l3b', cells: [[0, 0], [0, 1], [1, 0]], weight: 8 },
  { id: 'l3c', cells: [[0, 0], [0, 1], [1, 1]], weight: 8 },
  { id: 'l3d', cells: [[0, 1], [1, 0], [1, 1]], weight: 8 },
  { id: 'l4a', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], weight: 6 },
  { id: 'l4b', cells: [[0, 0], [0, 1], [0, 2], [1, 0]], weight: 6 },
  { id: 't4a', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], weight: 6 },
  { id: 't4b', cells: [[0, 1], [1, 0], [1, 1], [2, 1]], weight: 6 },
  { id: 'z4a', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], weight: 5 },
  { id: 'h5', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], weight: 3 },
  { id: 'v5', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], weight: 3 },
];

function getShapeBounds(cells) {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}

function makePieceFromTemplate(tpl, color) {
  const bounds = getShapeBounds(tpl.cells);
  return {
    id: `${tpl.id}_${Math.random().toString(36).slice(2, 7)}`,
    shapeId: tpl.id,
    cells: tpl.cells.map(([r, c]) => [r, c]),
    rows: bounds.rows,
    cols: bounds.cols,
    color,
    used: false,
  };
}

function pickWeightedTemplate(rng, allowLarge = true) {
  const pool = allowLarge
    ? SHAPE_TEMPLATES
    : SHAPE_TEMPLATES.filter((t) => t.cells.length <= 4 && getShapeBounds(t.cells).rows <= 3 && getShapeBounds(t.cells).cols <= 3);
  let total = 0;
  for (const t of pool) total += t.weight;
  let roll = rng() * total;
  for (const t of pool) {
    roll -= t.weight;
    if (roll <= 0) return t;
  }
  return pool[0];
}

export function canPlacePiece(board, piece, r0, c0) {
  if (!piece || piece.used) return false;
  for (const [dr, dc] of piece.cells) {
    const r = r0 + dr;
    const c = c0 + dc;
    if (r < 0 || r >= BLOCK_GRID || c < 0 || c >= BLOCK_GRID) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function hasAnyPlacementForPiece(board, piece) {
  if (!piece || piece.used) return false;
  for (let r = 0; r <= BLOCK_GRID - piece.rows; r++) {
    for (let c = 0; c <= BLOCK_GRID - piece.cols; c++) {
      if (canPlacePiece(board, piece, r, c)) return true;
    }
  }
  return false;
}

export function hasAnyPiecePlacement(board, tray) {
  for (const p of tray) {
    if (p && !p.used && hasAnyPlacementForPiece(board, p)) return true;
  }
  return false;
}

export function dealBlockTray(board, rng, level) {
  const allowLarge = level >= 3;
  const tray = [];
  for (let i = 0; i < 3; i++) {
    const tpl = pickWeightedTemplate(rng, allowLarge);
    const color = Math.floor(rng() * BLOCK_COLORS_COUNT);
    tray.push(makePieceFromTemplate(tpl, color));
  }

  // Guarantee fair play: if none of the 3 fits, replace slot 0 with a shape that fits on board
  if (!hasAnyPiecePlacement(board, tray)) {
    const smallFirst = SHAPE_TEMPLATES.slice().sort((a, b) => a.cells.length - b.cells.length);
    for (const tpl of smallFirst) {
      const candidate = makePieceFromTemplate(tpl, Math.floor(rng() * BLOCK_COLORS_COUNT));
      if (hasAnyPlacementForPiece(board, candidate)) {
        tray[0] = candidate;
        break;
      }
    }
  }
  return tray;
}

export function generateBlockLevel(level) {
  const lvl = Math.max(1, Math.min(1000, level));
  const rng = mulberry32(6 * 100000 + lvl);
  const board = Array.from({ length: BLOCK_GRID }, () => new Array(BLOCK_GRID).fill(null));

  // Starting from level 3, seed clean symmetric gem clusters for instant puzzle interest
  if (lvl >= 3) {
    const pairCount = Math.min(8, 2 + Math.floor(lvl / 8));
    for (let i = 0; i < pairCount; i++) {
      const r = 1 + Math.floor(rng() * (BLOCK_GRID - 2));
      const c = Math.floor(rng() * (BLOCK_GRID / 2));
      const mc = BLOCK_GRID - 1 - c;
      const color = Math.floor(rng() * BLOCK_COLORS_COUNT);
      // Avoid completely filling any row or col
      board[r][c] = { color };
      board[r][mc] = { color };
    }
    // Safety: ensure no row is already full
    for (let r = 0; r < BLOCK_GRID; r++) {
      if (board[r].every((cell) => cell !== null)) {
        board[r][Math.floor(rng() * BLOCK_GRID)] = null;
      }
    }
  }

  const targetScore =
    lvl === 1 ? 140 : lvl === 2 ? 240 : lvl === 3 ? 350 : 280 + Math.min(2600, (lvl - 1) * 38);
  const tray = dealBlockTray(board, rng, lvl);

  return {
    board,
    tray,
    targetScore,
    rng,
  };
}

export function placePieceAndClear(board, piece, r0, c0, streak = 0) {
  const placedCoords = [];
  for (const [dr, dc] of piece.cells) {
    const r = r0 + dr;
    const c = c0 + dc;
    board[r][c] = { color: piece.color, popScale: 1 };
    placedCoords.push([r, c]);
  }
  piece.used = true;

  const fullRows = [];
  const fullCols = [];

  for (let r = 0; r < BLOCK_GRID; r++) {
    let full = true;
    for (let c = 0; c < BLOCK_GRID; c++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) fullRows.push(r);
  }

  for (let c = 0; c < BLOCK_GRID; c++) {
    let full = true;
    for (let r = 0; r < BLOCK_GRID; r++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) fullCols.push(c);
  }

  const clearedMap = new Map();
  for (const r of fullRows) {
    for (let c = 0; c < BLOCK_GRID; c++) {
      if (board[r][c]) clearedMap.set(`${r},${c}`, { r, c, color: board[r][c].color });
    }
  }
  for (const c of fullCols) {
    for (let r = 0; r < BLOCK_GRID; r++) {
      if (board[r][c]) clearedMap.set(`${r},${c}`, { r, c, color: board[r][c].color });
    }
  }

  const clearedCells = Array.from(clearedMap.values());
  for (const cell of clearedCells) {
    board[cell.r][cell.c] = null;
  }

  const linesCleared = fullRows.length + fullCols.length;
  const nextStreak = linesCleared > 0 ? streak + 1 : 0;
  const lineScore = linesCleared > 0 ? linesCleared * 100 + (linesCleared - 1) * 60 + nextStreak * 25 : 0;
  const points = placedCoords.length * 10 + lineScore;

  return {
    placedCoords,
    fullRows,
    fullCols,
    linesCleared,
    clearedCells,
    points,
    nextStreak,
  };
}

export function findBestBlockHint(board, tray) {
  let best = null;
  let bestScore = -Infinity;

  for (let pIdx = 0; pIdx < tray.length; pIdx++) {
    const piece = tray[pIdx];
    if (!piece || piece.used) continue;

    for (let r0 = 0; r0 <= BLOCK_GRID - piece.rows; r0++) {
      for (let c0 = 0; c0 <= BLOCK_GRID - piece.cols; c0++) {
        if (!canPlacePiece(board, piece, r0, c0)) continue;

        // Simulate placement score cleanly
        const tempSet = new Set();
        for (const [dr, dc] of piece.cells) tempSet.add(`${r0 + dr},${c0 + dc}`);

        let lines = 0;
        for (let r = 0; r < BLOCK_GRID; r++) {
          let full = true;
          for (let c = 0; c < BLOCK_GRID; c++) {
            if (board[r][c] === null && !tempSet.has(`${r},${c}`)) {
              full = false;
              break;
            }
          }
          if (full) lines++;
        }
        for (let c = 0; c < BLOCK_GRID; c++) {
          let full = true;
          for (let r = 0; r < BLOCK_GRID; r++) {
            if (board[r][c] === null && !tempSet.has(`${r},${c}`)) {
              full = false;
              break;
            }
          }
          if (full) lines++;
        }

        // Prefer touching existing blocks / walls and clearing lines
        let adj = 0;
        for (const [dr, dc] of piece.cells) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r === 0 || r === BLOCK_GRID - 1) adj++;
          if (c === 0 || c === BLOCK_GRID - 1) adj++;
          if (r > 0 && board[r - 1][c]) adj += 2;
          if (r < BLOCK_GRID - 1 && board[r + 1][c]) adj += 2;
          if (c > 0 && board[r][c - 1]) adj += 2;
          if (c < BLOCK_GRID - 1 && board[r][c + 1]) adj += 2;
        }

        const score = lines * 1000 + adj * 4 + piece.cells.length * 3;
        if (score > bestScore) {
          bestScore = score;
          best = { pieceIdx: pIdx, r: r0, c: c0 };
        }
      }
    }
  }

  return best;
}

export function blastBlockArea(board, centerR, centerC) {
  const cleared = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = centerR + dr;
      const c = centerC + dc;
      if (r >= 0 && r < BLOCK_GRID && c >= 0 && c < BLOCK_GRID && board[r][c]) {
        cleared.push({ r, c, color: board[r][c].color });
        board[r][c] = null;
      }
    }
  }
  return cleared;
}
