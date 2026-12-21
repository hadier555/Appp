// Procedural Voronoi World Map & Tactical AI Engine for State War (State.io)

export const STATE_FACTIONS = [
  { id: 0, name: 'Neutral', hex: '#9DA3AB', light: '#C2C7CF', dark: '#FFFFFF', dot: '#FFFFFF', border: '#FFFFFF', text: '#14181F', glow: 'rgba(157,163,171,0.28)' },
  { id: 1, name: 'You', hex: '#63BDF9', light: '#8AD1FF', dark: '#2E627F', dot: '#2E627F', border: '#FFFFFF', text: '#101820', glow: 'rgba(60,166,242,0.34)' },
  { id: 2, name: 'Red', hex: '#F35235', light: '#FF7C64', dark: '#6E180B', dot: '#6E180B', border: '#FFFFFF', text: '#101820', glow: 'rgba(243,82,53,0.34)' },
  { id: 3, name: 'Green', hex: '#66DD72', light: '#99F0A1', dark: '#1B6624', dot: '#1B6624', border: '#FFFFFF', text: '#101820', glow: 'rgba(102,221,114,0.34)' },
  { id: 4, name: 'Lavender', hex: '#CFA9F7', light: '#E2CBFF', dark: '#512B85', dot: '#512B85', border: '#FFFFFF', text: '#101820', glow: 'rgba(207,169,247,0.34)' },
  { id: 5, name: 'Mint', hex: '#83EBD0', light: '#B3F8E6', dark: '#186E58', dot: '#186E58', border: '#FFFFFF', text: '#101820', glow: 'rgba(131,235,208,0.34)' },
];

export function getEnemyTier(level) {
  const lvl = Math.max(1, level);
  if (lvl <= 2) return { tier: 1, label: 'Scout', color: '#6EE7B7' };
  if (lvl <= 5) return { tier: 2, label: 'Veteran', color: '#66E3FF' };
  if (lvl <= 9) return { tier: 3, label: 'Elite', color: '#FCD34D' };
  if (lvl <= 14) return { tier: 4, label: 'Warlord', color: '#FF99B0' };
  return { tier: 5, label: 'Overlord', color: '#C084FC' };
}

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

function polygonAreaAndCentroid(poly) {
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const p1 = poly[i];
    const p2 = poly[(i + 1) % n];
    const cross = p1.x * p2.y - p2.x * p1.y;
    area2 += cross;
    cx += (p1.x + p2.x) * cross;
    cy += (p1.y + p2.y) * cross;
  }
  const area = area2 * 0.5;
  if (Math.abs(area) < 1e-7) {
    let sx = 0;
    let sy = 0;
    for (const p of poly) {
      sx += p.x;
      sy += p.y;
    }
    return { area: 0, cx: sx / Math.max(1, n), cy: sy / Math.max(1, n) };
  }
  return {
    area: Math.abs(area),
    cx: cx / (6 * area),
    cy: cy / (6 * area),
  };
}

// Clip convex polygon to half-plane closer to siteA than siteB
function clipHalfPlane(poly, ax, ay, bx, by) {
  if (poly.length === 0) return [];
  const mx = (ax + bx) * 0.5;
  const my = (ay + by) * 0.5;
  const nx = ax - bx;
  const ny = ay - by;

  const isInside = (p) => (p.x - mx) * nx + (p.y - my) * ny >= 0;
  const intersect = (p1, p2) => {
    const d1 = (p1.x - mx) * nx + (p1.y - my) * ny;
    const d2 = (p2.x - mx) * nx + (p2.y - my) * ny;
    const denom = d1 - d2;
    if (Math.abs(denom) < 1e-9) return { x: p1.x, y: p1.y };
    const t = d1 / denom;
    return {
      x: p1.x + t * (p2.x - p1.x),
      y: p1.y + t * (p2.y - p1.y),
    };
  };

  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const curIn = isInside(cur);
    const prevIn = isInside(prev);
    if (curIn) {
      if (!prevIn) out.push(intersect(prev, cur));
      out.push(cur);
    } else if (prevIn) {
      out.push(intersect(prev, cur));
    }
  }
  return out;
}

function buildWorldHull(rng) {
  // Full-screen continent bounds inside [0.045..0.955] x [0.11..0.88] avoiding floating top/bottom HUD
  const pts = [
    { x: 0.13 + rng() * 0.04, y: 0.12 + rng() * 0.025 },
    { x: 0.50 + (rng() - 0.5) * 0.06, y: 0.105 + rng() * 0.02 },
    { x: 0.87 - rng() * 0.04, y: 0.12 + rng() * 0.025 },
    { x: 0.955 - rng() * 0.025, y: 0.36 + (rng() - 0.5) * 0.05 },
    { x: 0.95 - rng() * 0.025, y: 0.66 + (rng() - 0.5) * 0.05 },
    { x: 0.86 - rng() * 0.04, y: 0.87 - rng() * 0.025 },
    { x: 0.50 + (rng() - 0.5) * 0.06, y: 0.885 - rng() * 0.02 },
    { x: 0.14 + rng() * 0.04, y: 0.87 - rng() * 0.025 },
    { x: 0.045 + rng() * 0.025, y: 0.66 + (rng() - 0.5) * 0.05 },
    { x: 0.05 + rng() * 0.025, y: 0.35 + (rng() - 0.5) * 0.05 },
  ];
  return pts;
}

function buildVoronoiCells(sites, boundsPoly) {
  const cells = [];
  for (let i = 0; i < sites.length; i++) {
    let poly = boundsPoly.map((p) => ({ x: p.x, y: p.y }));
    for (let j = 0; j < sites.length; j++) {
      if (i === j) continue;
      poly = clipHalfPlane(poly, sites[i].x, sites[i].y, sites[j].x, sites[j].y);
      if (poly.length === 0) break;
    }
    const { area, cx, cy } = polygonAreaAndCentroid(poly);
    cells.push({ poly, area, cx, cy });
  }
  return cells;
}

function pointSegDistSq(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const len2 = vx * vx + vy * vy;
  let t = len2 > 1e-12 ? (wx * vx + wy * vy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const dx = px - (ax + t * vx);
  const dy = py - (ay + t * vy);
  return dx * dx + dy * dy;
}

function polygonsTouch(polyA, polyB) {
  let sharedPts = 0;
  const epsSq = 0.004 * 0.004;
  for (const va of polyA) {
    for (let j = 0; j < polyB.length; j++) {
      const b1 = polyB[j];
      const b2 = polyB[(j + 1) % polyB.length];
      if (pointSegDistSq(va.x, va.y, b1.x, b1.y, b2.x, b2.y) < epsSq) {
        sharedPts++;
        if (sharedPts >= 2) return true;
      }
    }
  }
  for (const vb of polyB) {
    for (let i = 0; i < polyA.length; i++) {
      const a1 = polyA[i];
      const a2 = polyA[(i + 1) % polyA.length];
      if (pointSegDistSq(vb.x, vb.y, a1.x, a1.y, a2.x, a2.y) < epsSq) {
        sharedPts++;
        if (sharedPts >= 2) return true;
      }
    }
  }
  return false;
}

export function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export const STATE_WAR_RELIC_TYPES = [
  { kind: 'compass', name: 'Tactical Compass', effectLabel: '+18% Speed (6s) & +12C', shape: 'compass', hex: '#00F5E9', secondary: '#2962FF', troopBonus: 0, speedSec: 6, coinBonus: 12 },
  { kind: 'shield', name: 'Bastion Aegis', effectLabel: '+15% Regen (6s) & +15C', shape: 'shield', hex: '#00CCFF', secondary: '#38BDF8', troopBonus: 0, regenSec: 6, coinBonus: 15 },
  { kind: 'crown', name: 'Imperial Signet', effectLabel: '+22 Coins Claimed', shape: 'crown', hex: '#FFE600', secondary: '#FF6B00', troopBonus: 0, coinBonus: 22 },
  { kind: 'crystal', name: 'Chrono Prism', effectLabel: '+16 Coins Claimed', shape: 'prism', hex: '#D438FF', secondary: '#00F5E9', allTroopBonus: 0, coinBonus: 16 },
];

export function getStateWarConfig(level) {
  const lvl = Math.max(1, level);
  const tierInfo = getEnemyTier(lvl);
  if (lvl === 1) {
    return {
      numStates: 8,
      numEnemies: 1,
      aiInterval: 2.05,
      playerRegenMult: 0.96,
      enemyRegenMult: 1.05,
      enemySpeedMult: 1.0,
      enemyDefenseMult: 1.0,
      playerStart: 14,
      enemyStart: 16,
      capitalBonus: 0,
      neutralMin: 5,
      neutralMax: 10,
      maxTroops: 85,
      enemyTier: tierInfo.tier,
      enemyTierLabel: tierInfo.label,
      enemyTierColor: tierInfo.color,
      difficultyLabel: 'Tactical',
    };
  }
  if (lvl === 2) {
    return {
      numStates: 9,
      numEnemies: 2,
      aiInterval: 1.82,
      playerRegenMult: 0.94,
      enemyRegenMult: 1.1,
      enemySpeedMult: 1.05,
      enemyDefenseMult: 1.03,
      playerStart: 14,
      enemyStart: 18,
      capitalBonus: 2,
      neutralMin: 6,
      neutralMax: 12,
      maxTroops: 90,
      enemyTier: tierInfo.tier,
      enemyTierLabel: tierInfo.label,
      enemyTierColor: tierInfo.color,
      difficultyLabel: 'Challenging',
    };
  }
  if (lvl === 3) {
    return {
      numStates: 10,
      numEnemies: 2,
      aiInterval: 1.62,
      playerRegenMult: 0.92,
      enemyRegenMult: 1.15,
      enemySpeedMult: 1.1,
      enemyDefenseMult: 1.06,
      playerStart: 15,
      enemyStart: 20,
      capitalBonus: 4,
      neutralMin: 7,
      neutralMax: 14,
      maxTroops: 95,
      enemyTier: tierInfo.tier,
      enemyTierLabel: tierInfo.label,
      enemyTierColor: tierInfo.color,
      difficultyLabel: 'Hard',
    };
  }
  const extraStates = Math.min(8, Math.floor((lvl - 3) / 2));
  const numEnemies = lvl >= 10 ? 4 : lvl >= 5 ? 3 : 2;
  const diffLabel =
    lvl >= 15 ? 'Overlord' : lvl >= 10 ? 'Warlord' : lvl >= 6 ? 'Elite' : 'Hard';
  return {
    numStates: Math.min(18, 10 + extraStates),
    numEnemies,
    aiInterval: Math.max(0.78, 1.58 - (lvl - 3) * 0.055),
    playerRegenMult: 0.92,
    enemyRegenMult: Math.min(1.48, 1.15 + (lvl - 3) * 0.02),
    enemySpeedMult: Math.min(1.38, 1.1 + (lvl - 3) * 0.02),
    enemyDefenseMult: Math.min(1.24, 1.06 + (lvl - 3) * 0.012),
    playerStart: 15 + Math.min(6, Math.floor(lvl / 6)),
    enemyStart: Math.min(38, 20 + Math.floor((lvl - 3) * 1.15)),
    capitalBonus: Math.min(14, 4 + Math.floor((lvl - 3) * 0.7)),
    neutralMin: 6 + Math.min(6, Math.floor(lvl / 4)),
    neutralMax: Math.min(24, 14 + Math.floor((lvl - 3) * 0.65)),
    maxTroops: Math.min(130, 95 + Math.floor(lvl / 3) * 5),
    enemyTier: tierInfo.tier,
    enemyTierLabel: tierInfo.label,
    enemyTierColor: tierInfo.color,
    difficultyLabel: diffLabel,
  };
}

export function generateStateWarLevel(level) {
  const cfg = getStateWarConfig(level);
  const rng = mulberry32(918273 + level * 7919);
  const boundsPoly = buildWorldHull(rng);

  // Stratified grid seed placement for well-proportioned full-screen states
  const cols = Math.ceil(Math.sqrt(cfg.numStates * 0.92));
  const rows = Math.ceil(cfg.numStates / cols);
  const slots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({ r, c });
    }
  }
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }

  let sites = [];
  for (let i = 0; i < cfg.numStates; i++) {
    const sl = slots[i];
    const x = 0.09 + ((sl.c + 0.2 + rng() * 0.6) / cols) * 0.82;
    const y = 0.14 + ((sl.r + 0.2 + rng() * 0.6) / rows) * 0.72;
    sites.push({ x, y });
  }

  // 2 passes of Lloyd relaxation so every polygon has clean proportions
  let cells = buildVoronoiCells(sites, boundsPoly);
  for (let pass = 0; pass < 2; pass++) {
    sites = cells.map((cell, idx) =>
      cell.poly.length >= 3 ? { x: cell.cx, y: cell.cy } : sites[idx]
    );
    cells = buildVoronoiCells(sites, boundsPoly);
  }

  const states = cells.map((cell, id) => {
    // Slightly inset polygon for crisp coastline separation
    const shrink = 0.038;
    const poly = cell.poly.map((p) => ({
      x: p.x + (cell.cx - p.x) * shrink,
      y: p.y + (cell.cy - p.y) * shrink,
    }));
    const regenBase = 0.38 + Math.min(0.18, Math.sqrt(Math.max(0.01, cell.area)) * 0.6);
    return {
      id,
      cx: cell.cx,
      cy: cell.cy,
      rawPoly: cell.poly,
      poly,
      neighbors: [],
      owner: 0,
      troops: cfg.neutralMin + Math.floor(rng() * (cfg.neutralMax - cfg.neutralMin + 1)),
      regenBase,
      maxTroops: cfg.maxTroops,
      isCapital: false,
      fortLevel: 0,
      captureFlash: 0,
      pulseAnim: 0,
    };
  });

  // Compute adjacency graph from Voronoi touching boundaries
  for (let i = 0; i < states.length; i++) {
    for (let j = i + 1; j < states.length; j++) {
      if (polygonsTouch(states[i].rawPoly, states[j].rawPoly)) {
        states[i].neighbors.push(j);
        states[j].neighbors.push(i);
      }
    }
  }

  // Guarantee single connected graph
  const visited = new Set([0]);
  const queue = [0];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const nb of states[cur].neighbors) {
      if (!visited.has(nb)) {
        visited.add(nb);
        queue.push(nb);
      }
    }
  }
  while (visited.size < states.length) {
    let bestU = -1;
    let bestV = -1;
    let bestDist = Infinity;
    for (const u of visited) {
      for (let v = 0; v < states.length; v++) {
        if (visited.has(v)) continue;
        const d = Math.hypot(states[u].cx - states[v].cx, states[u].cy - states[v].cy);
        if (d < bestDist) {
          bestDist = d;
          bestU = u;
          bestV = v;
        }
      }
    }
    if (bestU >= 0 && bestV >= 0) {
      states[bestU].neighbors.push(bestV);
      states[bestV].neighbors.push(bestU);
      visited.add(bestV);
      const bfs = [bestV];
      while (bfs.length > 0) {
        const cur = bfs.shift();
        for (const nb of states[cur].neighbors) {
          if (!visited.has(nb)) {
            visited.add(nb);
            bfs.push(nb);
          }
        }
      }
    } else {
      break;
    }
  }

  // Pick Player start state (prefer lower-left / bottom quadrant for ergonomic thumb start)
  let playerIdx = 0;
  let bestPlayerScore = Infinity;
  for (let i = 0; i < states.length; i++) {
    const s = states[i];
    const score = s.cx * 0.7 + (1 - s.cy) * 1.1;
    if (score < bestPlayerScore) {
      bestPlayerScore = score;
      playerIdx = i;
    }
  }
  states[playerIdx].owner = 1;
  states[playerIdx].troops = cfg.playerStart;
  states[playerIdx].isCapital = true;

  // Pick Enemy AI starts using greedy farthest-point placement
  const taken = [playerIdx];
  for (let e = 0; e < cfg.numEnemies; e++) {
    let bestIdx = -1;
    let bestMinD = -1;
    for (let i = 0; i < states.length; i++) {
      if (taken.includes(i)) continue;
      let minD = Infinity;
      for (const t of taken) {
        const d = Math.hypot(states[i].cx - states[t].cx, states[i].cy - states[t].cy);
        if (d < minD) minD = d;
      }
      if (minD > bestMinD) {
        bestMinD = minD;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      taken.push(bestIdx);
      const facOwner = e + 2;
      states[bestIdx].owner = facOwner;
      const isPrimaryBoss = e === 0;
      const capExtra = isPrimaryBoss ? cfg.capitalBonus : Math.floor(cfg.capitalBonus * 0.5);
      states[bestIdx].troops = cfg.enemyStart + capExtra;
      states[bestIdx].isCapital = true;
      states[bestIdx].fortLevel = isPrimaryBoss
        ? Math.min(3, Math.ceil(cfg.enemyTier * 0.7))
        : cfg.enemyTier >= 3
        ? Math.min(2, cfg.enemyTier - 2)
        : 0;
    }
  }

  // Clean up temporary rawPoly
  for (const s of states) {
    delete s.rawPoly;
  }

  // Spawn 3-4 glowing Tactical Artifacts across neutral & contested states
  const candidates = states
    .filter((s) => s.owner !== 1)
    .sort((a, b) => (a.owner === 0 ? 0 : 1) - (b.owner === 0 ? 0 : 1));
  const relicGoal = Math.min(candidates.length, states.length >= 9 ? 4 : 3);
  const mapArtifacts = [];
  for (let i = 0; i < relicGoal; i++) {
    const target = candidates[Math.floor((i * candidates.length) / Math.max(1, relicGoal))];
    if (!target || mapArtifacts.some((a) => a.stateId === target.id)) continue;
    const tpl = STATE_WAR_RELIC_TYPES[(level + i) % STATE_WAR_RELIC_TYPES.length];
    mapArtifacts.push({
      id: `sw_art_${level}_${i}`,
      stateId: target.id,
      ...tpl,
      collected: false,
      pulsePhase: rng() * Math.PI * 2,
    });
  }

  return {
    states,
    config: cfg,
    boundsPoly,
    mapArtifacts,
  };
}

export function getStateWarStats(states) {
  const total = states.length;
  let playerCount = 0;
  let enemyCount = 0;
  let neutralCount = 0;
  let playerTroops = 0;
  const activeEnemies = new Set();

  for (const s of states) {
    if (s.owner === 1) {
      playerCount++;
      playerTroops += Math.floor(s.troops);
    } else if (s.owner === 0) {
      neutralCount++;
    } else {
      enemyCount++;
      activeEnemies.add(s.owner);
    }
  }

  return {
    total,
    playerCount,
    enemyCount,
    neutralCount,
    playerTroops,
    activeEnemies: Array.from(activeEnemies),
    pct: Math.round((playerCount / Math.max(1, total)) * 100),
    won: playerCount === total && total > 0,
  };
}

export function computeEnemyAiMove(states, marches, enemyOwner, level, mapArtifacts = []) {
  const sendRatio = level >= 10 ? 0.68 : level >= 4 ? 0.63 : 0.58;
  const minTroops = level >= 6 ? 3 : 4;
  const owned = states.filter((s) => s.owner === enemyOwner && Math.floor(s.troops) >= minTroops);
  if (owned.length === 0) return null;

  const relicStateIds = new Set(
    (mapArtifacts || []).filter((a) => !a.collected).map((a) => a.stateId)
  );

  let bestMove = null;
  let bestScore = -Infinity;

  for (const src of owned) {
    const sendAmt = Math.max(1, Math.floor(src.troops * sendRatio));
    for (const nbId of src.neighbors) {
      const dst = states[nbId];
      if (!dst) continue;

      if (dst.owner === enemyOwner) {
        // Smart interior-to-border reinforcement
        const srcHasHostileNeighbor = src.neighbors.some((id) => states[id].owner !== enemyOwner);
        const dstHasHostileNeighbor = dst.neighbors.some((id) => states[id].owner !== enemyOwner);
        if (!srcHasHostileNeighbor && dstHasHostileNeighbor && src.troops >= (level >= 5 ? 7 : 9)) {
          const score = 16 + (src.troops - dst.troops) * 0.55;
          if (score > bestScore) {
            bestScore = score;
            bestMove = { fromId: src.id, toId: dst.id, amount: sendAmt };
          }
        }
        continue;
      }

      // Evaluate attacking neutral, player, or rival state
      const incomingFriendly = marches
        .filter((m) => m.toId === dst.id && m.owner === enemyOwner)
        .reduce((acc, m) => acc + m.amount, 0);
      const effectiveSend = sendAmt + incomingFriendly;
      const margin = effectiveSend - dst.troops;
      const minMargin = level >= 8 ? 0.4 : level >= 3 ? 0.9 : 1.5;
      if (margin < minMargin) continue;

      let score = margin * 2.5;
      if (relicStateIds.has(dst.id)) score += 10;
      if (dst.owner === 0) score += 14;
      else if (dst.owner === 1) score += level >= 5 ? 18 : level >= 3 ? 13 : 7;
      else score += 9;

      // Punish exposed weak player bases aggressively
      if (dst.owner === 1 && dst.troops <= 8) score += 8;

      if (score > bestScore) {
        bestScore = score;
        bestMove = { fromId: src.id, toId: dst.id, amount: sendAmt };
      }
    }
  }

  // Relentless pressure push on excess troops (tighter threshold at higher levels)
  const pressureCap = Math.max(12, 20 - Math.floor(level * 0.6));
  if (!bestMove) {
    let fallbackScore = -Infinity;
    for (const src of owned) {
      if (src.troops < pressureCap) continue;
      const sendAmt = Math.max(1, Math.floor(src.troops * sendRatio));
      for (const nbId of src.neighbors) {
        const dst = states[nbId];
        if (!dst || dst.owner === enemyOwner) continue;
        const score = sendAmt - dst.troops + (dst.owner === 1 ? 6 : 2);
        if (score > fallbackScore) {
          fallbackScore = score;
          bestMove = { fromId: src.id, toId: dst.id, amount: sendAmt };
        }
      }
    }
  }

  return bestMove;
}

export function findBestPlayerAttackHint(states) {
  const playerStates = states.filter((s) => s.owner === 1 && Math.floor(s.troops) >= 2);
  if (playerStates.length === 0) return null;

  let best = null;
  let bestScore = -Infinity;
  for (const src of playerStates) {
    const sendAmt = Math.max(1, Math.floor(src.troops) - 1);
    for (const nbId of src.neighbors) {
      const dst = states[nbId];
      if (!dst || dst.owner === 1) continue;
      const margin = sendAmt - dst.troops;
      const score = margin * 2.5 + (dst.owner === 0 ? 12 : 16);
      if (score > bestScore) {
        bestScore = score;
        best = { fromId: src.id, toId: dst.id };
      }
    }
  }
  // Fallback: reinforce front-line state if no winning enemy/neutral attack
  if (!best) {
    for (const src of playerStates) {
      for (const nbId of src.neighbors) {
        const dst = states[nbId];
        if (dst && dst.owner === 1 && dst.neighbors.some((id) => states[id].owner !== 1)) {
          return { fromId: src.id, toId: dst.id };
        }
      }
    }
  }
  return best;
}
