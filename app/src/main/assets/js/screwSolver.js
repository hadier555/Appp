import { ITEM_COLORS, MAX_LEVEL } from '../config.js';
import { mulberry32 } from './solver.js';

export const SCREW_BUFFER_BASE = 5;

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

export function pointInPlate(px, py, plate) {
  // Transform point into plate-local coordinates (centered at plate.cx, plate.cy)
  const dx = px - plate.cx;
  const dy = py - plate.cy;
  const cos = Math.cos(-plate.angle);
  const sin = Math.sin(-plate.angle);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) <= plate.w * 0.52 && Math.abs(ly) <= plate.h * 0.56;
}

export function isScrewBlocked(screw, allScrews, plates) {
  if (screw.removed) return false;
  const ownPlate = plates[screw.plateId];
  for (let i = 0; i < plates.length; i++) {
    const p = plates[i];
    if (p.layer <= ownPlate.layer) continue;
    // Plate is still attached if any of its screws is not removed
    let attached = false;
    for (let k = 0; k < p.screwIds.length; k++) {
      if (!allScrews[p.screwIds[k]].removed) {
        attached = true;
        break;
      }
    }
    if (attached && pointInPlate(screw.x, screw.y, p)) {
      return true;
    }
  }
  return false;
}

export function isPlateAttached(plate, allScrews) {
  for (let i = 0; i < plate.screwIds.length; i++) {
    if (!allScrews[plate.screwIds[i]].removed) return true;
  }
  return false;
}

export function applyBoxDrain(activeBoxes, boxQueue, buffer) {
  let drained = true;
  while (drained) {
    drained = false;
    for (let b = 0; b < activeBoxes.length; b++) {
      const box = activeBoxes[b];
      if (!box) continue;
      // Pull any matching screws from buffer
      for (let i = buffer.length - 1; i >= 0 && box.filled < 3; i--) {
        if (buffer[i] === box.colorId) {
          buffer.splice(i, 1);
          box.filled += 1;
          drained = true;
        }
      }
      // If box completed, replace from queue
      if (box.filled >= 3) {
        if (boxQueue.length > 0) {
          activeBoxes[b] = { colorId: boxQueue.shift(), filled: 0 };
        } else {
          activeBoxes[b] = null;
        }
        drained = true;
      }
    }
  }
}

export function canTapScrew(screwIdx, state) {
  const s = state.screws[screwIdx];
  if (!s || s.removed) return { ok: false, reason: 'removed' };
  if (isScrewBlocked(s, state.screws, state.plates)) {
    return { ok: false, reason: 'blocked' };
  }
  // Matches active box?
  for (let b = 0; b < state.activeBoxes.length; b++) {
    const box = state.activeBoxes[b];
    if (box && box.colorId === s.colorId && box.filled < 3) {
      return { ok: true, targetType: 'box', targetIdx: b };
    }
  }
  // Space in buffer?
  if (state.buffer.length < state.bufferMax) {
    return { ok: true, targetType: 'buffer', targetIdx: state.buffer.length };
  }
  return { ok: false, reason: 'full' };
}

export function hasAnyScrewMove(state) {
  for (let i = 0; i < state.screws.length; i++) {
    if (canTapScrew(i, state).ok) return true;
  }
  return false;
}

export function isScrewBoardWon(state) {
  for (let i = 0; i < state.screws.length; i++) {
    if (!state.screws[i].removed) return false;
  }
  return true;
}

function getScrewDifficulty(level) {
  const lvl = Math.max(1, Math.min(MAX_LEVEL, level));
  if (lvl === 1) return { groups: 2, layers: 1 }; // Easy
  if (lvl === 2) return { groups: 3, layers: 2 }; // Medium
  if (lvl <= 5) return { groups: 4, layers: 2 };  // Hard
  if (lvl <= 12) return { groups: 5, layers: 2 };
  if (lvl <= 25) return { groups: 6, layers: 3 };
  if (lvl <= 50) return { groups: 7, layers: 3 };
  if (lvl <= 120) return { groups: 8, layers: 3 };
  if (lvl <= 250) return { groups: 9, layers: 3 };
  return { groups: 10, layers: 3 };
}

// Fast DFS solver for Hint & level verification
export function solveScrewPuzzle(levelData, bufferMax = SCREW_BUFFER_BASE, nodeLimit = 60000) {
  const screws = levelData.screws.map((s) => ({ ...s }));
  const plates = levelData.plates;
  const activeBoxes = levelData.activeBoxes.map((b) => (b ? { ...b } : null));
  const boxQueue = levelData.boxQueue.slice();
  const buffer = levelData.buffer ? levelData.buffer.slice() : [];

  const startState = { screws, plates, activeBoxes, boxQueue, buffer, bufferMax };
  if (isScrewBoardWon(startState)) return { solvable: true, moves: [] };

  const visited = new Set();

  function stateKey(st) {
    let rem = '';
    for (let i = 0; i < st.screws.length; i++) {
      rem += st.screws[i].removed ? '1' : '0';
    }
    const b0 = st.activeBoxes[0] ? `${st.activeBoxes[0].colorId}:${st.activeBoxes[0].filled}` : '-';
    const b1 = st.activeBoxes[1] ? `${st.activeBoxes[1].colorId}:${st.activeBoxes[1].filled}` : '-';
    const buf = st.buffer.slice().sort((a, b) => a - b).join(',');
    return `${rem}|${b0}|${b1}|${st.boxQueue.length}|${buf}`;
  }

  function cloneState(st) {
    return {
      screws: st.screws.map((s) => ({ ...s })),
      plates: st.plates,
      activeBoxes: st.activeBoxes.map((b) => (b ? { ...b } : null)),
      boxQueue: st.boxQueue.slice(),
      buffer: st.buffer.slice(),
      bufferMax: st.bufferMax,
    };
  }

  function getOrderedCandidates(st) {
    const cands = [];
    for (let i = 0; i < st.screws.length; i++) {
      const check = canTapScrew(i, st);
      if (!check.ok) continue;
      let score = check.targetType === 'box' ? 100 : 10;
      const ownPlate = st.plates[st.screws[i].plateId];
      // Prefer uncovering deeper plates & finishing plates
      let leftOnPlate = 0;
      for (const sid of ownPlate.screwIds) {
        if (!st.screws[sid].removed) leftOnPlate++;
      }
      if (leftOnPlate === 1) score += 35;
      score += ownPlate.layer * 15;
      cands.push({ idx: i, score });
    }
    cands.sort((a, b) => b.score - a.score);
    return cands;
  }

  let nodes = 0;
  visited.add(stateKey(startState));
  const stack = [{ state: startState, cands: getOrderedCandidates(startState), ci: 0, path: [] }];

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    if (frame.ci >= frame.cands.length) {
      stack.pop();
      continue;
    }
    const mv = frame.cands[frame.ci++];
    const next = cloneState(frame.state);
    const s = next.screws[mv.idx];
    s.removed = true;

    let placedInBox = false;
    for (let b = 0; b < next.activeBoxes.length; b++) {
      const box = next.activeBoxes[b];
      if (box && box.colorId === s.colorId && box.filled < 3) {
        box.filled += 1;
        placedInBox = true;
        break;
      }
    }
    if (!placedInBox) {
      next.buffer.push(s.colorId);
    }
    applyBoxDrain(next.activeBoxes, next.boxQueue, next.buffer);

    if (isScrewBoardWon(next)) {
      return { solvable: true, moves: frame.path.concat([mv.idx]) };
    }

    const k = stateKey(next);
    if (visited.has(k)) continue;
    visited.add(k);

    nodes++;
    if (nodes >= nodeLimit) {
      return { solvable: false, moves: [] };
    }

    const nextCands = getOrderedCandidates(next);
    if (nextCands.length > 0) {
      stack.push({
        state: next,
        cands: nextCands,
        ci: 0,
        path: frame.path.concat([mv.idx]),
      });
    }
  }

  return { solvable: false, moves: [] };
}

const screwLevelCache = new Map();

const PLATE_TINTS = [
  '#00D4FF', '#FF2E88', '#FFE11D', '#00F086',
  '#B36BFF', '#FF7A00', '#00F5D4', '#3B7BFF',
];

export function generateScrewLevel(level) {
  if (screwLevelCache.has(level)) {
    const cached = screwLevelCache.get(level);
    return {
      plates: cached.plates.map((p) => ({ ...p, screwIds: p.screwIds.slice() })),
      screws: cached.screws.map((s) => ({ ...s })),
      activeBoxes: cached.activeBoxes.map((b) => (b ? { ...b } : null)),
      boxQueue: cached.boxQueue.slice(),
      parMoves: cached.parMoves,
    };
  }

  const { groups, layers } = getScrewDifficulty(level);
  const totalScrews = groups * 3;
  const baseSeed = 4 * 100000 + level;

  let chosen = null;

  for (let sub = 0; sub < 50; sub++) {
    const rng = mulberry32(baseSeed + sub * 6133 + 31);

    // Choose color palette
    const allColorIds = ITEM_COLORS.map((c) => c.id);
    shuffleInPlace(allColorIds, rng);
    const usedColors = [];
    for (let g = 0; g < groups; g++) {
      usedColors.push(allColorIds[g % allColorIds.length]);
    }

    const screwColors = [];
    for (const cid of usedColors) {
      screwColors.push(cid, cid, cid);
    }
    shuffleInPlace(screwColors, rng);

    // Build plates (each plate holds 3 screws; 1 plate per group keeps clean visual readability!)
    const plates = [];
    const screws = [];

    for (let pIdx = 0; pIdx < groups; pIdx++) {
      const layer = Math.floor((pIdx * layers) / groups);
      const isHoriz = (pIdx + Math.floor(rng() * 2)) % 2 === 0;
      const w = isHoriz ? 0.44 + rng() * 0.22 : 0.17 + rng() * 0.05;
      const h = isHoriz ? 0.16 + rng() * 0.05 : 0.42 + rng() * 0.2;
      const cx = 0.24 + rng() * 0.52;
      const cy = 0.2 + rng() * 0.6;
      const angle = (rng() - 0.5) * 0.42;

      const plate = {
        id: pIdx,
        layer,
        cx,
        cy,
        w,
        h,
        angle,
        tint: PLATE_TINTS[(pIdx + level) % PLATE_TINTS.length],
        screwIds: [],
      };

      // Place 3 screws along the plate's major axis
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const offsets = [-0.34, 0, 0.34];

      for (let k = 0; k < 3; k++) {
        const sid = screws.length;
        const lx = isHoriz ? offsets[k] * w : (rng() - 0.5) * w * 0.18;
        const ly = isHoriz ? (rng() - 0.5) * h * 0.18 : offsets[k] * h;
        const sx = Math.max(0.08, Math.min(0.92, cx + lx * cos - ly * sin));
        const sy = Math.max(0.09, Math.min(0.91, cy + lx * sin + ly * cos));

        screws.push({
          id: sid,
          plateId: pIdx,
          colorId: screwColors[sid],
          x: sx,
          y: sy,
          removed: false,
        });
        plate.screwIds.push(sid);
      }

      plates.push(plate);
    }

    // Construct a guaranteed-solvable boxQueue by simulating forward unscrewing!
    const simScrews = screws.map((s) => ({ ...s }));
    const colorPool = usedColors.slice();
    shuffleInPlace(colorPool, rng);

    const boxOrder = [];
    const simBuffer = [];
    const simActive = [];

    // Seed initial 2 boxes from initially unblocked screw colors
    const unblockedColors = () =>
      simScrews
        .filter((s) => !s.removed && !isScrewBlocked(s, simScrews, plates))
        .map((s) => s.colorId);

    function pickNextBoxColor() {
      const avail = unblockedColors();
      for (const c of avail) {
        const idx = colorPool.indexOf(c);
        if (idx !== -1) {
          colorPool.splice(idx, 1);
          return c;
        }
      }
      if (colorPool.length > 0) return colorPool.pop();
      return null;
    }

    const c0 = pickNextBoxColor();
    const c1 = pickNextBoxColor();
    if (c0 !== null) simActive.push({ colorId: c0, filled: 0 });
    if (c1 !== null) simActive.push({ colorId: c1, filled: 0 });
    if (c0 !== null) boxOrder.push(c0);
    if (c1 !== null) boxOrder.push(c1);

    let simFailed = false;
    for (let step = 0; step < totalScrews; step++) {
      // Drain buffer first
      let changed = true;
      while (changed) {
        changed = false;
        for (let b = 0; b < simActive.length; b++) {
          const box = simActive[b];
          if (!box) continue;
          for (let i = simBuffer.length - 1; i >= 0 && box.filled < 3; i--) {
            if (simBuffer[i] === box.colorId) {
              simBuffer.splice(i, 1);
              box.filled++;
              changed = true;
            }
          }
          if (box.filled >= 3) {
            const nc = pickNextBoxColor();
            if (nc !== null) {
              boxOrder.push(nc);
              simActive[b] = { colorId: nc, filled: 0 };
            } else {
              simActive[b] = null;
            }
            changed = true;
          }
        }
      }

      const freeScrews = simScrews.filter(
        (s) => !s.removed && !isScrewBlocked(s, simScrews, plates)
      );
      if (freeScrews.length === 0) break;

      // Prefer a free screw that matches an active box
      let pick = freeScrews.find((s) =>
        simActive.some((b) => b && b.colorId === s.colorId && b.filled < 3)
      );
      if (pick) {
        pick.removed = true;
        const box = simActive.find((b) => b && b.colorId === pick.colorId && b.filled < 3);
        box.filled++;
      } else if (simBuffer.length < 4) {
        pick = freeScrews[Math.floor(rng() * freeScrews.length)];
        pick.removed = true;
        simBuffer.push(pick.colorId);
      } else {
        simFailed = true;
        break;
      }
    }

    if (simFailed || boxOrder.length !== groups) continue;

    const candidate = {
      plates,
      screws,
      activeBoxes: [
        boxOrder[0] !== undefined ? { colorId: boxOrder[0], filled: 0 } : null,
        boxOrder[1] !== undefined ? { colorId: boxOrder[1], filled: 0 } : null,
      ],
      boxQueue: boxOrder.slice(2),
      parMoves: totalScrews,
    };

    const verify = solveScrewPuzzle(candidate, SCREW_BUFFER_BASE, 40000);
    if (verify.solvable) {
      chosen = candidate;
      break;
    }
  }

  // Fallback clean guaranteed non-overlapping layout if needed
  if (!chosen) {
    const rng = mulberry32(baseSeed + 777);
    const allColorIds = ITEM_COLORS.map((c) => c.id);
    shuffleInPlace(allColorIds, rng);
    const usedColors = allColorIds.slice(0, groups);
    const plates = [];
    const screws = [];
    for (let g = 0; g < groups; g++) {
      const col = g % 2;
      const row = Math.floor(g / 2);
      const rows = Math.ceil(groups / 2);
      const cx = col === 0 ? 0.3 : 0.7;
      const cy = (row + 0.6) / (rows + 0.2);
      const w = 0.36;
      const h = 0.14;
      const plate = {
        id: g,
        layer: 0,
        cx,
        cy,
        w,
        h,
        angle: 0,
        tint: PLATE_TINTS[g % PLATE_TINTS.length],
        screwIds: [],
      };
      for (let k = 0; k < 3; k++) {
        const sid = screws.length;
        screws.push({
          id: sid,
          plateId: g,
          colorId: usedColors[g],
          x: cx + (k - 1) * 0.11,
          y: cy,
          removed: false,
        });
        plate.screwIds.push(sid);
      }
      plates.push(plate);
    }
    chosen = {
      plates,
      screws,
      activeBoxes: [
        { colorId: usedColors[0], filled: 0 },
        usedColors[1] !== undefined ? { colorId: usedColors[1], filled: 0 } : null,
      ],
      boxQueue: usedColors.slice(2),
      parMoves: totalScrews,
    };
  }

  screwLevelCache.set(level, chosen);
  return {
    plates: chosen.plates.map((p) => ({ ...p, screwIds: p.screwIds.slice() })),
    screws: chosen.screws.map((s) => ({ ...s })),
    activeBoxes: chosen.activeBoxes.map((b) => (b ? { ...b } : null)),
    boxQueue: chosen.boxQueue.slice(),
    parMoves: chosen.parMoves,
  };
}
