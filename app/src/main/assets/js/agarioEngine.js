// 60 FPS Agar.io Bio-Cell Arena Simulation Engine (pure JS, zero DOM dependencies)

export const AGARIO_CELL_COLORS = [
  { id: 0, name: 'Aurora Cyan', hex: '#00F5E9', light: '#B0FFF9', dark: '#006E6A', core: '#00FF9D', glow: 'rgba(0,245,233,0.62)' },
  { id: 1, name: 'Hyper Crimson', hex: '#FF1E56', light: '#FFA6BE', dark: '#8A0026', core: '#FF6B93', glow: 'rgba(255,30,86,0.58)' },
  { id: 2, name: 'Solar Blaze', hex: '#FF7A00', light: '#FFD499', dark: '#943B00', core: '#FFE600', glow: 'rgba(255,122,0,0.58)' },
  { id: 3, name: 'Ultraviolet', hex: '#D438FF', light: '#F5B8FF', dark: '#670699', core: '#FF5CE5', glow: 'rgba(212,56,255,0.58)' },
  { id: 4, name: 'Electric Cobalt', hex: '#2979FF', light: '#9EC5FF', dark: '#083299', core: '#00CCFF', glow: 'rgba(41,121,255,0.60)' },
  { id: 5, name: 'Bio Lime', hex: '#84FF00', light: '#DCFFA6', dark: '#2E7D00', core: '#00FF9D', glow: 'rgba(132,255,0,0.55)' },
  { id: 6, name: 'Plasma Magenta', hex: '#FF2EA6', light: '#FFB5E4', dark: '#910556', core: '#FF8AD4', glow: 'rgba(255,46,166,0.58)' },
  { id: 7, name: 'Supernova Gold', hex: '#FFE600', light: '#FFFBB8', dark: '#9E7300', core: '#FFA200', glow: 'rgba(255,230,0,0.58)' },
];

const BOT_NAMES = [
  'Nova', 'Vortex', 'Apex', 'Titan', 'Prism', 'Pulse',
  'Orion', 'Helix', 'Flux', 'Blitz', 'Quasar', 'Zephyr',
  'Drifter', 'Specter',
];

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

export function massToRadius(mass) {
  return 11.5 + Math.sqrt(Math.max(8, mass)) * 2.48;
}

export function getAgarioConfig(level) {
  const lvl = Math.max(1, Math.floor(level));
  if (lvl === 1) {
    return {
      arenaSize: 1550,
      targetMass: 160,
      botCount: 5,
      virusCount: 5,
      foodCount: 120,
      botMinMass: 20,
      botMaxMass: 42,
      botAggression: 0.55,
      difficultyLabel: 'Easy',
    };
  }
  if (lvl === 2) {
    return {
      arenaSize: 1850,
      targetMass: 250,
      botCount: 7,
      virusCount: 8,
      foodCount: 145,
      botMinMass: 24,
      botMaxMass: 64,
      botAggression: 0.72,
      difficultyLabel: 'Medium',
    };
  }
  if (lvl === 3) {
    return {
      arenaSize: 2150,
      targetMass: 360,
      botCount: 10,
      virusCount: 11,
      foodCount: 170,
      botMinMass: 28,
      botMaxMass: 90,
      botAggression: 0.88,
      difficultyLabel: 'Hard',
    };
  }
  return {
    arenaSize: Math.min(2650, 2150 + Math.floor((lvl - 3) * 28)),
    targetMass: Math.min(1200, 380 + (lvl - 3) * 30),
    botCount: Math.min(14, 10 + Math.floor((lvl - 3) / 3)),
    virusCount: Math.min(16, 11 + Math.floor((lvl - 3) / 4)),
    foodCount: Math.min(210, 170 + Math.floor((lvl - 3) * 3)),
    botMinMass: Math.min(55, 28 + Math.floor((lvl - 3) * 1.5)),
    botMaxMass: Math.min(170, 90 + Math.floor((lvl - 3) * 5)),
    botAggression: Math.min(1.18, 0.9 + (lvl - 3) * 0.015),
    difficultyLabel: lvl >= 6 ? 'Extreme' : 'Hard',
  };
}

function makeFoodPellet(id, arenaSize, randFn) {
  const pad = 42;
  const x = pad + randFn() * (arenaSize - pad * 2);
  const y = pad + randFn() * (arenaSize - pad * 2);
  const big = randFn() < 0.14;
  return {
    id,
    x,
    y,
    mass: big ? 4.2 : 2.2,
    r: big ? 8.2 : 5.4,
    colorIdx: Math.floor(randFn() * AGARIO_CELL_COLORS.length),
    phase: randFn() * Math.PI * 2,
  };
}

function makeVirus(id, arenaSize, playerX, playerY, randFn) {
  let x = arenaSize * 0.5;
  let y = arenaSize * 0.5;
  for (let tries = 0; tries < 14; tries++) {
    x = 120 + randFn() * (arenaSize - 240);
    y = 120 + randFn() * (arenaSize - 240);
    if (Math.hypot(x - playerX, y - playerY) > 220) break;
  }
  const mass = 62;
  return {
    id,
    x,
    y,
    mass,
    r: massToRadius(mass),
    rot: randFn() * Math.PI * 2,
    pulse: randFn() * Math.PI * 2,
  };
}

function makeBotCell(nextId, ownerId, name, arenaSize, mass, colorIdx, playerX, playerY, randFn) {
  let x = arenaSize * 0.5;
  let y = arenaSize * 0.5;
  for (let tries = 0; tries < 16; tries++) {
    x = 110 + randFn() * (arenaSize - 220);
    y = 110 + randFn() * (arenaSize - 220);
    if (Math.hypot(x - playerX, y - playerY) > 260) break;
  }
  const ang = randFn() * Math.PI * 2;
  return {
    id: nextId,
    ownerId,
    isPlayer: false,
    name,
    x,
    y,
    vx: 0,
    vy: 0,
    impulseX: 0,
    impulseY: 0,
    dirX: Math.cos(ang),
    dirY: Math.sin(ang),
    mass,
    r: massToRadius(mass),
    colorIdx,
    mergeTimer: 0,
    aiTimer: randFn() * 0.35,
    eatFlash: 0,
    phase: randFn() * Math.PI * 2,
  };
}

export function generateAgarioLevel(level) {
  const cfg = getAgarioConfig(level);
  const rng = mulberry32(417293 + level * 6131);
  let nextId = 1;
  const center = cfg.arenaSize * 0.5;

  const startMass = 36;
  const cells = [
    {
      id: nextId++,
      ownerId: 'player',
      isPlayer: true,
      name: 'YOU',
      x: center,
      y: center,
      vx: 0,
      vy: 0,
      impulseX: 0,
      impulseY: 0,
      dirX: 1,
      dirY: 0,
      mass: startMass,
      r: massToRadius(startMass),
      colorIdx: 0,
      mergeTimer: 0,
      aiTimer: 0,
      eatFlash: 0,
      phase: 0,
    },
  ];

  for (let i = 0; i < cfg.botCount; i++) {
    const mass = cfg.botMinMass + rng() * (cfg.botMaxMass - cfg.botMinMass);
    const colorIdx = 1 + (i % (AGARIO_CELL_COLORS.length - 1));
    const botName = BOT_NAMES[i % BOT_NAMES.length];
    cells.push(
      makeBotCell(nextId++, `bot_${i}`, botName, cfg.arenaSize, mass, colorIdx, center, center, rng)
    );
  }

  const foods = [];
  for (let i = 0; i < cfg.foodCount; i++) {
    foods.push(makeFoodPellet(nextId++, cfg.arenaSize, rng));
  }

  const viruses = [];
  for (let i = 0; i < cfg.virusCount; i++) {
    viruses.push(makeVirus(nextId++, cfg.arenaSize, center, center, rng));
  }

  return {
    level,
    config: cfg,
    arenaSize: cfg.arenaSize,
    targetMass: cfg.targetMass,
    cells,
    foods,
    viruses,
    ejects: [],
    nextId,
    rngSeed: (level * 9301 + 49297) >>> 0,
    camX: center,
    camY: center,
    camZoom: 1,
    aimDirX: 1,
    aimDirY: 0,
    aimPower: 0,
    playerTotalMass: startMass,
    maxMassReached: startMass,
    rank: 1,
    totalCompetitors: cfg.botCount + 1,
    kills: 0,
    won: false,
    lost: false,
  };
}

function fastRand(state) {
  state.rngSeed = (state.rngSeed * 1664525 + 1013904223) >>> 0;
  return state.rngSeed / 4294967296;
}

export function getAgarioStats(state) {
  const massByOwner = new Map();
  let playerMass = 0;
  let playerCells = 0;

  for (const c of state.cells) {
    massByOwner.set(c.ownerId, (massByOwner.get(c.ownerId) || 0) + c.mass);
    if (c.isPlayer) {
      playerMass += c.mass;
      playerCells++;
    }
  }

  const leaderboard = [];
  for (const [ownerId, totalMass] of massByOwner.entries()) {
    const sample = state.cells.find((c) => c.ownerId === ownerId);
    leaderboard.push({
      ownerId,
      name: sample ? sample.name : ownerId,
      isPlayer: ownerId === 'player',
      colorIdx: sample ? sample.colorIdx : 0,
      mass: Math.round(totalMass),
    });
  }
  leaderboard.sort((a, b) => b.mass - a.mass);

  const playerRankIdx = leaderboard.findIndex((entry) => entry.isPlayer);
  return {
    playerMass: Math.round(playerMass),
    playerCells,
    targetMass: state.targetMass,
    pct: Math.min(100, Math.round((playerMass / Math.max(1, state.targetMass)) * 100)),
    rank: playerRankIdx >= 0 ? playerRankIdx + 1 : leaderboard.length + 1,
    totalCompetitors: Math.max(1, leaderboard.length),
    leaderboard: leaderboard.slice(0, 5),
  };
}

export function splitAgarioPlayer(state, dirX, dirY) {
  const playerCells = state.cells.filter((c) => c.isPlayer);
  if (playerCells.length === 0 || playerCells.length >= 8) return { splitCount: 0 };

  let nx = Number.isFinite(dirX) ? dirX : state.aimDirX;
  let ny = Number.isFinite(dirY) ? dirY : state.aimDirY;
  const len = Math.hypot(nx, ny);
  if (len > 0.01) {
    nx /= len;
    ny /= len;
  } else {
    nx = 1;
    ny = 0;
  }

  let availableSlots = 8 - playerCells.length;
  let splitCount = 0;
  const spawned = [];

  for (const cell of playerCells) {
    if (availableSlots <= 0) break;
    if (cell.mass < 36) continue;
    const half = cell.mass * 0.5;
    cell.mass = half;
    cell.r = massToRadius(half);
    cell.mergeTimer = 8.5;

    const childR = massToRadius(half);
    const launchSpeed = 520 + Math.min(200, childR * 2.2);
    spawned.push({
      id: state.nextId++,
      ownerId: 'player',
      isPlayer: true,
      name: 'YOU',
      x: Math.max(childR, Math.min(state.arenaSize - childR, cell.x + nx * (cell.r * 0.85))),
      y: Math.max(childR, Math.min(state.arenaSize - childR, cell.y + ny * (cell.r * 0.85))),
      vx: nx * 160,
      vy: ny * 160,
      impulseX: nx * launchSpeed,
      impulseY: ny * launchSpeed,
      dirX: nx,
      dirY: ny,
      mass: half,
      r: childR,
      colorIdx: cell.colorIdx,
      mergeTimer: 8.5,
      aiTimer: 0,
      eatFlash: 0.4,
      phase: fastRand(state) * Math.PI * 2,
    });
    availableSlots--;
    splitCount++;
  }

  if (spawned.length > 0) {
    state.cells.push(...spawned);
  }
  return { splitCount };
}

export function ejectAgarioMass(state, dirX, dirY) {
  const playerCells = state.cells.filter((c) => c.isPlayer);
  if (playerCells.length === 0) return { ejectCount: 0 };

  let nx = Number.isFinite(dirX) ? dirX : state.aimDirX;
  let ny = Number.isFinite(dirY) ? dirY : state.aimDirY;
  const len = Math.hypot(nx, ny);
  if (len > 0.01) {
    nx /= len;
    ny /= len;
  } else {
    nx = 1;
    ny = 0;
  }

  let ejectCount = 0;
  for (const cell of playerCells) {
    if (cell.mass < 28) continue;
    cell.mass -= 14;
    cell.r = massToRadius(cell.mass);
    const orbR = 11;
    state.ejects.push({
      id: state.nextId++,
      x: Math.max(orbR, Math.min(state.arenaSize - orbR, cell.x + nx * (cell.r + 8))),
      y: Math.max(orbR, Math.min(state.arenaSize - orbR, cell.y + ny * (cell.r + 8))),
      vx: nx * 620,
      vy: ny * 620,
      mass: 12,
      r: orbR,
      colorIdx: cell.colorIdx,
      age: 0,
    });
    ejectCount++;
  }
  return { ejectCount };
}

export function reviveAgarioPlayer(state, bonusMass = 48) {
  const center = state.arenaSize * 0.5;
  let bestX = center;
  let bestY = center;
  for (let tries = 0; tries < 18; tries++) {
    const cx = 160 + fastRand(state) * (state.arenaSize - 320);
    const cy = 160 + fastRand(state) * (state.arenaSize - 320);
    let safe = true;
    for (const c of state.cells) {
      if (!c.isPlayer && c.mass > bonusMass && Math.hypot(c.x - cx, c.y - cy) < c.r + 160) {
        safe = false;
        break;
      }
    }
    if (safe) {
      bestX = cx;
      bestY = cy;
      break;
    }
  }

  state.cells.push({
    id: state.nextId++,
    ownerId: 'player',
    isPlayer: true,
    name: 'YOU',
    x: bestX,
    y: bestY,
    vx: 0,
    vy: 0,
    impulseX: 0,
    impulseY: 0,
    dirX: 1,
    dirY: 0,
    mass: bonusMass,
    r: massToRadius(bonusMass),
    colorIdx: 0,
    mergeTimer: 0,
    aiTimer: 0,
    eatFlash: 0.9,
    phase: 0,
  });
  state.lost = false;
  state.won = false;
}

function updateBotSteering(bot, state) {
  let steerX = 0;
  let steerY = 0;
  let threatFound = false;

  // 1. Flee larger threats & hunt smaller prey
  let bestPreyScore = -Infinity;
  let preyDx = 0;
  let preyDy = 0;

  for (const other of state.cells) {
    if (other.ownerId === bot.ownerId) continue;
    const dx = other.x - bot.x;
    const dy = other.y - bot.y;
    const d = Math.hypot(dx, dy);
    if (d < 1 || d > 520) continue;

    if (other.mass > bot.mass * 1.18) {
      // Dangerous predator
      const weight = (520 - d) / 520;
      steerX -= (dx / d) * weight * 3.4;
      steerY -= (dy / d) * weight * 3.4;
      threatFound = true;
    } else if (bot.mass > other.mass * 1.2) {
      // Delicious smaller cell
      const score = ((other.mass * 1.8) / (d + 40)) * state.config.botAggression;
      if (score > bestPreyScore) {
        bestPreyScore = score;
        preyDx = dx / d;
        preyDy = dy / d;
      }
    }
  }

  // 2. Avoid viruses when larger than them
  for (const v of state.viruses) {
    if (bot.mass <= v.mass * 1.12) continue;
    const dx = v.x - bot.x;
    const dy = v.y - bot.y;
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < bot.r + v.r + 95) {
      steerX -= (dx / d) * 2.5;
      steerY -= (dy / d) * 2.5;
    }
  }

  // 3. Seek nearest rich food/eject if no immediate threat or strong prey
  if (bestPreyScore > 0.08 && !threatFound) {
    steerX += preyDx * 1.65;
    steerY += preyDy * 1.65;
  } else if (!threatFound) {
    let bestFoodDist = Infinity;
    let fx = 0;
    let fy = 0;
    const sampleStep = Math.max(1, Math.floor(state.foods.length / 26));
    for (let i = 0; i < state.foods.length; i += sampleStep) {
      const f = state.foods[i];
      const d = Math.hypot(f.x - bot.x, f.y - bot.y);
      const weighted = d / (f.mass > 3 ? 1.5 : 1);
      if (weighted < bestFoodDist) {
        bestFoodDist = weighted;
        fx = f.x - bot.x;
        fy = f.y - bot.y;
      }
    }
    const fl = Math.hypot(fx, fy);
    if (fl > 1) {
      steerX += (fx / fl) * 1.25;
      steerY += (fy / fl) * 1.25;
    }
  }

  // 4. Gently steer away from arena edges
  const margin = 150;
  if (bot.x < margin) steerX += (margin - bot.x) / margin * 1.8;
  if (bot.x > state.arenaSize - margin) steerX -= (bot.x - (state.arenaSize - margin)) / margin * 1.8;
  if (bot.y < margin) steerY += (margin - bot.y) / margin * 1.8;
  if (bot.y > state.arenaSize - margin) steerY -= (bot.y - (state.arenaSize - margin)) / margin * 1.8;

  const sl = Math.hypot(steerX, steerY);
  if (sl > 0.01) {
    bot.dirX = steerX / sl;
    bot.dirY = steerY / sl;
  }
}

export function stepAgarioSimulation(state, dt, input = {}) {
  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  const events = {
    ateFood: 0,
    absorbedCell: 0,
    playerKill: 0,
    virusPop: 0,
    wonNow: false,
    lostNow: false,
  };

  if (state.won || state.lost) return events;

  const dirX = Number.isFinite(input.dirX) ? input.dirX : state.aimDirX;
  const dirY = Number.isFinite(input.dirY) ? input.dirY : state.aimDirY;
  const power = Math.max(0, Math.min(1, Number.isFinite(input.power) ? input.power : state.aimPower));
  state.aimDirX = dirX;
  state.aimDirY = dirY;
  state.aimPower = power;

  // 1. Update velocities & positions for all cells
  for (const cell of state.cells) {
    if (cell.eatFlash > 0) cell.eatFlash = Math.max(0, cell.eatFlash - safeDt * 2.2);
    if (cell.mergeTimer > 0) cell.mergeTimer = Math.max(0, cell.mergeTimer - safeDt);

    if (cell.isPlayer) {
      cell.dirX = dirX;
      cell.dirY = dirY;
    } else {
      cell.aiTimer -= safeDt;
      if (cell.aiTimer <= 0) {
        cell.aiTimer = 0.22 + fastRand(state) * 0.22;
        updateBotSteering(cell, state);
      }
    }

    const baseSpeed = 278 / Math.pow(Math.max(18, cell.mass) / 30, 0.34);
    const moveScale = cell.isPlayer ? power : 0.88;
    const targetVx = cell.dirX * baseSpeed * moveScale;
    const targetVy = cell.dirY * baseSpeed * moveScale;

    const blend = Math.min(1, safeDt * 10);
    cell.vx += (targetVx - cell.vx) * blend;
    cell.vy += (targetVy - cell.vy) * blend;

    // Decay launch impulse
    cell.impulseX *= Math.pow(0.04, safeDt);
    cell.impulseY *= Math.pow(0.04, safeDt);

    cell.x += (cell.vx + cell.impulseX) * safeDt;
    cell.y += (cell.vy + cell.impulseY) * safeDt;

    // Gentle high-mass metabolism decay above 150 mass
    if (cell.mass > 150) {
      cell.mass -= cell.mass * 0.0022 * safeDt;
    }

    cell.r = massToRadius(cell.mass);
    if (cell.x < cell.r) {
      cell.x = cell.r;
      cell.impulseX = Math.abs(cell.impulseX) * 0.4;
    } else if (cell.x > state.arenaSize - cell.r) {
      cell.x = state.arenaSize - cell.r;
      cell.impulseX = -Math.abs(cell.impulseX) * 0.4;
    }
    if (cell.y < cell.r) {
      cell.y = cell.r;
      cell.impulseY = Math.abs(cell.impulseY) * 0.4;
    } else if (cell.y > state.arenaSize - cell.r) {
      cell.y = state.arenaSize - cell.r;
      cell.impulseY = -Math.abs(cell.impulseY) * 0.4;
    }
  }

  // 2. Sibling cell repulsion (while mergeTimer > 0) & re-merging (when mergeTimer <= 0)
  const deadIds = new Set();
  for (let i = 0; i < state.cells.length; i++) {
    const a = state.cells[i];
    if (deadIds.has(a.id)) continue;
    for (let j = i + 1; j < state.cells.length; j++) {
      const b = state.cells[j];
      if (deadIds.has(b.id) || a.ownerId !== b.ownerId) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minD = a.r + b.r;
      if (a.mergeTimer <= 0 && b.mergeTimer <= 0) {
        if (d < minD * 0.72) {
          // Merge smaller into larger
          const keep = a.mass >= b.mass ? a : b;
          const drop = a.mass >= b.mass ? b : a;
          keep.mass += drop.mass;
          keep.r = massToRadius(keep.mass);
          keep.eatFlash = 0.65;
          deadIds.add(drop.id);
        } else if (d < minD * 1.8) {
          // Gentle attraction toward sibling center when ready to merge
          const nx = dx / Math.max(0.01, d);
          const ny = dy / Math.max(0.01, d);
          a.x += nx * 42 * safeDt;
          a.y += ny * 42 * safeDt;
          b.x -= nx * 42 * safeDt;
          b.y -= ny * 42 * safeDt;
        }
      } else if (d < minD && d > 0.001) {
        const push = (minD - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }

  // 3. Ejected orbs motion & consumption
  const activeEjects = [];
  for (const orb of state.ejects) {
    orb.age += safeDt;
    orb.vx *= Math.pow(0.05, safeDt);
    orb.vy *= Math.pow(0.05, safeDt);
    orb.x = Math.max(orb.r, Math.min(state.arenaSize - orb.r, orb.x + orb.vx * safeDt));
    orb.y = Math.max(orb.r, Math.min(state.arenaSize - orb.r, orb.y + orb.vy * safeDt));

    let eaten = false;
    if (orb.age > 0.14) {
      for (const c of state.cells) {
        if (deadIds.has(c.id)) continue;
        if (Math.hypot(c.x - orb.x, c.y - orb.y) < c.r + orb.r * 0.35) {
          c.mass += orb.mass;
          c.r = massToRadius(c.mass);
          c.eatFlash = Math.max(c.eatFlash, 0.35);
          if (c.isPlayer) events.ateFood++;
          eaten = true;
          break;
        }
      }
    }
    if (!eaten && orb.age < 26) activeEjects.push(orb);
  }
  state.ejects = activeEjects;

  // 4. Food pellet eating & replenishment
  for (let i = state.foods.length - 1; i >= 0; i--) {
    const f = state.foods[i];
    for (const c of state.cells) {
      if (deadIds.has(c.id)) continue;
      const dx = c.x - f.x;
      const dy = c.y - f.y;
      const reach = c.r + f.r * 0.4;
      if (dx * dx + dy * dy <= reach * reach) {
        c.mass += f.mass;
        c.r = massToRadius(c.mass);
        c.eatFlash = Math.max(c.eatFlash, 0.25);
        if (c.isPlayer) events.ateFood++;
        // Recycle pellet instantly in place of array splice/alloc churn
        state.foods[i] = makeFoodPellet(state.nextId++, state.arenaSize, () => fastRand(state));
        break;
      }
    }
  }

  // 5. Predator-prey cell absorption
  for (let i = 0; i < state.cells.length; i++) {
    const a = state.cells[i];
    if (deadIds.has(a.id)) continue;
    for (let j = i + 1; j < state.cells.length; j++) {
      const b = state.cells[j];
      if (deadIds.has(b.id) || a.ownerId === b.ownerId) continue;

      let pred = null;
      let prey = null;
      if (a.mass > b.mass * 1.18) {
        pred = a;
        prey = b;
      } else if (b.mass > a.mass * 1.18) {
        pred = b;
        prey = a;
      }
      if (!pred || !prey) continue;

      const d = Math.hypot(pred.x - prey.x, pred.y - prey.y);
      if (d < pred.r - prey.r * 0.3) {
        pred.mass += prey.mass * 0.92;
        pred.r = massToRadius(pred.mass);
        pred.eatFlash = 1.0;
        deadIds.add(prey.id);
        events.absorbedCell++;
        if (pred.isPlayer) {
          events.playerKill++;
          state.kills++;
        }
      }
    }
  }

  // 6. Virus collision burst splitting
  const virusBursts = [];
  for (const v of state.viruses) {
    v.rot += safeDt * 0.7;
    v.pulse += safeDt * 3.1;
    for (const c of state.cells) {
      if (deadIds.has(c.id)) continue;
      if (c.mass <= v.mass * 1.15) continue;
      const d = Math.hypot(c.x - v.x, c.y - v.y);
      if (d < c.r + v.r * 0.35) {
        // Count existing owner cells so we cap bursts cleanly
        const ownerCells = state.cells.filter((other) => !deadIds.has(other.id) && other.ownerId === c.ownerId).length;
        const burstCount = Math.min(4, Math.max(2, 8 - ownerCells));
        const share = Math.max(16, (c.mass * 0.78) / (burstCount + 1));
        c.mass = share + 12;
        c.r = massToRadius(c.mass);
        c.mergeTimer = 9.0;
        c.eatFlash = 1.0;

        for (let k = 0; k < burstCount; k++) {
          const ang = (Math.PI * 2 * k) / burstCount + fastRand(state) * 0.4;
          const bx = Math.cos(ang);
          const by = Math.sin(ang);
          const sr = massToRadius(share);
          virusBursts.push({
            id: state.nextId++,
            ownerId: c.ownerId,
            isPlayer: c.isPlayer,
            name: c.name,
            x: Math.max(sr, Math.min(state.arenaSize - sr, c.x + bx * sr)),
            y: Math.max(sr, Math.min(state.arenaSize - sr, c.y + by * sr)),
            vx: bx * 140,
            vy: by * 140,
            impulseX: bx * 430,
            impulseY: by * 430,
            dirX: bx,
            dirY: by,
            mass: share,
            r: sr,
            colorIdx: c.colorIdx,
            mergeTimer: 9.0,
            aiTimer: 0.2,
            eatFlash: 0.6,
            phase: fastRand(state) * Math.PI * 2,
          });
        }
        // Respawn virus elsewhere
        const playerCenter = state.cells.find((p) => p.isPlayer) || { x: state.arenaSize * 0.5, y: state.arenaSize * 0.5 };
        const fresh = makeVirus(state.nextId++, state.arenaSize, playerCenter.x, playerCenter.y, () => fastRand(state));
        v.x = fresh.x;
        v.y = fresh.y;
        v.rot = fresh.rot;
        if (c.isPlayer) events.virusPop++;
        break;
      }
    }
  }

  if (deadIds.size > 0) {
    state.cells = state.cells.filter((c) => !deadIds.has(c.id));
  }
  if (virusBursts.length > 0) {
    state.cells.push(...virusBursts);
  }

  // 7. Keep arena populated with bots so player can always keep growing up to targetMass
  const activeBots = new Set();
  for (const c of state.cells) {
    if (!c.isPlayer) activeBots.add(c.ownerId);
  }
  const pFocus = state.cells.find((c) => c.isPlayer) || { x: state.arenaSize * 0.5, y: state.arenaSize * 0.5 };
  let botSlot = 0;
  while (activeBots.size < Math.max(3, Math.floor(state.config.botCount * 0.75))) {
    const ownerId = `bot_r_${state.nextId}`;
    activeBots.add(ownerId);
    const mass = state.config.botMinMass + fastRand(state) * Math.min(55, state.config.botMaxMass * 0.65);
    const colorIdx = 1 + ((botSlot + state.nextId) % (AGARIO_CELL_COLORS.length - 1));
    const name = BOT_NAMES[(botSlot + state.nextId) % BOT_NAMES.length];
    state.cells.push(makeBotCell(state.nextId++, ownerId, name, state.arenaSize, mass, colorIdx, pFocus.x, pFocus.y, () => fastRand(state)));
    botSlot++;
  }

  // 8. Smoothly update camera follow & mass-based zoom + stats
  const playerCells = state.cells.filter((c) => c.isPlayer);
  if (playerCells.length > 0) {
    let sumX = 0;
    let sumY = 0;
    let totalMass = 0;
    for (const c of playerCells) {
      sumX += c.x * c.mass;
      sumY += c.y * c.mass;
      totalMass += c.mass;
    }
    const targetCamX = sumX / Math.max(1, totalMass);
    const targetCamY = sumY / Math.max(1, totalMass);
    const targetZoom = Math.max(0.46, Math.min(1.06, 1.12 - Math.sqrt(Math.max(25, totalMass)) * 0.025));

    const camLerp = Math.min(1, safeDt * 7.5);
    state.camX += (targetCamX - state.camX) * camLerp;
    state.camY += (targetCamY - state.camY) * camLerp;
    state.camZoom += (targetZoom - state.camZoom) * Math.min(1, safeDt * 4.5);

    state.playerTotalMass = Math.round(totalMass);
    if (state.playerTotalMass > state.maxMassReached) {
      state.maxMassReached = state.playerTotalMass;
    }
    if (state.playerTotalMass >= state.targetMass && !state.won) {
      state.won = true;
      events.wonNow = true;
    }
  } else {
    state.playerTotalMass = 0;
    if (!state.lost) {
      state.lost = true;
      events.lostNow = true;
    }
  }

  const stats = getAgarioStats(state);
  state.rank = stats.rank;
  state.totalCompetitors = stats.totalCompetitors;

  return events;
}
