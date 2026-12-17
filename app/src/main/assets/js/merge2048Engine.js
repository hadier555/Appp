// Cube 2048 Merge Puzzle Engine (4x4 Neon Cube Sliding & Merging)

export const GRID_2048 = 4;

export const CUBE_2048_PALETTE = {
  2: { hex: '#00D4FF', light: '#B0F4FF', dark: '#005C99', text: '#FFFFFF' },
  4: { hex: '#00F5B4', light: '#B5FFE9', dark: '#007A56', text: '#04241C' },
  8: { hex: '#8CFF1A', light: '#E2FFB5', dark: '#3A8200', text: '#102600' },
  16: { hex: '#FFE11D', light: '#FFF9BD', dark: '#A67200', text: '#261400' },
  32: { hex: '#FF8811', light: '#FFD49E', dark: '#9E3E00', text: '#FFFFFF' },
  64: { hex: '#FF2466', light: '#FFA8C4', dark: '#990033', text: '#FFFFFF' },
  128: { hex: '#E033FF', light: '#F6B8FF', dark: '#77009E', text: '#FFFFFF' },
  256: { hex: '#7D5CFF', light: '#CFC2FF', dark: '#3114A8', text: '#FFFFFF' },
  512: { hex: '#00FFE5', light: '#C7FFF9', dark: '#007A70', text: '#042422' },
  1024: { hex: '#FF3B9A', light: '#FFC2E2', dark: '#99004E', text: '#FFFFFF' },
  2048: { hex: '#FFD700', light: '#FFF8B8', dark: '#9E6B00', text: '#2B1800' },
  4096: { hex: '#FFFFFF', light: '#FFFFFF', dark: '#64748B', text: '#0F172A' },
};

export function get2048Style(val) {
  return CUBE_2048_PALETTE[val] || CUBE_2048_PALETTE[4096];
}

export function get2048TargetForLevel(level) {
  const lvl = Math.max(1, level);
  if (lvl === 1) return { targetTile: 32, targetScore: 150 };
  if (lvl === 2) return { targetTile: 64, targetScore: 380 };
  if (lvl <= 4) return { targetTile: 128, targetScore: 900 };
  if (lvl <= 10) return { targetTile: 256, targetScore: 1800 };
  if (lvl <= 25) return { targetTile: 512, targetScore: 3600 };
  if (lvl <= 60) return { targetTile: 1024, targetScore: 7200 };
  return { targetTile: 2048, targetScore: 12000 + Math.min(20000, (lvl - 61) * 180) };
}

function createEmptyBoard() {
  return Array.from({ length: GRID_2048 }, () => Array(GRID_2048).fill(null));
}

export function spawn2048Tile(board, forceTwo = false) {
  const empty = [];
  for (let r = 0; r < GRID_2048; r++) {
    for (let c = 0; c < GRID_2048; c++) {
      if (!board[r][c]) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return null;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const val = forceTwo || Math.random() < 0.88 ? 2 : 4;
  board[r][c] = { val, spawnScale: 0.2, popScale: 1 };
  return { r, c, val };
}

export function generate2048Level(level) {
  const { targetTile, targetScore } = get2048TargetForLevel(level);
  const board = createEmptyBoard();
  spawn2048Tile(board, true);
  spawn2048Tile(board, level !== 1);
  if (level >= 3) {
    // Seed a helpful mid-tier starter cube on higher challenges
    const empty = [];
    for (let r = 0; r < GRID_2048; r++) {
      for (let c = 0; c < GRID_2048; c++) {
        if (!board[r][c]) empty.push([r, c]);
      }
    }
    if (empty.length > 0 && level >= 15) {
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      board[r][c] = { val: 8, spawnScale: 1, popScale: 1 };
    }
  }
  return {
    board,
    targetTile,
    targetScore,
  };
}

export function slideBoard2048(board, dir) {
  const next = createEmptyBoard();
  let moved = false;
  let scoreGained = 0;
  let maxMergedVal = 0;
  const animations = [];
  const mergedCells = [];

  const getCoord = (lineIdx, posIdx) => {
    if (dir === 'left') return [lineIdx, posIdx];
    if (dir === 'right') return [lineIdx, GRID_2048 - 1 - posIdx];
    if (dir === 'up') return [posIdx, lineIdx];
    return [GRID_2048 - 1 - posIdx, lineIdx];
  };

  for (let line = 0; line < GRID_2048; line++) {
    const items = [];
    for (let pos = 0; pos < GRID_2048; pos++) {
      const [r, c] = getCoord(line, pos);
      const cell = board[r][c];
      if (cell) {
        items.push({ r, c, pos, val: cell.val });
      }
    }

    let writePos = 0;
    let i = 0;
    while (i < items.length) {
      const cur = items[i];
      const nxt = i + 1 < items.length ? items[i + 1] : null;
      const [toR, toC] = getCoord(line, writePos);

      if (nxt && nxt.val === cur.val) {
        const mergedVal = cur.val * 2;
        scoreGained += mergedVal;
        if (mergedVal > maxMergedVal) maxMergedVal = mergedVal;

        next[toR][toC] = { val: mergedVal, spawnScale: 1, popScale: 1.28 };
        mergedCells.push({ r: toR, c: toC, val: mergedVal });
        animations.push({ fromR: cur.r, fromC: cur.c, toR, toC, val: cur.val });
        animations.push({ fromR: nxt.r, fromC: nxt.c, toR, toC, val: nxt.val });
        moved = true;
        i += 2;
      } else {
        next[toR][toC] = { val: cur.val, spawnScale: 1, popScale: 1 };
        animations.push({ fromR: cur.r, fromC: cur.c, toR, toC, val: cur.val });
        if (cur.r !== toR || cur.c !== toC) {
          moved = true;
        }
        i += 1;
      }
      writePos += 1;
    }
  }

  return {
    moved,
    newBoard: next,
    scoreGained,
    maxMergedVal,
    animations,
    mergedCells,
  };
}

export function getMaxTile2048(board) {
  let best = 0;
  for (let r = 0; r < GRID_2048; r++) {
    for (let c = 0; c < GRID_2048; c++) {
      if (board[r][c] && board[r][c].val > best) {
        best = board[r][c].val;
      }
    }
  }
  return best;
}

export function has2048Moves(board) {
  for (let r = 0; r < GRID_2048; r++) {
    for (let c = 0; c < GRID_2048; c++) {
      const cell = board[r][c];
      if (!cell) return true;
      if (r + 1 < GRID_2048 && board[r + 1][c] && board[r + 1][c].val === cell.val) return true;
      if (c + 1 < GRID_2048 && board[r][c + 1] && board[r][c + 1].val === cell.val) return true;
    }
  }
  return false;
}

export function shuffle2048Board(board) {
  const vals = [];
  for (let r = 0; r < GRID_2048; r++) {
    for (let c = 0; c < GRID_2048; c++) {
      if (board[r][c]) vals.push(board[r][c].val);
    }
  }
  // Keep highest values while clearing lowest 2s if board is full so a merge opens up
  vals.sort((a, b) => b - a);
  if (vals.length >= 16) {
    vals.pop();
    vals.pop();
  }
  const coords = [];
  for (let r = 0; r < GRID_2048; r++) {
    for (let c = 0; c < GRID_2048; c++) coords.push([r, c]);
  }
  for (let i = coords.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = coords[i];
    coords[i] = coords[j];
    coords[j] = tmp;
  }
  const next = createEmptyBoard();
  for (let i = 0; i < vals.length; i++) {
    const [r, c] = coords[i];
    next[r][c] = { val: vals[i], spawnScale: 0.4, popScale: 1 };
  }
  return next;
}

export function findBest2048Hint(board) {
  const dirs = ['left', 'down', 'right', 'up'];
  let bestDir = null;
  let bestScore = -1e9;

  for (const dir of dirs) {
    const res = slideBoard2048(board, dir);
    if (!res.moved) continue;
    let emptyCount = 0;
    for (let r = 0; r < GRID_2048; r++) {
      for (let c = 0; c < GRID_2048; c++) {
        if (!res.newBoard[r][c]) emptyCount++;
      }
    }
    const cornerBonus =
      (res.newBoard[0][0]?.val || 0) +
      (res.newBoard[3][0]?.val || 0) * 1.2;
    const score = res.scoreGained * 4 + emptyCount * 35 + cornerBonus * 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestDir = dir;
    }
  }
  return bestDir;
}

export function findMergeablePairs2048(board) {
  const pairs = [];
  if (!board) return pairs;

  // Horizontal unobstructed matching pairs
  for (let r = 0; r < GRID_2048; r++) {
    let prevC = -1;
    for (let c = 0; c < GRID_2048; c++) {
      if (!board[r][c]) continue;
      if (prevC >= 0 && board[r][prevC].val === board[r][c].val) {
        pairs.push({
          r1: r,
          c1: prevC,
          r2: r,
          c2: c,
          val: board[r][c].val,
          dir: 'h',
          adjacent: c - prevC === 1,
        });
        prevC = -1;
      } else {
        prevC = c;
      }
    }
  }

  // Vertical unobstructed matching pairs
  for (let c = 0; c < GRID_2048; c++) {
    let prevR = -1;
    for (let r = 0; r < GRID_2048; r++) {
      if (!board[r][c]) continue;
      if (prevR >= 0 && board[prevR][c].val === board[r][c].val) {
        pairs.push({
          r1: prevR,
          c1: c,
          r2: r,
          c2: c,
          val: board[r][c].val,
          dir: 'v',
          adjacent: r - prevR === 1,
        });
        prevR = -1;
      } else {
        prevR = r;
      }
    }
  }

  return pairs;
}

