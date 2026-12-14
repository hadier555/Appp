import {
  COIN_PRICES,
  DAILY_STREAK_REWARDS,
  GAME_MODES,
  getMaxLevelForMode,
  getRankForAccountLevel,
  getXpForAccountLevel,
  MILESTONE_QUESTS,
  SAVE_KEY,
  SHOP_CHESTS,
  SHOP_UPGRADES,
  TROPHY_ROAD_MILESTONES,
} from '../config.js';

function createDefaultSave() {
  const currentLevel = {};
  const unlockedLevel = {};
  const stars = {};
  const selectedSkin = {};
  const unlockedSkins = {};

  for (const mode of GAME_MODES) {
    currentLevel[mode.id] = 1;
    unlockedLevel[mode.id] = 1;
    stars[mode.id] = {};
    selectedSkin[mode.id] = mode.skins[0].id;
    unlockedSkins[mode.skins[0].id] = true;
  }

  return {
    coins: COIN_PRICES.startingCoins,
    currentLevel,
    unlockedLevel,
    stars,
    unlockedSkins,
    selectedSkin,
    settings: {
      sound: true,
      music: true,
      vibration: true,
      colorBlind: false,
      showFps: true,
    },
    lastDailyDate: null,
    dailyStreak: 0,
    lastSpinDate: null,
    totalSpins: 0,
    claimedQuests: {},
    ludoWins: 0,
    stateWarWins: 0,
    agarioWins: 0,
    gunWins: 0,
    xp: 0,
    accountLevel: 1,
    winStreak: 0,
    upgrades: {
      coin_magnet: 0,
      gun_power: 0,
      sw_surge: 0,
      ag_boost: 0,
    },
    claimedTrophyRoad: {},
    lastMode: GAME_MODES[0].id,
    ludoSeats: ['human', 'bot', 'bot', 'bot'],
    githubRepo: 'https://github.com/hadier555/Appp',
  };
}

function sanitizeSave(raw) {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;

  const save = createDefaultSave();
  if (typeof raw.coins === 'number' && Number.isFinite(raw.coins) && raw.coins >= 0) {
    save.coins = Math.floor(raw.coins);
  }
  if (typeof raw.lastDailyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDailyDate)) {
    save.lastDailyDate = raw.lastDailyDate;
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

  if (typeof raw.dailyStreak === 'number' && Number.isFinite(raw.dailyStreak) && raw.dailyStreak >= 0) {
    save.dailyStreak = Math.min(700, Math.floor(raw.dailyStreak));
  }
  if (typeof raw.lastSpinDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastSpinDate)) {
    save.lastSpinDate = raw.lastSpinDate;
  }
  if (typeof raw.totalSpins === 'number' && Number.isFinite(raw.totalSpins) && raw.totalSpins >= 0) {
    save.totalSpins = Math.floor(raw.totalSpins);
  }
  if (typeof raw.ludoWins === 'number' && Number.isFinite(raw.ludoWins) && raw.ludoWins >= 0) {
    save.ludoWins = Math.floor(raw.ludoWins);
  }
  if (typeof raw.stateWarWins === 'number' && Number.isFinite(raw.stateWarWins) && raw.stateWarWins >= 0) {
    save.stateWarWins = Math.floor(raw.stateWarWins);
  }
  if (typeof raw.agarioWins === 'number' && Number.isFinite(raw.agarioWins) && raw.agarioWins >= 0) {
    save.agarioWins = Math.floor(raw.agarioWins);
  }
  if (typeof raw.gunWins === 'number' && Number.isFinite(raw.gunWins) && raw.gunWins >= 0) {
    save.gunWins = Math.floor(raw.gunWins);
  }
  if (typeof raw.xp === 'number' && Number.isFinite(raw.xp) && raw.xp >= 0) {
    save.xp = Math.floor(raw.xp);
  }
  if (typeof raw.accountLevel === 'number' && Number.isFinite(raw.accountLevel) && raw.accountLevel >= 1) {
    save.accountLevel = Math.min(999, Math.floor(raw.accountLevel));
  }
  if (typeof raw.winStreak === 'number' && Number.isFinite(raw.winStreak) && raw.winStreak >= 0) {
    save.winStreak = Math.min(99, Math.floor(raw.winStreak));
  }
  if (raw.upgrades && typeof raw.upgrades === 'object') {
    for (const up of SHOP_UPGRADES) {
      const val = raw.upgrades[up.id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        save.upgrades[up.id] = Math.max(0, Math.min(up.maxLevel, Math.floor(val)));
      }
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
  if (raw.settings && typeof raw.settings === 'object') {
    save.settings.sound = typeof raw.settings.sound === 'boolean' ? raw.settings.sound : def.settings.sound;
    save.settings.music = typeof raw.settings.music === 'boolean' ? raw.settings.music : def.settings.music;
    save.settings.vibration = typeof raw.settings.vibration === 'boolean' ? raw.settings.vibration : def.settings.vibration;
    save.settings.colorBlind = typeof raw.settings.colorBlind === 'boolean' ? raw.settings.colorBlind : def.settings.colorBlind;
    save.settings.showFps = typeof raw.settings.showFps === 'boolean' ? raw.settings.showFps : def.settings.showFps;
  }

  if (raw.unlockedSkins && typeof raw.unlockedSkins === 'object') {
    for (const [k, v] of Object.entries(raw.unlockedSkins)) {
      if (v === true) save.unlockedSkins[k] = true;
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
  }

  load() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      return sanitizeSave(JSON.parse(raw));
    } catch (_err) {
      return createDefaultSave();
    }
  }

  persist() {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch (_err) {
      // Ignore storage quota errors gracefully
    }
  }

  resetAll() {
    this.data = createDefaultSave();
    this.persist();
    return this.data;
  }

  getTodayDateString() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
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
    this.persist();
    return amount;
  }

  canFreeSpin() {
    return this.data.lastSpinDate !== this.getTodayDateString();
  }

  recordSpin(coinsWon, usedFreeSpin) {
    if (usedFreeSpin) {
      this.data.lastSpinDate = this.getTodayDateString();
    }
    this.data.totalSpins = (this.data.totalSpins || 0) + 1;
    this.data.coins += Math.max(0, Math.floor(coinsWon));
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
      let total = 0;
      for (const m of GAME_MODES) total += this.getTotalStars(m.id);
      return total;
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
    return 0;
  }

  getClaimableQuestCount() {
    let n = 0;
    for (const q of MILESTONE_QUESTS) {
      if (!this.data.claimedQuests[q.id] && this.getQuestProgress(q) >= q.target) {
        n++;
      }
    }
    return n;
  }

  claimQuest(questId) {
    const q = MILESTONE_QUESTS.find((item) => item.id === questId);
    if (!q || this.data.claimedQuests[questId]) return 0;
    if (this.getQuestProgress(q) < q.target) return 0;
    this.data.claimedQuests[questId] = true;
    this.data.coins += q.reward;
    this.persist();
    return q.reward;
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

    let bonusCoins =
      chest.minCoins + Math.floor(Math.random() * (chest.maxCoins - chest.minCoins + 1));
    if (!unlockedSkin && lockedSkins.length === 0) {
      bonusCoins += chest.id === 'chest_royal' ? 400 : 180;
    }
    this.data.coins += bonusCoins;
    const xpRes = this.addXp(chest.xp);
    this.persist();

    return {
      ok: true,
      chest,
      unlockedSkin,
      bonusCoins,
      xpGained: chest.xp,
      xpRes,
    };
  }

  getClaimableTrophyCount() {
    const stars = this.getAllTotalStars();
    let count = 0;
    for (const m of TROPHY_ROAD_MILESTONES) {
      if (!this.data.claimedTrophyRoad[m.id] && stars >= m.stars) count++;
    }
    return count;
  }

  claimTrophyMilestone(milestoneId) {
    const m = TROPHY_ROAD_MILESTONES.find((item) => item.id === milestoneId);
    if (!m || this.data.claimedTrophyRoad[milestoneId]) return null;
    if (this.getAllTotalStars() < m.stars) return null;
    this.data.claimedTrophyRoad[milestoneId] = true;
    this.data.coins += m.coins;
    const xpRes = this.addXp(m.xp);
    this.persist();
    return { milestone: m, xpRes };
  }

  resetWinStreak() {
    if ((this.data.winStreak || 0) > 0) {
      this.data.winStreak = 0;
      this.persist();
    }
  }

  addCoins(amount) {
    this.data.coins = Math.max(0, this.data.coins + Math.floor(amount));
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

  recordWin(modeId, level, starsEarned, coinsEarned) {
    const modeMax = getMaxLevelForMode(modeId);
    const prevStars = this.data.stars[modeId][level] || 0;
    if (starsEarned > prevStars) {
      this.data.stars[modeId][level] = starsEarned;
    }
    const nextLevel = Math.min(modeMax, level + 1);
    if (nextLevel > (this.data.unlockedLevel[modeId] || 1)) {
      this.data.unlockedLevel[modeId] = nextLevel;
    }
    this.data.currentLevel[modeId] = nextLevel;

    // Apply Coin Magnet upgrade + Win Streak bonus
    this.data.winStreak = Math.min(20, (this.data.winStreak || 0) + 1);
    const magnetLv = this.getUpgradeLevel('coin_magnet');
    const magnetMult = 1 + magnetLv * 0.15;
    const streakMult = this.data.winStreak >= 5 ? 1.5 : this.data.winStreak >= 3 ? 1.25 : 1.0;
    const finalCoins = Math.round(coinsEarned * magnetMult * streakMult);

    this.data.coins += finalCoins;
    if (modeId === 'ludo') this.data.ludoWins = (this.data.ludoWins || 0) + 1;
    if (modeId === 'statewar') this.data.stateWarWins = (this.data.stateWarWins || 0) + 1;
    if (modeId === 'agario') this.data.agarioWins = (this.data.agarioWins || 0) + 1;
    if (modeId === 'gunblaster') this.data.gunWins = (this.data.gunWins || 0) + 1;
    this.data.lastMode = modeId;

    const xpEarned = 28 + starsEarned * 14 + Math.min(30, this.data.winStreak * 4);
    const xpRes = this.addXp(xpEarned);
    this.persist();
    return {
      finalCoins,
      xpEarned,
      winStreak: this.data.winStreak,
      streakMult,
      magnetMult,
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
    this.persist();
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
    if (key in this.data.settings) {
      this.data.settings[key] = Boolean(value);
      this.persist();
    }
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
}

export const storage = new StorageManager();
