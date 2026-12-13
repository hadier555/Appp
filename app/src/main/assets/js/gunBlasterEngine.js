// 60 FPS Gun Blaster (Crate Shooter & Missions) Simulation Engine (pure JS, zero DOM dependencies)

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

export const GUN_CRATE_TYPES = {
  wood: { name: 'Supply Crate', hex: '#FF9500', light: '#FFE0A3', dark: '#8A3E00', border: '#FFD166' },
  steel: { name: 'Armored Box', hex: '#00CCFF', light: '#B8F2FF', dark: '#0B3E78', border: '#80EAFF' },
  tnt: { name: 'TNT Crate', hex: '#FF1E56', light: '#FF9EB8', dark: '#8A0024', border: '#FFE600' },
  ammo: { name: 'Ammo Drop', hex: '#00FF9D', light: '#B8FFE5', dark: '#006E44', border: '#FFFFFF' },
  boss: { name: 'Mega Vault', hex: '#D438FF', light: '#F5BAFF', dark: '#540687', border: '#FFE600' },
};

export function getGunLevelConfig(level) {
  const lvl = Math.max(1, Math.floor(level));
  if (lvl === 1) {
    return {
      targetCrates: 10,
      targetScore: 150,
      baseSpeed: 0.036,
      spawnInterval: 1.55,
      maxOnScreen: 7,
      baseHp: 1,
      hasBoss: false,
      missionTitle: 'Blast 10 Supply Crates',
      difficultyLabel: 'Easy',
    };
  }
  if (lvl === 2) {
    return {
      targetCrates: 16,
      targetScore: 340,
      baseSpeed: 0.044,
      spawnInterval: 1.32,
      maxOnScreen: 9,
      baseHp: 2,
      hasBoss: false,
      missionTitle: 'Destroy 16 Armored Crates',
      difficultyLabel: 'Medium',
    };
  }
  if (lvl === 3) {
    return {
      targetCrates: 22,
      targetScore: 560,
      baseSpeed: 0.051,
      spawnInterval: 1.15,
      maxOnScreen: 11,
      baseHp: 3,
      hasBoss: true,
      missionTitle: 'Clear 22 Crates + Mega Vault',
      difficultyLabel: 'Hard',
    };
  }
  const hasBoss = lvl % 3 === 0;
  return {
    targetCrates: Math.min(48, 22 + Math.floor((lvl - 3) * 1.4)),
    targetScore: 580 + (lvl - 3) * 110,
    baseSpeed: Math.min(0.078, 0.052 + (lvl - 3) * 0.0014),
    spawnInterval: Math.max(0.72, 1.14 - (lvl - 3) * 0.015),
    maxOnScreen: Math.min(15, 11 + Math.floor((lvl - 3) / 4)),
    baseHp: Math.min(10, 3 + Math.floor((lvl - 3) / 3)),
    hasBoss,
    missionTitle: hasBoss
      ? `Blast ${Math.min(48, 22 + Math.floor((lvl - 3) * 1.4))} Crates + Boss`
      : `Blast ${Math.min(48, 22 + Math.floor((lvl - 3) * 1.4))} Crates`,
    difficultyLabel: lvl >= 6 ? 'Extreme' : 'Hard',
  };
}

function nextRand(state) {
  state.rngSeed = (state.rngSeed * 1664525 + 1013904223) >>> 0;
  return state.rngSeed / 4294967296;
}

function makeCrate(state, forceType = null, customX = null, customY = -0.06) {
  const cfg = state.config;
  const r = nextRand(state);
  let type = forceType;
  if (!type) {
    if (r < 0.14) type = 'tnt';
    else if (r < 0.25) type = 'ammo';
    else if (r < 0.56 && state.level >= 2) type = 'steel';
    else type = 'wood';
  }

  const isBoss = type === 'boss';
  const w = isBoss ? 0.24 : type === 'steel' ? 0.145 : 0.135;
  const h = isBoss ? 0.145 : 0.092;
  const minX = w * 0.5 + 0.06;
  const maxX = 1 - minX;
  const x = customX !== null ? customX : minX + nextRand(state) * (maxX - minX);

  let hp = cfg.baseHp;
  if (type === 'wood') hp = Math.max(1, Math.round(cfg.baseHp * 0.85));
  else if (type === 'steel') hp = Math.max(2, Math.round(cfg.baseHp * 1.9));
  else if (type === 'tnt') hp = 1;
  else if (type === 'ammo') hp = Math.max(1, Math.round(cfg.baseHp * 1.1));
  else if (type === 'boss') hp = Math.max(10, cfg.baseHp * 5 + state.level * 2);

  const speedMult = isBoss ? 0.58 : type === 'steel' ? 0.88 : type === 'ammo' ? 1.08 : 1.0;
  const points = isBoss ? 140 : type === 'steel' ? 35 : type === 'tnt' ? 25 : 20;

  return {
    id: state.nextId++,
    type,
    x,
    y: customY,
    w,
    h,
    vy: cfg.baseSpeed * speedMult,
    hp,
    maxHp: hp,
    hitFlash: 0,
    wobble: 0,
    points,
    rot: (nextRand(state) - 0.5) * 0.08,
  };
}

export function generateGunLevel(level, gunPowerUpgradeLevel = 0) {
  const cfg = getGunLevelConfig(level);
  const rng = mulberry32(77319 + level * 4999);
  const state = {
    level,
    config: cfg,
    rngSeed: (level * 134775813 + 77319) >>> 0,
    nextId: 1,
    gunX: 0.5,
    gunY: 0.865,
    aimAngle: -Math.PI * 0.5,
    firing: false,
    fireCooldown: 0,
    recoil: 0,
    muzzleFlash: 0,
    gunPowerLevel: gunPowerUpgradeLevel,
    powerUp: null, // null | 'spread' | 'rapid' | 'pierce'
    powerUpTimer: 0,
    crates: [],
    bullets: [],
    casings: [],
    splinters: [],
    pickups: [],
    blasts: [],
    spawnTimer: 0.5,
    cratesDestroyed: 0,
    cratesSpawned: 0,
    bossSpawned: false,
    score: 0,
    combo: 0,
    comboTimer: 0,
    dangerY: 0.77,
    won: false,
    lost: false,
  };

  // Seed initial formation of 3 crates at top so player can shoot immediately
  const startXs = [0.22, 0.5, 0.78];
  for (let i = 0; i < startXs.length; i++) {
    const t = i === 1 && level >= 2 ? 'ammo' : i === 2 && rng() < 0.5 ? 'tnt' : 'wood';
    state.crates.push(makeCrate(state, t, startXs[i], 0.14 + (i % 2) * 0.06));
    state.cratesSpawned += 1;
  }

  return state;
}

export function fireGunRound(state) {
  const powerUpgrade = 1 + (state.gunPowerLevel || 0) * 0.14;
  const dmg = (state.powerUp === 'pierce' ? 2 : 1) * powerUpgrade;
  const baseAng = state.aimAngle;
  const barrelLen = 0.085;
  const mx = state.gunX + Math.cos(baseAng) * barrelLen;
  const my = state.gunY + Math.sin(baseAng) * barrelLen;

  const angles =
    state.powerUp === 'spread'
      ? [baseAng - 0.16, baseAng, baseAng + 0.16]
      : [baseAng];

  const speed = state.powerUp === 'pierce' ? 1.48 : 1.18;
  for (const ang of angles) {
    state.bullets.push({
      id: state.nextId++,
      x: mx,
      y: my,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      damage: dmg,
      pierceLeft: state.powerUp === 'pierce' ? 2 : 0,
      kind: state.powerUp || 'normal',
      hitIds: new Set(),
    });
  }

  // Eject rotating shell casing to the right
  const ejectAng = baseAng + Math.PI * 0.55 + (nextRand(state) - 0.5) * 0.35;
  const ejectSpd = 0.16 + nextRand(state) * 0.12;
  state.casings.push({
    x: state.gunX + Math.cos(baseAng) * 0.03,
    y: state.gunY + Math.sin(baseAng) * 0.03,
    vx: Math.cos(ejectAng) * ejectSpd,
    vy: Math.sin(ejectAng) * ejectSpd - 0.12,
    rot: nextRand(state) * Math.PI * 2,
    vRot: (nextRand(state) - 0.5) * 18,
    life: 0.75,
  });

  state.recoil = 1.0;
  state.muzzleFlash = 1.0;
}

function detonateCrate(state, crate, events) {
  state.cratesDestroyed += 1;
  state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
  state.comboTimer = 2.4;
  const comboBonus = Math.min(30, (state.combo - 1) * 4);
  state.score += crate.points + comboBonus;
  events.destroyed.push({
    x: crate.x,
    y: crate.y,
    type: crate.type,
    points: crate.points + comboBonus,
  });

  // Spawn 3D splinters
  const cStyle = GUN_CRATE_TYPES[crate.type] || GUN_CRATE_TYPES.wood;
  const count = crate.type === 'boss' ? 18 : 10;
  for (let i = 0; i < count; i++) {
    const ang = nextRand(state) * Math.PI * 2;
    const spd = 0.18 + nextRand(state) * 0.34;
    state.splinters.push({
      x: crate.x + (nextRand(state) - 0.5) * crate.w * 0.6,
      y: crate.y + (nextRand(state) - 0.5) * crate.h * 0.6,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 0.12,
      size: 0.014 + nextRand(state) * 0.016,
      rot: nextRand(state) * Math.PI * 2,
      vRot: (nextRand(state) - 0.5) * 14,
      color: i % 2 === 0 ? cStyle.hex : cStyle.light,
      life: 0.65 + nextRand(state) * 0.25,
      maxLife: 0.9,
    });
  }

  // Drop power-up orb from Ammo crates
  if (crate.type === 'ammo') {
    const kinds = ['spread', 'rapid', 'pierce'];
    const kind = kinds[Math.floor(nextRand(state) * kinds.length)];
    state.pickups.push({
      id: state.nextId++,
      x: crate.x,
      y: crate.y,
      vy: 0.16,
      kind,
      pulse: 0,
    });
  }

  // TNT Chain Explosion!
  if (crate.type === 'tnt') {
    state.blasts.push({ x: crate.x, y: crate.y, r: 0.23, progress: 0 });
    events.tntBoom += 1;
    const blastR = 0.23;
    const survivors = [];
    const alsoDetonate = [];
    for (const other of state.crates) {
      if (other.id === crate.id) continue;
      if (Math.hypot(other.x - crate.x, other.y - crate.y) <= blastR) {
        other.hp -= 5;
        other.hitFlash = 1;
        if (other.hp <= 0) alsoDetonate.push(other);
        else survivors.push(other);
      } else {
        survivors.push(other);
      }
    }
    state.crates = survivors;
    for (const chained of alsoDetonate) {
      detonateCrate(state, chained, events);
    }
  }
}

export function triggerGunAirStrike(state) {
  const events = { shotFired: false, hits: 0, destroyed: [], tntBoom: 0, powerUp: null, wonNow: false, lostNow: false };
  // Blast up to 5 lowest crates cleanly
  state.crates.sort((a, b) => b.y - a.y);
  const toClear = state.crates.splice(0, Math.min(5, state.crates.length));
  for (const c of toClear) {
    state.blasts.push({ x: c.x, y: c.y, r: 0.18, progress: 0 });
    detonateCrate(state, c, events);
  }
  if (state.cratesDestroyed >= state.config.targetCrates && state.score >= state.config.targetScore) {
    state.won = true;
    events.wonNow = true;
  }
  return events;
}

export function reviveGunPlayer(state) {
  // Push remaining crates up and clear any near danger line
  state.crates = state.crates.filter((c) => c.y < 0.45);
  for (const c of state.crates) {
    c.y = Math.max(0.08, c.y - 0.16);
  }
  state.powerUp = 'spread';
  state.powerUpTimer = 8;
  state.lost = false;
}

export function stepGunSimulation(state, dt) {
  const events = {
    shotFired: false,
    hits: 0,
    destroyed: [],
    tntBoom: 0,
    powerUp: null,
    wonNow: false,
    lostNow: false,
  };
  if (state.won || state.lost) return events;

  // 1. Decay timers & weapon recoil
  state.recoil = Math.max(0, state.recoil - dt * 6.5);
  state.muzzleFlash = Math.max(0, state.muzzleFlash - dt * 11);
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer === 0) state.combo = 0;
  }
  if (state.powerUpTimer > 0) {
    state.powerUpTimer = Math.max(0, state.powerUpTimer - dt);
    if (state.powerUpTimer === 0) state.powerUp = null;
  }

  // 2. Auto-fire when holding/aiming
  state.fireCooldown = Math.max(0, state.fireCooldown - dt);
  if (state.firing && state.fireCooldown <= 0) {
    const rateUpgrade = 1 + (state.gunPowerLevel || 0) * 0.12;
    const baseInterval = state.powerUp === 'rapid' ? 0.105 : 0.185;
    state.fireCooldown = baseInterval / rateUpgrade;
    fireGunRound(state);
    events.shotFired = true;
  }

  // 3. Spawn incoming crates cleanly up to mission target
  state.spawnTimer -= dt;
  const remainingNeed = Math.max(0, state.config.targetCrates - state.cratesDestroyed - state.crates.length);
  if (
    state.spawnTimer <= 0 &&
    state.crates.length < state.config.maxOnScreen &&
    (remainingNeed > 0 || state.score < state.config.targetScore)
  ) {
    state.spawnTimer = state.config.spawnInterval * (0.82 + nextRand(state) * 0.35);
    if (
      state.config.hasBoss &&
      !state.bossSpawned &&
      state.cratesDestroyed >= Math.floor(state.config.targetCrates * 0.55)
    ) {
      state.bossSpawned = true;
      state.crates.push(makeCrate(state, 'boss', 0.5, -0.07));
    } else {
      state.crates.push(makeCrate(state));
    }
    state.cratesSpawned += 1;
  }

  // 4. Advance bullets & check crate / pickup collisions
  const nextBullets = [];
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -0.05 || b.x > 1.05 || b.y < -0.06 || b.y > 1.05) continue;

    let consumed = false;
    // Check pickups first (shooting a power-up orb activates it immediately!)
    for (let pIdx = state.pickups.length - 1; pIdx >= 0; pIdx--) {
      const pk = state.pickups[pIdx];
      if (Math.hypot(b.x - pk.x, b.y - pk.y) <= 0.045) {
        state.powerUp = pk.kind;
        state.powerUpTimer = 9.5;
        events.powerUp = pk.kind;
        state.pickups.splice(pIdx, 1);
      }
    }

    // Check crates
    for (let cIdx = state.crates.length - 1; cIdx >= 0; cIdx--) {
      const cr = state.crates[cIdx];
      if (b.hitIds.has(cr.id)) continue;
      if (
        b.x >= cr.x - cr.w * 0.54 &&
        b.x <= cr.x + cr.w * 0.54 &&
        b.y >= cr.y - cr.h * 0.56 &&
        b.y <= cr.y + cr.h * 0.56
      ) {
        b.hitIds.add(cr.id);
        cr.hp -= b.damage;
        cr.hitFlash = 1.0;
        cr.wobble = 1.0;
        events.hits += 1;

        if (cr.hp <= 0) {
          state.crates.splice(cIdx, 1);
          detonateCrate(state, cr, events);
        }

        if (b.pierceLeft > 0) {
          b.pierceLeft -= 1;
        } else {
          consumed = true;
          break;
        }
      }
    }
    if (!consumed) nextBullets.push(b);
  }
  state.bullets = nextBullets;

  // 5. Advance falling pickups (auto-collect if reaching gun line)
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.y += pk.vy * dt;
    pk.pulse += dt * 6;
    if (pk.y >= state.gunY - 0.05) {
      state.powerUp = pk.kind;
      state.powerUpTimer = 9.5;
      events.powerUp = pk.kind;
      state.pickups.splice(i, 1);
    }
  }

  // 6. Advance crates & check Danger Line breach
  for (const cr of state.crates) {
    cr.y += cr.vy * dt;
    if (cr.hitFlash > 0) cr.hitFlash = Math.max(0, cr.hitFlash - dt * 5.5);
    if (cr.wobble > 0) cr.wobble = Math.max(0, cr.wobble - dt * 6.0);
    if (cr.y + cr.h * 0.5 >= state.dangerY) {
      state.lost = true;
      events.lostNow = true;
      break;
    }
  }

  // 7. Advance casings, splinters, blasts
  for (let i = state.casings.length - 1; i >= 0; i--) {
    const cs = state.casings[i];
    cs.vy += 0.85 * dt;
    cs.x += cs.vx * dt;
    cs.y += cs.vy * dt;
    cs.rot += cs.vRot * dt;
    cs.life -= dt;
    if (cs.life <= 0) state.casings.splice(i, 1);
  }
  for (let i = state.splinters.length - 1; i >= 0; i--) {
    const sp = state.splinters[i];
    sp.vy += 0.65 * dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.rot += sp.vRot * dt;
    sp.life -= dt;
    if (sp.life <= 0) state.splinters.splice(i, 1);
  }
  for (let i = state.blasts.length - 1; i >= 0; i--) {
    const bl = state.blasts[i];
    bl.progress += dt * 2.8;
    if (bl.progress >= 1) state.blasts.splice(i, 1);
  }

  // 8. Check Mission Completion!
  if (
    !state.lost &&
    state.cratesDestroyed >= state.config.targetCrates &&
    state.score >= state.config.targetScore
  ) {
    state.won = true;
    events.wonNow = true;
  }

  return events;
}
