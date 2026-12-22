// 60 FPS Gun Monsters Simulation Engine (Side-View Left-to-Right, 3-Wave Progression: Minions -> Scary Nightmare Monsters -> Mega Boss)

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

export const GUN_MONSTER_TYPES = {
  // Wave 1: Normal / Small Neon Monsters
  slime: {
    name: 'Neon Slime',
    tier: 1,
    isScary: false,
    hex: '#00FF9D',
    light: '#B5FFE2',
    dark: '#006B42',
    border: '#72FFCA',
    eye: '#FFE600',
    spikes: 6,
  },
  spore: {
    name: 'Volt Spore',
    tier: 1,
    isScary: false,
    hex: '#00CCFF',
    light: '#B2F0FF',
    dark: '#004E7A',
    border: '#7CE8FF',
    eye: '#FFE600',
    spikes: 8,
  },
  hopper: {
    name: 'Amber Imp',
    tier: 1,
    isScary: false,
    hex: '#FF9E00',
    light: '#FFE299',
    dark: '#8C3B00',
    border: '#FFD466',
    eye: '#FF1E56',
    spikes: 7,
  },
  boom_germ: {
    name: 'Bio-Bomb',
    tier: 1,
    isScary: false,
    hex: '#FF2E63',
    light: '#FFB3C6',
    dark: '#7A0022',
    border: '#FFE600',
    eye: '#FFE600',
    spikes: 10,
  },
  orb_germ: {
    name: 'Power Mutant',
    tier: 1,
    isScary: false,
    hex: '#D438FF',
    light: '#F4BCFF',
    dark: '#57058C',
    border: '#00F5E9',
    eye: '#00F5E9',
    spikes: 9,
  },

  // Wave 2: Scarier Nightmare Monsters (horns, fangs, glowing red/violet eyes)
  fang_demon: {
    name: 'Fang Demon',
    tier: 2,
    isScary: true,
    hex: '#C80E3B',
    light: '#FF7597',
    dark: '#3D0214',
    border: '#FF3B6B',
    eye: '#FFE600',
    spikes: 11,
  },
  shadow_skull: {
    name: 'Dread Wraith',
    tier: 2,
    isScary: true,
    hex: '#6D28D9',
    light: '#C4B5FD',
    dark: '#1E0845',
    border: '#E879F9',
    eye: '#FF1E56',
    spikes: 12,
  },
  acid_stalker: {
    name: 'Venom Stalker',
    tier: 2,
    isScary: true,
    hex: '#4D7C0F',
    light: '#BEF264',
    dark: '#1A2E05',
    border: '#A3E635',
    eye: '#FF1E56',
    spikes: 13,
  },

  // Wave 3: Giant Boss Monster
  boss: {
    name: 'NIGHTMARE OVERLORD',
    tier: 3,
    isScary: true,
    isBoss: true,
    hex: '#B91C1C',
    light: '#FCA5A5',
    dark: '#2B040E',
    border: '#FFE600',
    eye: '#FFE600',
    aura: '#FF1E56',
    spikes: 16,
  },
};

export const GUN_BOSS_TITLES = [
  'NIGHTMARE OVERLORD',
  'ABYSS FANG TITAN',
  'SOLAR TERROR BEAST',
  'CRIMSON DOOM KING',
];

export const GUN_MEGA_BOSS_TITLES = [
  'APEX DOOM TITAN',
  'OMEGA DREAD COLOSSUS',
  'VOID REAPER EMPEROR',
  'APOCALYPSE BEHEMOTH',
];

export const GUN_ARTIFACT_TYPES = [
  {
    id: 'plasma_core',
    name: 'Plasma Core',
    short: 'OVERCHARGE',
    shape: 'bolt',
    hex: '#00F5E9',
    secondary: '#1D8BFF',
    coins: 15,
    powerUp: 'pierce',
  },
  {
    id: 'golden_drum',
    name: 'Golden Drum',
    short: 'GOLD DRUM',
    shape: 'crown',
    hex: '#FFD82E',
    secondary: '#FF9F1A',
    coins: 25,
    powerUp: 'rapid',
  },
  {
    id: 'aegis_crest',
    name: 'Aegis Crest',
    short: 'AEGIS',
    shape: 'shield',
    hex: '#00FF9D',
    secondary: '#10B981',
    coins: 20,
    powerUp: 'shield',
  },
  {
    id: 'hydra_prism',
    name: 'Hydra Prism',
    short: 'HYDRA 5X',
    shape: 'prism',
    hex: '#E879F9',
    secondary: '#9B4DFF',
    coins: 22,
    powerUp: 'spread',
  },
];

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
      wave1Target: 6,
      wave2Target: 4,
      targetMonsters: 11, // 6 small + 4 scary + 1 boss
      targetScore: 340,
      baseSpeed: 0.032,
      spawnInterval: 1.38,
      maxOnScreen: 6,
      baseHp: 2,
      hasBoss: true,
      missionTitle: '6 Germs -> 4 Scary Beasts -> Boss!',
      difficultyLabel: 'Easy',
    };
  }
  if (lvl === 2) {
    return {
      wave1Target: 8,
      wave2Target: 6,
      targetMonsters: 15,
      targetScore: 540,
      baseSpeed: 0.038,
      spawnInterval: 1.22,
      maxOnScreen: 7,
      baseHp: 3,
      hasBoss: true,
      missionTitle: '8 Germs -> 6 Nightmare Monsters -> Boss!',
      difficultyLabel: 'Medium',
    };
  }
  if (lvl === 3) {
    return {
      wave1Target: 10,
      wave2Target: 8,
      targetMonsters: 19,
      targetScore: 760,
      baseSpeed: 0.043,
      spawnInterval: 1.1,
      maxOnScreen: 8,
      baseHp: 4,
      hasBoss: true,
      missionTitle: '10 Germs -> 8 Nightmare Monsters -> Boss!',
      difficultyLabel: 'Hard',
    };
  }
  const wave1Target = Math.min(24, 10 + Math.floor((lvl - 3) * 0.7));
  const wave2Target = Math.min(18, 8 + Math.floor((lvl - 3) * 0.6));
  const targetMonsters = wave1Target + wave2Target + 1;
  const isMegaBossLevel = lvl % 10 === 0;
  return {
    wave1Target,
    wave2Target,
    targetMonsters,
    targetScore: (760 + (lvl - 3) * 145) + (isMegaBossLevel ? 450 : 0),
    baseSpeed: Math.min(0.072, 0.044 + (lvl - 3) * 0.0012),
    spawnInterval: Math.max(0.68, 1.08 - (lvl - 3) * 0.012),
    maxOnScreen: Math.min(12, 8 + Math.floor((lvl - 3) / 4)),
    baseHp: Math.min(16, 4 + Math.floor((lvl - 3) / 2.5)),
    hasBoss: true,
    isMegaBossLevel,
    missionTitle: isMegaBossLevel
      ? `LVL ${lvl} MEGA TITAN BOSS! (${wave1Target} -> ${wave2Target} -> TITAN)`
      : `Wave 1 (${wave1Target}) -> Nightmare (${wave2Target}) -> Boss!`,
    difficultyLabel: isMegaBossLevel ? 'TITAN' : lvl >= 7 ? 'Extreme' : 'Hard',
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
    coinsEarned: 0,
    powerUp: null,
    waveChanged: 0,
    bossSpawned: false,
    bossKilled: false,
    wonNow: false,
    lostNow: false,
  };
}

function pickMonsterTypeForWave(state, wave) {
  const r = nextRand(state);
  if (wave === 1) {
    if (r < 0.14) return 'boom_germ';
    if (r < 0.28) return 'orb_germ';
    if (r < 0.52) return 'slime';
    if (r < 0.76) return 'spore';
    return 'hopper';
  }
  // Wave 2: Scary Nightmare Monsters + occasional explosive/orb mutant
  if (r < 0.12) return 'boom_germ';
  if (r < 0.24) return 'orb_germ';
  if (r < 0.5) return 'fang_demon';
  if (r < 0.75) return 'shadow_skull';
  return 'acid_stalker';
}

function makeMonster(state, forceType = null, customX = 1.05, customY = null, tierOverride = null) {
  const cfg = state.config;
  const wave = tierOverride || state.wave || 1;
  const type = forceType || pickMonsterTypeForWave(state, wave);
  const style = GUN_MONSTER_TYPES[type] || GUN_MONSTER_TYPES.slime;
  const isBoss = type === 'boss';
  const isMegaBoss = isBoss && Boolean(cfg.isMegaBossLevel || (state.level > 0 && state.level % 10 === 0));
  const isScary = Boolean(style.isScary || wave >= 2);

  const w = isMegaBoss ? 0.28 : isBoss ? 0.225 : isScary ? 0.16 : 0.135;
  const h = isMegaBoss ? 0.24 : isBoss ? 0.185 : isScary ? 0.13 : 0.105;
  const minY = h * 0.5 + 0.14;
  const maxY = 1 - h * 0.5 - 0.14;
  const y = customY !== null ? customY : minY + nextRand(state) * Math.max(0.05, maxY - minY);

  let hp = cfg.baseHp;
  if (type === 'slime' || type === 'spore' || type === 'hopper') {
    hp = Math.max(1, Math.round(cfg.baseHp * 0.9));
  } else if (type === 'boom_germ') {
    hp = 1;
  } else if (type === 'orb_germ') {
    hp = Math.max(1, Math.round(cfg.baseHp * 1.15));
  } else if (type === 'fang_demon') {
    hp = Math.max(3, Math.round(cfg.baseHp * 1.85));
  } else if (type === 'shadow_skull') {
    hp = Math.max(3, Math.round(cfg.baseHp * 2.15));
  } else if (type === 'acid_stalker') {
    hp = Math.max(4, Math.round(cfg.baseHp * 2.35));
  } else if (type === 'boss') {
    const baseBossHp = Math.max(18, cfg.baseHp * 7 + state.level * 4);
    hp = isMegaBoss ? Math.round(baseBossHp * 2.6 + state.level * 6) : baseBossHp;
  }

  const speedMult = isMegaBoss
    ? 0.42
    : isBoss
    ? 0.36
    : type === 'shadow_skull' || type === 'acid_stalker'
    ? 0.86
    : type === 'fang_demon'
    ? 0.92
    : 1.0;

  const points = isMegaBoss
    ? 900 + state.level * 45
    : isBoss
    ? 280 + state.level * 20
    : isScary
    ? 58
    : type === 'orb_germ'
    ? 45
    : type === 'boom_germ'
    ? 36
    : 24;

  const coinValue = isMegaBoss
    ? 60 + Math.min(80, state.level * 2)
    : isBoss
    ? 18 + Math.min(20, state.level)
    : isScary
    ? 2
    : 1;

  const bossName = isMegaBoss
    ? GUN_MEGA_BOSS_TITLES[(Math.floor(state.level / 10) - 1) % GUN_MEGA_BOSS_TITLES.length]
    : GUN_BOSS_TITLES[(state.level - 1) % GUN_BOSS_TITLES.length];

  return {
    id: state.nextId++,
    type,
    name: isBoss ? bossName : style.name,
    waveTier: isBoss ? 3 : isScary ? 2 : 1,
    isScary,
    isBoss,
    isMegaBoss,
    x: customX,
    y,
    w,
    h,
    vx: -cfg.baseSpeed * speedMult,
    baseVx: -cfg.baseSpeed * speedMult,
    bobPhase: nextRand(state) * Math.PI * 2,
    lungeTimer: isMegaBoss ? 2.4 : isBoss ? 3.8 : 0,
    lungeActive: 0,
    knockX: 0,
    knockVx: 0,
    hp,
    maxHp: hp,
    hitFlash: 0,
    wobble: 0,
    points,
    coinValue,
    rot: 0,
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

export function generateGunLevel(
  level,
  gunPowerUpgradeLevel = 0,
  weaponSpec = null,
  weaponUpgradeLevel = 0,
  gunBountyLevel = 0
) {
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
    gunBountyLevel: Math.max(0, Number(gunBountyLevel) || 0),
    damageBoostMult: 1.0,
    weapon: null,
    ammo: maxAmmo,
    maxAmmo,
    reloadTimer: 0,
    reloadDuration: Number.isFinite(spec.reloadSec) ? spec.reloadSec : 0.68,
    powerUp: null,
    powerUpTimer: 0,
    wave: 1, // 1 = Small Monsters -> 2 = Scary Nightmare Monsters -> 3 = Boss Monster
    waveBannerTimer: 1.6,
    waveBannerText: 'WAVE 1 • NEON MONSTERS',
    bossCountdown: 0,
    monsters: [],
    bullets: [],
    casings: [],
    splinters: [],
    coinParticles: [],
    pickups: [],
    blasts: [],
    gunArtifacts: [],
    artifactSpawnTimer: 3.8,
    artifactFx: [],
    hitSparks: [],
    muzzleRings: [],
    collectedArtifacts: 0,
    lastArtifactBanner: null,
    lastArtifactHex: '#00F5E9',
    lastArtifactTimer: 0,
    spawnTimer: 0.45,
    wave1Spawned: 0,
    wave1Killed: 0,
    wave2Spawned: 0,
    wave2Killed: 0,
    monstersKilled: 0,
    bossSpawned: false,
    bossKilled: false,
    coinsCollected: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    won: false,
    lost: false,
  };

  applyGunWeaponProfile(state, spec, weaponUpgradeLevel);

  // Seed initial formation of 3 Wave 1 Neon Monsters on the RIGHT
  const startXs = [0.66, 0.81, 0.94];
  const startYs = [0.3, 0.54, 0.75];
  for (let i = 0; i < startXs.length; i++) {
    const t = i === 1 ? 'spore' : i === 2 && rng() < 0.5 ? 'orb_germ' : 'slime';
    state.monsters.push(makeMonster(state, t, startXs[i], startYs[i], 1));
    state.wave1Spawned += 1;
  }

  return state;
}

export function fireGunRound(state) {
  const weapon = state.weapon || DEFAULT_WEAPON_SPEC;
  const powerUpgrade = 1 + (state.gunPowerLevel || 0) * 0.14;
  const bountyCritBonus = 1 + (state.gunBountyLevel || 0) * 0.15;
  const boostMult = state.damageBoostMult || 1.0;
  const gunDmg = (weapon.damageMult || 1.0) * boostMult;
  const isCrit = nextRand(state) < (weapon.critChance || 0.14);
  const dmg =
    (state.powerUp === 'pierce' ? 1.85 : 1) *
    powerUpgrade *
    gunDmg *
    (isCrit ? 1.75 * bountyCritBonus : 1);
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

  state.muzzleRings = state.muzzleRings || [];
  if (state.muzzleRings.length < 10) {
    state.muzzleRings.push({
      x: mx,
      y: my,
      angle: baseAng,
      color: state.powerUp === 'pierce' ? '#00F5E9' : state.powerUp === 'rapid' ? '#FFD82E' : (weapon.bulletColor || '#38BDF8'),
      progress: 0,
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
    for (const mon of state.monsters) {
      mon.x = Math.min(0.95, mon.x + 0.22);
      mon.knockVx = 0.18;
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

function spawnGunArtifact(state, x = 0.96, y = null, forcedId = null) {
  state.gunArtifacts = state.gunArtifacts || [];
  if (state.gunArtifacts.length >= 2) return;
  const spec =
    (forcedId && GUN_ARTIFACT_TYPES.find((a) => a.id === forcedId)) ||
    GUN_ARTIFACT_TYPES[Math.floor(nextRand(state) * GUN_ARTIFACT_TYPES.length)];
  const clampedY = y !== null ? Math.max(0.22, Math.min(0.78, y)) : 0.24 + nextRand(state) * 0.52;
  state.gunArtifacts.push({
    id: state.nextId++,
    kind: spec.id,
    name: spec.name,
    short: spec.short,
    shape: spec.shape,
    hex: spec.hex,
    secondary: spec.secondary,
    coins: spec.coins,
    powerUp: spec.powerUp,
    x,
    y: clampedY,
    baseY: clampedY,
    vx: -0.095,
    angle: 0,
    phase: nextRand(state) * Math.PI * 2,
    radius: 0.044,
  });
}

function collectGunArtifact(state, art, events) {
  state.collectedArtifacts = (state.collectedArtifacts || 0) + 1;
  state.coinsCollected += art.coins;
  events.coinsEarned += art.coins;
  state.score += art.coins * 4;
  applyPowerUp(state, art.powerUp, events);

  state.artifactFx = state.artifactFx || [];
  state.artifactFx.push({
    x: art.x,
    y: art.y,
    color: art.hex,
    secondary: art.secondary,
    shape: art.shape,
    progress: 0,
  });
  spawnCoinBurst(state, art.x, art.y, 8);
  events.coinBurst += 1;
  state.screenShake = Math.max(state.screenShake || 0, 0.3);
  state.lastArtifactBanner = `${art.name.toUpperCase()}  +${art.coins} COINS`;
  state.lastArtifactHex = art.hex;
  state.lastArtifactTimer = 1.9;
}

function emitHitSparks(state, x, y, color, isCrit) {
  state.hitSparks = state.hitSparks || [];
  const count = isCrit ? 7 : 4;
  const avail = Math.max(0, 56 - state.hitSparks.length);
  const emit = Math.min(count, avail);
  for (let i = 0; i < emit; i++) {
    const ang = Math.PI + (nextRand(state) - 0.5) * 2.1;
    const spd = 0.22 + nextRand(state) * (isCrit ? 0.34 : 0.22);
    state.hitSparks.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      color: isCrit ? '#FFE600' : color,
      life: 0.24 + nextRand(state) * 0.16,
      maxLife: 0.4,
      size: isCrit ? 4.2 : 3.0,
    });
  }
}

function detonateMonstersQueue(state, initialMonsters, events) {
  const queue = initialMonsters.slice();
  const detonatedIds = new Set();
  const bountyMult = 1 + (state.gunBountyLevel || 0) * 0.22;

  while (queue.length > 0) {
    const mon = queue.shift();
    if (!mon || detonatedIds.has(mon.id)) continue;
    detonatedIds.add(mon.id);

    state.monstersKilled += 1;
    if (mon.isBoss) {
      state.bossKilled = true;
      events.bossKilled = true;
    } else if (mon.waveTier >= 2) {
      state.wave2Killed += 1;
    } else {
      state.wave1Killed += 1;
    }

    state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
    state.comboTimer = 2.6;
    if (state.combo > (state.maxCombo || 0)) {
      state.maxCombo = state.combo;
    }
    const comboBonus = Math.min(45, (state.combo - 1) * 5);
    const pts = (mon.points || 24) + comboBonus;
    state.score += pts;

    const coins = Math.max(1, Math.round((mon.coinValue || 1) * bountyMult));
    state.coinsCollected += coins;
    events.coinsEarned += coins;

    events.destroyed.push({
      x: mon.x,
      y: mon.y,
      type: mon.type,
      isScary: mon.isScary,
      isBoss: mon.isBoss,
      points: pts,
      coins,
      isCoinBurst: mon.isBoss || mon.isScary,
    });

    const mStyle = GUN_MONSTER_TYPES[mon.type] || GUN_MONSTER_TYPES.slime;
    const count = mon.isBoss ? 22 : mon.isScary ? 14 : 10;
    const availSplats = Math.max(0, 76 - state.splinters.length);
    const emitCount = Math.min(count, availSplats);
    for (let i = 0; i < emitCount; i++) {
      const ang = nextRand(state) * Math.PI * 2;
      const spd = 0.18 + nextRand(state) * 0.36;
      state.splinters.push({
        x: mon.x + (nextRand(state) - 0.5) * mon.w * 0.55,
        y: mon.y + (nextRand(state) - 0.5) * mon.h * 0.55,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.1,
        size: 0.015 + nextRand(state) * 0.015,
        rot: nextRand(state) * Math.PI * 2,
        vRot: (nextRand(state) - 0.5) * 16,
        color: i % 2 === 0 ? mStyle.hex : mStyle.light,
        life: 0.62 + nextRand(state) * 0.22,
        maxLife: 0.84,
      });
    }

    if (mon.isBoss) {
      spawnCoinBurst(state, mon.x, mon.y, 16);
      events.coinBurst += 1;
      state.screenShake = Math.max(state.screenShake || 0, 0.8);
    } else if (mon.isScary || state.combo % 3 === 0) {
      spawnCoinBurst(state, mon.x, mon.y, mon.isScary ? 6 : 4);
      if (mon.isScary) events.coinBurst += 1;
    }

    if (mon.type === 'orb_germ') {
      const kinds = ['spread', 'rapid', 'pierce', 'shield', 'magnet'];
      const kind = kinds[Math.floor(nextRand(state) * kinds.length)];
      state.pickups.push({
        id: state.nextId++,
        x: mon.x,
        y: mon.y,
        vx: -0.17,
        kind,
        pulse: 0,
      });
    } else if (mon.isScary && !mon.isBoss && nextRand(state) < 0.28) {
      spawnGunArtifact(state, Math.min(0.92, Math.max(0.45, mon.x)), mon.y);
    }

    if (mon.type === 'boom_germ') {
      state.blasts.push({ x: mon.x, y: mon.y, r: 0.27, progress: 0 });
      state.screenShake = Math.max(state.screenShake || 0, 0.55);
      events.tntBoom += 1;
      const blastR = 0.27;
      for (const other of state.monsters) {
        if (!other || detonatedIds.has(other.id) || other.hp <= 0) continue;
        if (Math.hypot((other.x + (other.knockX || 0)) - mon.x, other.y - mon.y) <= blastR) {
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

  if (detonatedIds.size > 0) {
    state.monsters = state.monsters.filter((m) => m && m.hp > 0 && !detonatedIds.has(m.id));
  }

  // Wave progression transitions
  if (state.wave === 1 && state.wave1Killed >= state.config.wave1Target) {
    state.wave = 2;
    state.waveBannerTimer = 2.0;
    state.waveBannerText = 'WAVE 2 • SCARY NIGHTMARE MONSTERS!';
    state.spawnTimer = 0.55;
    spawnGunArtifact(state, 0.94, 0.36);
    events.waveChanged = 2;
  } else if (state.wave === 2 && state.wave2Killed >= state.config.wave2Target) {
    state.wave = 3;
    state.bossCountdown = state.config.isMegaBossLevel ? 2.1 : 1.6;
    state.waveBannerTimer = 2.6;
    state.waveBannerText = state.config.isMegaBossLevel
      ? `DANGER LVL ${state.level} • MEGA TITAN BOSS!`
      : 'DANGER • BIG BOSS MONSTER COMING!';
    spawnGunArtifact(state, 0.92, 0.64, 'golden_drum');
    events.waveChanged = 3;
  }

  if (!state.lost && state.bossKilled) {
    state.score = Math.max(state.score, state.config.targetScore);
    state.won = true;
    state.firing = false;
    events.wonNow = true;
  }
}

export function triggerGunAirStrike(state) {
  const events = createEmptyEvents();
  if (!state || state.won || state.lost) return events;

  state.monsters.sort((a, b) => a.x - b.x);
  const targets = state.monsters.slice(0, Math.min(5, state.monsters.length));
  const killed = [];
  for (const m of targets) {
    const strikeDmg = m.isBoss ? Math.max(8, Math.ceil(m.maxHp * 0.45)) : m.hp + 5;
    m.hp -= strikeDmg;
    m.hitFlash = 1;
    m.wobble = 1;
    state.blasts.push({ x: m.x, y: m.y, r: m.isBoss ? 0.28 : 0.2, progress: 0 });
    if (m.hp <= 0) {
      killed.push(m);
    }
  }
  if (killed.length > 0) {
    detonateMonstersQueue(state, killed, events);
  }

  state.ammo = state.maxAmmo;
  state.reloadTimer = 0;
  return events;
}

export function reviveGunPlayer(state) {
  if (!state) return;
  for (const m of state.monsters || []) {
    m.x = Math.min(0.95, Math.max(0.68, m.x + 0.32));
    m.knockX = 0;
    m.knockVx = 0;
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

  state.recoil = Math.max(0, state.recoil - dt * 7.2);
  state.muzzleFlash = Math.max(0, state.muzzleFlash - dt * 12);
  state.screenShake = Math.max(0, (state.screenShake || 0) - dt * 3.2);
  if ((state.waveBannerTimer || 0) > 0) {
    state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
  }
  if ((state.lastArtifactTimer || 0) > 0) {
    state.lastArtifactTimer = Math.max(0, state.lastArtifactTimer - dt);
  }
  state.artifactSpawnTimer = (state.artifactSpawnTimer ?? 7.0) - dt;
  if (state.artifactSpawnTimer <= 0) {
    spawnGunArtifact(state, 0.96, null);
    state.artifactSpawnTimer = 8.5 + nextRand(state) * 3.5;
  }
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

  // 1. Auto-fire while holding/aiming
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

  // 2. Spawn Monsters by Active Wave (Wave 1 Small -> Wave 2 Scary -> Wave 3 Big Boss)
  if (state.wave === 1) {
    state.spawnTimer -= dt;
    const needW1 = Math.max(0, state.config.wave1Target - state.wave1Spawned);
    if (state.spawnTimer <= 0 && state.monsters.length < state.config.maxOnScreen && needW1 > 0) {
      state.spawnTimer = state.config.spawnInterval * (0.85 + nextRand(state) * 0.3);
      state.monsters.push(makeMonster(state, null, 1.05, null, 1));
      state.wave1Spawned += 1;
    }
  } else if (state.wave === 2) {
    state.spawnTimer -= dt;
    const needW2 = Math.max(0, state.config.wave2Target - state.wave2Spawned);
    if (state.spawnTimer <= 0 && state.monsters.length < state.config.maxOnScreen && needW2 > 0) {
      state.spawnTimer = state.config.spawnInterval * (0.88 + nextRand(state) * 0.3);
      state.monsters.push(makeMonster(state, null, 1.05, null, 2));
      state.wave2Spawned += 1;
    }
  } else if (state.wave === 3 && !state.bossSpawned) {
    state.bossCountdown = Math.max(0, (state.bossCountdown || 0) - dt);
    if (state.bossCountdown <= 0) {
      state.bossSpawned = true;
      const bossMon = makeMonster(state, 'boss', 1.02, 0.52, 3);
      state.monsters.push(bossMon);
      state.screenShake = Math.max(state.screenShake || 0, bossMon.isMegaBoss ? 1.0 : 0.65);
      events.bossSpawned = true;
      events.isMegaBoss = Boolean(bossMon.isMegaBoss);
      if (bossMon.isMegaBoss) {
        spawnGunArtifact(state, 0.94, 0.28, 'plasma_core');
      }
    }
  }

  // 3. Advance bullets rightward & resolve hits
  const nextBullets = [];
  const newlyKilledMonsters = [];

  for (const b of state.bullets) {
    if (state.powerUp === 'magnet' && state.monsters.length > 0) {
      let nearest = null;
      let bestD = Infinity;
      for (const mon of state.monsters) {
        if (!mon || mon.hp <= 0 || b.hitIds.has(mon.id) || mon.x < b.x - 0.02) continue;
        const d = Math.hypot(mon.x - b.x, mon.y - b.y);
        if (d < bestD) {
          bestD = d;
          nearest = mon;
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

    if (state.gunArtifacts && state.gunArtifacts.length > 0) {
      for (let aIdx = state.gunArtifacts.length - 1; aIdx >= 0; aIdx--) {
        const art = state.gunArtifacts[aIdx];
        if (art && Math.hypot(b.x - art.x, b.y - art.y) <= 0.064) {
          collectGunArtifact(state, art, events);
          state.gunArtifacts.splice(aIdx, 1);
        }
      }
    }

    let consumed = false;
    for (let mIdx = state.monsters.length - 1; mIdx >= 0; mIdx--) {
      const mon = state.monsters[mIdx];
      if (!mon || mon.hp <= 0 || b.hitIds.has(mon.id)) continue;
      const mxEff = mon.x + (mon.knockX || 0);
      if (
        b.x >= mxEff - mon.w * 0.56 &&
        b.x <= mxEff + mon.w * 0.56 &&
        b.y >= mon.y - mon.h * 0.6 &&
        b.y <= mon.y + mon.h * 0.6
      ) {
        b.hitIds.add(mon.id);
        mon.hp -= b.damage;
        mon.hitFlash = 1.0;
        mon.wobble = 1.0;
        mon.knockVx = mon.isBoss ? 0.05 : 0.14;
        const mStyle = GUN_MONSTER_TYPES[mon.type] || GUN_MONSTER_TYPES.slime;
        emitHitSparks(state, b.x, b.y, mStyle.light || '#FFFFFF', !!b.isCrit);
        events.hits += 1;
        if (b.isCrit) {
          events.crits += 1;
        }
        if (events.damagePopups.length < 10) {
          events.damagePopups.push({
            x: mxEff,
            y: mon.y - mon.h * 0.45,
            dmg: Math.max(1, Math.round(b.damage * 10)),
            isCrit: !!b.isCrit,
          });
        }

        if (mon.hp <= 0) {
          newlyKilledMonsters.push(mon);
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

  if (newlyKilledMonsters.length > 0) {
    detonateMonstersQueue(state, newlyKilledMonsters, events);
  }

  // 4. Advance pickups drifting left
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

  // 4b. Advance animated floating Gun Artifacts
  if (state.gunArtifacts && state.gunArtifacts.length > 0) {
    for (let i = state.gunArtifacts.length - 1; i >= 0; i--) {
      const art = state.gunArtifacts[i];
      if (!art) {
        state.gunArtifacts.splice(i, 1);
        continue;
      }
      art.phase += dt * 3.8;
      art.angle += dt * 1.4;
      art.x += art.vx * dt;
      art.y = art.baseY + Math.sin(art.phase) * 0.032;
      if (state.powerUp === 'magnet') {
        art.baseY += (state.gunY - art.baseY) * Math.min(1, dt * 3.2);
        art.x -= 0.08 * dt;
      }
      if (art.x <= state.gunX + 0.065) {
        collectGunArtifact(state, art, events);
        state.gunArtifacts.splice(i, 1);
      } else if (art.x < -0.06) {
        state.gunArtifacts.splice(i, 1);
      }
    }
  }

  // 5. Advance monsters leftward & check Defense Line breach
  for (const mon of state.monsters) {
    if (!mon) continue;
    let moveMult = 1.0;
    if (mon.isBoss) {
      // Menacing lunge surge pulse for Boss & Mega Titan Boss
      if (mon.lungeActive > 0) {
        mon.lungeActive = Math.max(0, mon.lungeActive - dt);
        moveMult = mon.isMegaBoss ? 2.15 : 1.55;
      } else {
        mon.lungeTimer = (mon.lungeTimer || 2.8) - dt;
        if (mon.lungeTimer <= 0 && mon.x > state.dangerX + 0.34) {
          mon.lungeActive = mon.isMegaBoss ? 0.65 : 0.45;
          mon.lungeTimer = mon.isMegaBoss ? 2.6 : 4.2;
          state.screenShake = Math.max(state.screenShake || 0, mon.isMegaBoss ? 0.42 : 0.18);
        }
      }
      // Subtle vertical stalking toward player gun height
      const dy = (state.gunY || 0.5) - mon.y;
      mon.y += Math.max(-0.045, Math.min(0.045, dy * (mon.isMegaBoss ? 0.28 : 0.16))) * dt;
    }
    mon.x += mon.vx * moveMult * dt;
    mon.bobPhase = (mon.bobPhase || 0) + dt * (mon.isMegaBoss ? 4.2 : mon.isBoss ? 3.8 : mon.isScary ? 5.6 : 6.8);
    if (mon.knockVx !== 0 || mon.knockX !== 0) {
      mon.knockX += mon.knockVx * dt;
      mon.knockVx -= 0.72 * dt;
      if (mon.knockX < 0) {
        mon.knockX = 0;
        mon.knockVx = 0;
      }
    }
    if (mon.hitFlash > 0) mon.hitFlash = Math.max(0, mon.hitFlash - dt * 5.5);
    if (mon.wobble > 0) mon.wobble = Math.max(0, mon.wobble - dt * 6.0);
    if (mon.x + (mon.knockX || 0) - mon.w * 0.48 <= state.dangerX) {
      if (state.powerUp === 'shield') {
        mon.x = state.dangerX + mon.w * 0.5 + 0.18;
        mon.knockVx = 0.16;
        state.powerUp = null;
        state.powerUpTimer = 0;
        state.blasts.push({ x: state.dangerX + 0.04, y: mon.y, r: 0.25, progress: 0, isShield: true });
      } else {
        state.lost = true;
        state.firing = false;
        events.lostNow = true;
        break;
      }
    }
  }

  // 6. Advance casings, splats, coins & blasts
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
  if (state.muzzleRings) {
    for (let i = state.muzzleRings.length - 1; i >= 0; i--) {
      const mr = state.muzzleRings[i];
      mr.progress += dt * 5.2;
      if (mr.progress >= 1) state.muzzleRings.splice(i, 1);
    }
  }
  if (state.hitSparks) {
    for (let i = state.hitSparks.length - 1; i >= 0; i--) {
      const hs = state.hitSparks[i];
      hs.x += hs.vx * dt;
      hs.y += hs.vy * dt;
      hs.vy += 0.35 * dt;
      hs.life -= dt;
      if (hs.life <= 0) state.hitSparks.splice(i, 1);
    }
  }
  if (state.artifactFx) {
    for (let i = state.artifactFx.length - 1; i >= 0; i--) {
      const fx = state.artifactFx[i];
      fx.progress += dt * 2.1;
      if (fx.progress >= 1) state.artifactFx.splice(i, 1);
    }
  }

  return events;
}
