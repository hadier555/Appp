// 60 FPS Shoot the Box: Gun Game Simulation Engine (Rewritten Side-View Left-to-Right, Zero-Crash Queue Physics)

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
  wood: { name: 'Supply Crate', hex: '#EA7A14', light: '#FFD480', dark: '#7C3200', border: '#FFB84D' },
  steel: { name: 'Armored Box', hex: '#4B6B94', light: '#B8D4F5', dark: '#1A2D4A', border: '#FFC800' },
  starvault: { name: 'Star Vault', hex: '#7C3AED', light: '#C4B5FD', dark: '#3B0764', border: '#38BDF8' },
  chest: { name: 'Crown Chest', hex: '#DC2626', light: '#FCA5A5', dark: '#7F1D1D', border: '#FFE600' },
  tnt: { name: 'Hazard TNT', hex: '#EF4444', light: '#FCA5A5', dark: '#7F1D1D', border: '#FFE600' },
  mystery: { name: 'Mystery Cube', hex: '#0284C7', light: '#67E8F9', dark: '#0C4A6E', border: '#FFD426' },
  boss: { name: 'Neon Boss Cube', hex: '#D946EF', light: '#67E8F9', dark: '#1E1B4B', border: '#22D3EE' },
};

export const DEFAULT_WEAPON_SPEC = {
  id: 'gun_neon',
  name: 'Pistol',
  gunModel: 'pistol',
  damageMult: 1.0,
  fireRateMult: 1.0,
  magSize: 12,
  reloadSec: 0.68,
  critChance: 0.12,
  pellets: 1,
  pierce: 0,
  shellType: 'brass',
  bulletColor: '#38BDF8',
};

export function getGunLevelConfig(level) {
  const lvl = Math.max(1, Math.floor(Number(level) || 1));
  if (lvl === 1) {
    return {
      targetCrates: 10,
      targetScore: 220,
      baseSpeed: 0.034,
      spawnInterval: 1.42,
      maxOnScreen: 7,
      baseHp: 2,
      hasBoss: false,
      missionTitle: 'Blast 10 Supply Crates',
      difficultyLabel: 'Easy',
    };
  }
  if (lvl === 2) {
    return {
      targetCrates: 15,
      targetScore: 420,
      baseSpeed: 0.041,
      spawnInterval: 1.24,
      maxOnScreen: 9,
      baseHp: 3,
      hasBoss: false,
      missionTitle: 'Smash 15 Armored & Mystery Crates',
      difficultyLabel: 'Medium',
    };
  }
  if (lvl === 3) {
    return {
      targetCrates: 20,
      targetScore: 680,
      baseSpeed: 0.048,
      spawnInterval: 1.08,
      maxOnScreen: 10,
      baseHp: 4,
      hasBoss: true,
      missionTitle: 'Clear 20 Crates + Neon Boss Cube',
      difficultyLabel: 'Hard',
    };
  }
  const hasBoss = lvl % 3 === 0;
  const targetCrates = Math.min(46, 20 + Math.floor((lvl - 3) * 1.35));
  return {
    targetCrates,
    targetScore: 680 + (lvl - 3) * 130,
    baseSpeed: Math.min(0.08, 0.049 + (lvl - 3) * 0.0013),
    spawnInterval: Math.max(0.68, 1.08 - (lvl - 3) * 0.013),
    maxOnScreen: Math.min(14, 10 + Math.floor((lvl - 3) / 4)),
    baseHp: Math.min(18, 4 + Math.floor((lvl - 3) / 2.4)),
    hasBoss,
    missionTitle: hasBoss ? `Blast ${targetCrates} Crates + Boss` : `Blast ${targetCrates} Crates`,
    difficultyLabel: lvl >= 6 ? 'Extreme' : 'Hard',
  };
}

function nextRand(state) {
  state.rngSeed = (state.rngSeed * 1664525 + 1013904223) >>> 0;
  return state.rngSeed / 4294967296;
}

function createEmptyEvents() {
  return {
    shotFired: false,
    reloadStarted: false,
    hits: 0,
    crits: 0,
    damagePopups: [],
    destroyed: [],
    tntBoom: 0,
    coinBurst: 0,
    powerUp: null,
    wonNow: false,
    lostNow: false,
  };
}

function makeCrate(state, forceType = null, customX = 1.06, customY = null) {
  const cfg = state.config;
  const r = nextRand(state);
  let type = forceType;
  if (!type) {
    if (r < 0.12) type = 'tnt';
    else if (r < 0.25) type = 'mystery';
    else if (r < 0.36) type = 'chest';
    else if (r < 0.5 && state.level >= 2) type = 'starvault';
    else if (r < 0.7 && state.level >= 2) type = 'steel';
    else type = 'wood';
  }

  const isBoss = type === 'boss';
  const w = isBoss ? 0.2 : type === 'steel' || type === 'starvault' ? 0.145 : 0.135;
  const h = isBoss ? 0.145 : type === 'steel' || type === 'starvault' ? 0.1 : 0.094;
  const minY = h * 0.5 + 0.13;
  const maxY = 1 - h * 0.5 - 0.13;
  const y = customY !== null ? customY : minY + nextRand(state) * Math.max(0.05, maxY - minY);

  let hp = cfg.baseHp;
  if (type === 'wood') hp = Math.max(1, Math.round(cfg.baseHp * 0.85));
  else if (type === 'steel') hp = Math.max(2, Math.round(cfg.baseHp * 1.75));
  else if (type === 'starvault') hp = Math.max(3, Math.round(cfg.baseHp * 2.1));
  else if (type === 'chest') hp = Math.max(2, Math.round(cfg.baseHp * 1.45));
  else if (type === 'tnt') hp = 1;
  else if (type === 'mystery') hp = Math.max(1, Math.round(cfg.baseHp * 1.1));
  else if (type === 'boss') hp = Math.max(12, cfg.baseHp * 5 + state.level * 2);

  const speedMult = isBoss
    ? 0.52
    : type === 'starvault' || type === 'steel'
    ? 0.84
    : type === 'mystery' || type === 'chest'
    ? 1.04
    : 1.0;

  const points =
    isBoss
      ? 180
      : type === 'chest'
      ? 75
      : type === 'starvault'
      ? 55
      : type === 'steel'
      ? 40
      : type === 'mystery'
      ? 45
      : type === 'tnt'
      ? 30
      : 22;

  return {
    id: state.nextId++,
    type,
    x: customX,
    y,
    w,
    h,
    vx: -cfg.baseSpeed * speedMult,
    knockX: 0,
    knockVx: 0,
    hp,
    maxHp: hp,
    hitFlash: 0,
    wobble: 0,
    points,
    rot: (nextRand(state) - 0.5) * 0.07,
  };
}

export function applyGunWeaponProfile(state, weaponSpec = null, weaponUpgradeLevel = 0) {
  const spec = weaponSpec || DEFAULT_WEAPON_SPEC;
  const wLv = Math.max(0, Math.min(5, Math.floor(Number(weaponUpgradeLevel) || 0)));
  const prevMax = state.maxAmmo || 12;
  const newMax = Math.max(6, Math.round((spec.magSize || 12) + wLv * 2));
  const upgradeDmgMult = 1 + wLv * 0.12;
  const upgradeRateMult = 1 + wLv * 0.07;

  state.weapon = {
    id: spec.id || 'gun_neon',
    name: spec.name || 'Pistol',
    gunModel: spec.gunModel || 'pistol',
    damageMult: (Number.isFinite(spec.damageMult) ? spec.damageMult : 1.0) * upgradeDmgMult,
    fireRateMult: (Number.isFinite(spec.fireRateMult) ? spec.fireRateMult : 1.0) * upgradeRateMult,
    magSize: newMax,
    reloadSec: Math.max(0.28, (Number.isFinite(spec.reloadSec) ? spec.reloadSec : 0.68) * (1 - wLv * 0.05)),
    critChance: Math.min(0.45, (Number.isFinite(spec.critChance) ? spec.critChance : 0.14) + wLv * 0.02),
    pellets: Math.max(1, Math.round(spec.pellets || 1)),
    pierce: Math.max(0, Math.round(spec.pierce || 0)),
    shellType: spec.shellType || 'brass',
    bulletColor: spec.bulletColor || '#38BDF8',
    weaponLevel: wLv + 1,
  };
  state.maxAmmo = newMax;
  if (!Number.isFinite(state.ammo) || state.ammo > newMax || state.ammo === prevMax) {
    state.ammo = newMax;
  }
  state.reloadDuration = state.weapon.reloadSec;
}

export function generateGunLevel(level, gunPowerUpgradeLevel = 0, weaponSpec = null, weaponUpgradeLevel = 0) {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  const cfg = getGunLevelConfig(safeLevel);
  const rng = mulberry32(77319 + safeLevel * 4999);
  const spec = weaponSpec || DEFAULT_WEAPON_SPEC;
  const maxAmmo = Math.max(6, Math.round(spec.magSize || 12));

  const state = {
    level: safeLevel,
    config: cfg,
    rngSeed: (safeLevel * 134775813 + 77319) >>> 0,
    nextId: 1,
    gunX: 0.155,
    gunY: 0.54,
    dangerX: 0.255,
    aimAngle: 0,
    firing: false,
    fireCooldown: 0,
    recoil: 0,
    muzzleFlash: 0,
    screenShake: 0,
    gunPowerLevel: Math.max(0, Number(gunPowerUpgradeLevel) || 0),
    damageBoostMult: 1.0,
    weapon: null,
    ammo: maxAmmo,
    maxAmmo,
    reloadTimer: 0,
    reloadDuration: Number.isFinite(spec.reloadSec) ? spec.reloadSec : 0.68,
    powerUp: null, // null | 'spread' | 'rapid' | 'pierce' | 'magnet' | 'shield'
    powerUpTimer: 0,
    crates: [],
    bullets: [],
    casings: [],
    splinters: [],
    coinParticles: [],
    pickups: [],
    blasts: [],
    spawnTimer: 0.42,
    cratesDestroyed: 0,
    cratesSpawned: 0,
    bossSpawned: false,
    score: 0,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    won: false,
    lost: false,
  };

  applyGunWeaponProfile(state, spec, weaponUpgradeLevel);

  // Seed initial formation of 3 incoming crates on the RIGHT
  const startXs = [0.64, 0.79, 0.92];
  const startYs = [0.3, 0.54, 0.75];
  for (let i = 0; i < startXs.length; i++) {
    const t = i === 1 ? 'mystery' : i === 2 && rng() < 0.5 ? 'chest' : 'wood';
    state.crates.push(makeCrate(state, t, startXs[i], startYs[i]));
    state.cratesSpawned += 1;
  }

  return state;
}

export function fireGunRound(state) {
  const weapon = state.weapon || DEFAULT_WEAPON_SPEC;
  const powerUpgrade = 1 + (state.gunPowerLevel || 0) * 0.14;
  const boostMult = state.damageBoostMult || 1.0;
  const gunDmg = (weapon.damageMult || 1.0) * boostMult;
  const isCrit = nextRand(state) < (weapon.critChance || 0.14);
  const dmg = (state.powerUp === 'pierce' ? 1.85 : 1) * powerUpgrade * gunDmg * (isCrit ? 1.75 : 1);
  const baseAng = state.aimAngle || 0;
  const model = weapon.gunModel || 'pistol';
  const longModel =
    model.startsWith('ak') ||
    model === 'sniper' ||
    model === 'm4a1' ||
    model === 'scar' ||
    model === 'shotgun' ||
    model === 'minigun' ||
    model === 'laser';
  const barrelLen = longModel ? 0.1 : 0.08;
  const mx = state.gunX + Math.cos(baseAng) * barrelLen;
  const my = state.gunY + Math.sin(baseAng) * barrelLen;

  let angles = [baseAng];
  const pellets = weapon.pellets || 1;
  if (state.powerUp === 'spread') {
    angles =
      pellets >= 3
        ? [baseAng - 0.18, baseAng - 0.07, baseAng, baseAng + 0.07, baseAng + 0.18]
        : [baseAng - 0.14, baseAng, baseAng + 0.14];
  } else if (pellets === 3) {
    angles = [baseAng - 0.11, baseAng, baseAng + 0.11];
  } else if (pellets === 2) {
    angles = [baseAng - 0.045, baseAng + 0.045];
  }

  const speed = state.powerUp === 'pierce' || model === 'sniper' ? 1.62 : 1.3;
  const basePierce = (weapon.pierce || 0) + (state.powerUp === 'pierce' ? 2 : 0);
  const shellStyle = weapon.shellType || 'brass';

  if (state.bullets.length < 120) {
    for (const ang of angles) {
      state.bullets.push({
        id: state.nextId++,
        x: mx,
        y: my,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        damage: dmg,
        isCrit,
        pierceLeft: basePierce,
        kind: state.powerUp || 'normal',
        shellType: shellStyle,
        color: isCrit ? '#FFE600' : weapon.bulletColor || '#38BDF8',
        hitIds: new Set(),
      });
    }
  }

  // Cap casings cleanly for low-end Android phones
  if (state.casings.length < 48) {
    const ejectAng = baseAng - Math.PI * 0.65 + (nextRand(state) - 0.5) * 0.35;
    const ejectSpd = 0.18 + nextRand(state) * 0.12;
    state.casings.push({
      x: state.gunX + Math.cos(baseAng) * 0.02,
      y: state.gunY + Math.sin(baseAng) * 0.02,
      vx: Math.cos(ejectAng) * ejectSpd,
      vy: Math.sin(ejectAng) * ejectSpd - 0.14,
      rot: nextRand(state) * Math.PI * 2,
      vRot: (nextRand(state) - 0.5) * 20,
      isShotgunShell: shellStyle === 'shotgun',
      life: 0.7,
    });
  }

  state.recoil = 1.0;
  state.muzzleFlash = 1.0;
}

function spawnCoinBurst(state, x, y, count) {
  if (state.coinParticles.length >= 48) return;
  const cap = Math.min(count, 48 - state.coinParticles.length);
  for (let i = 0; i < cap; i++) {
    const ang = -Math.PI * 0.5 + (nextRand(state) - 0.5) * Math.PI * 1.4;
    const spd = 0.16 + nextRand(state) * 0.24;
    state.coinParticles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 0.15,
      r: 0.017 + nextRand(state) * 0.008,
      spin: nextRand(state) * Math.PI * 2,
      life: 0.72 + nextRand(state) * 0.22,
      maxLife: 0.94,
    });
  }
}

function applyPowerUp(state, kind, events) {
  if (kind === 'shield') {
    for (const cr of state.crates) {
      cr.x = Math.min(0.95, cr.x + 0.22);
      cr.knockVx = 0.18;
    }
    state.blasts.push({ x: state.dangerX + 0.04, y: state.gunY, r: 0.3, progress: 0, isShield: true });
    state.powerUp = 'shield';
    state.powerUpTimer = 8.0;
  } else {
    state.powerUp = kind;
    state.powerUpTimer = 9.5;
  }
  state.ammo = state.maxAmmo;
  state.reloadTimer = 0;
  events.powerUp = kind;
}

// Safe iterative queue-based crate detonation (never mutates array while caller iterates, never infinite-loops)
function detonateCratesQueue(state, initialCrates, events) {
  const queue = initialCrates.slice();
  const detonatedIds = new Set();

  while (queue.length > 0) {
    const crate = queue.shift();
    if (!crate || detonatedIds.has(crate.id)) continue;
    detonatedIds.add(crate.id);

    state.cratesDestroyed += 1;
    state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
    state.comboTimer = 2.6;
    if (state.combo > (state.maxCombo || 0)) {
      state.maxCombo = state.combo;
    }
    const comboBonus = Math.min(40, (state.combo - 1) * 5);
    const pts = (crate.points || 22) + comboBonus;
    state.score += pts;

    const isChestOrBoss = crate.type === 'chest' || crate.type === 'boss' || crate.type === 'starvault';
    events.destroyed.push({
      x: crate.x,
      y: crate.y,
      type: crate.type,
      points: pts,
      isCoinBurst: isChestOrBoss,
    });

    const cStyle = GUN_CRATE_TYPES[crate.type] || GUN_CRATE_TYPES.wood;
    const count = crate.type === 'boss' ? 16 : 10;
    const availSplinters = Math.max(0, 72 - state.splinters.length);
    const emitCount = Math.min(count, availSplinters);
    for (let i = 0; i < emitCount; i++) {
      const ang = nextRand(state) * Math.PI * 2;
      const spd = 0.18 + nextRand(state) * 0.36;
      state.splinters.push({
        x: crate.x + (nextRand(state) - 0.5) * crate.w * 0.6,
        y: crate.y + (nextRand(state) - 0.5) * crate.h * 0.6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.12,
        size: 0.015 + nextRand(state) * 0.016,
        rot: nextRand(state) * Math.PI * 2,
        vRot: (nextRand(state) - 0.5) * 16,
        color: i % 2 === 0 ? cStyle.hex : cStyle.light,
        life: 0.62 + nextRand(state) * 0.22,
        maxLife: 0.84,
      });
    }

    if (crate.type === 'boss') {
      spawnCoinBurst(state, crate.x, crate.y, 12);
      events.coinBurst += 1;
      state.screenShake = Math.max(state.screenShake || 0, 0.7);
    } else if (crate.type === 'chest') {
      spawnCoinBurst(state, crate.x, crate.y, 8);
      events.coinBurst += 1;
    } else if (crate.type === 'starvault' || state.combo % 4 === 0) {
      spawnCoinBurst(state, crate.x, crate.y, 5);
    }

    if (crate.type === 'mystery' || crate.type === 'starvault') {
      const kinds = ['spread', 'rapid', 'pierce', 'shield', 'magnet'];
      const kind = kinds[Math.floor(nextRand(state) * kinds.length)];
      state.pickups.push({
        id: state.nextId++,
        x: crate.x,
        y: crate.y,
        vx: -0.17,
        kind,
        pulse: 0,
      });
    }

    if (crate.type === 'tnt') {
      state.blasts.push({ x: crate.x, y: crate.y, r: 0.26, progress: 0 });
      state.screenShake = Math.max(state.screenShake || 0, 0.55);
      events.tntBoom += 1;
      const blastR = 0.26;
      for (const other of state.crates) {
        if (!other || detonatedIds.has(other.id) || other.hp <= 0) continue;
        if (Math.hypot((other.x + (other.knockX || 0)) - crate.x, other.y - crate.y) <= blastR) {
          other.hp -= 6;
          other.hitFlash = 1;
          other.wobble = 1;
          if (other.hp <= 0) {
            queue.push(other);
          }
        }
      }
    }
  }

  // Filter out all destroyed/detonated crates safely in ONE pass
  if (detonatedIds.size > 0) {
    state.crates = state.crates.filter((c) => c && c.hp > 0 && !detonatedIds.has(c.id));
  }
}

export function triggerGunAirStrike(state) {
  const events = createEmptyEvents();
  if (!state || state.won || state.lost) return events;

  state.crates.sort((a, b) => a.x - b.x);
  const toClear = state.crates.slice(0, Math.min(5, state.crates.length));
  for (const c of toClear) {
    c.hp = 0;
    state.blasts.push({ x: c.x, y: c.y, r: 0.2, progress: 0 });
  }
  detonateCratesQueue(state, toClear, events);

  state.ammo = state.maxAmmo;
  state.reloadTimer = 0;
  if (state.cratesDestroyed >= state.config.targetCrates) {
    state.score = Math.max(state.score, state.config.targetScore);
    state.won = true;
    events.wonNow = true;
  }
  return events;
}

export function reviveGunPlayer(state) {
  if (!state) return;
  state.crates = (state.crates || []).filter((c) => c && c.x > 0.52);
  for (const c of state.crates) {
    c.x = Math.min(0.94, c.x + 0.18);
    c.knockX = 0;
    c.knockVx = 0;
  }
  state.ammo = state.maxAmmo;
  state.reloadTimer = 0;
  state.firing = false;
  state.powerUp = 'spread';
  state.powerUpTimer = 8;
  state.lost = false;
}

export function stepGunSimulation(state, rawDt) {
  const events = createEmptyEvents();
  if (!state || state.won || state.lost) return events;
  const dt = Math.max(0, Math.min(0.05, Number(rawDt) || 0));

  // 1. Decay timers, screen shake, reload & recoil
  state.recoil = Math.max(0, state.recoil - dt * 7.2);
  state.muzzleFlash = Math.max(0, state.muzzleFlash - dt * 12);
  state.screenShake = Math.max(0, (state.screenShake || 0) - dt * 3.2);
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer === 0) state.combo = 0;
  }
  if (state.powerUpTimer > 0) {
    state.powerUpTimer = Math.max(0, state.powerUpTimer - dt);
    if (state.powerUpTimer === 0) state.powerUp = null;
  }

  if (state.reloadTimer > 0) {
    state.reloadTimer = Math.max(0, state.reloadTimer - dt);
    if (state.reloadTimer === 0) {
      state.ammo = state.maxAmmo;
    }
  }

  // 2. Auto-fire when holding/aiming & ammo available
  state.fireCooldown = Math.max(0, state.fireCooldown - dt);
  if (state.firing && state.fireCooldown <= 0 && state.reloadTimer <= 0) {
    if (state.ammo <= 0) {
      state.reloadTimer = state.reloadDuration || 0.65;
      events.reloadStarted = true;
    } else {
      const weaponRate = state.weapon?.fireRateMult || 1.0;
      const rateUpgrade = (1 + (state.gunPowerLevel || 0) * 0.12) * weaponRate;
      const baseInterval = state.powerUp === 'rapid' ? 0.095 : 0.185;
      state.fireCooldown = baseInterval / rateUpgrade;
      fireGunRound(state);
      events.shotFired = true;
      if (state.powerUp !== 'rapid') {
        state.ammo = Math.max(0, state.ammo - 1);
        if (state.ammo === 0) {
          state.reloadTimer = state.reloadDuration || 0.65;
          events.reloadStarted = true;
        }
      }
    }
  }

  // 3. Spawn incoming crates on the RIGHT edge up to mission target
  state.spawnTimer -= dt;
  const remainingNeed = Math.max(0, state.config.targetCrates - state.cratesDestroyed - state.crates.length);
  if (
    state.spawnTimer <= 0 &&
    state.crates.length < state.config.maxOnScreen &&
    remainingNeed > 0
  ) {
    state.spawnTimer = state.config.spawnInterval * (0.82 + nextRand(state) * 0.34);
    if (
      state.config.hasBoss &&
      !state.bossSpawned &&
      state.cratesDestroyed >= Math.floor(state.config.targetCrates * 0.55)
    ) {
      state.bossSpawned = true;
      state.crates.push(makeCrate(state, 'boss', 1.06, 0.52));
    } else {
      state.crates.push(makeCrate(state));
    }
    state.cratesSpawned += 1;
  }

  // 4. Advance bullets rightward & collect destroyed crates cleanly without mid-loop array replacement
  const nextBullets = [];
  const newlyDestroyedCrates = [];

  for (const b of state.bullets) {
    if (state.powerUp === 'magnet' && state.crates.length > 0) {
      let nearest = null;
      let bestD = Infinity;
      for (const cr of state.crates) {
        if (!cr || cr.hp <= 0 || b.hitIds.has(cr.id) || cr.x < b.x - 0.02) continue;
        const d = Math.hypot(cr.x - b.x, cr.y - b.y);
        if (d < bestD) {
          bestD = d;
          nearest = cr;
        }
      }
      if (nearest && bestD > 0.02) {
        const speed = Math.hypot(b.vx, b.vy);
        const wantVy = ((nearest.y - b.y) / bestD) * speed;
        b.vy += (wantVy - b.vy) * Math.min(1, dt * 6.5);
      }
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -0.05 || b.x > 1.08 || b.y < -0.06 || b.y > 1.06) continue;

    for (let pIdx = state.pickups.length - 1; pIdx >= 0; pIdx--) {
      const pk = state.pickups[pIdx];
      if (pk && Math.hypot(b.x - pk.x, b.y - pk.y) <= 0.055) {
        applyPowerUp(state, pk.kind, events);
        state.pickups.splice(pIdx, 1);
      }
    }

    let consumed = false;
    for (let cIdx = state.crates.length - 1; cIdx >= 0; cIdx--) {
      const cr = state.crates[cIdx];
      if (!cr || cr.hp <= 0 || b.hitIds.has(cr.id)) continue;
      const cxEff = cr.x + (cr.knockX || 0);
      if (
        b.x >= cxEff - cr.w * 0.56 &&
        b.x <= cxEff + cr.w * 0.56 &&
        b.y >= cr.y - cr.h * 0.58 &&
        b.y <= cr.y + cr.h * 0.58
      ) {
        b.hitIds.add(cr.id);
        cr.hp -= b.damage;
        cr.hitFlash = 1.0;
        cr.wobble = 1.0;
        cr.knockVx = 0.14;
        events.hits += 1;
        if (b.isCrit) {
          events.crits += 1;
        }
        if (events.damagePopups.length < 10) {
          events.damagePopups.push({
            x: cxEff,
            y: cr.y - cr.h * 0.4,
            dmg: Math.max(1, Math.round(b.damage * 10)),
            isCrit: !!b.isCrit,
          });
        }

        if (cr.hp <= 0) {
          newlyDestroyedCrates.push(cr);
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

  // Process all crate deaths + TNT chain reactions in one crash-proof queue!
  if (newlyDestroyedCrates.length > 0) {
    detonateCratesQueue(state, newlyDestroyedCrates, events);
  }

  // 5. Advance pickups drifting left
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    if (!pk) {
      state.pickups.splice(i, 1);
      continue;
    }
    pk.x += pk.vx * dt;
    if (state.powerUp === 'magnet') {
      pk.y += (state.gunY - pk.y) * Math.min(1, dt * 4);
      pk.x -= 0.08 * dt;
    }
    pk.pulse += dt * 6;
    if (pk.x <= state.gunX + 0.055) {
      applyPowerUp(state, pk.kind, events);
      state.pickups.splice(i, 1);
    } else if (pk.x < -0.05) {
      state.pickups.splice(i, 1);
    }
  }

  // 6. Advance crates leftward & check Defense Line breach
  for (const cr of state.crates) {
    if (!cr) continue;
    cr.x += cr.vx * dt;
    if (cr.knockVx !== 0 || cr.knockX !== 0) {
      cr.knockX += cr.knockVx * dt;
      cr.knockVx -= 0.72 * dt;
      if (cr.knockX < 0) {
        cr.knockX = 0;
        cr.knockVx = 0;
      }
    }
    if (cr.hitFlash > 0) cr.hitFlash = Math.max(0, cr.hitFlash - dt * 5.5);
    if (cr.wobble > 0) cr.wobble = Math.max(0, cr.wobble - dt * 6.0);
    if (cr.x + (cr.knockX || 0) - cr.w * 0.5 <= state.dangerX) {
      if (state.powerUp === 'shield') {
        cr.x = state.dangerX + cr.w * 0.5 + 0.16;
        cr.knockVx = 0.16;
        state.powerUp = null;
        state.powerUpTimer = 0;
        state.blasts.push({ x: state.dangerX + 0.04, y: cr.y, r: 0.25, progress: 0, isShield: true });
      } else {
        state.lost = true;
        state.firing = false;
        events.lostNow = true;
        break;
      }
    }
  }

  // 7. Advance casings, splinters, coins & blasts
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
  for (let i = state.coinParticles.length - 1; i >= 0; i--) {
    const cp = state.coinParticles[i];
    cp.vy += 0.65 * dt;
    cp.x += cp.vx * dt;
    cp.y += cp.vy * dt;
    cp.spin += dt * 10;
    cp.life -= dt;
    if (cp.life <= 0) state.coinParticles.splice(i, 1);
  }
  for (let i = state.blasts.length - 1; i >= 0; i--) {
    const bl = state.blasts[i];
    bl.progress += dt * 2.8;
    if (bl.progress >= 1) state.blasts.splice(i, 1);
  }

  // 8. Check Mission Completion cleanly whenever targetCrates are blasted!
  if (!state.lost && state.cratesDestroyed >= state.config.targetCrates) {
    state.score = Math.max(state.score, state.config.targetScore);
    state.won = true;
    state.firing = false;
    events.wonNow = true;
  }

  return events;
}
