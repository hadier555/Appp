// Centralized Lazy-Loading Game Manager for Game Master.
// Ensures only the selected game engine module is dynamically imported and held in memory,
// stops background processing on close, tracks active sessions, and handles errors with Retry.

import { getModeById } from '../config.js';
import { dbCache } from './dbCache.js';

// Map each game mode to its independent ES module loader
const ENGINE_LOADERS = {
  classic: () => import('./solver.js'),
  water: () => import('./solver.js'),
  mystery: () => import('./solver.js'),
  timerush: () => import('./solver.js'),
  screw: () => import('./screwSolver.js'),
  candy: () => import('./candyEngine.js'),
  blocks: () => import('./blockEngine.js'),
  flow: () => import('./flowEngine.js'),
  ludo: () => import('./ludoEngine.js'),
  cube2048: () => import('./merge2048Engine.js'),
  statewar: () => import('./stateWarEngine.js'),
  agario: () => import('./agarioEngine.js'),
  gunblaster: () => import('./gunBlasterEngine.js'),
  arrows: () => import('./arrowEngine.js'),
  barahtani: () => import('./taniEngine.js'),
  teentani: () => import('./taniEngine.js'),
};

// Share engine module key for sort variants so unloading/caching stays accurate
const ENGINE_GROUP = {
  classic: 'solver',
  water: 'solver',
  mystery: 'solver',
  timerush: 'solver',
  screw: 'screw',
  candy: 'candy',
  blocks: 'blocks',
  flow: 'flow',
  ludo: 'ludo',
  cube2048: 'cube2048',
  statewar: 'statewar',
  agario: 'agario',
  gunblaster: 'gunblaster',
  arrows: 'arrows',
  barahtani: 'tani',
  teentani: 'tani',
};

// Rich game metadata augmenting config.js without breaking existing properties
export const GAME_METADATA = {
  barahtani: {
    coverUrl: 'img/cover-barahtani.jpg',
    genre: 'Strategy',
    popular: true,
    isNew: true,
    addedOrder: 15,
    rating: '4.9',
    description: 'Master the classic 12 Tani (Barah Tani / 12 Beads) 5x5 diagonal board game. Jump enemy beads in multi-capture chains against smart AI or a friend in Local 2P!',
    highlights: ['Classic 5x5 Barah Tani', 'Smart AI & Local 2P', 'Multi-Jump Chain Captures'],
  },
  teentani: {
    coverUrl: 'img/cover-teentani.jpg',
    genre: 'Strategy',
    popular: true,
    isNew: true,
    addedOrder: 16,
    rating: '4.8',
    description: 'Quick-fire 3 Tani (Teen Tani) strategic duels on a glowing 3x3 board. Place your 3 gem beads and slide to align a winning row against smart AI or 2P!',
    highlights: ['Diagonal & Classic Lines', 'Smart AI & Local 2P', 'Fast Tactical Duels'],
  },
  gunblaster: {
    coverUrl: 'img/cover-gunblaster.jpg',
    genre: 'Action',
    popular: true,
    isNew: true,
    addedOrder: 14,
    rating: '4.9',
    description: 'Blast incoming waves of shadow monsters and defeat terrifying giant bosses with upgradable cyber firearms and special air strikes.',
    highlights: ['17 Upgradable Weapons', '3-Wave Boss Battles', 'Air Strike & Spread Power'],
  },
  agario: {
    coverUrl: 'img/cover-agario.jpg',
    genre: 'Action',
    popular: true,
    isNew: true,
    addedOrder: 13,
    rating: '4.8',
    description: 'Guide your neon cyber serpent across the arena, collect luminous energy orbs to grow giant, boost past rivals, and claim the top crown.',
    highlights: ['Smooth Slither Controls', 'Turbo Boost & Upgrades', 'Smart AI Rival Snakes'],
  },
  statewar: {
    coverUrl: 'img/cover-statewar.jpg',
    genre: 'Strategy',
    popular: true,
    isNew: true,
    addedOrder: 12,
    rating: '4.8',
    description: 'Command your tactical towers, surge troop formations between territories, and conquer every rival stronghold on the 3D battlefield map.',
    highlights: ['Drag-to-Deploy Strategy', '1s Surge Upgrades', 'Challenging AI Maps'],
  },
  timerush: {
    coverUrl: 'img/cover-timerush.jpg',
    genre: 'Racing',
    popular: true,
    isNew: false,
    addedOrder: 4,
    rating: '4.7',
    description: 'Race against the ticking neon clock! Chain lightning-fast color sorts and high-speed combos before time runs out to earn gold stars.',
    highlights: ['Speed Combo Race', 'Bonus Time Boosts', '1000 Timed Stages'],
  },
  arrows: {
    coverUrl: 'img/cover-arrows.jpg',
    genre: 'Arcade',
    popular: false,
    isNew: true,
    addedOrder: 11,
    rating: '4.8',
    description: 'Tap unblocked directional neon arrows in the right sequence to clear intricate grids and escape every puzzle without losing your shield hearts.',
    highlights: ['1000 Handcrafted Grids', 'Daily Challenge Mode', 'Heart Shield Upgrades'],
  },
  blocks: {
    coverUrl: 'img/cover-blocks.jpg',
    genre: 'Arcade',
    popular: true,
    isNew: false,
    addedOrder: 7,
    rating: '4.7',
    description: 'Place glowing 3D holo-cube shapes across the 8x8 matrix to shatter full rows and columns in explosive combo cascades.',
    highlights: ['8x8 Tactical Matrix', 'Blast Combo Multipliers', '8 Unlockable Themes'],
  },
  candy: {
    coverUrl: 'img/cover-candy.jpg',
    genre: 'Arcade',
    popular: true,
    isNew: false,
    addedOrder: 6,
    rating: '4.8',
    description: 'Swap glossy jewel sweets to create explosive line bursts, rainbow bombs, and sweet cascades to clear every jelly tile.',
    highlights: ['Special Combo Swaps', 'Lollipop Hammer Boost', 'Vibrant Jewel Art'],
  },
  ludo: {
    coverUrl: 'img/cover-ludo.jpg',
    genre: 'Casual',
    popular: true,
    isNew: false,
    addedOrder: 9,
    rating: '4.9',
    description: 'Roll the golden die on a glowing 4-player championship board. Play solo against smart AI rivals or enjoy local pass-and-play matches.',
    highlights: ['Up to 4 Human / AI Seats', 'Fast Bot Mode Toggle', 'Golden Dice Upgrades'],
  },
  cube2048: {
    coverUrl: 'img/cover-cube2048.jpg',
    genre: 'Casual',
    popular: false,
    isNew: false,
    addedOrder: 10,
    rating: '4.6',
    description: 'Slide and merge matching neon number cubes across the grid to double values, chase higher tiles, and unlock sleek obsidian themes.',
    highlights: ['Classic Merge Physics', 'Shuffle & Hint Tools', 'Power Starter Upgrades'],
  },
  classic: {
    coverUrl: 'img/cover-classic.jpg',
    genre: 'Puzzle',
    popular: true,
    isNew: false,
    addedOrder: 1,
    rating: '4.8',
    description: 'Sort luminous 3D crystal cubes inside glass tubes until every column gleams with a single pure color across 1000 escalating levels.',
    highlights: ['1000 Verified Levels', 'Smart Solver Hints', 'Extra Tube & Undo'],
  },
  water: {
    coverUrl: 'img/cover-water.jpg',
    genre: 'Puzzle',
    popular: false,
    isNew: false,
    addedOrder: 2,
    rating: '4.7',
    description: 'Pour radiant aurora liquids between sleek glass flasks with smooth wave physics and crisp harmonic chimes.',
    highlights: ['Smooth Pour Physics', 'Colorblind Symbols', '1000 Relaxing Levels'],
  },
  screw: {
    coverUrl: 'img/cover-screw.jpg',
    genre: 'Puzzle',
    popular: false,
    isNew: false,
    addedOrder: 5,
    rating: '4.7',
    description: 'Unbolt machined alloy screws and drop layered steel plates in the exact order to unlock every color box on the board.',
    highlights: ['Physics Plate Drops', 'Extra Hole Upgrade', 'Smart Unbolt Solver'],
  },
  mystery: {
    coverUrl: 'img/cover-mystery.jpg',
    genre: 'Puzzle',
    popular: false,
    isNew: false,
    addedOrder: 3,
    rating: '4.6',
    description: 'Uncover hidden holographic relics stacked beneath masked tiles. Reveal clues through clever sorting moves or unleash Reveal All.',
    highlights: ['Hidden Mystery Layers', 'Reveal All Booster', '1000 Vault Stages'],
  },
  flow: {
    coverUrl: 'img/cover-flow.jpg',
    genre: 'Puzzle',
    popular: false,
    isNew: false,
    addedOrder: 8,
    rating: '4.7',
    description: 'Draw crisp glowing plasma pipes connecting matching node pairs across the grid without crossing any beams.',
    highlights: ['Full-Grid Pipe Flow', 'Zero-Lag Touch Drag', 'Neon Conduit Themes'],
  },
};

export function getGameMeta(modeId) {
  return GAME_METADATA[modeId] || {
    coverUrl: null,
    genre: 'Arcade',
    popular: false,
    isNew: false,
    addedOrder: 1,
    rating: '4.7',
    description: 'Jump into this futuristic 3D arcade world in Game Master.',
    highlights: ['Smooth Controls', 'Offline Support', 'Save Progress'],
  };
}

class GameManager {
  constructor() {
    this.moduleCache = new Map();
    this.activeModeId = null;
    this.activeSessionStart = 0;
    this.activeTimers = new Set();
    this.activeCleanupFns = new Set();
    this.isLoading = false;
    this.lastError = null;
    this.loadProgress = 0;
  }

  getEngineGroup(modeId) {
    return ENGINE_GROUP[modeId] || modeId;
  }

  isLoaded(modeId) {
    return this.moduleCache.has(this.getEngineGroup(modeId));
  }

  getLoadedModule(modeId) {
    return this.moduleCache.get(this.getEngineGroup(modeId)) || null;
  }

  getLoadedCount() {
    return this.moduleCache.size;
  }

  registerTimer(id) {
    if (id) this.activeTimers.add(id);
    return id;
  }

  registerCleanup(fn) {
    if (typeof fn === 'function') this.activeCleanupFns.add(fn);
  }

  async loadGame(modeId, options = {}) {
    const { onProgress, performanceMode = false, forceRetry = false } = options;
    const mode = getModeById(modeId);
    const group = this.getEngineGroup(mode.id);
    const loader = ENGINE_LOADERS[mode.id];

    if (!loader) {
      throw new Error(`No module registered for "${mode.id}"`);
    }

    // Stop previous game loops/timers before loading new game
    if (this.activeModeId && this.activeModeId !== mode.id) {
      this.unloadInactiveResources(performanceMode, group);
    }

    this.isLoading = true;
    this.lastError = null;
    this.loadProgress = 12;
    if (typeof onProgress === 'function') onProgress(12, `Initializing ${mode.name}...`);

    try {
      let mod = !forceRetry ? this.moduleCache.get(group) : null;
      if (!mod) {
        if (typeof onProgress === 'function') onProgress(38, 'Loading game engine...');
        // Dynamic ES import: ONLY loads this game's engine module!
        mod = await loader();
        if (!mod || typeof mod !== 'object') {
          throw new Error('Engine module returned empty exports');
        }
        this.moduleCache.set(group, mod);
      }

      if (typeof onProgress === 'function') onProgress(76, 'Preparing board & assets...');

      // Yield briefly to keep UI frame responsive on low-end Android phones
      await new Promise((resolve) => window.setTimeout(resolve, performanceMode ? 24 : 50));

      this.activeModeId = mode.id;
      this.activeSessionStart = Date.now();
      this.loadProgress = 100;
      if (typeof onProgress === 'function') onProgress(100, 'Ready!');
      this.isLoading = false;
      return mod;
    } catch (err) {
      this.isLoading = false;
      this.lastError = err;
      throw err;
    }
  }

  unloadInactiveResources(performanceMode = false, keepGroup = null) {
    for (const timerId of this.activeTimers) {
      try { window.clearTimeout(timerId); } catch (_err) { /* ignore */ }
      try { window.clearInterval(timerId); } catch (_err) { /* ignore */ }
    }
    this.activeTimers.clear();

    for (const fn of this.activeCleanupFns) {
      try { fn(); } catch (_err) { /* ignore */ }
    }
    this.activeCleanupFns.clear();

    // In Performance Mode, evict unused engine references and trim memory caches aggressively
    if (performanceMode) {
      for (const key of [...this.moduleCache.keys()]) {
        if (key !== keepGroup) {
          this.moduleCache.delete(key);
        }
      }
      dbCache.trimMemoryCache(4);
    } else if (this.moduleCache.size > 4) {
      // Keep working set compact even in normal mode
      for (const key of [...this.moduleCache.keys()]) {
        if (key !== keepGroup) {
          this.moduleCache.delete(key);
          if (this.moduleCache.size <= 3) break;
        }
      }
    }
  }

  evictInactive(keepModeId = null) {
    const keepGroup = keepModeId ? this.getEngineGroup(keepModeId) : null;
    this.unloadInactiveResources(true, keepGroup);
  }

  closeActiveGame(performanceMode = false) {
    this.activeModeId = null;
    this.activeSessionStart = 0;
    this.unloadInactiveResources(performanceMode, null);
  }

  getActiveSessionDurationSec() {
    if (!this.activeSessionStart) return 0;
    return Math.max(0, Math.round((Date.now() - this.activeSessionStart) / 1000));
  }

  async recordSession(modeId, level, result = 'played', score = 0, stars = 0) {
    const durationSec = this.getActiveSessionDurationSec();
    try {
      await dbCache.addHistoryEntry({
        modeId,
        level,
        result,
        score,
        stars,
        durationSec,
      });
    } catch (_err) {
      // Never block gameplay on history write
    }
  }
}

export const gameManager = new GameManager();
