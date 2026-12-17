// Rhythm-Action Germs & Boss Monster Simulation Engine (Zero DOM, Zero Boxes)

export const GERM_MONSTER_TYPES = [
  {
    id: 'slime',
    name: 'Neon Slime',
    hex: '#00FF9D',
    light: '#B5FFE2',
    dark: '#006B42',
    eye: '#FFE600',
    spikes: 6,
  },
  {
    id: 'spiky',
    name: 'Crimson Virus',
    hex: '#FF1E56',
    light: '#FFA6BE',
    dark: '#8A0026',
    eye: '#FFFFFF',
    spikes: 10,
  },
  {
    id: 'horned',
    name: 'Cyber Horn',
    hex: '#D438FF',
    light: '#F4BCFF',
    dark: '#63089E',
    eye: '#00F5E9',
    spikes: 8,
  },
  {
    id: 'volt',
    name: 'Volt Spore',
    hex: '#FFE600',
    light: '#FFFBB8',
    dark: '#8C6800',
    eye: '#FF1E56',
    spikes: 7,
  },
];

export const BOSS_MONSTER_TEMPLATES = [
  {
    name: 'MEGA GERM KING',
    hex: '#FF1E56',
    light: '#FFB3C9',
    dark: '#75001E',
    aura: '#FF7A00',
    spikes: 14,
  },
  {
    name: 'CYBER BIO TITAN',
    hex: '#D438FF',
    light: '#F7C7FF',
    dark: '#4D0580',
    aura: '#00F5E9',
    spikes: 16,
  },
  {
    name: 'SOLAR PLAGUE LORD',
    hex: '#FF7A00',
    light: '#FFE299',
    dark: '#803300',
    aura: '#FFE600',
    spikes: 15,
  },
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

export function getBeatMonsterConfig(level) {
  const lvl = Math.max(1, Math.floor(level));
  return {
    smallCount: Math.min(18, 6 + Math.floor((lvl - 1) * 0.65)),
    smallHpBase: lvl <= 3 ? 2 : 2 + Math.floor((lvl - 2) / 3),
    smallSpeed: Math.min(0.26, 0.13 + (lvl - 1) * 0.008),
    bossHp: 16 + (lvl - 1) * 6,
    bossCoinReward: 65 + Math.min(180, (lvl - 1) * 6),
    bossPointReward: 300 + (lvl - 1) * 50,
    monsterCoinsBase: 4 + Math.min(6, Math.floor((lvl - 1) / 4)),
    difficultyLabel: lvl <= 4 ? 'Easy' : lvl <= 12 ? 'Medium' : 'Hard',
  };
}

export function generateBeatMonsterLevel(level, upgrades = {}) {
  const cfg = getBeatMonsterConfig(level);
  const rng = mulberry32(738193 + level * 4999);
  const tapDamage = Math.max(1, Number(upgrades.tapDamage) || 1);
  const coinMult = Math.max(1, Number(upgrades.coinMult) || 1);

  const monsters = [];
  for (let i = 0; i < cfg.smallCount; i++) {
    const tIdx = Math.floor(rng() * GERM_MONSTER_TYPES.length);
    const tpl = GERM_MONSTER_TYPES[tIdx];
    const hp = cfg.smallHpBase + (i % 3 === 2 ? 1 : 0);
    const ang = rng() * Math.PI * 2;
    const spd = cfg.smallSpeed * (0.8 + rng() * 0.5);
    monsters.push({
      id: i + 1,
      kind: tpl.id,
      name: tpl.name,
      hex: tpl.hex,
      light: tpl.light,
      dark: tpl.dark,
      eye: tpl.eye,
      spikes: tpl.spikes,
      x: 0.15 + rng() * 0.70,
      y: 0.19 + rng() * 0.54,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: 0.056 + rng() * 0.014,
      hp,
      maxHp: hp,
      coinReward: Math.max(2, Math.round(cfg.monsterCoinsBase * coinMult)),
      pointReward: 30 + hp * 15,
      phase: rng() * Math.PI * 2,
      hitFlash: 0,
      scalePop: 0,
      alive: true,
    });
  }

  return {
    level,
    config: cfg,
    tapDamage,
    coinMult,
    phase: 'small_wave', // 'small_wave' | 'boss_countdown' | 'boss' | 'won'
    monsters,
    totalSmallMonsters: monsters.length,
    smallKilled: 0,
    boss: null,
    bossCountdown: 0,
    lastCountdownSec: 4,
    splats: [],
    beatPhase: 0,
    score: 0,
    coinsCollected: 0,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    overdriveTimer: 0,
    won: false,
    lost: false,
  };
}

export function spawnBossMonster(state) {
  if (!state) return null;
  const tpl = BOSS_MONSTER_TEMPLATES[(state.level - 1) % BOSS_MONSTER_TEMPLATES.length];
  const boss = {
    id: 999,
    isBoss: true,
    name: tpl.name,
    hex: tpl.hex,
    light: tpl.light,
    dark: tpl.dark,
    aura: tpl.aura,
    spikes: tpl.spikes,
    x: 0.5,
    y: 0.42,
    vx: 0.12,
    vy: 0.08,
    r: 0.145,
    hp: state.config.bossHp,
    maxHp: state.config.bossHp,
    coinReward: Math.round(state.config.bossCoinReward * (state.coinMult || 1)),
    pointReward: state.config.bossPointReward,
    phase: 0,
    hitFlash: 0,
    scalePop: 0.45,
    alive: true,
  };
  state.boss = boss;
  state.phase = 'boss';
  return boss;
}

function addGermSplat(state, x, y, hex, radius) {
  state.splats.push({
    x,
    y,
    hex,
    r: radius,
    alpha: 0.85,
  });
  if (state.splats.length > 26) {
    state.splats.shift();
  }
}

export function tapBeatMonster(state, normX, normY, options = {}) {
  const events = {
    hit: false,
    killed: false,
    bossHit: false,
    bossKilled: false,
    waveCleared: false,
    wonNow: false,
    coinsEarned: 0,
    pointsEarned: 0,
    hitX: normX,
    hitY: normY,
    hitColor: '#00FF9D',
  };
  if (!state || state.won || state.lost) return events;

  const overMult = (state.overdriveTimer || 0) > 0 ? 2 : 1;
  const dmg = Math.max(1, Math.round((state.tapDamage || 1) * overMult * (options.damageMult || 1)));
  const coinMult = state.coinMult || 1;

  if (state.phase === 'boss' && state.boss && state.boss.alive) {
    const b = state.boss;
    const dist = Math.hypot(normX - b.x, normY - b.y);
    if (dist <= b.r + 0.06) {
      events.hit = true;
      events.bossHit = true;
      events.hitX = b.x;
      events.hitY = b.y;
      events.hitColor = b.hex;

      b.hp = Math.max(0, b.hp - dmg);
      b.hitFlash = 1.0;
      b.scalePop = 0.25;
      b.vx += (b.x - normX) * 0.45;
      b.vy += (b.y - normY) * 0.45;

      state.combo = (state.combo || 0) + 1;
      state.comboTimer = 2.4;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      const tapCoins = Math.max(1, Math.round(1 * coinMult));
      const tapPts = 20 + Math.min(40, state.combo * 3);
      events.coinsEarned += tapCoins;
      events.pointsEarned += tapPts;
      state.coinsCollected += tapCoins;
      state.score += tapPts;

      if (b.hp <= 0) {
        b.alive = false;
        events.killed = true;
        events.bossKilled = true;
        events.wonNow = true;
        addGermSplat(state, b.x, b.y, b.hex, b.r * 1.65);

        events.coinsEarned += b.coinReward;
        events.pointsEarned += b.pointReward;
        state.coinsCollected += b.coinReward;
        state.score += b.pointReward;
        state.phase = 'won';
        state.won = true;
      }
    }
    return events;
  }

  if (state.phase !== 'small_wave') return events;

  // Hit closest small germ within generous tap radius
  let target = null;
  let bestDist = Infinity;
  for (const m of state.monsters) {
    if (!m.alive) continue;
    const d = Math.hypot(normX - m.x, normY - m.y);
    if (d <= m.r + 0.055 && d < bestDist) {
      bestDist = d;
      target = m;
    }
  }

  if (!target) return events;

  events.hit = true;
  events.hitX = target.x;
  events.hitY = target.y;
  events.hitColor = target.hex;

  target.hp = Math.max(0, target.hp - dmg);
  target.hitFlash = 1.0;
  target.scalePop = 0.3;
  // Knock back gently away from tap
  const kx = target.x - normX;
  const ky = target.y - normY;
  const kl = Math.max(0.01, Math.hypot(kx, ky));
  target.vx = (kx / kl) * state.config.smallSpeed * 1.35;
  target.vy = (ky / kl) * state.config.smallSpeed * 1.35;

  state.combo = (state.combo || 0) + 1;
  state.comboTimer = 2.4;
  if (state.combo > state.maxCombo) state.maxCombo = state.combo;

  const hitCoins = Math.max(1, Math.round(1 * coinMult));
  const hitPts = 12 + Math.min(30, state.combo * 2);
  events.coinsEarned += hitCoins;
  events.pointsEarned += hitPts;
  state.coinsCollected += hitCoins;
  state.score += hitPts;

  if (target.hp <= 0) {
    target.alive = false;
    state.smallKilled += 1;
    events.killed = true;
    addGermSplat(state, target.x, target.y, target.hex, target.r * 1.35);

    events.coinsEarned += target.coinReward;
    events.pointsEarned += target.pointReward;
    state.coinsCollected += target.coinReward;
    state.score += target.pointReward;

    const remaining = state.monsters.some((m) => m.alive);
    if (!remaining) {
      state.phase = 'boss_countdown';
      state.bossCountdown = 3.0;
      state.lastCountdownSec = 4;
      events.waveCleared = true;
    }
  }

  return events;
}

export function triggerSonicBoomWave(state) {
  const events = {
    hits: [],
    waveCleared: false,
    bossKilled: false,
    wonNow: false,
    coinsEarned: 0,
    pointsEarned: 0,
  };
  if (!state || state.won || state.lost) return events;

  const dmg = Math.max(4, (state.tapDamage || 1) * 3);
  const coinMult = state.coinMult || 1;

  if (state.phase === 'boss' && state.boss && state.boss.alive) {
    const b = state.boss;
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlash = 1.0;
    b.scalePop = 0.35;
    const bonusC = Math.max(4, Math.round(6 * coinMult));
    events.coinsEarned += bonusC;
    events.pointsEarned += 80;
    state.coinsCollected += bonusC;
    state.score += 80;
    events.hits.push({ x: b.x, y: b.y, color: b.hex });
    if (b.hp <= 0) {
      b.alive = false;
      addGermSplat(state, b.x, b.y, b.hex, b.r * 1.7);
      events.coinsEarned += b.coinReward;
      events.pointsEarned += b.pointReward;
      state.coinsCollected += b.coinReward;
      state.score += b.pointReward;
      state.phase = 'won';
      state.won = true;
      events.bossKilled = true;
      events.wonNow = true;
    }
    return events;
  }

  if (state.phase === 'small_wave') {
    for (const m of state.monsters) {
      if (!m.alive) continue;
      m.hp = Math.max(0, m.hp - dmg);
      m.hitFlash = 1.0;
      m.scalePop = 0.3;
      events.hits.push({ x: m.x, y: m.y, color: m.hex });
      if (m.hp <= 0) {
        m.alive = false;
        state.smallKilled += 1;
        addGermSplat(state, m.x, m.y, m.hex, m.r * 1.35);
        events.coinsEarned += m.coinReward;
        events.pointsEarned += m.pointReward;
        state.coinsCollected += m.coinReward;
        state.score += m.pointReward;
      }
    }
    if (!state.monsters.some((m) => m.alive)) {
      state.phase = 'boss_countdown';
      state.bossCountdown = 3.0;
      state.lastCountdownSec = 4;
      events.waveCleared = true;
    }
  }

  return events;
}

export function stepBeatMonsterSimulation(state, dt) {
  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  const events = {
    countdownTick: 0,
    bossSpawned: false,
  };
  if (!state || state.won || state.lost) return events;

  state.beatPhase = (state.beatPhase || 0) + safeDt * 2.4;
  if (state.overdriveTimer > 0) {
    state.overdriveTimer = Math.max(0, state.overdriveTimer - safeDt);
  }
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - safeDt);
    if (state.comboTimer === 0) state.combo = 0;
  }

  // Fade germ splats gently
  for (let i = state.splats.length - 1; i >= 0; i--) {
    state.splats[i].alpha -= safeDt * 0.16;
    if (state.splats[i].alpha <= 0) state.splats.splice(i, 1);
  }

  // Move small monsters smoothly inside the arena
  if (state.phase === 'small_wave') {
    for (const m of state.monsters) {
      if (!m.alive) continue;
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt * 4.5);
      if (m.scalePop > 0) m.scalePop = Math.max(0, m.scalePop - safeDt * 3.8);

      m.x += m.vx * safeDt;
      m.y += m.vy * safeDt;

      // Gentle speed normalization
      const spd = Math.hypot(m.vx, m.vy);
      const targetSpd = state.config.smallSpeed;
      if (spd > targetSpd * 1.4) {
        m.vx *= 0.96;
        m.vy *= 0.96;
      }

      const minX = 0.10 + m.r;
      const maxX = 0.90 - m.r;
      const minY = 0.17 + m.r;
      const maxY = 0.78 - m.r;
      if (m.x < minX) { m.x = minX; m.vx = Math.abs(m.vx); }
      if (m.x > maxX) { m.x = maxX; m.vx = -Math.abs(m.vx); }
      if (m.y < minY) { m.y = minY; m.vy = Math.abs(m.vy); }
      if (m.y > maxY) { m.y = maxY; m.vy = -Math.abs(m.vy); }
    }
  } else if (state.phase === 'boss_countdown') {
    state.bossCountdown = Math.max(0, state.bossCountdown - safeDt);
    const secLeft = Math.ceil(state.bossCountdown);
    if (secLeft >= 1 && secLeft < state.lastCountdownSec) {
      state.lastCountdownSec = secLeft;
      events.countdownTick = secLeft;
    }
    if (state.bossCountdown <= 0) {
      spawnBossMonster(state);
      events.bossSpawned = true;
    }
  } else if (state.phase === 'boss' && state.boss && state.boss.alive) {
    const b = state.boss;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - safeDt * 4.5);
    if (b.scalePop > 0) b.scalePop = Math.max(0, b.scalePop - safeDt * 3.0);

    b.x += b.vx * safeDt;
    b.y += b.vy * safeDt;
    b.vx *= 0.992;
    b.vy *= 0.992;

    // Gentle menacing figure-eight drift
    b.x += Math.cos(state.beatPhase * 0.7) * 0.05 * safeDt;
    b.y += Math.sin(state.beatPhase * 1.1) * 0.04 * safeDt;

    if (b.x < 0.24) { b.x = 0.24; b.vx = Math.abs(b.vx) + 0.05; }
    if (b.x > 0.76) { b.x = 0.76; b.vx = -Math.abs(b.vx) - 0.05; }
    if (b.y < 0.26) { b.y = 0.26; b.vy = Math.abs(b.vy) + 0.04; }
    if (b.y > 0.64) { b.y = 0.64; b.vy = -Math.abs(b.vy) - 0.04; }
  }

  return events;
}
