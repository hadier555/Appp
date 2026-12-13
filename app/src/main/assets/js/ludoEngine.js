// Complete 4-Player Ludo Engine with Smart AI Bots, Safe Stars, Captures, and Path Animation

export const LUDO_COLORS = [
  {
    id: 0,
    name: 'Red',
    hex: '#FF2455',
    light: '#FF9EB5',
    dark: '#990024',
    soft: 'rgba(255, 36, 85, 0.24)',
    startTrack: 0,
  },
  {
    id: 1,
    name: 'Green',
    hex: '#00E676',
    light: '#9EFFCE',
    dark: '#00783D',
    soft: 'rgba(0, 230, 118, 0.24)',
    startTrack: 13,
  },
  {
    id: 2,
    name: 'Yellow',
    hex: '#FFD426',
    light: '#FFF4A8',
    dark: '#B07400',
    soft: 'rgba(255, 212, 38, 0.24)',
    startTrack: 26,
  },
  {
    id: 3,
    name: 'Blue',
    hex: '#00B8FF',
    light: '#9EE8FF',
    dark: '#005D9E',
    soft: 'rgba(0, 184, 255, 0.24)',
    startTrack: 39,
  },
];

// Clockwise 52-cell main outer track around 15x15 Ludo board [row, col]
export const TRACK_COORDS = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],       // 0..4 (0 = Red Start)
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], // 5..10 (8 = Star)
  [0, 7], [0, 8],                                // 11..12
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],       // 13..17 (13 = Green Start)
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], // 18..23 (21 = Star)
  [7, 14], [8, 14],                              // 24..25
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],   // 26..30 (26 = Yellow Start)
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], // 31..36 (34 = Star)
  [14, 7], [14, 6],                              // 37..38
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],   // 39..43 (39 = Blue Start)
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], // 44..49 (47 = Star)
  [7, 0], [6, 0],                                // 50..51
];

// Home stretch (5 cells each, progress 51..55)
export const HOME_STRETCH_COORDS = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],       // Red
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],       // Green
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],   // Yellow
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],   // Blue
];

// 4 Yard token resting positions in 15x15 grid coordinates (center of each circle)
export const YARD_TOKEN_COORDS = [
  [[1.8, 1.8], [1.8, 3.2], [3.2, 1.8], [3.2, 3.2]],       // Red (Top-Left)
  [[1.8, 10.8], [1.8, 12.2], [3.2, 10.8], [3.2, 12.2]],   // Green (Top-Right)
  [[10.8, 10.8], [10.8, 12.2], [12.2, 10.8], [12.2, 12.2]], // Yellow (Bottom-Right)
  [[10.8, 1.8], [10.8, 3.2], [12.2, 1.8], [12.2, 3.2]],   // Blue (Bottom-Left)
];

// Finished center pocket coordinate offsets inside 3x3 center [6..8, 6..8]
export const FINISH_TOKEN_COORDS = [
  [7.0, 6.08],  // Red center-left triangle
  [6.08, 7.0],  // Green center-top triangle
  [7.0, 7.92],  // Yellow center-right triangle
  [7.92, 7.0],  // Blue center-bottom triangle
];

export const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
export const STAR_ONLY_INDICES = new Set([8, 21, 34, 47]);

export const LUDO_PRESETS = [
  {
    id: '1p_3bot',
    label: '1P vs 3 Bots',
    seats: ['human', 'bot', 'bot', 'bot'],
  },
  {
    id: '1p_1bot',
    label: '1P vs 1 Bot',
    seats: ['human', 'off', 'bot', 'off'],
  },
  {
    id: '2p_2bot',
    label: '2P + 2 Bots',
    seats: ['human', 'bot', 'human', 'bot'],
  },
  {
    id: '4p_local',
    label: '4 Players',
    seats: ['human', 'human', 'human', 'human'],
  },
];

export function createLudoPlayers(seatTypes) {
  const safeSeats = Array.isArray(seatTypes) && seatTypes.length === 4
    ? seatTypes
    : ['human', 'bot', 'bot', 'bot'];

  let humanCount = 0;
  let botCount = 0;

  const players = safeSeats.map((type, idx) => {
    const col = LUDO_COLORS[idx];
    let label = 'Off';
    if (type === 'human') {
      humanCount += 1;
      label = humanCount === 1 && safeSeats.filter((s) => s === 'human').length === 1
        ? 'You'
        : `Player ${humanCount}`;
    } else if (type === 'bot') {
      botCount += 1;
      label = `Bot ${botCount}`;
    }
    return {
      id: idx,
      type, // 'human' | 'bot' | 'off'
      name: label,
      colorName: col.name,
      hex: col.hex,
      light: col.light,
      dark: col.dark,
      tokens: [-1, -1, -1, -1], // -1 = yard, 0..50 = outer track, 51..55 = home stretch, 56 = finished
      finishedOrder: 0,
    };
  });

  return players;
}

export function getGlobalTrackIndex(playerId, progress) {
  if (progress < 0 || progress > 50) return -1;
  return (LUDO_COLORS[playerId].startTrack + progress) % 52;
}

export function getTokenBoardGridCoord(playerId, tokenIdx, progress) {
  if (progress < 0) {
    const pt = YARD_TOKEN_COORDS[playerId][tokenIdx];
    return { r: pt[0], c: pt[1] };
  }
  if (progress <= 50) {
    const gIdx = getGlobalTrackIndex(playerId, progress);
    const pt = TRACK_COORDS[gIdx];
    return { r: pt[0], c: pt[1] };
  }
  if (progress <= 55) {
    const pt = HOME_STRETCH_COORDS[playerId][progress - 51];
    return { r: pt[0], c: pt[1] };
  }
  const pt = FINISH_TOKEN_COORDS[playerId];
  return { r: pt[0], c: pt[1] };
}

export function getLegalTokenMoves(player, diceValue) {
  if (!player || player.type === 'off' || diceValue < 1 || diceValue > 6) return [];
  const moves = [];
  for (let t = 0; t < 4; t++) {
    const prog = player.tokens[t];
    if (prog >= 56) continue;
    if (prog === -1) {
      if (diceValue === 6) {
        moves.push({ tokenIdx: t, from: -1, to: 0 });
      }
    } else if (prog + diceValue <= 56) {
      moves.push({ tokenIdx: t, from: prog, to: prog + diceValue });
    }
  }
  return moves;
}

export function countFinishedTokens(player) {
  if (!player) return 0;
  let count = 0;
  for (const p of player.tokens) {
    if (p >= 56) count += 1;
  }
  return count;
}

export function hasPlayerWon(player) {
  return countFinishedTokens(player) === 4;
}

export function getNextActivePlayerIndex(players, fromIdx) {
  for (let step = 1; step <= 4; step++) {
    const idx = (fromIdx + step) % 4;
    const p = players[idx];
    if (p && p.type !== 'off' && !hasPlayerWon(p)) {
      return idx;
    }
  }
  return fromIdx;
}

export function findOpponentsAtGlobalIndex(players, movingPlayerId, globalIdx) {
  if (globalIdx < 0 || SAFE_TRACK_INDICES.has(globalIdx)) return [];
  const hits = [];
  for (const other of players) {
    if (other.id === movingPlayerId || other.type === 'off') continue;
    for (let t = 0; t < 4; t++) {
      const opProg = other.tokens[t];
      if (opProg >= 0 && opProg <= 50) {
        if (getGlobalTrackIndex(other.id, opProg) === globalIdx) {
          hits.push({ playerId: other.id, tokenIdx: t });
        }
      }
    }
  }
  return hits;
}

function isSquareThreatened(players, myId, globalIdx) {
  if (globalIdx < 0 || SAFE_TRACK_INDICES.has(globalIdx)) return false;
  for (const other of players) {
    if (other.id === myId || other.type === 'off') continue;
    for (let t = 0; t < 4; t++) {
      const p = other.tokens[t];
      if (p < 0 || p > 50) continue;
      const og = getGlobalTrackIndex(other.id, p);
      const dist = (globalIdx - og + 52) % 52;
      if (dist >= 1 && dist <= 6) {
        return true;
      }
    }
  }
  return false;
}

export function chooseBestBotMove(players, botPlayer, diceValue) {
  const moves = getLegalTokenMoves(botPlayer, diceValue);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  let bestMove = moves[0];
  let bestScore = -1e9;

  for (const mv of moves) {
    let score = 0;
    const fromG = getGlobalTrackIndex(botPlayer.id, mv.from);
    const toG = getGlobalTrackIndex(botPlayer.id, mv.to);

    // 1. Reaching exact finish triangle is top priority
    if (mv.to === 56) score += 1000;

    // 2. Capturing an opponent token!
    if (toG >= 0) {
      const captures = findOpponentsAtGlobalIndex(players, botPlayer.id, toG);
      if (captures.length > 0) {
        score += 850 * captures.length;
      }
    }

    // 3. Bringing token out of Yard on a 6
    if (mv.from === -1 && mv.to === 0) {
      score += 420;
    }

    // 4. Entering safe Home Stretch
    if (mv.from <= 50 && mv.to >= 51) {
      score += 360;
    }

    // 5. Landing on a Safe Star square
    if (toG >= 0 && SAFE_TRACK_INDICES.has(toG)) {
      score += 180;
    }

    // 6. Escaping current danger if threatened
    if (fromG >= 0 && isSquareThreatened(players, botPlayer.id, fromG)) {
      score += 210;
    }

    // 7. Avoid stepping into immediate danger on non-safe squares
    if (toG >= 0 && isSquareThreatened(players, botPlayer.id, toG)) {
      score -= 130 + mv.to * 1.5;
    }

    // 8. Prefer advancing lead token steadily
    score += mv.to * 2.2;

    // Tiny jitter to break exact ties naturally
    score += Math.random() * 4;

    if (score > bestScore) {
      bestScore = score;
      bestMove = mv;
    }
  }

  return bestMove;
}

export function getMoveHopSteps(fromProg, toProg) {
  if (fromProg === -1 && toProg === 0) {
    return [-1, 0];
  }
  const steps = [];
  for (let p = fromProg; p <= toProg; p++) {
    steps.push(p);
  }
  return steps;
}
