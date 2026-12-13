import { mulberry32 } from './solver.js';

export const CANDY_SIZE = 8;
export const CANDY_COLORS_COUNT = 6;

export const CANDY_CALLOUTS = ['Sweet!', 'Tasty!', 'Delicious!', 'Divine!', 'Sugar Crush!'];

function makeCell(color, special = 'none', jelly = 0) {
  return {
    id: Math.random().toString(36).slice(2, 9),
    color,
    special, // 'none' | 'striped_h' | 'striped_v' | 'wrapped' | 'color_bomb'
    jelly,   // 0 | 1 | 2
    fallFromRow: null,
  };
}

export function cloneCandyBoard(board) {
  return board.map((row) => row.map((c) => (c ? { ...c } : null)));
}

export function generateCandyLevel(level) {
  const lvl = Math.max(1, Math.min(500, level));
  const rng = mulberry32(5 * 100000 + lvl);
  const numColors = lvl === 1 ? 4 : lvl <= 3 ? 5 : 6;

  // Build initial match-free 8x8 grid
  const board = Array.from({ length: CANDY_SIZE }, () => new Array(CANDY_SIZE).fill(null));

  for (let r = 0; r < CANDY_SIZE; r++) {
    for (let c = 0; c < CANDY_SIZE; c++) {
      const forbidden = new Set();
      if (c >= 2 && board[r][c - 1] && board[r][c - 2] && board[r][c - 1].color === board[r][c - 2].color) {
        forbidden.add(board[r][c - 1].color);
      }
      if (r >= 2 && board[r - 1][c] && board[r - 2][c] && board[r - 1][c].color === board[r - 2][c].color) {
        forbidden.add(board[r - 1][c].color);
      }
      const choices = [];
      for (let k = 0; k < numColors; k++) {
        if (!forbidden.has(k)) choices.push(k);
      }
      const color = choices[Math.floor(rng() * choices.length)];
      board[r][c] = makeCell(color, 'none', 0);
    }
  }

  // Place symmetric jelly / frost tiles starting from level 2 (Medium)
  let totalJelly = 0;
  if (lvl >= 2) {
    const jellyPairs = lvl === 2 ? 2 : Math.min(16, 2 + Math.floor(lvl / 3));
    const doubleLayer = lvl >= 18 ? 2 : 1;
    for (let p = 0; p < jellyPairs; p++) {
      const r = 1 + Math.floor(rng() * (CANDY_SIZE - 2));
      const c = Math.floor(rng() * (CANDY_SIZE / 2));
      const mc = CANDY_SIZE - 1 - c;
      if (board[r][c].jelly === 0) {
        board[r][c].jelly = p % 3 === 0 ? doubleLayer : 1;
        totalJelly += board[r][c].jelly;
      }
      if (board[r][mc].jelly === 0) {
        board[r][mc].jelly = board[r][c].jelly;
        totalJelly += board[r][mc].jelly;
      }
    }
  }

  // Ensure at least one valid move exists
  if (!findCandyHint(board)) {
    shuffleCandyBoard(board, numColors, rng);
  }

  // Balanced objectives: L1 Easy, L2 Medium, L3 Hard
  const moves = lvl === 1 ? 22 : Math.max(16, Math.min(30, 19 + Math.floor(lvl / 20)));
  const targetScore =
    lvl === 1 ? 550 : lvl === 2 ? 900 : lvl === 3 ? 1300 : 1100 + Math.min(4500, lvl * 45);

  const colorA = Math.floor(rng() * numColors);
  const colorB = (colorA + 1 + Math.floor(rng() * (numColors - 1))) % numColors;
  const collectTargetA = lvl === 1 ? 8 : 10 + Math.min(20, Math.floor(lvl / 8));
  const collectGoals = [{ color: colorA, target: collectTargetA, current: 0 }];
  if (lvl >= 3) {
    collectGoals.push({
      color: colorB,
      target: lvl === 3 ? 8 : 9 + Math.min(18, Math.floor(lvl / 10)),
      current: 0,
    });
  }

  return {
    board,
    numColors,
    movesLeft: moves,
    maxMoves: moves,
    score: 0,
    targetScore,
    collectGoals,
    jellyLeft: countRemainingJelly(board),
    totalJelly,
  };
}

export function countRemainingJelly(board) {
  let count = 0;
  for (let r = 0; r < CANDY_SIZE; r++) {
    for (let c = 0; c < CANDY_SIZE; c++) {
      if (board[r][c] && board[r][c].jelly > 0) count++;
    }
  }
  return count;
}

export function findMatchGroups(board) {
  const hRuns = [];
  const vRuns = [];

  // Horizontal runs
  for (let r = 0; r < CANDY_SIZE; r++) {
    let c = 0;
    while (c < CANDY_SIZE) {
      const cell = board[r][c];
      if (!cell || cell.color < 0) {
        c++;
        continue;
      }
      let end = c + 1;
      while (end < CANDY_SIZE && board[r][end] && board[r][end].color === cell.color) {
        end++;
      }
      if (end - c >= 3) {
        const coords = [];
        for (let k = c; k < end; k++) coords.push([r, k]);
        hRuns.push({ color: cell.color, coords, dir: 'h' });
      }
      c = end;
    }
  }

  // Vertical runs
  for (let c = 0; c < CANDY_SIZE; c++) {
    let r = 0;
    while (r < CANDY_SIZE) {
      const cell = board[r][c];
      if (!cell || cell.color < 0) {
        r++;
        continue;
      }
      let end = r + 1;
      while (end < CANDY_SIZE && board[end][c] && board[end][c].color === cell.color) {
        end++;
      }
      if (end - r >= 3) {
        const coords = [];
        for (let k = r; k < end; k++) coords.push([k, c]);
        vRuns.push({ color: cell.color, coords, dir: 'v' });
      }
      r = end;
    }
  }

  const allRuns = hRuns.concat(vRuns);
  if (allRuns.length === 0) return [];

  // Merge intersecting runs of the same color into groups
  const used = new Array(allRuns.length).fill(false);
  const groups = [];

  for (let i = 0; i < allRuns.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const color = allRuns[i].color;
    const queue = [allRuns[i]];
    const cellMap = new Map();
    let hasH = allRuns[i].dir === 'h';
    let hasV = allRuns[i].dir === 'v';
    let maxRunLen = allRuns[i].coords.length;

    for (const pt of allRuns[i].coords) {
      cellMap.set(`${pt[0]},${pt[1]}`, pt);
    }

    while (queue.length > 0) {
      queue.shift();
      for (let j = 0; j < allRuns.length; j++) {
        if (used[j] || allRuns[j].color !== color) continue;
        const intersects = allRuns[j].coords.some((pt) => cellMap.has(`${pt[0]},${pt[1]}`));
        if (intersects) {
          used[j] = true;
          queue.push(allRuns[j]);
          if (allRuns[j].dir === 'h') hasH = true;
          if (allRuns[j].dir === 'v') hasV = true;
          maxRunLen = Math.max(maxRunLen, allRuns[j].coords.length);
          for (const pt of allRuns[j].coords) {
            cellMap.set(`${pt[0]},${pt[1]}`, pt);
          }
        }
      }
    }

    let spawnSpecial = 'none';
    if (maxRunLen >= 5) {
      spawnSpecial = 'color_bomb';
    } else if (hasH && hasV) {
      spawnSpecial = 'wrapped';
    } else if (maxRunLen === 4) {
      spawnSpecial = hasH ? 'striped_v' : 'striped_h';
    }

    groups.push({
      color,
      coords: Array.from(cellMap.values()),
      spawnSpecial,
    });
  }

  return groups;
}

export function resolveCandyStep(board, swappedCoords = null) {
  const groups = findMatchGroups(board);
  if (groups.length === 0) return null;

  const toClear = new Map(); // key "r,c" -> [r,c]
  const spawns = []; // { r, c, color, special }
  const specialTriggers = [];

  for (const g of groups) {
    let spawnCell = null;
    if (g.spawnSpecial !== 'none') {
      if (swappedCoords) {
        for (const sc of swappedCoords) {
          if (g.coords.some(([r, c]) => r === sc[0] && c === sc[1])) {
            spawnCell = sc;
            break;
          }
        }
      }
      if (!spawnCell) {
        spawnCell = g.coords[Math.floor(g.coords.length / 2)];
      }
      spawns.push({
        r: spawnCell[0],
        c: spawnCell[1],
        color: g.spawnSpecial === 'color_bomb' ? -1 : g.color,
        special: g.spawnSpecial,
      });
    }

    for (const [r, c] of g.coords) {
      toClear.set(`${r},${c}`, [r, c]);
    }
  }

  const triggered = new Set();
  const queue = Array.from(toClear.values());

  while (queue.length > 0) {
    const [r, c] = queue.shift();
    const key = `${r},${c}`;
    const cell = board[r][c];
    if (!cell || cell.special === 'none' || triggered.has(key)) continue;

    // Don't prematurely detonate a cell that's just being upgraded unless it already had a special
    triggered.add(key);
    specialTriggers.push({ r, c, special: cell.special, color: cell.color });

    if (cell.special === 'striped_h') {
      for (let cc = 0; cc < CANDY_SIZE; cc++) {
        const k = `${r},${cc}`;
        if (!toClear.has(k)) {
          toClear.set(k, [r, cc]);
          queue.push([r, cc]);
        }
      }
    } else if (cell.special === 'striped_v') {
      for (let rr = 0; rr < CANDY_SIZE; rr++) {
        const k = `${rr},${c}`;
        if (!toClear.has(k)) {
          toClear.set(k, [rr, c]);
          queue.push([rr, c]);
        }
      }
    } else if (cell.special === 'wrapped') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < CANDY_SIZE && nc >= 0 && nc < CANDY_SIZE) {
            const k = `${nr},${nc}`;
            if (!toClear.has(k)) {
              toClear.set(k, [nr, nc]);
              queue.push([nr, nc]);
            }
          }
        }
      }
    } else if (cell.special === 'color_bomb') {
      const counts = new Array(CANDY_COLORS_COUNT).fill(0);
      for (let rr = 0; rr < CANDY_SIZE; rr++) {
        for (let cc = 0; cc < CANDY_SIZE; cc++) {
          const cVal = board[rr][cc]?.color;
          if (cVal !== undefined && cVal >= 0 && cVal < CANDY_COLORS_COUNT) counts[cVal]++;
        }
      }
      let targetColor = 0;
      for (let ci = 1; ci < CANDY_COLORS_COUNT; ci++) {
        if (counts[ci] > counts[targetColor]) targetColor = ci;
      }
      for (let rr = 0; rr < CANDY_SIZE; rr++) {
        for (let cc = 0; cc < CANDY_SIZE; cc++) {
          if (board[rr][cc] && board[rr][cc].color === targetColor) {
            const k = `${rr},${cc}`;
            if (!toClear.has(k)) {
              toClear.set(k, [rr, cc]);
              queue.push([rr, cc]);
            }
          }
        }
      }
    }
  }

  return {
    clearedCells: Array.from(toClear.values()),
    spawns,
    specialTriggers,
  };
}

export function resolveSpecialComboSwap(board, r1, c1, r2, c2) {
  const a = board[r1][c1];
  const b = board[r2][c2];
  if (!a || !b) return null;

  const isBombA = a.special === 'color_bomb';
  const isBombB = b.special === 'color_bomb';
  const isSpecA = a.special !== 'none';
  const isSpecB = b.special !== 'none';

  const toClear = new Map();
  const addCell = (r, c) => {
    if (r >= 0 && r < CANDY_SIZE && c >= 0 && c < CANDY_SIZE) {
      toClear.set(`${r},${c}`, [r, c]);
    }
  };

  if (isBombA && isBombB) {
    // Color Bomb + Color Bomb: clear ENTIRE board!
    for (let r = 0; r < CANDY_SIZE; r++) {
      for (let c = 0; c < CANDY_SIZE; c++) addCell(r, c);
    }
    return {
      clearedCells: Array.from(toClear.values()),
      spawns: [],
      specialTriggers: [{ r: r2, c: c2, special: 'color_bomb', color: -1 }],
      beams: [],
    };
  }

  if (isBombA || isBombB) {
    const bombPos = isBombA ? [r1, c1] : [r2, c2];
    const partner = isBombA ? b : a;
    const partnerColor = partner.color;
    addCell(bombPos[0], bombPos[1]);
    const beams = [];

    for (let r = 0; r < CANDY_SIZE; r++) {
      for (let c = 0; c < CANDY_SIZE; c++) {
        const cell = board[r][c];
        if (cell && cell.color === partnerColor) {
          if (partner.special === 'striped_h' || partner.special === 'striped_v') {
            cell.special = (r + c) % 2 === 0 ? 'striped_h' : 'striped_v';
          } else if (partner.special === 'wrapped') {
            cell.special = 'wrapped';
          }
          addCell(r, c);
          beams.push({ fromR: bombPos[0], fromC: bombPos[1], toR: r, toC: c, color: partnerColor });
        }
      }
    }

    // Chain any newly promoted specials
    const queue = Array.from(toClear.values());
    const triggered = new Set();
    while (queue.length > 0) {
      const [rr, cc] = queue.shift();
      const k = `${rr},${cc}`;
      const cell = board[rr][cc];
      if (!cell || cell.special === 'none' || cell.special === 'color_bomb' || triggered.has(k)) continue;
      triggered.add(k);
      if (cell.special === 'striped_h') {
        for (let k2 = 0; k2 < CANDY_SIZE; k2++) {
          if (!toClear.has(`${rr},${k2}`)) {
            addCell(rr, k2);
            queue.push([rr, k2]);
          }
        }
      } else if (cell.special === 'striped_v') {
        for (let k2 = 0; k2 < CANDY_SIZE; k2++) {
          if (!toClear.has(`${k2},${cc}`)) {
            addCell(k2, cc);
            queue.push([k2, cc]);
          }
        }
      } else if (cell.special === 'wrapped') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = rr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < CANDY_SIZE && nc >= 0 && nc < CANDY_SIZE && !toClear.has(`${nr},${nc}`)) {
              addCell(nr, nc);
              queue.push([nr, nc]);
            }
          }
        }
      }
    }

    return {
      clearedCells: Array.from(toClear.values()),
      spawns: [],
      specialTriggers: [{ r: bombPos[0], c: bombPos[1], special: 'color_bomb', color: partnerColor }],
      beams,
    };
  }

  if (isSpecA && isSpecB) {
    const isWrapA = a.special === 'wrapped';
    const isWrapB = b.special === 'wrapped';

    if (isWrapA && isWrapB) {
      // Wrapped + Wrapped: 5x5 super blast
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) addCell(r2 + dr, c2 + dc);
      }
    } else if (isWrapA || isWrapB) {
      // Striped + Wrapped: 3 rows + 3 columns!
      for (let d = -1; d <= 1; d++) {
        for (let k = 0; k < CANDY_SIZE; k++) {
          addCell(r2 + d, k);
          addCell(k, c2 + d);
        }
      }
    } else {
      // Striped + Striped: full row + full col!
      for (let k = 0; k < CANDY_SIZE; k++) {
        addCell(r2, k);
        addCell(k, c2);
      }
    }

    return {
      clearedCells: Array.from(toClear.values()),
      spawns: [],
      specialTriggers: [{ r: r2, c: c2, special: 'wrapped', color: b.color }],
      beams: [],
    };
  }

  return null;
}

export function applyCandyClearAndGravity(board, clearData, numColors, collectGoals) {
  let clearedCount = 0;
  let jellyCleared = 0;
  const spawnMap = new Map();
  for (const sp of clearData.spawns) {
    spawnMap.set(`${sp.r},${sp.c}`, sp);
  }

  const poppedVisuals = [];

  for (const [r, c] of clearData.clearedCells) {
    const cell = board[r][c];
    if (!cell) continue;
    clearedCount++;

    if (cell.color >= 0 && collectGoals) {
      for (const g of collectGoals) {
        if (g.color === cell.color && g.current < g.target) {
          g.current++;
        }
      }
    }

    poppedVisuals.push({ r, c, color: cell.color });

    const nextJelly = cell.jelly > 0 ? cell.jelly - 1 : 0;
    if (cell.jelly > 0) jellyCleared++;

    const sp = spawnMap.get(`${r},${c}`);
    if (sp) {
      board[r][c] = makeCell(sp.color, sp.special, nextJelly);
    } else {
      // Keep jelly metadata in a placeholder if jelly wasn't cleared? No, jelly belongs to the tile!
      board[r][c] = { empty: true, jelly: nextJelly };
    }
  }

  // Extract jelly layer map cleanly before gravity drops candies
  const jellyGrid = board.map((row) => row.map((c) => (c ? c.jelly : 0)));

  // Drop candies downward column by column
  for (let c = 0; c < CANDY_SIZE; c++) {
    let writeR = CANDY_SIZE - 1;
    for (let r = CANDY_SIZE - 1; r >= 0; r--) {
      const cell = board[r][c];
      if (cell && !cell.empty) {
        if (writeR !== r) {
          cell.fallFromRow = r;
          board[writeR][c] = cell;
        } else {
          cell.fallFromRow = null;
        }
        board[writeR][c].jelly = jellyGrid[writeR][c];
        writeR--;
      }
    }
    let spawnOffset = 1;
    while (writeR >= 0) {
      const nc = makeCell(Math.floor(Math.random() * numColors), 'none', jellyGrid[writeR][c]);
      nc.fallFromRow = -spawnOffset;
      board[writeR][c] = nc;
      spawnOffset++;
      writeR--;
    }
  }

  return { clearedCount, jellyCleared, poppedVisuals };
}

export function findCandyHint(board) {
  let best = null;
  let bestScore = -1;

  const tryPair = (r1, c1, r2, c2) => {
    const a = board[r1][c1];
    const b = board[r2][c2];
    if (!a || !b) return;
    if (a.special === 'color_bomb' || b.special === 'color_bomb' || (a.special !== 'none' && b.special !== 'none')) {
      if (1000 > bestScore) {
        bestScore = 1000;
        best = { r1, c1, r2, c2 };
      }
      return;
    }

    // Swap temporarily
    board[r1][c1] = b;
    board[r2][c2] = a;
    const groups = findMatchGroups(board);
    board[r1][c1] = a;
    board[r2][c2] = b;

    if (groups.length > 0) {
      let sc = 0;
      for (const g of groups) {
        sc += g.coords.length * 10 + (g.spawnSpecial !== 'none' ? 40 : 0);
      }
      if (sc > bestScore) {
        bestScore = sc;
        best = { r1, c1, r2, c2 };
      }
    }
  };

  for (let r = 0; r < CANDY_SIZE; r++) {
    for (let c = 0; c < CANDY_SIZE; c++) {
      if (c + 1 < CANDY_SIZE) tryPair(r, c, r, c + 1);
      if (r + 1 < CANDY_SIZE) tryPair(r, c, r + 1, c);
    }
  }

  return best;
}

export function shuffleCandyBoard(board, numColors, rng = Math.random) {
  for (let attempt = 0; attempt < 25; attempt++) {
    for (let r = 0; r < CANDY_SIZE; r++) {
      for (let c = 0; c < CANDY_SIZE; c++) {
        const cell = board[r][c];
        if (!cell || cell.special !== 'none') continue;
        const forbidden = new Set();
        if (c >= 2 && board[r][c - 1]?.color === board[r][c - 2]?.color) forbidden.add(board[r][c - 1].color);
        if (r >= 2 && board[r - 1][c]?.color === board[r - 2][c]?.color) forbidden.add(board[r - 1][c].color);
        const choices = [];
        for (let k = 0; k < numColors; k++) if (!forbidden.has(k)) choices.push(k);
        cell.color = choices[Math.floor(rng() * choices.length)];
      }
    }
    if (findCandyHint(board)) return true;
  }
  return false;
}
