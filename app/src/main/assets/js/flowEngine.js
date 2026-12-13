import { ITEM_COLORS } from '../config.js';
import { mulberry32 } from './solver.js';

const flowCache = new Map();

function getFlowConfig(level) {
  const lvl = Math.max(1, Math.min(1000, level));
  if (lvl === 1) return { size: 4, pairs: 3 }; // Easy
  if (lvl === 2) return { size: 5, pairs: 4 }; // Medium
  if (lvl <= 12) return { size: 6, pairs: 5 + (lvl >= 7 ? 1 : 0) }; // Hard & scaling
  if (lvl <= 45) return { size: 7, pairs: 6 + (lvl >= 24 ? 1 : 0) };
  return { size: 8, pairs: 7 + (lvl >= 140 ? 1 : 0) };
}

function buildSnakePath(size, variant) {
  const path = [];
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      const row = variant % 2 === 0 ? i : i % 2 === 0 ? j : size - 1 - j;
      const col = variant % 2 === 0 ? (i % 2 === 0 ? j : size - 1 - j) : i;
      path.push([row, col]);
    }
  }
  if (variant >= 2) path.reverse();
  return path;
}

function backbiteHamiltonianPath(path, size, rng, steps) {
  const len = path.length;
  const posMap = new Int32Array(size * size);
  for (let i = 0; i < len; i++) {
    posMap[path[i][0] * size + path[i][1]] = i;
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (let s = 0; s < steps; s++) {
    const flipEnd = rng() < 0.5;
    if (flipEnd) path.reverse();
    // Re-sync indices only when reversing or update smoothly
    if (flipEnd) {
      for (let i = 0; i < len; i++) posMap[path[i][0] * size + path[i][1]] = i;
    }

    const [er, ec] = path[len - 1];
    const candidates = [];
    for (const [dr, dc] of dirs) {
      const nr = er + dr;
      const nc = ec + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const idx = posMap[nr * size + nc];
      if (idx < len - 2) {
        candidates.push(idx);
      }
    }
    if (candidates.length === 0) continue;

    const k = candidates[Math.floor(rng() * candidates.length)];
    // Reverse suffix path[k+1 .. len-1]
    let l = k + 1;
    let r = len - 1;
    while (l < r) {
      const tmp = path[l];
      path[l] = path[r];
      path[r] = tmp;
      posMap[path[l][0] * size + path[l][1]] = l;
      posMap[path[r][0] * size + path[r][1]] = r;
      l++;
      r--;
    }
  }
  return path;
}

function slicePathIntoSegments(path, pairCount, rng) {
  const total = path.length;
  const minSeg = 3;
  // Distribute lengths with random variation while keeping every segment >= 3
  const lengths = new Array(pairCount).fill(minSeg);
  let remaining = total - pairCount * minSeg;

  while (remaining > 0) {
    const idx = Math.floor(rng() * pairCount);
    const maxAllowed = Math.max(4, Math.ceil((total / pairCount) * 1.65));
    if (lengths[idx] < maxAllowed || rng() < 0.15) {
      lengths[idx]++;
      remaining--;
    }
  }

  const segs = [];
  let cursor = 0;
  for (let i = 0; i < pairCount; i++) {
    const seg = path.slice(cursor, cursor + lengths[i]);
    segs.push(seg);
    cursor += lengths[i];
  }
  return segs;
}

export function generateFlowLevel(level) {
  const lvl = Math.max(1, Math.min(1000, level));
  if (flowCache.has(lvl)) {
    const c = flowCache.get(lvl);
    return {
      size: c.size,
      pairs: c.pairs.map((p) => ({
        colorId: p.colorId,
        start: p.start.slice(),
        end: p.end.slice(),
        solutionPath: p.solutionPath.map((pt) => pt.slice()),
      })),
      parMoves: c.parMoves,
    };
  }

  const { size, pairs: pairCount } = getFlowConfig(lvl);
  const seedBase = 7 * 100000 + lvl;

  let bestSegs = null;
  let bestScore = -Infinity;

  for (let sub = 0; sub < 16; sub++) {
    const rng = mulberry32(seedBase + sub * 4999 + 17);
    const path = buildSnakePath(size, sub % 4);
    backbiteHamiltonianPath(path, size, rng, 180 + size * 20);
    const segs = slicePathIntoSegments(path, pairCount, rng);

    let quality = 0;
    for (const seg of segs) {
      const a = seg[0];
      const b = seg[seg.length - 1];
      const dist = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
      if (dist === 1) quality -= 25;
      else quality += Math.min(6, dist) * 2;
      // Reward turns inside segment
      let turns = 0;
      for (let i = 2; i < seg.length; i++) {
        const dr1 = seg[i - 1][0] - seg[i - 2][0];
        const dc1 = seg[i - 1][1] - seg[i - 2][1];
        const dr2 = seg[i][0] - seg[i - 1][0];
        const dc2 = seg[i][1] - seg[i - 1][1];
        if (dr1 !== dr2 || dc1 !== dc2) turns++;
      }
      quality += turns * 3;
    }

    if (quality > bestScore) {
      bestScore = quality;
      bestSegs = segs;
      if (quality >= pairCount * 8) break;
    }
  }

  // Pick distinct high-contrast colors cleanly
  const paletteOrder = [0, 6, 2, 4, 9, 1, 10, 7];
  const colorRng = mulberry32(seedBase + 99);
  for (let i = paletteOrder.length - 1; i > 0; i--) {
    const j = Math.floor(colorRng() * (i + 1));
    const tmp = paletteOrder[i];
    paletteOrder[i] = paletteOrder[j];
    paletteOrder[j] = tmp;
  }

  const pairs = bestSegs.map((seg, i) => ({
    colorId: ITEM_COLORS[paletteOrder[i % paletteOrder.length]].id,
    start: seg[0].slice(),
    end: seg[seg.length - 1].slice(),
    solutionPath: seg.map((pt) => pt.slice()),
  }));

  const result = {
    size,
    pairs,
    parMoves: pairs.length,
  };
  flowCache.set(lvl, result);

  return {
    size: result.size,
    pairs: result.pairs.map((p) => ({
      colorId: p.colorId,
      start: p.start.slice(),
      end: p.end.slice(),
      solutionPath: p.solutionPath.map((pt) => pt.slice()),
    })),
    parMoves: result.parMoves,
  };
}

export function isFlowPairConnected(pair, path) {
  if (!path || path.length < 2) return false;
  const first = path[0];
  const last = path[path.length - 1];
  const matchesForward =
    first[0] === pair.start[0] &&
    first[1] === pair.start[1] &&
    last[0] === pair.end[0] &&
    last[1] === pair.end[1];
  const matchesReverse =
    first[0] === pair.end[0] &&
    first[1] === pair.end[1] &&
    last[0] === pair.start[0] &&
    last[1] === pair.start[1];
  return matchesForward || matchesReverse;
}

export function getFlowStats(size, pairs, paths) {
  let connectedCount = 0;
  const filledSet = new Set();

  for (const p of pairs) {
    filledSet.add(`${p.start[0]},${p.start[1]}`);
    filledSet.add(`${p.end[0]},${p.end[1]}`);
    const path = paths[p.colorId] || [];
    if (isFlowPairConnected(p, path)) connectedCount++;
    for (const pt of path) {
      filledSet.add(`${pt[0]},${pt[1]}`);
    }
  }

  const totalCells = size * size;
  const fillCount = filledSet.size;
  const fillPct = Math.round((fillCount / totalCells) * 100);
  // Complete immediately once every colour pair is connected
  const won = pairs.length > 0 && connectedCount === pairs.length;

  return { connectedCount, totalPairs: pairs.length, fillCount, totalCells, fillPct, won };
}
