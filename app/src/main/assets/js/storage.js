import {
  ACHIEVEMENTS_LIST,
  COIN_PRICES,
  DAILY_MISSIONS,
  DAILY_STREAK_REWARDS,
  GAME_MODES,
  getArtifactById,
  getArtifactsForMode,
  getMaxLevelForMode,
  getRankForAccountLevel,
  getXpForAccountLevel,
  MILESTONE_QUESTS,
  PLAYER_AVATARS,
  PROFILE_FRAMES,
  SAVE_KEY,
  SEASON_PASS_TIERS,
  SHOP_BOOSTERS,
  SHOP_CHESTS,
  SHOP_UPGRADES,
  TRAIL_EFFECTS,
  TROPHY_ROAD_MILESTONES,
  WORLD_ARTIFACTS,
} from '../config.js';

function getTodayStringLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createDefaultSave() {
  const currentLevel = {};
  const unlockedLevel = {};
  const stars = {};
  const selectedSkin = {};
  const unlockedSkins = {};
  const bestScores = {};

  for (const mode of GAME_MODES) {
    currentLevel[mode.id] = 1;
    unlockedLevel[mode.id] = 1;
    stars[mode.id] = {};
    selectedSkin[mode.id] = mode.skins[0].id;
    unlockedSkins[mode.skins[0].id] = true;
    bestScores[mode.id] = 0;
  }

  return {
    coins: COIN_PRICES.startingCoins,
    currentLevel,
    unlockedLevel,
    stars,
    unlockedSkins,
    selectedSkin,
    adUnlockProgress: {},
    bestScores,
    playerName: 'Champion',
    avatarId: PLAYER_AVATARS[0].id,
    frameId: PROFILE_FRAMES[0].id,
    unlockedFrames: { [PROFILE_FRAMES[0].id]: true },
    trailId: TRAIL_EFFECTS[0].id,
    unlockedTrails: { [TRAIL_EFFECTS[0].id]: true },
    settings: {
      masterSound: true,
      sound: true,
      music: true,
      musicVolume: 0.7,
      sfxVolume: 0.85,
      vibration: true,
      colorBlind: false,
      showFps: true,
      reducedMotion: false,
      graphicsQuality: 'high',
      language: 'English',
      theme: 'cyber',
      performanceMode: false,
    },
    favorites: ['gunblaster', 'agario'],
    recentlyPlayed: [],
    playerIdCode: null,
    lastFreeCoinDropDate: null,
    lastDailyDate: null,
    dailyStreak: 0,
    lastSpinDate: null,
    totalSpins: 0,
    claimedQuests: {},
    ludoWins: 0,
    stateWarWins: 0,
    agarioWins: 0,
    gunWins: 0,
    arrowsWins: 0,
    blocksWins: 0,
    totalGamesPlayed: 0,
    totalWins: 0,
    totalBoxesDestroyed: 0,
    maxCombo: 0,
    totalCoinsEarned: COIN_PRICES.startingCoins,
    xp: 0,
    accountLevel: 1,
    winStreak: 0,
    upgrades: {
      coin_magnet: 0,
      gun_power: 0,
      gun_bounty: 0,
      sw_surge: 0,
      sw_start: 0,
      ag_boost: 0,
      ag_start: 0,
      ag_growth: 0,
      sort_undo: 0,
      sort_timer: 0,
      screw_slot: 0,
      candy_moves: 0,
      candy_power: 0,
      block_combo: 0,
      flow_coins: 0,
      c2048_start: 0,
      ludo_luck: 0,
      ludo_boost: 0,
      arrow_shield: 0,
    },
    weaponLevels: {},
    boosters: {
      doubleXp: 0,
      coinMult: 0,
      dmgBoost: 0,
    },
    dailyMissionDate: getTodayStringLocal(),
    dailyProgress: {
      wins: 0,
      boxes: 0,
      arrows: 0,
      blocks: 0,
    },
    claimedDailyMissions: {},
    claimedSeasonTiers: {},
    claimedTrophyRoad: {},
    dailyChallengeDone: {},
    seenTutorials: {},
    artifacts: {},
    lastMode: GAME_MODES[0].id,
    ludoSeats: ['human', 'bot', 'bot', 'bot'],
    githubRepo: 'https://github.com/hadier555/Appp',
  };
}

export function sanitizeSave(raw) {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;

  const save = createDefaultSave();
  if (typeof raw.coins === 'number' && Number.isFinite(raw.coins) && raw.coins >= 0) {
    save.coins = Math.floor(raw.coins);
  }
  if (typeof raw.playerName === 'string') {
    const cleanName = raw.playerName.replace(/[<>&"'`]/g, '').trim().slice(0, 18);
    if (cleanName) save.playerName = cleanName;
  }
  if (typeof raw.avatarId === 'string' && PLAYER_AVATARS.some((a) => a.id === raw.avatarId)) {
    save.avatarId = raw.avatarId;
  }
  if (raw.unlockedFrames && typeof raw.unlockedFrames === 'object') {
    for (const f of PROFILE_FRAMES) {
      if (raw.unlockedFrames[f.id] === true) save.unlockedFrames[f.id] = true;
    }
  }
  save.unlockedFrames[PROFILE_FRAMES[0].id] = true;
  if (typeof raw.frameId === 'string' && save.unlockedFrames[raw.frameId]) {
    save.frameId = raw.frameId;
  }
  if (raw.unlockedTrails && typeof raw.unlockedTrails === 'object') {
    for (const t of TRAIL_EFFECTS) {
      if (raw.unlockedTrails[t.id] === true) save.unlockedTrails[t.id] = true;
    }
  }
  save.unlockedTrails[TRAIL_EFFECTS[0].id] = true;
  if (typeof raw.trailId === 'string' && save.unlockedTrails[raw.trailId]) {
    save.trailId = raw.trailId;
  }

  if (typeof raw.lastDailyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDailyDate)) {
    save.lastDailyDate = raw.lastDailyDate;
  }
  if (typeof raw.lastFreeCoinDropDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastFreeCoinDropDate)) {
    save.lastFreeCoinDropDate = raw.lastFreeCoinDropDate;
  }
  if (typeof raw.playerIdCode === 'string' && /^[A-Z0-9]{6,10}$/.test(raw.playerIdCode)) {
    save.playerIdCode = raw.playerIdCode;
  } else {
    save.playerIdCode = 'CM' + Math.random().toString(36).slice(2, 8).toUpperCase();
  }
  if (typeof raw.lastMode === 'string' && GAME_MODES.some((m) => m.id === raw.lastMode)) {
    save.lastMode = raw.lastMode;
  }
  if (typeof raw.githubRepo === 'string' && /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/.test(raw.githubRepo.trim())) {
    save.githubRepo = raw.githubRepo.trim().replace(/\/+$/, '');
  }
  if (Array.isArray(raw.ludoSeats) && raw.ludoSeats.length === 4) {
    const valid = raw.ludoSeats.map((s) => (s === 'human' || s === 'bot' || s === 'off' ? s : 'bot'));
    const active = valid.filter((s) => s !== 'off').length;
    if (active >= 2 && valid.some((s) => s === 'human')) {
      save.ludoSeats = valid;
    }
  }

  const nonNegIntFields = [
    'dailyStreak', 'totalSpins', 'ludoWins', 'stateWarWins', 'agarioWins',
    'gunWins', 'arrowsWins', 'blocksWins', 'totalGamesPlayed', 'totalWins',
    'totalBoxesDestroyed', 'maxCombo', 'totalCoinsEarned', 'xp', 'winStreak',
  ];
  for (const field of nonNegIntFields) {
    if (typeof raw[field] === 'number' && Number.isFinite(raw[field]) && raw[field] >= 0) {
      save[field] = Math.floor(raw[field]);
    }
  }
  save.dailyStreak = Math.min(700, save.dailyStreak);
  save.winStreak = Math.min(99, save.winStreak);

  if (typeof raw.lastSpinDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastSpinDate)) {
    save.lastSpinDate = raw.lastSpinDate;
  }
  if (typeof raw.accountLevel === 'number' && Number.isFinite(raw.accountLevel) && raw.accountLevel >= 1) {
    save.accountLevel = Math.min(999, Math.floor(raw.accountLevel));
  }

  if (raw.upgrades && typeof raw.upgrades === 'object') {
    for (const up of SHOP_UPGRADES) {
      const val = raw.upgrades[up.id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        save.upgrades[up.id] = Math.max(0, Math.min(up.maxLevel, Math.floor(val)));
      }
    }
  }

  if (raw.weaponLevels && typeof raw.weaponLevels === 'object') {
    for (const [k, v] of Object.entries(raw.weaponLevels)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        save.weaponLevels[k] = Math.min(5, Math.floor(v));
      }
    }
  }

  if (raw.boosters && typeof raw.boosters === 'object') {
    for (const b of SHOP_BOOSTERS) {
      const val = raw.boosters[b.id];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        save.boosters[b.id] = Math.min(99, Math.floor(val));
      }
    }
  }

  if (raw.dailyMissionDate === save.dailyMissionDate && raw.dailyProgress && typeof raw.dailyProgress === 'object') {
    for (const key of ['wins', 'boxes', 'arrows', 'blocks']) {
      const val = raw.dailyProgress[key];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        save.dailyProgress[key] = Math.floor(val);
      }
    }
    if (raw.claimedDailyMissions && typeof raw.claimedDailyMissions === 'object') {
      for (const [k, v] of Object.entries(raw.claimedDailyMissions)) {
        if (v === true) save.claimedDailyMissions[k] = true;
      }
    }
  }

  if (raw.claimedSeasonTiers && typeof raw.claimedSeasonTiers === 'object') {
    for (const [k, v] of Object.entries(raw.claimedSeasonTiers)) {
      if (v === true) save.claimedSeasonTiers[k] = true;
    }
  }
  if (raw.claimedTrophyRoad && typeof raw.claimedTrophyRoad === 'object') {
    for (const [k, v] of Object.entries(raw.claimedTrophyRoad)) {
      if (v === true) save.claimedTrophyRoad[k] = true;
    }
  }
  if (raw.claimedQuests && typeof raw.claimedQuests === 'object') {
    for (const [k, v] of Object.entries(raw.claimedQuests)) {
      if (v === true) save.claimedQuests[k] = true;
    }
  }
  if (raw.dailyChallengeDone && typeof raw.dailyChallengeDone === 'object') {
    for (const [k, v] of Object.entries(raw.dailyChallengeDone)) {
      if (v === true && /^\d{4}-\d{2}-\d{2}:[a-z0-9_]+$/.test(k)) {
        save.dailyChallengeDone[k] = true;
      }
    }
  }
  if (raw.seenTutorials && typeof raw.seenTutorials === 'object') {
    for (const [k, v] of Object.entries(raw.seenTutorials)) {
      if (v === true) save.seenTutorials[k] = true;
    }
  }
  if (raw.artifacts && typeof raw.artifacts === 'object') {
    for (const art of WORLD_ARTIFACTS) {
      const entry = raw.artifacts[art.id];
      if (entry && typeof entry === 'object' && typeof entry.count === 'number' && entry.count >= 1) {
        save.artifacts[art.id] = {
          count: Math.min(99, Math.floor(entry.count)),
          unlockedAt:
            typeof entry.unlockedAt === 'number' && Number.isFinite(entry.unlockedAt)
              ? Math.floor(entry.unlockedAt)
              : Date.now(),
        };
      }
    }
  }

  if (raw.settings && typeof raw.settings === 'object') {
    save.settings.masterSound = typeof raw.settings.masterSound === 'boolean' ? raw.settings.masterSound : def.settings.masterSound;
    save.settings.sound = typeof raw.settings.sound === 'boolean' ? raw.settings.sound : def.settings.sound;
    save.settings.music = typeof raw.settings.music === 'boolean' ? raw.settings.music : def.settings.music;
    if (typeof raw.settings.musicVolume === 'number' && Number.isFinite(raw.settings.musicVolume)) {
      save.settings.musicVolume = Math.max(0, Math.min(1, raw.settings.musicVolume));
    }
    if (typeof raw.settings.sfxVolume === 'number' && Number.isFinite(raw.settings.sfxVolume)) {
      save.settings.sfxVolume = Math.max(0, Math.min(1, raw.settings.sfxVolume));
    }
    save.settings.vibration = typeof raw.settings.vibration === 'boolean' ? raw.settings.vibration : def.settings.vibration;
    save.settings.colorBlind = typeof raw.settings.colorBlind === 'boolean' ? raw.settings.colorBlind : def.settings.colorBlind;
    save.settings.showFps = typeof raw.settings.showFps === 'boolean' ? raw.settings.showFps : def.settings.showFps;
    save.settings.reducedMotion = typeof raw.settings.reducedMotion === 'boolean' ? raw.settings.reducedMotion : def.settings.reducedMotion;
    save.settings.graphicsQuality = raw.settings.graphicsQuality === 'balanced' ? 'balanced' : 'high';
    if (typeof raw.settings.language === 'string' && raw.settings.language.trim()) {
      save.settings.language = raw.settings.language.trim().slice(0, 24);
    }
    if (raw.settings.theme === 'cyber' || raw.settings.theme === 'midnight' || raw.settings.theme === 'pulse') {
      save.settings.theme = raw.settings.theme;
    }
    save.settings.performanceMode = typeof raw.settings.performanceMode === 'boolean' ? raw.settings.performanceMode : false;
  }

  if (Array.isArray(raw.favorites)) {
    save.favorites = [...new Set(raw.favorites.filter((id) => GAME_MODES.some((m) => m.id === id)))];
  }
  if (Array.isArray(raw.recentlyPlayed)) {
    save.recentlyPlayed = raw.recentlyPlayed
      .filter((item) => item && typeof item.modeId === 'string' && GAME_MODES.some((m) => m.id === item.modeId))
      .slice(0, 12)
      .map((item) => ({
        modeId: item.modeId,
        level: Math.max(1, Number(item.level) || 1),
        playedAt: Number(item.playedAt) || Date.now(),
      }));
  }

  if (raw.unlockedSkins && typeof raw.unlockedSkins === 'object') {
    for (const [k, v] of Object.entries(raw.unlockedSkins)) {
      if (v === true) save.unlockedSkins[k] = true;
    }
  }
  if (raw.adUnlockProgress && typeof raw.adUnlockProgress === 'object') {
    for (const [k, v] of Object.entries(raw.adUnlockProgress)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        save.adUnlockProgress[k] = Math.min(100, Math.floor(v));
      }
    }
  }

  for (const mode of GAME_MODES) {
    const id = mode.id;
    const freeSkinId = mode.skins[0].id;
    save.unlockedSkins[freeSkinId] = true;

    const modeMax = getMaxLevelForMode(id);
    const uLvl = raw.unlockedLevel?.[id];
    if (typeof uLvl === 'number' && Number.isFinite(uLvl)) {
      save.unlockedLevel[id] = Math.max(1, Math.min(modeMax, Math.floor(uLvl)));
    }

    const cLvl = raw.currentLevel?.[id];
    if (typeof cLvl === 'number' && Number.isFinite(cLvl)) {
      save.currentLevel[id] = Math.max(1, Math.min(save.unlockedLevel[id], Math.floor(cLvl)));
    } else {
      save.currentLevel[id] = save.unlockedLevel[id];
    }

    const selSkin = raw.selectedSkin?.[id];
    if (
      typeof selSkin === 'string' &&
      mode.skins.some((s) => s.id === selSkin) &&
      save.unlockedSkins[selSkin]
    ) {
      save.selectedSkin[id] = selSkin;
    } else {
      save.selectedSkin[id] = freeSkinId;
    }

    if (typeof raw.bestScores?.[id] === 'number' && Number.isFinite(raw.bestScores[id]) && raw.bestScores[id] >= 0) {
      save.bestScores[id] = Math.floor(raw.bestScores[id]);
    }

    if (raw.stars?.[id] && typeof raw.stars[id] === 'object') {
      const cleaned = {};
      for (const [lvlKey, st] of Object.entries(raw.stars[id])) {
        const n = Number(lvlKey);
        if (Number.isInteger(n) && n >= 1 && n <= modeMax && typeof st === 'number') {
          cleaned[n] = Math.max(1, Math.min(3, Math.floor(st)));
        }
      }
      save.stars[id] = cleaned;
    }
  }

  return save;
}

class StorageManager {
  constructor() {
    this.data = this.load();
    this.activeRunBoosters = {
      doubleXp: false,
      coinMult: false,
      dmgBoost: false,
    };
  }

  load() {
    try {
      const raw = typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(SAVE_KEY)
        : null;
      if (!raw) return createDefaultSave();
      return sanitizeSave(JSON.parse(raw));
    } catch (_err) {
      return createDefaultSave();
    }
  }

  persist() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      }
    } catch (_err) {
      // Ignore storage quota errors gracefully
    }
  }

  resetAll() {
    this.data = createDefaultSave();
    this.activeRunBoosters = { doubleXp: false, coinMult: false, dmgBoost: false };
    this.persist();
    return this.data;
  }

  getTodayDateString() {
    return getTodayStringLocal();
  }

  ensureDailyReset() {
    const today = this.getTodayDateString();
    if (this.data.dailyMissionDate !== today) {
      this.data.dailyMissionDate = today;
      this.data.dailyProgress = { wins: 0, boxes: 0, arrows: 0, blocks: 0 };
      this.data.claimedDailyMissions = {};
      this.persist();
    }
  }

  getDailyStreakInfo() {
    const today = this.getTodayDateString();
    const claimedToday = this.data.lastDailyDate === today;
    let currentDayIndex = this.data.dailyStreak % 7;
    if (claimedToday) {
      currentDayIndex = (Math.max(1, this.data.dailyStreak) - 1) % 7;
    }
    const baseReward = DAILY_STREAK_REWARDS[currentDayIndex] || COIN_PRICES.dailyReward;
    return {
      claimedToday,
      streakCount: this.data.dailyStreak,
      dayIndex: currentDayIndex,
      dayNumber: currentDayIndex + 1,
      baseReward,
    };
  }

  canClaimDaily() {
    return this.data.lastDailyDate !== this.getTodayDateString();
  }

  claimDaily(multiplier = 1) {
    if (!this.canClaimDaily()) return 0;
    const info = this.getDailyStreakInfo();
    const amount = info.baseReward * multiplier;
    this.data.lastDailyDate = this.getTodayDateString();
    this.data.dailyStreak = (this.data.dailyStreak || 0) + 1;
    this.data.coins += amount;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + amount;
    this.persist();
    return amount;
  }

  canClaimFreeCoinDrop() {
    return this.data.lastFreeCoinDropDate !== this.getTodayDateString();
  }

  claimFreeCoinDrop(coins = 120, xp = 35) {
    if (!this.canClaimFreeCoinDrop()) return null;
    this.data.lastFreeCoinDropDate = this.getTodayDateString();
    const gain = Math.max(10, Math.floor(coins));
    this.data.coins += gain;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + gain;
    const xpRes = this.addXp(xp);
    this.persist();
    return { coins: gain, xp, xpRes };
  }

  canFreeSpin() {
    return this.data.lastSpinDate !== this.getTodayDateString();
  }

  recordSpin(coinsWon, usedFreeSpin) {
    if (usedFreeSpin) {
      this.data.lastSpinDate = this.getTodayDateString();
    }
    const gain = Math.max(0, Math.floor(coinsWon));
    this.data.totalSpins = (this.data.totalSpins || 0) + 1;
    this.data.coins += gain;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + gain;
    this.persist();
  }

  getQuestProgress(quest) {
    if (!quest) return 0;
    if (quest.type === 'cleared') {
      let total = 0;
      for (const m of GAME_MODES) {
        total += Math.max(0, (this.data.unlockedLevel[m.id] || 1) - 1);
      }
      return total;
    }
    if (quest.type === 'stars') {
      return this.getAllTotalStars();
    }
    if (quest.type === 'worlds') {
      let count = 0;
      for (const m of GAME_MODES) {
        if ((this.data.unlockedLevel[m.id] || 1) > 1 || (m.id === 'ludo' && this.data.ludoWins > 0)) {
          count++;
        }
      }
      return count;
    }
    if (quest.type === 'ludoWins') return this.data.ludoWins || 0;
    if (quest.type === 'stateWarWins') return this.data.stateWarWins || 0;
    if (quest.type === 'agarioWins') return this.data.agarioWins || 0;
    if (quest.type === 'gunWins') return this.data.gunWins || 0;
    if (quest.type === 'skins') {
      return Object.values(this.data.unlockedSkins || {}).filter(Boolean).length;
    }
    if (quest.type === 'artifacts') {
      return this.getTotalUniqueArtifactsCount().count;
    }
    return 0;
  }

  getClaimableQuestCount() {
    let n = 0;
    for (const q of MILESTONE_QUESTS) {
      if (!this.data.claimedQuests[q.id] && this.getQuestProgress(q) >= q.target) {
        n++;
      }
    }
    return n + this.getClaimableDailyMissionCount();
  }

  claimQuest(questId) {
    const q = MILESTONE_QUESTS.find((item) => item.id === questId);
    if (!q || this.data.claimedQuests[questId]) return 0;
    if (this.getQuestProgress(q) < q.target) return 0;
    this.data.claimedQuests[questId] = true;
    this.data.coins += q.reward;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + q.reward;
    this.persist();
    return q.reward;
  }

  getDailyMissionProgress(mission) {
    this.ensureDailyReset();
    if (!mission) return 0;
    return this.data.dailyProgress?.[mission.type] || 0;
  }

  getClaimableDailyMissionCount() {
    this.ensureDailyReset();
    let n = 0;
    for (const m of DAILY_MISSIONS) {
      if (!this.data.claimedDailyMissions[m.id] && this.getDailyMissionProgress(m) >= m.target) {
        n++;
      }
    }
    return n;
  }

  claimDailyMission(missionId) {
    this.ensureDailyReset();
    const m = DAILY_MISSIONS.find((item) => item.id === missionId);
    if (!m || this.data.claimedDailyMissions[missionId]) return null;
    if (this.getDailyMissionProgress(m) < m.target) return null;
    this.data.claimedDailyMissions[missionId] = true;
    this.data.coins += m.rewardCoins;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + m.rewardCoins;
    const xpRes = this.addXp(m.rewardXp);
    this.persist();
    return { mission: m, xpRes };
  }

  getAllTotalStars() {
    let total = 0;
    for (const m of GAME_MODES) total += this.getTotalStars(m.id);
    return total;
  }

  getAccountProgress() {
    const lvl = this.data.accountLevel || 1;
    const needed = getXpForAccountLevel(lvl);
    const xp = this.data.xp || 0;
    const rank = getRankForAccountLevel(lvl);
    return {
      accountLevel: lvl,
      xp,
      needed,
      pct: Math.min(100, Math.round((xp / Math.max(1, needed)) * 100)),
      rank,
      winStreak: this.data.winStreak || 0,
    };
  }

  addXp(amount) {
    let xp = (this.data.xp || 0) + Math.max(0, Math.floor(amount));
    let lvl = this.data.accountLevel || 1;
    let leveledUp = false;
    let bonusCoins = 0;
    while (xp >= getXpForAccountLevel(lvl)) {
      xp -= getXpForAccountLevel(lvl);
      lvl += 1;
      leveledUp = true;
      bonusCoins += 40 + lvl * 15;
    }
    this.data.xp = xp;
    this.data.accountLevel = lvl;
    if (bonusCoins > 0) {
      this.data.coins += bonusCoins;
      this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + bonusCoins;
    }
    this.persist();
    return {
      leveledUp,
      newLevel: lvl,
      bonusCoins,
      rank: getRankForAccountLevel(lvl),
    };
  }

  getUpgradeLevel(upgradeId) {
    return (this.data.upgrades && this.data.upgrades[upgradeId]) || 0;
  }

  buyUpgrade(upgradeId) {
    const def = SHOP_UPGRADES.find((u) => u.id === upgradeId);
    if (!def) return { ok: false, reason: 'invalid' };
    const cur = this.getUpgradeLevel(upgradeId);
    if (cur >= def.maxLevel) return { ok: false, reason: 'max' };
    const cost = def.costs[cur];
    if (this.data.coins < cost) return { ok: false, reason: 'coins' };
    this.data.coins -= cost;
    this.data.upgrades[upgradeId] = cur + 1;
    this.persist();
    return { ok: true, newLevel: cur + 1, cost };
  }

  getWeaponLevel(skinId) {
    return Math.max(0, Math.min(5, (this.data.weaponLevels && this.data.weaponLevels[skinId]) || 0));
  }

  getWeaponUpgradeCost(skinId) {
    const lv = this.getWeaponLevel(skinId);
    if (lv >= 5) return null;
    return (lv + 1) * 260;
  }

  upgradeWeapon(skinId) {
    if (!this.isSkinUnlocked(skinId)) return { ok: false, reason: 'locked' };
    const lv = this.getWeaponLevel(skinId);
    if (lv >= 5) return { ok: false, reason: 'max' };
    const cost = this.getWeaponUpgradeCost(skinId);
    if (this.data.coins < cost) return { ok: false, reason: 'coins' };
    this.data.coins -= cost;
    this.data.weaponLevels[skinId] = lv + 1;
    this.persist();
    return { ok: true, newLevel: lv + 1, cost };
  }

  buyBooster(boosterId) {
    const def = SHOP_BOOSTERS.find((b) => b.id === boosterId);
    if (!def) return { ok: false, reason: 'invalid' };
    if (this.data.coins < def.price) return { ok: false, reason: 'coins' };
    this.data.coins -= def.price;
    this.data.boosters[boosterId] = Math.min(99, (this.data.boosters[boosterId] || 0) + 1);
    this.persist();
    return { ok: true, count: this.data.boosters[boosterId], booster: def };
  }

  consumeRunBoostersForStart(modeId) {
    this.activeRunBoosters = { doubleXp: false, coinMult: false, dmgBoost: false };
    if ((this.data.boosters?.doubleXp || 0) > 0) {
      this.data.boosters.doubleXp -= 1;
      this.activeRunBoosters.doubleXp = true;
    }
    if ((this.data.boosters?.coinMult || 0) > 0) {
      this.data.boosters.coinMult -= 1;
      this.activeRunBoosters.coinMult = true;
    }
    if (modeId === 'gunblaster' && (this.data.boosters?.dmgBoost || 0) > 0) {
      this.data.boosters.dmgBoost -= 1;
      this.activeRunBoosters.dmgBoost = true;
    }
    this.data.totalGamesPlayed = (this.data.totalGamesPlayed || 0) + 1;
    this.persist();
    return { ...this.activeRunBoosters };
  }

  buyOrSelectTrail(trailId) {
    const def = TRAIL_EFFECTS.find((t) => t.id === trailId);
    if (!def) return { ok: false };
    if (this.data.unlockedTrails[trailId]) {
      this.data.trailId = trailId;
      this.persist();
      return { ok: true, action: 'selected', trail: def };
    }
    if (this.data.coins < def.price) return { ok: false, reason: 'coins' };
    this.data.coins -= def.price;
    this.data.unlockedTrails[trailId] = true;
    this.data.trailId = trailId;
    this.persist();
    return { ok: true, action: 'unlocked', trail: def };
  }

  buyOrSelectFrame(frameId) {
    const def = PROFILE_FRAMES.find((f) => f.id === frameId);
    if (!def) return { ok: false };
    if (this.data.unlockedFrames[frameId]) {
      this.data.frameId = frameId;
      this.persist();
      return { ok: true, action: 'selected', frame: def };
    }
    if (this.data.coins < def.price) return { ok: false, reason: 'coins' };
    this.data.coins -= def.price;
    this.data.unlockedFrames[frameId] = true;
    this.data.frameId = frameId;
    this.persist();
    return { ok: true, action: 'unlocked', frame: def };
  }

  updateProfile(playerName, avatarId) {
    if (typeof playerName === 'string') {
      const cleaned = playerName.replace(/[<>&"'`]/g, '').trim().slice(0, 18);
      if (cleaned) this.data.playerName = cleaned;
    }
    if (PLAYER_AVATARS.some((a) => a.id === avatarId)) {
      this.data.avatarId = avatarId;
    }
    this.persist();
  }

  getPlayerProfile() {
    const avatar = PLAYER_AVATARS.find((a) => a.id === this.data.avatarId) || PLAYER_AVATARS[0];
    const frame = PROFILE_FRAMES.find((f) => f.id === this.data.frameId) || PROFILE_FRAMES[0];
    const trail = TRAIL_EFFECTS.find((t) => t.id === this.data.trailId) || TRAIL_EFFECTS[0];
    return {
      name: this.data.playerName || 'Champion',
      avatar,
      frame,
      trail,
      progress: this.getAccountProgress(),
    };
  }

  recordRunMetrics({ modeId, score = 0, boxesDestroyed = 0, combo = 0 }) {
    this.ensureDailyReset();
    if (score > 0 && modeId) {
      const prev = this.data.bestScores[modeId] || 0;
      if (score > prev) this.data.bestScores[modeId] = Math.floor(score);
    }
    if (boxesDestroyed > 0) {
      this.data.totalBoxesDestroyed = (this.data.totalBoxesDestroyed || 0) + Math.floor(boxesDestroyed);
      this.data.dailyProgress.boxes = (this.data.dailyProgress.boxes || 0) + Math.floor(boxesDestroyed);
    }
    if (combo > (this.data.maxCombo || 0)) {
      this.data.maxCombo = Math.floor(combo);
    }
    this.persist();
  }

  getAchievementProgress(ach) {
    if (!ach) return 0;
    if (ach.type === 'totalWins') return this.data.totalWins || 0;
    if (ach.type === 'totalBoxes') return this.data.totalBoxesDestroyed || 0;
    if (ach.type === 'maxCombo') return this.data.maxCombo || 0;
    if (ach.type === 'totalStars') return this.getAllTotalStars();
    if (ach.type === 'unlockedGuns') {
      const gunMode = GAME_MODES.find((m) => m.id === 'gunblaster');
      if (!gunMode) return 0;
      return gunMode.skins.filter((s) => this.isSkinUnlocked(s.id)).length;
    }
    return 0;
  }

  openShopChest(chestId) {
    const chest = SHOP_CHESTS.find((c) => c.id === chestId);
    if (!chest) return { ok: false, reason: 'invalid' };
    if (this.data.coins < chest.cost) return { ok: false, reason: 'coins' };
    this.data.coins -= chest.cost;

    const lockedSkins = [];
    for (const mode of GAME_MODES) {
      for (const skin of mode.skins) {
        if (!this.isSkinUnlocked(skin.id)) {
          lockedSkins.push({ mode, skin });
        }
      }
    }

    let unlockedSkin = null;
    if (lockedSkins.length > 0 && Math.random() <= chest.skinChance) {
      const pick = lockedSkins[Math.floor(Math.random() * lockedSkins.length)];
      this.data.unlockedSkins[pick.skin.id] = true;
      this.data.selectedSkin[pick.mode.id] = pick.skin.id;
      unlockedSkin = { modeName: pick.mode.name, skinName: pick.skin.name, accent: pick.skin.accent };
    }

    let unlockedArtifact = null;
    if (chest.id === 'chest_royal' || Math.random() < 0.72) {
      const lockedArt = WORLD_ARTIFACTS.filter((a) => !this.isArtifactUnlocked(a.id));
      const pickModeId =
        lockedArt.length > 0
          ? lockedArt[Math.floor(Math.random() * lockedArt.length)].modeId
          : GAME_MODES[Math.floor(Math.random() * GAME_MODES.length)].id;
      unlockedArtifact = this.rollOrUnlockWorldArtifact(pickModeId, 3, false, lockedArt.length > 0);
    }

    let bonusCoins =
      chest.minCoins + Math.floor(Math.random() * (chest.maxCoins - chest.minCoins + 1));
    if (!unlockedSkin && lockedSkins.length === 0) {
      bonusCoins += chest.id === 'chest_royal' ? 400 : 180;
    }
    if (unlockedArtifact && unlockedArtifact.shardCoins > 0) {
      bonusCoins += unlockedArtifact.shardCoins;
    }
    this.data.coins += bonusCoins;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + bonusCoins;
    const xpRes = this.addXp(chest.xp);
    this.persist();

    return {
      ok: true,
      chest,
      unlockedSkin,
      unlockedArtifact,
      bonusCoins,
      xpGained: chest.xp,
      xpRes,
    };
  }

  isArtifactUnlocked(artifactId) {
    return Boolean(this.data.artifacts && this.data.artifacts[artifactId]?.count > 0);
  }

  getArtifactEntry(artifactId) {
    return (this.data.artifacts && this.data.artifacts[artifactId]) || null;
  }

  getUnlockedArtifactsForMode(modeId) {
    const list = getArtifactsForMode(modeId);
    const owned = list.filter((a) => this.isArtifactUnlocked(a.id));
    return {
      unlockedCount: owned.length,
      totalCount: list.length,
      list,
      owned,
    };
  }

  getTotalUniqueArtifactsCount() {
    let count = 0;
    for (const a of WORLD_ARTIFACTS) {
      if (this.isArtifactUnlocked(a.id)) count++;
    }
    return { count, total: WORLD_ARTIFACTS.length };
  }

  getArtifactBonuses() {
    let coinBonusPct = 0;
    let xpBonusPct = 0;
    for (const a of WORLD_ARTIFACTS) {
      const entry = this.getArtifactEntry(a.id);
      if (entry && entry.count > 0) {
        const extraRefines = Math.min(3, Math.max(0, entry.count - 1));
        coinBonusPct += (a.coinBonusPct || 0) + extraRefines;
        xpBonusPct += (a.xpBonusPct || 0) + extraRefines;
      }
    }
    return {
      coinBonusPct,
      xpBonusPct,
      coinMult: 1 + coinBonusPct / 100,
      xpMult: 1 + xpBonusPct / 100,
    };
  }

  rollOrUnlockWorldArtifact(modeId, stars = 3, isDailyChallenge = false, guaranteedNew = false) {
    const list = getArtifactsForMode(modeId);
    if (!list.length) return null;
    if (!this.data.artifacts || typeof this.data.artifacts !== 'object') {
      this.data.artifacts = {};
    }
    const locked = list.filter((a) => !this.isArtifactUnlocked(a.id));
    if (locked.length > 0) {
      const firstWorldClear = locked.length === list.length;
      const dropChance = guaranteedNew || firstWorldClear || isDailyChallenge ? 1.0 : stars >= 3 ? 0.78 : 0.52;
      if (Math.random() <= dropChance) {
        const picked = locked[0];
        this.data.artifacts[picked.id] = {
          count: 1,
          unlockedAt: Date.now(),
        };
        this.persist();
        return { artifact: picked, isNew: true, count: 1, shardCoins: 0 };
      }
      return null;
    }

    // All 3 relics for this world already discovered -> chance to refine a shard for bonus coins!
    if (guaranteedNew || isDailyChallenge || Math.random() < (stars >= 3 ? 0.45 : 0.25)) {
      const picked = list[Math.floor(Math.random() * list.length)];
      const cur = this.data.artifacts[picked.id] || { count: 1, unlockedAt: Date.now() };
      const nextCount = Math.min(99, (cur.count || 1) + 1);
      this.data.artifacts[picked.id] = {
        count: nextCount,
        unlockedAt: cur.unlockedAt || Date.now(),
      };
      const shardCoins = 12 + picked.slot * 8;
      this.persist();
      return { artifact: picked, isNew: false, count: nextCount, shardCoins };
    }
    return null;
  }

  getClaimableTrophyCount() {
    const stars = this.getAllTotalStars();
    let count = 0;
    for (const m of TROPHY_ROAD_MILESTONES) {
      if (!this.data.claimedTrophyRoad[m.id] && stars >= m.stars) count++;
    }
    for (const tier of SEASON_PASS_TIERS) {
      if (!this.data.claimedSeasonTiers[tier.id] && stars >= tier.starsRequired) count++;
    }
    return count;
  }

  claimTrophyMilestone(milestoneId) {
    const m = TROPHY_ROAD_MILESTONES.find((item) => item.id === milestoneId);
    if (!m || this.data.claimedTrophyRoad[milestoneId]) return null;
    if (this.getAllTotalStars() < m.stars) return null;
    this.data.claimedTrophyRoad[milestoneId] = true;
    this.data.coins += m.coins;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + m.coins;
    const xpRes = this.addXp(m.xp);
    this.persist();
    return { milestone: m, xpRes };
  }

  claimSeasonTier(tierId) {
    const tier = SEASON_PASS_TIERS.find((t) => t.id === tierId);
    if (!tier || this.data.claimedSeasonTiers[tierId]) return null;
    if (this.getAllTotalStars() < tier.starsRequired) return null;
    this.data.claimedSeasonTiers[tierId] = true;
    this.data.coins += tier.coins;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + tier.coins;
    if (tier.boosterId) {
      this.data.boosters[tier.boosterId] = Math.min(99, (this.data.boosters[tier.boosterId] || 0) + 1);
    }
    const xpRes = this.addXp(tier.xp);
    this.persist();
    return { tier, xpRes };
  }

  resetWinStreak() {
    if ((this.data.winStreak || 0) > 0) {
      this.data.winStreak = 0;
      this.persist();
    }
  }

  addCoins(amount) {
    const delta = Math.floor(amount);
    this.data.coins = Math.max(0, this.data.coins + delta);
    if (delta > 0) {
      this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + delta;
    }
    this.persist();
    return this.data.coins;
  }

  spendCoins(amount) {
    if (this.data.coins < amount) return false;
    this.data.coins -= amount;
    this.persist();
    return true;
  }

  setLastMode(modeId) {
    this.data.lastMode = modeId;
    this.persist();
  }

  setCurrentLevel(modeId, level) {
    const unlocked = this.data.unlockedLevel[modeId] || 1;
    this.data.currentLevel[modeId] = Math.max(1, Math.min(unlocked, level));
    this.data.lastMode = modeId;
    this.persist();
  }

  isDailyChallengeCompleted(modeId) {
    const key = `${this.getTodayDateString()}:${modeId}`;
    return !!this.data.dailyChallengeDone[key];
  }

  completeDailyChallenge(modeId) {
    const key = `${this.getTodayDateString()}:${modeId}`;
    if (this.data.dailyChallengeDone[key]) return 0;
    this.data.dailyChallengeDone[key] = true;
    const bonus = 160;
    this.data.coins += bonus;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + bonus;
    this.addXp(90);
    this.persist();
    return bonus;
  }

  recordWin(modeId, level, starsEarned, coinsEarned, isDailyChallenge = false) {
    this.ensureDailyReset();
    const modeMax = getMaxLevelForMode(modeId);
    if (!isDailyChallenge) {
      const prevStars = this.data.stars[modeId][level] || 0;
      if (starsEarned > prevStars) {
        this.data.stars[modeId][level] = starsEarned;
      }
      const nextLevel = Math.min(modeMax, level + 1);
      if (nextLevel > (this.data.unlockedLevel[modeId] || 1)) {
        this.data.unlockedLevel[modeId] = nextLevel;
      }
      this.data.currentLevel[modeId] = nextLevel;
    }

    this.data.winStreak = Math.min(20, (this.data.winStreak || 0) + 1);
    const magnetLv = this.getUpgradeLevel('coin_magnet');
    const magnetMult = 1 + magnetLv * 0.15;
    const streakMult = this.data.winStreak >= 5 ? 1.5 : this.data.winStreak >= 3 ? 1.25 : 1.0;
    const boosterCoinMult = this.activeRunBoosters?.coinMult ? 2 : 1;
    const boosterXpMult = this.activeRunBoosters?.doubleXp ? 2 : 1;
    this.activeRunBoosters = { doubleXp: false, coinMult: false, dmgBoost: false };

    const artifactBonuses = this.getArtifactBonuses();
    let finalCoins = Math.round(
      coinsEarned * magnetMult * streakMult * boosterCoinMult * artifactBonuses.coinMult
    );
    if (isDailyChallenge) {
      finalCoins += this.completeDailyChallenge(modeId);
    }
    const artifactDrop = this.rollOrUnlockWorldArtifact(modeId, starsEarned, isDailyChallenge, false);
    if (artifactDrop && artifactDrop.shardCoins > 0) {
      finalCoins += artifactDrop.shardCoins;
    }

    this.data.coins += finalCoins;
    this.data.totalCoinsEarned = (this.data.totalCoinsEarned || 0) + finalCoins;
    this.data.totalWins = (this.data.totalWins || 0) + 1;
    this.data.dailyProgress.wins = (this.data.dailyProgress.wins || 0) + 1;
    if (modeId === 'ludo') this.data.ludoWins = (this.data.ludoWins || 0) + 1;
    if (modeId === 'statewar') this.data.stateWarWins = (this.data.stateWarWins || 0) + 1;
    if (modeId === 'agario') this.data.agarioWins = (this.data.agarioWins || 0) + 1;
    if (modeId === 'gunblaster') this.data.gunWins = (this.data.gunWins || 0) + 1;
    if (modeId === 'arrows') {
      this.data.arrowsWins = (this.data.arrowsWins || 0) + 1;
      this.data.dailyProgress.arrows = (this.data.dailyProgress.arrows || 0) + 1;
    }
    if (modeId === 'blocks') {
      this.data.blocksWins = (this.data.blocksWins || 0) + 1;
      this.data.dailyProgress.blocks = (this.data.dailyProgress.blocks || 0) + 1;
    }
    this.data.lastMode = modeId;

    const xpEarned = Math.round(
      (28 + starsEarned * 14 + Math.min(30, this.data.winStreak * 4)) *
        boosterXpMult *
        artifactBonuses.xpMult
    );
    const xpRes = this.addXp(xpEarned);
    this.persist();
    return {
      finalCoins,
      xpEarned,
      winStreak: this.data.winStreak,
      streakMult,
      magnetMult,
      artifactBonuses,
      artifactDrop,
      xpRes,
    };
  }

  skipLevel(modeId, level) {
    const modeMax = getMaxLevelForMode(modeId);
    const nextLevel = Math.min(modeMax, level + 1);
    if (nextLevel > (this.data.unlockedLevel[modeId] || 1)) {
      this.data.unlockedLevel[modeId] = nextLevel;
    }
    this.data.currentLevel[modeId] = nextLevel;
    this.persist();
    return nextLevel;
  }

  isSkinUnlocked(skinId) {
    return !!this.data.unlockedSkins[skinId];
  }

  unlockSkin(skinId) {
    this.data.unlockedSkins[skinId] = true;
    if (this.data.adUnlockProgress && this.data.adUnlockProgress[skinId]) {
      delete this.data.adUnlockProgress[skinId];
    }
    this.persist();
  }

  getAdUnlockCount(skinId) {
    const val = this.data.adUnlockProgress?.[skinId];
    return typeof val === 'number' && Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  }

  incrementAdUnlock(skinId) {
    if (!this.data.adUnlockProgress || typeof this.data.adUnlockProgress !== 'object') {
      this.data.adUnlockProgress = {};
    }
    const next = this.getAdUnlockCount(skinId) + 1;
    this.data.adUnlockProgress[skinId] = Math.min(100, next);
    this.persist();
    return this.data.adUnlockProgress[skinId];
  }

  resetAdUnlock(skinId) {
    if (this.data.adUnlockProgress && this.data.adUnlockProgress[skinId]) {
      delete this.data.adUnlockProgress[skinId];
      this.persist();
    }
  }

  getRequiredAdsForSkin(skin, isGun = false) {
    if (!skin || skin.free) return 0;
    const price = Number(skin.price ?? skin.cost ?? 0);
    if (price <= 0) return 0;
    const tier = String(skin.tier || '').toUpperCase();
    if (isGun) {
      if (tier === 'MYTHIC+' || tier === 'LEGEND') return 22;
      if (tier === 'MYTHIC') return 18;
      if (tier === 'ELITE') return 14;
      if (price <= 220) return 5;
      if (price <= 450) return 8;
      if (price <= 750) return 10;
      if (price <= 1150) return 14;
      if (price <= 1650) return 18;
      return 22;
    }
    if (tier === 'MYTHIC+' || tier === 'LEGEND') return 15;
    if (tier === 'MYTHIC' || tier === 'ELITE') return 12;
    if (price <= 300) return 5;
    if (price <= 550) return 8;
    if (price <= 900) return 12;
    return 15;
  }

  selectSkin(modeId, skinId) {
    if (!this.isSkinUnlocked(skinId)) return false;
    this.data.selectedSkin[modeId] = skinId;
    this.persist();
    return true;
  }

  getTotalStars(modeId) {
    const map = this.data.stars[modeId] || {};
    let total = 0;
    for (const v of Object.values(map)) {
      total += v;
    }
    return total;
  }

  setLudoSeats(seats) {
    if (Array.isArray(seats) && seats.length === 4) {
      this.data.ludoSeats = seats.slice();
      this.persist();
    }
  }

  updateSetting(key, value) {
    if (!(key in this.data.settings)) return;
    if (key === 'graphicsQuality') {
      this.data.settings.graphicsQuality = value === 'balanced' ? 'balanced' : 'high';
    } else if (key === 'language') {
      this.data.settings.language = String(value || 'English').trim().slice(0, 24) || 'English';
    } else if (key === 'theme') {
      this.data.settings.theme = value === 'midnight' || value === 'pulse' ? value : 'cyber';
    } else if (key === 'musicVolume' || key === 'sfxVolume') {
      const n = Number(value);
      this.data.settings[key] = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.75;
    } else {
      this.data.settings[key] = Boolean(value);
    }
    this.persist();
  }

  resetSoundSettings() {
    this.data.settings.masterSound = true;
    this.data.settings.sound = true;
    this.data.settings.music = true;
    this.data.settings.musicVolume = 0.7;
    this.data.settings.sfxVolume = 0.85;
    this.data.settings.vibration = true;
    this.persist();
  }

  isFavorite(modeId) {
    return Array.isArray(this.data.favorites) && this.data.favorites.includes(modeId);
  }

  toggleFavorite(modeId) {
    if (!Array.isArray(this.data.favorites)) this.data.favorites = [];
    const idx = this.data.favorites.indexOf(modeId);
    let added = false;
    if (idx >= 0) {
      this.data.favorites.splice(idx, 1);
    } else {
      this.data.favorites.unshift(modeId);
      added = true;
    }
    this.persist();
    return added;
  }

  getFavorites() {
    return Array.isArray(this.data.favorites)
      ? this.data.favorites.filter((id) => GAME_MODES.some((m) => m.id === id))
      : [];
  }

  recordRecentlyPlayed(modeId, level = 1) {
    if (!GAME_MODES.some((m) => m.id === modeId)) return;
    const list = Array.isArray(this.data.recentlyPlayed) ? this.data.recentlyPlayed : [];
    const next = list.filter((entry) => entry.modeId !== modeId);
    next.unshift({ modeId, level: Math.max(1, Number(level) || 1), playedAt: Date.now() });
    this.data.recentlyPlayed = next.slice(0, 12);
    this.data.lastMode = modeId;
    this.persist();
  }

  getRecentlyPlayed() {
    return Array.isArray(this.data.recentlyPlayed)
      ? this.data.recentlyPlayed.filter((entry) => GAME_MODES.some((m) => m.id === entry.modeId))
      : [];
  }

  getDailyChallengeModeId() {
    const d = this.getTodayDateString();
    let hash = 0;
    for (let i = 0; i < d.length; i++) {
      hash = (hash * 31 + d.charCodeAt(i)) >>> 0;
    }
    return GAME_MODES[hash % GAME_MODES.length].id;
  }

  getPlayerIdCode() {
    if (!this.data.playerIdCode || !/^[A-Z0-9]{6,10}$/.test(this.data.playerIdCode)) {
      this.data.playerIdCode = 'CM' + Math.random().toString(36).slice(2, 8).toUpperCase();
      this.persist();
    }
    return this.data.playerIdCode;
  }

  getCompletedLevelsCount() {
    let total = 0;
    for (const m of GAME_MODES) {
      total += Math.max(0, (this.data.unlockedLevel[m.id] || 1) - 1);
    }
    return total;
  }

  getWinRatePct() {
    const played = this.data.totalGamesPlayed || 0;
    const wins = this.data.totalWins || 0;
    if (played <= 0) return wins > 0 ? 100 : 0;
    return Math.max(0, Math.min(100, Math.round((wins / played) * 100)));
  }

  getEarnedAchievementsCount() {
    let count = 0;
    for (const ach of ACHIEVEMENTS_LIST) {
      if (this.getAchievementProgress(ach) >= ach.target) count++;
    }
    return count;
  }

  getArcadeLeaderboardScore() {
    const stars = this.getAllTotalStars();
    const cleared = this.getCompletedLevelsCount();
    const wins = this.data.totalWins || 0;
    const bestSum = Object.values(this.data.bestScores || {}).reduce(
      (acc, v) => acc + (typeof v === 'number' && Number.isFinite(v) ? v : 0),
      0
    );
    return stars * 25 + cleared * 15 + wins * 30 + Math.floor(bestSum / 10);
  }

  markTutorialSeen(modeId) {
    this.data.seenTutorials[modeId] = true;
    this.persist();
  }

  setGithubRepo(url) {
    const cleaned = String(url || '').trim().replace(/\/+$/, '');
    if (!cleaned) return false;
    const normalized = /^https?:\/\//i.test(cleaned)
      ? cleaned
      : `https://github.com/${cleaned.replace(/^\/+/, '')}`;
    if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/i.test(normalized)) {
      return false;
    }
    this.data.githubRepo = normalized;
    this.persist();
    return true;
  }

  exportSaveJson() {
    try {
      return JSON.stringify(this.data, null, 2);
    } catch (_err) {
      return '{}';
    }
  }

  importSaveJson(rawText) {
    try {
      const parsed = JSON.parse(String(rawText || ''));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: 'Invalid save format' };
      }
      if (typeof parsed.coins !== 'number' && typeof parsed.unlockedLevel !== 'object') {
        return { ok: false, error: 'Unrecognized Game Master backup' };
      }
      this.data = sanitizeSave(parsed);
      this.persist();
      return { ok: true, data: this.data };
    } catch (_err) {
      return { ok: false, error: 'Invalid JSON data' };
    }
  }
}

export const storage = new StorageManager();
