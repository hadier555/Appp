// 60 FPS Snake Arena (Slither-style Segmented Serpent Combat) Simulation Engine (pure JS, zero DOM dependencies)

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
  'Viper', 'Cobra', 'Titan', 'Nova', 'Python', 'Mamba',
  'Orion', 'Fang', 'Apex', 'Hydra', 'Quasar', 'Zephyr',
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
  return 11.5 + Math.min(20, Math.sqrt(Math.max(12, mass)) * 0.96);
}

function massToSegmentCount(mass) {
  return Math.max(10, Math.min(155, Math.round(8 + mass * 0.28)));
}

function normalizeAngle(ang) {
  let a = ang;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export const SNAKE_ARENA_ARTIFACTS = [
  { kind: 'spore', name: 'Bioluminescent Spore', label: '+16 LENGTH', shape: 'orb', hex: '#00FF9D', secondary: '#84FF00', massGain: 16, speedSec: 0, shieldSec: 0, coinGain: 6 },
  { kind: 'fang', name: 'Viper Fang', label: '+SPEED SURGE', shape: 'bolt', hex: '#00F5E9', secondary: '#00CCFF', massGain: 12, speedSec: 7.5, shieldSec: 0, coinGain: 8 },
  { kind: 'core', name: 'Leviathan Core', label: '+24 LEN & SHIELD', shape: 'crown', hex: '#FFE600', secondary: '#FF6B00', massGain: 24, speedSec: 0, shieldSec: 5.5, coinGain: 14 },
  { kind: 'prism', name: 'Prism Shard', label: '+18 LEN & COINS', shape: 'prism', hex: '#D438FF', secondary: '#00F5E9', massGain: 18, speedSec: 4.5, shieldSec: 0, coinGain: 18 },
];

export function getAgarioConfig(level) {
  const lvl = Math.max(1, Math.floor(level));
  if (lvl === 1) {
    return {
      arenaSize: 1650,
      targetMass: 150,
      botCount: 6,
      foodCount: 150,
      botMinMass: 22,
      botMaxMass: 46,
      botAggression: 0.58,
      difficultyLabel: 'Easy',
    };
  }
  if (lvl === 2) {
    return {
      arenaSize: 1950,
      targetMass: 220,
      botCount: 8,
      foodCount: 175,
      botMinMass: 26,
      botMaxMass: 64,
      botAggression: 0.72,
      difficultyLabel: 'Easy',
    };
  }
  if (lvl === 3) {
    return {
      arenaSize: 2200,
      targetMass: 310,
      botCount: 9,
      foodCount: 195,
      botMinMass: 30,
      botMaxMass: 84,
      botAggression: 0.85,
      difficultyLabel: 'Medium',
    };
  }
  return {
    arenaSize: Math.min(2750, 2200 + Math.floor((lvl - 3) * 28)),
    targetMass: Math.min(1050, 330 + (lvl - 3) * 24),
    botCount: Math.min(13, 9 + Math.floor((lvl - 3) / 3)),
    foodCount: Math.min(235, 195 + Math.floor((lvl - 3) * 3)),
    botMinMass: Math.min(54, 30 + Math.floor((lvl - 3) * 1.2)),
    botMaxMass: Math.min(155, 84 + Math.floor((lvl - 3) * 4.5)),
    botAggression: Math.min(1.12, 0.85 + (lvl - 3) * 0.014),
    difficultyLabel: lvl >= 10 ? 'Hard' : 'Medium',
  };
}

function makeFoodPellet(id, arenaSize, randFn) {
  const pad = 48;
  const x = pad + randFn() * (arenaSize - pad * 2);
  const y = pad + randFn() * (arenaSize - pad * 2);
  const big = randFn() < 0.16;
  return {
    id,
    x,
    y,
    mass: big ? 4.4 : 2.3,
    r: big ? 8.6 : 5.6,
    colorIdx: Math.floor(randFn() * AGARIO_CELL_COLORS.length),
    phase: randFn() * Math.PI * 2,
    isLoot: false,
  };
}

function createSnake(id, ownerId, isPlayer, name, x, y, angle, mass, colorIdx, phase = 0) {
  const r = massToRadius(mass);
  const segCount = massToSegmentCount(mass);
  const spacing = r * 0.78;
  const segments = [];
  for (let i = 0; i < segCount; i++) {
    segments.push({
      x: x - Math.cos(angle) * spacing * i,
      y: y - Math.sin(angle) * spacing * i,
    });
  }
  return {
    id,
    ownerId,
    isPlayer,
    name,
    x,
    y,
    angle,
    targetAngle: angle,
    dirX: Math.cos(angle),
    dirY: Math.sin(angle),
    mass,
    r,
    segments,
    colorIdx,
    boosting: false,
    boostDrainAccum: 0,
    invulnTimer: isPlayer ? 1.5 : 0.8,
    eatFlash: 0,
    aiTimer: 0,
    phase,
  };
}

function makeEdgeBotSnake(state, idxSeed = 0) {
  const pad = 90;
  const size = state.arenaSize;
  const edge = Math.floor(fastRand(state) * 4);
  let x = pad;
  let y = pad;
  let angle = 0;

  if (edge === 0) {
    // Top edge, pointing downward-inward
    x = pad + fastRand(state) * (size - pad * 2);
    y = pad;
    angle = Math.PI * 0.5 + (fastRand(state) - 0.5) * 0.9;
  } else if (edge === 1) {
    // Right edge, pointing left-inward
    x = size - pad;
    y = pad + fastRand(state) * (size - pad * 2);
    angle = Math.PI + (fastRand(state) - 0.5) * 0.9;
  } else if (edge === 2) {
    // Bottom edge, pointing upward-inward
    x = pad + fastRand(state) * (size - pad * 2);
    y = size - pad;
    angle = -Math.PI * 0.5 + (fastRand(state) - 0.5) * 0.9;
  } else {
    // Left edge, pointing right-inward
    x = pad;
    y = pad + fastRand(state) * (size - pad * 2);
    angle = (fastRand(state) - 0.5) * 0.9;
  }

  const mass =
    state.config.botMinMass +
    fastRand(state) * Math.max(8, state.config.botMaxMass - state.config.botMinMass);
  const colorIdx = 1 + ((idxSeed + state.nextId) % (AGARIO_CELL_COLORS.length - 1));
  const name = BOT_NAMES[(idxSeed + state.nextId) % BOT_NAMES.length];
  return createSnake(
    state.nextId++,
    `bot_${state.nextId}`,
    false,
    name,
    x,
    y,
    angle,
    mass,
    colorIdx,
    fastRand(state) * Math.PI * 2
  );
}

function makeArenaArtifact(id, arenaSize, randFn, idxOffset = 0) {
  const pad = 140;
  const tpl = SNAKE_ARENA_ARTIFACTS[(Math.floor(randFn() * 100) + idxOffset) % SNAKE_ARENA_ARTIFACTS.length];
  return {
    id,
    x: pad + randFn() * Math.max(120, arenaSize - pad * 2),
    y: pad + randFn() * Math.max(120, arenaSize - pad * 2),
    r: 17,
    phase: randFn() * Math.PI * 2,
    ...tpl,
  };
}

export function generateAgarioLevel(level, upgrades = {}) {
  const cfg = getAgarioConfig(level);
  const rng = mulberry32(417293 + level * 6131);
  let nextId = 1;
  const center = cfg.arenaSize * 0.5;
  const startBonus = Math.max(0, Number(upgrades.startBonus) || 0);
  const speedMult = Math.max(1, Number(upgrades.speedMult) || 1);
  const boostEfficiency = Math.max(1, Number(upgrades.boostEfficiency) || 1);
  const growthMult = Math.max(1, Number(upgrades.growthMult) || 1);
  const startMass = 36 + startBonus;

  const playerSnake = createSnake(nextId++, 'player', true, 'YOU', center, center, 0, startMass, 0, 0);
  const snakes = [playerSnake];

  for (let i = 0; i < cfg.botCount; i++) {
    let bx = center;
    let by = center;
    for (let tries = 0; tries < 14; tries++) {
      bx = 160 + rng() * (cfg.arenaSize - 320);
      by = 160 + rng() * (cfg.arenaSize - 320);
      if (Math.hypot(bx - center, by - center) > 300) break;
    }
    const mass = cfg.botMinMass + rng() * (cfg.botMaxMass - cfg.botMinMass);
    const colorIdx = 1 + (i % (AGARIO_CELL_COLORS.length - 1));
    const botName = BOT_NAMES[i % BOT_NAMES.length];
    snakes.push(
      createSnake(
        nextId++,
        `bot_${i}`,
        false,
        botName,
        bx,
        by,
        rng() * Math.PI * 2,
        mass,
        colorIdx,
        rng() * Math.PI * 2
      )
    );
  }

  const foods = [];
  for (let i = 0; i < cfg.foodCount; i++) {
    foods.push(makeFoodPellet(nextId++, cfg.arenaSize, rng));
  }

  const arenaArtifacts = [];
  for (let i = 0; i < 6; i++) {
    arenaArtifacts.push(makeArenaArtifact(nextId++, cfg.arenaSize, rng, i));
  }

  return {
    level,
    config: cfg,
    arenaSize: cfg.arenaSize,
    targetMass: cfg.targetMass,
    playerSpeedMult: speedMult,
    boostEfficiency,
    growthMult,
    artifactSpeedTimer: 0,
    artifactRespawnTimer: 0,
    snakes,
    foods,
    arenaArtifacts,
    loot: [],
    dissolveEffects: [],
    pendingBotRespawns: [],
    nextId,
    rngSeed: (level * 9301 + 49297) >>> 0,
    camX: center,
    camY: center,
    camZoom: 1,
    aimDirX: 1,
    aimDirY: 0,
    aimPower: 0,
    boostPressed: false,
    playerTotalMass: startMass,
    maxMassReached: startMass,
    rank: 1,
    totalCompetitors: cfg.botCount + 1,
    kills: 0,
    artifactsCollected: 0,
    won: false,
    lost: false,
  };
}

function fastRand(state) {
  state.rngSeed = (state.rngSeed * 1664525 + 1013904223) >>> 0;
  return state.rngSeed / 4294967296;
}

export function getAgarioStats(state) {
  const pSnake = state.snakes.find((s) => s.isPlayer);
  const playerMass = pSnake ? Math.round(pSnake.mass) : 0;

  const leaderboard = state.snakes
    .map((s) => ({
      ownerId: s.ownerId,
      name: s.name,
      isPlayer: s.isPlayer,
      colorIdx: s.colorIdx,
      mass: Math.round(s.mass),
      len: s.segments.length,
    }))
    .sort((a, b) => b.mass - a.mass);

  const playerRankIdx = leaderboard.findIndex((entry) => entry.isPlayer);
  return {
    playerMass,
    playerCells: pSnake ? 1 : 0,
    playerSegments: pSnake ? pSnake.segments.length : 0,
    targetMass: state.targetMass,
    pct: Math.min(100, Math.round((playerMass / Math.max(1, state.targetMass)) * 100)),
    rank: playerRankIdx >= 0 ? playerRankIdx + 1 : leaderboard.length + 1,
    totalCompetitors: Math.max(1, leaderboard.length),
    leaderboard: leaderboard.slice(0, 5),
  };
}

export function setAgarioBoost(state, active) {
  if (!state) return false;
  state.boostPressed = Boolean(active);
  const pSnake = state.snakes.find((s) => s.isPlayer);
  return !!(pSnake && pSnake.mass >= 24 && state.boostPressed);
}

export function splitAgarioPlayer(state, _dirX, _dirY) {
  // Legacy compatibility wrapper: triggers brief dash boost impulse
  const ok = setAgarioBoost(state, true);
  return { splitCount: ok ? 1 : 0 };
}

export function ejectAgarioMass(state, _dirX, _dirY) {
  return { ejectCount: 0 };
}

export function reviveAgarioPlayer(state, bonusMass = 54) {
  const center = state.arenaSize * 0.5;
  let bestX = center;
  let bestY = center;
  for (let tries = 0; tries < 20; tries++) {
    const cx = 180 + fastRand(state) * (state.arenaSize - 360);
    const cy = 180 + fastRand(state) * (state.arenaSize - 360);
    let safe = true;
    for (const s of state.snakes) {
      if (s.isPlayer) continue;
      for (let i = 0; i < s.segments.length; i += 3) {
        const seg = s.segments[i];
        if (Math.hypot(seg.x - cx, seg.y - cy) < s.r + 170) {
          safe = false;
          break;
        }
      }
      if (!safe) break;
    }
    if (safe) {
      bestX = cx;
      bestY = cy;
      break;
    }
  }

  // Remove any old player instance
  state.snakes = state.snakes.filter((s) => !s.isPlayer);
  const revived = createSnake(state.nextId++, 'player', true, 'YOU', bestX, bestY, 0, bonusMass, 0, 0);
  revived.invulnTimer = 2.4;
  revived.eatFlash = 1.0;
  state.snakes.unshift(revived);
  state.lost = false;
  state.won = false;
  state.boostPressed = false;
}

function dissolveSnakeIntoLoot(snake, state) {
  const col = AGARIO_CELL_COLORS[snake.colorIdx % AGARIO_CELL_COLORS.length];
  state.dissolveEffects.push({
    x: snake.x,
    y: snake.y,
    color: col.hex,
    r: snake.r * 2.2,
    progress: 0,
  });

  // Scatter glowing high-value coin/orb loot along the fallen snake's entire spine
  const step = Math.max(1, Math.floor(snake.segments.length / 26));
  const lootMass = Math.max(4.5, Math.min(9.5, (snake.mass * 0.72) / Math.max(4, Math.ceil(snake.segments.length / step))));
  for (let i = 0; i < snake.segments.length; i += step) {
    const seg = snake.segments[i];
    const jitterX = (fastRand(state) - 0.5) * snake.r * 1.1;
    const jitterY = (fastRand(state) - 0.5) * snake.r * 1.1;
    state.loot.push({
      id: state.nextId++,
      x: Math.max(36, Math.min(state.arenaSize - 36, seg.x + jitterX)),
      y: Math.max(36, Math.min(state.arenaSize - 36, seg.y + jitterY)),
      mass: lootMass,
      r: 8.8 + Math.min(4.5, lootMass * 0.4),
      colorIdx: snake.colorIdx,
      phase: fastRand(state) * Math.PI * 2,
      age: 0,
    });
  }
}

function updateBotSnakeAI(bot, state) {
  let steerX = 0;
  let steerY = 0;
  let dangerNearby = false;
  bot.boosting = false;

  // 1. Avoid hitting any other snake's body/segments
  for (const other of state.snakes) {
    if (other.id === bot.id) continue;
    const checkStep = Math.max(1, Math.floor(other.segments.length / 18));
    for (let i = 0; i < other.segments.length; i += checkStep) {
      const seg = other.segments[i];
      const dx = seg.x - bot.x;
      const dy = seg.y - bot.y;
      const d = Math.hypot(dx, dy);
      const dangerDist = bot.r + other.r + 125;
      if (d > 1 && d < dangerDist) {
        const w = (dangerDist - d) / dangerDist;
        steerX -= (dx / d) * w * 4.5;
        steerY -= (dy / d) * w * 4.5;
        dangerNearby = true;
      }
    }
  }

  // 2. Steer away from arena perimeter walls well in advance
  const margin = 175;
  if (bot.x < margin) {
    steerX += ((margin - bot.x) / margin) * 3.8;
    dangerNearby = true;
  }
  if (bot.x > state.arenaSize - margin) {
    steerX -= ((bot.x - (state.arenaSize - margin)) / margin) * 3.8;
    dangerNearby = true;
  }
  if (bot.y < margin) {
    steerY += ((margin - bot.y) / margin) * 3.8;
    dangerNearby = true;
  }
  if (bot.y > state.arenaSize - margin) {
    steerY -= ((bot.y - (state.arenaSize - margin)) / margin) * 3.8;
    dangerNearby = true;
  }

  // 3. Prioritize rich fallen snake loot first, then nearby food pellets
  if (!dangerNearby) {
    let bestScore = -Infinity;
    let tx = 0;
    let ty = 0;
    let foundLoot = false;

    for (let i = 0; i < state.loot.length; i += Math.max(1, Math.floor(state.loot.length / 20))) {
      const lt = state.loot[i];
      const d = Math.hypot(lt.x - bot.x, lt.y - bot.y);
      if (d > 580) continue;
      const sc = (lt.mass * 12) / (d + 45);
      if (sc > bestScore) {
        bestScore = sc;
        tx = lt.x - bot.x;
        ty = lt.y - bot.y;
        foundLoot = true;
      }
    }

    if (!foundLoot) {
      const sampleStep = Math.max(1, Math.floor(state.foods.length / 24));
      for (let i = 0; i < state.foods.length; i += sampleStep) {
        const f = state.foods[i];
        const d = Math.hypot(f.x - bot.x, f.y - bot.y);
        const sc = (f.mass * 4) / (d + 35);
        if (sc > bestScore) {
          bestScore = sc;
          tx = f.x - bot.x;
          ty = f.y - bot.y;
        }
      }
    }

    const tl = Math.hypot(tx, ty);
    if (tl > 1) {
      steerX += (tx / tl) * 1.4;
      steerY += (ty / tl) * 1.4;
      if (foundLoot && bot.mass > 42 && tl < 260 && fastRand(state) < 0.35 * state.config.botAggression) {
        bot.boosting = true;
      }
    }
  }

  const sl = Math.hypot(steerX, steerY);
  if (sl > 0.01) {
    bot.targetAngle = Math.atan2(steerY, steerX);
  }
}

export function stepAgarioSimulation(state, dt, input = {}) {
  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  const events = {
    ateFood: 0,
    ateLoot: 0,
    absorbedCell: 0,
    playerKill: 0,
    boosted: false,
    crashed: 0,
    wonNow: false,
    lostNow: false,
  };

  if (state.won || state.lost) return events;

  if ((state.artifactSpeedTimer || 0) > 0) {
    state.artifactSpeedTimer = Math.max(0, state.artifactSpeedTimer - safeDt);
  }

  const dirX = Number.isFinite(input.dirX) ? input.dirX : state.aimDirX;
  const dirY = Number.isFinite(input.dirY) ? input.dirY : state.aimDirY;
  const power = Math.max(0, Math.min(1, Number.isFinite(input.power) ? input.power : state.aimPower));
  const playerBoosting = input.boosting !== undefined ? Boolean(input.boosting) : Boolean(state.boostPressed);
  state.aimDirX = dirX;
  state.aimDirY = dirY;
  state.aimPower = power;

  // 1. Steer, boost, advance head & pull spine segments smoothly
  for (const snake of state.snakes) {
    if (snake.eatFlash > 0) snake.eatFlash = Math.max(0, snake.eatFlash - safeDt * 2.5);
    if (snake.invulnTimer > 0) snake.invulnTimer = Math.max(0, snake.invulnTimer - safeDt);

    if (snake.isPlayer) {
      if (power > 0.06 && (Math.abs(dirX) > 0.01 || Math.abs(dirY) > 0.01)) {
        snake.targetAngle = Math.atan2(dirY, dirX);
      }
      snake.boosting = playerBoosting && snake.mass >= 24;
      if (snake.boosting) events.boosted = true;
    } else {
      snake.aiTimer -= safeDt;
      if (snake.aiTimer <= 0) {
        snake.aiTimer = 0.16 + fastRand(state) * 0.18;
        updateBotSnakeAI(snake, state);
      }
      if (snake.mass < 26) snake.boosting = false;
    }

    // Smooth angular turn rate (scales with player speed upgrade for crisp steering)
    const upSpeedMult = snake.isPlayer ? (state.playerSpeedMult || 1) : 1;
    const baseTurn = snake.boosting ? 5.3 : 4.5;
    const turnRate = baseTurn * Math.min(1.55, 0.94 + (upSpeedMult - 1) * 0.35);
    const diff = normalizeAngle(snake.targetAngle - snake.angle);
    const maxStep = turnRate * safeDt;
    if (Math.abs(diff) <= maxStep) snake.angle = snake.targetAngle;
    else snake.angle = normalizeAngle(snake.angle + Math.sign(diff) * maxStep);

    snake.dirX = Math.cos(snake.angle);
    snake.dirY = Math.sin(snake.angle);

    // Calm base speed (slower by default), faster ONLY for player via upgrades & Viper Fang artifact
    const sizeSlowdown = Math.max(0.76, 1 - Math.sqrt(Math.max(0, snake.mass - 30)) * 0.011);
    const artifactSpeedMult = snake.isPlayer && (state.artifactSpeedTimer || 0) > 0 ? 1.28 : 1.0;
    const rawBase = snake.isPlayer ? 138 : 130;
    const baseSpeed = rawBase * sizeSlowdown * upSpeedMult * artifactSpeedMult;
    const boostFactor = snake.isPlayer ? 1.58 : 1.46;
    const speed = snake.boosting ? baseSpeed * boostFactor : baseSpeed;

    if (snake.boosting) {
      const drain = (5.2 / (snake.isPlayer ? (state.boostEfficiency || 1) : 1)) * safeDt;
      snake.mass = Math.max(20, snake.mass - drain);
      snake.boostDrainAccum += drain;
      if (snake.boostDrainAccum >= 2.6 && snake.segments.length > 0) {
        snake.boostDrainAccum -= 2.6;
        const tail = snake.segments[snake.segments.length - 1];
        state.loot.push({
          id: state.nextId++,
          x: tail.x,
          y: tail.y,
          mass: 2.1,
          r: 6.2,
          colorIdx: snake.colorIdx,
          phase: fastRand(state) * Math.PI * 2,
          age: 0,
        });
      }
    }

    snake.x += snake.dirX * speed * safeDt;
    snake.y += snake.dirY * speed * safeDt;
    snake.r = massToRadius(snake.mass);

    // Arena wall rebound for bots; player stays clamped inside force field
    const wallPad = snake.r + 6;
    if (snake.x < wallPad) {
      snake.x = wallPad;
      snake.angle = normalizeAngle(Math.PI - snake.angle);
      snake.targetAngle = snake.angle;
    } else if (snake.x > state.arenaSize - wallPad) {
      snake.x = state.arenaSize - wallPad;
      snake.angle = normalizeAngle(Math.PI - snake.angle);
      snake.targetAngle = snake.angle;
    }
    if (snake.y < wallPad) {
      snake.y = wallPad;
      snake.angle = normalizeAngle(-snake.angle);
      snake.targetAngle = snake.angle;
    } else if (snake.y > state.arenaSize - wallPad) {
      snake.y = state.arenaSize - wallPad;
      snake.angle = normalizeAngle(-snake.angle);
      snake.targetAngle = snake.angle;
    }

    // Update spine segments smoothly using distance constraint
    const spacing = snake.r * 0.78;
    const targetSegs = massToSegmentCount(snake.mass);
    if (snake.segments.length === 0) {
      snake.segments.push({ x: snake.x, y: snake.y });
    } else {
      snake.segments[0].x = snake.x;
      snake.segments[0].y = snake.y;
    }

    for (let i = 1; i < snake.segments.length; i++) {
      const prev = snake.segments[i - 1];
      const cur = snake.segments[i];
      const dx = prev.x - cur.x;
      const dy = prev.y - cur.y;
      const d = Math.hypot(dx, dy);
      if (d > spacing && d > 0.0001) {
        const pull = (d - spacing) / d;
        cur.x += dx * pull;
        cur.y += dy * pull;
      }
    }

    while (snake.segments.length < targetSegs) {
      const tail = snake.segments[snake.segments.length - 1];
      snake.segments.push({ x: tail.x, y: tail.y });
    }
    if (snake.segments.length > targetSegs && snake.segments.length > 8) {
      snake.segments.length = targetSegs;
    }
  }

  // 2. Eat Food Pellets
  for (let i = state.foods.length - 1; i >= 0; i--) {
    const f = state.foods[i];
    for (const s of state.snakes) {
      const reach = s.r + f.r + 6;
      const dx = s.x - f.x;
      const dy = s.y - f.y;
      if (dx * dx + dy * dy <= reach * reach) {
        const gain = s.isPlayer ? f.mass * (state.growthMult || 1) : f.mass;
        s.mass += gain;
        s.r = massToRadius(s.mass);
        s.eatFlash = Math.max(s.eatFlash, 0.3);
        if (s.isPlayer) events.ateFood++;
        state.foods[i] = makeFoodPellet(state.nextId++, state.arenaSize, () => fastRand(state));
        break;
      }
    }
  }

  // 3. Eat Fallen Snake Loot Orbs
  for (let i = state.loot.length - 1; i >= 0; i--) {
    const lt = state.loot[i];
    lt.age += safeDt;
    if (lt.age > 34) {
      state.loot.splice(i, 1);
      continue;
    }
    for (const s of state.snakes) {
      if (lt.age < 0.2 && s.boosting) continue;
      const reach = s.r + lt.r + 8;
      const dx = s.x - lt.x;
      const dy = s.y - lt.y;
      if (dx * dx + dy * dy <= reach * reach) {
        const gain = s.isPlayer ? lt.mass * (state.growthMult || 1) : lt.mass;
        s.mass += gain;
        s.r = massToRadius(s.mass);
        s.eatFlash = Math.max(s.eatFlash, 0.55);
        if (s.isPlayer) {
          events.ateFood++;
          events.ateLoot++;
        }
        state.loot.splice(i, 1);
        break;
      }
    }
  }

  // 3b. Player Collects Glowing Arena Artifacts!
  if (!state.arenaArtifacts) state.arenaArtifacts = [];
  const pCollector = state.snakes.find((s) => s.isPlayer);
  if (pCollector) {
    for (let i = state.arenaArtifacts.length - 1; i >= 0; i--) {
      const art = state.arenaArtifacts[i];
      const reach = pCollector.r + art.r + 14;
      const dx = pCollector.x - art.x;
      const dy = pCollector.y - art.y;
      if (dx * dx + dy * dy <= reach * reach) {
        pCollector.mass += (art.massGain || 14) * (state.growthMult || 1);
        pCollector.r = massToRadius(pCollector.mass);
        pCollector.eatFlash = 1.0;
        if (art.speedSec > 0) {
          state.artifactSpeedTimer = Math.max(state.artifactSpeedTimer || 0, art.speedSec);
        }
        if (art.shieldSec > 0) {
          pCollector.invulnTimer = Math.max(pCollector.invulnTimer || 0, art.shieldSec);
        }
        state.artifactsCollected = (state.artifactsCollected || 0) + 1;
        events.ateArtifact = art;
        events.ateLoot += 2;
        state.arenaArtifacts.splice(i, 1);
      }
    }
  }
  while (state.arenaArtifacts.length < 6) {
    state.arenaArtifacts.push(makeArenaArtifact(state.nextId++, state.arenaSize, () => fastRand(state), state.nextId));
  }

  // 4. Head-to-Body / Tail Crash Detection!
  // Any snake whose head touches another snake's body/tail dissolves into coin/orb loot!
  const deadIds = new Set();
  const killerByVictim = new Map();

  for (let i = 0; i < state.snakes.length; i++) {
    const attacker = state.snakes[i];
    if (attacker.invulnTimer > 0) continue;

    for (let j = 0; j < state.snakes.length; j++) {
      if (i === j) continue;
      const target = state.snakes[j];
      if (target.invulnTimer > 0) continue;

      // Head-on clash: smaller snake crashes (or if equal, both crash)
      const headDist = Math.hypot(attacker.x - target.x, attacker.y - target.y);
      if (headDist < (attacker.r + target.r) * 0.72) {
        if (attacker.mass <= target.mass * 1.05) {
          deadIds.add(attacker.id);
          killerByVictim.set(attacker.id, target);
          break;
        }
      }

      // Head-to-body / tail segments check
      let hitBody = false;
      for (let sIdx = 1; sIdx < target.segments.length; sIdx++) {
        const seg = target.segments[sIdx];
        const taper = 1 - (sIdx / Math.max(2, target.segments.length)) * 0.35;
        const segR = target.r * taper;
        const hitDist = attacker.r * 0.68 + segR * 0.75;
        const dx = attacker.x - seg.x;
        const dy = attacker.y - seg.y;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          hitBody = true;
          break;
        }
      }
      if (hitBody) {
        deadIds.add(attacker.id);
        killerByVictim.set(attacker.id, target);
        break;
      }
    }
  }

  if (deadIds.size > 0) {
    const survivors = [];
    for (const s of state.snakes) {
      if (deadIds.has(s.id)) {
        dissolveSnakeIntoLoot(s, state);
        events.crashed++;
        events.absorbedCell++;
        const killer = killerByVictim.get(s.id);
        if (!s.isPlayer) {
          state.pendingBotRespawns.push(1.4 + fastRand(state) * 1.2);
          if (killer && killer.isPlayer) {
            events.playerKill++;
            state.kills++;
          }
        }
      } else {
        survivors.push(s);
      }
    }
    state.snakes = survivors;
  }

  // 5. Advance dissolve effects & respawn eliminated rival snakes from arena edges
  for (let i = state.dissolveEffects.length - 1; i >= 0; i--) {
    state.dissolveEffects[i].progress += safeDt * 2.2;
    if (state.dissolveEffects[i].progress >= 1) {
      state.dissolveEffects.splice(i, 1);
    }
  }

  for (let i = state.pendingBotRespawns.length - 1; i >= 0; i--) {
    state.pendingBotRespawns[i] -= safeDt;
    if (state.pendingBotRespawns[i] <= 0) {
      state.pendingBotRespawns.splice(i, 1);
      state.snakes.push(makeEdgeBotSnake(state, state.nextId));
    }
  }

  // Ensure arena never feels empty
  let botCount = 0;
  for (const s of state.snakes) {
    if (!s.isPlayer) botCount++;
  }
  while (botCount + state.pendingBotRespawns.length < Math.max(4, state.config.botCount)) {
    state.snakes.push(makeEdgeBotSnake(state, botCount));
    botCount++;
  }

  // 6. Camera follow player snake head & mission progress
  const pSnake = state.snakes.find((s) => s.isPlayer);
  if (pSnake) {
    const targetZoom = Math.max(0.56, Math.min(1.06, 1.08 - Math.sqrt(Math.max(25, pSnake.mass)) * 0.018));
    const camLerp = Math.min(1, safeDt * 8.5);
    state.camX += (pSnake.x - state.camX) * camLerp;
    state.camY += (pSnake.y - state.camY) * camLerp;
    state.camZoom += (targetZoom - state.camZoom) * Math.min(1, safeDt * 4.5);

    state.playerTotalMass = Math.round(pSnake.mass);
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
