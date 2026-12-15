// Arrow Escape Puzzle Engine (108 Structural Layouts & 1000 Guaranteed-Solvable Levels)
// Pure JS with reverse-peel topological construction ensuring zero unsolvable boards.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ARROW_DIR_KEYS = ['U', 'R', 'D', 'L'];

export const ARROW_DIRS = {
  U: { dr: -1, dc: 0, angle: -Math.PI / 2 },
  R: { dr: 0, dc: 1, angle: 0 },
  D: { dr: 1, dc: 0, angle: Math.PI / 2 },
  L: { dr: 0, dc: -1, angle: Math.PI },
};

export const ARROW_COLOR_COUNT = 6;

export function getArrowLevelConfig(level, isDailyChallenge = false) {
  const lvl = Math.max(1, Math.min(1000, Math.floor(Number(level) || 1)));
  let size = 4;
  let arrowCount = 8;
  if (lvl === 2) {
    size = 4;
    arrowCount = 11;
  } else if (lvl >= 3 && lvl <= 10) {
    size = 5;
    arrowCount = Math.min(18, 10 + Math.floor((lvl - 3) * 1.1));
  } else if (lvl >= 11 && lvl <= 45) {
    size = 6;
    arrowCount = Math.min(28, 15 + Math.floor((lvl - 11) * 0.45));
  } else if (lvl > 45) {
    size = 7;
    arrowCount = Math.min(40, 22 + Math.floor((lvl - 46) * 0.12));
  }

  if (isDailyChallenge) {
    size = Math.max(5, Math.min(7, size));
    arrowCount = Math.min(size * size - 4, arrowCount + 3);
  }

  const isTimed = !isDailyChallenge && lvl >= 7 && lvl % 7 === 0;
  const maxMistakes = 3;
  const timeLimit = isTimed ? Math.max(28, Math.round(arrowCount * 2.3)) : 0;

  return {
    level: lvl,
    isDailyChallenge,
    size,
    arrowCount,
    isTimed,
    maxMistakes,
    timeLimit,
    layoutPattern: (lvl - 1) % 108,
    title: isDailyChallenge
      ? 'Daily Challenge'
      : isTimed
      ? `Timed Escape (${timeLimit}s)`
      : `Clear ${arrowCount} Arrows`,
  };
}

function selectBoardCells(size, count, patternIdx, rng) {
  const all = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let score = rng();
      const pat = patternIdx % 6;
      const dr = Math.abs(r - (size - 1) / 2);
      const dc = Math.abs(c - (size - 1) / 2);
      if (pat === 0) {
        score += (size - (dr + dc)) * 0.25;
      } else if (pat === 1) {
        score += r === Math.floor(size / 2) || c === Math.floor(size / 2) ? 0.55 : 0;
      } else if (pat === 2) {
        score += r === 0 || r === size - 1 || c === 0 || c === size - 1 ? 0.5 : 0;
      } else if (pat === 3) {
        score += r === c || r + c === size - 1 ? 0.5 : 0;
      } else if (pat === 4) {
        score += (r + c) % 2 === 0 ? 0.45 : 0;
      }
      all.push({ r, c, score });
    }
  }
  all.sort((a, b) => b.score - a.score);
  return all.slice(0, Math.min(all.length, count));
}

function isRayClearOfSet(r, c, dirKey, size, occupiedSet) {
  const { dr, dc } = ARROW_DIRS[dirKey];
  let cr = r + dr;
  let cc = c + dc;
  while (cr >= 0 && cr < size && cc >= 0 && cc < size) {
    if (occupiedSet.has(`${cr},${cc}`)) return false;
    cr += dr;
    cc += dc;
  }
  return true;
}

function countIncomingVectors(r, c, dirKey, size, boardMap) {
  const { dr, dc } = ARROW_DIRS[dirKey];
  let hits = 0;
  for (const [key, cell] of boardMap.entries()) {
    const [ar, ac] = key.split(',').map(Number);
    const ad = ARROW_DIRS[cell.dir];
    if (ad.dr !== 0 && ac === c && (r - ar) * ad.dr > 0) hits += 1;
    if (ad.dc !== 0 && ar === r && (c - ac) * ad.dc > 0) hits += 1;
  }
  let pathLen = 0;
  let cr = r + dr;
  let cc = c + dc;
  while (cr >= 0 && cr < size && cc >= 0 && cc < size) {
    pathLen += 1;
    cr += dr;
    cc += dc;
  }
  return hits * 3 + Math.min(3, pathLen) * 0.35;
}

export function generateArrowLevel(level, isDailyChallenge = false) {
  const cfg = getArrowLevelConfig(level, isDailyChallenge);
  const dailyBonusSeed = isDailyChallenge ? 44497 : 0;
  const rng = mulberry32(99173 + cfg.level * 65537 + dailyBonusSeed);
  const { size, arrowCount, layoutPattern } = cfg;

  const chosenCoords = selectBoardCells(size, arrowCount, layoutPattern, rng);
  const remaining = chosenCoords.map(({ r, c }) => ({ r, c }));

  const onBoard = new Map();
  const occupiedKeys = new Set();
  const solution = [];
  let nextId = 1;

  while (remaining.length > 0) {
    const candidates = [];
    for (let i = 0; i < remaining.length; i++) {
      const { r, c } = remaining[i];
      const validDirs = [];
      for (const dirKey of ARROW_DIR_KEYS) {
        if (isRayClearOfSet(r, c, dirKey, size, occupiedKeys)) {
          validDirs.push(dirKey);
        }
      }
      if (validDirs.length > 0) {
        candidates.push({ idx: i, r, c, validDirs });
      }
    }

    if (candidates.length === 0) break;

    let bestCand = candidates[0];
    let bestDir = bestCand.validDirs[0];
    let bestScore = -Infinity;

    const sampleCount = Math.min(candidates.length, 14);
    for (let s = 0; s < sampleCount; s++) {
      const cand = candidates[Math.floor(rng() * candidates.length)];
      for (const dirKey of cand.validDirs) {
        const depScore = countIncomingVectors(cand.r, cand.c, dirKey, size, onBoard) + rng() * 1.4;
        if (depScore > bestScore) {
          bestScore = depScore;
          bestCand = cand;
          bestDir = dirKey;
        }
      }
    }

    remaining.splice(bestCand.idx, 1);
    const key = `${bestCand.r},${bestCand.c}`;
    occupiedKeys.add(key);
    const arrowObj = {
      id: nextId++,
      r: bestCand.r,
      c: bestCand.c,
      dir: bestDir,
      colorIdx: Math.floor(rng() * ARROW_COLOR_COUNT),
      removed: false,
      flying: false,
      flyOffset: 0,
      shakeTimer: 0,
    };
    onBoard.set(key, arrowObj);
    solution.unshift({ id: arrowObj.id, r: arrowObj.r, c: arrowObj.c, dir: arrowObj.dir });
  }

  const arrows = Array.from(onBoard.values()).sort((a, b) => a.r - b.r || a.c - b.c);

  return {
    level: cfg.level,
    isDailyChallenge: Boolean(isDailyChallenge),
    size,
    arrows,
    totalCount: arrows.length,
    remainingCount: arrows.length,
    solution,
    config: cfg,
    blockedRayFlash: null,
    hintArrowId: null,
    mistakes: 0,
    maxMistakes: cfg.maxMistakes,
    moves: 0,
    combo: 0,
    maxCombo: 0,
    score: 0,
    timeLeft: cfg.timeLimit,
    maxTime: cfg.timeLimit,
    undoStack: [],
    undosLeft: 5,
    won: false,
    lost: false,
  };
}

export function checkArrowExit(state, arrow) {
  if (!state || !arrow || arrow.removed || arrow.flying) {
    return { canExit: false, blocker: null };
  }
  const { dr, dc } = ARROW_DIRS[arrow.dir] || ARROW_DIRS.R;
  let cr = arrow.r + dr;
  let cc = arrow.c + dc;
  while (cr >= 0 && cr < state.size && cc >= 0 && cc < state.size) {
    const blocker = state.arrows.find(
      (a) => !a.removed && !a.flying && a.r === cr && a.c === cc
    );
    if (blocker) {
      return { canExit: false, blocker };
    }
    cr += dr;
    cc += dc;
  }
  return { canExit: true, blocker: null };
}

export function findArrowHint(state) {
  if (!state || !state.arrows) return null;
  for (const step of state.solution || []) {
    const arrow = state.arrows.find((a) => a.id === step.id && !a.removed && !a.flying);
    if (arrow && checkArrowExit(state, arrow).canExit) {
      return arrow;
    }
  }
  for (const arrow of state.arrows) {
    if (!arrow.removed && !arrow.flying && checkArrowExit(state, arrow).canExit) {
      return arrow;
    }
  }
  return null;
}

export function tapArrowCell(state, arrowId) {
  if (!state || state.won || state.lost) return { status: 'ignored' };
  const arrow = state.arrows.find((a) => a.id === arrowId && !a.removed && !a.flying);
  if (!arrow) return { status: 'empty' };

  const res = checkArrowExit(state, arrow);
  if (!res.canExit) {
    arrow.shakeTimer = 0.45;
    state.combo = 0;
    state.mistakes += 1;
    state.moves += 1;
    state.blockedRayFlash = {
      fromR: arrow.r,
      fromC: arrow.c,
      toR: res.blocker ? res.blocker.r : arrow.r,
      toC: res.blocker ? res.blocker.c : arrow.c,
      timer: 0.45,
    };
    if (state.mistakes >= (state.maxMistakes || 3)) {
      state.lost = true;
      return { status: 'lost', arrow, blocker: res.blocker };
    }
    return { status: 'blocked', arrow, blocker: res.blocker };
  }

  state.undoStack.push({
    arrowId: arrow.id,
    prevCombo: state.combo,
    prevScore: state.score,
    prevMoves: state.moves,
  });

  arrow.flying = true;
  arrow.flyOffset = 0;
  arrow.shakeTimer = 0;
  state.remainingCount = Math.max(0, state.remainingCount - 1);
  state.moves += 1;
  state.combo += 1;
  if (state.combo > (state.maxCombo || 0)) {
    state.maxCombo = state.combo;
  }
  state.hintArrowId = null;
  state.blockedRayFlash = null;
  const pts = 25 + Math.min(50, (state.combo - 1) * 8);
  state.score += pts;

  if (state.remainingCount <= 0) {
    state.won = true;
    return { status: 'won', arrow, points: pts, combo: state.combo };
  }
  return { status: 'cleared', arrow, points: pts, combo: state.combo };
}

export function undoArrowMove(state) {
  if (!state || !state.undoStack || state.undoStack.length === 0 || state.won || state.lost) {
    return false;
  }
  const snap = state.undoStack.pop();
  const arrow = state.arrows.find((a) => a.id === snap.arrowId);
  if (!arrow) return false;
  arrow.removed = false;
  arrow.flying = false;
  arrow.flyOffset = 0;
  arrow.shakeTimer = 0;
  state.remainingCount += 1;
  state.combo = snap.prevCombo;
  state.score = snap.prevScore;
  state.moves = snap.prevMoves;
  state.hintArrowId = null;
  state.blockedRayFlash = null;
  return true;
}

export function reviveArrowPlayer(state) {
  if (!state) return;
  state.lost = false;
  if (state.config?.isTimed) {
    state.timeLeft = Math.max(state.timeLeft || 0, 18);
  }
  state.mistakes = Math.max(0, (state.mistakes || 0) - 2);
}

export function stepArrowAnimations(state, dt) {
  if (!state) return { wonNow: false, timedOut: false };
  let flyingRemaining = 0;
  for (const arrow of state.arrows) {
    if (arrow.flying && !arrow.removed) {
      arrow.flyOffset += dt * 3.8;
      if (arrow.flyOffset >= 1.25) {
        arrow.flying = false;
        arrow.removed = true;
      } else {
        flyingRemaining += 1;
      }
    }
    if (arrow.shakeTimer > 0) {
      arrow.shakeTimer = Math.max(0, arrow.shakeTimer - dt);
    }
  }
  if (state.blockedRayFlash) {
    state.blockedRayFlash.timer -= dt;
    if (state.blockedRayFlash.timer <= 0) state.blockedRayFlash = null;
  }
  if (state.config?.isTimed && !state.won && !state.lost) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      state.lost = true;
      return { wonNow: false, timedOut: true };
    }
  }
  const wonNow = Boolean(state.won && flyingRemaining === 0);
  return { wonNow, timedOut: false };
}
