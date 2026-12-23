// Unified pure rules & AI engine for Barah Tani (12 Tani / 12 Beads) and Teen Tani (3 Tani).
// Faithfully ported from the downloaded Tani Masters board game suite.

export const TANI_NONE = 0;
export const TANI_P1 = 1; // Player 1 (Royal Cyan/Magenta)
export const TANI_P2 = 2; // Player 2 / AI (Golden Amber)

export function taniOpponent(p) {
  return p === TANI_P1 ? TANI_P2 : p === TANI_P2 ? TANI_P1 : TANI_NONE;
}

export function getTaniDifficultyForLevel(level) {
  const lv = Math.max(1, Number(level) || 1);
  if (lv <= 3) return 'easy';
  if (lv <= 10) return 'medium';
  return 'hard';
}

// =========================================================================
// BARAH TANI (12 Tani / Alquerque 5x5)
// =========================================================================
export const BARAH_SIZE = 5;
export const BARAH_TOTAL_NODES = 25;
export const BARAH_PIECES_PER_PLAYER = 12;
export const BARAH_CENTER_INDEX = 12;

export const BARAH_NEIGHBORS = Array.from({ length: BARAH_TOTAL_NODES }, (_, idx) => {
  const r = Math.floor(idx / BARAH_SIZE);
  const c = idx % BARAH_SIZE;
  const list = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= BARAH_SIZE || nc < 0 || nc >= BARAH_SIZE) continue;
      const isDiag = dr !== 0 && dc !== 0;
      if (isDiag && (r + c) % 2 !== 0) continue;
      list.push(nr * BARAH_SIZE + nc);
    }
  }
  return list;
});

export const BARAH_JUMPS = Array.from({ length: BARAH_TOTAL_NODES }, (_, idx) => {
  const r = Math.floor(idx / BARAH_SIZE);
  const c = idx % BARAH_SIZE;
  const list = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const isDiag = dr !== 0 && dc !== 0;
      if (isDiag && (r + c) % 2 !== 0) continue;
      const mr = r + dr;
      const mc = c + dc;
      const lr = r + 2 * dr;
      const lc = c + 2 * dc;
      if (lr >= 0 && lr < BARAH_SIZE && lc >= 0 && lc < BARAH_SIZE) {
        list.push({ mid: mr * BARAH_SIZE + mc, land: lr * BARAH_SIZE + lc });
      }
    }
  }
  return list;
});

export const BARAH_EDGES = (() => {
  const edges = [];
  for (let a = 0; a < BARAH_TOTAL_NODES; a++) {
    for (const b of BARAH_NEIGHBORS[a]) {
      if (a < b) edges.push([a, b]);
    }
  }
  return edges;
})();

function barahPosKey(board, turn, phase, chainIdx) {
  return `${board.join('')}|${turn}|${phase === 'placement' ? 'P' : 'M'}|${chainIdx ?? -1}`;
}

export function createBarahInitialState(options = {}) {
  const setupMode = options.setupMode === 'placement_first' ? 'placement_first' : 'pre_placed';
  const rules = {
    setupMode,
    multiJumpEnabled: options.multiJumpEnabled !== false,
    forcedCapture: options.forcedCapture !== false,
    noCaptureDrawPlies: options.noCaptureDrawPlies || 40,
  };
  const board = new Array(BARAH_TOTAL_NODES).fill(TANI_NONE);
  let phase = 'movement';
  let p1InHand = 0;
  let p2InHand = 0;
  if (setupMode === 'pre_placed') {
    for (let i = 0; i <= 11; i++) board[i] = TANI_P2;
    board[BARAH_CENTER_INDEX] = TANI_NONE;
    for (let i = 13; i <= 24; i++) board[i] = TANI_P1;
  } else {
    phase = 'placement';
    p1InHand = BARAH_PIECES_PER_PLAYER;
    p2InHand = BARAH_PIECES_PER_PLAYER;
  }
  const key = barahPosKey(board, TANI_P1, phase, null);
  return {
    board,
    currentPlayer: TANI_P1,
    phase,
    rules,
    p1InHand,
    p2InHand,
    p1CapturedCount: 0,
    p2CapturedCount: 0,
    totalMoves: 0,
    pliesSinceCaptureOrPlace: 0,
    chainPieceIndex: null,
    lastMove: null,
    outcome: 'ongoing', // 'ongoing' | 'p1_win' | 'p2_win' | 'draw'
    positionCounts: { [key]: 1 },
    statusNote: phase === 'placement' ? 'Place your beads on the board' : 'Select a bead to move',
  };
}

export function barahCapturesFrom(board, from, player) {
  if (from < 0 || from >= BARAH_TOTAL_NODES || board[from] !== player) return [];
  const opp = taniOpponent(player);
  const res = [];
  for (const j of BARAH_JUMPS[from]) {
    if (board[j.mid] === opp && board[j.land] === TANI_NONE) {
      res.push({ isPlacement: false, from, to: j.land, captured: j.mid });
    }
  }
  return res;
}

export function barahStepsFrom(board, from, player) {
  if (from < 0 || from >= BARAH_TOTAL_NODES || board[from] !== player) return [];
  const res = [];
  for (const to of BARAH_NEIGHBORS[from]) {
    if (board[to] === TANI_NONE) {
      res.push({ isPlacement: false, from, to, captured: -1 });
    }
  }
  return res;
}

export function barahLegalMoves(state) {
  if (!state || state.outcome !== 'ongoing') return [];
  if (state.phase === 'placement') {
    const out = [];
    for (let i = 0; i < BARAH_TOTAL_NODES; i++) {
      if (state.board[i] === TANI_NONE) {
        out.push({ isPlacement: true, from: -1, to: i, captured: -1 });
      }
    }
    return out;
  }
  if (state.chainPieceIndex !== null && state.chainPieceIndex !== undefined) {
    return barahCapturesFrom(state.board, state.chainPieceIndex, state.currentPlayer);
  }
  const allCaps = [];
  const allSteps = [];
  for (let i = 0; i < BARAH_TOTAL_NODES; i++) {
    if (state.board[i] === state.currentPlayer) {
      const caps = barahCapturesFrom(state.board, i, state.currentPlayer);
      for (let k = 0; k < caps.length; k++) allCaps.push(caps[k]);
      const stps = barahStepsFrom(state.board, i, state.currentPlayer);
      for (let k = 0; k < stps.length; k++) allSteps.push(stps[k]);
    }
  }
  if (state.rules.forcedCapture && allCaps.length > 0) return allCaps;
  return allCaps.concat(allSteps);
}

export function barahLegalMovesForPiece(state, from) {
  if (!state || state.phase !== 'movement' || state.outcome !== 'ongoing') return [];
  return barahLegalMoves(state).filter((m) => m.from === from);
}

export function barahCanEndChain(state) {
  return Boolean(state && state.phase === 'movement' && state.chainPieceIndex !== null && state.outcome === 'ongoing');
}

export function barahEndChainTurn(state) {
  if (!barahCanEndChain(state)) return state;
  const nextPlayer = taniOpponent(state.currentPlayer);
  const key = barahPosKey(state.board, nextPlayer, state.phase, null);
  const counts = { ...state.positionCounts };
  const seen = (counts[key] || 0) + 1;
  counts[key] = seen;
  const next = {
    ...state,
    currentPlayer: nextPlayer,
    chainPieceIndex: null,
    positionCounts: counts,
    statusNote: 'Turn switched',
  };
  return resolveBarahOutcome(next, seen >= 3);
}

function countPieces(board, player) {
  let n = 0;
  for (let i = 0; i < board.length; i++) if (board[i] === player) n++;
  return n;
}

function resolveBarahOutcome(state, repeated) {
  if (state.phase === 'placement') return state;
  const p1Count = countPieces(state.board, TANI_P1);
  const p2Count = countPieces(state.board, TANI_P2);
  if (p2Count === 0) {
    return { ...state, outcome: 'p1_win', statusNote: 'All rival beads captured!' };
  }
  if (p1Count === 0) {
    return { ...state, outcome: 'p2_win', statusNote: 'All your beads were captured!' };
  }
  if (state.chainPieceIndex === null && barahLegalMoves(state).length === 0) {
    return {
      ...state,
      outcome: state.currentPlayer === TANI_P1 ? 'p2_win' : 'p1_win',
      statusNote: state.currentPlayer === TANI_P1 ? 'No legal moves left!' : 'Opponent blocked!',
    };
  }
  if (repeated || state.pliesSinceCaptureOrPlace >= state.rules.noCaptureDrawPlies) {
    return {
      ...state,
      outcome: 'draw',
      statusNote: repeated ? 'Draw by repetition' : 'Draw by move limit',
    };
  }
  return state;
}

export function applyBarahMove(state, move) {
  const legal = barahLegalMoves(state);
  const match = legal.find(
    (m) =>
      m.isPlacement === move.isPlacement &&
      m.from === move.from &&
      m.to === move.to &&
      m.captured === move.captured
  );
  if (!match) return state;

  const newBoard = state.board.slice();
  let p1InHand = state.p1InHand;
  let p2InHand = state.p2InHand;
  let p1Cap = state.p1CapturedCount;
  let p2Cap = state.p2CapturedCount;
  let nextPhase = state.phase;
  let nextPlayer = taniOpponent(state.currentPlayer);
  let nextChain = null;
  let pliesSince = state.pliesSinceCaptureOrPlace + 1;
  let note = '';

  if (match.isPlacement) {
    newBoard[match.to] = state.currentPlayer;
    if (state.currentPlayer === TANI_P1) p1InHand--;
    else p2InHand--;
    pliesSince = 0;
    if (p1InHand === 0 && p2InHand === 0) {
      nextPhase = 'movement';
      note = 'All beads placed! Capture & move phase';
    } else {
      note = 'Bead placed';
    }
  } else {
    newBoard[match.from] = TANI_NONE;
    newBoard[match.to] = state.currentPlayer;
    if (match.captured >= 0) {
      newBoard[match.captured] = TANI_NONE;
      if (state.currentPlayer === TANI_P1) p1Cap++;
      else p2Cap++;
      pliesSince = 0;
      const followUp = state.rules.multiJumpEnabled
        ? barahCapturesFrom(newBoard, match.to, state.currentPlayer)
        : [];
      if (followUp.length > 0) {
        nextPlayer = state.currentPlayer;
        nextChain = match.to;
        note = 'Chain capture! Jump again';
      } else {
        note = 'Captured a rival bead!';
      }
    } else {
      note = 'Moved bead';
    }
  }

  const key = barahPosKey(newBoard, nextPlayer, nextPhase, nextChain);
  const newCounts =
    match.captured >= 0 || match.isPlacement
      ? { [key]: 1 }
      : { ...state.positionCounts, [key]: (state.positionCounts[key] || 0) + 1 };
  const repeated = (newCounts[key] || 0) >= 3;

  const nextState = {
    ...state,
    board: newBoard,
    currentPlayer: nextPlayer,
    phase: nextPhase,
    p1InHand,
    p2InHand,
    p1CapturedCount: p1Cap,
    p2CapturedCount: p2Cap,
    totalMoves: state.totalMoves + 1,
    pliesSinceCaptureOrPlace: pliesSince,
    chainPieceIndex: nextChain,
    lastMove: match,
    positionCounts: newCounts,
    statusNote: note,
  };
  return resolveBarahOutcome(nextState, repeated);
}

const BARAH_WIN_SCORE = 100000;

function evaluateBarahQuick(state, forPlayer) {
  const myTotal = countPieces(state.board, forPlayer) + (forPlayer === TANI_P1 ? state.p1InHand : state.p2InHand);
  const opp = taniOpponent(forPlayer);
  const oppTotal = countPieces(state.board, opp) + (opp === TANI_P1 ? state.p1InHand : state.p2InHand);
  const centerBonus = state.board[BARAH_CENTER_INDEX] === forPlayer ? 18 : 0;
  return (myTotal - oppTotal) * 120 + centerBonus;
}

function evaluateBarah(state, forPlayer) {
  if (state.outcome !== 'ongoing') {
    if (state.outcome === 'p1_win') return forPlayer === TANI_P1 ? BARAH_WIN_SCORE : -BARAH_WIN_SCORE;
    if (state.outcome === 'p2_win') return forPlayer === TANI_P2 ? BARAH_WIN_SCORE : -BARAH_WIN_SCORE;
    return 0;
  }
  const opp = taniOpponent(forPlayer);
  const myTotal = countPieces(state.board, forPlayer) + (forPlayer === TANI_P1 ? state.p1InHand : state.p2InHand);
  const oppTotal = countPieces(state.board, opp) + (opp === TANI_P1 ? state.p1InHand : state.p2InHand);
  let score = (myTotal - oppTotal) * 220;

  let myPos = 0, oppPos = 0, myThreats = 0, oppThreats = 0;
  let myMob = 0, oppMob = 0, myExp = 0, oppExp = 0;

  for (let i = 0; i < BARAH_TOTAL_NODES; i++) {
    const owner = state.board[i];
    if (owner === TANI_NONE) continue;
    const r = Math.floor(i / BARAH_SIZE);
    const c = i % BARAH_SIZE;
    const isHub = (r + c) % 2 === 0;
    const centerDist = Math.abs(r - 2) + Math.abs(c - 2);
    const posVal = (isHub ? 16 : 6) + (4 - centerDist) * 7;
    const capCount = barahCapturesFrom(state.board, i, owner).length;
    const stepCount = barahStepsFrom(state.board, i, owner).length;

    let vulnerable = false;
    const enemy = taniOpponent(owner);
    for (const n of BARAH_NEIGHBORS[i]) {
      if (state.board[n] === enemy) {
        const nr = Math.floor(n / BARAH_SIZE);
        const nc = n % BARAH_SIZE;
        const dr = r - nr;
        const dc = c - nc;
        const lr = r + dr;
        const lc = c + dc;
        if (lr >= 0 && lr < BARAH_SIZE && lc >= 0 && lc < BARAH_SIZE) {
          const isDiag = dr !== 0 && dc !== 0;
          if ((!isDiag || (nr + nc) % 2 === 0) && state.board[lr * BARAH_SIZE + lc] === TANI_NONE) {
            vulnerable = true;
            break;
          }
        }
      }
    }

    if (owner === forPlayer) {
      myPos += posVal;
      myThreats += capCount * 35;
      myMob += stepCount * 6;
      if (vulnerable) myExp += 48;
    } else {
      oppPos += posVal;
      oppThreats += capCount * 35;
      oppMob += stepCount * 6;
      if (vulnerable) oppExp += 48;
    }
  }

  score += (myPos - oppPos) + (myMob - oppMob) + (myThreats - oppThreats) + (oppExp - myExp);
  if (state.chainPieceIndex !== null) {
    score += state.currentPlayer === forPlayer ? 95 : -95;
  }
  return score;
}

function orderBarahMoves(state, moves) {
  if (moves.length <= 1) return moves;
  return moves.slice().sort((a, b) => {
    const scoreOf = (m) => {
      let p = 0;
      if (m.captured >= 0) {
        p += 500;
        const nb = state.board.slice();
        nb[m.from] = TANI_NONE;
        nb[m.captured] = TANI_NONE;
        nb[m.to] = state.currentPlayer;
        if (state.rules.multiJumpEnabled) {
          p += barahCapturesFrom(nb, m.to, state.currentPlayer).length * 180;
        }
      }
      const r = Math.floor(m.to / BARAH_SIZE);
      const c = m.to % BARAH_SIZE;
      if ((r + c) % 2 === 0) p += 20;
      p += (4 - (Math.abs(r - 2) + Math.abs(c - 2))) * 8;
      return p;
    };
    return scoreOf(b) - scoreOf(a);
  });
}

function barahAlphaBeta(state, depth, alpha, beta, maxFor, deadline) {
  if (state.outcome !== 'ongoing') {
    if (state.outcome === 'p1_win') return maxFor === TANI_P1 ? BARAH_WIN_SCORE - state.totalMoves : -BARAH_WIN_SCORE + state.totalMoves;
    if (state.outcome === 'p2_win') return maxFor === TANI_P2 ? BARAH_WIN_SCORE - state.totalMoves : -BARAH_WIN_SCORE + state.totalMoves;
    return 0;
  }
  if (depth <= 0 || Date.now() > deadline) {
    return evaluateBarah(state, maxFor);
  }
  const legal = orderBarahMoves(state, barahLegalMoves(state));
  if (legal.length === 0) return evaluateBarah(state, maxFor);

  const isMax = state.currentPlayer === maxFor;
  let a = alpha;
  let b = beta;
  if (isMax) {
    let val = -500000;
    for (const move of legal) {
      const next = applyBarahMove(state, move);
      const nd = next.chainPieceIndex !== null && depth <= 2 ? depth : depth - 1;
      const sc = barahAlphaBeta(next, Math.max(0, nd), a, b, maxFor, deadline);
      if (sc > val) val = sc;
      if (val > a) a = val;
      if (a >= b || Date.now() > deadline) break;
    }
    return val;
  } else {
    let val = 500000;
    for (const move of legal) {
      const next = applyBarahMove(state, move);
      const nd = next.chainPieceIndex !== null && depth <= 2 ? depth : depth - 1;
      const sc = barahAlphaBeta(next, Math.max(0, nd), a, b, maxFor, deadline);
      if (sc < val) val = sc;
      if (val < b) b = val;
      if (a >= b || Date.now() > deadline) break;
    }
    return val;
  }
}

export function chooseBarahBotMove(state, difficulty = 'medium') {
  const legal = barahLegalMoves(state);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];
  const bot = state.currentPlayer;

  if (difficulty === 'easy') {
    if (Math.random() < 0.35) return legal[Math.floor(Math.random() * legal.length)];
    const caps = legal.filter((m) => m.captured >= 0);
    if (caps.length > 0 && Math.random() < 0.7) {
      return caps[Math.floor(Math.random() * caps.length)];
    }
    let best = legal[0];
    let bestS = -Infinity;
    for (const m of legal) {
      const s = evaluateBarahQuick(applyBarahMove(state, m), bot) + (Math.random() * 60 - 30);
      if (s > bestS) {
        bestS = s;
        best = m;
      }
    }
    return best;
  }

  const ordered = orderBarahMoves(state, legal);
  const budgetMs = difficulty === 'hard' ? 280 : 140;
  const deadline = Date.now() + budgetMs;
  const maxDepth = difficulty === 'hard' ? (state.phase === 'placement' ? 2 : 4) : (state.phase === 'placement' ? 1 : 2);

  let bestMove = ordered[0];
  for (let d = 1; d <= maxDepth; d++) {
    if (Date.now() > deadline) break;
    let iterBest = bestMove;
    let iterScore = -500000;
    let alpha = -500000;
    const beta = 500000;
    let completed = true;
    const list = [bestMove, ...ordered.filter((m) => m !== bestMove)];
    for (const move of list) {
      if (Date.now() > deadline) {
        completed = false;
        break;
      }
      const next = applyBarahMove(state, move);
      const childDepth = next.chainPieceIndex !== null ? d : d - 1;
      const sc = barahAlphaBeta(next, Math.max(0, childDepth), alpha, beta, bot, deadline);
      if (sc > iterScore || (sc === iterScore && Math.random() < 0.35)) {
        iterScore = sc;
        iterBest = move;
      }
      if (iterScore > alpha) alpha = iterScore;
    }
    if (completed || d === 1) {
      bestMove = iterBest;
      if (iterScore >= BARAH_WIN_SCORE - 10) break;
    }
  }
  return bestMove;
}

export function findBarahHint(state) {
  return chooseBarahBotMove(state, 'hard');
}

// =========================================================================
// TEEN TANI (3 Tani / Three Men's Morris / Tapatan 3x3)
// =========================================================================
export const TEEN_SIZE = 3;
export const TEEN_TOTAL_NODES = 9;
export const TEEN_PIECES_PER_PLAYER = 3;
export const TEEN_CENTER_INDEX = 4;

const TEEN_ORTHO_NEIGHBORS = [
  [1, 3], [0, 2, 4], [1, 5],
  [0, 4, 6], [1, 3, 5, 7], [2, 4, 8],
  [3, 7], [4, 6, 8], [5, 7],
];

const TEEN_DIAG_NEIGHBORS = [
  [1, 3, 4], [0, 2, 4], [1, 4, 5],
  [0, 4, 6], [0, 1, 2, 3, 5, 6, 7, 8], [2, 4, 8],
  [3, 4, 7], [4, 6, 8], [4, 5, 7],
];

const TEEN_ORTHO_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
];

const TEEN_ALL_LINES = TEEN_ORTHO_LINES.concat([[0, 4, 8], [2, 4, 6]]);

export function teenNeighborsOf(idx, variant = 'classic_diagonal') {
  return variant === 'orthogonal_only' ? TEEN_ORTHO_NEIGHBORS[idx] : TEEN_DIAG_NEIGHBORS[idx];
}

export function teenWinningLinesFor(variant = 'classic_diagonal') {
  return variant === 'orthogonal_only' ? TEEN_ORTHO_LINES : TEEN_ALL_LINES;
}

export function teenBoardEdges(variant = 'classic_diagonal') {
  const edges = [];
  for (let a = 0; a < TEEN_TOTAL_NODES; a++) {
    for (const b of teenNeighborsOf(a, variant)) {
      if (a < b) edges.push([a, b]);
    }
  }
  return edges;
}

function teenPosKey(board, turn, phase) {
  return `${board.join('')}|${turn}|${phase === 'placement' ? 'P' : 'M'}`;
}

export function findTeenWinningLine(board, player, variant = 'classic_diagonal') {
  if (player === TANI_NONE) return [];
  for (const line of teenWinningLinesFor(variant)) {
    if (board[line[0]] === player && board[line[1]] === player && board[line[2]] === player) {
      return line;
    }
  }
  return [];
}

export function createTeenInitialState(options = {}) {
  const rules = {
    boardVariant: options.boardVariant === 'orthogonal_only' ? 'orthogonal_only' : 'classic_diagonal',
    centerRestrictedFirstTurn: Boolean(options.centerRestrictedFirstTurn),
    allowWinDuringPlacement: options.allowWinDuringPlacement !== false,
    drawMoveLimit: options.drawMoveLimit || 30,
  };
  const board = new Array(TEEN_TOTAL_NODES).fill(TANI_NONE);
  const key = teenPosKey(board, TANI_P1, 'placement');
  return {
    board,
    currentPlayer: TANI_P1,
    phase: 'placement',
    rules,
    p1InHand: TEEN_PIECES_PER_PLAYER,
    p2InHand: TEEN_PIECES_PER_PLAYER,
    totalMoves: 0,
    movementPlies: 0,
    lastMove: null,
    winningLine: [],
    outcome: 'ongoing',
    positionCounts: { [key]: 1 },
    statusNote: rules.centerRestrictedFirstTurn
      ? 'First move cannot take center!'
      : 'Place 3 beads to align a row',
  };
}

export function teenLegalMoves(state) {
  if (!state || state.outcome !== 'ongoing') return [];
  if (state.phase === 'placement') {
    const blockCenter = state.rules.centerRestrictedFirstTurn && state.totalMoves === 0;
    const res = [];
    for (let i = 0; i < TEEN_TOTAL_NODES; i++) {
      if (state.board[i] === TANI_NONE) {
        if (blockCenter && i === TEEN_CENTER_INDEX) continue;
        res.push({ isPlacement: true, from: -1, to: i });
      }
    }
    return res;
  }
  const res = [];
  for (let from = 0; from < TEEN_TOTAL_NODES; from++) {
    if (state.board[from] === state.currentPlayer) {
      for (const to of teenNeighborsOf(from, state.rules.boardVariant)) {
        if (state.board[to] === TANI_NONE) {
          res.push({ isPlacement: false, from, to });
        }
      }
    }
  }
  return res;
}

export function teenLegalMovesForPiece(state, from) {
  if (!state || state.phase !== 'movement' || state.outcome !== 'ongoing') return [];
  return teenLegalMoves(state).filter((m) => m.from === from);
}

export function applyTeenMove(state, move) {
  const legal = teenLegalMoves(state);
  const match = legal.find((m) => m.isPlacement === move.isPlacement && m.from === move.from && m.to === move.to);
  if (!match) return state;

  const newBoard = state.board.slice();
  let p1Hand = state.p1InHand;
  let p2Hand = state.p2InHand;
  let nextPhase = state.phase;
  let movePlies = state.movementPlies;
  const mover = state.currentPlayer;
  const nextPlayer = taniOpponent(mover);
  let note = '';

  if (match.isPlacement) {
    newBoard[match.to] = mover;
    if (mover === TANI_P1) p1Hand--;
    else p2Hand--;
    if (p1Hand === 0 && p2Hand === 0) {
      nextPhase = 'movement';
      note = 'All beads placed! Slide along lines';
    } else {
      note = 'Bead placed';
    }
  } else {
    newBoard[match.from] = TANI_NONE;
    newBoard[match.to] = mover;
    movePlies++;
    note = 'Bead moved';
  }

  const checkWin = state.phase === 'movement' || state.rules.allowWinDuringPlacement;
  const winLine = checkWin ? findTeenWinningLine(newBoard, mover, state.rules.boardVariant) : [];
  if (winLine.length > 0) {
    return {
      ...state,
      board: newBoard,
      currentPlayer: nextPlayer,
      phase: nextPhase,
      p1InHand: p1Hand,
      p2InHand: p2Hand,
      totalMoves: state.totalMoves + 1,
      movementPlies: movePlies,
      lastMove: match,
      winningLine: winLine,
      outcome: mover === TANI_P1 ? 'p1_win' : 'p2_win',
      statusNote: 'Three in a row!',
    };
  }

  const key = teenPosKey(newBoard, nextPlayer, nextPhase);
  const newCounts = match.isPlacement
    ? { [key]: 1 }
    : { ...state.positionCounts, [key]: (state.positionCounts[key] || 0) + 1 };
  const repeated = nextPhase === 'movement' && (newCounts[key] || 0) >= 3;

  const provisional = {
    ...state,
    board: newBoard,
    currentPlayer: nextPlayer,
    phase: nextPhase,
    p1InHand: p1Hand,
    p2InHand: p2Hand,
    totalMoves: state.totalMoves + 1,
    movementPlies: movePlies,
    lastMove: match,
    winningLine: [],
    positionCounts: newCounts,
    statusNote: note,
  };

  if (nextPhase === 'movement' && teenLegalMoves(provisional).length === 0) {
    return { ...provisional, outcome: 'draw', statusNote: 'Stalemate — no moves left' };
  }
  if (repeated || movePlies >= state.rules.drawMoveLimit) {
    return {
      ...provisional,
      outcome: 'draw',
      statusNote: repeated ? 'Draw by repetition' : 'Draw by move limit',
    };
  }
  return provisional;
}

const TEEN_WIN_SCORE = 10000;

function teenImmediateThreat(state, player) {
  for (const line of teenWinningLinesFor(state.rules.boardVariant)) {
    let mine = 0;
    let emptyIdx = -1;
    for (const idx of line) {
      if (state.board[idx] === player) mine++;
      else if (state.board[idx] === TANI_NONE) emptyIdx = idx;
    }
    if (mine === 2 && emptyIdx !== -1) return emptyIdx;
  }
  return -1;
}

function evaluateTeen(state, forPlayer) {
  const opp = taniOpponent(forPlayer);
  const lines = teenWinningLinesFor(state.rules.boardVariant);
  let score = 0;
  if (state.board[TEEN_CENTER_INDEX] === forPlayer) score += 65;
  else if (state.board[TEEN_CENTER_INDEX] === opp) score -= 65;

  let myTwo = 0;
  let oppTwo = 0;
  for (const line of lines) {
    let myC = 0, oppC = 0;
    for (const idx of line) {
      if (state.board[idx] === forPlayer) myC++;
      else if (state.board[idx] === opp) oppC++;
    }
    if (myC === 2 && oppC === 0) { myTwo++; score += 110; }
    else if (oppC === 2 && myC === 0) { oppTwo++; score -= 115; }
    else if (myC === 1 && oppC === 0) score += 18;
    else if (oppC === 1 && myC === 0) score -= 18;
  }
  if (myTwo >= 2) score += 160;
  if (oppTwo >= 2) score -= 170;
  return score;
}

function orderTeenMoves(state, moves, player) {
  if (moves.length <= 1) return moves;
  const winOutcome = player === TANI_P1 ? 'p1_win' : 'p2_win';
  return moves.slice().sort((a, b) => {
    const score = (m) => {
      let p = 0;
      if (applyTeenMove(state, m).outcome === winOutcome) p += 2000;
      if (m.to === TEEN_CENTER_INDEX) p += 120;
      else if (m.to % 2 === 0) p += 40;
      return p;
    };
    return score(b) - score(a);
  });
}

function teenAlphaBeta(state, depth, alpha, beta, maxFor, ply, deadline) {
  if (state.outcome !== 'ongoing') {
    if (state.outcome === 'p1_win') return maxFor === TANI_P1 ? TEEN_WIN_SCORE - ply : -TEEN_WIN_SCORE + ply;
    if (state.outcome === 'p2_win') return maxFor === TANI_P2 ? TEEN_WIN_SCORE - ply : -TEEN_WIN_SCORE + ply;
    return 0;
  }
  if (depth <= 0 || Date.now() > deadline) return evaluateTeen(state, maxFor);
  const legal = orderTeenMoves(state, teenLegalMoves(state), state.currentPlayer);
  if (legal.length === 0) return 0;

  const isMax = state.currentPlayer === maxFor;
  let a = alpha, b = beta;
  if (isMax) {
    let val = -50000;
    for (const move of legal) {
      const sc = teenAlphaBeta(applyTeenMove(state, move), depth - 1, a, b, maxFor, ply + 1, deadline);
      if (sc > val) val = sc;
      if (val > a) a = val;
      if (a >= b || Date.now() > deadline) break;
    }
    return val;
  } else {
    let val = 50000;
    for (const move of legal) {
      const sc = teenAlphaBeta(applyTeenMove(state, move), depth - 1, a, b, maxFor, ply + 1, deadline);
      if (sc < val) val = sc;
      if (val < b) b = val;
      if (a >= b || Date.now() > deadline) break;
    }
    return val;
  }
}

export function chooseTeenBotMove(state, difficulty = 'medium') {
  const legal = teenLegalMoves(state);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];
  const bot = state.currentPlayer;
  const winOutcome = bot === TANI_P1 ? 'p1_win' : 'p2_win';

  if (difficulty === 'easy') {
    if (Math.random() < 0.4) {
      const win = legal.find((m) => applyTeenMove(state, m).outcome === winOutcome);
      if (win) return win;
    }
    if (Math.random() < 0.25) {
      const blk = teenImmediateThreat(state, taniOpponent(bot));
      if (blk >= 0) {
        const bm = legal.find((m) => m.to === blk);
        if (bm) return bm;
      }
    }
    return legal[Math.floor(Math.random() * legal.length)];
  }

  const ordered = orderTeenMoves(state, legal, bot);
  const deadline = Date.now() + (difficulty === 'hard' ? 220 : 120);
  if (difficulty === 'medium') {
    const scored = ordered
      .map((m) => ({
        move: m,
        score: teenAlphaBeta(applyTeenMove(state, m), 3, -TEEN_WIN_SCORE * 2, TEEN_WIN_SCORE * 2, bot, 1, deadline),
      }))
      .sort((a, b) => b.score - a.score);
    if (scored[0].score >= TEEN_WIN_SCORE - 5) return scored[0].move;
    if (scored.length >= 2 && Math.random() < 0.18 && scored[0].score - scored[1].score <= 120) {
      return scored[1].move;
    }
    return scored[0].move;
  }

  let bestMove = ordered[0];
  for (let d = 2; d <= 6; d++) {
    if (Date.now() > deadline) break;
    let iterBest = bestMove;
    let iterScore = -50000;
    let alpha = -50000;
    const beta = 50000;
    let completed = true;
    const list = [bestMove, ...ordered.filter((m) => m !== bestMove)];
    for (const move of list) {
      if (Date.now() > deadline) {
        completed = false;
        break;
      }
      const sc = teenAlphaBeta(applyTeenMove(state, move), d - 1, alpha, beta, bot, 1, deadline);
      if (sc > iterScore || (sc === iterScore && Math.random() < 0.25)) {
        iterScore = sc;
        iterBest = move;
      }
      if (iterScore > alpha) alpha = iterScore;
    }
    if (completed || d === 2) {
      bestMove = iterBest;
      if (iterScore >= TEEN_WIN_SCORE - 2) break;
    }
  }
  return bestMove;
}

export function findTeenHint(state) {
  return chooseTeenBotMove(state, 'hard');
}
