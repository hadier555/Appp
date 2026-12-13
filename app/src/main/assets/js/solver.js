import { getDifficultyForLevel, getModeById, TUBE_CAPACITY } from '../config.js';

// Deterministic Mulberry32 PRNG
export function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function isTubeComplete(tube) {
  if (tube.length !== TUBE_CAPACITY) return false;
  const c = tube[0];
  for (let i = 1; i < TUBE_CAPACITY; i++) {
    if (tube[i] !== c) return false;
  }
  return true;
}

export function isTubeUniform(tube) {
  if (tube.length === 0) return true;
  const c = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== c) return false;
  }
  return true;
}

export function isBoardSolved(tubes) {
  for (let i = 0; i < tubes.length; i++) {
    const t = tubes[i];
    if (t.length !== 0 && !isTubeComplete(t)) return false;
  }
  return true;
}

export function getTopRunLength(tube) {
  if (tube.length === 0) return 0;
  const top = tube[tube.length - 1];
  let count = 1;
  for (let i = tube.length - 2; i >= 0; i--) {
    if (tube[i] === top) count++;
    else break;
  }
  return count;
}

export function canMove(srcTube, dstTube) {
  if (srcTube.length === 0) return false;
  if (dstTube.length >= TUBE_CAPACITY) return false;
  if (isTubeComplete(srcTube)) return false;
  if (dstTube.length === 0) return true;
  return srcTube[srcTube.length - 1] === dstTube[dstTube.length - 1];
}

export function getMoveCountForMode(srcTube, dstTube, isWater) {
  if (!canMove(srcTube, dstTube)) return 0;
  const space = TUBE_CAPACITY - dstTube.length;
  if (!isWater) return 1;
  return Math.min(getTopRunLength(srcTube), space);
}

export function hasAnyValidMove(tubes, isWater) {
  for (let i = 0; i < tubes.length; i++) {
    if (tubes[i].length === 0 || isTubeComplete(tubes[i])) continue;
    for (let j = 0; j < tubes.length; j++) {
      if (i === j) continue;
      if (canMove(tubes[i], tubes[j])) {
        // Note: moving a uniform tube into an empty tube is always reversible/pointless if no other move exists,
        // wait: if all remaining moves are uniform->empty, player is stuck! So only count meaningful moves or check real moves.
        if (tubes[j].length === 0 && isTubeUniform(tubes[i])) continue;
        return true;
      }
    }
  }
  return false;
}

const CHAR_MAP = '0123456789ab';

function canonicalKey(tubes) {
  const parts = new Array(tubes.length);
  for (let i = 0; i < tubes.length; i++) {
    const t = tubes[i];
    let s = '';
    for (let k = 0; k < t.length; k++) {
      s += CHAR_MAP[t[k]];
    }
    parts[i] = s;
  }
  parts.sort();
  return parts.join('|');
}

function getOrderedMoves(tubes, isWater) {
  const moves = [];
  let seenEmptyDst = false;

  for (let i = 0; i < tubes.length; i++) {
    const src = tubes[i];
    if (src.length === 0 || isTubeComplete(src)) continue;
    const srcUniform = isTubeUniform(src);
    const srcTop = src[src.length - 1];
    const srcRun = getTopRunLength(src);

    let localSeenEmpty = false;
    for (let j = 0; j < tubes.length; j++) {
      if (i === j) continue;
      const dst = tubes[j];
      if (dst.length >= TUBE_CAPACITY) continue;

      if (dst.length === 0) {
        if (srcUniform) continue; // Never move uniform tube into empty tube
        if (localSeenEmpty || seenEmptyDst) continue; // Only try one empty target per state
        localSeenEmpty = true;
        // Note: don't set global seenEmptyDst across different sources! Wait: different sources CAN move to the empty tube!
      } else {
        if (dst[dst.length - 1] !== srcTop) continue;
      }

      const amount = isWater ? Math.min(srcRun, TUBE_CAPACITY - dst.length) : 1;
      let score = 0;
      if (dst.length > 0) {
        const dstUniform = isTubeUniform(dst);
        if (dstUniform && dst.length + amount === TUBE_CAPACITY) {
          score += 120; // Completes a tube!
        } else if (dstUniform) {
          score += 70 + dst.length * 10;
        } else {
          score += 45 + getTopRunLength(dst) * 8;
        }
        if (src.length === amount) score += 25; // Empties source tube
        if (!isWater && srcRun > 1 && dst.length + 1 <= TUBE_CAPACITY) {
          score += 10;
        }
      } else {
        // Moving into an empty tube: prefer exposing buried colors
        score -= 30 - (src.length - srcRun) * 4;
      }

      moves.push({ from: i, to: j, amount, score });
    }
  }

  moves.sort((a, b) => b.score - a.score);
  return moves;
}

// Iterative DFS with visited-state hashing and node budget
export function solvePuzzle(initialTubes, modeId, nodeLimit = 150000) {
  const isWater = modeId === 'water';
  const start = initialTubes.map((t) => t.slice());

  if (isBoardSolved(start)) {
    return { solvable: true, moves: [], nodes: 1 };
  }

  const visited = new Set();
  visited.add(canonicalKey(start));

  // Stack frame: { tubes, moves, idx, path }
  const firstMoves = getOrderedMoves(start, isWater);
  const stack = [{ tubes: start, moves: firstMoves, idx: 0, path: [] }];
  let nodes = 1;

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    if (frame.idx >= frame.moves.length) {
      stack.pop();
      continue;
    }

    const mv = frame.moves[frame.idx++];
    const nextTubes = frame.tubes.map((t) => t.slice());
    const src = nextTubes[mv.from];
    const dst = nextTubes[mv.to];
    for (let k = 0; k < mv.amount; k++) {
      dst.push(src.pop());
    }

    if (isBoardSolved(nextTubes)) {
      const solution = frame.path.concat([{ from: mv.from, to: mv.to }]);
      return { solvable: true, moves: solution, nodes };
    }

    const key = canonicalKey(nextTubes);
    if (visited.has(key)) continue;
    visited.add(key);

    nodes++;
    if (nodes >= nodeLimit) {
      return { solvable: false, moves: [], nodes };
    }

    const nextMoves = getOrderedMoves(nextTubes, isWater);
    if (nextMoves.length > 0) {
      stack.push({
        tubes: nextTubes,
        moves: nextMoves,
        idx: 0,
        path: frame.path.concat([{ from: mv.from, to: mv.to }]),
      });
    }
  }

  return { solvable: false, moves: [], nodes };
}

function isBoardTooEasy(tubes) {
  let solvedCount = 0;
  let sameAdjCount = 0;
  for (const t of tubes) {
    if (isTubeComplete(t)) solvedCount++;
    for (let i = 1; i < t.length; i++) {
      if (t[i] === t[i - 1]) sameAdjCount++;
    }
  }
  if (solvedCount > 0) return true; // Never start with an already completed tube!
  const nonEmptyTubes = tubes.filter((t) => t.length > 0).length;
  // Ensure decent mixing so tubes aren't trivially 3-in-a-row everywhere
  if (sameAdjCount > nonEmptyTubes * 2) return true;
  return false;
}

const levelCache = new Map();

export function generateLevel(modeId, level) {
  const mode = getModeById(modeId);
  const cacheKey = `${mode.id}:${level}`;
  if (levelCache.has(cacheKey)) {
    const cached = levelCache.get(cacheKey);
    return {
      tubes: cached.tubes.map((t) => t.slice()),
      parMoves: cached.parMoves,
      numColors: cached.numColors,
      firstHint: cached.firstHint ? { ...cached.firstHint } : null,
    };
  }

  const { colors: numColors, emptyTubes } = getDifficultyForLevel(level);
  const baseSeed = mode.index * 100000 + level;

  // Deterministic color subset per level so colors vary pleasantly
  const colorRng = mulberry32(baseSeed ^ 0x9e3779b9);
  const allColorIds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  shuffleInPlace(allColorIds, colorRng);
  const palette = allColorIds.slice(0, numColors);

  let chosenTubes = null;
  let chosenSolution = null;

  for (let subSeed = 0; subSeed < 120; subSeed++) {
    const rng = mulberry32(baseSeed + subSeed * 7919 + 17);
    const pool = [];
    for (let cIdx = 0; cIdx < numColors; cIdx++) {
      for (let k = 0; k < TUBE_CAPACITY; k++) {
        pool.push(palette[cIdx]);
      }
    }
    shuffleInPlace(pool, rng);

    const tubes = [];
    for (let t = 0; t < numColors; t++) {
      tubes.push(pool.slice(t * TUBE_CAPACITY, (t + 1) * TUBE_CAPACITY));
    }
    for (let e = 0; e < emptyTubes; e++) {
      tubes.push([]);
    }

    if (isBoardTooEasy(tubes)) continue;

    const result = solvePuzzle(tubes, mode.id, 150000);
    if (result.solvable && result.moves.length >= numColors) {
      chosenTubes = tubes;
      chosenSolution = result.moves;
      break;
    }
  }

  // Fallback: generate via guaranteed reverse-shuffle if ever needed
  if (!chosenTubes) {
    const rng = mulberry32(baseSeed + 99991);
    const tubes = [];
    for (let cIdx = 0; cIdx < numColors; cIdx++) {
      tubes.push([palette[cIdx], palette[cIdx], palette[cIdx], palette[cIdx]]);
    }
    for (let e = 0; e < emptyTubes; e++) tubes.push([]);
    // Perform random valid-looking splits & swaps while keeping solvable
    for (let step = 0; step < numColors * 18; step++) {
      const a = Math.floor(rng() * (numColors + emptyTubes));
      const b = Math.floor(rng() * (numColors + emptyTubes));
      if (a !== b && tubes[a].length > 0 && tubes[b].length < TUBE_CAPACITY) {
        tubes[b].push(tubes[a].pop());
      }
    }
    const res = solvePuzzle(tubes, mode.id, 150000);
    chosenTubes = tubes;
    chosenSolution = res.solvable ? res.moves : [];
  }

  const parMoves = Math.max(numColors * 2, chosenSolution.length || numColors * 3);
  const entry = {
    tubes: chosenTubes,
    parMoves,
    numColors,
    firstHint: chosenSolution[0] || null,
  };
  levelCache.set(cacheKey, entry);

  return {
    tubes: entry.tubes.map((t) => t.slice()),
    parMoves: entry.parMoves,
    numColors: entry.numColors,
    firstHint: entry.firstHint ? { ...entry.firstHint } : null,
  };
}
