import {
  ACHIEVEMENTS_LIST,
  APP_VERSION,
  COIN_OFFERS,
  COIN_PRICES,
  DAILY_MISSIONS,
  DAILY_STREAK_REWARDS,
  GAME_CATEGORIES,
  GAME_MODES,
  GAME_NAME,
  GAME_TUTORIALS,
  getMaxLevelForMode,
  getModeById,
  getSkinById,
  getSkinPrice,
  getTimeRushDuration,
  ITEM_COLORS,
  LEADERBOARD_RIVALS,
  MILESTONE_QUESTS,
  PLAYER_AVATARS,
  PRIVACY_URL,
  PROFILE_FRAMES,
  SEASON_PASS_TIERS,
  SHOP_BOOSTERS,
  SHOP_CHESTS,
  SHOP_UPGRADES,
  SPIN_WHEEL_SLICES,
  SUPPORTED_LANGUAGES,
  TRAIL_EFFECTS,
  TROPHY_ROAD_MILESTONES,
  WORLD_ARTIFACTS,
  getArtifactsForMode,
} from '../config.js';
import { audio } from './audio.js';
import { adsBridge } from './bridge.js';
import { clearMemoryCovers } from './artwork.js';
import { dbCache } from './dbCache.js';
import { gameManager } from './gameManager.js';
import { ICONS, renderArtifactSvg } from './icons.js';
import { CANDY_PALETTE, getBlockColorObj, GameRenderer, renderMiniPreview } from './renderer.js';
import { escapeHtml, isLowEndDevice } from './shared/ui.js';
import { storage } from './storage.js';
import { renderHomeDashboard } from './views/homeView.js';
import { renderGameDetails, renderGamesLibrary } from './views/gamesView.js';
import { renderMeDashboard } from './views/meView.js';
import {
  ensureSeededNotifications,
  getUnreadNotificationCount,
  installFirebaseNotificationHook,
  pushNotificationRecord,
  renderNotificationsPage,
  syncNativeNotifications,
} from './views/notificationsView.js';
import { renderSoundSettings } from './views/soundSettingsView.js';

// Lazy-bound game engine exports (NONE of the 11 engine modules are loaded at startup!)
let findArrowHint, generateArrowLevel, reviveArrowPlayer, stepArrowAnimations, tapArrowCell, undoArrowMove;
let blastBlockArea, BLOCK_CALLOUTS, BLOCK_GRID, canPlacePiece, dealBlockTray, findBestBlockHint, generateBlockLevel, hasAnyPiecePlacement, placePieceAndClear;
let applyCandyClearAndGravity, CANDY_CALLOUTS, CANDY_SIZE, countRemainingJelly, findCandyHint, generateCandyLevel, resolveCandyStep, resolveSpecialComboSwap, shuffleCandyBoard;
let generateFlowLevel, getFlowStats, isFlowPairConnected;
let chooseBestBotMove, countFinishedTokens, createLudoPlayers, findOpponentsAtGlobalIndex, getGlobalTrackIndex, getLegalTokenMoves, getMoveHopSteps, getNextActivePlayerIndex, getTokenBoardGridCoord, hasPlayerWon, LUDO_COLORS, LUDO_PRESETS, SAFE_TRACK_INDICES;
let findBest2048Hint, generate2048Level, get2048Style, getMaxTile2048, GRID_2048, has2048Moves, shuffle2048Board, slideBoard2048, spawn2048Tile;
let applyBoxDrain, canTapScrew, generateScrewLevel, hasAnyScrewMove, isPlateAttached, isScrewBoardWon, SCREW_BUFFER_BASE, solveScrewPuzzle;
let canMove, generateLevel, getMoveCountForMode, hasAnyValidMove, isBoardSolved, isTubeComplete, solvePuzzle;
let generateAgarioLevel, getAgarioStats, massToRadius, reviveAgarioPlayer, setAgarioBoost, stepAgarioSimulation;
let computeEnemyAiMove, findBestPlayerAttackHint, generateStateWarLevel, getStateWarStats, STATE_FACTIONS;
let applyGunWeaponProfile, generateGunLevel, reviveGunPlayer, stepGunSimulation, triggerGunAirStrike;
let applyBarahMove, applyTeenMove, barahCanEndChain, barahEndChainTurn, barahLegalMoves, barahLegalMovesForPiece, chooseBarahBotMove, chooseTeenBotMove, createBarahInitialState, createTeenInitialState, findBarahHint, findTeenHint, getTaniDifficultyForLevel, teenLegalMoves, teenLegalMovesForPiece;

function bindEngineExports(group, mod) {
  if (!mod) return;
  switch (group) {
    case 'solver':
      ({ canMove, generateLevel, getMoveCountForMode, hasAnyValidMove, isBoardSolved, isTubeComplete, solvePuzzle } = mod);
      break;
    case 'screw':
      ({ applyBoxDrain, canTapScrew, generateScrewLevel, hasAnyScrewMove, isPlateAttached, isScrewBoardWon, SCREW_BUFFER_BASE, solveScrewPuzzle } = mod);
      break;
    case 'candy':
      ({ applyCandyClearAndGravity, CANDY_CALLOUTS, CANDY_SIZE, countRemainingJelly, findCandyHint, generateCandyLevel, resolveCandyStep, resolveSpecialComboSwap, shuffleCandyBoard } = mod);
      break;
    case 'blocks':
      ({ blastBlockArea, BLOCK_CALLOUTS, BLOCK_GRID, canPlacePiece, dealBlockTray, findBestBlockHint, generateBlockLevel, hasAnyPiecePlacement, placePieceAndClear } = mod);
      break;
    case 'flow':
      ({ generateFlowLevel, getFlowStats, isFlowPairConnected } = mod);
      break;
    case 'ludo':
      ({ chooseBestBotMove, countFinishedTokens, createLudoPlayers, findOpponentsAtGlobalIndex, getGlobalTrackIndex, getLegalTokenMoves, getMoveHopSteps, getNextActivePlayerIndex, getTokenBoardGridCoord, hasPlayerWon, LUDO_COLORS, LUDO_PRESETS, SAFE_TRACK_INDICES } = mod);
      break;
    case 'cube2048':
      ({ findBest2048Hint, generate2048Level, get2048Style, getMaxTile2048, GRID_2048, has2048Moves, shuffle2048Board, slideBoard2048, spawn2048Tile } = mod);
      break;
    case 'statewar':
      ({ computeEnemyAiMove, findBestPlayerAttackHint, generateStateWarLevel, getStateWarStats, STATE_FACTIONS } = mod);
      break;
    case 'agario':
      ({ generateAgarioLevel, getAgarioStats, massToRadius, reviveAgarioPlayer, setAgarioBoost, stepAgarioSimulation } = mod);
      break;
    case 'gunblaster':
      ({ applyGunWeaponProfile, generateGunLevel, reviveGunPlayer, stepGunSimulation, triggerGunAirStrike } = mod);
      break;
    case 'arrows':
      ({ findArrowHint, generateArrowLevel, reviveArrowPlayer, stepArrowAnimations, tapArrowCell, undoArrowMove } = mod);
      break;
    case 'tani':
      ({ applyBarahMove, applyTeenMove, barahCanEndChain, barahEndChainTurn, barahLegalMoves, barahLegalMovesForPiece, chooseBarahBotMove, chooseTeenBotMove, createBarahInitialState, createTeenInitialState, findBarahHint, findTeenHint, getTaniDifficultyForLevel, teenLegalMoves, teenLegalMovesForPiece } = mod);
      break;
    default:
      break;
  }
}

const $ = (id) => document.getElementById(id);

class ConfettiSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pieces = [];
    this.active = false;
  }

  start() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.canvas.style.display = 'block';
    this.active = true;

    const colors = ['#FF3B5C', '#FFC83D', '#2EE59D', '#22D3EE', '#A855F7', '#F472B6'];
    this.pieces = Array.from({ length: 80 }, () => ({
      x: w * 0.5 + (Math.random() - 0.5) * 100,
      y: h * 0.35 + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 420,
      vy: -180 - Math.random() * 340,
      w: 7 + Math.random() * 6,
      h: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 0,
    }));
  }

  stop() {
    this.active = false;
    this.pieces = [];
    this.canvas.style.display = 'none';
  }

  updateAndDraw(dt) {
    if (!this.active) return;
    const ctx = this.ctx;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    let alive = 0;
    for (const p of this.pieces) {
      p.life += dt;
      p.vy += 680 * dt;
      p.vx *= 0.99;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;

      if (p.y < h + 40) {
        alive++;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
    }
    if (alive === 0) {
      this.stop();
    }
  }
}

class ColorSortManiaApp {
  constructor() {
    this.currentScreen = 'splash';
    this.activeModeId = storage.data.lastMode || GAME_MODES[0].id;
    this.activeChapterStart = 1;
    this.skinsReturnTo = 'levels';
    this.gamesSearchQuery = '';
    this.gamesCategory = 'All Games';
    this.rewardsHubTab = 'daily';
    this.leaderboardTab = 'global';
    this.privacyReturnTo = 'settings';
    this.detailsModeId = storage.data.lastMode || GAME_MODES[0].id;
    this.detailsReturnTo = 'games';
    this.lastLoadRetryFn = null;
    this.snakeDashTimer = 0;
    this.modalOpen = null;
    this.paused = false;
    this.ludoFastBots = false;
    this.toastTimer = null;
    this.previewCanvases = [];

    this.canvas = $('game-canvas');
    this.renderer = new GameRenderer(this.canvas);
    this.confetti = new ConfettiSystem($('confetti-canvas'));

    this.gameState = null;
    this.lastTimeMs = performance.now();
    this.totalTimeSec = 0;
    this.previewAccum = 0.05;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.spinRafId = 0;
    this.spinAnimating = false;

    if (typeof localStorage !== 'undefined' && !localStorage.getItem('gm_perf_checked_v1')) {
      try {
        localStorage.setItem('gm_perf_checked_v1', '1');
        if (isLowEndDevice()) {
          storage.updateSetting('performanceMode', true);
        }
      } catch (_) {}
    }

    this.notificationsReturnTo = 'home';
    this.unreadNotifCount = 0;
    this.loaderTipTimer = 0;
    this.loaderTipIdx = 0;

    this.applyRuntimePreferences();
    this.initStaticIcons();
    this.bindEvents();
    this.syncCoinsUI();
    this.renderHome();

    installFirebaseNotificationHook((unread) => {
      this.syncUnreadNotificationsBadge(unread);
    });
    syncNativeNotifications()
      .then(() => ensureSeededNotifications())
      .then((list) => {
        const unread = list.filter((n) => !n.read).length;
        this.syncUnreadNotificationsBadge(unread);
      })
      .catch(() => {});

    // Start 60fps loop
    requestAnimationFrame((ts) => this.loop(ts));

    // Splash transition (1.2s)
    window.setTimeout(() => {
      if (this.currentScreen === 'splash') {
        this.navigateTo('home');
      }
    }, 1200);
  }

  applyRuntimePreferences() {
    const s = storage.data.settings || {};
    const perfOn = Boolean(s.performanceMode);
    document.body.classList.toggle('reduced-motion', Boolean(s.reducedMotion) || perfOn);
    document.body.classList.toggle('performance-mode', perfOn);
    document.body.classList.remove('theme-cyber', 'theme-midnight', 'theme-pulse');
    const theme = s.theme === 'midnight' || s.theme === 'pulse' ? s.theme : 'cyber';
    document.body.classList.add(`theme-${theme}`);
    if (this.renderer) {
      this.renderer.performanceMode = perfOn;
      this.renderer.reducedMotion = Boolean(s.reducedMotion) || perfOn;
      this.renderer.graphicsQuality = perfOn ? 'balanced' : s.graphicsQuality === 'balanced' ? 'balanced' : 'high';
      this.renderer.trailId = storage.data.trailId || 'trail_standard';
      this.renderer.resize();
    }
  }

  getAvatarSvg(emblem) {
    if (emblem === 'crown') return ICONS.crown;
    if (emblem === 'bolt') return ICONS.bolt;
    if (emblem === 'crosshair') return ICONS.crosshair;
    if (emblem === 'arrow') return ICONS.arrowRight;
    if (emblem === 'star') return ICONS.star;
    return ICONS.user;
  }

  syncProfilePill() {
    const prof = storage.getPlayerProfile();
    const initialEl = $('home-avatar-initial');
    if (initialEl) {
      initialEl.textContent = (prof.name || 'G').charAt(0).toUpperCase();
    }
    const avatarImg = $('home-avatar-img');
    if (avatarImg && prof.frame?.accent) {
      avatarImg.style.boxShadow = `0 0 0 2px ${prof.frame.accent}`;
    }
  }

  initStaticIcons() {
    const setHtml = (id, html) => {
      const el = $(id);
      if (el) el.innerHTML = html;
    };
    setHtml('btn-notifications', `<span class="icon">${ICONS.bell}</span><span class="gm-notif-dot" id="notif-dot" style="display:none;"></span>`);
    setHtml('btn-home-settings', `<span class="icon">${ICONS.gear}</span>`);
    setHtml('btn-games-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('btn-me-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('btn-me-settings', `<span class="icon">${ICONS.gear}</span>`);
    setHtml('btn-details-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('btn-rewards-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('btn-lb-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('btn-notif-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('btn-sound-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('levels-coin-icon', ICONS.coin);
    setHtml('skins-coin-icon', ICONS.coin);
    setHtml('game-coin-icon', ICONS.coin);
    setHtml('games-coin-icon', ICONS.coin);
    setHtml('rewards-coin-icon', ICONS.coin);
    setHtml('lb-coin-icon', ICONS.coin);
    setHtml('me-coin-icon', ICONS.coin);
    setHtml('games-search-icon', ICONS.search);
    setHtml('btn-games-search-clear', `<span class="icon">${ICONS.close}</span>`);

    this.syncProfilePill();

    const navConfig = {
      home: { icon: ICONS.home, label: 'Home' },
      games: { icon: ICONS.gamepad, label: 'Games' },
      rewards: { icon: ICONS.gift, label: 'Rewards' },
      leaderboard: { icon: ICONS.trophy, label: 'Rankings' },
      me: { icon: ICONS.user, label: 'Me' },
    };
    document.querySelectorAll('#bottom-nav [data-nav]').forEach((btn) => {
      const key = btn.getAttribute('data-nav');
      const cfg = navConfig[key];
      if (!cfg) return;
      const dotHtml = key === 'rewards' ? '<span class="gm-nav-dot" id="nav-rewards-dot" style="display:none;"></span>' : '';
      btn.innerHTML = `<span class="icon">${cfg.icon}</span><span>${cfg.label}</span>${dotHtml}`;
    });

    setHtml('btn-levels-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('btn-skins-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('btn-game-back', `<span class="icon">${ICONS.back}</span>`);
    setHtml('btn-game-pause', `<span class="icon">${ICONS.pause}</span>`);
    setHtml('btn-open-skins', `<span class="icon">${ICONS.palette}</span><span>Skins</span>`);
    setHtml('btn-game-shop', `<span class="icon">${ICONS.shop}</span><span>Shop</span>`);
  }

  bindEvents() {
    // Unlock audio on first user interaction
    const unlockOnce = () => {
      audio.unlock();
      audio.playIntro();
      window.removeEventListener('pointerdown', unlockOnce, true);
    };
    window.addEventListener('pointerdown', unlockOnce, true);

    $('btn-sound-back')?.addEventListener('click', () => {
      audio.playTap();
      this.navigateTo(this.soundReturnTo || 'me');
    });
    $('btn-sound-reset-top')?.addEventListener('click', () => {
      storage.resetSoundSettings();
      audio.unlock();
      audio.setMusicMode('arcade');
      audio.syncMusic();
      audio.playDailyReward();
      this.showToast('Sound settings restored to defaults');
      this.renderSoundSettingsScreen();
    });

    $('btn-notifications')?.addEventListener('click', () => {
      audio.playTap();
      if (this.currentScreen !== 'notifications') {
        this.notificationsReturnTo = this.currentScreen || 'home';
      }
      this.navigateTo('notifications');
    });
    $('btn-notif-back')?.addEventListener('click', () => {
      audio.playTap();
      this.navigateTo(this.notificationsReturnTo || 'home');
    });
    $('btn-notif-clear-all')?.addEventListener('click', () => {
      audio.playTap();
      this.openClearNotificationsConfirmModal();
    });
    $('btn-details-back')?.addEventListener('click', () => {
      audio.playTap();
      this.navigateTo(this.detailsReturnTo || 'games');
    });
    $('btn-rewards-back')?.addEventListener('click', () => {
      audio.playTap();
      this.navigateTo('home');
    });
    $('btn-lb-back')?.addEventListener('click', () => {
      audio.playTap();
      this.navigateTo('home');
    });
    $('gm-loader-cancel')?.addEventListener('click', () => {
      audio.playTap();
      this.hideGameLoader();
    });
    $('gm-loader-retry')?.addEventListener('click', () => {
      audio.playTap();
      if (typeof this.lastLoadRetryFn === 'function') this.lastLoadRetryFn();
    });

    $('btn-games-back')?.addEventListener('click', () => {
      audio.playTap();
      this.navigateTo('home');
    });
    $('btn-me-back')?.addEventListener('click', () => {
      audio.playTap();
      this.navigateTo('home');
    });
    $('btn-me-settings')?.addEventListener('click', () => {
      audio.playTap();
      this.openSettingsModal();
    });
    $('btn-home-settings')?.addEventListener('click', () => {
      audio.playTap();
      this.openSettingsModal();
    });
    $('btn-open-profile')?.addEventListener('click', () => {
      audio.playTap();
      this.navigateTo('me');
    });

    ['btn-home-coins-pill', 'btn-games-coins-pill', 'btn-rewards-coins-pill', 'btn-lb-coins-pill', 'btn-me-coins-pill'].forEach((id) => {
      $(id)?.addEventListener('click', () => {
        audio.playTap();
        this.openShopModal('offers');
      });
    });

    document.querySelectorAll('#bottom-nav [data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playTap();
        const target = btn.getAttribute('data-nav');
        if (target) this.navigateTo(target);
      });
    });

    const searchInput = $('games-search-input');
    const searchClear = $('btn-games-search-clear');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        this.gamesSearchQuery = searchInput.value || '';
        if (searchClear) searchClear.style.display = this.gamesSearchQuery.trim() ? 'inline-flex' : 'none';
        this.renderGamesPage();
      });
    }
    if (searchClear && searchInput) {
      searchClear.addEventListener('click', () => {
        audio.playTap();
        searchInput.value = '';
        this.gamesSearchQuery = '';
        searchClear.style.display = 'none';
        this.renderGamesPage();
      });
    }

    $('btn-levels-back').addEventListener('click', () => {
      audio.playTap();
      this.navigateTo('home');
    });

    $('btn-open-skins').addEventListener('click', () => {
      audio.playTap();
      this.skinsReturnTo = 'levels';
      this.renderSkinPicker(this.activeModeId);
      this.navigateTo('skins');
    });

    const gameShopBtn = $('btn-game-shop');
    if (gameShopBtn) {
      gameShopBtn.addEventListener('click', () => {
        audio.playTap();
        if (this.gameState && this.gameState.modeId !== 'gunblaster') {
          this.openModeUpgradeModal(this.gameState.modeId, 'upgrades');
          return;
        }
        this.skinsReturnTo = 'game';
        this.renderSkinPicker(this.activeModeId);
        this.navigateTo('skins');
      });
    }

    $('btn-skins-back').addEventListener('click', () => {
      audio.playTap();
      if (this.skinsReturnTo === 'game' && this.gameState && this.gameState.modeId === this.activeModeId) {
        this.applySkinToActiveGame();
        this.navigateTo('game');
        return;
      }
      if (this.activeModeId === 'ludo') {
        this.renderHome();
        this.navigateTo('home');
        this.openLudoSetupModal();
        return;
      }
      this.renderLevelMap(this.activeModeId);
      this.navigateTo('levels');
    });

    $('btn-game-back').addEventListener('click', () => {
      audio.playTap();
      if (this.gameState?.modeId === 'gunblaster') this.gameState.firing = false;
      if (this.activeModeId === 'ludo') {
        this.renderHome();
        this.navigateTo('home');
        return;
      }
      this.renderLevelMap(this.activeModeId);
      this.navigateTo('levels');
    });

    const pauseBtn = $('btn-game-pause');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        audio.playTap();
        this.openPauseModal();
      });
    }

    $('btn-skip-level').addEventListener('click', () => {
      audio.playTap();
      this.handleSkipLevel();
    });

    $('btn-undo').addEventListener('click', () => this.handleUndo());
    $('btn-candy-hammer').addEventListener('click', () => this.handleCandyHammer());
    $('btn-ludo-setup').addEventListener('click', () => {
      audio.playTap();
      if (this.gameState?.modeId === 'barahtani' || this.gameState?.modeId === 'teentani') {
        this.openTaniSetupModal();
      } else {
        this.openLudoSetupModal();
      }
    });
    $('btn-ludo-roll').addEventListener('click', () => this.rollLudoDice(true));

    const boostBtn = $('btn-agario-split');
    if (boostBtn) {
      boostBtn.classList.add('agario-boost-btn');
      boostBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.setSnakeBoost(true);
      });
      const releaseBoost = () => this.setSnakeBoost(false);
      boostBtn.addEventListener('pointerup', releaseBoost);
      boostBtn.addEventListener('pointercancel', releaseBoost);
      boostBtn.addEventListener('pointerleave', releaseBoost);
    }
    $('btn-restart').addEventListener('click', () => {
      audio.playTap();
      if (this.gameState) {
        this.startLevel(this.activeModeId, this.gameState.level, Boolean(this.gameState.isDailyChallenge));
      }
    });
    $('btn-hint').addEventListener('click', () => this.handleHint());
    $('btn-reveal-all').addEventListener('click', () => this.handleRevealAll());
    $('btn-extra-tube').addEventListener('click', () => this.handleExtraTube());

    this.candyDragStart = null;
    this.swipe2048Start = null;
    this.swPointer = null;
    this.canvas.addEventListener('pointerdown', (e) => this.handleBoardTap(e));
    this.canvas.addEventListener('pointermove', (e) => this.handleBoardMove(e));
    window.addEventListener('pointerup', (e) => this.handleBoardPointerUp(e));
    window.addEventListener('pointercancel', (e) => this.handleBoardPointerUp(e));
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.currentScreen !== 'game' || this.modalOpen || !this.gameState) return;
        if (this.gameState.modeId !== 'statewar') return;
        e.preventDefault();
        this.adjustStateWarZoom(e.deltaY < 0 ? 0.15 : -0.15);
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      if (this.currentScreen !== 'game' || this.modalOpen || !this.gameState) return;
      if (this.gameState.modeId === 'agario') {
        if (e.code === 'Space' || e.key === 'Shift') {
          e.preventDefault();
          if (!e.repeat) this.setSnakeBoost(true);
        }
        return;
      }
      if (this.gameState.modeId !== 'cube2048') return;
      const keyMap = {
        ArrowLeft: 'left',
        a: 'left',
        A: 'left',
        ArrowRight: 'right',
        d: 'right',
        D: 'right',
        ArrowUp: 'up',
        w: 'up',
        W: 'up',
        ArrowDown: 'down',
        s: 'down',
        S: 'down',
      };
      const dir = keyMap[e.key];
      if (dir) {
        e.preventDefault();
        this.execute2048Move(dir);
      }
    });

    window.addEventListener('keyup', (e) => {
      if (this.gameState && this.gameState.modeId === 'agario') {
        if (e.code === 'Space' || e.key === 'Shift') {
          this.setSnakeBoost(false);
        }
      }
    });

    window.addEventListener('resize', () => {
      this.renderer.resize();
    });

    window.addEventListener('gamebridge:banner', () => {
      if (this.currentScreen === 'game' && this.renderer) {
        window.requestAnimationFrame(() => this.renderer.resize());
      }
    });

    // Android back button event from wrapper
    window.addEventListener('gamebridge:back', () => {
      this.handleBackEvent();
    });

    // Pause / Resume lifecycle
    window.addEventListener('gamebridge:pause', () => this.setPaused(true));
    window.addEventListener('gamebridge:resume', () => {
      this.setPaused(false);
      syncNativeNotifications()
        .then((added) => {
          if (added > 0) {
            return ensureSeededNotifications().then((list) => {
              this.syncUnreadNotificationsBadge(list.filter((n) => !n.read).length);
              if (this.currentScreen === 'notifications') this.renderNotificationsScreen();
            });
          }
          return null;
        })
        .catch(() => {});
    });
    window.addEventListener('gamebridge:notifprefs', () => {
      if (this.currentScreen === 'notifications') {
        this.renderNotificationsScreen();
      }
    });
    window.addEventListener('gamebridge:openTarget', (ev) => {
      const detail = ev?.detail || {};
      const screen = String(detail.screen || '').trim();
      const modeId = String(detail.modeId || '').trim();
      if (screen === 'game-details' && modeId) {
        this.detailsModeId = modeId;
        this.detailsReturnTo = 'games';
        this.navigateTo('game-details');
      } else if (screen) {
        this.navigateTo(screen);
      }
    });
    document.addEventListener('visibilitychange', () => {
      this.setPaused(document.hidden);
    });
  }

  setPaused(paused) {
    this.paused = paused;
    if (paused && this.gameState?.modeId === 'gunblaster') {
      this.gameState.firing = false;
    }
    audio.setPaused(paused);
    if (!paused) {
      this.lastTimeMs = performance.now();
    }
  }

  handleBackEvent() {
    if (this.modalOpen) {
      this.closeModal();
      return;
    }
    if (this.currentScreen === 'game') {
      if (this.gameState?.modeId === 'gunblaster') this.gameState.firing = false;
      if (this.activeModeId === 'ludo') {
        this.renderHome();
        this.navigateTo('home');
        return;
      }
      this.renderLevelMap(this.activeModeId);
      this.navigateTo('levels');
      return;
    }
    if (this.currentScreen === 'skins') {
      if (this.skinsReturnTo === 'game' && this.gameState && this.gameState.modeId === this.activeModeId) {
        this.applySkinToActiveGame();
        this.navigateTo('game');
        return;
      }
      if (this.activeModeId === 'ludo') {
        this.renderHome();
        this.navigateTo('home');
        return;
      }
      this.renderLevelMap(this.activeModeId);
      this.navigateTo('levels');
      return;
    }
    if (this.currentScreen === 'levels') {
      this.renderHome();
      this.navigateTo('home');
      return;
    }
    if (this.currentScreen === 'notifications') {
      this.navigateTo(this.notificationsReturnTo || 'home');
      return;
    }
    if (this.currentScreen === 'sound-settings') {
      this.navigateTo(this.soundReturnTo || 'me');
      return;
    }
    if (this.currentScreen === 'game-details') {
      this.navigateTo(this.detailsReturnTo || 'games');
      return;
    }
    if (['games', 'rewards', 'leaderboard', 'me'].includes(this.currentScreen)) {
      this.navigateTo('home');
      return;
    }
    if (this.currentScreen === 'home') {
      this.openExitModal();
    }
  }

  navigateTo(screenName) {
    if (screenName !== 'game') {
      if (this.gameState?.modeId === 'gunblaster') this.gameState.firing = false;
      if (this.currentScreen === 'game') {
        gameManager.closeActiveGame(Boolean(storage.data.settings.performanceMode));
        this.renderer.clearEffects();
      }
    }
    this.currentScreen = screenName;
    const map = {
      splash: $('screen-splash'),
      home: $('screen-home'),
      games: $('screen-games'),
      'game-details': $('screen-game-details'),
      rewards: $('screen-rewards'),
      leaderboard: $('screen-leaderboard'),
      me: $('screen-me'),
      notifications: $('screen-notifications'),
      'sound-settings': $('screen-sound-settings'),
      levels: $('screen-levels'),
      skins: $('screen-skins'),
      game: $('screen-game'),
    };
    for (const [key, el] of Object.entries(map)) {
      if (!el) continue;
      if (key === screenName) el.classList.add('active');
      else el.classList.remove('active');
    }

    const bottomNav = $('bottom-nav');
    const hubTabs = ['home', 'games', 'game-details', 'rewards', 'leaderboard', 'me'];
    if (bottomNav) {
      bottomNav.classList.toggle('hidden', !hubTabs.includes(screenName));
      const activeNavKey =
        screenName === 'home' ? 'home'
        : screenName === 'games' || screenName === 'game-details' ? 'games'
        : screenName === 'rewards' ? 'rewards'
        : screenName === 'leaderboard' ? 'leaderboard'
        : screenName === 'me' ? 'me'
        : '';
      bottomNav.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-nav') === activeNavKey);
      });
    }

    // Show Unity Banner ONLY in the clean empty top slot during gameplay (no banner on Home!)
    const bannerMode = screenName === 'game' ? 'game_top' : 'hidden';
    adsBridge.setBannerPlacement(bannerMode);

    if (screenName !== 'splash') {
      if (screenName === 'game') audio.playGameLaunch();
      else audio.playTransition();
    }

    if (screenName === 'home') {
      this.renderHome();
    } else if (screenName === 'games') {
      this.renderGamesPage();
    } else if (screenName === 'game-details') {
      this.renderGameDetailsPage(this.detailsModeId);
    } else if (screenName === 'rewards') {
      this.renderRewardsPage();
    } else if (screenName === 'leaderboard') {
      this.renderLeaderboardPage();
    } else if (screenName === 'me') {
      this.renderMePage();
    } else if (screenName === 'notifications') {
      this.renderNotificationsScreen();
    } else if (screenName === 'sound-settings') {
      this.renderSoundSettingsScreen();
    } else if (screenName === 'skins') {
      this.previewAccum = 0.05;
    } else if (screenName === 'game') {
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      this.renderer.resize();
    }

    const fpsBadge = $('fps-badge');
    if (fpsBadge) {
      fpsBadge.style.display =
        screenName === 'game' && storage.data.settings.showFps !== false ? 'block' : 'none';
    }
    if (screenName === 'game' && this.gameState?.modeId) {
      if (this.gameState.modeId === 'gunblaster' && this.gameState.wave === 3) {
        audio.setMusicMode(this.gameState.config?.isMegaBossLevel ? 'megaboss' : 'beatmonsters');
      } else {
        audio.setMusicMode(this.gameState.modeId);
      }
    } else if (screenName !== 'sound-settings') {
      audio.setMusicMode('arcade');
    }
  }

  renderSoundSettingsScreen() {
    renderSoundSettings($('gm-sound-settings-body'), {
      storage,
      audio,
      onToast: (msg) => this.showToast(msg),
    });
  }

  refreshActiveHubPage() {
    if (this.currentScreen === 'home') this.renderHome();
    else if (this.currentScreen === 'games') this.renderGamesPage();
    else if (this.currentScreen === 'rewards') this.renderRewardsPage();
    else if (this.currentScreen === 'leaderboard') this.renderLeaderboardPage();
    else if (this.currentScreen === 'me') this.renderMePage();
  }

  syncCoinsUI() {
    const coins = String(storage.data.coins);
    ['home-coins', 'levels-coins', 'skins-coins', 'game-coins', 'games-coins', 'rewards-coins', 'lb-coins', 'me-coins'].forEach((id) => {
      const el = $(id);
      if (el) el.textContent = coins;
    });

    const canDaily = storage.canClaimDaily();
    const canSpin = storage.canFreeSpin();
    const readyCount = storage.getClaimableQuestCount();
    const claimableTrophies = storage.getClaimableTrophyCount();
    const anyReady =
      canDaily ||
      canSpin ||
      storage.canClaimFreeCoinDrop() ||
      readyCount > 0 ||
      claimableTrophies > 0;

    this.syncUnreadNotificationsBadge(this.unreadNotifCount);
    const navRwDot = $('nav-rewards-dot');
    if (navRwDot) navRwDot.style.display = anyReady ? 'block' : 'none';
    const homeCoinsVal = $('gm-home-coins-val');
    if (homeCoinsVal) homeCoinsVal.textContent = coins;
  }

  syncUnreadNotificationsBadge(unreadCount = null) {
    if (typeof unreadCount === 'number' && Number.isFinite(unreadCount)) {
      this.unreadNotifCount = Math.max(0, Math.floor(unreadCount));
    }
    const notifDot = $('notif-dot');
    if (!notifDot) return;
    if (this.unreadNotifCount > 0) {
      notifDot.style.display = 'inline-flex';
      notifDot.classList.add('has-count');
      notifDot.textContent = this.unreadNotifCount > 99 ? '99+' : String(this.unreadNotifCount);
    } else {
      notifDot.style.display = 'none';
      notifDot.classList.remove('has-count');
      notifDot.textContent = '';
    }
  }

  renderNotificationsScreen() {
    const container = $('gm-notifications-body');
    if (!container) return;
    renderNotificationsPage(container, {
      actions: {
        onTap: () => audio.playTap(),
        toast: (msg) => this.showToast(msg),
        syncUnreadBadge: (count) => this.syncUnreadNotificationsBadge(count),
        openDetails: (modeId) => {
          this.detailsModeId = modeId;
          this.detailsReturnTo = 'games';
          this.navigateTo('game-details');
        },
        openScreen: (screen) => {
          if (screen && screen !== 'notifications') {
            this.navigateTo(screen);
          }
        },
      },
    }).catch(() => {});
  }

  openClearNotificationsConfirmModal() {
    this.openModal(
      'clear-notifications-confirm',
      `
      <button id="btn-clrn-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Clear All Notifications?</h2>
      <p class="modal-sub">This will permanently remove your saved notification history from this device.</p>
      <div style="display:flex;gap:10px;width:100%;margin-top:8px;">
        <button id="btn-clrn-cancel" type="button" class="btn-secondary" style="flex:1;">Cancel</button>
        <button id="btn-clrn-yes" type="button" class="btn-primary" style="flex:1;background:linear-gradient(135deg,#FF4D6D,#C81D4E);">Clear All</button>
      </div>
      `
    );
    $('btn-clrn-close')?.addEventListener('click', () => this.closeModal());
    $('btn-clrn-cancel')?.addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
    });
    $('btn-clrn-yes')?.addEventListener('click', async () => {
      audio.playTap();
      await dbCache.clearNotifications();
      this.syncUnreadNotificationsBadge(0);
      this.closeModal();
      this.renderNotificationsScreen();
      this.showToast('All notifications cleared');
    });
  }

  showCoinCongrats({ amount = 0, title = 'Congratulations!', subtitle = 'Coins added to your wallet!', badge = 'REWARD CLAIMED', unit = 'Coins' } = {}) {
    const existing = document.getElementById('gm-congrats-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'gm-congrats-overlay';
    overlay.className = 'gm-congrats-overlay';
    const sparks = [
      'top:8px;left:6px;animation-delay:0s;',
      'top:10px;right:8px;animation-delay:0.35s;background:#31F0FF;box-shadow:0 0 10px #31F0FF;',
      'bottom:12px;left:4px;animation-delay:0.7s;background:#C084FC;box-shadow:0 0 10px #C084FC;',
      'bottom:10px;right:6px;animation-delay:1.0s;',
      'top:42%;left:-8px;width:7px;height:7px;animation-delay:0.2s;',
      'top:44%;right:-8px;width:7px;height:7px;animation-delay:0.55s;background:#31F0FF;',
    ];
    overlay.innerHTML = `
      <div class="gm-congrats-card" role="dialog" aria-live="polite">
        <div class="gm-congrats-rays" aria-hidden="true"></div>
        <div class="gm-congrats-badge">${escapeHtml(badge)}</div>
        <div class="gm-congrats-coin-wrap">
          ${sparks.map((st) => `<span class="gm-congrats-spark" style="${st}"></span>`).join('')}
          <div class="gm-congrats-coin"><span class="icon">${ICONS.coin}</span></div>
        </div>
        <h2 class="gm-congrats-title">${escapeHtml(title)}</h2>
        ${
          amount > 0
            ? `<div class="gm-congrats-amount" id="gm-congrats-num">+0 ${escapeHtml(unit)}</div>`
            : `<div class="gm-congrats-amount" style="font-size:24px;">UNLOCKED!</div>`
        }
        <p class="gm-congrats-sub">${escapeHtml(subtitle)}</p>
        <button type="button" class="gm-congrats-btn" id="gm-congrats-ok">Awesome!</button>
      </div>
    `;
    document.body.appendChild(overlay);
    this.confetti?.start();

    // Animated number count-up
    if (amount > 0) {
      const numEl = overlay.querySelector('#gm-congrats-num');
      const startTs = performance.now();
      const dur = 580;
      const tick = (now) => {
        if (!document.body.contains(overlay)) return;
        const t = Math.min(1, (now - startTs) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = Math.round(amount * eased);
        if (numEl) numEl.textContent = `+${val} ${unit}`;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    const close = () => {
      audio.playTap();
      overlay.remove();
    };
    overlay.querySelector('#gm-congrats-ok')?.addEventListener('click', close);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
  }

  showToast(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('show');
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      el.classList.remove('show');
    }, 2400);
  }

  // -------------------------
  // LAZY LOADER OVERLAY & NOTIFICATIONS
  // -------------------------
  showGameLoader(gameName, pct = 15, status = 'Loading module...', isError = false, retryFn = null) {
    const overlay = $('gm-loader-overlay');
    const titleEl = $('gm-loader-title');
    const statusEl = $('gm-loader-status');
    const fillEl = $('gm-loader-fill');
    const trackEl = $('gm-loader-track');
    const actionsEl = $('gm-loader-actions');
    const tipEl = $('gm-loader-tip');
    if (!overlay) return;
    overlay.classList.add('active');
    if (titleEl) titleEl.textContent = isError ? `Failed to Load ${gameName}` : `Loading ${gameName}`;
    if (statusEl) {
      statusEl.textContent = status;
      statusEl.style.color = isError ? '#FF8BA0' : '#DCEBFF';
    }
    if (fillEl) fillEl.style.width = `${Math.max(4, Math.min(100, pct))}%`;
    if (trackEl) trackEl.style.display = isError ? 'none' : 'block';
    if (actionsEl) actionsEl.style.display = isError ? 'flex' : 'none';
    this.lastLoadRetryFn = isError ? retryFn : null;

    const tips = [
      'Tip: Collect glowing artifacts in battles for bonus power!',
      'Tip: Unlock rare guns & skins by watching short rewarded ads!',
      'Tip: Capture neutral states fast in State War to build momentum!',
      'Tip: Claim daily streak rewards every day to multiply coins!',
      'Tip: Check the Notifications bell for new games and updates!',
    ];
    if (tipEl && !isError) {
      tipEl.textContent = tips[this.loaderTipIdx % tips.length];
      if (!this.loaderTipTimer) {
        this.loaderTipTimer = window.setInterval(() => {
          this.loaderTipIdx = (this.loaderTipIdx + 1) % tips.length;
          const el = $('gm-loader-tip');
          if (el) el.textContent = tips[this.loaderTipIdx];
        }, 2100);
      }
    }
  }

  hideGameLoader() {
    const overlay = $('gm-loader-overlay');
    if (overlay) overlay.classList.remove('active');
    if (this.loaderTipTimer) {
      window.clearInterval(this.loaderTipTimer);
      this.loaderTipTimer = 0;
    }
    this.lastLoadRetryFn = null;
  }

  openNotificationsModal() {
    const items = [];
    if (storage.canClaimDaily()) {
      items.push({ title: 'Daily Streak Reward Ready', sub: 'Claim your daily login coins and bonus streak.', action: 'rewards', cta: 'Claim' });
    }
    if (storage.canFreeSpin()) {
      items.push({ title: 'Free Lucky Spin Available', sub: 'Spin the cyber wheel for bonus coins or boosters.', action: 'rewards', cta: 'Spin' });
    }
    if (storage.canClaimFreeCoinDrop()) {
      items.push({ title: 'Free Coin Drop Ready', sub: 'Grab your timed coin stash in the Rewards hub.', action: 'rewards', cta: 'Grab' });
    }
    const questsReady = storage.getClaimableQuestCount();
    if (questsReady > 0) {
      items.push({ title: `${questsReady} Mission Reward(s) Ready`, sub: 'Collect XP and coins from completed objectives.', action: 'rewards', cta: 'Open' });
    }
    const trophiesReady = storage.getClaimableTrophyCount();
    if (trophiesReady > 0) {
      items.push({ title: `${trophiesReady} Trophy Milestone(s) Ready`, sub: 'Unlock your Trophy Road prizes now.', action: 'rewards', cta: 'View' });
    }
    const dailyMode = getModeById(storage.getDailyChallengeModeId());
    if (!storage.isDailyChallengeCompleted(dailyMode.id)) {
      items.push({ title: `Daily Challenge: ${dailyMode.name}`, sub: 'Win today for +160 Coins and +90 XP.', action: `daily:${dailyMode.id}`, cta: 'Play' });
    }

    const listHtml =
      items.length === 0
        ? `<div class="gm-empty-card">All caught up! Check back tomorrow for fresh rewards and challenges.</div>`
        : items
            .map(
              (it, idx) => `
          <div class="upgrade-card">
            <div class="upgrade-info">
              <div class="upgrade-name" style="color:#FFFFFF;">${escapeHtml(it.title)}</div>
              <div class="upgrade-desc">${escapeHtml(it.sub)}</div>
            </div>
            <button type="button" class="quest-claim-btn" data-notif-idx="${idx}" style="min-height:48px;padding:6px 14px;">${escapeHtml(it.cta)}</button>
          </div>
        `
            )
            .join('');

    this.openModal(
      'notifications',
      `
      <button id="btn-notif-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Notifications</h2>
      <p class="modal-sub">Live rewards, streaks &amp; daily challenges.</p>
      <div class="shop-scroll"><div class="upgrade-list">${listHtml}</div></div>
      <button id="btn-notif-done" type="button" class="btn-secondary">Close</button>
      `
    );

    $('btn-notif-close')?.addEventListener('click', () => this.closeModal());
    $('btn-notif-done')?.addEventListener('click', () => this.closeModal());
    document.querySelectorAll('[data-notif-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-notif-idx'));
        const item = items[idx];
        this.closeModal();
        if (!item) return;
        if (item.action === 'rewards') {
          this.navigateTo('rewards');
        } else if (item.action.startsWith('daily:')) {
          const mId = item.action.slice(6);
          const lvl = storage.data.unlockedLevel[mId] || 1;
          this.startLevel(mId, lvl, true);
        }
      });
    });
  }

  // -------------------------
  // HOME SCREEN
  // -------------------------
  renderHome() {
    this.syncCoinsUI();
    this.syncProfilePill();
    this.previewCanvases = [];
    const container = $('gm-home-body');
    if (!container) return;

    renderHomeDashboard(container, {
      storage,
      actions: {
        openShop: (tab = 'offers') => {
          audio.playTap();
          this.openShopModal(tab);
        },
        openArtifacts: () => {
          audio.playTap();
          this.openArtifactsModal('all');
        },
        openRoad: () => {
          audio.playTap();
          this.openTrophyRoadModal('road');
        },
        openDaily: () => {
          audio.playTap();
          this.openDailyModal();
        },
        openSpin: () => {
          audio.playTap();
          this.openSpinModal();
        },
        openQuests: () => {
          audio.playTap();
          this.openQuestsModal('daily');
        },
        openLevels: (modeId) => {
          const mode = getModeById(modeId);
          if (mode) this.openModeWorld(mode);
        },
        registerPreviewCanvases: (items) => {
          this.previewCanvases = items;
          for (const item of items) {
            renderMiniPreview(item.canvas, item.modeId, item.skinId, this.totalTimeSec || 0);
          }
        },
        openAchievements: () => {
          audio.playTap();
          this.openAchievementsModal();
        },
        watchRewardedOffer: (offer) => {
          audio.playTap();
          this.launchRewardedOffer(offer);
        },
        openScreen: (screenName) => {
          audio.playTap();
          this.navigateTo(screenName);
        },
        openGamesCategory: (cat) => {
          audio.playTap();
          this.gamesCategory = cat || 'All Games';
          this.navigateTo('games');
        },
        openDetails: (modeId) => {
          audio.playTap();
          this.detailsModeId = modeId;
          this.detailsReturnTo = 'home';
          this.navigateTo('game-details');
        },
        playGame: (modeId, level) => {
          audio.playTap();
          const targetLvl = level || storage.data.currentLevel[modeId] || 1;
          this.startLevel(modeId, targetLvl, false);
        },
        playDailyChallenge: (modeId) => {
          audio.playTap();
          const targetLvl = storage.data.unlockedLevel[modeId] || 1;
          this.startLevel(modeId, targetLvl, true);
        },
      },
    });
  }

  // -------------------------
  // SMART REWARDED AD MANAGER (Skip Flow + Anti-Duplicate)
  // -------------------------
  async launchRewardedOffer(offer) {
    if (!offer || !offer.id) return false;
    const {
      id,
      title = 'Bonus Coins',
      coins = 50,
      xp = 0,
      boosterBonus = false,
      maxDaily = 0,
      cooldownSec = 0,
      onReward = null,
      allowSkipOffer = true,
    } = offer;

    const gate = adsBridge.canOfferRewarded(id, { maxDaily, cooldownSec });
    if (!gate.ok) {
      if (gate.reason === 'daily_limit') {
        this.showToast('Daily rewarded limit reached. Try again tomorrow!');
      } else if (gate.reason === 'cooldown') {
        this.showToast(`Please wait ${gate.secondsLeft}s before the next bonus ad.`);
      } else {
        this.showToast('No Ads Available. Try Again Later.');
      }
      return false;
    }

    const res = await adsBridge.showRewardedDetailed(id);
    if (res.status === 'busy') {
      this.showToast('An ad is already playing.');
      return false;
    }
    if (res.status === 'unavailable' || res.status === 'failed') {
      this.showToast('No Ads Available. Try Again Later.');
      return false;
    }
    if (res.status === 'skipped' || !res.earned) {
      this.showToast('Ad skipped. No reward was granted.');
      if (allowSkipOffer) {
        this.showSkipOfferPopup({
          id: `${id}_retry`,
          title: 'Want Extra Coins?',
          coins: coins > 0 ? coins : 50,
          xp,
          boosterBonus,
          onReward,
        });
      }
      return false;
    }

    // Confirmed completion via Unity Ads SDK callback — enforce anti-duplicate nonce
    if (!adsBridge.recordRewardedClaim(id, res.nonce)) {
      this.showToast('Reward already claimed.');
      return false;
    }

    if (typeof onReward === 'function') {
      onReward();
      this.syncCoinsUI();
      this.refreshActiveHubPage();
      return true;
    }

    if (coins > 0) storage.addCoins(coins);
    if (xp > 0) storage.addXp(xp);
    let extraTxt = '';
    if (boosterBonus) {
      const randomBooster = SHOP_BOOSTERS[Math.floor(Math.random() * SHOP_BOOSTERS.length)];
      if (randomBooster) {
        storage.data.boosters[randomBooster.id] = Math.min(99, (storage.data.boosters[randomBooster.id] || 0) + 1);
        storage.persist();
        extraTxt = ` + ${randomBooster.name}`;
      }
    }
    audio.playJackpot();
    this.syncCoinsUI();
    this.refreshActiveHubPage();
    this.showCoinCongrats({
      amount: coins,
      title: 'Congratulations!',
      subtitle: `${title}${xp > 0 ? ` • +${xp} XP` : ''}${extraTxt}`,
      badge: 'AD REWARD EARNED',
    });
    return true;
  }

  showSkipOfferPopup(offer) {
    const coins = offer.coins || 50;
    this.openModal(
      'skip-ad-offer',
      `
      <button id="btn-skip-offer-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <div class="gm-skip-offer-icon"><span class="icon">${ICONS.coin}</span></div>
      <h2 class="modal-title" style="color:#FFD82E;">Want Extra Coins?</h2>
      <p class="modal-sub">You skipped the previous ad, so no reward was added. Watch an optional rewarded video to earn <strong>+${coins} Coins</strong>!</p>
      <button id="btn-skip-offer-watch" type="button" class="gm-gold-btn lg" style="width:100%;margin-top:10px;">
        <span class="icon">${ICONS.adTv}</span><span>Watch Rewarded Ad &amp; Earn Bonus</span>
      </button>
      <button id="btn-skip-offer-dismiss" type="button" class="btn-secondary" style="width:100%;margin-top:8px;">Not Now</button>
      `
    );
    $('btn-skip-offer-close')?.addEventListener('click', () => this.closeModal());
    $('btn-skip-offer-dismiss')?.addEventListener('click', () => this.closeModal());
    $('btn-skip-offer-watch')?.addEventListener('click', async () => {
      audio.playTap();
      const btn = $('btn-skip-offer-watch');
      if (btn) btn.disabled = true;
      this.closeModal();
      await this.launchRewardedOffer({
        ...offer,
        allowSkipOffer: false,
      });
    });
  }

  openAchievementsModal() {
    const rows = ACHIEVEMENTS_LIST.map((ach) => {
      const prog = Math.min(ach.target, storage.getAchievementProgress(ach));
      const earned = prog >= ach.target;
      const pct = Math.min(100, Math.round((prog / Math.max(1, ach.target)) * 100));
      return `
        <div class="gm-ach-card${earned ? ' earned' : ''}" style="margin-bottom:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;align-items:center;gap:7px;min-width:0;">
              <span class="icon" style="width:17px;height:17px;color:${earned ? '#FFD82E' : '#DCEBFF'};">${earned ? ICONS.medal : ICONS.lock}</span>
              <span style="font-size:13px;font-weight:900;color:#FFFFFF;">${escapeHtml(ach.title)}</span>
            </div>
            <span class="gm-badge-pill${earned ? ' gold' : ''}">${prog}/${ach.target}</span>
          </div>
          <div style="font-size:11px;color:#DCEBFF;margin:3px 0 6px;">${escapeHtml(ach.desc)}</div>
          <div class="gm-mini-progress"><div style="width:${pct}%;"></div></div>
        </div>
      `;
    }).join('');
    this.openModal(
      'achievements',
      `
      <button id="btn-ach-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Achievements</h2>
      <p class="modal-sub">Unlock badges across all ${GAME_MODES.length} games in Game Master.</p>
      <div style="max-height:58vh;overflow-y:auto;padding-right:2px;">${rows}</div>
      <button id="btn-ach-done" type="button" class="btn-secondary" style="width:100%;margin-top:10px;">Close</button>
      `
    );
    $('btn-ach-close')?.addEventListener('click', () => this.closeModal());
    $('btn-ach-done')?.addEventListener('click', () => this.closeModal());
  }

  openAboutModal() {
    this.openModal(
      'about',
      `
      <button id="btn-about-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <div style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;">
        <div class="gm-about-logo" style="width:74px;height:74px;"><img src="img/game-logo.jpg" alt="Game Master" /></div>
        <h2 class="modal-title" style="margin:0;">${escapeHtml(GAME_NAME)}</h2>
        <div class="gm-badge-pill">Version ${escapeHtml(APP_VERSION)}</div>
        <p class="modal-sub">Play, enjoy, and win across ${GAME_MODES.length} bright electric-blue arcade, action, strategy, racing, puzzle, and casual games with real Unity Rewarded Ads.</p>
      </div>
      <button id="btn-about-done" type="button" class="gm-gold-btn lg" style="width:100%;margin-top:12px;">Got It</button>
      `
    );
    $('btn-about-close')?.addEventListener('click', () => this.closeModal());
    $('btn-about-done')?.addEventListener('click', () => this.closeModal());
  }

  openLogoutModal() {
    this.openModal(
      'logout',
      `
      <button id="btn-logout-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Session &amp; Backup</h2>
      <p class="modal-sub">Your progress is stored safely on this device. You can export a backup before clearing your local profile.</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
        <button id="btn-logout-backup" type="button" class="gm-sky-btn" style="width:100%;justify-content:center;min-height:48px;">Open Backup &amp; Settings</button>
        <button id="btn-logout-cancel" type="button" class="btn-secondary" style="width:100%;">Stay Signed In</button>
      </div>
      `
    );
    $('btn-logout-close')?.addEventListener('click', () => this.closeModal());
    $('btn-logout-cancel')?.addEventListener('click', () => this.closeModal());
    $('btn-logout-backup')?.addEventListener('click', () => {
      this.closeModal();
      this.openSettingsModal();
    });
  }

  openModeWorld(mode) {
    if (!mode) return;
    audio.playTap();
    this.activeModeId = mode.id;
    storage.setLastMode(mode.id);
    if (mode.id === 'ludo') {
      this.openLudoSetupModal();
      return;
    }
    if (mode.id === 'barahtani' || mode.id === 'teentani') {
      this.openTaniSetupModal(mode.id);
      return;
    }
    const targetLvl = storage.data.currentLevel[mode.id] || 1;
    this.activeChapterStart = Math.floor((targetLvl - 1) / 100) * 100 + 1;
    this.renderLevelMap(mode.id);
    this.navigateTo('levels');
  }

  // -------------------------
  // GAMES LIBRARY & DETAILS PAGES
  // -------------------------
  renderGamesPage() {
    this.syncCoinsUI();
    this.previewCanvases = [];
    renderGamesLibrary({
      catBar: $('games-category-bar'),
      grid: $('games-catalog-grid'),
      emptyEl: $('games-empty-state'),
      countPill: $('games-count-pill'),
      query: this.gamesSearchQuery,
      category: this.gamesCategory,
      storage,
      actions: {
        onCategoryChange: (cat) => {
          audio.playTap();
          this.gamesCategory = cat;
          this.renderGamesPage();
        },
        onResetFilter: () => {
          audio.playTap();
          this.gamesCategory = 'All Games';
          this.gamesSearchQuery = '';
          const inp = $('games-search-input');
          if (inp) inp.value = '';
          const clr = $('btn-games-search-clear');
          if (clr) clr.style.display = 'none';
          this.renderGamesPage();
        },
        onToggleFavorite: (modeId) => {
          audio.playTap();
          const added = storage.toggleFavorite(modeId);
          this.showToast(added ? 'Added to Favorites' : 'Removed from Favorites');
          this.renderGamesPage();
        },
        onOpenDetails: (modeId) => {
          audio.playTap();
          this.detailsModeId = modeId;
          this.detailsReturnTo = 'games';
          this.navigateTo('game-details');
        },
        watchRewardedOffer: (offer) => {
          audio.playTap();
          this.launchRewardedOffer(offer);
        },
        onPlayGame: (modeId) => {
          audio.playTap();
          const lvl = storage.data.currentLevel[modeId] || 1;
          this.startLevel(modeId, lvl, false);
        },
      },
    });
  }

  renderGameDetailsPage(modeId) {
    const mode = getModeById(modeId || this.detailsModeId || GAME_MODES[0].id);
    this.detailsModeId = mode.id;
    const headerTitle = $('details-header-title');
    if (headerTitle) headerTitle.textContent = mode.name;
    const container = $('game-details-body');
    if (!container) return;

    renderGameDetails(container, mode.id, storage, {
      onToggleFavorite: (id) => {
        audio.playTap();
        const added = storage.toggleFavorite(id);
        this.showToast(added ? 'Added to Favorites' : 'Removed from Favorites');
      },
      onPlayGame: (id, lvl) => {
        audio.playTap();
        this.startLevel(id, lvl || storage.data.currentLevel[id] || 1, false);
      },
      onOpenLevels: (id) => {
        this.openModeWorld(getModeById(id));
      },
      onOpenSkins: (id) => {
        audio.playTap();
        this.activeModeId = id;
        this.skinsReturnTo = 'levels';
        this.renderSkinPicker(id);
        this.navigateTo('skins');
      },
    });
  }

  // -------------------------
  // REWARDS & VAULT HUB PAGE
  // -------------------------
  renderRewardsPage() {
    this.syncCoinsUI();
    const tabsEl = $('rewards-sub-tabs');
    const bodyEl = $('rewards-body');
    if (!tabsEl || !bodyEl) return;

    const tabs = [
      { id: 'daily', label: 'Daily' },
      { id: 'quests', label: 'Quests' },
      { id: 'road', label: 'Road' },
      { id: 'vault', label: 'Relics' },
    ];
    tabsEl.innerHTML = tabs
      .map(
        (t) =>
          `<button type="button" class="rewards-sub-tab${this.rewardsHubTab === t.id ? ' active' : ''}" data-rw-tab="${t.id}">${t.label}</button>`
      )
      .join('');
    tabsEl.querySelectorAll('[data-rw-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playTap();
        this.rewardsHubTab = btn.getAttribute('data-rw-tab') || 'daily';
        this.renderRewardsPage();
      });
    });

    if (this.rewardsHubTab === 'daily') {
      const info = storage.getDailyStreakInfo();
      const canDaily = !info.claimedToday;
      const canFreeDrop = storage.canClaimFreeCoinDrop();
      const canFreeSpin = storage.canFreeSpin();
      const adsOn = adsBridge.isAdsEnabled();

      const daysHtml = DAILY_STREAK_REWARDS.map((amt, idx) => {
        const isClaimed = idx < info.dayIndex || (info.claimedToday && idx === info.dayIndex);
        const isToday = !info.claimedToday && idx === info.dayIndex;
        const cls = `streak-day-card${idx === 6 ? ' big-day' : ''}${isClaimed ? ' claimed' : ''}${isToday ? ' today' : ''}`;
        return `
          <div class="${cls}">
            <div class="streak-day-lbl">${idx === 6 ? 'Day 7 Bonus' : `Day ${idx + 1}`}</div>
            <div class="streak-day-amt"><span class="icon">${ICONS.coin}</span><span>+${amt}</span></div>
          </div>
        `;
      }).join('');

      const rwBonusLeft = Math.max(0, 8 - adsBridge.getDailyAdCount('rw_bonus_50'));
      const rwBonusCd = adsBridge.getCooldownLeftSec('rw_bonus_50', 20);
      const rwDailyAdDone = adsBridge.getDailyAdCount('rw_daily_ad_120') >= 1;
      const rwChalAdDone = adsBridge.getDailyAdCount('rw_chal_ad_80') >= 1;

      bodyEl.innerHTML = `
        <div class="gm-section-head" style="margin-top:4px;">
          <span class="gm-section-title"><span class="icon" style="color:#FFD82E;">${ICONS.adTv}</span> Rewarded Video Hub</span>
          <span class="gm-badge-pill gold">OPTIONAL &bull; FREE</span>
        </div>
        <div class="gm-rw-ad-grid">
          <div class="gm-rw-ad-card">
            <div class="gm-rw-ad-top"><span class="gm-rw-ad-tag">REPEATABLE</span><span class="gm-rw-ad-left">${rwBonusLeft}/8</span></div>
            <div class="gm-rw-ad-amt"><span class="icon">${ICONS.coin}</span>+50</div>
            <div class="gm-rw-ad-title">Bonus Coins</div>
            <button type="button" class="gm-gold-btn" style="width:100%;" data-rw-video="rw_bonus_50" ${rwBonusLeft <= 0 || rwBonusCd > 0 ? 'disabled' : ''}>${rwBonusCd > 0 ? `Wait ${rwBonusCd}s` : rwBonusLeft > 0 ? 'Watch Ad' : 'Done'}</button>
          </div>
          <div class="gm-rw-ad-card purple">
            <div class="gm-rw-ad-top"><span class="gm-rw-ad-tag">DAILY</span><span class="gm-rw-ad-left">${rwDailyAdDone ? 'CLAIMED' : '1/DAY'}</span></div>
            <div class="gm-rw-ad-amt"><span class="icon">${ICONS.coin}</span>+120</div>
            <div class="gm-rw-ad-title">Daily Video Bonus</div>
            <button type="button" class="gm-gold-btn" style="width:100%;" data-rw-video="rw_daily_ad_120" ${rwDailyAdDone ? 'disabled' : ''}>${rwDailyAdDone ? 'Claimed' : 'Watch Ad'}</button>
          </div>
          <div class="gm-rw-ad-card cyan">
            <div class="gm-rw-ad-top"><span class="gm-rw-ad-tag">BOOSTER</span><span class="gm-rw-ad-left">2X</span></div>
            <div class="gm-rw-ad-amt"><span class="icon">${ICONS.bolt}</span>+1</div>
            <div class="gm-rw-ad-title">Double Coins Boost</div>
            <button type="button" class="gm-gold-btn" style="width:100%;" data-rw-video="rw_double_boost">Watch Ad</button>
          </div>
          <div class="gm-rw-ad-card">
            <div class="gm-rw-ad-top"><span class="gm-rw-ad-tag">CHALLENGE</span><span class="gm-rw-ad-left">${rwChalAdDone ? 'CLAIMED' : '1/DAY'}</span></div>
            <div class="gm-rw-ad-amt"><span class="icon">${ICONS.trophy}</span>+80</div>
            <div class="gm-rw-ad-title">Challenge Bonus</div>
            <button type="button" class="gm-gold-btn" style="width:100%;" data-rw-video="rw_chal_ad_80" ${rwChalAdDone ? 'disabled' : ''}>${rwChalAdDone ? 'Claimed' : 'Watch Ad'}</button>
          </div>
        </div>

        <div class="rewards-shop-banner">
          <div style="min-width:0;">
            <div style="font-size:14px;font-weight:900;color:#FFD82E;">Arcade Power &amp; Coin Shop</div>
            <div style="font-size:11px;color:#DCEBFF;margin-top:2px;">Upgrades, Boosters, Bullet Trails, Chests &amp; Supply Drops</div>
          </div>
          <button type="button" id="btn-rw-open-shop" class="gm-gold-btn" style="flex-shrink:0;">
            <span class="icon">${ICONS.shop}</span><span>Open Shop</span>
          </button>
        </div>

        <div class="rewards-hero-grid">
          <div class="rewards-action-card gold">
            <div class="rewards-card-head">
              <div class="rewards-card-icon"><span class="icon">${ICONS.flame}</span></div>
              <span class="rank-chip" style="border-color:#FFC928;color:#FFC928;">Day ${info.dayNumber}/7</span>
            </div>
            <div>
              <div class="rewards-card-title">Daily Check-In</div>
              <div class="rewards-card-sub">${canDaily ? `+${info.baseReward} Coins ready now!` : 'Today claimed! Return tomorrow.'}</div>
            </div>
            <button type="button" id="btn-rw-claim-daily" class="rewards-inline-btn gold" ${canDaily ? '' : 'disabled'}>
              ${canDaily ? `Claim +${info.baseReward}` : 'Claimed Today'}
            </button>
          </div>

          <div class="rewards-action-card pink">
            <div class="rewards-card-head">
              <div class="rewards-card-icon"><span class="icon">${ICONS.wheel}</span></div>
              <span class="rank-chip" style="border-color:#FF43B8;color:#FF43B8;">${canFreeSpin ? 'FREE' : 'OPEN'}</span>
            </div>
            <div>
              <div class="rewards-card-title">Lucky Spin Wheel</div>
              <div class="rewards-card-sub">Spin up to +400 Coins jackpot!</div>
            </div>
            <button type="button" id="btn-rw-spin" class="rewards-inline-btn">
              ${canFreeSpin ? 'Free Spin Ready' : 'Open Wheel'}
            </button>
          </div>
        </div>

        <div class="home-section-label">FREE COIN DROPS &amp; OFFERS</div>
        <div class="coin-offer-list">
          ${COIN_OFFERS.map((offer) => {
            const isDailyVault = offer.type === 'daily_free';
            const locked = isDailyVault && !canFreeDrop;
            const disabled = locked || (!isDailyVault && !adsOn);
            return `
              <div class="coin-offer-card" style="--offer-accent:${offer.accent};">
                <div style="min-width:0;flex:1;">
                  <span class="coin-offer-tag" style="color:${offer.accent};border:1px solid ${offer.accent}55;">${offer.tag}</span>
                  <div class="upgrade-name">${offer.title}</div>
                  <div class="upgrade-desc">${offer.desc} (+${offer.xp} XP)</div>
                </div>
                <button
                  type="button"
                  class="quest-claim-btn"
                  data-rw-offer="${offer.id}"
                  ${disabled ? 'disabled' : ''}
                >
                  <span class="icon">${isDailyVault ? ICONS.gift : ICONS.adTv}</span>
                  <span>${locked ? 'Claimed' : `+${offer.coins}`}</span>
                </button>
              </div>
            `;
          }).join('')}
        </div>

        <div class="home-section-label">7-DAY STREAK CALENDAR</div>
        <div class="streak-grid">${daysHtml}</div>
      `;

      bodyEl.querySelectorAll('[data-rw-video]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const vid = btn.getAttribute('data-rw-video');
          audio.playTap();
          if (vid === 'rw_bonus_50') {
            this.launchRewardedOffer({ id: 'rw_bonus_50', title: 'Bonus Coins', coins: 50, xp: 20, maxDaily: 8, cooldownSec: 20 });
          } else if (vid === 'rw_daily_ad_120') {
            this.launchRewardedOffer({ id: 'rw_daily_ad_120', title: 'Daily Video Bonus', coins: 120, xp: 40, maxDaily: 1 });
          } else if (vid === 'rw_double_boost') {
            this.launchRewardedOffer({
              id: 'rw_double_boost',
              title: '2X Coins Booster',
              coins: 40,
              xp: 15,
              maxDaily: 3,
              cooldownSec: 45,
              onReward: () => {
                storage.data.boosters.coinMult = Math.min(99, (storage.data.boosters.coinMult || 0) + 1);
                storage.addCoins(40);
                storage.addXp(15);
                storage.persist();
                audio.playJackpot();
                this.confetti.start();
                this.showToast('2X Coin Magnet Booster + 40 Coins earned!');
              },
            });
          } else if (vid === 'rw_chal_ad_80') {
            this.launchRewardedOffer({ id: 'rw_chal_ad_80', title: 'Challenge Bonus', coins: 80, xp: 35, maxDaily: 1 });
          }
        });
      });

      const shopLaunch = $('btn-rw-open-shop');
      if (shopLaunch) {
        shopLaunch.addEventListener('click', () => {
          audio.playTap();
          this.openShopModal('offers');
        });
      }
      const dailyBtn = $('btn-rw-claim-daily');
      if (dailyBtn) {
        dailyBtn.addEventListener('click', () => {
          const gained = storage.claimDaily(1);
          if (gained > 0) {
            audio.playJackpot();
            this.syncCoinsUI();
            this.renderRewardsPage();
            this.showCoinCongrats({
              amount: gained,
              title: 'Daily Streak Claimed!',
              subtitle: 'Come back tomorrow for an even bigger reward!',
              badge: 'DAILY REWARD',
            });
            pushNotificationRecord(
              {
                type: 'daily_reward',
                title: `Daily Streak Reward Claimed`,
                message: `You collected +${gained} Streak Coins today. Keep your streak going!`,
                targetScreen: 'rewards',
                read: true,
              },
              (unread) => this.syncUnreadNotificationsBadge(unread)
            ).catch(() => {});
          }
        });
      }
      const spinLaunch = $('btn-rw-spin');
      if (spinLaunch) {
        spinLaunch.addEventListener('click', () => {
          audio.playTap();
          this.openSpinModal();
        });
      }
      bodyEl.querySelectorAll('[data-rw-offer]').forEach((btn) => {
        btn.addEventListener('click', () => this.handleCoinOfferClaim(btn.getAttribute('data-rw-offer')));
      });
    } else if (this.rewardsHubTab === 'quests') {
      const dailyHtml = DAILY_MISSIONS.map((m) => {
        const prog = Math.min(m.target, storage.getDailyMissionProgress(m));
        const claimed = !!storage.data.claimedDailyMissions[m.id];
        const ready = !claimed && prog >= m.target;
        const pct = Math.max(4, Math.min(100, Math.round((prog / Math.max(1, m.target)) * 100)));
        return `
          <div class="quest-card${ready ? ' ready' : ''}${claimed ? ' done' : ''}">
            <div class="quest-top">
              <div>
                <div class="quest-title">${m.title}</div>
                <div class="quest-desc">${m.desc} &bull; +${m.rewardXp} XP</div>
              </div>
              <button type="button" class="quest-claim-btn" data-rw-daily="${m.id}" ${ready ? '' : 'disabled'}>
                <span class="icon">${ICONS.coin}</span>
                <span>${claimed ? 'Claimed' : ready ? `Claim +${m.rewardCoins}` : `+${m.rewardCoins}`}</span>
              </button>
            </div>
            <div class="quest-bottom">
              <div class="quest-progress-track"><div class="quest-progress-fill" style="width:${pct}%;"></div></div>
              <div class="quest-progress-lbl">${prog}/${m.target}</div>
            </div>
          </div>
        `;
      }).join('');

      const milestonesHtml = MILESTONE_QUESTS.map((q) => {
        const prog = Math.min(q.target, storage.getQuestProgress(q));
        const claimed = !!storage.data.claimedQuests[q.id];
        const ready = !claimed && prog >= q.target;
        const pct = Math.max(4, Math.min(100, Math.round((prog / Math.max(1, q.target)) * 100)));
        return `
          <div class="quest-card${ready ? ' ready' : ''}${claimed ? ' done' : ''}">
            <div class="quest-top">
              <div>
                <div class="quest-title">${q.title}</div>
                <div class="quest-desc">${q.desc}</div>
              </div>
              <button type="button" class="quest-claim-btn" data-rw-quest="${q.id}" ${ready ? '' : 'disabled'}>
                <span class="icon">${ICONS.coin}</span>
                <span>${claimed ? 'Claimed' : ready ? `Claim +${q.reward}` : `+${q.reward}`}</span>
              </button>
            </div>
            <div class="quest-bottom">
              <div class="quest-progress-track"><div class="quest-progress-fill" style="width:${pct}%;"></div></div>
              <div class="quest-progress-lbl">${prog}/${q.target}</div>
            </div>
          </div>
        `;
      }).join('');

      bodyEl.innerHTML = `
        <div class="home-section-label">DAILY MISSIONS</div>
        <div class="upgrade-list">${dailyHtml}</div>
        <div class="home-section-label">CAREER MILESTONES</div>
        <div class="upgrade-list">${milestonesHtml}</div>
      `;

      bodyEl.querySelectorAll('[data-rw-daily]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = storage.claimDailyMission(btn.getAttribute('data-rw-daily'));
          if (res) {
            if (res.xpRes?.leveledUp) audio.playLevelUpRank();
            else audio.playJackpot();
            this.syncCoinsUI();
            this.renderRewardsPage();
            this.showCoinCongrats({
              amount: res.mission.rewardCoins,
              title: 'Mission Complete!',
              subtitle: `${res.mission.title} • +${res.mission.rewardXp} XP`,
              badge: 'DAILY MISSION',
            });
          }
        });
      });
      bodyEl.querySelectorAll('[data-rw-quest]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const reward = storage.claimQuest(btn.getAttribute('data-rw-quest'));
          if (reward > 0) {
            audio.playJackpot();
            this.syncCoinsUI();
            this.renderRewardsPage();
            this.showCoinCongrats({
              amount: reward,
              title: 'Quest Complete!',
              subtitle: 'Milestone reward added to your wallet!',
              badge: 'MILESTONE',
            });
          }
        });
      });
    } else if (this.rewardsHubTab === 'road') {
      const totalStars = storage.getAllTotalStars();
      const roadHtml = TROPHY_ROAD_MILESTONES.map((m) => {
        const claimed = !!storage.data.claimedTrophyRoad[m.id];
        const ready = !claimed && totalStars >= m.stars;
        return `
          <div class="trophy-card${ready ? ' ready' : ''}${claimed ? ' claimed' : ''}">
            <div>
              <div class="quest-title">${m.title} <span style="color:#FFC928;font-size:12px;">(${m.stars} Stars)</span></div>
              <div class="quest-desc">+${m.coins} Coins &bull; +${m.xp} XP</div>
            </div>
            <button type="button" class="quest-claim-btn" data-rw-trophy="${m.id}" ${ready ? '' : 'disabled'}>
              <span class="icon">${ICONS.coin}</span>
              <span>${claimed ? 'Claimed' : ready ? `Claim +${m.coins}` : `${totalStars}/${m.stars}`}</span>
            </button>
          </div>
        `;
      }).join('');

      const seasonHtml = SEASON_PASS_TIERS.map((tier) => {
        const claimed = !!storage.data.claimedSeasonTiers[tier.id];
        const ready = !claimed && totalStars >= tier.starsRequired;
        return `
          <div class="trophy-card${ready ? ' ready' : ''}${claimed ? ' claimed' : ''}">
            <div>
              <div class="quest-title" style="color:${tier.accent};">${tier.title} <span style="color:#FFC928;font-size:12px;">(${tier.starsRequired} Stars)</span></div>
              <div class="quest-desc">+${tier.coins} Coins &bull; +${tier.xp} XP${tier.boosterId ? ' + Booster' : ''}</div>
            </div>
            <button type="button" class="quest-claim-btn" data-rw-season="${tier.id}" ${ready ? '' : 'disabled'}>
              <span class="icon">${ICONS.coin}</span>
              <span>${claimed ? 'Claimed' : ready ? `Claim +${tier.coins}` : `${totalStars}/${tier.starsRequired}`}</span>
            </button>
          </div>
        `;
      }).join('');

      bodyEl.innerHTML = `
        <div class="home-section-label">TROPHY ROAD MILESTONES (${totalStars} STARS)</div>
        <div class="upgrade-list">${roadHtml}</div>
        <div class="home-section-label">SEASON PASS TIERS (30 TIERS)</div>
        <div class="upgrade-list">${seasonHtml}</div>
      `;

      bodyEl.querySelectorAll('[data-rw-trophy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = storage.claimTrophyMilestone(btn.getAttribute('data-rw-trophy'));
          if (res) {
            audio.playJackpot();
            this.syncCoinsUI();
            this.renderRewardsPage();
            this.showCoinCongrats({
              amount: res.milestone.coins,
              title: 'Trophy Reward!',
              subtitle: `${res.milestone.title} • +${res.milestone.xp} XP`,
              badge: 'TROPHY ROAD',
            });
          }
        });
      });
      bodyEl.querySelectorAll('[data-rw-season]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = storage.claimSeasonTier(btn.getAttribute('data-rw-season'));
          if (res) {
            audio.playJackpot();
            this.syncCoinsUI();
            this.renderRewardsPage();
            this.showCoinCongrats({
              amount: res.tier.coins,
              title: `Season Tier ${res.tier.tier}!`,
              subtitle: `Unlocked +${res.tier.xp} XP bonus!`,
              badge: 'SEASON PASS',
            });
          }
        });
      });
    } else {
      const summary = storage.getTotalUniqueArtifactsCount();
      const bonuses = storage.getArtifactBonuses();
      const worldsHtml = GAME_MODES.map((mode) => {
        const info = storage.getUnlockedArtifactsForMode(mode.id);
        const cards = info.list
          .map((art) => {
            const entry = storage.getArtifactEntry(art.id);
            const owned = Boolean(entry && entry.count > 0);
            const countTag = owned && entry.count > 1 ? ` x${entry.count}` : '';
            return `
              <button type="button" class="artifact-card ${owned ? 'unlocked' : 'locked'}" style="${owned ? `border-color:${art.hex}88;` : ''}" data-rw-art="${art.id}">
                <span class="artifact-tier-tag" style="color:${art.hex};">${art.tier}${countTag}</span>
                ${renderArtifactSvg(art, 36)}
                <span class="artifact-card-name">${art.name}</span>
                <span class="artifact-card-buff">+${art.coinBonusPct}% Coin / +${art.xpBonusPct}% XP</span>
              </button>
            `;
          })
          .join('');
        return `
          <div class="vault-world-block">
            <div class="vault-world-head">
              <span style="color:${mode.accent};">${mode.name}</span>
              <span>${info.unlockedCount}/${info.totalCount} Relics</span>
            </div>
            <div class="vault-world-grid">${cards}</div>
          </div>
        `;
      }).join('');

      bodyEl.innerHTML = `
        <div class="vault-hero-banner">
          <img class="vault-hero-img" src="img/artifacts-emblem.jpg" alt="Artifact Vault" />
          <div style="min-width:0;">
            <div style="font-size:13.5px;font-weight:900;color:#F5F8FF;">${summary.count} / ${summary.total} World Relics Collected</div>
            <div style="font-size:11px;color:#A9B9DA;margin-top:2px;">Collect relics across all 14 worlds for permanent Coin &amp; XP multipliers.</div>
            <div class="vault-bonus-pills">
              <span class="vault-bonus-chip">+${bonuses.coinBonusPct}% Win Coins</span>
              <span class="vault-bonus-chip">+${bonuses.xpBonusPct}% Rank XP</span>
            </div>
          </div>
        </div>
        ${worldsHtml}
      `;

      bodyEl.querySelectorAll('[data-rw-art]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          const art = WORLD_ARTIFACTS.find((a) => a.id === btn.getAttribute('data-rw-art'));
          if (!art) return;
          const owned = storage.isArtifactUnlocked(art.id);
          const worldName = getModeById(art.modeId).name;
          this.showToast(owned ? `${art.name}: ${art.desc}` : `${art.name} — Win in ${worldName} to unlock!`);
        });
      });
    }
  }

  async handleCoinOfferClaim(offerId) {
    const offer = COIN_OFFERS.find((o) => o.id === offerId);
    if (!offer) return;
    if (offer.type === 'daily_free') {
      const res = storage.claimFreeCoinDrop(offer.coins, offer.xp);
      if (!res) {
        audio.playInvalid();
        this.showToast('Daily Vault already collected today!');
        return;
      }
      audio.playJackpot();
      this.syncCoinsUI();
      this.refreshActiveHubPage();
      this.showCoinCongrats({
        amount: res.coins,
        title: 'Daily Vault Opened!',
        subtitle: `Grabbed +${res.xp} XP bonus!`,
        badge: 'FREE COINS',
      });
      return;
    }

    audio.playTap();
    await this.launchRewardedOffer({
      id: `offer_${offer.id}`,
      title: offer.title,
      coins: offer.coins,
      xp: offer.xp,
      boosterBonus: offer.type === 'ad_mega',
      maxDaily: 5,
      cooldownSec: 25,
    });
  }

  // -------------------------
  // LEADERBOARD PAGE
  // -------------------------
  renderLeaderboardPage() {
    this.syncCoinsUI();
    const tabsEl = $('lb-sub-tabs');
    const bodyEl = $('leaderboard-body');
    if (!tabsEl || !bodyEl) return;

    const tabs = [
      { id: 'global', label: 'Seasonal Ladder' },
      { id: 'scores', label: 'My World Records' },
    ];
    tabsEl.innerHTML = tabs
      .map(
        (t) =>
          `<button type="button" class="rewards-sub-tab${this.leaderboardTab === t.id ? ' active' : ''}" data-lb-tab="${t.id}">${t.label}</button>`
      )
      .join('');
    tabsEl.querySelectorAll('[data-lb-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playTap();
        this.leaderboardTab = btn.getAttribute('data-lb-tab') || 'global';
        this.renderLeaderboardPage();
      });
    });

    const prof = storage.getPlayerProfile();
    const acc = prof.progress;
    const playerScore = storage.getArcadeLeaderboardScore();
    const playerStars = storage.getAllTotalStars();
    const playerWins = storage.data.totalWins || 0;

    const board = [
      ...LEADERBOARD_RIVALS.map((r) => ({ ...r, isPlayer: false })),
      {
        id: 'player_self',
        name: prof.name,
        rank: acc.rank.title,
        level: acc.accountLevel,
        score: playerScore,
        stars: playerStars,
        wins: playerWins,
        accent: prof.avatar.accent || '#00E5FF',
        isPlayer: true,
      },
    ].sort((a, b) => b.score - a.score || b.stars - a.stars);

    const playerPos = board.findIndex((e) => e.isPlayer) + 1;

    const standingHtml = `
      <div class="lb-standing-card">
        <div class="lb-rank-circle">#${playerPos}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:15px;font-weight:900;color:#F5F8FF;">${prof.name} &bull; ${acc.rank.title} Lv.${acc.accountLevel}</div>
          <div style="font-size:11.5px;color:#A9B9DA;margin-top:2px;">${playerStars} Stars &bull; ${playerWins} Wins &bull; ${storage.getCompletedLevelsCount()} Cleared</div>
        </div>
        <div class="lb-score-val">
          <div>${playerScore.toLocaleString()}</div>
          <div style="font-size:9.5px;color:#00E5FF;font-weight:800;">SCORE</div>
        </div>
      </div>
    `;

    if (this.leaderboardTab === 'global') {
      const top3 = board.slice(0, 3);
      const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
      const podiumHtml = `
        <div class="lb-podium">
          ${podiumOrder
            .map((entry) => {
              const pos = board.indexOf(entry) + 1;
              return `
                <div class="lb-podium-slot${pos === 1 ? ' first' : ''}${entry.isPlayer ? ' is-player' : ''}">
                  <span class="lb-podium-crown">#${pos}</span>
                  <div style="font-size:12.5px;font-weight:900;color:${entry.accent};max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${entry.name}</div>
                  <div style="font-size:10px;color:#A9B9DA;">${entry.rank}</div>
                  <div style="font-size:13px;font-weight:900;color:#FFC928;">${entry.score.toLocaleString()}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;

      const rowsHtml = board
        .map((entry, idx) => {
          const pos = idx + 1;
          return `
            <div class="lb-row-card${entry.isPlayer ? ' is-player' : ''}">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                <span class="lb-pos-badge">${pos}</span>
                <div style="min-width:0;">
                  <div style="font-size:13.5px;font-weight:900;color:${entry.isPlayer ? '#00E5FF' : '#F5F8FF'};">${entry.name}${entry.isPlayer ? ' (YOU)' : ''}</div>
                  <div style="font-size:11px;color:#A9B9DA;">${entry.rank} Lv.${entry.level} &bull; ${entry.stars} Stars &bull; ${entry.wins} Wins</div>
                </div>
              </div>
              <div class="lb-score-val">
                <div>${entry.score.toLocaleString()}</div>
                <div style="font-size:9.5px;color:#A9B9DA;font-weight:700;">PTS</div>
              </div>
            </div>
          `;
        })
        .join('');

      bodyEl.innerHTML = `${standingHtml}${podiumHtml}<div class="lb-row-list">${rowsHtml}</div>`;
    } else {
      const worldRows = GAME_MODES.map((mode) => {
        const best = storage.data.bestScores?.[mode.id] || 0;
        const unlocked = storage.data.unlockedLevel?.[mode.id] || 1;
        const maxLv = getMaxLevelForMode(mode.id);
        const stars = storage.getTotalStars(mode.id);
        const relics = storage.getUnlockedArtifactsForMode(mode.id);
        return `
          <div class="lb-row-card">
            <div style="min-width:0;flex:1;">
              <div style="font-size:14px;font-weight:900;color:${mode.accent};">${mode.name}</div>
              <div style="font-size:11px;color:#A9B9DA;margin-top:2px;">Lv ${unlocked}/${maxLv} &bull; ${stars} Stars &bull; ${relics.unlockedCount}/${relics.totalCount} Relics</div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="lb-score-val">
                <div>${best > 0 ? best.toLocaleString() : '--'}</div>
                <div style="font-size:9.5px;color:#A9B9DA;">BEST</div>
              </div>
              <button type="button" class="quest-claim-btn" data-lb-play="${mode.id}" style="min-height:48px;padding:6px 12px;">Play</button>
            </div>
          </div>
        `;
      }).join('');

      bodyEl.innerHTML = `${standingHtml}<div class="lb-row-list">${worldRows}</div>`;
      bodyEl.querySelectorAll('[data-lb-play]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const m = getModeById(btn.getAttribute('data-lb-play'));
          this.openModeWorld(m);
        });
      });
    }
  }

  // -------------------------
  // ME / PROFILE HUB PAGE
  // -------------------------
  renderMePage() {
    this.syncCoinsUI();
    this.syncProfilePill();
    this.previewCanvases = [];
    const bodyEl = $('me-body');
    if (!bodyEl) return;

    renderMeDashboard(bodyEl, {
      storage,
      actions: {
        openEditProfile: () => {
          audio.playTap();
          this.openProfileModal('profile');
        },
        openDetails: (modeId) => {
          audio.playTap();
          this.detailsModeId = modeId;
          this.detailsReturnTo = 'me';
          this.navigateTo('game-details');
        },
        onToggleSetting: (key) => {
          const next = !storage.data.settings[key];
          storage.updateSetting(key, next);
          audio.playTap();
          if (key === 'music') audio.syncMusic();
          if (key === 'performanceMode' || key === 'reducedMotion') {
            this.applyRuntimePreferences();
            if (key === 'performanceMode' && next) {
              clearMemoryCovers();
              gameManager.evictInactive(this.gameState?.modeId || null);
              this.showToast('Performance Mode enabled');
            }
          }
          this.renderMePage();
        },
        onSelectTheme: (themeId) => {
          audio.playTap();
          storage.updateSetting('theme', themeId);
          this.applyRuntimePreferences();
          this.renderMePage();
        },
        onClearHistory: async () => {
          audio.playTap();
          await dbCache.clearHistory();
          this.showToast('Game history cleared');
          this.renderMePage();
        },
        onClearCache: async () => {
          audio.playTap();
          clearMemoryCovers();
          await dbCache.clearAssetCache();
          gameManager.evictInactive(this.gameState?.modeId || null);
          this.showToast('Offline cache cleared');
          this.renderMePage();
        },
        openSettings: () => {
          audio.playTap();
          this.openSettingsModal();
        },
        openPrivacy: () => {
          audio.playTap();
          this.privacyReturnTo = 'me';
          this.openPrivacyModal();
        },
        openScreen: (screenName) => {
          audio.playTap();
          this.navigateTo(screenName);
        },
        openAchievements: () => {
          audio.playTap();
          this.openAchievementsModal();
        },
        openAbout: () => {
          audio.playTap();
          this.openAboutModal();
        },
        openLogout: () => {
          audio.playTap();
          this.openLogoutModal();
        },
        watchRewardedOffer: (offer) => {
          audio.playTap();
          this.launchRewardedOffer(offer);
        },
      },
    });
  }

  openInventoryModal() {
    const ownedSkins = Object.values(storage.data.unlockedSkins || {}).filter(Boolean).length;
    const totalSkins = GAME_MODES.reduce((sum, m) => sum + m.skins.length, 0);
    const ownedFrames = Object.values(storage.data.unlockedFrames || {}).filter(Boolean).length;
    const ownedTrails = Object.values(storage.data.unlockedTrails || {}).filter(Boolean).length;
    const artSummary = storage.getTotalUniqueArtifactsCount();
    const boosters = storage.data.boosters || {};
    const upgradeLevels = Object.values(storage.data.upgrades || {}).reduce((a, b) => a + b, 0);

    this.openModal(
      'inventory',
      `
      <button id="btn-inv-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">My Inventory</h2>
      <p class="modal-sub">Owned skins, active boosters, upgrades, and collected world relics.</p>
      <div class="profile-stats-grid" style="margin-bottom:14px;">
        <div class="profile-stat-tile"><div class="profile-stat-val">${ownedSkins}/${totalSkins}</div><div class="profile-stat-lbl">Skins</div></div>
        <div class="profile-stat-tile"><div class="profile-stat-val">${artSummary.count}/${artSummary.total}</div><div class="profile-stat-lbl">Relics</div></div>
        <div class="profile-stat-tile"><div class="profile-stat-val">${upgradeLevels}</div><div class="profile-stat-lbl">Upgrade Lvs</div></div>
        <div class="profile-stat-tile"><div class="profile-stat-val">${ownedFrames}/${PROFILE_FRAMES.length}</div><div class="profile-stat-lbl">Frames</div></div>
        <div class="profile-stat-tile"><div class="profile-stat-val">${ownedTrails}/${TRAIL_EFFECTS.length}</div><div class="profile-stat-lbl">Trails</div></div>
        <div class="profile-stat-tile"><div class="profile-stat-val">${(boosters.doubleXp || 0) + (boosters.coinMult || 0) + (boosters.dmgBoost || 0)}</div><div class="profile-stat-lbl">Boosters</div></div>
      </div>
      <div class="modal-stack">
        <button id="btn-inv-relics" type="button" class="btn-primary">Open 42 Relic Vault</button>
        <button id="btn-inv-shop" type="button" class="btn-secondary">Open Power-Up Shop</button>
      </div>
      `
    );

    $('btn-inv-close').addEventListener('click', () => this.closeModal());
    $('btn-inv-relics').addEventListener('click', () => {
      audio.playTap();
      this.openArtifactsModal('all');
    });
    $('btn-inv-shop').addEventListener('click', () => {
      audio.playTap();
      this.openShopModal('upgrades');
    });
  }

  openLanguageModal() {
    const current = storage.data.settings?.language || 'English';
    this.openModal(
      'language',
      `
      <button id="btn-lang-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Language Preference</h2>
      <p class="modal-sub">Select your preferred region and language label.</p>
      <div class="shop-scroll">
        <div class="upgrade-list">
          ${SUPPORTED_LANGUAGES.map((lang) => {
            const active = lang.id === current;
            return `
              <button type="button" class="upgrade-card" data-pick-lang="${lang.id}" style="width:100%;text-align:left;${active ? 'border-color:#00E5FF;background:rgba(0,229,255,0.14);' : ''}">
                <div class="upgrade-info">
                  <div class="upgrade-name">${lang.label}</div>
                  <div class="upgrade-desc">${lang.region}</div>
                </div>
                <span class="rank-chip" style="border-color:${active ? '#00E5FF' : 'rgba(255,255,255,0.2)'};color:${active ? '#00E5FF' : '#A9B9DA'};">${active ? 'ACTIVE' : 'SELECT'}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <button id="btn-lang-done" type="button" class="btn-secondary">Close</button>
      `
    );

    $('btn-lang-close').addEventListener('click', () => this.closeModal());
    $('btn-lang-done').addEventListener('click', () => this.closeModal());
    document.querySelectorAll('[data-pick-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = btn.getAttribute('data-pick-lang');
        storage.updateSetting('language', picked);
        audio.playCoin();
        this.closeModal();
        this.refreshActiveHubPage();
        this.showToast(`Language set to ${picked}`);
      });
    });
  }

  openHelpGuidesModal() {
    const cardsHtml = GAME_MODES.map((m) => {
      const guide = GAME_TUTORIALS[m.id] || GAME_TUTORIALS.default;
      const tip = (guide.steps && guide.steps[0]) || m.subtitle;
      return `
        <div class="upgrade-card">
          <div class="upgrade-info">
            <div class="upgrade-name" style="color:${m.accent};">${m.name}</div>
            <div class="upgrade-desc">${tip}</div>
          </div>
          <button type="button" class="quest-claim-btn" data-guide-play="${m.id}" style="min-height:48px;padding:6px 12px;">Play</button>
        </div>
      `;
    }).join('');

    this.openModal(
      'help-guides',
      `
      <button id="btn-help-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Game Guides</h2>
      <p class="modal-sub">Quick tips for all ${GAME_MODES.length} ${GAME_NAME} worlds.</p>
      <div class="shop-scroll"><div class="upgrade-list">${cardsHtml}</div></div>
      <button id="btn-help-done" type="button" class="btn-secondary">Close</button>
      `
    );

    $('btn-help-close').addEventListener('click', () => this.closeModal());
    $('btn-help-done').addEventListener('click', () => this.closeModal());
    document.querySelectorAll('[data-guide-play]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = getModeById(btn.getAttribute('data-guide-play'));
        this.closeModal();
        this.openModeWorld(m);
      });
    });
  }

  // -------------------------
  // LEVEL MAP SCREEN
  // -------------------------
  renderLevelMap(modeId) {
    this.activeModeId = modeId;
    this.syncCoinsUI();
    const mode = getModeById(modeId);
    const modeMax = getMaxLevelForMode(modeId);
    $('levels-title').textContent = `${mode.name}`;

    const unlocked = Math.min(modeMax, storage.data.unlockedLevel[modeId] || 1);
    const current = Math.min(modeMax, storage.data.currentLevel[modeId] || unlocked);
    const starsMap = storage.data.stars[modeId] || {};

    if (this.activeChapterStart > modeMax) {
      this.activeChapterStart = Math.floor((current - 1) / 100) * 100 + 1;
    }

    const artSlot = $('levels-artifacts-slot');
    if (artSlot) {
      const diffLabel =
        current <= 5
          ? 'Easy'
          : current <= 20
          ? 'Medium'
          : current <= 50
          ? 'Hard'
          : current <= 120
          ? 'Expert'
          : 'Master';
      const estWinCoins = COIN_PRICES.winBase + 3 * COIN_PRICES.winPerStar;
      const artInfo = storage.getUnlockedArtifactsForMode(modeId);
      const iconsHtml = artInfo.list
        .map((a) => {
          const owned = storage.isArtifactUnlocked(a.id);
          return `<span class="level-relic-slot${owned ? '' : ' locked'}" style="${owned ? `border-color:${a.hex};box-shadow:0 0 12px ${a.hex}33;` : ''}">${renderArtifactSvg(a, 24)}</span>`;
        })
        .join('');
      artSlot.innerHTML = `
        <div class="levels-summary-strip">
          <div class="levels-summary-left">
            <span class="levels-diff-badge">${diffLabel}</span>
            <span class="levels-reward-text">Lv.${current}/${modeMax} &bull; Win up to +${estWinCoins} Coins</span>
          </div>
          <button id="btn-levels-upgrade" type="button" class="levels-upgrade-btn">
            <span class="icon">${ICONS.bolt}</span>
            <span>Upgrades</span>
          </button>
        </div>
        <button id="btn-levels-artifacts" type="button" class="levels-artifacts-bar">
          <div class="levels-artifacts-meta">
            <div class="levels-artifacts-title">${mode.name} Relics (${artInfo.unlockedCount}/${artInfo.totalCount})</div>
            <div class="levels-artifacts-sub">${
              artInfo.unlockedCount >= artInfo.totalCount
                ? 'All world artifacts unlocked! Tap to inspect bonuses'
                : 'Win levels in this world to discover rare Artifacts'
            }</div>
          </div>
          <div class="levels-artifacts-icons">${iconsHtml}</div>
        </button>
      `;
      $('btn-levels-upgrade').addEventListener('click', () => {
        audio.playTap();
        this.openModeUpgradeModal(modeId, 'upgrades');
      });
      $('btn-levels-artifacts').addEventListener('click', () => {
        audio.playTap();
        this.openArtifactsModal(modeId);
      });
    }

    const dailySlot = $('levels-daily-slot');
    if (dailySlot) {
      if (modeId === 'blocks' || modeId === 'arrows') {
        const todayStr = storage.getTodayDateString();
        const doneToday = storage.isDailyChallengeCompleted(modeId);
        const daySeed = Number(todayStr.replace(/-/g, '')) || 20261214;
        const dailyLevel = (daySeed % 900) + 25;
        dailySlot.innerHTML = `
          <div class="daily-challenge-banner">
            <div class="daily-challenge-info">
              <div class="daily-challenge-title"><span class="icon">${ICONS.calendar}</span><span>Daily ${mode.name} Challenge</span></div>
              <div class="daily-challenge-sub">${doneToday ? 'Completed today! Bonus claimed.' : 'Special curated board • +160 Bonus Coins & +90 XP'}</div>
            </div>
            <button id="btn-daily-mode-play" type="button" class="daily-challenge-btn${doneToday ? ' done' : ''}">
              ${doneToday ? 'Replay' : 'Play Daily'}
            </button>
          </div>
        `;
        $('btn-daily-mode-play').addEventListener('click', () => {
          audio.playTap();
          this.startLevel(modeId, dailyLevel, true);
        });
      } else {
        dailySlot.innerHTML = '';
      }
    }

    const tabsEl = $('chapter-tabs');
    tabsEl.innerHTML = '';
    for (let start = 1; start <= modeMax; start += 100) {
      const end = Math.min(modeMax, start + 99);
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `chapter-pill${this.activeChapterStart === start ? ' active' : ''}`;
      pill.textContent = `${start}-${end}`;
      pill.addEventListener('click', () => {
        audio.playTap();
        this.activeChapterStart = start;
        this.renderLevelMap(modeId);
      });
      tabsEl.appendChild(pill);
    }

    const grid = $('level-grid');
    grid.innerHTML = '';
    const chapterEnd = Math.min(modeMax, this.activeChapterStart + 99);

    for (let lvl = this.activeChapterStart; lvl <= chapterEnd; lvl++) {
      const isUnlocked = lvl <= unlocked;
      const isCurrent = lvl === current;
      const earnedStars = starsMap[lvl] || 0;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `level-bubble${isCurrent ? ' current' : ''}${!isUnlocked ? ' locked' : ''}`;
      btn.disabled = !isUnlocked;

      if (!isUnlocked) {
        btn.innerHTML = `
          <span class="level-num">${lvl}</span>
          <span class="icon" style="width:15px;height:15px;opacity:0.75;">${ICONS.lock}</span>
        `;
      } else {
        let starsHtml = '';
        for (let s = 1; s <= 3; s++) {
          starsHtml += `<span class="icon">${s <= earnedStars ? ICONS.star : ICONS.starDim}</span>`;
        }
        btn.innerHTML = `
          <span class="level-num">${lvl}</span>
          <div class="level-stars-row">${starsHtml}</div>
        `;
        btn.addEventListener('click', () => {
          audio.playTap();
          this.startLevel(modeId, lvl);
        });
      }

      grid.appendChild(btn);
    }
  }

  // -------------------------
  // SKIN PICKER SCREEN
  // -------------------------
  renderSkinPicker(modeId) {
    this.activeModeId = modeId;
    this.syncCoinsUI();
    const mode = getModeById(modeId);
    const isGunMode = modeId === 'gunblaster';
    $('skins-title').textContent = isGunMode ? 'Weapon Armory' : `${mode.shortName} Shop`;

    const list = $('skins-list');
    list.innerHTML = '';
    this.previewCanvases = [];

    if (isGunMode) {
      const gunCore = SHOP_UPGRADES.find((u) => u.id === 'gun_power');
      if (gunCore) {
        const lv = storage.getUpgradeLevel(gunCore.id);
        const isMax = lv >= gunCore.maxLevel;
        const nextCost = isMax ? 0 : gunCore.costs[lv];
        const canAfford = !isMax && storage.data.coins >= nextCost;
        const pipsHtml = Array.from({ length: gunCore.maxLevel }, (_, idx) =>
          `<div class="upgrade-pip${idx < lv ? ' filled' : ''}"></div>`
        ).join('');
        const coreBox = document.createElement('div');
        coreBox.className = 'upgrade-card';
        coreBox.innerHTML = `
          <div class="upgrade-info">
            <div class="upgrade-name" style="color:${gunCore.accent};">${gunCore.name} <span style="color:#FFF;font-size:11px;">Lv.${lv}/${gunCore.maxLevel}</span></div>
            <div class="upgrade-desc">${gunCore.desc}</div>
            <div class="upgrade-pips">${pipsHtml}</div>
          </div>
          <button
            id="btn-armory-gun-core"
            type="button"
            class="quest-claim-btn mode-upg-btn"
            ${isMax || !canAfford ? 'disabled' : ''}
          >
            ${isMax ? '<span>MAX</span>' : `<span class="icon">${ICONS.coin}</span><span>${nextCost}</span>`}
          </button>
        `;
        list.appendChild(coreBox);
        const coreBtn = coreBox.querySelector('#btn-armory-gun-core');
        if (coreBtn) {
          coreBtn.addEventListener('click', () => {
            const res = storage.buyUpgrade('gun_power');
            if (res.ok) {
              audio.playPowerUp();
              this.syncCoinsUI();
              this.applyLiveUpgradeToGame('gun_power');
              this.showToast(`Gun Core Lv.${res.newLevel}!`);
              this.renderSkinPicker(modeId);
            } else {
              audio.playInvalid();
              this.showToast(res.reason === 'max' ? 'Max Level reached!' : 'Not enough coins!');
            }
          });
        }
      }
    }

    const selectedSkinId = storage.data.selectedSkin[modeId] || mode.skins[0].id;
    const adsOn = adsBridge.isAdsEnabled();

    for (const skin of mode.skins) {
      const unlocked = storage.isSkinUnlocked(skin.id);
      const isSelected = selectedSkinId === skin.id;
      const price = getSkinPrice(skin);
      const tierRaw = String(skin.tier || (skin.free ? 'STARTER' : 'PRO')).toUpperCase();
      const tierCls =
        tierRaw === 'PRO'
          ? 'tier-pro'
          : tierRaw === 'ELITE'
          ? 'tier-elite'
          : tierRaw === 'MYTHIC'
          ? 'tier-mythic'
          : tierRaw === 'MYTHIC+' || tierRaw === 'LEGEND'
          ? 'tier-legend'
          : '';

      const wLv = isGunMode ? storage.getWeaponLevel(skin.id) : 0;
      const wUpgradeCost = isGunMode && unlocked ? storage.getWeaponUpgradeCost(skin.id) : null;
      const effDmg = isGunMode && skin.damageMult ? skin.damageMult * (1 + wLv * 0.12) : 1;
      const effRate = isGunMode && skin.fireRateMult ? skin.fireRateMult * (1 + wLv * 0.07) : 1;
      const effMag = isGunMode ? Math.round((skin.magSize || 12) + wLv * 2) : 12;
      const effCrit = isGunMode ? Math.min(45, Math.round(((skin.critChance || 0.12) + wLv * 0.02) * 100)) : 12;

      const gunStatsHtml =
        isGunMode && skin.damageMult
          ? `
        <div class="gun-stats-grid">
          <div class="gun-stat-item">
            <div class="gun-stat-label"><span>DMG</span><span>${effDmg.toFixed(1)}x</span></div>
            <div class="gun-stat-track"><div class="gun-stat-bar" style="width:${Math.min(100, Math.round((effDmg / 4.2) * 100))}%;"></div></div>
          </div>
          <div class="gun-stat-item">
            <div class="gun-stat-label"><span>RATE</span><span>${effRate.toFixed(1)}x</span></div>
            <div class="gun-stat-track"><div class="gun-stat-bar" style="width:${Math.min(100, Math.round((effRate / 2.6) * 100))}%;"></div></div>
          </div>
          <div class="gun-stat-item">
            <div class="gun-stat-label"><span>MAG</span><span>${effMag} rd</span></div>
            <div class="gun-stat-track"><div class="gun-stat-bar" style="width:${Math.min(100, Math.round((effMag / 70) * 100))}%;"></div></div>
          </div>
        </div>
        <div class="gun-ability-row">
          <span>${skin.ability || 'Standard'} &bull; Crit ${effCrit}%</span>
          <span>Lv.${wLv + 1}/6</span>
        </div>
      `
          : '';

      const card = document.createElement('div');
      card.className = `skin-card${isSelected ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="skin-preview-box">
          <canvas class="skin-preview-canvas"></canvas>
        </div>
        <div class="skin-info-row">
          <div>
            <div class="skin-name">${skin.name}</div>
            <div class="skin-desc">${skin.desc}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
            <span class="skin-tier-pill ${tierCls}">${tierRaw}</span>
            ${isSelected ? '<span class="skin-equipped-pill">EQUIPPED</span>' : ''}
          </div>
        </div>
        ${gunStatsHtml}
        <div class="skin-actions"></div>
      `;

      const actionsEl = card.querySelector('.skin-actions');
      if (unlocked) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isSelected ? 'btn-secondary' : 'btn-primary';
        btn.disabled = isSelected;
        btn.innerHTML = isSelected
          ? `<span class="icon">${ICONS.check}</span><span>Equipped</span>`
          : `<span>Equip ${isGunMode ? 'Gun' : 'Skin'}</span>`;
        btn.addEventListener('click', () => {
          audio.playTap();
          storage.selectSkin(modeId, skin.id);
          if (this.skinsReturnTo === 'game' && this.gameState && this.gameState.modeId === modeId) {
            this.applySkinToActiveGame();
          }
          this.renderSkinPicker(modeId);
          this.showToast(`${skin.name} equipped!`);
        });
        actionsEl.appendChild(btn);

        if (isGunMode) {
          const upBtn = document.createElement('button');
          upBtn.type = 'button';
          upBtn.className = 'gun-upgrade-btn';
          if (wUpgradeCost === null) {
            upBtn.disabled = true;
            upBtn.innerHTML = `<span class="icon">${ICONS.sparkles}</span><span>MAX LV</span>`;
          } else {
            upBtn.innerHTML = `<span class="icon">${ICONS.coin}</span><span>Upgrade ${wUpgradeCost}</span>`;
            upBtn.addEventListener('click', () => {
              audio.playTap();
              const res = storage.upgradeWeapon(skin.id);
              if (res.ok) {
                audio.playPowerUp();
                storage.selectSkin(modeId, skin.id);
                if (this.skinsReturnTo === 'game' && this.gameState && this.gameState.modeId === modeId) {
                  this.applySkinToActiveGame();
                }
                this.renderSkinPicker(modeId);
                this.showToast(`${skin.name} upgraded to Lv.${res.newLevel + 1}!`);
              } else {
                audio.playInvalid();
                this.showToast(`Need ${wUpgradeCost} coins!`);
              }
            });
          }
          actionsEl.appendChild(upBtn);
        }
      } else {
        const coinBtn = document.createElement('button');
        coinBtn.type = 'button';
        coinBtn.className = 'btn-primary';
        coinBtn.innerHTML = `<span class="icon">${ICONS.coin}</span><span>Unlock ${price}</span>`;
        coinBtn.addEventListener('click', () => {
          audio.playTap();
          if (storage.spendCoins(price)) {
            storage.unlockSkin(skin.id);
            storage.selectSkin(modeId, skin.id);
            if (this.skinsReturnTo === 'game' && this.gameState && this.gameState.modeId === modeId) {
              this.applySkinToActiveGame();
            }
            audio.playCoin();
            this.renderSkinPicker(modeId);
            this.showToast(`${skin.name} unlocked!`);
          } else {
            this.showToast(`Need ${price} coins!`);
          }
        });
        actionsEl.appendChild(coinBtn);

        const reqAds = storage.getRequiredAdsForSkin(skin, isGunMode);
        if (adsOn && reqAds > 0) {
          const watched = storage.getAdUnlockCount(skin.id);
          const pct = Math.min(100, Math.round((watched / reqAds) * 100));
          const left = Math.max(0, reqAds - watched);

          const adWrap = document.createElement('div');
          adWrap.className = 'gm-ad-unlock-wrap';
          adWrap.innerHTML = `
            <div class="gm-ad-unlock-meta">
              <span>${tierRaw} UNLOCK</span>
              <strong>${watched} / ${reqAds} Ads</strong>
            </div>
            <div class="gm-ad-unlock-track"><div class="gm-ad-unlock-fill" style="width:${pct}%;"></div></div>
          `;

          const adBtn = document.createElement('button');
          adBtn.type = 'button';
          adBtn.className = 'btn-accent';
          adBtn.innerHTML = `<span class="icon">${ICONS.adTv}</span><span>Watch Ad (${watched}/${reqAds}) &bull; ${left} left</span>`;
          adBtn.addEventListener('click', async () => {
            audio.playTap();
            const res = await adsBridge.showRewardedDetailed(`skin_unlock_${skin.id}`);
            if (res.earned) {
              const nextCount = storage.incrementAdUnlock(skin.id);
              if (nextCount >= reqAds) {
                storage.unlockSkin(skin.id);
                storage.selectSkin(modeId, skin.id);
                if (this.skinsReturnTo === 'game' && this.gameState && this.gameState.modeId === modeId) {
                  this.applySkinToActiveGame();
                }
                audio.playJackpot();
                this.renderSkinPicker(modeId);
                this.showCoinCongrats({
                  amount: 0,
                  title: `${skin.name} Unlocked!`,
                  subtitle: `Equipped automatically for ${mode.shortName}!`,
                  badge: `${tierRaw} ${isGunMode ? 'WEAPON' : 'SKIN'}`,
                });
                pushNotificationRecord(
                  {
                    type: 'achievement',
                    title: `Unlocked ${skin.name}`,
                    message: `You completed ${reqAds} ads and unlocked ${skin.name} in ${mode.name}!`,
                    targetScreen: 'game-details',
                    targetModeId: modeId,
                    read: false,
                  },
                  (unread) => this.syncUnreadNotificationsBadge(unread)
                ).catch(() => {});
              } else {
                audio.playCoin();
                this.renderSkinPicker(modeId);
                this.showToast(`Progress saved: ${nextCount}/${reqAds} Ads for ${skin.name}!`);
              }
            } else if (res.status === 'skipped') {
              this.showToast('Ad skipped — watch the full video for progress.');
            } else if (res.status === 'busy') {
              this.showToast('Please wait — ad is already loading.');
            } else {
              this.showToast('No Ads Available. Try Again Later.');
            }
          });
          adWrap.appendChild(adBtn);
          actionsEl.appendChild(adWrap);
        }
      }

      list.appendChild(card);
      const cvs = card.querySelector('canvas');
      this.previewCanvases.push({ canvas: cvs, modeId, skinId: skin.id });
    }
    this.previewAccum = 0.05;
  }

  applySkinToActiveGame() {
    const st = this.gameState;
    if (!st) return;
    const mode = getModeById(st.modeId);
    const skinId = storage.data.selectedSkin[st.modeId] || mode.skins[0].id;
    const skin = getSkinById(st.modeId, skinId);
    st.skinId = skinId;
    const gameScreen = $('screen-game');
    if (gameScreen) {
      gameScreen.setAttribute('data-light-theme', skin.isLight ? 'true' : 'false');
    }
    if (st.modeId === 'gunblaster') {
      applyGunWeaponProfile(st, skin, storage.getWeaponLevel(skinId));
      this.updateArcadeHud();
    }
    const gameShopBtn = $('btn-game-shop');
    if (gameShopBtn) {
      const isGun = st.modeId === 'gunblaster';
      const iconHtml = isGun ? ICONS.gun : ICONS.bolt;
      const labelText = isGun ? 'Guns' : 'Upgrade';
      gameShopBtn.innerHTML = `<span class="icon">${iconHtml}</span><span>${labelText}</span>`;
    }
    this.updateActionButtons();
  }

  // -------------------------
  // GAMEPLAY
  // -------------------------
  async startLevel(modeId, level, isDailyChallenge = false) {
    if (modeId === 'ludo') {
      return this.startLudoMatch(storage.data.ludoSeats, level);
    }
    if (modeId === 'barahtani' || modeId === 'teentani') {
      return this.startTaniMatch(modeId);
    }
    const mode = getModeById(modeId);
    const group = gameManager.getEngineGroup(modeId);
    const alreadyLoaded = gameManager.isLoaded(modeId);
    try {
      if (!alreadyLoaded) {
        this.showGameLoader(mode.name, 12, `Initializing ${mode.name}...`);
      }
      const mod = await gameManager.loadGame(modeId, {
        performanceMode: Boolean(storage.data.settings.performanceMode),
        onProgress: (pct, msg) => {
          if (!alreadyLoaded) this.showGameLoader(mode.name, pct, msg);
        },
      });
      bindEngineExports(group, mod);
      if (!alreadyLoaded) this.hideGameLoader();
    } catch (err) {
      this.showGameLoader(
        mode.name,
        0,
        err?.message || 'Unable to load game engine. Tap Retry.',
        true,
        () => this.startLevel(modeId, level, isDailyChallenge)
      );
      return;
    }

    if (this.gameState?.modeId === 'gunblaster') {
      this.gameState.firing = false;
    }
    this.candyDragStart = null;
    this.swipe2048Start = null;
    this.swPointer = null;
    this.closeModal();
    this.confetti.stop();
    this.renderer.clearEffects();
    this.applyRuntimePreferences();
    adsBridge.resetWinRewardedFlag();

    this.activeModeId = modeId;
    storage.recordRecentlyPlayed(modeId, level);
    if (!isDailyChallenge) {
      storage.setCurrentLevel(modeId, level);
    }
    const activeBoosters = storage.consumeRunBoostersForStart(modeId);

    const skinId = storage.data.selectedSkin[modeId] || mode.skins[0].id;
    const skin = getSkinById(modeId, skinId);

    const sortUndoLv = storage.getUpgradeLevel('sort_undo');

    if (modeId === 'screw') {
      const sc = generateScrewLevel(level);
      const screwSlotLv = storage.getUpgradeLevel('screw_slot');
      this.gameState = {
        modeId: 'screw',
        skinId,
        level,
        plates: sc.plates,
        screws: sc.screws,
        activeBoxes: sc.activeBoxes,
        boxQueue: sc.boxQueue,
        buffer: [],
        bufferMax: SCREW_BUFFER_BASE + screwSlotLv,
        parMoves: sc.parMoves,
        movesCount: 0,
        undoStack: [],
        undosLeft: 5 + sortUndoLv * 2,
        extraTubeUsed: false,
        activeScrewAnims: [],
        visualScrewAnims: [],
        boxSlideAnims: [0, 0],
        fallingPlates: [],
        screwShakes: {},
        bufferShake: 0,
        hintScrewIdx: -1,
        won: false,
        lost: false,
        colorBlind: storage.data.settings.colorBlind,
        revealed: [],
      };
    } else if (modeId === 'candy') {
      const cg = generateCandyLevel(level);
      const candyMovesLv = storage.getUpgradeLevel('candy_moves');
      const candyPowerLv = storage.getUpgradeLevel('candy_power');
      const startMoves = cg.movesLeft + candyMovesLv * 2;
      if (candyPowerLv > 0) {
        const normalCells = [];
        for (let r = 0; r < CANDY_SIZE; r++) {
          for (let c = 0; c < CANDY_SIZE; c++) {
            if (cg.board[r][c] && cg.board[r][c].special === 'none') {
              normalCells.push(cg.board[r][c]);
            }
          }
        }
        const specials =
          candyPowerLv >= 5
            ? ['color_bomb', 'striped_h']
            : candyPowerLv >= 3
            ? ['striped_h', 'striped_v']
            : ['striped_h'];
        for (const sp of specials) {
          if (normalCells.length === 0) break;
          const idx = Math.floor(Math.random() * normalCells.length);
          const picked = normalCells.splice(idx, 1)[0];
          picked.special = sp;
        }
      }
      this.gameState = {
        modeId: 'candy',
        skinId,
        level,
        board: cg.board,
        numColors: cg.numColors,
        movesLeft: startMoves,
        maxMoves: startMoves,
        score: 0,
        scoreMult: 1 + candyMovesLv * 0.15,
        targetScore: cg.targetScore,
        collectGoals: cg.collectGoals,
        jellyLeft: cg.jellyLeft,
        totalJelly: cg.totalJelly,
        movesCount: 0,
        undoStack: [],
        undosLeft: 0,
        selectedCell: null,
        swapAnim: null,
        fallAnim: null,
        cascadeCombo: 0,
        candyHint: null,
        hammerArmed: false,
        extraTubeUsed: false,
        won: false,
        lost: false,
        colorBlind: storage.data.settings.colorBlind,
        revealed: [],
      };
    } else if (modeId === 'blocks') {
      const bg = generateBlockLevel(level);
      const blockComboLv = storage.getUpgradeLevel('block_combo');
      this.gameState = {
        modeId: 'blocks',
        skinId,
        level,
        isDailyChallenge: Boolean(isDailyChallenge),
        board: bg.board,
        tray: bg.tray,
        rng: bg.rng,
        score: 0,
        scoreMult: 1 + blockComboLv * 0.2,
        lineClearCoins: blockComboLv * 3,
        targetScore: bg.targetScore,
        streak: 0,
        maxCombo: 0,
        movesCount: 0,
        undoStack: [],
        undosLeft: 5 + sortUndoLv * 2,
        selectedPieceIdx: -1,
        hoverAnchor: null,
        dragState: null,
        bombArmed: false,
        blockHint: null,
        extraTubeUsed: false,
        won: false,
        lost: false,
        colorBlind: storage.data.settings.colorBlind,
        revealed: [],
      };
    } else if (modeId === 'flow') {
      const fg = generateFlowLevel(level);
      const flowCoinsLv = storage.getUpgradeLevel('flow_coins');
      const paths = {};
      for (const p of fg.pairs) paths[p.colorId] = [];
      this.gameState = {
        modeId: 'flow',
        skinId,
        level,
        size: fg.size,
        pairs: fg.pairs,
        paths,
        pairCoins: flowCoinsLv * 2,
        rewardedPairs: {},
        parMoves: fg.parMoves,
        movesCount: 0,
        undoStack: [],
        undosLeft: 5 + sortUndoLv * 2,
        activeFlowColor: null,
        flowHint: null,
        extraTubeUsed: false,
        won: false,
        lost: false,
        colorBlind: storage.data.settings.colorBlind,
        revealed: [],
      };
    } else if (modeId === 'cube2048') {
      const g2 = generate2048Level(level);
      const c2048Lv = storage.getUpgradeLevel('c2048_start');
      if (c2048Lv > 0) {
        const empty = [];
        for (let r = 0; r < g2.board.length; r++) {
          for (let c = 0; c < g2.board[r].length; c++) {
            if (!g2.board[r][c]) empty.push([r, c]);
          }
        }
        if (empty.length > 0) {
          const [r, c] = empty[Math.floor(Math.random() * empty.length)];
          const bonusVal = c2048Lv >= 4 ? 32 : c2048Lv >= 2 ? 16 : 8;
          g2.board[r][c] = { val: bonusVal, spawnScale: 1, popScale: 1 };
        }
      }
      this.gameState = {
        modeId: 'cube2048',
        skinId,
        level,
        board: g2.board,
        targetTile: g2.targetTile,
        targetScore: g2.targetScore,
        score: 0,
        scoreMult: 1 + c2048Lv * 0.18,
        maxTile: getMaxTile2048(g2.board),
        movesCount: 0,
        undoStack: [],
        undosLeft: 5 + sortUndoLv * 2,
        slideAnim: null,
        hammerArmed: false,
        hint2048: null,
        extraTubeUsed: false,
        won: false,
        lost: false,
        colorBlind: storage.data.settings.colorBlind,
        revealed: [],
      };
    } else if (modeId === 'statewar') {
      const sw = generateStateWarLevel(level);
      const swSurgeLv = storage.getUpgradeLevel('sw_surge');
      const swStartLv = storage.getUpgradeLevel('sw_start');
      const playerSpeedMult = 1 + swSurgeLv * 0.22;
      if (swSurgeLv > 0) {
        sw.config.playerRegenMult *= 1 + swSurgeLv * 0.14;
      }
      const startBonus = swStartLv * 10;
      if (startBonus > 0) {
        for (const s of sw.states) {
          if (s.owner === 1) s.troops += startBonus;
        }
      }
      this.gameState = {
        modeId: 'statewar',
        skinId,
        level,
        states: sw.states,
        config: sw.config,
        boundsPoly: sw.boundsPoly,
        mapArtifacts: sw.mapArtifacts || [],
        playerSpeedMult,
        swSurgeLv,
        playerTickAccum: 0,
        artifactSpeedTimer: 0,
        artifactRegenTimer: 0,
        artifactsClaimed: 0,
        marches: [],
        streams: [],
        selectedStateId: null,
        dragFromId: null,
        dragHoverId: null,
        dragPos: null,
        zoom: 1,
        panX: 0,
        panY: 0,
        elapsedSec: 0,
        hudSyncAccum: 0,
        aiTimer: 2.4,
        aiTurnCursor: 0,
        speedMult: 1,
        captureStreak: 0,
        captureStreakTimer: 0,
        stateWarHint: null,
        movesCount: 0,
        undoStack: [],
        undosLeft: 0,
        extraTubeUsed: false,
        won: false,
        lost: false,
        colorBlind: storage.data.settings.colorBlind,
        revealed: [],
      };
    } else if (modeId === 'agario') {
      const agBoostLv = storage.getUpgradeLevel('ag_boost');
      const agStartLv = storage.getUpgradeLevel('ag_start');
      const agGrowthLv = storage.getUpgradeLevel('ag_growth');
      const ag = generateAgarioLevel(level, {
        speedMult: 1 + agBoostLv * 0.18,
        startBonus: agBoostLv * 14 + agStartLv * 24,
        boostEfficiency: 1 + agBoostLv * 0.15,
        growthMult: 1 + agGrowthLv * 0.22,
      });
      this.gameState = {
        ...ag,
        modeId: 'agario',
        skinId,
        elapsedSec: 0,
        hudSyncAccum: 0,
        agarioEatAudioCooldown: 0,
        snakeDashAudioCooldown: 0,
        agarioDrag: { active: false, startX: 0, startY: 0, curX: 0, curY: 0, pointerId: null },
        agarioLeaderboard: [],
        agarioHintTarget: null,
        lastTapAt: 0,
        lastTapX: 0,
        lastTapY: 0,
        movesCount: 0,
        undoStack: [],
        undosLeft: 0,
        extraTubeUsed: false,
        winModalShown: false,
        loseModalShown: false,
        colorBlind: storage.data.settings.colorBlind,
        revealed: [],
      };
      this.gameState.agarioLeaderboard = getAgarioStats(this.gameState).leaderboard;
    } else if (modeId === 'gunblaster') {
      const gunPowerLv = storage.getUpgradeLevel('gun_power');
      const gunBountyLv = storage.getUpgradeLevel('gun_bounty');
      const weaponLv = storage.getWeaponLevel(skinId);
      const gb = generateGunLevel(level, gunPowerLv, skin, weaponLv, gunBountyLv);
      gb.damageBoostMult = activeBoosters.dmgBoost ? 1.25 : 1.0;
      this.gameState = {
        ...gb,
        modeId: 'gunblaster',
        skinId,
        isDailyChallenge: false,
        elapsedSec: 0,
        hudSyncAccum: 0,
        gunHitSfxCooldown: 0,
        movesCount: 0,
        undoStack: [],
        undosLeft: 0,
        extraTubeUsed: false,
        winModalShown: false,
        loseModalShown: false,
        colorBlind: storage.data.settings.colorBlind,
        revealed: [],
      };
    } else if (modeId === 'arrows') {
      const ar = generateArrowLevel(level, isDailyChallenge);
      const arrowShieldLv = storage.getUpgradeLevel('arrow_shield');
      ar.maxMistakes = (ar.maxMistakes || 3) + arrowShieldLv;
      ar.undosLeft = (ar.undosLeft || 5) + sortUndoLv * 2;
      if (ar.timeLeft > 0 && arrowShieldLv > 0) {
        ar.timeLeft += arrowShieldLv * 10;
        ar.maxTime = (ar.maxTime || ar.timeLeft) + arrowShieldLv * 10;
      }
      this.gameState = {
        ...ar,
        modeId: 'arrows',
        skinId,
        isDailyChallenge: Boolean(isDailyChallenge),
        elapsedSec: 0,
        hudSyncAccum: 0,
        extraTubeUsed: false,
        winModalShown: false,
        loseModalShown: false,
        colorBlind: storage.data.settings.colorBlind,
        revealed: [],
      };
    } else {
      const generated = generateLevel(modeId, level);
      const revealed = generated.tubes.map((t) =>
        t.map((_, idx) => modeId !== 'mystery' || idx === t.length - 1)
      );
      const sortTimerLv = storage.getUpgradeLevel('sort_timer');
      const maxTime = modeId === 'timerush' ? getTimeRushDuration(generated.numColors) + sortTimerLv * 12 : 0;

      this.gameState = {
        modeId,
        skinId,
        level,
        tubes: generated.tubes,
        revealed,
        parMoves: generated.parMoves,
        numColors: generated.numColors,
        movesCount: 0,
        selectedTube: -1,
        selectAnim: 0,
        undoStack: [],
        undosLeft: 5 + sortUndoLv * 2,
        winCoinMult: 1 + sortTimerLv * 0.12,
        extraTubeUsed: false,
        activeAnim: null,
        shakes: {},
        bounces: {},
        flips: {},
        hint: null,
        won: false,
        lost: false,
        colorBlind: storage.data.settings.colorBlind,
        // Time Rush
        maxTime,
        timeLeft: maxTime,
        combo: 0,
        lastCompleteAt: 0,
      };
    }

    const gameScreen = $('screen-game');
    gameScreen.setAttribute('data-light-theme', skin.isLight ? 'true' : 'false');
    gameScreen.setAttribute('data-fullscreen-mode', modeId === 'statewar' ? 'statewar' : 'default');
    $('game-level-title').textContent = isDailyChallenge ? 'Daily Challenge' : `Level ${level}`;
    $('game-mode-label').textContent = mode.name;

    const timerWrap = $('timer-bar-wrap');
    if (modeId === 'timerush') {
      timerWrap.classList.add('visible');
      this.updateTimerBar();
    } else {
      timerWrap.classList.remove('visible');
    }

    const candyHud = $('candy-hud');
    if (
      modeId === 'candy' ||
      modeId === 'blocks' ||
      modeId === 'flow' ||
      modeId === 'ludo' ||
      modeId === 'cube2048' ||
      modeId === 'statewar' ||
      modeId === 'agario' ||
      modeId === 'gunblaster' ||
      modeId === 'arrows'
    ) {
      candyHud.classList.add('visible');
      candyHud.innerHTML = '';
      this.updateArcadeHud();
    } else {
      candyHud.classList.remove('visible');
    }

    $('btn-skip-level').style.display = modeId === 'ludo' || isDailyChallenge ? 'none' : 'inline-flex';
    $('btn-reveal-all').style.display = modeId === 'mystery' ? 'flex' : 'none';
    $('btn-undo').style.display =
      modeId === 'candy' ||
      modeId === 'ludo' ||
      modeId === 'statewar' ||
      modeId === 'agario' ||
      modeId === 'gunblaster'
        ? 'none'
        : 'flex';
    $('btn-candy-hammer').style.display =
      modeId === 'candy' || modeId === 'blocks' || modeId === 'cube2048' ? 'flex' : 'none';
    $('btn-ludo-setup').style.display = modeId === 'ludo' ? 'flex' : 'none';
    $('btn-ludo-roll').style.display = modeId === 'ludo' ? 'flex' : 'none';
    $('btn-agario-split').style.display = modeId === 'agario' ? 'flex' : 'none';
    $('btn-agario-eject').style.display = 'none';
    $('btn-hint').style.display = modeId === 'ludo' ? 'none' : 'flex';
    $('btn-extra-tube').style.display =
      modeId === 'flow' || modeId === 'ludo' || modeId === 'statewar' ? 'none' : 'flex';

    const gameShopBtn = $('btn-game-shop');
    if (gameShopBtn) {
      const isGun = modeId === 'gunblaster';
      const iconHtml = isGun ? ICONS.gun : ICONS.bolt;
      const labelText = isGun ? 'Guns' : 'Upgrade';
      gameShopBtn.innerHTML = `<span class="icon">${iconHtml}</span><span>${labelText}</span>`;
    }

    this.syncCoinsUI();
    this.updateActionButtons();
    this.navigateTo('game');
    window.requestAnimationFrame(() => this.renderer.resize());
  }

  formatTaniDuration(totalSec) {
    const s = Math.max(0, Math.floor(totalSec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  getTaniPrefs(modeId) {
    if (!this.taniPrefs) {
      try {
        const raw = localStorage.getItem('gm_tani_prefs_v1');
        this.taniPrefs = raw ? JSON.parse(raw) : {};
      } catch (_) {
        this.taniPrefs = {};
      }
    }
    const profName = storage.getPlayerProfile?.().name || 'You';
    const def = modeId === 'barahtani'
      ? {
          twoPlayer: false,
          difficulty: 'medium',
          setupMode: 'pre_placed',
          forcedCapture: true,
          multiJumpEnabled: true,
          p1Name: profName,
          p2Name: 'Player 2',
        }
      : {
          twoPlayer: false,
          difficulty: 'medium',
          boardVariant: 'classic_diagonal',
          centerRestrictedFirstTurn: false,
          allowWinDuringPlacement: true,
          p1Name: profName,
          p2Name: 'Player 2',
        };
    return { ...def, ...(this.taniPrefs[modeId] || {}) };
  }

  saveTaniPrefs(modeId, prefs) {
    this.taniPrefs = this.taniPrefs || {};
    this.taniPrefs[modeId] = { ...prefs };
    try {
      localStorage.setItem('gm_tani_prefs_v1', JSON.stringify(this.taniPrefs));
    } catch (_) {}
  }

  loadTaniStats() {
    const blank = () => ({ total: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0, vsBot: 0, vsFriend: 0 });
    try {
      const raw = localStorage.getItem('gm_tani_stats_v1');
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        barahtani: { ...blank(), ...(parsed.barahtani || {}) },
        teentani: { ...blank(), ...(parsed.teentani || {}) },
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, 20) : [],
      };
    } catch (_) {
      return { barahtani: blank(), teentani: blank(), history: [] };
    }
  }

  recordTaniMatchResult(modeId, st, outcome) {
    const data = this.loadTaniStats();
    const bucket = data[modeId] || (data[modeId] = { total: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0, vsBot: 0, vsFriend: 0 });
    bucket.total += 1;
    if (st.twoPlayer) bucket.vsFriend += 1;
    else bucket.vsBot += 1;
    if (outcome === 'p1_win') {
      bucket.wins += 1;
      bucket.streak += 1;
      bucket.bestStreak = Math.max(bucket.bestStreak, bucket.streak);
    } else if (outcome === 'p2_win') {
      bucket.losses += 1;
      bucket.streak = 0;
    } else {
      bucket.draws += 1;
    }
    const winnerName = outcome === 'draw'
      ? 'Draw'
      : outcome === 'p1_win'
      ? (st.p1Name || 'You')
      : (st.twoPlayer ? (st.p2Name || 'Player 2') : `Bot (${(st.difficulty || 'medium').toUpperCase()})`);
    data.history.unshift({
      modeId,
      twoPlayer: Boolean(st.twoPlayer),
      difficulty: st.difficulty || 'medium',
      outcome,
      winnerName,
      durationSec: Math.round(st.elapsedSec || 0),
      moves: st.tani?.totalMoves || 0,
      ts: Date.now(),
    });
    data.history = data.history.slice(0, 20);
    try {
      localStorage.setItem('gm_tani_stats_v1', JSON.stringify(data));
    } catch (_) {}
  }

  syncTaniHeaderLabel() {
    const st = this.gameState;
    if (!st || (st.modeId !== 'barahtani' && st.modeId !== 'teentani')) return;
    const isBarah = st.modeId === 'barahtani';
    const phase = st.tani?.phase === 'placement' ? 'Place' : 'Move';
    const modeTag = st.twoPlayer ? '2P' : (st.difficulty || 'medium').toUpperCase();
    $('game-level-title').textContent = isBarah ? 'Barah Tani' : 'Teen Tani';
    $('game-mode-label').textContent = `${phase} • ${modeTag} • ${this.formatTaniDuration(st.elapsedSec || 0)}`;
  }

  async startTaniMatch(modeId, options = null) {
    if (window.GameBridge && typeof window.GameBridge.openTaniMasters === 'function') {
      window.GameBridge.openTaniMasters(modeId === 'teentani' ? 'teen_tani' : 'barah_tani');
      return;
    }
    const mode = getModeById(modeId);
    const alreadyLoaded = gameManager.isLoaded(modeId);
    try {
      if (!alreadyLoaded) this.showGameLoader(mode.name, 12, `Loading ${mode.name}...`);
      const mod = await gameManager.loadGame(modeId, {
        performanceMode: Boolean(storage.data.settings.performanceMode),
        onProgress: (pct, msg) => {
          if (!alreadyLoaded) this.showGameLoader(mode.name, pct, msg);
        },
      });
      bindEngineExports('tani', mod);
      if (!alreadyLoaded) this.hideGameLoader();
    } catch (err) {
      this.showGameLoader(
        mode.name,
        0,
        err?.message || `Unable to load ${mode.name}.`,
        true,
        () => this.startTaniMatch(modeId, options)
      );
      return;
    }

    this.closeModal();
    this.confetti.stop();
    this.renderer.clearEffects();
    adsBridge.resetWinRewardedFlag();

    this.activeModeId = modeId;
    storage.recordRecentlyPlayed(modeId, 1);

    const prevOpts = this.getTaniPrefs(modeId);
    const merged = { ...prevOpts, ...(options || {}) };
    merged.p1Name = String(merged.p1Name || 'You').trim().slice(0, 18) || 'You';
    merged.p2Name = String(merged.p2Name || 'Player 2').trim().slice(0, 18) || 'Player 2';
    this.saveTaniPrefs(modeId, merged);

    const tani = modeId === 'barahtani'
      ? createBarahInitialState({
          setupMode: merged.setupMode,
          forcedCapture: merged.forcedCapture,
          multiJumpEnabled: merged.multiJumpEnabled,
        })
      : createTeenInitialState({
          boardVariant: merged.boardVariant,
          centerRestrictedFirstTurn: merged.centerRestrictedFirstTurn,
          allowWinDuringPlacement: merged.allowWinDuringPlacement,
        });

    const skinId = storage.data.selectedSkin[modeId] || mode.skins[0].id;
    const skin = getSkinById(modeId, skinId);

    this.gameState = {
      modeId,
      skinId,
      level: 1,
      tani,
      twoPlayer: Boolean(merged.twoPlayer),
      difficulty: merged.difficulty || 'medium',
      p1Name: merged.p1Name,
      p2Name: merged.p2Name,
      elapsedSec: 0,
      lastTimerShown: -1,
      selectedNode: -1,
      legalTargets: [],
      forcedCaptureFrom: [],
      hintMove: null,
      moveAnim: null,
      aiThinking: false,
      aiThinkTimer: 0,
      undoStack: [],
      undosLeft: 99,
      movesCount: 0,
      won: false,
      lost: false,
      revealed: [],
    };
    this.refreshTaniHighlights();

    const gameScreen = $('screen-game');
    gameScreen.setAttribute('data-light-theme', skin.isLight ? 'true' : 'false');
    this.syncTaniHeaderLabel();
    $('timer-bar-wrap').classList.remove('visible');
    $('candy-hud').classList.add('visible');

    $('btn-skip-level').style.display = 'none';
    $('btn-reveal-all').style.display = 'none';
    $('btn-undo').style.display = 'flex';
    $('btn-candy-hammer').style.display = 'none';
    $('btn-ludo-setup').style.display = 'flex';
    $('btn-ludo-roll').style.display = 'none';
    $('btn-agario-split').style.display = 'none';
    $('btn-agario-eject').style.display = 'none';
    $('btn-hint').style.display = 'flex';
    $('btn-extra-tube').style.display = 'none';

    const gameShopBtn = $('btn-game-shop');
    if (gameShopBtn) {
      gameShopBtn.innerHTML = `<span class="icon">${ICONS.palette}</span><span>Themes</span>`;
    }

    this.syncCoinsUI();
    this.updateArcadeHud();
    this.updateActionButtons();
    this.navigateTo('game');
    window.requestAnimationFrame(() => this.renderer.resize());
  }

  refreshTaniHighlights() {
    const st = this.gameState;
    if (!st || (st.modeId !== 'barahtani' && st.modeId !== 'teentani')) return;
    const gs = st.tani;
    const isBarah = st.modeId === 'barahtani';
    if (!gs || gs.outcome !== 'ongoing') {
      st.legalTargets = [];
      st.forcedCaptureFrom = [];
      return;
    }
    if (isBarah) {
      const legal = barahLegalMoves(gs);
      const caps = legal.filter((m) => m.captured >= 0);
      const capSet = [...new Set(caps.map((m) => m.from))];
      st.forcedCaptureFrom = gs.phase === 'movement' && gs.rules.forcedCapture ? capSet : [];
      if (gs.chainPieceIndex !== null) {
        st.selectedNode = gs.chainPieceIndex;
        st.legalTargets = legal.filter((m) => m.from === gs.chainPieceIndex);
      } else if (gs.phase === 'placement') {
        st.legalTargets = legal;
      } else if (st.selectedNode >= 0) {
        st.legalTargets = barahLegalMovesForPiece(gs, st.selectedNode);
      } else {
        st.legalTargets = [];
      }
    } else {
      st.forcedCaptureFrom = [];
      if (gs.phase === 'placement') {
        st.legalTargets = teenLegalMoves(gs);
      } else if (st.selectedNode >= 0) {
        st.legalTargets = teenLegalMovesForPiece(gs, st.selectedNode);
      } else {
        st.legalTargets = [];
      }
    }
  }

  handleTaniTap(px, py) {
    const st = this.gameState;
    if (!st || (st.modeId !== 'barahtani' && st.modeId !== 'teentani')) return;
    const gs = st.tani;
    if (!gs || gs.outcome !== 'ongoing' || st.moveAnim || st.aiThinking) return;
    if (!st.twoPlayer && gs.currentPlayer === 2) return;

    const node = this.renderer.getTaniHitNode(px, py, st);
    if (node < 0) return;
    const isBarah = st.modeId === 'barahtani';

    if (gs.phase === 'placement') {
      const legal = isBarah ? barahLegalMoves(gs) : teenLegalMoves(gs);
      const move = legal.find((m) => m.to === node);
      if (move) {
        this.commitTaniMove(move);
      } else {
        audio.playInvalid();
      }
      return;
    }

    // Chain capture lock in Barah Tani
    if (isBarah && gs.chainPieceIndex !== null) {
      const move = st.legalTargets.find((m) => m.to === node);
      if (move) {
        this.commitTaniMove(move);
      } else {
        audio.playInvalid();
      }
      return;
    }

    // Execute move if tapping a highlighted target
    if (st.selectedNode >= 0) {
      const move = st.legalTargets.find((m) => m.to === node);
      if (move) {
        this.commitTaniMove(move);
        return;
      }
    }

    // Otherwise select own bead
    if (gs.board[node] === gs.currentPlayer) {
      const moves = isBarah
        ? barahLegalMovesForPiece(gs, node)
        : teenLegalMovesForPiece(gs, node);
      if (moves.length === 0) {
        audio.playInvalid();
        if (isBarah && st.forcedCaptureFrom.length > 0) {
          this.showToast('Capture is forced! Tap a glowing golden bead.');
        } else {
          this.showToast('No open moves for this bead.');
        }
        return;
      }
      st.selectedNode = node;
      st.legalTargets = moves;
      audio.playPick();
    } else if (st.selectedNode >= 0) {
      st.selectedNode = -1;
      st.legalTargets = [];
    }
  }

  commitTaniMove(move) {
    const st = this.gameState;
    if (!st) return;
    const isBarah = st.modeId === 'barahtani';
    const prevPlayer = st.tani.currentPlayer;
    st.undoStack.push({
      tani: JSON.parse(JSON.stringify(st.tani)),
      selectedNode: st.selectedNode,
    });
    if (st.undoStack.length > 60) st.undoStack.shift();

    const next = isBarah ? applyBarahMove(st.tani, move) : applyTeenMove(st.tani, move);
    if (next === st.tani) return;

    const isCap = isBarah && move.captured >= 0;
    st.tani = next;
    st.hintMove = null;
    st.movesCount = next.totalMoves;
    st.selectedNode = -1;
    st.legalTargets = [];
    st.moveAnim = {
      isPlacement: move.isPlacement,
      from: move.from,
      to: move.to,
      captured: move.captured ?? -1,
      isCapture: isCap,
      player: prevPlayer,
      progress: 0,
      duration: isCap ? 0.34 : 0.22,
    };

    if (isCap) {
      audio.playLudoCapture();
      const mm = this.renderer.computeTaniMetrics(st.modeId);
      const cp = mm.nodeXY(move.captured);
      this.renderer.spawnSparkles(cp.x, cp.y, '#FFE600', 18);
      this.renderer.spawnShockwave(cp.x, cp.y, '#FFE600', 56);
    } else {
      audio.playDrop();
    }
    this.updateArcadeHud();
    this.updateActionButtons();
  }

  finishTaniMoveAnim() {
    const st = this.gameState;
    if (!st) return;
    const gs = st.tani;
    this.refreshTaniHighlights();
    this.updateArcadeHud();
    this.updateActionButtons();

    if (gs.outcome !== 'ongoing') {
      st.won = gs.outcome === 'p1_win';
      st.lost = gs.outcome === 'p2_win';
      this.openTaniResultModal(gs.outcome);
      return;
    }

    if (!st.twoPlayer && gs.currentPlayer === 2) {
      st.aiThinking = true;
      st.aiThinkTimer = st.tani.chainPieceIndex !== null ? 0.28 : 0.42;
      this.updateArcadeHud();
    }
  }

  openTaniResultModal(outcome) {
    const st = this.gameState;
    if (!st) return;
    const isBarah = st.modeId === 'barahtani';
    const gameName = isBarah ? 'Barah Tani' : 'Teen Tani';
    const isP1Win = outcome === 'p1_win';
    const isDraw = outcome === 'draw';
    const p1Name = st.p1Name || 'You';
    const p2Name = st.twoPlayer ? (st.p2Name || 'Player 2') : 'Bot';
    const p1Rem = st.tani.board.filter((v) => v === 1).length + (st.tani.p1InHand || 0);
    const p2Rem = st.tani.board.filter((v) => v === 2).length + (st.tani.p2InHand || 0);

    this.recordTaniMatchResult(st.modeId, st, outcome);

    let coinsEarned = 0;
    if (isP1Win && !st.twoPlayer) {
      const baseCoins = isBarah ? 60 : 40;
      const winMeta = storage.recordWin(st.modeId, 1, 3, baseCoins, true);
      coinsEarned = winMeta.finalCoins || baseCoins;
      gameManager.recordSession(st.modeId, 1, 'win', coinsEarned * 5, 3);
      audio.playLevelWin();
      this.confetti.start();
    } else if (isP1Win && st.twoPlayer) {
      audio.playLevelWin();
      this.confetti.start();
      gameManager.recordSession(st.modeId, 1, 'win', 100, 3);
    } else if (isDraw) {
      audio.playTap();
      gameManager.recordSession(st.modeId, 1, 'draw', 20, 1);
    } else {
      audio.playInvalid();
      gameManager.recordSession(st.modeId, 1, 'lose', 0, 0);
    }

    const title = isDraw
      ? 'Match Drawn!'
      : isP1Win
      ? `${p1Name} Wins!`
      : `${p2Name} Wins!`;
    const sub = st.tani.statusNote || `${gameName} • ${st.twoPlayer ? 'Local 2-Player' : `vs Bot (${(st.difficulty || 'medium').toUpperCase()})`}`;

    this.openModal(
      'tani-result',
      `
      <div class="modal-icon-badge ${isP1Win ? 'gold' : ''}"><span class="icon">${isP1Win ? ICONS.trophy : ICONS.gamepad}</span></div>
      <h2 class="modal-title">${escapeHtml(title)}</h2>
      <p class="modal-subtitle">${escapeHtml(sub)}</p>
      ${coinsEarned > 0 ? `<div class="reward-pill">+${coinsEarned} Coins</div>` : ''}
      <div class="tani-result-grid">
        <div class="tani-stat-box">
          <div class="tani-stat-val">${this.formatTaniDuration(st.elapsedSec || 0)}</div>
          <div class="tani-stat-lbl">Time</div>
        </div>
        <div class="tani-stat-box">
          <div class="tani-stat-val">${st.tani.totalMoves || 0}</div>
          <div class="tani-stat-lbl">Moves</div>
        </div>
        <div class="tani-stat-box">
          <div class="tani-stat-val">${p1Rem} : ${p2Rem}</div>
          <div class="tani-stat-lbl">Left</div>
        </div>
      </div>
      <div class="modal-actions">
        <button id="btn-tani-next" type="button" class="btn-primary">${outcome === 'p2_win' && !st.twoPlayer ? 'RETRY MATCH' : 'REMATCH'}</button>
        <button id="btn-tani-opts" type="button" class="btn-secondary">Match Setup</button>
        <button id="btn-tani-res-stats" type="button" class="btn-secondary">Stats &amp; History</button>
        <button id="btn-tani-home" type="button" class="btn-secondary">Home</button>
      </div>
      `
    );

    $('btn-tani-next').addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      this.confetti.stop();
      this.startTaniMatch(st.modeId);
    });
    $('btn-tani-opts').addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      this.confetti.stop();
      this.openTaniSetupModal(st.modeId);
    });
    $('btn-tani-res-stats').addEventListener('click', () => {
      audio.playTap();
      this.openTaniStatsModal(st.modeId);
    });
    $('btn-tani-home').addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      this.confetti.stop();
      this.navigateTo('home');
    });
  }

  openTaniTutorialModal(modeId) {
    const isBarah = modeId === 'barahtani';
    this.openModal(
      'tani-tutorial',
      `
      <button id="btn-tani-tut-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">${isBarah ? 'How to Play Barah Tani' : 'How to Play Teen Tani'}</h2>
      <div class="tani-scroll-body">
        ${isBarah ? `
        <div class="tani-hist-row"><div><div class="tani-hist-title">1. Board Setup</div><div class="tani-hist-sub">Choose Classic Pre-Placed (12 vs 12 with empty center) or Place Then Play (place all 12 beads one by one first).</div></div></div>
        <div class="tani-hist-row"><div><div class="tani-hist-title">2. Move &amp; Jump Capture</div><div class="tani-hist-sub">Slide one step along any connected line. Jump over an adjacent opponent bead into an empty spot behind it to capture it!</div></div></div>
        <div class="tani-hist-row"><div><div class="tani-hist-title">3. Multi-Jump Chains</div><div class="tani-hist-sub">If another jump is open from the landing spot, keep capturing in one turn or tap End Jump to pass.</div></div></div>
        <div class="tani-hist-row"><div><div class="tani-hist-title">4. Winning the Match</div><div class="tani-hist-sub">Capture all 12 rival beads or block every legal move of your opponent to win.</div></div></div>
        ` : `
        <div class="tani-hist-row"><div><div class="tani-hist-title">1. Place Your 3 Beads</div><div class="tani-hist-sub">Take turns placing all 3 glowing beads on empty spots of the 3x3 board.</div></div></div>
        <div class="tani-hist-row"><div><div class="tani-hist-title">2. Slide Along Lines</div><div class="tani-hist-sub">After all 6 beads are placed, slide one bead per turn to a connected neighboring spot.</div></div></div>
        <div class="tani-hist-row"><div><div class="tani-hist-title">3. Align Three in a Row</div><div class="tani-hist-sub">Line up all 3 beads horizontally, vertically, or diagonally (in Classic Diagonal mode) to win!</div></div></div>
        `}
      </div>
      <div class="modal-actions" style="margin-top:12px;">
        <button id="btn-tani-tut-back" type="button" class="btn-primary">BACK</button>
      </div>
      `
    );
    const goBack = () => {
      audio.playTap();
      if (this.currentScreen === 'game' && (this.activeModeId === 'barahtani' || this.activeModeId === 'teentani')) {
        this.closeModal();
      } else {
        this.openTaniSetupModal(modeId);
      }
    };
    $('btn-tani-tut-close').addEventListener('click', goBack);
    $('btn-tani-tut-back').addEventListener('click', goBack);
  }

  openTaniStatsModal(activeTab = 'all') {
    const data = this.loadTaniStats();
    const sumStats = (tab) => {
      if (tab === 'barahtani') return data.barahtani;
      if (tab === 'teentani') return data.teentani;
      return {
        total: data.barahtani.total + data.teentani.total,
        wins: data.barahtani.wins + data.teentani.wins,
        losses: data.barahtani.losses + data.teentani.losses,
        draws: data.barahtani.draws + data.teentani.draws,
        streak: Math.max(data.barahtani.streak, data.teentani.streak),
        bestStreak: Math.max(data.barahtani.bestStreak, data.teentani.bestStreak),
        vsBot: data.barahtani.vsBot + data.teentani.vsBot,
        vsFriend: data.barahtani.vsFriend + data.teentani.vsFriend,
      };
    };
    const renderTab = (tab) => {
      const s = sumStats(tab);
      const winPct = s.total > 0 ? Math.round((s.wins * 100) / s.total) : 0;
      const hist = tab === 'all' ? data.history : data.history.filter((h) => h.modeId === tab);
      const histHtml = hist.length === 0
        ? `<div class="tani-hist-row" style="justify-content:center;"><div class="tani-hist-sub">No matches played yet. Start a match!</div></div>`
        : hist.map((h) => {
            const cls = h.outcome === 'p1_win' ? 'win' : h.outcome === 'p2_win' ? 'loss' : 'draw';
            const lbl = h.outcome === 'p1_win' ? 'WIN' : h.outcome === 'p2_win' ? 'LOSS' : 'DRAW';
            const gameLbl = h.modeId === 'barahtani' ? 'Barah Tani' : 'Teen Tani';
            const oppLbl = h.twoPlayer ? 'Local 2P' : `Bot (${String(h.difficulty).toUpperCase()})`;
            return `
              <div class="tani-hist-row">
                <div>
                  <div class="tani-hist-title">${escapeHtml(gameLbl)} &bull; ${escapeHtml(oppLbl)}</div>
                  <div class="tani-hist-sub">${escapeHtml(h.winnerName)} &bull; ${h.moves} moves &bull; ${this.formatTaniDuration(h.durationSec)}</div>
                </div>
                <span class="tani-badge ${cls}">${lbl}</span>
              </div>
            `;
          }).join('');

      this.openModal(
        'tani-stats',
        `
        <button id="btn-tani-stats-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
        <h2 class="modal-title">Stats &amp; History</h2>
        <div class="ludo-preset-grid" style="margin-top:8px;">
          <button type="button" class="ludo-preset-chip${tab === 'all' ? ' active' : ''}" data-ts-tab="all">All</button>
          <button type="button" class="ludo-preset-chip${tab === 'barahtani' ? ' active' : ''}" data-ts-tab="barahtani">12 Tani</button>
          <button type="button" class="ludo-preset-chip${tab === 'teentani' ? ' active' : ''}" data-ts-tab="teentani">3 Tani</button>
        </div>
        <div class="tani-scroll-body" style="margin-top:8px;">
          <div class="tani-stats-grid">
            <div class="tani-stat-box"><div class="tani-stat-val">${s.total}</div><div class="tani-stat-lbl">Matches</div></div>
            <div class="tani-stat-box"><div class="tani-stat-val" style="color:#7CFFC4;">${s.wins}</div><div class="tani-stat-lbl">Wins</div></div>
            <div class="tani-stat-box"><div class="tani-stat-val" style="color:#FFE878;">${winPct}%</div><div class="tani-stat-lbl">Win Rate</div></div>
            <div class="tani-stat-box"><div class="tani-stat-val" style="color:#FFA2B3;">${s.losses}</div><div class="tani-stat-lbl">Losses</div></div>
            <div class="tani-stat-box"><div class="tani-stat-val">${s.draws}</div><div class="tani-stat-lbl">Draws</div></div>
            <div class="tani-stat-box"><div class="tani-stat-val" style="color:#9EEBFF;">${s.bestStreak}</div><div class="tani-stat-lbl">Best Streak</div></div>
          </div>
          <div class="tani-mode-grid" style="margin-bottom:10px;">
            <div class="tani-stat-box"><div class="tani-stat-val">${s.vsBot}</div><div class="tani-stat-lbl">vs Bot</div></div>
            <div class="tani-stat-box"><div class="tani-stat-val">${s.vsFriend}</div><div class="tani-stat-lbl">vs Friend (2P)</div></div>
          </div>
          <div class="tani-section-lbl">Recent Matches</div>
          ${histHtml}
        </div>
        <div class="modal-actions" style="margin-top:10px;">
          <button id="btn-tani-stats-back" type="button" class="btn-primary">BACK TO SETUP</button>
        </div>
        `
      );
      document.querySelectorAll('[data-ts-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          audio.playTap();
          renderTab(b.getAttribute('data-ts-tab') || 'all');
        });
      });
      const backFn = () => {
        audio.playTap();
        this.openTaniSetupModal(this.activeModeId === 'teentani' ? 'teentani' : 'barahtani');
      };
      $('btn-tani-stats-close').addEventListener('click', backFn);
      $('btn-tani-stats-back').addEventListener('click', backFn);
    };
    renderTab(activeTab);
  }

  openTaniPauseModal() {
    const st = this.gameState;
    if (!st || (st.modeId !== 'barahtani' && st.modeId !== 'teentani')) return;
    this.paused = true;
    const renderPause = () => {
      const sfxOn = storage.data.settings.sound !== false;
      const musOn = storage.data.settings.music !== false;
      this.openModal(
        'tani-pause',
        `
        <h2 class="modal-title">Game Paused</h2>
        <p class="modal-subtitle">${st.modeId === 'barahtani' ? 'Barah Tani' : 'Teen Tani'} &bull; ${this.formatTaniDuration(st.elapsedSec || 0)}</p>
        <button type="button" class="tani-toggle-row" id="btn-tp-sfx">
          <div><div class="tani-toggle-title">Sound Effects</div><div class="tani-toggle-sub">Bead taps, jumps &amp; win chimes</div></div>
          <span class="tani-switch${sfxOn ? ' on' : ''}">${sfxOn ? 'ON' : 'OFF'}</span>
        </button>
        <button type="button" class="tani-toggle-row" id="btn-tp-music">
          <div><div class="tani-toggle-title">Background Music</div><div class="tani-toggle-sub">Ambient board soundtrack</div></div>
          <span class="tani-switch${musOn ? ' on' : ''}">${musOn ? 'ON' : 'OFF'}</span>
        </button>
        <div class="modal-actions" style="margin-top:14px;">
          <button id="btn-tp-resume" type="button" class="btn-primary">RESUME</button>
          <button id="btn-tp-restart" type="button" class="btn-secondary">Restart Match</button>
          <button id="btn-tp-setup" type="button" class="btn-secondary">Match Setup</button>
          <button id="btn-tp-tut" type="button" class="btn-secondary">How to Play</button>
          <button id="btn-tp-home" type="button" class="btn-secondary">Home</button>
        </div>
        `
      );
      $('btn-tp-sfx').addEventListener('click', () => {
        storage.updateSetting('sound', !sfxOn);
        this.applyRuntimePreferences();
        if (!sfxOn) audio.playTap();
        renderPause();
      });
      $('btn-tp-music').addEventListener('click', () => {
        storage.updateSetting('music', !musOn);
        this.applyRuntimePreferences();
        audio.playTap();
        renderPause();
      });
      $('btn-tp-resume').addEventListener('click', () => {
        audio.playTap();
        this.paused = false;
        this.closeModal();
      });
      $('btn-tp-restart').addEventListener('click', () => {
        audio.playTap();
        this.paused = false;
        this.closeModal();
        this.startTaniMatch(st.modeId);
      });
      $('btn-tp-setup').addEventListener('click', () => {
        audio.playTap();
        this.paused = false;
        this.openTaniSetupModal(st.modeId);
      });
      $('btn-tp-tut').addEventListener('click', () => {
        audio.playTap();
        this.paused = false;
        this.openTaniTutorialModal(st.modeId);
      });
      $('btn-tp-home').addEventListener('click', () => {
        audio.playTap();
        this.paused = false;
        this.closeModal();
        this.navigateTo('home');
      });
    };
    renderPause();
  }

  openTaniSetupModal(modeIdOverride = null) {
    const modeId = modeIdOverride || this.activeModeId || 'barahtani';
    if (modeId !== 'barahtani' && modeId !== 'teentani') return;
    this.activeModeId = modeId;
    if (window.GameBridge && typeof window.GameBridge.openTaniMasters === 'function') {
      window.GameBridge.openTaniMasters(modeId === 'teentani' ? 'teen_tani' : 'barah_tani');
      return;
    }
    const isBarah = modeId === 'barahtani';
    const draft = { ...this.getTaniPrefs(modeId) };

    const renderSetup = () => {
      this.openModal(
        'tani-setup',
        `
        <div class="tani-suite-head">
          <button id="btn-tani-setup-close" type="button" class="tani-icon-pill" aria-label="Back"><span class="icon">${ICONS.back || ICONS.close}</span></button>
          <div style="text-align:center;flex:1;min-width:0;">
            <h2 class="modal-title" style="margin:0;">${isBarah ? 'Barah Tani' : 'Teen Tani'}</h2>
            <div style="font-size:11px;font-weight:700;color:#9EEBFF;">Match Setup</div>
          </div>
          <div class="tani-head-actions">
            <button id="btn-tani-stats" type="button" class="tani-icon-pill" aria-label="Stats">Stats</button>
            <button id="btn-tani-help" type="button" class="tani-icon-pill" aria-label="How to Play">Rules</button>
          </div>
        </div>
        <div class="tani-scroll-body">
          <div class="tani-section-lbl">Game Mode</div>
          <div class="tani-mode-grid">
            <button type="button" class="tani-mode-card${!draft.twoPlayer ? ' active' : ''}" data-tani-opp="ai">
              <div class="tani-mode-title">Player vs Bot</div>
              <div class="tani-mode-sub">Smart AI Opponent</div>
            </button>
            <button type="button" class="tani-mode-card${draft.twoPlayer ? ' active' : ''}" data-tani-opp="2p">
              <div class="tani-mode-title">Local 2-Player</div>
              <div class="tani-mode-sub">Same Device Play</div>
            </button>
          </div>

          <div class="tani-name-box">
            <div>
              <label class="tani-name-label" for="tani-p1-input">Player 1 Name</label>
              <input id="tani-p1-input" class="tani-name-input" type="text" maxlength="18" value="${escapeHtml(draft.p1Name || 'You')}" />
            </div>
            ${draft.twoPlayer ? `
            <div>
              <label class="tani-name-label" for="tani-p2-input">Player 2 Name</label>
              <input id="tani-p2-input" class="tani-name-input" type="text" maxlength="18" value="${escapeHtml(draft.p2Name || 'Player 2')}" />
            </div>` : ''}
          </div>

          ${!draft.twoPlayer ? `
          <div class="tani-section-lbl">Select AI Difficulty</div>
          <div class="tani-diff-list">
            <button type="button" class="tani-diff-card easy${draft.difficulty === 'easy' ? ' active' : ''}" data-tani-diff="easy">
              <div style="flex:1;">
                <div class="tani-diff-title">EASY <span class="tani-diff-badge">Beginner Friendly</span></div>
                <div class="tani-diff-desc">Makes simple legal moves and occasionally misses blocks. Great for learning!</div>
              </div>
            </button>
            <button type="button" class="tani-diff-card medium${draft.difficulty === 'medium' ? ' active' : ''}" data-tani-diff="medium">
              <div style="flex:1;">
                <div class="tani-diff-title">MEDIUM <span class="tani-diff-badge">Balanced Challenger</span></div>
                <div class="tani-diff-desc">Uses strategic lookahead to block threats and build winning formations.</div>
              </div>
            </button>
            <button type="button" class="tani-diff-card hard${draft.difficulty === 'hard' ? ' active' : ''}" data-tani-diff="hard">
              <div style="flex:1;">
                <div class="tani-diff-title">HARD <span class="tani-diff-badge">Expert Grandmaster</span></div>
                <div class="tani-diff-desc">Deep alpha-beta analysis that plans ahead and punishes mistakes.</div>
              </div>
            </button>
          </div>` : ''}

          <div class="tani-section-lbl">${isBarah ? 'Board Setup & Rules' : 'Board Variant & Rules'}</div>
          ${isBarah ? `
          <div class="tani-mode-grid">
            <button type="button" class="tani-mode-card${draft.setupMode === 'pre_placed' ? ' active' : ''}" data-tani-setup="pre_placed">
              <div class="tani-mode-title">Classic Pre-Placed</div>
              <div class="tani-mode-sub">12 vs 12 &bull; empty center</div>
            </button>
            <button type="button" class="tani-mode-card${draft.setupMode === 'placement_first' ? ' active' : ''}" data-tani-setup="placement_first">
              <div class="tani-mode-title">Place Then Play</div>
              <div class="tani-mode-sub">Place all 12 beads first</div>
            </button>
          </div>
          <button type="button" class="tani-toggle-row" data-tani-toggle="multiJumpEnabled">
            <div>
              <div class="tani-toggle-title">Multi-Jump Chains</div>
              <div class="tani-toggle-sub">Allow chaining multiple captures in one turn</div>
            </div>
            <span class="tani-switch${draft.multiJumpEnabled ? ' on' : ''}">${draft.multiJumpEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <button type="button" class="tani-toggle-row" data-tani-toggle="forcedCapture">
            <div>
              <div class="tani-toggle-title">Forced Capture</div>
              <div class="tani-toggle-sub">Must capture whenever a jump is available</div>
            </div>
            <span class="tani-switch${draft.forcedCapture ? ' on' : ''}">${draft.forcedCapture ? 'ON' : 'OFF'}</span>
          </button>
          ` : `
          <div class="tani-mode-grid">
            <button type="button" class="tani-mode-card${draft.boardVariant === 'classic_diagonal' ? ' active' : ''}" data-tani-var="classic_diagonal">
              <div class="tani-mode-title">Classic Diagonal</div>
              <div class="tani-mode-sub">Rows, cols &amp; diagonals</div>
            </button>
            <button type="button" class="tani-mode-card${draft.boardVariant === 'orthogonal_only' ? ' active' : ''}" data-tani-var="orthogonal_only">
              <div class="tani-mode-title">Orthogonal Lines</div>
              <div class="tani-mode-sub">Horizontal &amp; vertical only</div>
            </button>
          </div>
          <button type="button" class="tani-toggle-row" data-tani-toggle="centerRestrictedFirstTurn">
            <div>
              <div class="tani-toggle-title">Restrict Center First Turn</div>
              <div class="tani-toggle-sub">First move cannot occupy the center point</div>
            </div>
            <span class="tani-switch${draft.centerRestrictedFirstTurn ? ' on' : ''}">${draft.centerRestrictedFirstTurn ? 'ON' : 'OFF'}</span>
          </button>
          <button type="button" class="tani-toggle-row" data-tani-toggle="allowWinDuringPlacement">
            <div>
              <div class="tani-toggle-title">Allow Win During Placement</div>
              <div class="tani-toggle-sub">Win immediately if 3 align while placing</div>
            </div>
            <span class="tani-switch${draft.allowWinDuringPlacement ? ' on' : ''}">${draft.allowWinDuringPlacement ? 'ON' : 'OFF'}</span>
          </button>
          `}
        </div>
        <div class="modal-actions" style="margin-top:12px;">
          <button id="btn-tani-apply" type="button" class="btn-primary">START MATCH</button>
        </div>
        `
      );

      const syncNames = () => {
        const p1 = $('tani-p1-input');
        const p2 = $('tani-p2-input');
        if (p1) draft.p1Name = p1.value.trim().slice(0, 18) || 'You';
        if (p2) draft.p2Name = p2.value.trim().slice(0, 18) || 'Player 2';
      };

      $('btn-tani-setup-close').addEventListener('click', () => { audio.playTap(); this.closeModal(); });
      $('btn-tani-stats').addEventListener('click', () => {
        syncNames();
        this.saveTaniPrefs(modeId, draft);
        audio.playTap();
        this.openTaniStatsModal(modeId);
      });
      $('btn-tani-help').addEventListener('click', () => {
        syncNames();
        this.saveTaniPrefs(modeId, draft);
        audio.playTap();
        this.openTaniTutorialModal(modeId);
      });
      document.querySelectorAll('[data-tani-opp]').forEach((b) => b.addEventListener('click', () => {
        syncNames();
        audio.playTap();
        draft.twoPlayer = b.getAttribute('data-tani-opp') === '2p';
        renderSetup();
      }));
      document.querySelectorAll('[data-tani-diff]').forEach((b) => b.addEventListener('click', () => {
        syncNames();
        audio.playTap();
        draft.difficulty = b.getAttribute('data-tani-diff');
        renderSetup();
      }));
      document.querySelectorAll('[data-tani-setup]').forEach((b) => b.addEventListener('click', () => {
        syncNames();
        audio.playTap();
        draft.setupMode = b.getAttribute('data-tani-setup');
        renderSetup();
      }));
      document.querySelectorAll('[data-tani-var]').forEach((b) => b.addEventListener('click', () => {
        syncNames();
        audio.playTap();
        draft.boardVariant = b.getAttribute('data-tani-var');
        renderSetup();
      }));
      document.querySelectorAll('[data-tani-toggle]').forEach((b) => b.addEventListener('click', () => {
        syncNames();
        audio.playTap();
        const k = b.getAttribute('data-tani-toggle');
        draft[k] = !draft[k];
        renderSetup();
      }));
      $('btn-tani-apply').addEventListener('click', () => {
        syncNames();
        audio.playTap();
        this.closeModal();
        this.startTaniMatch(modeId, draft);
      });
    };

    renderSetup();
  }

  async startLudoMatch(seatsOverride = null, matchLevel = null) {
    const mode = getModeById('ludo');
    const alreadyLoaded = gameManager.isLoaded('ludo');
    try {
      if (!alreadyLoaded) this.showGameLoader(mode.name, 12, 'Loading Ludo engine...');
      const mod = await gameManager.loadGame('ludo', {
        performanceMode: Boolean(storage.data.settings.performanceMode),
        onProgress: (pct, msg) => {
          if (!alreadyLoaded) this.showGameLoader(mode.name, pct, msg);
        },
      });
      bindEngineExports('ludo', mod);
      if (!alreadyLoaded) this.hideGameLoader();
    } catch (err) {
      this.showGameLoader(
        mode.name,
        0,
        err?.message || 'Unable to load Ludo engine.',
        true,
        () => this.startLudoMatch(seatsOverride, matchLevel)
      );
      return;
    }

    this.closeModal();
    this.confetti.stop();
    adsBridge.resetWinRewardedFlag();

    this.activeModeId = 'ludo';
    const seats = seatsOverride || storage.data.ludoSeats || ['human', 'bot', 'bot', 'bot'];
    storage.setLudoSeats(seats);
    const level = matchLevel || storage.data.currentLevel.ludo || 1;
    storage.recordRecentlyPlayed('ludo', level);
    storage.setCurrentLevel('ludo', level);

    const skinId = storage.data.selectedSkin.ludo || mode.skins[0].id;
    const skin = getSkinById('ludo', skinId);
    const players = createLudoPlayers(seats);
    const firstIdx = Math.max(0, players.findIndex((p) => p.type !== 'off'));
    const firstPlayer = players[firstIdx];

    this.gameState = {
      modeId: 'ludo',
      skinId,
      level,
      players,
      currentPlayerIdx: firstIdx,
      phase: 'wait_roll', // 'wait_roll' | 'rolling' | 'choose_move' | 'auto_move' | 'moving' | 'no_move_wait' | 'bot_choose' | 'won'
      diceValue: 6,
      diceRollAnim: null,
      moveAnim: null,
      legalMoves: [],
      autoMovePending: null,
      consecutiveSixes: 0,
      botThinkTimer: firstPlayer.type === 'bot' ? 0.55 : 0,
      statusText: `${firstPlayer.name}'s Turn — Roll Dice!`,
      movesCount: 0,
      undoStack: [],
      undosLeft: 0,
      won: false,
      lost: false,
      colorBlind: storage.data.settings.colorBlind,
      revealed: [],
    };

    const gameScreen = $('screen-game');
    gameScreen.setAttribute('data-light-theme', skin.isLight ? 'true' : 'false');
    $('game-level-title').textContent = `Match #${level}`;
    $('game-mode-label').textContent = mode.name;
    $('timer-bar-wrap').classList.remove('visible');
    $('candy-hud').classList.add('visible');

    $('btn-skip-level').style.display = 'none';
    $('btn-reveal-all').style.display = 'none';
    $('btn-undo').style.display = 'none';
    $('btn-candy-hammer').style.display = 'none';
    $('btn-ludo-setup').style.display = 'flex';
    $('btn-ludo-roll').style.display = 'flex';
    $('btn-hint').style.display = 'none';
    $('btn-extra-tube').style.display = 'none';
    const gameShopBtn = $('btn-game-shop');
    if (gameShopBtn) {
      gameShopBtn.innerHTML = `<span class="icon">${ICONS.bolt}</span><span>Upgrade</span>`;
    }

    this.syncCoinsUI();
    this.updateArcadeHud();
    this.updateActionButtons();
    this.navigateTo('game');
  }

  updateTimerBar() {
    if (!this.gameState || this.gameState.modeId !== 'timerush') return;
    const { timeLeft, maxTime } = this.gameState;
    const pct = Math.max(0, Math.min(100, (timeLeft / maxTime) * 100));
    const fill = $('timer-fill');
    fill.style.width = `${pct}%`;
    if (pct > 50) fill.style.background = '#2EE59D';
    else if (pct > 22) fill.style.background = '#FFC83D';
    else fill.style.background = '#FF3B5C';
    $('timer-label').textContent = `${Math.ceil(timeLeft)}s`;
  }

  updateCandyHud() {
    this.updateArcadeHud();
  }

  updateArcadeHud() {
    const st = this.gameState;
    if (!st) return;
    const hud = $('candy-hud');

    if (st.modeId === 'blocks') {
      const pct = Math.max(0, Math.min(100, Math.round((st.score / st.targetScore) * 100)));
      hud.innerHTML = `
        <div class="arcade-pill-stat" style="color:#FFC83D;">
          <span>${st.score}</span>
          <span style="opacity:0.65;font-size:11px;">/ ${st.targetScore}</span>
        </div>
        <div class="arcade-bar-wrap">
          <div class="arcade-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#38BDF8,#2EE59D);"></div>
        </div>
        <div class="arcade-pill-stat" style="color:${st.streak > 0 ? '#2EE59D' : '#CBD5E1'};">
          <span>${st.streak > 0 ? `Combo x${st.streak}` : `${pct}%`}</span>
        </div>
      `;
      return;
    }

    if (st.modeId === 'flow') {
      const stats = getFlowStats(st.size, st.pairs, st.paths);
      const linkPct = Math.round((stats.connectedCount / Math.max(1, stats.totalPairs)) * 100);
      hud.innerHTML = `
        <div class="arcade-pill-stat" style="color:#00F5D4;">
          <span>Links ${stats.connectedCount}/${stats.totalPairs}</span>
        </div>
        <div class="arcade-bar-wrap">
          <div class="arcade-bar-fill" style="width:${linkPct}%;background:linear-gradient(90deg,#00F5D4,#00D4FF);"></div>
        </div>
        <div class="arcade-pill-stat" style="color:#FFE11D;">
          <span>${linkPct}%</span>
        </div>
      `;
      return;
    }

    if (st.modeId === 'cube2048') {
      const tileSty = get2048Style(st.maxTile || 2);
      const pct = Math.max(
        6,
        Math.min(100, Math.round((Math.log2(Math.max(2, st.maxTile || 2)) / Math.log2(Math.max(4, st.targetTile))) * 100))
      );
      hud.innerHTML = `
        <div class="arcade-pill-stat" style="color:${tileSty.light};border-color:${tileSty.hex};">
          <span>Max ${st.maxTile} / ${st.targetTile}</span>
        </div>
        <div class="arcade-bar-wrap">
          <div class="arcade-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#00FFE5,#7D5CFF);"></div>
        </div>
        <div class="arcade-pill-stat" style="color:#FFD700;">
          <span>${st.score}</span>
        </div>
      `;
      return;
    }

    if (st.modeId === 'statewar') {
      const stats = getStateWarStats(st.states);
      const totalSec = Math.floor(st.elapsedSec || 0);
      const mins = Math.floor(totalSec / 60);
      const secs = String(totalSec % 60).padStart(2, '0');
      const timeStr = `${mins}:${secs}`;
      const enemyPct = Math.round((stats.enemyCount / Math.max(1, stats.total)) * 100);
      const relicActive = (st.artifactSpeedTimer || 0) > 0 || (st.artifactRegenTimer || 0) > 0;
      const relicTotal = (st.mapArtifacts || []).length;
      const relicGot = st.artifactsClaimed || 0;

      if (!hud.querySelector('[data-sw-hud]')) {
        hud.innerHTML = `
          <div data-sw-hud="1" class="arcade-pill-stat sw-hud-pill" style="color:#00E5FF;border-color:rgba(0,229,255,0.45);">
            <span id="sw-hud-time">${timeStr}</span>
          </div>
          <div class="arcade-bar-wrap sw-faction-bar" style="min-width:54px;">
            <div id="sw-hud-bar" class="arcade-bar-fill" style="width:${stats.pct}%;background:linear-gradient(90deg,#00A8FF,#00F5E9);"></div>
            <div id="sw-hud-enemy-bar" class="sw-enemy-bar-fill" style="width:${enemyPct}%;"></div>
          </div>
          <div class="arcade-pill-stat sw-hud-pill" style="color:#FFD426;">
            <span id="sw-hud-cap">${stats.playerCount}/${stats.total}</span>
          </div>
          <div class="arcade-pill-stat sw-hud-pill" id="sw-hud-relic-pill" style="color:${st.config?.enemyTierColor || '#00D9FF'};border-color:rgba(0,217,255,0.42);">
            <span id="sw-hud-relic">${relicActive ? 'SURGE' : (st.config?.enemyTierLabel || `${relicGot}/${relicTotal}`).toUpperCase()}</span>
          </div>
          <div class="sw-zoom-group">
            <button id="btn-sw-speed" type="button" class="sw-zoom-btn" aria-label="Toggle Game Speed">${st.speedMult === 2 ? '2x' : '1x'}</button>
            <button id="btn-sw-zoom-out" type="button" class="sw-zoom-btn" aria-label="Zoom Out"><span class="icon">${ICONS.zoomOut}</span></button>
            <button id="btn-sw-zoom-reset" type="button" class="sw-zoom-btn" aria-label="Reset Zoom">${(st.zoom || 1).toFixed(1)}x</button>
            <button id="btn-sw-zoom-in" type="button" class="sw-zoom-btn" aria-label="Zoom In"><span class="icon">${ICONS.zoomIn}</span></button>
          </div>
        `;
        $('btn-sw-speed').addEventListener('click', () => {
          audio.playTap();
          if (this.gameState && this.gameState.modeId === 'statewar') {
            this.gameState.speedMult = this.gameState.speedMult === 2 ? 1 : 2;
            this.updateArcadeHud();
          }
        });
        $('btn-sw-zoom-out').addEventListener('click', () => {
          audio.playTap();
          this.adjustStateWarZoom(-0.25);
        });
        $('btn-sw-zoom-in').addEventListener('click', () => {
          audio.playTap();
          this.adjustStateWarZoom(0.25);
        });
        $('btn-sw-zoom-reset').addEventListener('click', () => {
          audio.playTap();
          if (this.gameState && this.gameState.modeId === 'statewar') {
            this.gameState.zoom = 1;
            this.gameState.panX = 0;
            this.gameState.panY = 0;
            this.updateArcadeHud();
          }
        });
      } else {
        const tEl = $('sw-hud-time');
        const bEl = $('sw-hud-bar');
        const ebEl = $('sw-hud-enemy-bar');
        const cEl = $('sw-hud-cap');
        const rEl = $('sw-hud-relic');
        const rpEl = $('sw-hud-relic-pill');
        const zEl = $('btn-sw-zoom-reset');
        const sEl = $('btn-sw-speed');
        if (tEl) tEl.textContent = timeStr;
        if (bEl) bEl.style.width = `${Math.max(4, stats.pct)}%`;
        if (ebEl) ebEl.style.width = `${Math.max(0, Math.min(96, enemyPct))}%`;
        if (cEl) cEl.textContent = `${stats.playerCount}/${stats.total}`;
        if (rEl) rEl.textContent = relicActive ? 'SURGE' : (st.config?.enemyTierLabel || `${relicGot}/${relicTotal}`).toUpperCase();
        if (rpEl) {
          rpEl.style.color = relicActive ? '#00FF9D' : st.config?.enemyTierColor || '#00D9FF';
          rpEl.style.borderColor = relicActive ? 'rgba(0,255,157,0.55)' : 'rgba(0,217,255,0.42)';
        }
        if (zEl) zEl.textContent = `${(st.zoom || 1).toFixed(1)}x`;
        if (sEl) {
          const is2x = st.speedMult === 2;
          sEl.textContent = is2x ? '2x' : '1x';
          sEl.style.borderColor = is2x ? '#00F5D4' : '';
          sEl.style.color = is2x ? '#00F5D4' : '';
        }
      }
      return;
    }

    if (st.modeId === 'ludo') {
      const ap = st.players[st.currentPlayerIdx];
      hud.innerHTML = `
        <div class="arcade-pill-stat" style="color:${ap ? ap.light : '#FF2E93'};border-color:${ap ? ap.hex : '#FF2E93'};">
          <span>${ap ? ap.name : 'Ludo'}</span>
        </div>
        <div style="flex:1;text-align:center;font-size:12px;font-weight:800;color:#F8FAFC;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
          ${st.statusText || 'Roll the Dice!'}
        </div>
        <button id="btn-ludo-speed" type="button" class="ludo-speed-pill${this.ludoFastBots ? ' fast' : ''}" aria-label="Toggle Bot Speed">
          ${this.ludoFastBots ? '2x Fast' : '1x Speed'}
        </button>
      `;
      const spBtn = $('btn-ludo-speed');
      if (spBtn) {
        spBtn.addEventListener('click', () => {
          audio.playTap();
          this.ludoFastBots = !this.ludoFastBots;
          this.updateArcadeHud();
          this.showToast(this.ludoFastBots ? 'Ludo speed: 2x Fast!' : 'Ludo speed: 1x Normal');
        });
      }
      return;
    }

    if (st.modeId === 'barahtani' || st.modeId === 'teentani') {
      const isBarah = st.modeId === 'barahtani';
      const gs = st.tani;
      const canEndChain = isBarah && gs && barahCanEndChain(gs) && !st.moveAnim && !st.aiThinking && (st.twoPlayer || gs.currentPlayer === 1);
      const turnLabel = gs?.currentPlayer === 1
        ? `${escapeHtml((st.p1Name || 'P1').slice(0, 10))} Turn`
        : st.twoPlayer
        ? `${escapeHtml((st.p2Name || 'P2').slice(0, 10))} Turn`
        : 'Bot Turn';
      hud.innerHTML = `
        <div class="arcade-pill-stat" style="color:${gs?.currentPlayer === 1 ? '#F7CCFF' : '#FFE680'};border-color:${gs?.currentPlayer === 1 ? '#D438FF' : '#FFB800'};">
          <span>${turnLabel}</span>
        </div>
        <div style="flex:1;text-align:center;font-size:11px;font-weight:800;color:#F8FAFC;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
          Move ${(gs?.totalMoves || 0) + 1} &bull; ${gs?.phase === 'placement' ? 'Place' : 'Move'}
        </div>
        ${canEndChain
          ? `<button id="btn-tani-end-chain" type="button" class="ludo-speed-pill fast">End Jump</button>`
          : `<button id="btn-tani-pause-pill" type="button" class="ludo-speed-pill">Pause</button>`}
      `;
      const endBtn = $('btn-tani-end-chain');
      if (endBtn) {
        endBtn.addEventListener('click', () => {
          audio.playTap();
          st.tani = barahEndChainTurn(st.tani);
          st.selectedNode = -1;
          this.refreshTaniHighlights();
          this.updateArcadeHud();
          if (st.tani.outcome !== 'ongoing') {
            this.openTaniResultModal(st.tani.outcome);
          } else if (!st.twoPlayer && st.tani.currentPlayer === 2) {
            st.aiThinking = true;
            st.aiThinkTimer = 0.4;
          }
        });
      }
      const pausePill = $('btn-tani-pause-pill');
      if (pausePill) {
        pausePill.addEventListener('click', () => {
          audio.playTap();
          this.openTaniPauseModal();
        });
      }
      this.syncTaniHeaderLabel();
      return;
    }

    if (st.modeId === 'agario') {
      const stats = getAgarioStats(st);
      const pct = Math.max(4, Math.min(100, stats.pct));
      if (!hud.querySelector('[data-ag-hud]')) {
        hud.innerHTML = `
          <div data-ag-hud="1" class="arcade-pill-stat" style="color:#00FF9D;border-color:rgba(0,255,157,0.45);">
            <span id="ag-hud-rank">Rank #${stats.rank}/${stats.totalCompetitors}</span>
          </div>
          <div class="arcade-bar-wrap" style="min-width:60px;">
            <div id="ag-hud-bar" class="arcade-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#00FF9D,#00E5FF);"></div>
          </div>
          <div class="arcade-pill-stat" style="color:#FFE600;border-color:rgba(255,230,0,0.42);">
            <span id="ag-hud-mass">Len ${stats.playerMass}/${stats.targetMass}</span>
          </div>
        `;
      } else {
        const rEl = $('ag-hud-rank');
        const bEl = $('ag-hud-bar');
        const mEl = $('ag-hud-mass');
        if (rEl) rEl.textContent = `Rank #${stats.rank}/${stats.totalCompetitors}`;
        if (bEl) bEl.style.width = `${pct}%`;
        if (mEl) mEl.textContent = `Len ${stats.playerMass}/${stats.targetMass}`;
      }
      return;
    }

    if (st.modeId === 'gunblaster') {
      const boss = (st.monsters || []).find((m) => m.isBoss);
      let waveLabel = `W1 Germs ${st.wave1Killed || 0}/${st.config.wave1Target}`;
      let barPct = Math.round(((st.wave1Killed || 0) / Math.max(1, st.config.wave1Target)) * 100);
      let barBg = 'linear-gradient(90deg,#00FF9D,#00E5FF)';
      let leftCol = '#00FF9D';

      if (st.wave === 2) {
        waveLabel = `W2 Scary ${st.wave2Killed || 0}/${st.config.wave2Target}`;
        barPct = Math.round(((st.wave2Killed || 0) / Math.max(1, st.config.wave2Target)) * 100);
        barBg = 'linear-gradient(90deg,#FF6B00,#FF1E56)';
        leftCol = '#FF6B00';
      } else if (st.wave === 3) {
        if (boss) {
          waveLabel = `BOSS ${Math.ceil(boss.hp)}/${boss.maxHp}`;
          barPct = Math.round((boss.hp / Math.max(1, boss.maxHp)) * 100);
        } else {
          waveLabel = 'BOSS INCOMING!';
          barPct = 100;
        }
        barBg = 'linear-gradient(90deg,#FF1E56,#FFE600)';
        leftCol = '#FFE600';
      }

      const pct = Math.max(4, Math.min(100, barPct));
      const reloading = st.reloadTimer > 0;
      const ammoText = reloading ? 'RELOAD...' : `${st.ammo}/${st.maxAmmo}`;
      if (!hud.querySelector('[data-gun-hud]')) {
        hud.innerHTML = `
          <div data-gun-hud="1" class="arcade-pill-stat" style="color:${leftCol};border-color:${leftCol}88;">
            <span id="gun-hud-crates">${waveLabel}</span>
          </div>
          <div class="arcade-bar-wrap" style="min-width:60px;">
            <div id="gun-hud-bar" class="arcade-bar-fill" style="width:${pct}%;background:${barBg};"></div>
          </div>
          <div class="arcade-pill-stat" style="color:${reloading ? '#FFE600' : '#00F5D4'};border-color:rgba(0,245,212,0.45);">
            <span id="gun-hud-score">${ammoText}</span>
          </div>
        `;
      } else {
        const cEl = $('gun-hud-crates');
        const bEl = $('gun-hud-bar');
        const sEl = $('gun-hud-score');
        if (cEl) {
          cEl.textContent = waveLabel;
          cEl.parentElement.style.color = leftCol;
          cEl.parentElement.style.borderColor = `${leftCol}88`;
        }
        if (bEl) {
          bEl.style.width = `${pct}%`;
          bEl.style.background = barBg;
        }
        if (sEl) {
          sEl.textContent = ammoText;
          sEl.parentElement.style.color = reloading ? '#FFE600' : '#00F5D4';
        }
      }
      return;
    }

    if (st.modeId === 'arrows') {
      const cleared = Math.max(0, (st.totalCount || 1) - (st.remainingCount || 0));
      const pct = Math.max(4, Math.min(100, Math.round((cleared / Math.max(1, st.totalCount || 1)) * 100)));
      const lives = Math.max(0, (st.maxMistakes || 3) - (st.mistakes || 0));
      const rightTxt = st.config?.isTimed
        ? `${Math.ceil(st.timeLeft || 0)}s`
        : `${lives}/${st.maxMistakes || 3} Lives`;
      hud.innerHTML = `
        <div class="arcade-pill-stat" style="color:#00F5E9;border-color:rgba(0,245,233,0.45);">
          <span>Left ${st.remainingCount}/${st.totalCount}</span>
        </div>
        <div class="arcade-bar-wrap">
          <div class="arcade-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#00F5E9,#A855F7);"></div>
        </div>
        <div class="arcade-pill-stat" style="color:${lives <= 1 ? '#FF4D79' : '#00FF9D'};">
          <span>${rightTxt}</span>
        </div>
      `;
      return;
    }

    if (st.modeId !== 'candy') return;
    const isLow = st.movesLeft <= 5;

    let goalsHtml = '';
    for (const g of st.collectGoals) {
      const pal = CANDY_PALETTE[g.color] || CANDY_PALETTE[0];
      const done = g.current >= g.target;
      goalsHtml += `
        <div class="candy-goal-chip${done ? ' done' : ''}">
          <span class="candy-goal-dot" style="background:${pal.hex};"></span>
          <span>${Math.min(g.current, g.target)}/${g.target}</span>
        </div>
      `;
    }
    if (st.totalJelly > 0) {
      const cleared = st.totalJelly - st.jellyLeft;
      const jDone = st.jellyLeft === 0;
      goalsHtml += `
        <div class="candy-goal-chip${jDone ? ' done' : ''}">
          <span class="candy-goal-dot" style="background:rgba(56,189,248,0.65);border-radius:4px;"></span>
          <span>Frost ${Math.max(0, cleared)}/${st.totalJelly}</span>
        </div>
      `;
    }

    hud.innerHTML = `
      <div class="candy-moves-box${isLow ? ' low' : ''}">
        <span class="candy-moves-num">${st.movesLeft}</span>
        <span class="candy-moves-lbl">Moves</span>
      </div>
      <div class="candy-goals-row">${goalsHtml}</div>
      <div class="candy-score-box">
        <div class="candy-score-val">${st.score}</div>
        <div class="candy-score-tgt">/ ${st.targetScore}</div>
      </div>
    `;
  }

  updateActionButtons() {
    if (!this.gameState) return;
    const st = this.gameState;
    const adsOn = adsBridge.isAdsEnabled();

    // Skip level pill
    $('btn-skip-level').innerHTML = adsOn
      ? `<span class="icon">${ICONS.adTv}</span><span>Skip</span>`
      : `<span class="icon">${ICONS.skip}</span><span>${COIN_PRICES.skipLevel}</span>`;

    // Undo button
    const undoBtn = $('btn-undo');
    undoBtn.disabled = st.undoStack.length === 0 || st.won || st.lost;
    const undoBadge =
      st.undosLeft > 0
        ? `<span class="action-badge">${st.undosLeft}</span>`
        : adsOn
        ? `<span class="action-badge ad-badge"><span class="icon">${ICONS.adTv}</span>+5</span>`
        : `<span class="action-badge">${COIN_PRICES.extraUndoPack}</span>`;
    undoBtn.innerHTML = `<span class="icon">${ICONS.undo}</span><span class="action-label">Undo</span>${undoBadge}`;

    // Lollipop Hammer (Candy) / 3x3 Bomb (Block Blast) / Smash Cube (Cube 2048)
    const hammerBtn = $('btn-candy-hammer');
    const isBlocks = st.modeId === 'blocks';
    const is2048 = st.modeId === 'cube2048';
    const armed = isBlocks ? !!st.bombArmed : !!st.hammerArmed;
    hammerBtn.disabled = st.won || st.lost;
    hammerBtn.classList.toggle('armed', armed);
    const hammerBadge = armed
      ? `<span class="action-badge">TAP</span>`
      : adsOn
      ? `<span class="action-badge ad-badge"><span class="icon">${ICONS.adTv}</span></span>`
      : `<span class="action-badge">${COIN_PRICES.hint}</span>`;
    hammerBtn.innerHTML = `<span class="icon">${isBlocks ? ICONS.bomb : ICONS.hammer}</span><span class="action-label">${isBlocks ? 'Bomb' : is2048 ? 'Smash' : 'Hammer'}</span>${hammerBadge}`;

    // Ludo / Tani Players & Roll buttons
    const ludoSetupBtn = $('btn-ludo-setup');
    if (ludoSetupBtn) {
      const isTani = st.modeId === 'barahtani' || st.modeId === 'teentani';
      ludoSetupBtn.innerHTML = `<span class="icon">${ICONS.users}</span><span class="action-label">${isTani ? 'Mode' : 'Players'}</span>`;
    }
    const ludoRollBtn = $('btn-ludo-roll');
    if (ludoRollBtn && st.modeId === 'ludo') {
      const ap = st.players[st.currentPlayerIdx];
      const canRoll = !st.won && st.phase === 'wait_roll' && ap && ap.type === 'human' && !st.diceRollAnim;
      ludoRollBtn.disabled = !canRoll;
      ludoRollBtn.innerHTML = `<span class="icon">${ICONS.dice}</span><span class="action-label">${canRoll ? 'ROLL DICE' : ap?.type === 'bot' ? 'BOT TURN' : 'MOVE PAWN'}</span>`;
    }

    // Snake Arena Boost Dash button
    const agSplitBtn = $('btn-agario-split');
    if (agSplitBtn && st.modeId === 'agario') {
      const pSnake = st.snakes.find((s) => s.isPlayer);
      const canBoost = !st.won && !st.lost && pSnake && pSnake.mass >= 24;
      agSplitBtn.disabled = !canBoost;
      agSplitBtn.classList.add('agario-boost-btn');
      agSplitBtn.classList.toggle('boosting', Boolean(st.boostPressed && canBoost));
      agSplitBtn.innerHTML = `<span class="icon">${ICONS.boost}</span><span class="action-label">${st.boostPressed && canBoost ? 'Dash ON' : 'Boost'}</span>`;
    }

    // Restart
    $('btn-restart').innerHTML = `<span class="icon">${ICONS.restart}</span><span class="action-label">Restart</span>`;

    // Hint / Overcharge
    const hintBadge = adsOn
      ? `<span class="action-badge ad-badge"><span class="icon">${ICONS.adTv}</span></span>`
      : `<span class="action-badge">${COIN_PRICES.hint}</span>`;
    const isGun = st.modeId === 'gunblaster';
    $('btn-hint').innerHTML = `<span class="icon">${isGun ? ICONS.bolt : ICONS.bulb}</span><span class="action-label">${isGun ? 'Power 3X' : 'Hint'}</span>${hintBadge}`;

    // Reveal All (Mystery mode)
    const revBtn = $('btn-reveal-all');
    const allRevealed = st.revealed.every((arr) => arr.every((v) => v));
    revBtn.disabled = allRevealed || st.won || st.lost;
    const revBadge = adsOn
      ? `<span class="action-badge ad-badge"><span class="icon">${ICONS.adTv}</span></span>`
      : `<span class="action-badge">${COIN_PRICES.revealAll}</span>`;
    revBtn.innerHTML = `<span class="icon">${ICONS.eye}</span><span class="action-label">Reveal</span>${revBadge}`;

    // Extra Tube / Extra Buffer Hole / +5 Moves / Refresh Tray / Shuffle 2048 / +45 Mass / Air Strike
    const tubeBtn = $('btn-extra-tube');
    tubeBtn.disabled = st.extraTubeUsed || st.won || st.lost;
    const tubeBadge = st.extraTubeUsed
      ? ''
      : adsOn
      ? `<span class="action-badge ad-badge"><span class="icon">${ICONS.adTv}</span></span>`
      : `<span class="action-badge">${COIN_PRICES.extraTube}</span>`;
    const extraLabel =
      st.modeId === 'screw'
        ? '+Hole'
        : st.modeId === 'candy'
        ? '+5 Moves'
        : st.modeId === 'blocks'
        ? 'Refresh'
        : st.modeId === 'cube2048'
        ? 'Shuffle'
        : st.modeId === 'agario'
        ? '+45 Mass'
        : st.modeId === 'gunblaster'
        ? 'Air Strike'
        : st.modeId === 'arrows'
        ? '+2 Lives'
        : '+Tube';
    const extraIcon =
      st.modeId === 'blocks' || st.modeId === 'cube2048'
        ? ICONS.refresh
        : st.modeId === 'agario'
        ? ICONS.bolt
        : st.modeId === 'gunblaster'
        ? ICONS.bomb
        : st.modeId === 'arrows'
        ? ICONS.shield
        : ICONS.tubePlus;
    tubeBtn.innerHTML = `<span class="icon">${extraIcon}</span><span class="action-label">${extraLabel}</span>${tubeBadge}`;
  }

  safeCapturePointer(pointerId) {
    if (pointerId === undefined || pointerId === null) return;
    try {
      this.canvas.setPointerCapture?.(pointerId);
    } catch (_) {
      // Synthetic or released pointer events may throw NotFoundError; ignore safely
    }
  }

  handleBoardTap(e) {
    if (this.currentScreen !== 'game' || !this.gameState || this.modalOpen) return;
    const st = this.gameState;
    if (st.won || st.lost) return;

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (st.modeId === 'screw') {
      this.handleScrewTap(px, py);
      return;
    }

    if (st.modeId === 'candy') {
      this.safeCapturePointer(e.pointerId);
      this.handleCandyPointerDown(px, py);
      return;
    }

    if (st.modeId === 'blocks') {
      this.safeCapturePointer(e.pointerId);
      this.handleBlockPointerDown(px, py);
      return;
    }

    if (st.modeId === 'flow') {
      this.safeCapturePointer(e.pointerId);
      this.handleFlowPointerDown(px, py);
      return;
    }

    if (st.modeId === 'ludo') {
      this.handleLudoTap(px, py);
      return;
    }

    if (st.modeId === 'barahtani' || st.modeId === 'teentani') {
      this.handleTaniTap(px, py);
      return;
    }

    if (st.modeId === 'cube2048') {
      this.safeCapturePointer(e.pointerId);
      this.handle2048PointerDown(px, py);
      return;
    }

    if (st.modeId === 'statewar') {
      this.safeCapturePointer(e.pointerId);
      this.handleStateWarPointerDown(px, py);
      return;
    }

    if (st.modeId === 'agario') {
      this.safeCapturePointer(e.pointerId);
      this.handleAgarioPointerDown(px, py, e.pointerId);
      return;
    }

    if (st.modeId === 'gunblaster') {
      this.safeCapturePointer(e.pointerId);
      this.handleGunPointerDown(px, py);
      return;
    }

    if (st.modeId === 'arrows') {
      this.handleArrowTap(px, py);
      return;
    }

    if (st.activeAnim) {
      if (st.activeAnim.type === 'ball' && st.activeAnim.progress >= 0.55) {
        const finished = st.activeAnim;
        st.activeAnim = null;
        this.finishMoveAnimation(finished);
        if (st.won || st.lost || this.modalOpen) return;
      } else {
        return;
      }
    }

    const idx = this.renderer.getTubeAtPoint(px, py);
    if (idx < 0 || idx >= st.tubes.length) return;

    if (st.selectedTube === -1) {
      const tube = st.tubes[idx];
      if (tube.length === 0 || isTubeComplete(tube)) {
        if (isTubeComplete(tube)) {
          st.shakes[idx] = 1;
          audio.playInvalid();
        }
        return;
      }
      st.selectedTube = idx;
      st.selectAnim = 0;
      audio.playPick();
      return;
    }

    if (st.selectedTube === idx) {
      st.selectedTube = -1;
      audio.playDrop();
      return;
    }

    const srcIdx = st.selectedTube;
    const dstIdx = idx;
    const srcTube = st.tubes[srcIdx];
    const dstTube = st.tubes[dstIdx];

    if (!canMove(srcTube, dstTube)) {
      st.shakes[dstIdx] = 1;
      st.selectedTube = -1;
      audio.playInvalid();
      return;
    }

    // Valid move!
    const isWater = st.modeId === 'water';
    const amount = getMoveCountForMode(srcTube, dstTube, isWater);
    const colorId = srcTube[srcTube.length - 1];

    st.undoStack.push({
      tubes: st.tubes.map((t) => t.slice()),
      revealed: st.revealed.map((r) => r.slice()),
      movesCount: st.movesCount,
    });

    st.selectedTube = -1;
    st.hint = null;
    st.movesCount += 1;

    if (isWater) {
      st.activeAnim = {
        type: 'pour',
        from: srcIdx,
        to: dstIdx,
        colorId,
        amount,
        progress: 0,
        duration: 0.56,
      };
      audio.playPour();
    } else {
      st.activeAnim = {
        type: 'ball',
        from: srcIdx,
        to: dstIdx,
        colorId,
        amount: 1,
        progress: 0,
        duration: 0.19,
      };
    }

    this.updateActionButtons();
  }

  finishMoveAnimation(anim) {
    const st = this.gameState;
    if (!st) return;

    const srcTube = st.tubes[anim.from];
    const dstTube = st.tubes[anim.to];
    const srcRev = st.revealed[anim.from];
    const dstRev = st.revealed[anim.to];

    for (let i = 0; i < anim.amount; i++) {
      dstTube.push(srcTube.pop());
      srcRev.pop();
      dstRev.push(true);
    }

    if (anim.type === 'ball') {
      st.bounces[anim.to] = 1;
      audio.playDrop();
    }

    // Mystery reveal newly exposed top item
    if (st.modeId === 'mystery' && srcTube.length > 0) {
      const topSlot = srcTube.length - 1;
      if (!srcRev[topSlot]) {
        srcRev[topSlot] = true;
        st.flips[`${anim.from}:${topSlot}`] = 0;
      }
    }

    // Check tube completion
    if (isTubeComplete(dstTube)) {
      const layout = this.renderer.layouts[anim.to];
      if (layout) {
        const col = anim.colorId;
        this.renderer.spawnSparkles(layout.x + layout.w / 2, layout.y, null, 22);
        if (st.modeId === 'timerush') {
          const now = performance.now();
          st.combo = now - st.lastCompleteAt <= 6500 ? st.combo + 1 : 1;
          st.lastCompleteAt = now;
          st.timeLeft = Math.min(st.maxTime, st.timeLeft + 3);
          this.updateTimerBar();
          const msg = st.combo > 1 ? `Combo x${st.combo}! +3s` : '+3s';
          this.renderer.spawnPopup(layout.x + layout.w / 2, layout.y - 14, msg, '#2EE59D');
        }
        void col;
      }
      audio.playTubeComplete();
    }

    // Check Win
    if (isBoardSolved(st.tubes)) {
      this.handleLevelWin();
      return;
    }

    // Check No Moves Left
    if (!hasAnyValidMove(st.tubes, st.modeId === 'water')) {
      this.openNoMovesModal();
    }

    this.updateActionButtons();
  }

  handleScrewTap(px, py) {
    const st = this.gameState;
    if (st.activeScrewAnims.length > 0) {
      const cur = st.activeScrewAnims[0];
      if (cur.progress >= 0.65) {
        st.activeScrewAnims.length = 0;
        this.finishScrewAnimation(cur);
        if (st.won || st.lost || this.modalOpen) return;
      } else {
        return;
      }
    }

    const idx = this.renderer.getScrewAtPoint(px, py, st);
    if (idx < 0) return;

    const check = canTapScrew(idx, st);
    if (!check.ok) {
      if (check.reason === 'blocked') {
        st.screwShakes[idx] = 1;
        this.showToast('Clear upper plate first!');
      } else if (check.reason === 'full') {
        st.bufferShake = 1;
        this.showToast('Buffer holes full!');
      }
      audio.playInvalid();
      return;
    }

    const s = st.screws[idx];
    const m = this.renderer.computeScrewMetrics(st.bufferMax);
    const startX = m.board.x + s.x * m.board.w;
    const startY = m.board.y + s.y * m.board.h;

    let endX = startX;
    let endY = startY;
    if (check.targetType === 'box') {
      const boxRect = m.boxRects[check.targetIdx];
      const box = st.activeBoxes[check.targetIdx];
      const slotGap = (boxRect.w - 22) / 3;
      endX = boxRect.x + 11 + slotGap * (box.filled + 0.5);
      endY = boxRect.y + boxRect.h * 0.66;
    } else {
      const bc = m.bufferCenters[check.targetIdx];
      endX = bc.cx;
      endY = bc.cy;
    }

    st.undoStack.push({
      screws: st.screws.map((item) => ({ ...item })),
      activeBoxes: st.activeBoxes.map((b) => (b ? { ...b } : null)),
      boxQueue: st.boxQueue.slice(),
      buffer: st.buffer.slice(),
      movesCount: st.movesCount,
    });

    st.hintScrewIdx = -1;
    st.movesCount += 1;
    audio.playUnscrew();

    st.activeScrewAnims.push({
      screwId: idx,
      colorId: s.colorId,
      targetType: check.targetType,
      targetIdx: check.targetIdx,
      startX,
      startY,
      endX,
      endY,
      progress: 0,
      duration: 0.24,
    });
    this.renderer.spawnUnscrewRipple(startX, startY, ITEM_COLORS[s.colorId]?.light || '#FFC83D');

    this.updateActionButtons();
  }

  finishScrewAnimation(anim) {
    const st = this.gameState;
    if (!st) return;

    const s = st.screws[anim.screwId];
    s.removed = true;

    const m = this.renderer.computeScrewMetrics(st.bufferMax);
    const plate = st.plates[s.plateId];
    if (!isPlateAttached(plate, st.screws)) {
      st.fallingPlates.push({
        plate,
        x: m.board.x + plate.cx * m.board.w,
        y: m.board.y + plate.cy * m.board.h,
        w: plate.w * m.board.w,
        h: plate.h * m.board.h,
        vy: 60,
        vx: (Math.random() - 0.5) * 70,
        vRot: (Math.random() - 0.5) * 3.5,
        angle: plate.angle,
      });
      audio.playPlateDrop();
    }

    const prevBoxes = st.activeBoxes.map((b) => (b ? { ...b } : null));
    const prevBuffer = st.buffer.slice();

    if (anim.targetType === 'box') {
      const box = st.activeBoxes[anim.targetIdx];
      if (box && box.colorId === s.colorId && box.filled < 3) {
        box.filled += 1;
      } else {
        st.buffer.push(s.colorId);
      }
    } else {
      st.buffer.push(s.colorId);
    }

    applyBoxDrain(st.activeBoxes, st.boxQueue, st.buffer);

    for (let b = 0; b < st.activeBoxes.length; b++) {
      const prev = prevBoxes[b];
      const nowBox = st.activeBoxes[b];
      const nowCid = nowBox ? nowBox.colorId : -1;
      if (prev && prev.colorId !== nowCid) {
        const br = m.boxRects[b];
        this.renderer.spawnSparkles(br.x + br.w / 2, br.y + br.h / 2, '#FFC83D', 20);
        this.renderer.spawnShockwave(br.x + br.w / 2, br.y + br.h / 2, '#FFC83D', br.w * 0.65);
        st.boxSlideAnims[b] = 1;
        audio.playTubeComplete();

        // Animate buffer screws flying into newly arrived matching box!
        if (nowBox) {
          const drainedCount = prevBuffer.filter((cid) => cid === nowBox.colorId).length;
          const animCount = Math.min(3, drainedCount);
          for (let d = 0; d < animCount; d++) {
            const bufIdx = Math.min(m.bufferCenters.length - 1, d);
            const bc = m.bufferCenters[bufIdx];
            const slotGap = (br.w - 22) / 3;
            st.visualScrewAnims.push({
              colorId: nowBox.colorId,
              startX: bc.cx,
              startY: bc.cy,
              endX: br.x + 11 + slotGap * (d + 0.5),
              endY: br.y + br.h * 0.66,
              progress: 0,
              duration: 0.28 + d * 0.04,
            });
          }
        }
      }
    }

    if (isScrewBoardWon(st)) {
      this.handleLevelWin();
      return;
    }

    if (!hasAnyScrewMove(st)) {
      this.openNoMovesModal();
    }

    this.updateActionButtons();
  }

  // -------------------------
  // CANDY MATCH-3 GAMEPLAY
  // -------------------------
  handleCandyPointerDown(px, py) {
    const st = this.gameState;
    if (!st || st.swapAnim || st.fallAnim || st.won || st.lost) return;

    const hit = this.renderer.getCandyCellAtPoint(px, py);
    if (!hit) {
      st.selectedCell = null;
      return;
    }

    if (st.hammerArmed) {
      this.applyCandyHammer(hit.r, hit.c);
      return;
    }

    this.candyDragStart = { r: hit.r, c: hit.c, x: px, y: py };

    if (!st.selectedCell) {
      st.selectedCell = hit;
      audio.playPick();
      return;
    }

    if (st.selectedCell.r === hit.r && st.selectedCell.c === hit.c) {
      st.selectedCell = null;
      audio.playDrop();
      return;
    }

    const dr = Math.abs(st.selectedCell.r - hit.r);
    const dc = Math.abs(st.selectedCell.c - hit.c);
    if (dr + dc === 1) {
      const prev = st.selectedCell;
      this.candyDragStart = null;
      this.tryCandySwap(prev.r, prev.c, hit.r, hit.c);
    } else {
      st.selectedCell = hit;
      audio.playPick();
    }
  }

  handleBoardMove(e) {
    if (this.currentScreen !== 'game' || !this.gameState || this.modalOpen) return;
    const st = this.gameState;
    if (st.won || st.lost) return;

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (st.modeId === 'blocks') {
      this.handleBlockPointerMove(px, py);
      return;
    }

    if (st.modeId === 'flow') {
      this.handleFlowPointerMove(px, py);
      return;
    }

    if (st.modeId === 'cube2048') {
      this.handle2048PointerMove(px, py);
      return;
    }

    if (st.modeId === 'statewar') {
      this.handleStateWarPointerMove(px, py);
      return;
    }

    if (st.modeId === 'agario') {
      this.handleAgarioPointerMove(px, py);
      return;
    }

    if (st.modeId === 'gunblaster') {
      this.handleGunPointerMove(px, py);
      return;
    }

    if (st.modeId !== 'candy' || !this.candyDragStart) return;
    if (st.swapAnim || st.fallAnim || st.hammerArmed) return;

    const dx = px - this.candyDragStart.x;
    const dy = py - this.candyDragStart.y;
    const distSq = dx * dx + dy * dy;
    if (distSq < 18 * 18) return;

    const { r, c } = this.candyDragStart;
    this.candyDragStart = null;
    let nr = r;
    let nc = c;
    if (Math.abs(dx) > Math.abs(dy)) {
      nc += dx > 0 ? 1 : -1;
    } else {
      nr += dy > 0 ? 1 : -1;
    }
    if (nr >= 0 && nr < CANDY_SIZE && nc >= 0 && nc < CANDY_SIZE) {
      this.tryCandySwap(r, c, nr, nc);
    }
  }

  handleBoardPointerUp(e) {
    this.candyDragStart = null;
    this.swipe2048Start = null;
    const st = this.gameState;
    if (!st || this.currentScreen !== 'game') {
      this.swPointer = null;
      return;
    }

    if (st.modeId === 'blocks') {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      this.handleBlockPointerUp(px, py);
    } else if (st.modeId === 'flow') {
      this.handleFlowPointerUp();
    } else if (st.modeId === 'statewar') {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      this.handleStateWarPointerUp(px, py);
    } else if (st.modeId === 'agario') {
      this.handleAgarioPointerUp();
    } else if (st.modeId === 'gunblaster') {
      this.handleGunPointerUp();
    }
  }

  tryCandySwap(r1, c1, r2, c2) {
    const st = this.gameState;
    if (!st || st.swapAnim || st.fallAnim || st.won || st.lost) return;
    st.selectedCell = null;
    st.candyHint = null;
    st.swapAnim = {
      r1,
      c1,
      r2,
      c2,
      progress: 0,
      duration: 0.16,
      reverting: false,
    };
    audio.playSwap();
  }

  finishCandySwap(anim) {
    const st = this.gameState;
    if (!st || st.modeId !== 'candy') return;
    const { r1, c1, r2, c2 } = anim;

    if (anim.reverting) {
      return;
    }

    const tmp = st.board[r1][c1];
    st.board[r1][c1] = st.board[r2][c2];
    st.board[r2][c2] = tmp;

    // Preserve static jelly layer at tile positions
    const j1 = st.board[r1][c1]?.jelly || 0;
    const j2 = st.board[r2][c2]?.jelly || 0;
    if (st.board[r1][c1]) st.board[r1][c1].jelly = j2;
    if (st.board[r2][c2]) st.board[r2][c2].jelly = j1;

    let step = resolveSpecialComboSwap(st.board, r1, c1, r2, c2);
    if (!step) {
      step = resolveCandyStep(st.board, [
        [r2, c2],
        [r1, c1],
      ]);
    }

    if (!step) {
      // Invalid swap -> swap back & animate bounce revert
      const back = st.board[r1][c1];
      st.board[r1][c1] = st.board[r2][c2];
      st.board[r2][c2] = back;
      const bj1 = st.board[r1][c1]?.jelly || 0;
      const bj2 = st.board[r2][c2]?.jelly || 0;
      if (st.board[r1][c1]) st.board[r1][c1].jelly = bj2;
      if (st.board[r2][c2]) st.board[r2][c2].jelly = bj1;

      audio.playInvalid();
      st.swapAnim = {
        r1,
        c1,
        r2,
        c2,
        progress: 0,
        duration: 0.16,
        reverting: true,
      };
      return;
    }

    st.movesLeft = Math.max(0, st.movesLeft - 1);
    st.movesCount += 1;
    st.cascadeCombo = 0;
    this.executeCandyClearStep(step);
  }

  executeCandyClearStep(step) {
    const st = this.gameState;
    if (!st || st.modeId !== 'candy') return;

    st.cascadeCombo += 1;
    const m = this.renderer.computeCandyMetrics();

    if (step.beams && step.beams.length > 0) {
      audio.playColorBomb();
      for (const bm of step.beams) {
        const pal = CANDY_PALETTE[bm.color] || CANDY_PALETTE[0];
        this.renderer.spawnBeam(
          m.x + (bm.fromC + 0.5) * m.cellSize,
          m.y + (bm.fromR + 0.5) * m.cellSize,
          m.x + (bm.toC + 0.5) * m.cellSize,
          m.y + (bm.toR + 0.5) * m.cellSize,
          pal.light
        );
      }
    }

    if (step.specialTriggers && step.specialTriggers.length > 0) {
      audio.playBomb();
      for (const tr of step.specialTriggers) {
        const pal = CANDY_PALETTE[tr.color] || { light: '#FFC83D' };
        this.renderer.spawnShockwave(
          m.x + (tr.c + 0.5) * m.cellSize,
          m.y + (tr.r + 0.5) * m.cellSize,
          pal.light,
          m.cellSize * (tr.special === 'color_bomb' ? 3.5 : 2.1)
        );
      }
    }

    const res = applyCandyClearAndGravity(st.board, step, st.numColors, st.collectGoals);
    for (const pv of res.poppedVisuals) {
      const pal = CANDY_PALETTE[pv.color] || { light: '#FFC83D' };
      const px = m.x + pv.c * m.cellSize;
      const py = m.y + pv.r * m.cellSize;
      this.renderer.spawnCellFlash(px + 2, py + 2, m.cellSize - 4, pal.light);
      this.renderer.spawnSparkles(
        px + m.cellSize * 0.5,
        py + m.cellSize * 0.5,
        pal.light,
        4
      );
    }

    const rawGain = res.clearedCount * 40 * st.cascadeCombo + res.jellyCleared * 75;
    st.score += Math.round(rawGain * (st.scoreMult || 1));
    st.jellyLeft = countRemainingJelly(st.board);
    audio.playMatch(st.cascadeCombo);

    if (st.cascadeCombo >= 2 || res.clearedCount >= 6) {
      const idx = Math.min(CANDY_CALLOUTS.length - 1, st.cascadeCombo - 1);
      this.renderer.spawnPopup(
        m.x + m.side / 2,
        m.y + m.side * 0.42,
        CANDY_CALLOUTS[idx],
        '#FFC83D'
      );
    }

    this.updateCandyHud();
    this.updateActionButtons();
    st.fallAnim = { progress: 0, duration: 0.22 };
  }

  finishCandyFall() {
    const st = this.gameState;
    if (!st || st.modeId !== 'candy') return;

    for (let r = 0; r < CANDY_SIZE; r++) {
      for (let c = 0; c < CANDY_SIZE; c++) {
        if (st.board[r][c]) st.board[r][c].fallFromRow = null;
      }
    }

    const nextStep = resolveCandyStep(st.board);
    if (nextStep) {
      this.executeCandyClearStep(nextStep);
      return;
    }

    const goalsDone = st.collectGoals.every((g) => g.current >= g.target);
    const won = goalsDone && st.jellyLeft === 0 && st.score >= st.targetScore;
    if (won) {
      if (st.movesLeft > 0) {
        const bonus = st.movesLeft * 150;
        st.score += bonus;
        this.updateCandyHud();
        const m = this.renderer.computeCandyMetrics();
        this.renderer.spawnPopup(m.x + m.side / 2, m.y + m.side * 0.45, `Sugar Crush! +${bonus}`, '#2EE59D');
        audio.playTubeComplete();
      }
      this.handleLevelWin();
      return;
    }

    if (st.movesLeft <= 0) {
      this.openCandyOutOfMovesModal();
      return;
    }

    if (!findCandyHint(st.board)) {
      shuffleCandyBoard(st.board, st.numColors);
      this.showToast('No moves — Shuffling candies!');
    }
  }

  applyCandyHammer(r, c) {
    const st = this.gameState;
    if (!st || st.modeId !== 'candy') return;
    st.hammerArmed = false;
    st.selectedCell = null;

    const m = this.renderer.computeCandyMetrics();
    this.renderer.spawnShockwave(
      m.x + (c + 0.5) * m.cellSize,
      m.y + (r + 0.5) * m.cellSize,
      '#FFC83D',
      m.cellSize * 1.8
    );
    audio.playBomb();

    const target = st.board[r][c];
    const toClear = new Map([[`${r},${c}`, [r, c]]]);
    const beams = [];

    if (target && target.special === 'striped_h') {
      for (let cc = 0; cc < CANDY_SIZE; cc++) toClear.set(`${r},${cc}`, [r, cc]);
    } else if (target && target.special === 'striped_v') {
      for (let rr = 0; rr < CANDY_SIZE; rr++) toClear.set(`${rr},${c}`, [rr, c]);
    } else if (target && target.special === 'wrapped') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < CANDY_SIZE && nc >= 0 && nc < CANDY_SIZE) {
            toClear.set(`${nr},${nc}`, [nr, nc]);
          }
        }
      }
    } else if (target && target.special === 'color_bomb') {
      const targetColor = Math.floor(Math.random() * st.numColors);
      for (let rr = 0; rr < CANDY_SIZE; rr++) {
        for (let cc = 0; cc < CANDY_SIZE; cc++) {
          if (st.board[rr][cc] && st.board[rr][cc].color === targetColor) {
            toClear.set(`${rr},${cc}`, [rr, cc]);
            beams.push({ fromR: r, fromC: c, toR: rr, toC: cc, color: targetColor });
          }
        }
      }
    }

    const step = {
      clearedCells: Array.from(toClear.values()),
      spawns: [],
      specialTriggers: [{ r, c, special: target?.special || 'wrapped', color: target?.color ?? 0 }],
      beams,
    };
    st.cascadeCombo = 0;
    this.executeCandyClearStep(step);
  }

  // -------------------------
  // BLOCK BLAST GAMEPLAY
  // -------------------------
  handleBlockPointerDown(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'blocks' || st.won || st.lost) return;

    const hit = this.renderer.getBlockHitTarget(px, py);
    if (!hit) {
      st.selectedPieceIdx = -1;
      st.hoverAnchor = null;
      return;
    }

    if (st.bombArmed && hit.area === 'board') {
      this.applyBlockBomb(hit.r, hit.c);
      return;
    }

    if (hit.area === 'tray') {
      const piece = st.tray[hit.idx];
      if (!piece || piece.used) return;
      const anchor = this.renderer.screenPointToBlockAnchor(px, py, piece, true);
      st.dragState = {
        pieceIdx: hit.idx,
        startX: px,
        startY: py,
        moved: false,
        drawX: anchor.drawX,
        drawY: anchor.drawY,
        anchorR: anchor.r0,
        anchorC: anchor.c0,
      };
      audio.playPick();
      return;
    }

    if (hit.area === 'board' && st.selectedPieceIdx >= 0) {
      const piece = st.tray[st.selectedPieceIdx];
      if (piece && !piece.used) {
        const anchor = this.renderer.screenPointToBlockAnchor(px, py, piece, false);
        if (canPlacePiece(st.board, piece, anchor.r0, anchor.c0)) {
          this.executeBlockPlacement(st.selectedPieceIdx, anchor.r0, anchor.c0);
        } else {
          audio.playInvalid();
          this.showToast('Does not fit there!');
        }
      }
    }
  }

  handleBlockPointerMove(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'blocks') return;

    if (st.dragState) {
      const piece = st.tray[st.dragState.pieceIdx];
      if (!piece) return;
      const dx = px - st.dragState.startX;
      const dy = py - st.dragState.startY;
      if (dx * dx + dy * dy > 10 * 10) {
        st.dragState.moved = true;
      }
      const anchor = this.renderer.screenPointToBlockAnchor(px, py, piece, true);
      st.dragState.drawX = anchor.drawX;
      st.dragState.drawY = anchor.drawY;
      st.dragState.anchorR = anchor.r0;
      st.dragState.anchorC = anchor.c0;
    } else if (st.selectedPieceIdx >= 0) {
      const piece = st.tray[st.selectedPieceIdx];
      const hit = this.renderer.getBlockHitTarget(px, py);
      if (piece && hit && hit.area === 'board') {
        const anchor = this.renderer.screenPointToBlockAnchor(px, py, piece, false);
        st.hoverAnchor = { r0: anchor.r0, c0: anchor.c0 };
      } else {
        st.hoverAnchor = null;
      }
    }
  }

  handleBlockPointerUp(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'blocks' || !st.dragState) return;
    const drag = st.dragState;
    st.dragState = null;

    const piece = st.tray[drag.pieceIdx];
    if (!piece || piece.used) return;

    if (!drag.moved) {
      st.selectedPieceIdx = st.selectedPieceIdx === drag.pieceIdx ? -1 : drag.pieceIdx;
      st.hoverAnchor = null;
      return;
    }

    const anchor = this.renderer.screenPointToBlockAnchor(px, py, piece, true);
    if (canPlacePiece(st.board, piece, anchor.r0, anchor.c0)) {
      this.executeBlockPlacement(drag.pieceIdx, anchor.r0, anchor.c0);
    } else {
      audio.playInvalid();
    }
  }

  executeBlockPlacement(pieceIdx, r0, c0) {
    const st = this.gameState;
    const piece = st.tray[pieceIdx];
    if (!piece || piece.used) return;

    st.undoStack.push({
      board: st.board.map((row) => row.map((cell) => (cell ? { ...cell } : null))),
      tray: st.tray.map((p) => ({ ...p, cells: p.cells.map((c) => c.slice()) })),
      score: st.score,
      streak: st.streak,
      movesCount: st.movesCount,
    });

    const res = placePieceAndClear(st.board, piece, r0, c0, st.streak);
    const ptsEarned = Math.round(res.points * (st.scoreMult || 1));
    st.score += ptsEarned;
    st.streak = res.nextStreak;
    st.movesCount += 1;
    st.selectedPieceIdx = -1;
    st.hoverAnchor = null;
    st.blockHint = null;

    const m = this.renderer.computeBlockMetrics();
    if (res.linesCleared > 0) {
      audio.playLineClear(res.linesCleared);
      for (const cc of res.clearedCells) {
        const col = getBlockColorObj(cc.color);
        const bx = m.x + cc.c * m.cellSize;
        const by = m.y + cc.r * m.cellSize;
        this.renderer.spawnCellFlash(bx + 2, by + 2, m.cellSize - 4, col.light);
        this.renderer.spawnSparkles(bx + m.cellSize / 2, by + m.cellSize / 2, col.light, 3);
      }
      const lineCoins = (st.lineClearCoins || 0) * res.linesCleared;
      if (lineCoins > 0) {
        storage.addCoins(lineCoins);
        this.syncCoinsUI();
      }
      const cIdx = Math.min(BLOCK_CALLOUTS.length - 1, Math.max(0, res.linesCleared + (st.streak > 1 ? 1 : 0) - 1));
      this.renderer.spawnPopup(
        m.x + m.side / 2,
        m.y + m.side * 0.45,
        `${BLOCK_CALLOUTS[cIdx]} +${ptsEarned}${lineCoins > 0 ? ` (+${lineCoins}c)` : ''}`,
        '#FFC83D'
      );
    } else {
      audio.playBlockPlace();
    }

    this.updateArcadeHud();
    this.updateActionButtons();

    if (st.score >= st.targetScore) {
      this.handleLevelWin();
      return;
    }

    if (st.tray.every((p) => p.used)) {
      st.tray = dealBlockTray(st.board, st.rng, st.level);
    }

    if (!hasAnyPiecePlacement(st.board, st.tray)) {
      this.openBlockOutOfSpaceModal();
    }
  }

  applyBlockBomb(centerR, centerC) {
    const st = this.gameState;
    if (!st || st.modeId !== 'blocks') return;
    st.bombArmed = false;
    const m = this.renderer.computeBlockMetrics();
    const cx = m.x + (centerC + 0.5) * m.cellSize;
    const cy = m.y + (centerR + 0.5) * m.cellSize;

    const cleared = blastBlockArea(st.board, centerR, centerC);
    this.renderer.spawnShockwave(cx, cy, '#FFC83D', m.cellSize * 2.2);
    for (const cc of cleared) {
      const col = getBlockColorObj(cc.color);
      this.renderer.spawnCellFlash(
        m.x + cc.c * m.cellSize + 2,
        m.y + cc.r * m.cellSize + 2,
        m.cellSize - 4,
        col.light
      );
      this.renderer.spawnSparkles(
        m.x + (cc.c + 0.5) * m.cellSize,
        m.y + (cc.r + 0.5) * m.cellSize,
        col.light,
        5
      );
    }
    st.score += cleared.length * 25;
    audio.playBomb();
    this.updateArcadeHud();
    this.updateActionButtons();

    if (st.score >= st.targetScore) {
      this.handleLevelWin();
    }
  }

  // -------------------------
  // COLOR LINK (FLOW PIPES) GAMEPLAY
  // -------------------------
  findFlowEndpointAtCell(st, r, c) {
    for (const pair of st.pairs) {
      if (pair.start[0] === r && pair.start[1] === c) return pair;
      if (pair.end[0] === r && pair.end[1] === c) return pair;
    }
    return null;
  }

  handleFlowPointerDown(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'flow' || st.won || st.lost) return;
    const cell = this.renderer.getFlowCellAtPoint(px, py, st.size);
    if (!cell) return;

    const endPair = this.findFlowEndpointAtCell(st, cell.r, cell.c);
    if (endPair) {
      const hadExistingPath = (st.paths[endPair.colorId] || []).length > 1;
      st.undoStack.push({
        paths: Object.fromEntries(
          Object.entries(st.paths).map(([k, v]) => [k, v.map((pt) => pt.slice())])
        ),
        movesCount: st.movesCount,
      });
      st.flowTouchHadPath = hadExistingPath;
      st.activeFlowColor = endPair.colorId;
      st.paths[endPair.colorId] = [[cell.r, cell.c]];
      st.flowHint = null;
      audio.playFlowSnap();
      this.updateArcadeHud();
      return;
    }

    for (const pair of st.pairs) {
      const path = st.paths[pair.colorId] || [];
      const hitIdx = path.findIndex((pt) => pt[0] === cell.r && pt[1] === cell.c);
      if (hitIdx >= 0) {
        st.undoStack.push({
          paths: Object.fromEntries(
            Object.entries(st.paths).map(([k, v]) => [k, v.map((pt) => pt.slice())])
          ),
          movesCount: st.movesCount,
        });
        st.flowTouchHadPath = true;
        st.activeFlowColor = pair.colorId;
        st.paths[pair.colorId] = path.slice(0, hitIdx + 1);
        st.flowHint = null;
        audio.playFlowSnap();
        this.updateArcadeHud();
        return;
      }
    }
  }

  handleFlowPointerMove(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'flow' || st.activeFlowColor === null) return;
    const cell = this.renderer.getFlowCellAtPoint(px, py, st.size);
    if (!cell) return;

    const cid = st.activeFlowColor;
    const activePair = st.pairs.find((p) => p.colorId === cid);
    if (!activePair) return;

    let path = st.paths[cid];
    if (!path || path.length === 0) return;

    const tryStep = (nr, nc) => {
      if (nr < 0 || nr >= st.size || nc < 0 || nc >= st.size) return 'blocked';

      // Backtrack 1 cell
      if (path.length >= 2) {
        const prev = path[path.length - 2];
        if (prev[0] === nr && prev[1] === nc) {
          path.pop();
          audio.playFlowSnap();
          return 'moved';
        }
      }

      // Stop if already connected at both endpoints
      if (isFlowPairConnected(activePair, path)) return 'done';

      // Cannot step onto another color's endpoint node
      const hitEndpoint = this.findFlowEndpointAtCell(st, nr, nc);
      if (hitEndpoint && hitEndpoint.colorId !== cid) return 'blocked';

      // Check loop onto own existing path -> truncate cleanly
      const selfIdx = path.findIndex((pt) => pt[0] === nr && pt[1] === nc);
      if (selfIdx >= 0) {
        path = path.slice(0, selfIdx + 1);
        st.paths[cid] = path;
        audio.playFlowSnap();
        return 'moved';
      }

      // Cut across any other color's pipe cleanly
      for (const other of st.pairs) {
        if (other.colorId === cid) continue;
        const op = st.paths[other.colorId];
        if (!op || op.length === 0) continue;
        const cutIdx = op.findIndex((pt) => pt[0] === nr && pt[1] === nc);
        if (cutIdx >= 0) {
          st.paths[other.colorId] = cutIdx <= 1 ? [] : op.slice(0, cutIdx);
        }
      }

      path.push([nr, nc]);
      if (isFlowPairConnected(activePair, path)) {
        audio.playFlowConnect();
        const m = this.renderer.computeFlowMetrics(st.size);
        const col = ITEM_COLORS[cid] || ITEM_COLORS[0];
        const px = m.x + (nc + 0.5) * m.cellSize;
        const py = m.y + (nr + 0.5) * m.cellSize;
        this.renderer.spawnSparkles(px, py, col.light, 14);
        if (st.pairCoins > 0 && !st.rewardedPairs?.[cid]) {
          st.rewardedPairs = st.rewardedPairs || {};
          st.rewardedPairs[cid] = true;
          storage.addCoins(st.pairCoins);
          this.syncCoinsUI();
          this.renderer.spawnPopup(px, py - 14, `+${st.pairCoins} COINS`, '#FFE600');
        }
        return 'done';
      }
      audio.playFlowSnap();
      return 'moved';
    };

    let guard = 0;
    let justConnected = false;
    while (guard < 12) {
      guard++;
      const head = path[path.length - 1];
      if (head[0] === cell.r && head[1] === cell.c) break;

      const dr = cell.r - head[0];
      const dc = cell.c - head[1];
      const candidates = [];
      if (Math.abs(dr) >= Math.abs(dc)) {
        if (dr !== 0) candidates.push([head[0] + (dr > 0 ? 1 : -1), head[1]]);
        if (dc !== 0) candidates.push([head[0], head[1] + (dc > 0 ? 1 : -1)]);
      } else {
        if (dc !== 0) candidates.push([head[0], head[1] + (dc > 0 ? 1 : -1)]);
        if (dr !== 0) candidates.push([head[0] + (dr > 0 ? 1 : -1), head[1]]);
      }

      let outcome = 'blocked';
      for (const [nr, nc] of candidates) {
        outcome = tryStep(nr, nc);
        if (outcome === 'moved' || outcome === 'done') break;
      }
      if (outcome === 'done') {
        justConnected = true;
        break;
      }
      if (outcome !== 'moved') break;
    }

    if (justConnected) {
      const stats = getFlowStats(st.size, st.pairs, st.paths);
      if (stats.won && !st.won && !st.winPending) {
        st.winPending = true;
        st.activeFlowColor = null;
        st.movesCount += 1;
        st.flowTouchHadPath = false;
        this.updateArcadeHud();
        this.updateActionButtons();
        window.setTimeout(() => {
          if (this.gameState === st && !st.won) {
            this.handleLevelWin();
          }
        }, 220);
        return;
      }
    }

    this.updateArcadeHud();
  }

  handleFlowPointerUp() {
    const st = this.gameState;
    if (!st || st.modeId !== 'flow' || st.activeFlowColor === null) return;
    const cid = st.activeFlowColor;
    st.activeFlowColor = null;

    const path = st.paths[cid] || [];
    if (path.length <= 1) {
      st.paths[cid] = [];
      // Pop unused undo snapshot if player just tapped an empty endpoint without drawing
      if (!st.flowTouchHadPath && st.undoStack.length > 0) {
        st.undoStack.pop();
      }
    } else {
      st.movesCount += 1;
    }
    st.flowTouchHadPath = false;

    this.updateArcadeHud();
    this.updateActionButtons();

    const stats = getFlowStats(st.size, st.pairs, st.paths);
    if (stats.won && !st.won && !st.winPending) {
      st.winPending = true;
      window.setTimeout(() => {
        if (this.gameState === st && !st.won) {
          this.handleLevelWin();
        }
      }, 140);
    }
  }

  // -------------------------
  // LUDO MASTER GAMEPLAY
  // -------------------------
  handleLudoTap(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'ludo' || st.won) return;
    const ap = st.players[st.currentPlayerIdx];
    if (!ap || ap.type !== 'human') return;

    const hit = this.renderer.getLudoHitTarget(px, py, st);
    if (!hit) return;

    if (hit.type === 'dice' && st.phase === 'wait_roll') {
      this.rollLudoDice(true);
      return;
    }

    if (hit.type === 'token' && st.phase === 'choose_move') {
      const mv = st.legalMoves.find((m) => m.tokenIdx === hit.tokenIdx);
      if (mv) {
        this.startLudoTokenMove(mv);
      }
    }
  }

  rollLudoDice(fromHuman = false) {
    const st = this.gameState;
    if (!st || st.modeId !== 'ludo' || st.won || st.phase !== 'wait_roll' || st.diceRollAnim) return;
    const ap = st.players[st.currentPlayerIdx];
    if (!ap) return;
    if (fromHuman && ap.type !== 'human') return;

    const ludoLuckLv = ap.type === 'human' ? storage.getUpgradeLevel('ludo_luck') : 0;
    const sixProb = Math.min(0.46, 1 / 6 + ludoLuckLv * 0.055);
    const targetVal =
      ludoLuckLv > 0 && Math.random() < sixProb ? 6 : 1 + Math.floor(Math.random() * 6);
    st.phase = 'rolling';
    st.legalMoves = [];
    st.diceRollAnim = {
      progress: 0,
      duration: 0.42,
      targetVal,
      displayVal: 1 + Math.floor(Math.random() * 6),
      tickAccum: 0,
    };
    st.statusText = `${ap.name} rolling dice...`;
    audio.playDiceRoll();
    this.updateArcadeHud();
    this.updateActionButtons();
  }

  finishLudoDiceRoll(targetVal) {
    const st = this.gameState;
    if (!st || st.modeId !== 'ludo' || st.won) return;
    const ap = st.players[st.currentPlayerIdx];
    if (!ap) return;

    st.diceValue = targetVal;
    if (targetVal === 6) {
      st.consecutiveSixes += 1;
      if (st.consecutiveSixes >= 3) {
        st.consecutiveSixes = 0;
        st.statusText = `${ap.name} rolled Triple 6! Turn passed.`;
        st.phase = 'no_move_wait';
        st.botThinkTimer = 0.72;
        audio.playInvalid();
        this.updateArcadeHud();
        this.updateActionButtons();
        return;
      }
      audio.playSixRoll();
      const dm = this.renderer.computeLudoMetrics();
      const dr = dm.diceRect;
      this.renderer.spawnSparkles(dr.x + dr.size / 2, dr.y + dr.size / 2, '#FFD426', 16);
      this.renderer.spawnPopup(dr.x + dr.size / 2, dr.y - 8, 'SIX! +1', '#FFD426');
    } else {
      st.consecutiveSixes = 0;
    }

    const legal = getLegalTokenMoves(ap, targetVal);
    if (legal.length === 0) {
      st.statusText = `${ap.name} rolled ${targetVal} — No valid move`;
      st.phase = 'no_move_wait';
      st.botThinkTimer = 0.56;
      this.updateArcadeHud();
      this.updateActionButtons();
      return;
    }

    st.legalMoves = legal;

    if (ap.type === 'bot') {
      st.statusText = `${ap.name} rolled ${targetVal}!`;
      st.phase = 'bot_choose';
      st.botThinkTimer = 0.34;
      this.updateArcadeHud();
      this.updateActionButtons();
      return;
    }

    // Auto-move when only 1 legal move OR all movable pawns are waiting in yard on a 6
    const allInYard = legal.every((m) => m.from === -1);
    if (legal.length === 1 || allInYard) {
      st.statusText = `${ap.name} rolled ${targetVal}! Moving pawn...`;
      st.phase = 'auto_move';
      st.autoMovePending = legal[0];
      st.botThinkTimer = 0.24;
      this.updateArcadeHud();
      this.updateActionButtons();
      return;
    }

    st.statusText = `Rolled ${targetVal}! Tap a glowing pawn`;
    st.phase = 'choose_move';
    this.updateArcadeHud();
    this.updateActionButtons();
  }

  startLudoTokenMove(move) {
    const st = this.gameState;
    if (!st || st.modeId !== 'ludo' || st.won) return;
    const ap = st.players[st.currentPlayerIdx];
    if (!ap) return;

    const steps = getMoveHopSteps(move.from, move.to);
    const stepCount = Math.max(1, steps.length - 1);
    st.phase = 'moving';
    st.legalMoves = [];
    st.autoMovePending = null;
    st.movesCount += 1;
    st.moveAnim = {
      playerId: ap.id,
      tokenIdx: move.tokenIdx,
      steps,
      progress: 0,
      duration: move.from === -1 ? 0.24 : Math.max(0.22, stepCount * 0.105),
      lastHopStep: -1,
      targetTo: move.to,
    };
    audio.playLudoHop(0);
    this.updateActionButtons();
  }

  finishLudoTokenMove(anim) {
    const st = this.gameState;
    if (!st || st.modeId !== 'ludo') return;
    const player = st.players[anim.playerId];
    if (!player) return;

    player.tokens[anim.tokenIdx] = anim.targetTo;
    const m = this.renderer.computeLudoMetrics();
    const coord = getTokenBoardGridCoord(player.id, anim.tokenIdx, anim.targetTo);
    const fx = m.x + (coord.c + 0.5) * m.cellSize;
    const fy = m.y + (coord.r + 0.5) * m.cellSize;

    let reachedHome = false;
    // Soft landing ripple ring on every token arrival
    this.renderer.spawnShockwave(fx, fy, player.hex, m.cellSize * 1.15);

    if (anim.targetTo === 56) {
      reachedHome = true;
      st.ludoShake = 0.75;
      audio.playLudoHome();
      this.renderer.spawnSparkles(fx, fy, '#FFD426', 28);
      this.renderer.spawnShockwave(fx, fy, '#FFD426', m.cellSize * 2.4);
      const ludoBoostLv = player.type === 'human' ? storage.getUpgradeLevel('ludo_boost') : 0;
      const homeCoins = ludoBoostLv * 10;
      if (homeCoins > 0) {
        storage.addCoins(homeCoins);
        this.syncCoinsUI();
      }
      this.renderer.spawnPopup(fx, fy - 12, homeCoins > 0 ? `HOME! +${homeCoins}c` : 'HOME!', '#FFD426');
    }

    let captures = [];
    if (anim.targetTo >= 0 && anim.targetTo <= 50) {
      const gIdx = getGlobalTrackIndex(player.id, anim.targetTo);
      captures = findOpponentsAtGlobalIndex(st.players, player.id, gIdx);
      for (const cap of captures) {
        st.players[cap.playerId].tokens[cap.tokenIdx] = -1;
      }
      if (captures.length > 0) {
        st.ludoShake = 1.0;
        audio.playLudoCapture();
        this.renderer.spawnShockwave(fx, fy, player.hex, m.cellSize * 2.4);
        this.renderer.spawnSparkles(fx, fy, '#FFFFFF', 22);
        const ludoLuckLv = player.type === 'human' ? storage.getUpgradeLevel('ludo_luck') : 0;
        const cutCoins = captures.length * ludoLuckLv * 12;
        if (cutCoins > 0) {
          storage.addCoins(cutCoins);
          this.syncCoinsUI();
        }
        this.renderer.spawnPopup(
          fx,
          fy - 14,
          cutCoins > 0 ? `CUT! +${cutCoins}c` : 'CUT! +1 ROLL',
          '#FF2E93'
        );
      } else if (SAFE_TRACK_INDICES.has(gIdx) && anim.targetTo > 0) {
        audio.playLudoSafeStar();
        this.renderer.spawnSparkles(fx, fy, '#00E5FF', 12);
      }
    }

    if (hasPlayerWon(player)) {
      st.won = true;
      st.phase = 'won';
      st.statusText = `${player.name} (${player.colorName}) Wins!`;
      this.updateArcadeHud();
      this.updateActionButtons();
      this.openLudoWinModal(player);
      return;
    }

    // Bonus roll on rolling 6, capturing opponent, or reaching Home
    if (st.diceValue === 6 || captures.length > 0 || reachedHome) {
      const reason = captures.length > 0 ? 'Capture Bonus' : reachedHome ? 'Home Bonus' : 'Rolled 6';
      st.phase = 'wait_roll';
      st.statusText = `${reason}! ${player.name} rolls again!`;
      st.botThinkTimer = player.type === 'bot' ? 0.48 : 0;
    } else {
      this.advanceLudoTurn();
    }

    this.updateArcadeHud();
    this.updateActionButtons();
  }

  advanceLudoTurn() {
    const st = this.gameState;
    if (!st || st.modeId !== 'ludo' || st.won) return;
    st.consecutiveSixes = 0;
    st.currentPlayerIdx = getNextActivePlayerIndex(st.players, st.currentPlayerIdx);
    const nextPlayer = st.players[st.currentPlayerIdx];
    st.phase = 'wait_roll';
    st.statusText = `${nextPlayer.name}'s Turn — ${nextPlayer.type === 'bot' ? 'Bot thinking...' : 'Roll Dice!'}`;
    st.botThinkTimer = nextPlayer.type === 'bot' ? 0.46 : 0;
    if (nextPlayer.type === 'human') {
      audio.playLudoTurn();
    }
    this.updateArcadeHud();
    this.updateActionButtons();
  }

  openLudoWinModal(winner) {
    const isHumanWinner = winner.type === 'human';
    let coinsEarned = 0;
    let ludoWinMeta = null;
    if (isHumanWinner) {
      const ludoBoostLv = storage.getUpgradeLevel('ludo_boost');
      const rawCoins = COIN_PRICES.winBase + 3 * COIN_PRICES.winPerStar;
      const baseCoins = Math.round(rawCoins * (1 + ludoBoostLv * 0.15));
      ludoWinMeta = storage.recordWin('ludo', this.gameState.level, 3, baseCoins);
      coinsEarned = ludoWinMeta.finalCoins || baseCoins;
      gameManager.recordSession('ludo', this.gameState.level || 1, 'win', 300, 3);
      this.syncCoinsUI();
      audio.playLevelWin();
      this.confetti.start();
    } else {
      gameManager.recordSession('ludo', this.gameState.level || 1, 'lose', 0, 0);
      audio.playInvalid();
    }

    const doneSummary = this.gameState.players
      .filter((p) => p.type !== 'off')
      .map(
        (p) =>
          `<span style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid ${p.hex};font-size:11px;font-weight:800;">
            <span style="width:8px;height:8px;border-radius:50%;background:${p.hex};"></span>
            ${p.name}: ${countFinishedTokens(p)}/4
          </span>`
      )
      .join('');

    const ludoDrop = ludoWinMeta?.artifactDrop;
    const ludoArtHtml = ludoDrop?.artifact
      ? `
      <div class="win-artifact-banner" style="border-color:${ludoDrop.artifact.hex};">
        <div class="win-artifact-banner-icon">${renderArtifactSvg(ludoDrop.artifact, 42)}</div>
        <div>
          <div class="win-artifact-banner-title">${ludoDrop.isNew ? 'New Artifact Discovered!' : 'Artifact Refined!'}</div>
          <div class="win-artifact-banner-name">${ludoDrop.artifact.name} (${ludoDrop.artifact.tier})</div>
          <div class="win-artifact-banner-sub">+${ludoDrop.artifact.coinBonusPct}% Coins &amp; +${ludoDrop.artifact.xpBonusPct}% XP passive bonus</div>
        </div>
      </div>
    `
      : '';

    this.openModal(
      'ludo-win',
      `
      <h2 class="modal-title">${isHumanWinner ? 'VICTORY!' : `${winner.name} WINS!`}</h2>
      <p class="modal-sub">${winner.colorName} (${winner.name}) reached Home with all 4 pawns!</p>
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-bottom:14px;">
        ${doneSummary}
      </div>
      ${ludoArtHtml}
      ${
        isHumanWinner
          ? `<div class="win-coins-box"><span class="icon">${ICONS.coin}</span><span>+${coinsEarned}</span></div>`
          : ''
      }
      <div class="modal-stack">
        <button id="btn-ludo-rematch" type="button" class="btn-primary">PLAY AGAIN</button>
        <button id="btn-ludo-change" type="button" class="btn-secondary">Change Players / Bots</button>
        <button id="btn-ludo-home" type="button" class="btn-secondary">Home</button>
      </div>
      `
    );

    $('btn-ludo-rematch').addEventListener('click', async () => {
      audio.playTap();
      if (isHumanWinner) {
        try {
          await adsBridge.maybeShowInterstitialOnNext(this.gameState?.level || 1);
        } catch (_err) {
          // Never block rematch
        }
      }
      this.startLudoMatch(storage.data.ludoSeats, (this.gameState?.level || 1) + (isHumanWinner ? 1 : 0));
    });
    $('btn-ludo-change').addEventListener('click', () => {
      audio.playTap();
      this.openLudoSetupModal();
    });
    $('btn-ludo-home').addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      this.renderHome();
      this.navigateTo('home');
    });
  }

  openLudoSetupModal() {
    let draftSeats = (storage.data.ludoSeats || ['human', 'bot', 'bot', 'bot']).slice();

    const matchesPreset = (preset) =>
      preset.seats.every((s, idx) => draftSeats[idx] === s);

    const roleLabel = (role) =>
      role === 'human'
        ? `<span class="icon">${ICONS.users}</span><span>PLAYER</span>`
        : role === 'bot'
        ? `<span class="icon">${ICONS.bot}</span><span>COMPUTER</span>`
        : `<span>OFF</span>`;

    const renderBody = () => {
      const presetsHtml = LUDO_PRESETS.map(
        (pr) => `
          <button type="button" class="ludo-preset-chip${matchesPreset(pr) ? ' active' : ''}" data-preset="${pr.id}">
            ${pr.label}
          </button>
        `
      ).join('');

      const seatsHtml = LUDO_COLORS.map((col, idx) => {
        const role = draftSeats[idx];
        return `
          <button type="button" class="ludo-seat-card${role === 'off' ? ' off' : ''}" data-seat="${idx}" style="border-color:${role === 'off' ? 'rgba(255,255,255,0.12)' : col.hex};">
            <div class="ludo-seat-head">
              <span class="ludo-seat-dot" style="background:${col.hex};"></span>
              <span>${col.name}</span>
            </div>
            <div class="ludo-seat-role" style="color:${role === 'human' ? '#00F5D4' : role === 'bot' ? '#FFD426' : '#94A3B8'};">
              ${roleLabel(role)}
            </div>
          </button>
        `;
      }).join('');

      this.openModal(
        'ludo-setup',
        `
        <button id="btn-ludo-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
        <h2 class="modal-title">Ludo Master Setup</h2>
        <p class="modal-sub">Pick quick mode or tap any color corner to toggle Player, Computer, or Off.</p>
        <div class="ludo-preset-grid">${presetsHtml}</div>
        <div class="ludo-seats-grid">${seatsHtml}</div>
        <div class="modal-stack">
          <button id="btn-ludo-start" type="button" class="btn-primary">START LUDO MATCH</button>
          <button id="btn-ludo-skins" type="button" class="btn-secondary"><span class="icon">${ICONS.palette}</span><span>Board &amp; Pawn Skins</span></button>
        </div>
        `
      );

      $('btn-ludo-close').addEventListener('click', () => {
        audio.playTap();
        this.closeModal();
      });

      document.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          const pid = btn.getAttribute('data-preset');
          const found = LUDO_PRESETS.find((p) => p.id === pid);
          if (found) {
            draftSeats = found.seats.slice();
            renderBody();
          }
        });
      });

      document.querySelectorAll('[data-seat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          const idx = Number(btn.getAttribute('data-seat'));
          const order = ['human', 'bot', 'off'];
          const next = order[(order.indexOf(draftSeats[idx]) + 1) % order.length];
          const candidate = draftSeats.slice();
          candidate[idx] = next;

          const activeCount = candidate.filter((s) => s !== 'off').length;
          const humanCount = candidate.filter((s) => s === 'human').length;
          if (activeCount < 2) {
            this.showToast('At least 2 players/computers needed!');
            return;
          }
          if (humanCount < 1) {
            this.showToast('Keep at least 1 Human player!');
            return;
          }
          draftSeats = candidate;
          renderBody();
        });
      });

      $('btn-ludo-start').addEventListener('click', () => {
        audio.playTap();
        this.startLudoMatch(draftSeats);
      });

      $('btn-ludo-skins').addEventListener('click', () => {
        audio.playTap();
        this.closeModal();
        this.activeModeId = 'ludo';
        this.renderSkinPicker('ludo');
        this.navigateTo('skins');
      });
    };

    renderBody();
  }

  // -------------------------
  // CUBE 2048 GAMEPLAY
  // -------------------------
  handle2048PointerDown(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'cube2048' || st.won || st.lost || st.slideAnim) return;

    if (st.hammerArmed) {
      const cell = this.renderer.get2048CellAtPoint(px, py);
      if (cell && st.board[cell.r][cell.c]) {
        this.apply2048Hammer(cell.r, cell.c);
      } else {
        this.showToast('Tap any cube to smash it!');
      }
      return;
    }

    const dpadDir = this.renderer.get2048DpadAtPoint(px, py);
    if (dpadDir) {
      this.execute2048Move(dpadDir);
      return;
    }

    this.swipe2048Start = { x: px, y: py };
  }

  handle2048PointerMove(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'cube2048' || !this.swipe2048Start) return;
    if (st.slideAnim || st.hammerArmed || st.won || st.lost) return;

    const dx = px - this.swipe2048Start.x;
    const dy = py - this.swipe2048Start.y;
    if (dx * dx + dy * dy < 22 * 22) return;

    this.swipe2048Start = null;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    this.execute2048Move(dir);
  }

  execute2048Move(dir) {
    const st = this.gameState;
    if (!st || st.modeId !== 'cube2048' || st.won || st.lost || st.slideAnim) return;

    const res = slideBoard2048(st.board, dir);
    if (!res.moved) {
      audio.playInvalid();
      return;
    }

    st.undoStack.push({
      board: st.board.map((row) => row.map((cell) => (cell ? { ...cell } : null))),
      score: st.score,
      maxTile: st.maxTile,
      movesCount: st.movesCount,
    });
    st.hint2048 = null;
    st.slideAnim = {
      progress: 0,
      duration: 0.11,
      items: res.animations,
      result: res,
    };
    audio.playSlide2048();
  }

  finish2048SlideAnim(anim) {
    const st = this.gameState;
    if (!st || st.modeId !== 'cube2048') return;
    const res = anim.result;

    st.board = res.newBoard;
    st.score += Math.round(res.scoreGained * (st.scoreMult || 1));
    st.movesCount += 1;
    spawn2048Tile(st.board, st.level <= 2 && st.movesCount < 4);
    st.maxTile = getMaxTile2048(st.board);

    if (res.maxMergedVal > 0) {
      audio.playMerge2048(res.maxMergedVal);
      const m = this.renderer.compute2048Metrics();
      for (const mc of res.mergedCells) {
        const sty = get2048Style(mc.val);
        const fx = m.x + m.innerPad + mc.c * (m.cellSize + m.gap) + m.cellSize / 2;
        const fy = m.y + m.innerPad + mc.r * (m.cellSize + m.gap) + m.cellSize / 2;
        this.renderer.spawnSparkles(fx, fy, sty.light, mc.val >= 64 ? 14 : 7);
        if (mc.val >= 16) {
          this.renderer.spawnPopup(fx, fy - 8, `${mc.val}!`, sty.light);
        }
      }
    }

    this.updateArcadeHud();
    this.updateActionButtons();

    if (st.maxTile >= st.targetTile) {
      this.handleLevelWin();
      return;
    }

    if (!has2048Moves(st.board)) {
      this.open2048NoMovesModal();
    }
  }

  apply2048Hammer(r, c) {
    const st = this.gameState;
    if (!st || st.modeId !== 'cube2048' || !st.board[r][c]) return;

    st.undoStack.push({
      board: st.board.map((row) => row.map((cell) => (cell ? { ...cell } : null))),
      score: st.score,
      maxTile: st.maxTile,
      movesCount: st.movesCount,
    });
    st.hammerArmed = false;

    const m = this.renderer.compute2048Metrics();
    const fx = m.x + m.innerPad + c * (m.cellSize + m.gap) + m.cellSize / 2;
    const fy = m.y + m.innerPad + r * (m.cellSize + m.gap) + m.cellSize / 2;
    const sty = get2048Style(st.board[r][c].val);
    st.board[r][c] = null;
    st.maxTile = getMaxTile2048(st.board);

    this.renderer.spawnShockwave(fx, fy, sty.light, m.cellSize * 1.6);
    this.renderer.spawnSparkles(fx, fy, sty.light, 14);
    audio.playBomb();
    this.updateArcadeHud();
    this.updateActionButtons();
  }

  open2048NoMovesModal() {
    const st = this.gameState;
    st.lost = true;
    storage.resetWinStreak();
    const adsOn = adsBridge.isAdsEnabled();
    this.openModal(
      'c2048-out',
      `
      <h2 class="modal-title">Grid Locked!</h2>
      <p class="modal-sub">Shuffle the board or undo your last move to keep merging.</p>
      <div class="modal-stack">
        <button id="btn-2048-shuffle" type="button" class="btn-primary">
          <span class="icon">${adsOn ? ICONS.adTv : ICONS.coin}</span>
          <span>Shuffle Grid (${COIN_PRICES.extraTube} Coins${adsOn ? ' or Ad' : ''})</span>
        </button>
        <button id="btn-2048-retry" type="button" class="btn-secondary">Restart Level</button>
      </div>
      `
    );

    $('btn-2048-shuffle').addEventListener('click', () => this.handleExtraTube());
    $('btn-2048-retry').addEventListener('click', () => {
      audio.playTap();
      this.startLevel(st.modeId, st.level);
    });
  }

  // -------------------------
  // STATE WAR (STATE.IO) GAMEPLAY
  // -------------------------
  adjustStateWarZoom(delta) {
    const st = this.gameState;
    if (!st || st.modeId !== 'statewar') return;
    const nextZoom = Math.max(1.0, Math.min(2.2, Math.round((st.zoom + delta) * 100) / 100));
    st.zoom = nextZoom;
    if (nextZoom <= 1.01) {
      st.zoom = 1;
      st.panX = 0;
      st.panY = 0;
    } else {
      const maxPan = Math.max(0, (st.zoom - 1) / (2 * st.zoom)) + 0.06;
      st.panX = Math.max(-maxPan, Math.min(maxPan, st.panX));
      st.panY = Math.max(-maxPan, Math.min(maxPan, st.panY));
    }
    this.updateArcadeHud();
  }

  handleStateWarPointerDown(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'statewar' || st.won || st.lost) return;

    const hitId = this.renderer.hitTestStateWar(px, py, st);
    if (hitId >= 0 && st.states[hitId]?.owner === 1) {
      this.swPointer = {
        mode: 'state',
        fromId: hitId,
        startX: px,
        startY: py,
        moved: false,
      };
      st.dragFromId = hitId;
      st.dragHoverId = hitId;
      st.dragPos = { x: px, y: py };
      return;
    }

    if (
      hitId >= 0 &&
      st.selectedStateId !== null &&
      st.states[st.selectedStateId]?.owner === 1 &&
      st.states[st.selectedStateId].neighbors.includes(hitId)
    ) {
      this.dispatchStateWarAttack(st.selectedStateId, hitId, 1);
      st.selectedStateId = null;
      this.swPointer = null;
      return;
    }

    this.swPointer = {
      mode: 'pan',
      startX: px,
      startY: py,
      origPanX: st.panX,
      origPanY: st.panY,
      moved: false,
    };
  }

  handleStateWarPointerMove(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'statewar' || !this.swPointer) return;
    const dx = px - this.swPointer.startX;
    const dy = py - this.swPointer.startY;
    if (dx * dx + dy * dy > 12 * 12) {
      this.swPointer.moved = true;
    }

    if (this.swPointer.mode === 'state') {
      st.dragPos = { x: px, y: py };
      const hoverId = this.renderer.hitTestStateWar(px, py, st);
      st.dragHoverId = hoverId >= 0 ? hoverId : null;
      return;
    }

    if (this.swPointer.mode === 'pan' && st.zoom > 1.02) {
      const m = this.renderer.computeStateWarMetrics();
      const maxPan = Math.max(0, (st.zoom - 1) / (2 * st.zoom)) + 0.06;
      const nx = this.swPointer.origPanX - dx / (m.w * st.zoom);
      const ny = this.swPointer.origPanY - dy / (m.h * st.zoom);
      st.panX = Math.max(-maxPan, Math.min(maxPan, nx));
      st.panY = Math.max(-maxPan, Math.min(maxPan, ny));
    }
  }

  handleStateWarPointerUp(px, py) {
    const st = this.gameState;
    const ptr = this.swPointer;
    this.swPointer = null;
    if (!st || st.modeId !== 'statewar') return;

    const dragFrom = st.dragFromId;
    st.dragFromId = null;
    st.dragHoverId = null;
    st.dragPos = null;
    if (!ptr || st.won || st.lost) return;

    const targetId = this.renderer.hitTestStateWar(px, py, st);
    if (ptr.mode === 'state') {
      if (ptr.moved && targetId >= 0 && targetId !== dragFrom) {
        this.dispatchStateWarAttack(dragFrom, targetId, 1);
        st.selectedStateId = null;
      } else if (!ptr.moved) {
        if (st.selectedStateId === dragFrom) {
          st.selectedStateId = null;
          audio.playDrop();
        } else {
          st.selectedStateId = dragFrom;
          audio.playPick();
        }
      }
      return;
    }

    if (ptr.mode === 'pan' && !ptr.moved) {
      if (targetId < 0) {
        st.selectedStateId = null;
      } else if (
        st.selectedStateId !== null &&
        st.states[st.selectedStateId]?.owner === 1 &&
        !st.states[st.selectedStateId].neighbors.includes(targetId)
      ) {
        audio.playInvalid();
        this.showToast('Tap a glowing neighboring state!');
      }
    }
  }

  dispatchStateWarAttack(fromId, toId, expectedOwner = 1) {
    const st = this.gameState;
    if (!st || st.modeId !== 'statewar' || st.won || st.lost) return false;
    const fromS = st.states[fromId];
    const toS = st.states[toId];
    if (!fromS || !toS || fromS.owner !== expectedOwner) return false;

    if (!fromS.neighbors.includes(toId)) {
      if (expectedOwner === 1) {
        audio.playInvalid();
        this.showToast('Only neighboring states can be attacked!');
      }
      return false;
    }

    const available = Math.floor(fromS.troops);
    if (available < 2) {
      if (expectedOwner === 1) {
        audio.playInvalid();
        this.showToast('Need at least 2 troops to attack!');
      }
      return false;
    }

    // Player sends ALL troops except 1 (e.g. 100 -> 99, 200 -> 199) in a calm continuous stream
    // ONLY player gets speed boost from sw_surge upgrade + Compass Relic!
    if (expectedOwner === 1) {
      if (!st.streams) st.streams = [];
      st.streams = st.streams.filter((s) => !(s.owner === 1 && s.fromId === fromId));
      fromS.troops = available;
      const totalToSend = Math.max(1, available - 1);
      const waveCount = totalToSend <= 10 ? Math.min(totalToSend, 5) : 16;
      const waveSize = Math.max(1, Math.ceil(totalToSend / waveCount));
      const pSpeedMult = (st.playerSpeedMult || 1) * ((st.artifactSpeedTimer || 0) > 0 ? 1.28 : 1);
      const baseInterval = totalToSend <= 10 ? 0.11 : 0.085;
      const interval = Math.max(0.038, baseInterval / pSpeedMult);

      st.streams.push({
        owner: 1,
        fromId,
        toId,
        remaining: totalToSend,
        waveSize,
        timer: 0, // Emit first squad right away
        interval,
      });

      fromS.pulseAnim = 0.65;
      st.movesCount += 1;
      st.stateWarHint = null;
      audio.playStateSend();
      return true;
    }

    const sendRatio = st.level >= 10 ? 0.68 : st.level >= 4 ? 0.63 : 0.58;
    const sendAmt = Math.max(1, Math.floor(available * sendRatio));
    fromS.troops = Math.max(1, fromS.troops - sendAmt);
    fromS.pulseAnim = 0.65;

    const dist = Math.hypot(toS.cx - fromS.cx, toS.cy - fromS.cy);
    const enemySpd = 0.25 * (st.config?.enemySpeedMult || 1);
    const duration = Math.max(0.42, dist / enemySpd);

    st.marches.push({
      owner: expectedOwner,
      fromId,
      toId,
      amount: sendAmt,
      progress: 0,
      duration,
    });
    return true;
  }

  updateStateWarSimulation(dt) {
    const st = this.gameState;
    if (!st || st.modeId !== 'statewar' || st.won || st.lost || this.modalOpen) return;

    const simDt = dt * (st.speedMult || 1);
    st.elapsedSec += dt;
    if ((st.artifactSpeedTimer || 0) > 0) {
      st.artifactSpeedTimer = Math.max(0, st.artifactSpeedTimer - simDt);
    }
    if ((st.artifactRegenTimer || 0) > 0) {
      st.artifactRegenTimer = Math.max(0, st.artifactRegenTimer - simDt);
    }
    if (st.captureStreakTimer > 0) {
      st.captureStreakTimer = Math.max(0, st.captureStreakTimer - simDt);
      if (st.captureStreakTimer === 0) st.captureStreak = 0;
    }

    // 1. Troop Growth & Visual Flash Decay (no passive regen on states currently streaming troops out!)
    const streamingOutIds = new Set((st.streams || []).map((sr) => sr.fromId));
    const pRegenBonus = (st.artifactRegenTimer || 0) > 0 ? 1.28 : 1;
    for (const s of st.states) {
      if (s.captureFlash > 0) s.captureFlash = Math.max(0, s.captureFlash - simDt * 2.6);
      if (s.pulseAnim > 0) s.pulseAnim = Math.max(0, s.pulseAnim - simDt * 3.2);
      if (s.owner > 0 && !streamingOutIds.has(s.id)) {
        const mult = s.owner === 1 ? st.config.playerRegenMult * pRegenBonus : st.config.enemyRegenMult;
        if (s.troops < s.maxTroops) {
          s.troops = Math.min(s.maxTroops, s.troops + s.regenBase * mult * simDt);
        }
      }
    }

    // 1a. 1-second Troop Point Surge ONLY if player bought the Troop Surge coin upgrade!
    st.playerTickAccum = (st.playerTickAccum || 0) + simDt;
    if (st.playerTickAccum >= 1.0) {
      st.playerTickAccum -= 1.0;
      const surgeLv = storage.getUpgradeLevel('sw_surge');
      if (surgeLv > 0) {
        const tickBonus = surgeLv * 2;
        for (const s of st.states) {
          if (s.owner === 1 && !streamingOutIds.has(s.id)) {
            s.troops = Math.min(s.maxTroops + surgeLv * 12, s.troops + tickBonus);
            s.pulseAnim = Math.max(s.pulseAnim, 0.45);
            const scr = this.renderer.worldToScreenStateWar(s.cx, s.cy, st);
            this.renderer.spawnPopup(scr.x, scr.y - 22, `+${tickBonus}/s`, '#00FF9D');
          }
        }
      }
    }

    // 1b. Emit Calm Troop Stream Waves (exact 1-for-1 troop transfer; speed boosted ONLY by sw_surge upgrade)
    const playerMoveSpeed = 0.28 * (st.playerSpeedMult || 1) * ((st.artifactSpeedTimer || 0) > 0 ? 1.22 : 1);
    if (st.streams && st.streams.length > 0) {
      for (let i = st.streams.length - 1; i >= 0; i--) {
        const stream = st.streams[i];
        const fromS = st.states[stream.fromId];
        const toS = st.states[stream.toId];
        if (!fromS || !toS || fromS.owner !== stream.owner) {
          st.streams.splice(i, 1);
          continue;
        }
        stream.timer -= simDt;
        if (stream.timer <= 0) {
          stream.timer = stream.interval;
          const canSend = Math.floor(fromS.troops) - 1;
          if (canSend <= 0 || stream.remaining <= 0) {
            st.streams.splice(i, 1);
            continue;
          }
          const chunk = Math.min(stream.remaining, stream.waveSize, canSend);
          fromS.troops = Math.max(1, fromS.troops - chunk);
          fromS.pulseAnim = Math.max(fromS.pulseAnim, 0.45);
          stream.remaining -= chunk;

          const dist = Math.hypot(toS.cx - fromS.cx, toS.cy - fromS.cy);
          const duration = Math.max(0.24, dist / (stream.owner === 1 ? playerMoveSpeed : 0.25));
          st.marches.push({
            owner: stream.owner,
            fromId: stream.fromId,
            toId: stream.toId,
            amount: chunk,
            progress: 0,
            duration,
          });

          if (stream.remaining <= 0 || Math.floor(fromS.troops) <= 1) {
            st.streams.splice(i, 1);
          }
        }
      }
    }

    // 2. Advance Marching Troops & Resolve Combat (exact troop counts, no artificial inflation)
    for (let i = st.marches.length - 1; i >= 0; i--) {
      const m = st.marches[i];
      m.progress += simDt / m.duration;
      if (m.progress >= 1) {
        st.marches.splice(i, 1);
        const dst = st.states[m.toId];
        if (!dst) continue;
        const scr = this.renderer.worldToScreenStateWar(dst.cx, dst.cy, st);
        const atkFac = STATE_FACTIONS[m.owner] || STATE_FACTIONS[1];

        if (dst.owner === m.owner) {
          const maxFriendlyCap = m.owner === 1 ? dst.maxTroops + (st.swSurgeLv || 0) * 12 : dst.maxTroops;
          dst.troops = Math.min(maxFriendlyCap, dst.troops + m.amount);
          dst.pulseAnim = 0.7;
          if (m.owner === 1) {
            this.renderer.spawnSparkles(scr.x, scr.y, atkFac.light, 5);
          }
        } else {
          // Fortified enemy capitals mitigate part of incoming damage (drops fortLevel once captured!)
          let dmg = m.amount;
          if (m.owner === 1 && dst.owner > 1 && dst.fortLevel > 0) {
            const defMult = (st.config?.enemyDefenseMult || 1) + (dst.fortLevel - 1) * 0.05;
            dmg = m.amount / Math.max(1, defMult);
          }
          dst.troops -= dmg;
          dst.pulseAnim = 0.85;
          if (dst.troops < 0) {
            dst.owner = m.owner;
            dst.fortLevel = m.owner === 1 ? 0 : dst.fortLevel;
            dst.troops = Math.max(1, Math.abs(dst.troops));
            dst.captureFlash = 1.0;
            this.renderer.spawnShockwave(scr.x, scr.y, atkFac.light, 44);
            this.renderer.spawnSparkles(scr.x, scr.y, atkFac.light, m.owner === 1 ? 14 : 8);
            if (m.owner === 1) {
              st.captureStreak = (st.captureStreakTimer > 0 ? st.captureStreak : 0) + 1;
              st.captureStreakTimer = 4.2;
              if (st.captureStreak >= 2) {
                this.renderer.spawnPopup(scr.x, scr.y - 20, `STREAK x${st.captureStreak}!`, '#FFD426');
              } else {
                this.renderer.spawnPopup(scr.x, scr.y - 18, 'CAPTURED!', '#00E5FF');
              }

              // Check & claim any Map Artifact placed on this captured state!
              const relic = (st.mapArtifacts || []).find((a) => !a.collected && a.stateId === dst.id);
              if (relic) {
                relic.collected = true;
                st.artifactsClaimed = (st.artifactsClaimed || 0) + 1;
                if (relic.troopBonus) dst.troops += relic.troopBonus;
                if (relic.allTroopBonus) {
                  for (const ps of st.states) {
                    if (ps.owner === 1) ps.troops += relic.allTroopBonus;
                  }
                }
                if (relic.speedSec) {
                  st.artifactSpeedTimer = Math.max(st.artifactSpeedTimer || 0, relic.speedSec);
                }
                if (relic.regenSec) {
                  st.artifactRegenTimer = Math.max(st.artifactRegenTimer || 0, relic.regenSec);
                }
                if (relic.coinBonus) {
                  storage.addCoins(relic.coinBonus);
                  this.syncCoinsUI();
                }
                audio.playCoin();
                this.renderer.spawnShockwave(scr.x, scr.y, relic.hex, 62);
                this.renderer.spawnSparkles(scr.x, scr.y, relic.hex, 18);
                this.renderer.spawnPopup(scr.x, scr.y - 38, `${relic.name.toUpperCase()}! ${relic.effectLabel}`, relic.hex);
                this.showToast(`Artifact Claimed: ${relic.name} (${relic.effectLabel})`);
              }
            }
            if (st.selectedStateId === dst.id && m.owner !== 1) {
              st.selectedStateId = null;
            }
            audio.playStateCapture(m.owner === 1);
          } else {
            this.renderer.spawnSparkles(scr.x, scr.y, '#FFFFFF', 4);
          }
        }
      }
    }

    // 3. Enemy AI Strategic Attacks
    st.aiTimer -= simDt;
    if (st.aiTimer <= 0) {
      st.aiTimer = st.config.aiInterval * (0.85 + Math.random() * 0.3);
      const statsNow = getStateWarStats(st.states);
      const enemies = statsNow.activeEnemies;
      if (enemies.length > 0) {
        const picked = enemies[st.aiTurnCursor % enemies.length];
        st.aiTurnCursor += 1;
        const aiMove = computeEnemyAiMove(st.states, st.marches, picked, st.level, st.mapArtifacts || []);
        if (aiMove) {
          this.dispatchStateWarAttack(aiMove.fromId, aiMove.toId, picked);
        }
        // Higher-level multi-front coordination: second enemy acts on same beat occasionally
        if (st.level >= 7 && enemies.length >= 2) {
          const picked2 = enemies[(st.aiTurnCursor) % enemies.length];
          if (picked2 !== picked) {
            const aiMove2 = computeEnemyAiMove(st.states, st.marches, picked2, st.level, st.mapArtifacts || []);
            if (aiMove2) {
              this.dispatchStateWarAttack(aiMove2.fromId, aiMove2.toId, picked2);
            }
          }
        }
      }
    }

    // 4. Sync HUD Timer & Capture Bar + Check Win/Defeat
    st.hudSyncAccum += dt;
    if (st.hudSyncAccum >= 0.2) {
      st.hudSyncAccum = 0;
      this.updateArcadeHud();
    }

    const stats = getStateWarStats(st.states);
    if (stats.won && !st.won) {
      st.marches = [];
      st.streams = [];
      this.updateArcadeHud();
      this.handleLevelWin();
      return;
    }

    const playerFlying =
      st.marches.some((m) => m.owner === 1) ||
      (st.streams && st.streams.some((s) => s.owner === 1));
    if (stats.playerCount === 0 && !playerFlying && !st.lost && !st.won) {
      this.updateArcadeHud();
      this.openStateWarLoseModal();
    }
  }

  openStateWarLoseModal() {
    const st = this.gameState;
    if (!st || st.lost) return;
    st.lost = true;
    storage.resetWinStreak();
    audio.playLose();
    this.openModal(
      'statewar-lose',
      `
      <h2 class="modal-title">Territory Lost!</h2>
      <p class="modal-sub">${escapeHtml(st.config?.enemyTierLabel || 'Enemy')} forces (Lv.${st.level}) captured all your states. Upgrade Troop Surge or regroup!</p>
      <div class="modal-stack">
        <button id="btn-sw-retry" type="button" class="btn-primary">RETRY BATTLE</button>
        <button id="btn-sw-levels" type="button" class="btn-secondary">Level Map</button>
      </div>
      `
    );
    $('btn-sw-retry').addEventListener('click', () => {
      audio.playTap();
      this.startLevel('statewar', st.level);
    });
    $('btn-sw-levels').addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      this.renderLevelMap('statewar');
      this.navigateTo('levels');
    });
  }

  // -------------------------
  // SNAKE ARENA (SLITHER COMBAT) GAMEPLAY
  // -------------------------
  setSnakeBoost(active, pulseMs = 0) {
    const st = this.gameState;
    if (!st || st.modeId !== 'agario' || st.won || st.lost) return;
    if (this.snakeDashTimer) {
      window.clearTimeout(this.snakeDashTimer);
      this.snakeDashTimer = 0;
    }
    const ok = setAgarioBoost(st, active);
    if (active && ok) {
      if ((st.snakeDashAudioCooldown || 0) <= 0) {
        st.snakeDashAudioCooldown = 0.28;
        audio.playSnakeDash();
      }
      if (pulseMs > 0) {
        this.snakeDashTimer = window.setTimeout(() => {
          this.snakeDashTimer = 0;
          if (this.gameState && this.gameState.modeId === 'agario') {
            setAgarioBoost(this.gameState, false);
            this.updateActionButtons();
          }
        }, pulseMs);
      }
    } else if (active && !ok) {
      audio.playInvalid();
      this.showToast('Reach 24 length to Boost Dash!');
    }
    this.updateActionButtons();
  }

  handleAgarioPointerDown(px, py, pointerId) {
    const st = this.gameState;
    if (!st || st.modeId !== 'agario' || st.won || st.lost) return;

    const now = performance.now();
    if (
      now - (st.lastTapAt || 0) < 280 &&
      Math.hypot(px - (st.lastTapX || 0), py - (st.lastTapY || 0)) < 32
    ) {
      st.lastTapAt = 0;
      this.setSnakeBoost(true, 1100);
    } else {
      st.lastTapAt = now;
      st.lastTapX = px;
      st.lastTapY = py;
    }

    st.agarioDrag = {
      active: true,
      startX: px,
      startY: py,
      curX: px,
      curY: py,
      pointerId,
    };
  }

  handleAgarioPointerMove(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'agario' || !st.agarioDrag?.active) return;

    const dg = st.agarioDrag;
    const dx = px - dg.startX;
    const dy = py - dg.startY;
    const dist = Math.hypot(dx, dy);
    const maxJoystick = 52;

    if (dist > maxJoystick) {
      dg.curX = dg.startX + (dx / dist) * maxJoystick;
      dg.curY = dg.startY + (dy / dist) * maxJoystick;
    } else {
      dg.curX = px;
      dg.curY = py;
    }

    if (dist > 6) {
      st.aimDirX = dx / dist;
      st.aimDirY = dy / dist;
      st.aimPower = Math.min(1, dist / 34);
      st.agarioHintTarget = null;
    } else {
      st.aimPower = 0;
    }
  }

  handleAgarioPointerUp() {
    const st = this.gameState;
    if (!st || st.modeId !== 'agario') return;
    if (st.agarioDrag) {
      st.agarioDrag.active = false;
    }
    st.aimPower = 0;
  }

  updateAgarioSimulation(dt) {
    const st = this.gameState;
    if (!st || st.modeId !== 'agario' || st.won || st.lost || this.modalOpen) return;

    st.elapsedSec += dt;
    if (st.agarioEatAudioCooldown > 0) {
      st.agarioEatAudioCooldown = Math.max(0, st.agarioEatAudioCooldown - dt);
    }
    if ((st.snakeDashAudioCooldown || 0) > 0) {
      st.snakeDashAudioCooldown = Math.max(0, st.snakeDashAudioCooldown - dt);
    }

    const events = stepAgarioSimulation(st, dt, {
      dirX: st.aimDirX,
      dirY: st.aimDirY,
      power: st.aimPower,
      boosting: st.boostPressed,
    });

    const stats = getAgarioStats(st);
    st.agarioLeaderboard = stats.leaderboard;

    if (events.boosted && (st.snakeDashAudioCooldown || 0) <= 0) {
      st.snakeDashAudioCooldown = 0.45;
      audio.playSnakeDash();
    }
    if (events.ateArtifact) {
      const art = events.ateArtifact;
      if (art.coinGain) {
        storage.addCoins(art.coinGain);
        this.syncCoinsUI();
      }
      audio.playCoin();
      const pSnake = st.snakes.find((s) => s.isPlayer);
      const sx = pSnake
        ? (pSnake.x - st.camX) * st.camZoom + this.renderer.width * 0.5
        : this.renderer.width * 0.5;
      const sy = pSnake
        ? (pSnake.y - st.camY) * st.camZoom + this.renderer.height * 0.5
        : this.renderer.height * 0.5;
      this.renderer.spawnShockwave(sx, sy, art.hex || '#00FF9D', 54);
      this.renderer.spawnSparkles(sx, sy, art.hex || '#FFE600', 18);
      this.renderer.spawnPopup(sx, sy - 30, `${art.name.toUpperCase()}! ${art.label}`, art.hex || '#FFE600');
    } else if (events.ateLoot > 0 && st.agarioEatAudioCooldown <= 0) {
      st.agarioEatAudioCooldown = 0.1;
      audio.playCoin();
    } else if (events.ateFood > 0 && st.agarioEatAudioCooldown <= 0) {
      st.agarioEatAudioCooldown = 0.11;
      audio.playAgarioEat();
    }
    if (events.playerKill > 0) {
      audio.playSnakeDissolve();
      const pSnake = st.snakes.find((s) => s.isPlayer);
      const sx = pSnake
        ? (pSnake.x - st.camX) * st.camZoom + this.renderer.width * 0.5
        : this.renderer.width * 0.5;
      const sy = pSnake
        ? (pSnake.y - st.camY) * st.camZoom + this.renderer.height * 0.5
        : this.renderer.height * 0.5;
      this.renderer.spawnShockwave(sx, sy, '#FFE600', 58);
      this.renderer.spawnSparkles(sx, sy, '#00FF9D', 18);
      this.renderer.spawnPopup(sx, sy - 26, 'SNAKE CRASHED!', '#FFE600');
    }

    st.hudSyncAccum += dt;
    if (st.hudSyncAccum >= 0.14) {
      st.hudSyncAccum = 0;
      this.updateArcadeHud();
      this.updateActionButtons();
    }

    if (events.wonNow && !st.winModalShown) {
      this.updateArcadeHud();
      this.handleLevelWin();
      return;
    }

    if (events.lostNow && !st.loseModalShown && !st.winModalShown) {
      this.updateArcadeHud();
      this.openAgarioLoseModal();
    }
  }

  openAgarioLoseModal() {
    const st = this.gameState;
    if (!st || st.loseModalShown) return;
    st.loseModalShown = true;
    st.lost = true;
    storage.resetWinStreak();
    if (st.agarioDrag) st.agarioDrag.active = false;
    st.aimPower = 0;
    st.boostPressed = false;
    audio.playSnakeDissolve();
    audio.playLose();

    const adsOn = adsBridge.isAdsEnabled();
    this.openModal(
      'agario-lose',
      `
      <h2 class="modal-title">Snake Crashed!</h2>
      <p class="modal-sub">You crashed into another snake at peak length ${Math.round(st.maxMassReached || 36)}. Revive with +54 mass or retry!</p>
      <div class="modal-stack">
        <button id="btn-ag-revive" type="button" class="btn-primary">
          <span class="icon">${adsOn ? ICONS.adTv : ICONS.bolt}</span>
          <span>REVIVE +54 MASS (100 Coins${adsOn ? ' or Ad' : ''})</span>
        </button>
        <button id="btn-ag-retry" type="button" class="btn-secondary">Retry Level</button>
        <button id="btn-ag-levels" type="button" class="btn-secondary">Level Map</button>
      </div>
      `
    );

    $('btn-ag-revive').addEventListener('click', async () => {
      audio.playTap();
      const paid = await this.resolveCoinOrAd(
        100,
        'Revive Snake?',
        'Re-enter the arena immediately with +54 Length & Brief Shield!'
      );
      if (!paid) return;
      reviveAgarioPlayer(st, 54);
      st.loseModalShown = false;
      this.closeModal();
      this.updateArcadeHud();
      this.updateActionButtons();
      audio.playCoin();
      this.showToast('Revived with +54 Length!');
    });

    $('btn-ag-retry').addEventListener('click', () => {
      audio.playTap();
      this.startLevel('agario', st.level);
    });
    $('btn-ag-levels').addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      this.renderLevelMap('agario');
      this.navigateTo('levels');
    });
  }

  // -------------------------
  // GUN MONSTERS: 3-WAVE HORROR SHOOTER (SIDE-VIEW) GAMEPLAY
  // -------------------------
  aimGunAt(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'gunblaster') return;
    const m = this.renderer.computeGunMetrics();
    const nx = Math.max(st.gunX + 0.08, Math.min(0.95, (px - m.x) / Math.max(1, m.w)));
    const ny = Math.max(0.14, Math.min(0.84, (py - m.y) / Math.max(1, m.h)));
    // Slide gun smoothly along left defense rail + aim rightward at target point
    st.gunY = Math.max(0.16, Math.min(0.82, st.gunY + (ny - st.gunY) * 0.45));
    const ang = Math.atan2(ny - st.gunY, nx - st.gunX);
    st.aimAngle = Math.max(-0.74, Math.min(0.74, ang));
  }

  handleGunPointerDown(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'gunblaster' || st.won || st.lost) return;
    st.firing = true;
    this.aimGunAt(px, py);
  }

  handleGunPointerMove(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'gunblaster' || !st.firing || st.won || st.lost) return;
    this.aimGunAt(px, py);
  }

  handleGunPointerUp() {
    const st = this.gameState;
    if (!st || st.modeId !== 'gunblaster') return;
    st.firing = false;
  }

  updateGunSimulation(dt) {
    const st = this.gameState;
    if (!st || st.modeId !== 'gunblaster' || st.won || st.lost || this.modalOpen) return;

    st.elapsedSec += dt;
    if (st.gunHitSfxCooldown > 0) {
      st.gunHitSfxCooldown = Math.max(0, st.gunHitSfxCooldown - dt);
    }

    const events = stepGunSimulation(st, dt);

    if (events.shotFired) {
      audio.playGunShot(st.weapon?.gunModel);
    }
    if (events.reloadStarted) {
      audio.playGunReload();
      this.updateArcadeHud();
    }
    if (events.hits > 0 && st.gunHitSfxCooldown <= 0) {
      st.gunHitSfxCooldown = 0.06;
      audio.playMonsterHit(st.combo || 1);
    }
    if ((events.crits || 0) > 0) {
      audio.playCritHit();
    }
    if (events.coinsEarned > 0) {
      storage.addCoins(events.coinsEarned);
      this.syncCoinsUI();
    }
    if (events.coinBurst > 0) {
      audio.playChestCoinBurst();
    }
    if (events.waveChanged === 2) {
      audio.playBossWarningTick(2);
      this.showToast('Wave 2: Scary Nightmare Monsters!');
      this.updateArcadeHud();
    } else if (events.waveChanged === 3) {
      audio.playBossWarningTick(3);
      audio.setMusicMode(st.config?.isMegaBossLevel ? 'megaboss' : 'beatmonsters');
      this.showToast(
        st.config?.isMegaBossLevel
          ? `WARNING: LVL ${st.level} MEGA TITAN BOSS INCOMING!`
          : 'WARNING: Big Boss Monster Incoming!'
      );
      this.updateArcadeHud();
    }
    if (events.bossSpawned) {
      audio.playBossSpawn();
      const m = this.renderer.computeGunMetrics();
      this.renderer.spawnShockwave(m.x + m.w * 0.85, m.y + m.h * 0.5, events.isMegaBoss ? '#FFE600' : '#FF1E56', events.isMegaBoss ? 148 : 110);
      this.renderer.spawnSparkles(m.x + m.w * 0.85, m.y + m.h * 0.5, '#FFE600', events.isMegaBoss ? 34 : 22);
      this.showToast(events.isMegaBoss ? 'MEGA TITAN BOSS APPEARED!' : 'NIGHTMARE BOSS APPEARED!');
      this.updateArcadeHud();
    }
    if (events.destroyed.length > 0) {
      const m = this.renderer.computeGunMetrics();
      for (const d of events.destroyed) {
        const fx = m.x + d.x * m.w;
        const fy = m.y + d.y * m.h;
        if (d.isBoss) {
          audio.playBossKill();
        } else if (d.type === 'boom_germ') {
          audio.playCrateBreak(true);
        } else {
          audio.playMonsterKill();
        }
        const sparkCol = d.isBoss
          ? '#FFE600'
          : d.isScary
          ? '#FF2E63'
          : d.type === 'orb_germ'
          ? '#00F5E9'
          : '#00FF9D';
        this.renderer.spawnSparkles(fx, fy, sparkCol, d.isBoss ? 28 : d.isScary ? 16 : 11);
        const popLabel = d.coins > 0 ? `+${d.points}  +${d.coins}C` : `+${d.points}`;
        this.renderer.spawnPopup(fx, fy - 12, popLabel, d.isBoss ? '#FFE600' : d.isScary ? '#FF5A79' : '#00FF9D');
      }
      if (events.tntBoom > 0) {
        this.renderer.spawnShockwave(m.x + m.w * 0.55, m.y + m.h * 0.5, '#FF5A1F', 88);
      }
      this.updateArcadeHud();
    }
    if (events.powerUp) {
      audio.playPowerUp();
      const label =
        events.powerUp === 'spread'
          ? 'TRIPLE SHOT ACTIVE!'
          : events.powerUp === 'rapid'
          ? 'RAPID FIRE ACTIVE!'
          : events.powerUp === 'shield'
          ? 'SHIELD WAVE ACTIVE!'
          : events.powerUp === 'magnet'
          ? 'HOMING MAGNET ACTIVE!'
          : 'PIERCE LASER ACTIVE!';
      this.showToast(label);
    }

    st.hudSyncAccum += dt;
    if (st.hudSyncAccum >= 0.14) {
      st.hudSyncAccum = 0;
      this.updateArcadeHud();
      this.updateActionButtons();
    }

    if (events.wonNow && !st.winModalShown) {
      this.updateArcadeHud();
      this.handleLevelWin();
      return;
    }

    if (events.lostNow && !st.loseModalShown && !st.winModalShown) {
      st.firing = false;
      this.updateArcadeHud();
      this.openGunLoseModal();
    }
  }

  openGunLoseModal() {
    const st = this.gameState;
    if (!st || st.loseModalShown) return;
    st.loseModalShown = true;
    st.lost = true;
    st.firing = false;
    storage.resetWinStreak();
    audio.playLose();

    const adsOn = adsBridge.isAdsEnabled();
    this.openModal(
      'gun-lose',
      `
      <h2 class="modal-title">Defense Breached!</h2>
      <p class="modal-sub">Monsters reached your defense line at ${st.monstersKilled || 0}/${st.config.targetMonsters} slain. Blast wave revive or retry!</p>
      <div class="modal-stack">
        <button id="btn-gun-revive" type="button" class="btn-primary">
          <span class="icon">${adsOn ? ICONS.adTv : ICONS.bomb}</span>
          <span>CLEAR LINE + 3X SHOT (100 Coins${adsOn ? ' or Ad' : ''})</span>
        </button>
        <button id="btn-gun-retry" type="button" class="btn-secondary">Retry Mission</button>
        <button id="btn-gun-levels" type="button" class="btn-secondary">Level Map</button>
      </div>
      `
    );

    $('btn-gun-revive').addEventListener('click', async () => {
      audio.playTap();
      const paid = await this.resolveCoinOrAd(
        100,
        'Revive Defense Line?',
        'Push back monsters and activate 3X Spread Shot for 8s!'
      );
      if (!paid) return;
      reviveGunPlayer(st);
      st.loseModalShown = false;
      this.closeModal();
      this.updateArcadeHud();
      this.updateActionButtons();
      audio.playPowerUp();
      this.showToast('Defense restored + Triple Shot!');
    });

    $('btn-gun-retry').addEventListener('click', () => {
      audio.playTap();
      this.startLevel('gunblaster', st.level, Boolean(st.isDailyChallenge));
    });
    $('btn-gun-levels').addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      this.renderLevelMap('gunblaster');
      this.navigateTo('levels');
    });
  }

  handleArrowTap(px, py) {
    const st = this.gameState;
    if (!st || st.modeId !== 'arrows' || st.won || st.lost || this.modalOpen) return;
    const arrow = this.renderer.getArrowAtPoint(px, py, st);
    if (!arrow) return;

    const m = this.renderer.computeArrowMetrics(st.size || 4);
    const cx = m.x + (arrow.c + 0.5) * m.cellSize;
    const cy = m.y + (arrow.r + 0.5) * m.cellSize;

    const res = tapArrowCell(st, arrow.id);
    if (res.status === 'cleared' || res.status === 'won') {
      audio.playArrowFly(st.combo || 1);
      const palCols = ['#00F5E9', '#FF2EA6', '#FFE600', '#00FF9D', '#38BDF8'];
      const col = palCols[(arrow.colorIdx || 0) % palCols.length];
      this.renderer.spawnSparkles(cx, cy, col, res.status === 'won' ? 20 : 10);
      this.renderer.spawnPopup(cx, cy - 10, `+${res.points || 25}`, col);
      this.updateArcadeHud();
      this.updateActionButtons();
      return;
    }

    if (res.status === 'blocked' || res.status === 'lost') {
      audio.playArrowBlocked();
      this.renderer.spawnPopup(cx, cy - 10, 'BLOCKED', '#FF4D79');
      this.updateArcadeHud();
      this.updateActionButtons();
      if (res.status === 'lost') {
        this.openArrowLoseModal();
      }
    }
  }

  openArrowLoseModal() {
    const st = this.gameState;
    if (!st || st.loseModalShown) return;
    st.loseModalShown = true;
    st.lost = true;
    storage.resetWinStreak();
    audio.playLose();

    const adsOn = adsBridge.isAdsEnabled();
    const timed = Boolean(st.config?.isTimed);
    const isTimeOut = timed && (st.timeLeft || 0) <= 0;
    const reasonSub = isTimeOut
      ? `Time ran out with ${st.remainingCount} arrows remaining. Restore +2 Lives & +18s or retry!`
      : `Out of lives with ${st.remainingCount} arrows remaining. Restore +2 Lives or retry!`;

    this.openModal(
      'arrow-lose',
      `
      <h2 class="modal-title">${isTimeOut ? "Time's Up!" : 'Out of Lives!'}</h2>
      <p class="modal-sub">${reasonSub}</p>
      <div class="modal-stack">
        <button id="btn-arrow-revive" type="button" class="btn-primary">
          <span class="icon">${adsOn ? ICONS.adTv : ICONS.shield}</span>
          <span>+2 LIVES${timed ? ' + 18s' : ''} (${COIN_PRICES.extraTube} Coins${adsOn ? ' or Ad' : ''})</span>
        </button>
        <button id="btn-arrow-retry" type="button" class="btn-secondary">Retry Level</button>
        <button id="btn-arrow-levels" type="button" class="btn-secondary">Level Map</button>
      </div>
      `
    );

    $('btn-arrow-revive').addEventListener('click', async () => {
      audio.playTap();
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.extraTube,
        'Restore +2 Lives?',
        'Continue clearing this grid right where you left off!'
      );
      if (!paid) return;
      reviveArrowPlayer(st);
      st.loseModalShown = false;
      this.closeModal();
      this.updateArcadeHud();
      this.updateActionButtons();
      audio.playPowerUp();
      this.showToast('+2 Lives restored!');
    });

    $('btn-arrow-retry').addEventListener('click', () => {
      audio.playTap();
      this.startLevel('arrows', st.level, Boolean(st.isDailyChallenge));
    });

    $('btn-arrow-levels').addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      this.renderLevelMap('arrows');
      this.navigateTo('levels');
    });
  }

  handleLevelWin() {
    const st = this.gameState;
    if (!st || st.winModalShown) return;
    st.winModalShown = true;
    st.won = true;
    if (st.modeId === 'gunblaster') st.firing = false;

    let stars = 1;
    if (st.modeId === 'timerush') {
      const ratio = st.timeLeft / Math.max(1, st.maxTime);
      if (ratio >= 0.45) stars = 3;
      else if (ratio >= 0.2) stars = 2;
    } else if (st.modeId === 'candy') {
      if (st.score >= st.targetScore * 1.45 || st.movesLeft >= 4) stars = 3;
      else if (st.score >= st.targetScore * 1.15 || st.movesLeft >= 1) stars = 2;
    } else if (st.modeId === 'blocks') {
      if (st.score >= st.targetScore * 1.25 || st.streak >= 2) stars = 3;
      else stars = 2;
    } else if (st.modeId === 'cube2048') {
      stars = st.score >= st.targetScore ? 3 : 2;
    } else if (st.modeId === 'statewar') {
      if (st.elapsedSec <= 65) stars = 3;
      else if (st.elapsedSec <= 115) stars = 2;
    } else if (st.modeId === 'agario') {
      if (st.elapsedSec <= 55) stars = 3;
      else if (st.elapsedSec <= 105) stars = 2;
    } else if (st.modeId === 'gunblaster') {
      if (st.score >= st.config.targetScore * 1.35 || st.combo >= 6) stars = 3;
      else if (st.score >= st.config.targetScore * 1.12 || st.combo >= 3) stars = 2;
    } else if (st.modeId === 'arrows') {
      if ((st.mistakes || 0) === 0) stars = 3;
      else if ((st.mistakes || 0) === 1) stars = 2;
    } else {
      if (st.movesCount <= Math.ceil(st.parMoves * 1.3)) stars = 3;
      else if (st.movesCount <= Math.ceil(st.parMoves * 1.8)) stars = 2;
    }

    storage.recordRunMetrics({
      modeId: st.modeId,
      score: st.score || 0,
      boxesDestroyed: st.modeId === 'gunblaster' ? st.monstersKilled || 0 : 0,
      combo: st.maxCombo || st.combo || st.streak || 0,
    });
    const rawBaseCoins = COIN_PRICES.winBase + stars * COIN_PRICES.winPerStar;
    const baseCoins = Math.round(rawBaseCoins * (st.winCoinMult || 1));
    const winMeta = storage.recordWin(
      st.modeId,
      st.level,
      stars,
      baseCoins,
      Boolean(st.isDailyChallenge)
    );
    gameManager.recordSession(st.modeId, st.level, 'win', st.score || 0, stars);
    this.syncCoinsUI();
    this.syncProfilePill();
    if (winMeta.xpRes?.leveledUp) {
      audio.playLevelUpRank();
    } else {
      audio.playLevelWin();
    }
    this.confetti.start();
    this.openWinModal(stars, winMeta.finalCoins, st.level, winMeta);
  }

  resolveCoinOrAd(coinCost, title, subtitle) {
    const adsOn = adsBridge.isAdsEnabled();
    if (!adsOn) {
      if (storage.spendCoins(coinCost)) {
        this.syncCoinsUI();
        return Promise.resolve('coins');
      }
      this.showToast(`Need ${coinCost} coins!`);
      return Promise.resolve(null);
    }

    const canAfford = storage.data.coins >= coinCost;
    return new Promise((resolve) => {
      const done = (val) => {
        if (this.modalOpen === 'dual-choice') this.closeModal();
        resolve(val);
      };

      this.openModal(
        'dual-choice',
        `
        <button id="btn-dc-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
        <h2 class="modal-title">${title}</h2>
        <p class="modal-sub">${subtitle || 'Spend your earned coins or watch a short ad.'}</p>
        <div class="win-xp-pill" style="margin-bottom:14px;">
          <span class="icon" style="width:14px;height:14px;">${ICONS.coin}</span>
          <span>Balance: ${storage.data.coins}</span>
        </div>
        <div class="modal-stack">
          <button id="btn-dc-coins" type="button" class="btn-primary" ${canAfford ? '' : 'disabled'}>
            <span class="icon">${ICONS.coin}</span>
            <span>${canAfford ? `Use ${coinCost} Coins` : `Need ${coinCost} Coins`}</span>
          </button>
          <button id="btn-dc-ad" type="button" class="btn-accent">
            <span class="icon">${ICONS.adTv}</span>
            <span>Watch Ad (Free)</span>
          </button>
        </div>
        `
      );

      $('btn-dc-close').addEventListener('click', () => {
        audio.playTap();
        done(null);
      });

      const coinsBtn = $('btn-dc-coins');
      if (coinsBtn && canAfford) {
        coinsBtn.addEventListener('click', () => {
          audio.playTap();
          if (storage.spendCoins(coinCost)) {
            this.syncCoinsUI();
            done('coins');
          } else {
            this.showToast(`Need ${coinCost} coins!`);
            done(null);
          }
        });
      }

      $('btn-dc-ad').addEventListener('click', async () => {
        audio.playTap();
        const adBtn = $('btn-dc-ad');
        if (adBtn) adBtn.disabled = true;
        const res = await adsBridge.showRewardedDetailed('continue_ad');
        if (res.earned && res.status === 'completed') {
          done('ad');
        } else if (res.status === 'skipped') {
          this.showToast('Ad skipped. No extra move granted.');
          if (adBtn) adBtn.disabled = false;
        } else {
          this.showToast('No Ads Available. Try Again Later.');
          if (adBtn) adBtn.disabled = false;
        }
      });
    });
  }

  // -------------------------
  // ACTIONS & REWARDED FEATURES
  // -------------------------
  async handleUndo() {
    const st = this.gameState;
    if (st && (st.modeId === 'barahtani' || st.modeId === 'teentani')) {
      if (st.moveAnim || st.aiThinking || st.won || st.lost || st.undoStack.length === 0) return;
      let snap = st.undoStack.pop();
      // In vs AI mode, step back over all AI reply moves (including multi-jump chains) so user gets their own turn back
      while (!st.twoPlayer && snap?.tani?.currentPlayer === 2 && st.undoStack.length > 0) {
        snap = st.undoStack.pop();
      }
      if (!snap) return;
      st.tani = snap.tani;
      st.selectedNode = -1;
      st.hintMove = null;
      this.refreshTaniHighlights();
      this.updateArcadeHud();
      this.updateActionButtons();
      audio.playTap();
      return;
    }
    const busy = st?.modeId === 'screw' ? st.activeScrewAnims.length > 0 : st?.activeAnim;
    if (!st || busy || st.won || st.lost || st.undoStack.length === 0) return;

    if (st.undosLeft <= 0) {
      audio.playTap();
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.extraUndoPack,
        'Out of Undos',
        'Unlock +5 Undos to reverse mistakes cleanly.'
      );
      if (paid) {
        st.undosLeft += 5;
        this.showToast('+5 Undos added!');
        this.updateActionButtons();
      }
      return;
    }

    if (st.modeId === 'arrows') {
      if (!undoArrowMove(st)) return;
      this.updateArcadeHud();
      st.undosLeft -= 1;
      audio.playTap();
      this.updateActionButtons();
      return;
    }

    const snap = st.undoStack.pop();
    if (st.modeId === 'screw') {
      st.screws = snap.screws;
      st.activeBoxes = snap.activeBoxes;
      st.boxQueue = snap.boxQueue;
      st.buffer = snap.buffer;
      st.movesCount = snap.movesCount;
      st.fallingPlates = [];
      st.hintScrewIdx = -1;
    } else if (st.modeId === 'blocks') {
      st.board = snap.board;
      st.tray = snap.tray;
      st.score = snap.score;
      st.streak = snap.streak;
      st.movesCount = snap.movesCount;
      st.selectedPieceIdx = -1;
      st.blockHint = null;
      this.updateArcadeHud();
    } else if (st.modeId === 'flow') {
      st.paths = snap.paths;
      st.movesCount = snap.movesCount;
      st.activeFlowColor = null;
      st.flowHint = null;
      this.updateArcadeHud();
    } else if (st.modeId === 'cube2048') {
      st.board = snap.board;
      st.score = snap.score;
      st.maxTile = snap.maxTile;
      st.movesCount = snap.movesCount;
      st.hint2048 = null;
      st.lost = false;
      this.updateArcadeHud();
    } else {
      st.tubes = snap.tubes;
      st.revealed = snap.revealed;
      st.movesCount = snap.movesCount;
      st.selectedTube = -1;
      st.hint = null;
    }
    st.undosLeft -= 1;
    audio.playTap();
    this.updateActionButtons();
  }

  async handleCandyHammer() {
    const st = this.gameState;
    if (!st || (st.modeId !== 'candy' && st.modeId !== 'blocks' && st.modeId !== 'cube2048') || st.won || st.lost) return;
    if (st.modeId === 'candy' && (st.swapAnim || st.fallAnim)) return;
    if (st.modeId === 'cube2048' && st.slideAnim) return;

    if (st.modeId === 'blocks') {
      if (st.bombArmed) {
        st.bombArmed = false;
        this.updateActionButtons();
        return;
      }
      audio.playTap();
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        '3x3 Blast Bomb',
        'Tap anywhere on the grid to clear a 3x3 zone!'
      );
      if (!paid) return;
      st.bombArmed = true;
      audio.playCoin();
      this.updateActionButtons();
      this.showToast('Tap board to blast 3x3 area!');
      return;
    }

    if (st.hammerArmed) {
      st.hammerArmed = false;
      this.updateActionButtons();
      return;
    }
    audio.playTap();
    const paid = await this.resolveCoinOrAd(
      COIN_PRICES.hint,
      st.modeId === 'cube2048' ? 'Smash Cube' : 'Candy Hammer',
      st.modeId === 'cube2048' ? 'Destroy any blocking cube on the grid!' : 'Crush any single candy on the board!'
    );
    if (!paid) return;
    st.hammerArmed = true;
    audio.playCoin();
    this.updateActionButtons();
    this.showToast(st.modeId === 'cube2048' ? 'Tap any cube to smash!' : 'Tap any candy to smash!');
  }

  async handleHint() {
    const st = this.gameState;
    const busy =
      st?.modeId === 'screw'
        ? st.activeScrewAnims.length > 0
        : st?.modeId === 'candy'
        ? st.swapAnim || st.fallAnim
        : st?.modeId === 'cube2048'
        ? !!st.slideAnim
        : st?.activeAnim;
    if (!st || busy || st.won || st.lost) return;
    audio.playTap();

    if (st.modeId === 'barahtani' || st.modeId === 'teentani') {
      if (st.moveAnim || st.aiThinking || st.tani?.outcome !== 'ongoing') return;
      if (!st.twoPlayer && st.tani?.currentPlayer === 2) return;
      const hint = st.modeId === 'barahtani' ? findBarahHint(st.tani) : findTeenHint(st.tani);
      if (hint) {
        st.hintMove = hint;
        if (!hint.isPlacement && hint.from >= 0) {
          st.selectedNode = hint.from;
          this.refreshTaniHighlights();
        }
        this.showToast(hint.isPlacement ? 'Best spot highlighted in gold!' : 'Best move highlighted in gold!');
      } else {
        this.showToast('No legal moves available.');
      }
      return;
    }

    if (st.modeId === 'gunblaster') {
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        'Triple-Shot Overcharge',
        'Fire 3 glowing spread bullets for 10 seconds!'
      );
      if (!paid) return;
      st.powerUp = 'spread';
      st.powerUpTimer = 10;
      audio.playPowerUp();
      this.updateActionButtons();
      this.showToast('Power 3X Spread Shot active!');
      return;
    }

    if (st.modeId === 'arrows') {
      const hint = findArrowHint(st);
      if (!hint) {
        this.showToast('No clear arrow found — try Undo!');
        return;
      }
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        'Arrow Escape Hint',
        'Highlight a guaranteed unblocked neon arrow to tap!'
      );
      if (!paid) return;
      st.hintArrowId = hint.id;
      audio.playCoin();
      this.showToast('Tap the glowing arrow!');
      return;
    }

    if (st.modeId === 'agario') {
      const pSnake = st.snakes.find((s) => s.isPlayer);
      if (!pSnake) return;
      let bestTarget = null;
      let bestScore = -Infinity;
      for (const lt of st.loot || []) {
        const dist = Math.hypot(lt.x - pSnake.x, lt.y - pSnake.y);
        const sc = (lt.mass * 12) / (dist + 40);
        if (sc > bestScore) {
          bestScore = sc;
          bestTarget = { x: lt.x, y: lt.y, label: 'Follow arrow to fallen snake loot!' };
        }
      }
      if (!bestTarget) {
        for (const f of st.foods) {
          const dist = Math.hypot(f.x - pSnake.x, f.y - pSnake.y);
          const sc = (f.mass * 4) / (dist + 25);
          if (sc > bestScore) {
            bestScore = sc;
            bestTarget = { x: f.x, y: f.y, label: 'Follow yellow arrow to feast!' };
          }
        }
      }
      if (!bestTarget) {
        this.showToast('Keep slithering around the arena!');
        return;
      }
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        'Tactical Loot Arrow',
        'Highlight the richest fallen snake loot or food cluster!'
      );
      if (!paid) return;
      st.agarioHintTarget = { x: bestTarget.x, y: bestTarget.y };
      audio.playCoin();
      this.showToast(bestTarget.label);
      return;
    }

    if (st.modeId === 'statewar') {
      const best = findBestPlayerAttackHint(st.states);
      if (!best) {
        this.showToast('Build up at least 2 troops in a state!');
        return;
      }
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        'Battle Strategy Hint',
        'Reveal the strongest tactical conquest move!'
      );
      if (!paid) return;
      st.stateWarHint = best;
      st.selectedStateId = best.fromId;
      audio.playCoin();
      this.showToast('Attack along the glowing arrow!');
      return;
    }

    if (st.modeId === 'cube2048') {
      const bestDir = findBest2048Hint(st.board);
      if (!bestDir) {
        this.showToast('No moves left — try Shuffle or Smash!');
        return;
      }
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        'Smart Merge Hint',
        'Highlight the highest-scoring slide direction!'
      );
      if (!paid) return;
      st.hint2048 = bestDir;
      audio.playCoin();
      this.showToast(`Tap or Swipe ${bestDir.toUpperCase()}!`);
      return;
    }

    if (st.modeId === 'blocks') {
      const best = findBestBlockHint(st.board, st.tray);
      if (!best) {
        this.showToast('No space left — use Refresh or Bomb!');
        return;
      }
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        'Block Placement Hint',
        'Show the optimal cell for your next block!'
      );
      if (!paid) return;
      st.blockHint = best;
      audio.playCoin();
      this.showToast('Place the glowing block!');
      return;
    }

    if (st.modeId === 'flow') {
      const unsolved = st.pairs.find((p) => !isFlowPairConnected(p, st.paths[p.colorId]));
      if (!unsolved) return;
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        'Connect Pipe Pair',
        'Automatically link one unsolved colored pipe!'
      );
      if (!paid) return;
      // Cleanly clear overlapping cells and connect this pair along its guaranteed solution
      st.undoStack.push({
        paths: Object.fromEntries(
          Object.entries(st.paths).map(([k, v]) => [k, v.map((pt) => pt.slice())])
        ),
        movesCount: st.movesCount,
      });
      for (const [sr, sc] of unsolved.solutionPath) {
        for (const other of st.pairs) {
          if (other.colorId === unsolved.colorId) continue;
          const op = st.paths[other.colorId];
          if (!op) continue;
          const idx = op.findIndex((pt) => pt[0] === sr && pt[1] === sc);
          if (idx >= 0) st.paths[other.colorId] = idx <= 1 ? [] : op.slice(0, idx);
        }
      }
      st.paths[unsolved.colorId] = unsolved.solutionPath.map((pt) => pt.slice());
      st.flowHint = unsolved;
      audio.playFlowConnect();
      this.updateArcadeHud();
      this.updateActionButtons();
      const stats = getFlowStats(st.size, st.pairs, st.paths);
      if (stats.won && !st.won && !st.winPending) {
        st.winPending = true;
        window.setTimeout(() => {
          if (this.gameState === st && !st.won) {
            this.handleLevelWin();
          }
        }, 260);
      } else {
        this.showToast('Pipe connected!');
      }
      return;
    }

    if (st.modeId === 'candy') {
      const hint = findCandyHint(st.board);
      if (!hint) {
        shuffleCandyBoard(st.board, st.numColors);
        this.showToast('Shuffled candies!');
        return;
      }
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        'Candy Match Hint',
        'Highlight a guaranteed winning candy swap!'
      );
      if (!paid) return;
      st.candyHint = hint;
      audio.playCoin();
      this.showToast('Swap the glowing candies!');
      return;
    }

    if (st.modeId === 'screw') {
      const sol = solveScrewPuzzle(st, st.bufferMax, 60000);
      if (!sol.solvable || sol.moves.length === 0) {
        this.showToast('No hint available — try Undo or +Hole');
        return;
      }
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.hint,
        'Screw Solver Hint',
        'Highlight the optimal next bolt to unscrew!'
      );
      if (!paid) return;
      st.hintScrewIdx = sol.moves[0];
      audio.playCoin();
      this.showToast('Tap the glowing screw!');
      return;
    }

    const sol = solvePuzzle(st.tubes, st.modeId, 150000);
    if (!sol.solvable || sol.moves.length === 0) {
      this.showToast('No hint available — try Undo or +Tube');
      return;
    }

    const paid = await this.resolveCoinOrAd(
      COIN_PRICES.hint,
      'Smart Move Hint',
      'Highlight the next winning sort move!'
    );
    if (!paid) return;

    st.hint = sol.moves[0];
    st.selectedTube = -1;
    audio.playCoin();
    this.showToast('Follow the glowing arrow!');
  }

  async handleRevealAll() {
    const st = this.gameState;
    if (!st || st.modeId !== 'mystery' || st.activeAnim || st.won || st.lost) return;
    audio.playTap();

    const paid = await this.resolveCoinOrAd(
      COIN_PRICES.revealAll,
      'Reveal Mystery Items?',
      'Uncover every hidden item across all tubes!'
    );
    if (!paid) return;

    for (let i = 0; i < st.tubes.length; i++) {
      for (let s = 0; s < st.tubes[i].length; s++) {
        if (!st.revealed[i][s]) {
          st.revealed[i][s] = true;
          st.flips[`${i}:${s}`] = 0;
        }
      }
    }
    audio.playCoin();
    this.updateActionButtons();
    this.showToast('All mystery items revealed!');
  }

  async handleExtraTube() {
    const st = this.gameState;
    const busy =
      st?.modeId === 'screw'
        ? st.activeScrewAnims.length > 0
        : st?.modeId === 'candy'
        ? st.swapAnim || st.fallAnim
        : st?.activeAnim;
    if (!st || st.extraTubeUsed || busy || st.won || st.lost) return;
    audio.playTap();

    const boosterTitle =
      st.modeId === 'gunblaster'
        ? 'Call Air Strike?'
        : st.modeId === 'arrows'
        ? 'Restore +2 Lives?'
        : st.modeId === 'agario'
        ? 'Inject +45 Mass?'
        : st.modeId === 'cube2048'
        ? 'Shuffle 2048 Grid?'
        : st.modeId === 'candy'
        ? 'Add +5 Moves?'
        : st.modeId === 'blocks'
        ? 'Deal Fresh Blocks?'
        : st.modeId === 'screw'
        ? 'Add Extra Hole?'
        : 'Add Extra Tube?';

    const paid = await this.resolveCoinOrAd(
      COIN_PRICES.extraTube,
      boosterTitle,
      'Activate this tactical booster for this level.'
    );
    if (!paid) return;

    st.extraTubeUsed = true;
    if (st.modeId === 'screw') {
      st.bufferMax += 1;
      this.showToast('Extra hole added!');
    } else if (st.modeId === 'candy') {
      st.movesLeft += 5;
      st.lost = false;
      this.updateCandyHud();
      this.showToast('+5 Moves added!');
    } else if (st.modeId === 'blocks') {
      st.tray = dealBlockTray(st.board, st.rng, 1);
      st.lost = false;
      st.selectedPieceIdx = -1;
      st.blockHint = null;
      this.showToast('Fresh blocks dealt!');
    } else if (st.modeId === 'cube2048') {
      st.board = shuffle2048Board(st.board);
      st.lost = false;
      st.hint2048 = null;
      st.maxTile = getMaxTile2048(st.board);
      this.updateArcadeHud();
      this.showToast('Board shuffled!');
    } else if (st.modeId === 'agario') {
      const pSnake = st.snakes.find((s) => s.isPlayer);
      if (pSnake) {
        pSnake.mass += 45;
        pSnake.r = massToRadius(pSnake.mass);
        pSnake.eatFlash = 1.0;
        const sx = (pSnake.x - st.camX) * st.camZoom + this.renderer.width * 0.5;
        const sy = (pSnake.y - st.camY) * st.camZoom + this.renderer.height * 0.5;
        this.renderer.spawnShockwave(sx, sy, '#00FF9D', 58);
        this.renderer.spawnSparkles(sx, sy, '#FFE600', 18);
        this.renderer.spawnPopup(sx, sy - 24, '+45 LENGTH!', '#00FF9D');
      }
      const agStats = getAgarioStats(st);
      st.agarioLeaderboard = agStats.leaderboard;
      st.playerTotalMass = agStats.playerMass;
      this.updateArcadeHud();
      this.showToast('+45 Snake Length injected!');
      if (agStats.playerMass >= st.targetMass && !st.won) {
        this.updateActionButtons();
        this.handleLevelWin();
        return;
      }
    } else if (st.modeId === 'gunblaster') {
      const ev = triggerGunAirStrike(st);
      const m = this.renderer.computeGunMetrics();
      if (ev.coinsEarned > 0) {
        storage.addCoins(ev.coinsEarned);
        this.syncCoinsUI();
      }
      for (const d of ev.destroyed) {
        const fx = m.x + d.x * m.w;
        const fy = m.y + d.y * m.h;
        this.renderer.spawnSparkles(fx, fy, '#FFE600', d.isBoss ? 24 : 12);
        this.renderer.spawnPopup(fx, fy - 12, `+${d.points}`, '#FFE11D');
      }
      this.renderer.spawnShockwave(m.x + m.w * 0.5, m.y + m.h * 0.45, '#FF5A1F', 110);
      if (ev.bossKilled) {
        audio.playBossKill();
      } else {
        audio.playCrateBreak(true);
      }
      this.updateArcadeHud();
      this.showToast('Air Strike blasted nearby monsters!');
      if (ev.wonNow && !st.winModalShown) {
        this.updateActionButtons();
        this.handleLevelWin();
        return;
      }
    } else if (st.modeId === 'arrows') {
      reviveArrowPlayer(st);
      st.loseModalShown = false;
      this.updateArcadeHud();
      this.showToast('+2 Lives restored!');
    } else {
      st.tubes.push([]);
      st.revealed.push([]);
      this.showToast('Extra tube added!');
    }
    audio.playCoin();
    this.updateActionButtons();
    if (
      this.modalOpen === 'nomoves' ||
      this.modalOpen === 'candy-out' ||
      this.modalOpen === 'block-out' ||
      this.modalOpen === 'c2048-out' ||
      this.modalOpen === 'agario-lose' ||
      this.modalOpen === 'gun-lose' ||
      this.modalOpen === 'arrow-lose'
    ) {
      this.closeModal();
    }
  }

  async handleSkipLevel() {
    const st = this.gameState;
    if (!st || st.won) return;

    const paid = await this.resolveCoinOrAd(
      COIN_PRICES.skipLevel,
      'Skip Current Level?',
      'Jump straight ahead to the next challenge.'
    );
    if (!paid) return;

    const nextLvl = storage.skipLevel(st.modeId, st.level);
    this.showToast(`Skipped to Level ${nextLvl}`);
    this.startLevel(st.modeId, nextLvl);
  }

  // -------------------------
  // MODALS
  // -------------------------
  openModal(type, html) {
    this.modalOpen = type;
    const root = $('modal-root');
    root.innerHTML = `<div class="modal-card">${html}</div>`;
    root.classList.add('open');
  }

  closeModal() {
    if (this.spinRafId) {
      window.cancelAnimationFrame(this.spinRafId);
      this.spinRafId = 0;
    }
    this.spinAnimating = false;
    this.modalOpen = null;
    if (this.gameState?.modeId === 'gunblaster') {
      this.gameState.firing = false;
    }
    const root = $('modal-root');
    if (root) {
      root.classList.remove('open');
      root.innerHTML = '';
    }
  }

  openWinModal(stars, coinsEarned, completedLevel, winMeta = null) {
    const adsOn = adsBridge.isAdsEnabled();
    const xpEarned = winMeta?.xpEarned || 30;
    const winStreak = winMeta?.winStreak || 1;
    const streakMult = winMeta?.streakMult || 1;
    const xpRes = winMeta?.xpRes || null;
    const rankColor = xpRes?.rank?.hex || '#FFE600';
    const wasDaily = Boolean(this.gameState?.isDailyChallenge);

    const artDrop = winMeta?.artifactDrop;
    const artBannerHtml = artDrop?.artifact
      ? `
      <div class="win-artifact-banner" style="border-color:${artDrop.artifact.hex};">
        <div class="win-artifact-banner-icon">${renderArtifactSvg(artDrop.artifact, 42)}</div>
        <div>
          <div class="win-artifact-banner-title">${artDrop.isNew ? 'New Artifact Discovered!' : `Artifact Refined (x${artDrop.count})`}</div>
          <div class="win-artifact-banner-name">${artDrop.artifact.name} &bull; ${artDrop.artifact.tier}</div>
          <div class="win-artifact-banner-sub">${
            artDrop.isNew
              ? `+${artDrop.artifact.coinBonusPct}% Coins &amp; +${artDrop.artifact.xpBonusPct}% XP Vault Bonus`
              : `+${artDrop.shardCoins} Relic Shard Bonus Coins included`
          }</div>
        </div>
      </div>
    `
      : '';

    this.openModal(
      'win',
      `
      <h2 class="modal-title">${xpRes?.leveledUp ? `RANK UP: LV.${xpRes.newLevel}!` : wasDaily ? 'DAILY VICTORY!' : 'LEVEL COMPLETE!'}</h2>
      <p class="modal-sub">${getModeById(this.activeModeId).name} &bull; ${wasDaily ? 'Daily Challenge' : `Level ${completedLevel}`}</p>
      <div class="win-stars">
        <div class="win-star" id="wstar-1">${ICONS.star}</div>
        <div class="win-star" id="wstar-2">${ICONS.star}</div>
        <div class="win-star" id="wstar-3">${ICONS.star}</div>
      </div>
      ${artBannerHtml}
      <div class="win-coins-box">
        <span class="icon">${ICONS.coin}</span>
        <span>+<span id="win-coin-counter">0</span></span>
      </div>
      <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin-bottom:14px;">
        <div class="win-xp-pill">+${xpEarned} XP</div>
        ${winStreak >= 2 ? `<div class="streak-chip">${winStreak} Win Streak${streakMult > 1 ? ` (x${streakMult})` : ''}</div>` : ''}
        ${xpRes?.leveledUp ? `<div class="rank-chip" style="border-color:${rankColor};color:${rankColor};">${xpRes.rank.title} (+${xpRes.bonusCoins})</div>` : ''}
      </div>
      <div class="modal-stack">
        <button id="btn-win-next" type="button" class="btn-primary">${wasDaily ? 'PLAY LEVELS' : 'NEXT LEVEL'}</button>
        ${
          adsOn
            ? `<button id="btn-win-x2" type="button" class="btn-accent"><span class="icon">${ICONS.adTv}</span><span>Watch Ad: +${coinsEarned} Bonus</span></button>`
            : ''
        }
        <button id="btn-win-replay" type="button" class="btn-secondary">Replay</button>
      </div>
      `
    );

    // Animate stars one by one
    for (let s = 1; s <= stars; s++) {
      window.setTimeout(() => {
        const el = $(`wstar-${s}`);
        if (el) el.classList.add('earned');
      }, s * 220);
    }

    // Count up coins
    let cur = 0;
    let target = coinsEarned;
    const counterEl = $('win-coin-counter');
    const stepTimer = window.setInterval(() => {
      if (!counterEl || this.modalOpen !== 'win') {
        window.clearInterval(stepTimer);
        return;
      }
      cur = Math.min(target, cur + Math.max(1, Math.ceil((target - cur) / 5)));
      counterEl.textContent = String(cur);
      if (cur >= target) window.clearInterval(stepTimer);
    }, 35);

    if (adsOn) {
      const x2Btn = $('btn-win-x2');
      x2Btn.addEventListener('click', async () => {
        audio.playTap();
        x2Btn.disabled = true;
        const res = await adsBridge.showRewardedDetailed('win_x2');
        if (res.earned && res.status === 'completed' && adsBridge.recordRewardedClaim(`win_x2_${completedLevel}`, res.nonce)) {
          storage.addCoins(coinsEarned);
          this.syncCoinsUI();
          target = coinsEarned * 2;
          counterEl.textContent = String(target);
          audio.playCoin();
          x2Btn.style.display = 'none';
          this.showToast(`+${coinsEarned} bonus coins!`);
        } else if (res.status === 'skipped') {
          x2Btn.disabled = false;
          this.showToast('Ad skipped. Reward not doubled.');
          this.showSkipOfferPopup({
            id: `win_skip_${completedLevel}`,
            title: 'Want Extra Coins?',
            coins: coinsEarned,
            xp: 15,
          });
        } else {
          x2Btn.disabled = false;
          this.showToast('No Ads Available. Try Again Later.');
        }
      });
    }

    $('btn-win-replay').addEventListener('click', () => {
      audio.playTap();
      this.startLevel(this.activeModeId, completedLevel, wasDaily);
    });

    $('btn-win-next').addEventListener('click', async () => {
      audio.playTap();
      const nextBtn = $('btn-win-next');
      nextBtn.disabled = true;
      try {
        await adsBridge.maybeShowInterstitialOnNext(completedLevel);
      } catch (_err) {
        // Never allow ad callback failures to block next-level progression
      } finally {
        const modeMax = getMaxLevelForMode(this.activeModeId);
        const nextLevel = wasDaily
          ? Math.min(modeMax, storage.data.currentLevel[this.activeModeId] || 1)
          : Math.min(modeMax, completedLevel + 1);
        this.startLevel(this.activeModeId, nextLevel, false);
      }
    });
  }

  openCandyOutOfMovesModal() {
    const st = this.gameState;
    st.lost = true;
    storage.resetWinStreak();
    const adsOn = adsBridge.isAdsEnabled();
    this.openModal(
      'candy-out',
      `
      <h2 class="modal-title">Out of Moves!</h2>
      <p class="modal-sub">Add +5 Extra Moves to crush the remaining goals or retry.</p>
      <div class="modal-stack">
        <button id="btn-cm-add" type="button" class="btn-primary">
          <span class="icon">${adsOn ? ICONS.adTv : ICONS.coin}</span>
          <span>+5 Moves (${COIN_PRICES.extraTube} Coins${adsOn ? ' or Ad' : ''})</span>
        </button>
        <button id="btn-cm-retry" type="button" class="btn-secondary">Retry Level</button>
      </div>
      `
    );

    $('btn-cm-add').addEventListener('click', async () => {
      audio.playTap();
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.extraTube,
        'Add +5 Extra Moves?',
        'Keep matching candies without losing progress!'
      );
      if (!paid) return;
      st.lost = false;
      st.movesLeft += 5;
      this.updateCandyHud();
      this.updateActionButtons();
      this.closeModal();
      this.showToast('+5 Moves added!');
    });

    $('btn-cm-retry').addEventListener('click', () => {
      audio.playTap();
      this.startLevel(st.modeId, st.level);
    });
  }

  openBlockOutOfSpaceModal() {
    const st = this.gameState;
    st.lost = true;
    storage.resetWinStreak();
    const adsOn = adsBridge.isAdsEnabled();
    this.openModal(
      'block-out',
      `
      <h2 class="modal-title">No Space Left!</h2>
      <p class="modal-sub">Deal 3 fresh fitting blocks or retry the puzzle.</p>
      <div class="modal-stack">
        <button id="btn-blk-refresh" type="button" class="btn-primary">
          <span class="icon">${adsOn ? ICONS.adTv : ICONS.coin}</span>
          <span>Refresh Blocks (${COIN_PRICES.extraTube} Coins${adsOn ? ' or Ad' : ''})</span>
        </button>
        <button id="btn-blk-retry" type="button" class="btn-secondary">Retry Level</button>
      </div>
      `
    );

    $('btn-blk-refresh').addEventListener('click', async () => {
      audio.playTap();
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.extraTube,
        'Deal 3 Fresh Blocks?',
        'Replace your tray with fitting blocks right away!'
      );
      if (!paid) return;
      st.lost = false;
      st.tray = dealBlockTray(st.board, st.rng, 1);
      st.selectedPieceIdx = -1;
      this.updateActionButtons();
      this.closeModal();
      this.showToast('Fresh blocks dealt!');
    });

    $('btn-blk-retry').addEventListener('click', () => {
      audio.playTap();
      this.startLevel(st.modeId, st.level);
    });
  }

  openNoMovesModal() {
    const st = this.gameState;
    storage.resetWinStreak();
    const adsOn = adsBridge.isAdsEnabled();
    const extraNoun = st.modeId === 'screw' ? 'Extra Hole' : 'Extra Tube';
    this.openModal(
      'nomoves',
      `
      <button id="btn-nm-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">No Moves Left!</h2>
      <p class="modal-sub">Undo your last step, add an ${extraNoun.toLowerCase()}, or restart the puzzle.</p>
      <div class="modal-stack">
        <button id="btn-nm-undo" type="button" class="btn-primary">Undo Move</button>
        ${
          !st.extraTubeUsed
            ? `<button id="btn-nm-tube" type="button" class="btn-accent"><span class="icon">${
                adsOn ? ICONS.adTv : ICONS.coin
              }</span><span>+1 ${extraNoun} (${COIN_PRICES.extraTube}${adsOn ? ' or Ad' : ''})</span></button>`
            : ''
        }
        <button id="btn-nm-restart" type="button" class="btn-secondary">Restart Level</button>
      </div>
      `
    );

    $('btn-nm-close').addEventListener('click', () => this.closeModal());
    $('btn-nm-undo').addEventListener('click', async () => {
      this.closeModal();
      await this.handleUndo();
    });
    const tubeBtn = $('btn-nm-tube');
    if (tubeBtn) {
      tubeBtn.addEventListener('click', () => this.handleExtraTube());
    }
    $('btn-nm-restart').addEventListener('click', () => {
      this.startLevel(st.modeId, st.level);
    });
  }

  openTimesUpModal() {
    const st = this.gameState;
    st.lost = true;
    storage.resetWinStreak();
    const adsOn = adsBridge.isAdsEnabled();
    this.openModal(
      'timesup',
      `
      <h2 class="modal-title">Time's Up!</h2>
      <p class="modal-sub">Add 15 extra seconds to keep sorting or retry from the start.</p>
      <div class="modal-stack">
        <button id="btn-tu-add" type="button" class="btn-primary">
          <span class="icon">${adsOn ? ICONS.adTv : ICONS.coin}</span>
          <span>+15 Seconds (${COIN_PRICES.timeRushBonus} Coins${adsOn ? ' or Ad' : ''})</span>
        </button>
        <button id="btn-tu-retry" type="button" class="btn-secondary">Retry</button>
      </div>
      `
    );

    $('btn-tu-add').addEventListener('click', async () => {
      audio.playTap();
      const paid = await this.resolveCoinOrAd(
        COIN_PRICES.timeRushBonus,
        'Add +15 Seconds?',
        'Extend the Time Rush clock and finish sorting!'
      );
      if (!paid) return;
      st.lost = false;
      st.timeLeft = 15;
      this.updateTimerBar();
      this.closeModal();
      this.showToast('+15 seconds added!');
    });

    $('btn-tu-retry').addEventListener('click', () => {
      audio.playTap();
      this.startLevel(st.modeId, st.level);
    });
  }

  openDailyModal() {
    const info = storage.getDailyStreakInfo();
    const canClaim = !info.claimedToday;
    const adsOn = adsBridge.isAdsEnabled();
    const daysHtml = DAILY_STREAK_REWARDS.map((amt, idx) => {
      const isClaimed = idx < info.dayIndex || (info.claimedToday && idx === info.dayIndex);
      const isToday = !info.claimedToday && idx === info.dayIndex;
      const cls = `streak-day-card${idx === 6 ? ' big-day' : ''}${isClaimed ? ' claimed' : ''}${isToday ? ' today' : ''}`;
      return `
        <div class="${cls}">
          <div class="streak-day-lbl">${idx === 6 ? 'Day 7 Bonus' : `Day ${idx + 1}`}</div>
          <div class="streak-day-amt"><span class="icon">${ICONS.coin}</span><span>+${amt}</span></div>
        </div>
      `;
    }).join('');

    this.openModal(
      'daily',
      `
      <button id="btn-daily-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">7-Day Streak</h2>
      <p class="modal-sub">${
        canClaim
          ? `Day ${info.dayNumber} ready! Claim +${info.baseReward} coins now.`
          : `Day ${info.dayNumber} claimed! Come back tomorrow for bigger rewards.`
      }</p>
      <div class="streak-grid">${daysHtml}</div>
      <div class="modal-stack">
        ${
          canClaim
            ? `<button id="btn-daily-claim" type="button" class="btn-primary">Claim +${info.baseReward}</button>`
            : `<button id="btn-daily-ok" type="button" class="btn-secondary">OK</button>`
        }
        ${
          canClaim && adsOn
            ? `<button id="btn-daily-x3" type="button" class="btn-accent"><span class="icon">${ICONS.adTv}</span><span>Watch Ad: x3 (+${info.baseReward * 3})</span></button>`
            : ''
        }
      </div>
      `
    );

    $('btn-daily-close').addEventListener('click', () => this.closeModal());
    const okBtn = $('btn-daily-ok');
    if (okBtn) okBtn.addEventListener('click', () => this.closeModal());

    const claimBtn = $('btn-daily-claim');
    if (claimBtn) {
      claimBtn.addEventListener('click', () => {
        const gained = storage.claimDaily(1);
        audio.playCoin();
        this.syncCoinsUI();
        this.closeModal();
        this.showToast(`+${gained} Coins claimed!`);
        this.showCoinCongrats({
          amount: gained,
          title: 'Daily Reward Claimed!',
          subtitle: 'Keep playing daily for bigger bonuses!',
          badge: 'DAILY STREAK',
        });
      });
    }

    const x3Btn = $('btn-daily-x3');
    if (x3Btn) {
      x3Btn.addEventListener('click', async () => {
        audio.playTap();
        const res = await adsBridge.showRewardedDetailed('daily_x3');
        if (res.earned && res.status === 'completed' && adsBridge.recordRewardedClaim('daily_x3', res.nonce)) {
          const gained = storage.claimDaily(3);
          audio.playJackpot();
          this.syncCoinsUI();
          this.closeModal();
          this.showCoinCongrats({
            amount: gained,
            title: 'Triple Reward Claimed!',
            subtitle: '3X daily streak bonus added to your wallet!',
            badge: '3X BONUS',
          });
        } else if (res.status === 'skipped') {
          this.showToast('Ad skipped. No bonus granted.');
          this.showSkipOfferPopup({ id: 'daily_x3_retry', title: 'Want Extra Coins?', coins: 90, xp: 20 });
        } else {
          this.showToast('No Ads Available. Try Again Later.');
        }
      });
    }
  }

  openSpinModal() {
    const canFree = storage.canFreeSpin();
    const adsOn = adsBridge.isAdsEnabled();
    const sliceCount = SPIN_WHEEL_SLICES.length;
    const sliceAngle = (Math.PI * 2) / sliceCount;

    this.openModal(
      'spin',
      `
      <button id="btn-spin-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Lucky Spin Wheel</h2>
      <p class="modal-sub" id="spin-sub-text">${
        canFree
          ? 'Your Daily Free Spin is ready!'
          : adsOn
          ? 'Free spin used today. Watch an ad or spend coins to spin again!'
          : `Extra spins cost ${COIN_PRICES.spinCost} coins.`
      }</p>
      <div class="spin-wheel-wrap">
        <div class="spin-pointer"></div>
        <canvas id="spin-wheel-canvas" class="spin-wheel-canvas" width="488" height="488"></canvas>
      </div>
      <div class="modal-stack">
        ${
          canFree
            ? `<button id="btn-spin-free" type="button" class="btn-primary">FREE SPIN</button>`
            : ''
        }
        ${
          adsOn
            ? `<button id="btn-spin-ad" type="button" class="btn-accent"><span class="icon">${ICONS.adTv}</span><span>Watch Ad: Spin</span></button>`
            : ''
        }
        <button id="btn-spin-coin" type="button" class="btn-secondary"><span class="icon">${ICONS.coin}</span><span>Spin (${COIN_PRICES.spinCost} Coins)</span></button>
      </div>
      `
    );

    const wheelCanvas = $('spin-wheel-canvas');
    const drawWheel = (rotRad) => {
      if (!wheelCanvas) return;
      const ctx = wheelCanvas.getContext('2d');
      const w = wheelCanvas.width;
      const h = wheelCanvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = w * 0.44;
      ctx.clearRect(0, 0, w, h);

      // Outer Cobalt Rim
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
      const rimGrad = ctx.createLinearGradient(0, 0, w, h);
      rimGrad.addColorStop(0, '#00E5FF');
      rimGrad.addColorStop(0.5, '#2979FF');
      rimGrad.addColorStop(1, '#FFD426');
      ctx.fillStyle = rimGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = '#07143A';
      ctx.fill();

      for (let i = 0; i < sliceCount; i++) {
        const s = SPIN_WHEEL_SLICES[i];
        const a0 = rotRad + i * sliceAngle - Math.PI / 2 - sliceAngle / 2;
        const a1 = a0 + sliceAngle;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a1);
        ctx.closePath();
        const sg = ctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
        sg.addColorStop(0, s.light);
        sg.addColorStop(1, s.hex);
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.stroke();

        // Slice Label
        const mid = (a0 + a1) * 0.5;
        ctx.save();
        ctx.translate(cx + Math.cos(mid) * r * 0.64, cy + Math.sin(mid) * r * 0.64);
        ctx.rotate(mid + Math.PI / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 26px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(10, 22, 68, 0.35)';
        ctx.shadowBlur = 4;
        ctx.fillText(s.label, 0, 0);
        ctx.restore();
      }

      // Rim LEDs
      for (let i = 0; i < sliceCount * 2; i++) {
        const la = rotRad * 0.5 + (i * Math.PI) / sliceCount;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(la) * (r + 9), cy + Math.sin(la) * (r + 9), 4.2, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FFD426';
        ctx.fill();
      }

      // Center Hub
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      const hubGrad = ctx.createLinearGradient(cx - 28, cy - 28, cx + 28, cy + 28);
      hubGrad.addColorStop(0, '#FFF5B2');
      hubGrad.addColorStop(1, '#FF7B1C');
      ctx.fillStyle = hubGrad;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    };

    let currentRot = 0;
    drawWheel(currentRot);

    const setBtnsDisabled = (dis) => {
      const ids = ['btn-spin-free', 'btn-spin-ad', 'btn-spin-coin'];
      for (const id of ids) {
        const b = $(id);
        if (b) b.disabled = dis;
      }
    };

    const runSpin = (usedFree) => {
      if (this.spinAnimating) return;
      this.spinAnimating = true;
      setBtnsDisabled(true);

      const targetIdx = Math.floor(Math.random() * sliceCount);
      const extraTurns = (5 + Math.floor(Math.random() * 2)) * Math.PI * 2;
      const jitter = (Math.random() - 0.5) * sliceAngle * 0.52;
      const startRot = currentRot % (Math.PI * 2);
      // Pointer is at -PI/2, slice i center is at rot + i*sliceAngle - PI/2
      const desiredMod = ((-targetIdx * sliceAngle + jitter) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const curMod = ((startRot % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let deltaMod = desiredMod - curMod;
      if (deltaMod < 0) deltaMod += Math.PI * 2;
      const targetRot = startRot + extraTurns + deltaMod;

      const durationMs = 3900;
      const t0 = performance.now();
      let lastSector = Math.floor((startRot + sliceAngle * 0.5) / sliceAngle);

      const step = (now) => {
        if (this.modalOpen !== 'spin') {
          this.spinAnimating = false;
          this.spinRafId = 0;
          return;
        }
        const p = Math.min(1, (now - t0) / durationMs);
        const ease = 1 - Math.pow(1 - p, 3.2);
        currentRot = startRot + (targetRot - startRot) * ease;
        drawWheel(currentRot);

        const curSector = Math.floor((currentRot + sliceAngle * 0.5) / sliceAngle);
        if (curSector !== lastSector) {
          lastSector = curSector;
          audio.playWheelTick(p * 0.4);
        }

        if (p < 1) {
          this.spinRafId = window.requestAnimationFrame(step);
        } else {
          this.spinRafId = 0;
          this.spinAnimating = false;
          const won = SPIN_WHEEL_SLICES[targetIdx];
          storage.recordSpin(won.coins, usedFree);
          this.syncCoinsUI();
          audio.playJackpot();
          this.showCoinCongrats({
            amount: won.coins,
            title: 'Lucky Spin Winner!',
            subtitle: 'Spin again tomorrow or watch an ad!',
            badge: 'LUCKY SPIN',
          });
          const sub = $('spin-sub-text');
          if (sub) sub.textContent = `Jackpot! You won +${won.coins} coins!`;
          const freeBtn = $('btn-spin-free');
          if (freeBtn && !storage.canFreeSpin()) freeBtn.style.display = 'none';
          setBtnsDisabled(false);
        }
      };
      this.spinRafId = window.requestAnimationFrame(step);
    };

    $('btn-spin-close').addEventListener('click', () => this.closeModal());

    const freeBtn = $('btn-spin-free');
    if (freeBtn) {
      freeBtn.addEventListener('click', () => {
        audio.playTap();
        runSpin(true);
      });
    }

    const adBtn = $('btn-spin-ad');
    if (adBtn) {
      adBtn.addEventListener('click', async () => {
        if (this.spinAnimating) return;
        audio.playTap();
        setBtnsDisabled(true);
        const res = await adsBridge.showRewardedDetailed('spin_ad');
        if (res.earned && res.status === 'completed') {
          runSpin(false);
        } else if (res.status === 'skipped') {
          setBtnsDisabled(false);
          this.showToast('Ad skipped. No free spin added.');
        } else {
          setBtnsDisabled(false);
          this.showToast('No Ads Available. Try Again Later.');
        }
      });
    }

    $('btn-spin-coin').addEventListener('click', () => {
      if (this.spinAnimating) return;
      audio.playTap();
      if (!storage.spendCoins(COIN_PRICES.spinCost)) {
        this.showToast('Not enough coins');
        return;
      }
      this.syncCoinsUI();
      runSpin(false);
    });
  }

  openPauseModal() {
    const st = this.gameState;
    if (!st) return;
    if (st.modeId === 'gunblaster') st.firing = false;
    const mode = getModeById(st.modeId);
    const guide = GAME_TUTORIALS[st.modeId] || GAME_TUTORIALS.default;
    const s = storage.data.settings;

    const stepsHtml = (guide.steps || [])
      .map(
        (step, idx) => `
        <div class="tutorial-step-item">
          <span class="tutorial-step-num">${idx + 1}</span>
          <span>${step}</span>
        </div>`
      )
      .join('');

    this.openModal(
      'pause',
      `
      <button id="btn-pause-close" type="button" class="modal-close-x" aria-label="Resume"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">${mode.name} Paused</h2>
      <p class="modal-sub">${st.isDailyChallenge ? 'Daily Challenge' : `Level ${st.level}`}</p>
      <div class="tutorial-steps">${stepsHtml}</div>
      <button type="button" class="setting-row" id="btn-pause-sound">
        <span class="setting-label">Sound Effects</span>
        <span class="toggle-switch ${s.sound ? 'on' : ''}"></span>
      </button>
      <button type="button" class="setting-row" id="btn-pause-music">
        <span class="setting-label">Ambient Music</span>
        <span class="toggle-switch ${s.music ? 'on' : ''}"></span>
      </button>
      <div class="modal-stack" style="margin-top:10px;">
        <button id="btn-pause-resume" type="button" class="btn-primary">Resume Game</button>
        <button id="btn-pause-restart" type="button" class="btn-secondary">Restart Level</button>
        <button id="btn-pause-map" type="button" class="btn-secondary">${st.modeId === 'ludo' ? 'Home Menu' : 'Level Map'}</button>
      </div>
      `
    );

    const resume = () => {
      audio.playTap();
      this.closeModal();
    };
    $('btn-pause-close').addEventListener('click', resume);
    $('btn-pause-resume').addEventListener('click', resume);

    $('btn-pause-sound').addEventListener('click', () => {
      const next = !storage.data.settings.sound;
      storage.updateSetting('sound', next);
      $('btn-pause-sound').querySelector('.toggle-switch').classList.toggle('on', next);
      audio.playTap();
    });
    $('btn-pause-music').addEventListener('click', () => {
      const next = !storage.data.settings.music;
      storage.updateSetting('music', next);
      $('btn-pause-music').querySelector('.toggle-switch').classList.toggle('on', next);
      audio.playTap();
      audio.syncMusic();
    });

    $('btn-pause-restart').addEventListener('click', () => {
      audio.playTap();
      this.startLevel(st.modeId, st.level, Boolean(st.isDailyChallenge));
    });

    $('btn-pause-map').addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      if (st.modeId === 'ludo') {
        this.renderHome();
        this.navigateTo('home');
      } else {
        this.renderLevelMap(st.modeId);
        this.navigateTo('levels');
      }
    });
  }

  openProfileModal(activeTab = 'profile') {
    const profAvatarSvg = (emblem) => this.getAvatarSvg(emblem);
    const renderProfile = (tab) => {
      const prof = storage.getPlayerProfile();
      const acc = prof.progress;
      const totalStars = storage.getAllTotalStars();
      const gunMode = getModeById('gunblaster');
      const gunsOwned = gunMode.skins.filter((s) => storage.isSkinUnlocked(s.id)).length;

      let bodyHtml = '';
      if (tab === 'profile') {
        const avatarsHtml = PLAYER_AVATARS.map((av) => {
          const sel = av.id === prof.avatar.id;
          return `
            <button type="button" class="avatar-pick-btn${sel ? ' selected' : ''}" data-pick-avatar="${av.id}">
              <span class="home-profile-avatar" style="background:linear-gradient(135deg,${av.accent},${av.secondary});border-color:${prof.frame.accent};">
                <span class="icon">${profAvatarSvg(av.emblem)}</span>
              </span>
              <span>${av.name}</span>
            </button>
          `;
        }).join('');

        const framesHtml = PROFILE_FRAMES.map((fr) => {
          const unlocked = !!storage.data.unlockedFrames[fr.id];
          const equipped = storage.data.frameId === fr.id;
          const canAfford = storage.data.coins >= fr.price;
          return `
            <div class="upgrade-card">
              <div class="upgrade-info">
                <div class="upgrade-name" style="color:${fr.accent};">${fr.name} <span style="font-size:10px;opacity:0.8;">(${fr.tier})</span></div>
                <div class="upgrade-desc">Profile ring border glow</div>
              </div>
              <button
                type="button"
                class="quest-claim-btn"
                data-pick-frame="${fr.id}"
                ${equipped || (!unlocked && !canAfford) ? 'disabled' : ''}
              >
                ${equipped ? '<span>Equipped</span>' : unlocked ? '<span>Equip</span>' : `<span class="icon">${ICONS.coin}</span><span>${fr.price}</span>`}
              </button>
            </div>
          `;
        }).join('');

        bodyHtml = `
          <div class="github-input-row" style="margin-bottom:10px;">
            <input id="input-player-name" type="text" maxlength="18" class="github-input" value="${prof.name}" placeholder="Enter Player Name" aria-label="Player Name" />
            <button id="btn-save-profile-name" type="button" class="github-mini-btn accent" style="flex:0 0 auto;min-width:74px;">Save</button>
          </div>
          <div class="shop-section-title">Choose Avatar</div>
          <div class="avatar-picker-grid">${avatarsHtml}</div>
          <div class="shop-section-title">Avatar Frames</div>
          <div class="upgrade-list">${framesHtml}</div>
        `;
      } else {
        const achHtml = ACHIEVEMENTS_LIST.map((ach) => {
          const prog = Math.min(ach.target, storage.getAchievementProgress(ach));
          const done = prog >= ach.target;
          const pct = Math.max(4, Math.min(100, Math.round((prog / Math.max(1, ach.target)) * 100)));
          return `
            <div class="quest-card${done ? ' ready' : ''}">
              <div class="quest-top">
                <div>
                  <div class="quest-title" style="color:${ach.accent};">${ach.title}</div>
                  <div class="quest-desc">${ach.desc}</div>
                </div>
                <span class="rank-chip" style="border-color:${done ? '#00FF9D' : 'rgba(255,255,255,0.22)'};color:${done ? '#00FF9D' : '#CBD5E1'};">${done ? 'EARNED' : `${prog}/${ach.target}`}</span>
              </div>
              <div class="quest-bottom">
                <div class="quest-progress-track">
                  <div class="quest-progress-fill" style="width:${pct}%;"></div>
                </div>
              </div>
            </div>
          `;
        }).join('');

        bodyHtml = `
          <div class="profile-stats-grid">
            <div class="profile-stat-tile"><div class="profile-stat-val">${storage.data.totalWins || 0}</div><div class="profile-stat-lbl">Total Wins</div></div>
            <div class="profile-stat-tile"><div class="profile-stat-val">${totalStars}</div><div class="profile-stat-lbl">Total Stars</div></div>
            <div class="profile-stat-tile"><div class="profile-stat-val">${storage.data.totalBoxesDestroyed || 0}</div><div class="profile-stat-lbl">Monsters Slain</div></div>
            <div class="profile-stat-tile"><div class="profile-stat-val">${storage.data.maxCombo || 0}x</div><div class="profile-stat-lbl">Best Combo</div></div>
            <div class="profile-stat-tile"><div class="profile-stat-val">${gunsOwned}/${gunMode.skins.length}</div><div class="profile-stat-lbl">Guns Owned</div></div>
            <div class="profile-stat-tile"><div class="profile-stat-val">${storage.data.totalGamesPlayed || 0}</div><div class="profile-stat-lbl">Games Played</div></div>
          </div>
          <div class="shop-section-title">Career Badges</div>
          <div class="quest-list" style="max-height:30dvh;">${achHtml}</div>
        `;
      }

      this.openModal(
        'profile',
        `
        <button id="btn-prof-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
        <div class="profile-hero-box">
          <div class="profile-avatar-lg" style="background:linear-gradient(135deg,${prof.avatar.accent},${prof.avatar.secondary});border-color:${prof.frame.accent};">
            <span class="icon">${profAvatarSvg(prof.avatar.emblem)}</span>
          </div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:17px;font-weight:900;color:#FFF;">${prof.name}</div>
            <div style="font-size:11.5px;font-weight:800;color:${acc.rank.hex};margin-top:2px;">${acc.rank.title} &bull; Level ${acc.accountLevel} (${acc.xp}/${acc.needed} XP)</div>
          </div>
        </div>
        <div class="modal-tabs">
          <button type="button" class="modal-tab-btn${tab === 'profile' ? ' active' : ''}" data-prof-tab="profile">Customize</button>
          <button type="button" class="modal-tab-btn${tab === 'stats' ? ' active' : ''}" data-prof-tab="stats">Stats &amp; Badges</button>
        </div>
        <div class="shop-scroll">${bodyHtml}</div>
        <button id="btn-prof-done" type="button" class="btn-secondary">Close</button>
        `
      );

      $('btn-prof-close').addEventListener('click', () => this.closeModal());
      $('btn-prof-done').addEventListener('click', () => this.closeModal());

      document.querySelectorAll('[data-prof-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          renderProfile(btn.getAttribute('data-prof-tab'));
        });
      });

      const saveBtn = $('btn-save-profile-name');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          audio.playTap();
          const nameVal = $('input-player-name').value;
          storage.updateProfile(nameVal, storage.data.avatarId);
          this.syncProfilePill();
          this.refreshActiveHubPage();
          this.showToast('Profile name updated!');
          renderProfile('profile');
        });
      }

      document.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          const avId = btn.getAttribute('data-pick-avatar');
          storage.updateProfile(storage.data.playerName, avId);
          this.syncProfilePill();
          this.refreshActiveHubPage();
          renderProfile('profile');
        });
      });

      document.querySelectorAll('[data-pick-frame]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fId = btn.getAttribute('data-pick-frame');
          const res = storage.buyOrSelectFrame(fId);
          if (res.ok) {
            audio.playCoin();
            this.syncCoinsUI();
            this.syncProfilePill();
            this.refreshActiveHubPage();
            this.showToast(res.action === 'unlocked' ? `${res.frame.name} unlocked!` : `${res.frame.name} equipped!`);
            renderProfile('profile');
          } else {
            audio.playInvalid();
            this.showToast('Not enough coins');
          }
        });
      });
    };

    renderProfile(activeTab);
  }

  openQuestsModal(activeTab = 'daily') {
    const renderQuests = (tab) => {
      const dailyHtml = DAILY_MISSIONS.map((m) => {
        const prog = Math.min(m.target, storage.getDailyMissionProgress(m));
        const claimed = !!storage.data.claimedDailyMissions[m.id];
        const ready = !claimed && prog >= m.target;
        const pct = Math.max(4, Math.min(100, Math.round((prog / Math.max(1, m.target)) * 100)));
        const cls = `quest-card${ready ? ' ready' : ''}${claimed ? ' done' : ''}`;
        return `
          <div class="${cls}">
            <div class="quest-top">
              <div>
                <div class="quest-title">${m.title}</div>
                <div class="quest-desc">${m.desc} &bull; +${m.rewardXp} XP</div>
              </div>
              <button
                type="button"
                class="quest-claim-btn"
                data-daily-claim="${m.id}"
                ${ready ? '' : 'disabled'}
              >
                <span class="icon">${ICONS.coin}</span>
                <span>${claimed ? 'Claimed' : ready ? `Claim +${m.rewardCoins}` : `+${m.rewardCoins}`}</span>
              </button>
            </div>
            <div class="quest-bottom">
              <div class="quest-progress-track">
                <div class="quest-progress-fill" style="width:${pct}%;"></div>
              </div>
              <div class="quest-progress-lbl">${prog}/${m.target}</div>
            </div>
          </div>
        `;
      }).join('');

      const listHtml = MILESTONE_QUESTS.map((q) => {
        const prog = Math.min(q.target, storage.getQuestProgress(q));
        const claimed = !!storage.data.claimedQuests[q.id];
        const ready = !claimed && prog >= q.target;
        const pct = Math.max(4, Math.min(100, Math.round((prog / Math.max(1, q.target)) * 100)));
        const cls = `quest-card${ready ? ' ready' : ''}${claimed ? ' done' : ''}`;
        return `
          <div class="${cls}">
            <div class="quest-top">
              <div>
                <div class="quest-title">${q.title}</div>
                <div class="quest-desc">${q.desc}</div>
              </div>
              <button
                type="button"
                class="quest-claim-btn"
                data-quest-claim="${q.id}"
                ${ready ? '' : 'disabled'}
              >
                <span class="icon">${ICONS.coin}</span>
                <span>${claimed ? 'Claimed' : ready ? `Claim +${q.reward}` : `+${q.reward}`}</span>
              </button>
            </div>
            <div class="quest-bottom">
              <div class="quest-progress-track">
                <div class="quest-progress-fill" style="width:${pct}%;"></div>
              </div>
              <div class="quest-progress-lbl">${prog}/${q.target}</div>
            </div>
          </div>
        `;
      }).join('');

      this.openModal(
        'quests',
        `
        <button id="btn-quests-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
        <h2 class="modal-title">Missions &amp; Quests</h2>
        <p class="modal-sub">Complete daily goals and career milestones across all 14 worlds.</p>
        <div class="modal-tabs">
          <button type="button" class="modal-tab-btn${tab === 'daily' ? ' active' : ''}" data-qtab="daily">Daily Missions</button>
          <button type="button" class="modal-tab-btn${tab === 'milestones' ? ' active' : ''}" data-qtab="milestones">Milestones</button>
        </div>
        <div class="quest-list">${tab === 'daily' ? dailyHtml : listHtml}</div>
        <button id="btn-quests-done" type="button" class="btn-secondary">Close</button>
        `
      );

      $('btn-quests-close').addEventListener('click', () => this.closeModal());
      $('btn-quests-done').addEventListener('click', () => this.closeModal());

      document.querySelectorAll('[data-qtab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          renderQuests(btn.getAttribute('data-qtab'));
        });
      });

      document.querySelectorAll('[data-daily-claim]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mId = btn.getAttribute('data-daily-claim');
          const res = storage.claimDailyMission(mId);
          if (res) {
            if (res.xpRes?.leveledUp) audio.playLevelUpRank();
            else audio.playJackpot();
            this.syncCoinsUI();
            this.renderHome();
            this.showCoinCongrats({
              amount: res.mission.rewardCoins,
              title: 'Mission Complete!',
              subtitle: `${res.mission.title} • +${res.mission.rewardXp} XP`,
              badge: 'DAILY MISSION',
            });
            renderQuests('daily');
          }
        });
      });

      document.querySelectorAll('[data-quest-claim]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const qId = btn.getAttribute('data-quest-claim');
          const reward = storage.claimQuest(qId);
          if (reward > 0) {
            audio.playJackpot();
            this.syncCoinsUI();
            this.renderHome();
            this.showCoinCongrats({
              amount: reward,
              title: 'Quest Complete!',
              subtitle: 'Milestone coins added to your wallet!',
              badge: 'MILESTONE',
            });
            renderQuests('milestones');
          }
        });
      });
    };

    renderQuests(activeTab);
  }

  openShopModal(activeTab = 'upgrades') {
    const renderShop = (tab) => {
      const upgradesHtml = SHOP_UPGRADES.map((u) => {
        const lv = storage.getUpgradeLevel(u.id);
        const isMax = lv >= u.maxLevel;
        const nextCost = isMax ? 0 : u.costs[lv];
        const canAfford = !isMax && storage.data.coins >= nextCost;
        const pipsHtml = Array.from({ length: u.maxLevel }, (_, idx) =>
          `<div class="upgrade-pip${idx < lv ? ' filled' : ''}"></div>`
        ).join('');
        return `
          <div class="upgrade-card">
            <div class="upgrade-info">
              <div class="upgrade-name">${u.name} <span style="color:#00F5D4;font-size:11px;">Lv.${lv}/${u.maxLevel}</span></div>
              <div class="upgrade-desc">${u.desc}</div>
              <div class="upgrade-pips">${pipsHtml}</div>
            </div>
            <button
              type="button"
              class="quest-claim-btn"
              data-buy-upgrade="${u.id}"
              ${isMax || !canAfford ? 'disabled' : ''}
            >
              ${isMax ? '<span>MAX</span>' : `<span class="icon">${ICONS.coin}</span><span>${nextCost}</span>`}
            </button>
          </div>
        `;
      }).join('');

      const boostersHtml = SHOP_BOOSTERS.map((b) => {
        const owned = storage.data.boosters?.[b.id] || 0;
        const canAfford = storage.data.coins >= b.price;
        return `
          <div class="upgrade-card">
            <div class="upgrade-info">
              <div class="upgrade-name" style="color:${b.accent};">${b.name} <span style="color:#FFF;font-size:11px;">x${owned}</span></div>
              <div class="upgrade-desc">${b.desc}</div>
            </div>
            <button
              type="button"
              class="quest-claim-btn"
              data-buy-booster="${b.id}"
              ${canAfford ? '' : 'disabled'}
            >
              <span class="icon">${ICONS.coin}</span>
              <span>${b.price}</span>
            </button>
          </div>
        `;
      }).join('');

      const trailsHtml = TRAIL_EFFECTS.map((tr) => {
        const unlocked = !!storage.data.unlockedTrails[tr.id];
        const equipped = storage.data.trailId === tr.id;
        const canAfford = storage.data.coins >= tr.price;
        return `
          <div class="upgrade-card">
            <div class="upgrade-info">
              <div class="upgrade-name" style="color:${tr.accent};">${tr.name} <span style="font-size:10px;opacity:0.8;">(${tr.tier})</span></div>
              <div class="upgrade-desc">${tr.desc}</div>
            </div>
            <button
              type="button"
              class="quest-claim-btn"
              data-buy-trail="${tr.id}"
              ${equipped || (!unlocked && !canAfford) ? 'disabled' : ''}
            >
              ${equipped ? '<span>Equipped</span>' : unlocked ? '<span>Equip</span>' : `<span class="icon">${ICONS.coin}</span><span>${tr.price}</span>`}
            </button>
          </div>
        `;
      }).join('');

      const chestsHtml = SHOP_CHESTS.map((c) => {
        const canAfford = storage.data.coins >= c.cost;
        return `
          <div class="chest-card${c.id === 'chest_royal' ? ' legend' : ''}">
            <div class="chest-icon-wrap">${ICONS.chest}</div>
            <div class="upgrade-name" style="font-size:13px;">${c.name}</div>
            <div class="upgrade-desc" style="font-size:10.5px;">${c.desc}</div>
            <button
              type="button"
              class="quest-claim-btn"
              style="width:100%;justify-content:center;margin-top:4px;"
              data-buy-chest="${c.id}"
              ${canAfford ? '' : 'disabled'}
            >
              <span class="icon">${ICONS.coin}</span>
              <span>Open ${c.cost}</span>
            </button>
          </div>
        `;
      }).join('');

      const canFreeDrop = storage.canClaimFreeCoinDrop();
      const adsOn = adsBridge.isAdsEnabled();
      const offersHtml = COIN_OFFERS.map((offer) => {
        const isDailyVault = offer.type === 'daily_free';
        const locked = isDailyVault && !canFreeDrop;
        const disabled = locked || (!isDailyVault && !adsOn);
        return `
          <div class="coin-offer-card" style="--offer-accent:${offer.accent};">
            <div style="min-width:0;flex:1;">
              <span class="coin-offer-tag" style="color:${offer.accent};border:1px solid ${offer.accent}55;">${offer.tag}</span>
              <div class="upgrade-name">${offer.title}</div>
              <div class="upgrade-desc">${offer.desc} (+${offer.xp} XP)</div>
            </div>
            <button type="button" class="quest-claim-btn" data-shop-offer="${offer.id}" ${disabled ? 'disabled' : ''}>
              <span class="icon">${isDailyVault ? ICONS.gift : ICONS.adTv}</span>
              <span>${locked ? 'Claimed' : `+${offer.coins}`}</span>
            </button>
          </div>
        `;
      }).join('');

      let scrollHtml = '';
      if (tab === 'offers') {
        scrollHtml = `
          <div class="shop-section-title">Free Coin Vault &amp; Supply Drops</div>
          <div class="coin-offer-list">${offersHtml}</div>
        `;
      } else if (tab === 'upgrades') {
        scrollHtml = `
          <div class="shop-section-title">Permanent Upgrades</div>
          <div class="upgrade-list">${upgradesHtml}</div>
          <div class="shop-section-title">Run Boosters (Auto-Active Next Game)</div>
          <div class="upgrade-list">${boostersHtml}</div>
        `;
      } else if (tab === 'trails') {
        scrollHtml = `
          <div class="shop-section-title">Weapon Bullet Trails</div>
          <div class="upgrade-list">${trailsHtml}</div>
        `;
      } else {
        scrollHtml = `
          <div class="shop-section-title">Mystery Skin Chests</div>
          <div class="chest-grid">${chestsHtml}</div>
        `;
      }

      this.openModal(
        'shop',
        `
        <button id="btn-shop-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
        <h2 class="modal-title">Arcade Shop</h2>
        <div class="win-xp-pill" style="margin-bottom:10px;">
          <span class="icon" style="width:14px;height:14px;">${ICONS.coin}</span>
          <span>Balance: ${storage.data.coins} Coins</span>
        </div>
        <div class="modal-tabs">
          <button type="button" class="modal-tab-btn${tab === 'offers' ? ' active' : ''}" data-shop-tab="offers">Coins</button>
          <button type="button" class="modal-tab-btn${tab === 'upgrades' ? ' active' : ''}" data-shop-tab="upgrades">Boosts</button>
          <button type="button" class="modal-tab-btn${tab === 'trails' ? ' active' : ''}" data-shop-tab="trails">Trails</button>
          <button type="button" class="modal-tab-btn${tab === 'chests' ? ' active' : ''}" data-shop-tab="chests">Chests</button>
        </div>
        <div class="shop-scroll">${scrollHtml}</div>
        <button id="btn-shop-done" type="button" class="btn-secondary">Close</button>
        `
      );

      $('btn-shop-close').addEventListener('click', () => this.closeModal());
      $('btn-shop-done').addEventListener('click', () => this.closeModal());

      document.querySelectorAll('[data-shop-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          renderShop(btn.getAttribute('data-shop-tab'));
        });
      });

      document.querySelectorAll('[data-shop-offer]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await this.handleCoinOfferClaim(btn.getAttribute('data-shop-offer'));
          if (this.modalOpen === 'shop') renderShop('offers');
        });
      });

      document.querySelectorAll('[data-buy-upgrade]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const upId = btn.getAttribute('data-buy-upgrade');
          const res = storage.buyUpgrade(upId);
          if (res.ok) {
            audio.playPowerUp();
            this.syncCoinsUI();
            this.refreshActiveHubPage();
            this.showToast(`Upgraded to Lv.${res.newLevel}!`);
            renderShop('upgrades');
          } else {
            audio.playInvalid();
            this.showToast(res.reason === 'max' ? 'Already Max Level!' : 'Not enough coins');
          }
        });
      });

      document.querySelectorAll('[data-buy-booster]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bId = btn.getAttribute('data-buy-booster');
          const res = storage.buyBooster(bId);
          if (res.ok) {
            audio.playPowerUp();
            this.syncCoinsUI();
            this.refreshActiveHubPage();
            this.showToast(`${res.booster.name} ready (x${res.count})!`);
            renderShop('upgrades');
          } else {
            audio.playInvalid();
            this.showToast('Not enough coins');
          }
        });
      });

      document.querySelectorAll('[data-buy-trail]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tId = btn.getAttribute('data-buy-trail');
          const res = storage.buyOrSelectTrail(tId);
          if (res.ok) {
            audio.playCoin();
            this.syncCoinsUI();
            this.applyRuntimePreferences();
            this.refreshActiveHubPage();
            this.showToast(res.action === 'unlocked' ? `${res.trail.name} unlocked!` : `${res.trail.name} equipped!`);
            renderShop('trails');
          } else {
            audio.playInvalid();
            this.showToast('Not enough coins');
          }
        });
      });

      document.querySelectorAll('[data-buy-chest]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const chestId = btn.getAttribute('data-buy-chest');
          const res = storage.openShopChest(chestId);
          if (res.ok) {
            this.syncCoinsUI();
            this.refreshActiveHubPage();
            audio.playChestOpen();
            this.confetti.start();
            this.openChestResultModal(res);
          } else {
            audio.playInvalid();
            this.showToast('Not enough coins');
          }
        });
      });
    };

    renderShop(activeTab);
  }

  applyLiveUpgradeToGame(upId) {
    const st = this.gameState;
    if (!st) return;
    if (st.modeId === 'statewar') {
      const surgeLv = storage.getUpgradeLevel('sw_surge');
      const startLv = storage.getUpgradeLevel('sw_start');
      st.swSurgeLv = surgeLv;
      st.playerSpeedMult = 1 + surgeLv * 0.22;
      if (upId === 'sw_surge') {
        st.config.playerRegenMult *= 1.14;
      }
      const addTroops = upId === 'sw_start' ? 10 : 4;
      for (const s of st.states) {
        if (s.owner === 1) {
          s.troops += addTroops;
          s.pulseAnim = 1;
          const scr = this.renderer.worldToScreenStateWar(s.cx, s.cy, st);
          this.renderer.spawnShockwave(scr.x, scr.y, '#00FF9D', 46);
          this.renderer.spawnPopup(scr.x, scr.y - 16, `+${addTroops}`, '#00FF9D');
        }
      }
      this.updateArcadeHud();
    } else if (st.modeId === 'agario') {
      const boostLv = storage.getUpgradeLevel('ag_boost');
      const growthLv = storage.getUpgradeLevel('ag_growth');
      st.speedMult = 1 + boostLv * 0.18;
      st.boostEfficiency = 1 + boostLv * 0.15;
      st.growthMult = 1 + growthLv * 0.22;
      const pSnake = st.snakes.find((s) => s.isPlayer);
      if (pSnake) {
        const bonusMass = upId === 'ag_start' ? 24 : upId === 'ag_boost' ? 14 : 16;
        pSnake.mass += bonusMass;
        pSnake.r = massToRadius(pSnake.mass);
        pSnake.eatFlash = 1;
      }
      const agStats = getAgarioStats(st);
      st.agarioLeaderboard = agStats.leaderboard;
      st.playerTotalMass = agStats.playerMass;
      this.updateArcadeHud();
      this.updateActionButtons();
    } else if (st.modeId === 'screw') {
      if (upId === 'screw_slot') {
        st.bufferMax = SCREW_BUFFER_BASE + storage.getUpgradeLevel('screw_slot');
      } else if (upId === 'sort_undo') {
        st.undosLeft += 2;
      }
      this.updateActionButtons();
    } else if (st.modeId === 'candy') {
      const candyMovesLv = storage.getUpgradeLevel('candy_moves');
      st.scoreMult = 1 + candyMovesLv * 0.15;
      if (upId === 'candy_moves') {
        st.movesLeft += 2;
        st.maxMoves += 2;
      } else if (upId === 'candy_power') {
        const normalCells = [];
        for (let r = 0; r < CANDY_SIZE; r++) {
          for (let c = 0; c < CANDY_SIZE; c++) {
            if (st.board[r][c] && st.board[r][c].special === 'none') {
              normalCells.push(st.board[r][c]);
            }
          }
        }
        if (normalCells.length > 0) {
          const picked = normalCells[Math.floor(Math.random() * normalCells.length)];
          picked.special = storage.getUpgradeLevel('candy_power') >= 5 ? 'color_bomb' : 'striped_h';
        }
      }
      this.updateCandyHud();
      this.updateActionButtons();
    } else if (st.modeId === 'blocks') {
      const blockComboLv = storage.getUpgradeLevel('block_combo');
      st.scoreMult = 1 + blockComboLv * 0.2;
      st.lineClearCoins = blockComboLv * 3;
      if (upId === 'sort_undo') st.undosLeft += 2;
      this.updateArcadeHud();
      this.updateActionButtons();
    } else if (st.modeId === 'flow') {
      st.pairCoins = storage.getUpgradeLevel('flow_coins') * 2;
      if (upId === 'sort_undo') st.undosLeft += 2;
      this.updateActionButtons();
    } else if (st.modeId === 'cube2048') {
      st.scoreMult = 1 + storage.getUpgradeLevel('c2048_start') * 0.18;
      if (upId === 'sort_undo') st.undosLeft += 2;
      this.updateActionButtons();
    } else if (st.modeId === 'arrows') {
      if (upId === 'arrow_shield') {
        st.maxMistakes = (st.maxMistakes || 3) + 1;
        if (st.timeLeft > 0) {
          st.timeLeft += 10;
          st.maxTime = (st.maxTime || st.timeLeft) + 10;
        }
      } else if (upId === 'sort_undo') {
        st.undosLeft = (st.undosLeft || 0) + 2;
      }
      this.updateArcadeHud();
      this.updateActionButtons();
    } else if (st.modeId === 'gunblaster') {
      st.gunPowerLevel = storage.getUpgradeLevel('gun_power');
      st.gunBountyLevel = storage.getUpgradeLevel('gun_bounty');
      this.updateArcadeHud();
    } else if (['classic', 'water', 'mystery', 'timerush'].includes(st.modeId)) {
      const sortTimerLv = storage.getUpgradeLevel('sort_timer');
      st.winCoinMult = 1 + sortTimerLv * 0.12;
      if (upId === 'sort_undo') {
        st.undosLeft += 2;
      } else if (upId === 'sort_timer' && st.modeId === 'timerush') {
        st.timeLeft += 12;
        st.maxTime += 12;
        this.updateTimerBar();
      }
      this.updateActionButtons();
    }
  }

  openModeUpgradeModal(modeId, activeTab = 'upgrades') {
    const mode = getModeById(modeId);
    const modeUpgrades = SHOP_UPGRADES.filter(
      (u) => u.modeId === modeId || (Array.isArray(u.modeIds) && u.modeIds.includes(modeId))
    );

    const renderModeModal = (tab) => {
      const upHtml = modeUpgrades
        .map((u) => {
          const lv = storage.getUpgradeLevel(u.id);
          const isMax = lv >= u.maxLevel;
          const nextCost = isMax ? 0 : u.costs[lv];
          const canAfford = !isMax && storage.data.coins >= nextCost;
          const pipsHtml = Array.from({ length: u.maxLevel }, (_, idx) =>
            `<div class="upgrade-pip${idx < lv ? ' filled' : ''}"></div>`
          ).join('');
          return `
            <div class="upgrade-card">
              <div class="upgrade-info">
                <div class="upgrade-name" style="color:${u.accent};">${u.name} <span style="color:#FFF;font-size:11px;">Lv.${lv}/${u.maxLevel}</span></div>
                <div class="upgrade-desc">${u.desc}</div>
                <div class="upgrade-pips">${pipsHtml}</div>
              </div>
              <button
                type="button"
                class="quest-claim-btn mode-upg-btn"
                data-mode-upgrade="${u.id}"
                ${isMax || !canAfford ? 'disabled' : ''}
              >
                ${isMax ? '<span>MAX</span>' : `<span class="icon">${ICONS.coin}</span><span>${nextCost}</span>`}
              </button>
            </div>
          `;
        })
        .join('');

      const isGunMode = modeId === 'gunblaster';
      const adsOn = adsBridge.isAdsEnabled();
      const selectedSkinId = storage.data.selectedSkin[modeId] || mode.skins[0].id;
      const skinsHtml = mode.skins
        .map((sk) => {
          const unlocked = storage.isSkinUnlocked(sk.id);
          const isEquipped = selectedSkinId === sk.id;
          const price = getSkinPrice(sk);
          const canAfford = storage.data.coins >= price;
          const reqAds = unlocked ? 0 : storage.getRequiredAdsForSkin(sk, isGunMode);
          const watched = unlocked ? 0 : storage.getAdUnlockCount(sk.id);
          const pct = reqAds > 0 ? Math.min(100, Math.round((watched / reqAds) * 100)) : 0;
          return `
            <div class="upgrade-card mode-skin-row${isEquipped ? ' equipped' : ''}">
              <span class="mode-skin-swatch" style="background:linear-gradient(135deg,${sk.accent || '#00F5E9'},${sk.bgBottom || '#0D214A'});"></span>
              <div class="upgrade-info">
                <div class="upgrade-name">${sk.name} <span class="mode-skin-tier">${sk.tier || 'STARTER'}</span></div>
                <div class="upgrade-desc">${sk.desc}</div>
                ${
                  !unlocked && adsOn && reqAds > 0
                    ? `<div class="gm-ad-unlock-track" style="margin-top:6px;"><div class="gm-ad-unlock-fill" style="width:${pct}%;"></div></div>
                       <div style="font-size:10px;font-weight:800;color:#FFE45C;margin-top:2px;">Ad Unlock: ${watched}/${reqAds}</div>`
                    : ''
                }
              </div>
              <div class="gm-mode-skin-actions">
                <button
                  type="button"
                  class="quest-claim-btn mode-upg-btn"
                  data-mode-skin="${sk.id}"
                  ${isEquipped || (!unlocked && !canAfford) ? 'disabled' : ''}
                >
                  ${isEquipped ? '<span>Equipped</span>' : unlocked ? '<span>Equip</span>' : `<span class="icon">${ICONS.coin}</span><span>${price}</span>`}
                </button>
                ${
                  !unlocked && adsOn && reqAds > 0
                    ? `<button type="button" class="gm-ad-mini-btn" data-mode-skin-ad="${sk.id}">
                        <span class="icon">${ICONS.adTv}</span><span>Ad ${watched}/${reqAds}</span>
                       </button>`
                    : ''
                }
              </div>
            </div>
          `;
        })
        .join('');

      this.openModal(
        'mode-upgrade',
        `
        <button id="btn-mupg-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
        <h2 class="modal-title">${mode.shortName} Upgrades</h2>
        <p class="modal-sub">Spend earned coins to boost speed, power &amp; skins live in battle!</p>
        <div class="win-xp-pill" style="margin-bottom:10px;">
          <span class="icon" style="width:14px;height:14px;">${ICONS.coin}</span>
          <span>Balance: ${storage.data.coins} Coins</span>
        </div>
        <div class="modal-tabs">
          <button type="button" class="modal-tab-btn${tab === 'upgrades' ? ' active' : ''}" data-mupg-tab="upgrades">Upgrade Power</button>
          <button type="button" class="modal-tab-btn${tab === 'skins' ? ' active' : ''}" data-mupg-tab="skins">Skins</button>
        </div>
        <div class="shop-scroll">
          <div class="upgrade-list">${tab === 'upgrades' ? upHtml : skinsHtml}</div>
        </div>
        <button id="btn-mupg-done" type="button" class="btn-primary">Back to Match</button>
        `
      );

      $('btn-mupg-close').addEventListener('click', () => {
        audio.playTap();
        this.closeModal();
      });
      $('btn-mupg-done').addEventListener('click', () => {
        audio.playTap();
        this.closeModal();
      });

      document.querySelectorAll('[data-mupg-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          renderModeModal(btn.getAttribute('data-mupg-tab'));
        });
      });

      document.querySelectorAll('[data-mode-upgrade]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const upId = btn.getAttribute('data-mode-upgrade');
          const res = storage.buyUpgrade(upId);
          if (res.ok) {
            audio.playPowerUp();
            this.syncCoinsUI();
            this.applyLiveUpgradeToGame(upId);
            this.showToast(`Upgraded to Lv.${res.newLevel}! Applied live!`);
            renderModeModal('upgrades');
          } else {
            audio.playInvalid();
            this.showToast(res.reason === 'max' ? 'Max Level reached!' : 'Not enough coins!');
          }
        });
      });

      document.querySelectorAll('[data-mode-skin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const skId = btn.getAttribute('data-mode-skin');
          const sk = getSkinById(modeId, skId);
          const unlocked = storage.isSkinUnlocked(skId);
          if (unlocked) {
            storage.selectSkin(modeId, skId);
            this.applySkinToActiveGame();
            audio.playCoin();
            this.showToast(`${sk.name} equipped!`);
            renderModeModal('skins');
          } else {
            const price = getSkinPrice(sk);
            if (storage.spendCoins(price)) {
              storage.unlockSkin(skId);
              storage.selectSkin(modeId, skId);
              this.applySkinToActiveGame();
              this.syncCoinsUI();
              audio.playCoin();
              this.showToast(`${sk.name} unlocked & equipped!`);
              renderModeModal('skins');
            } else {
              audio.playInvalid();
              this.showToast(`Need ${price} coins!`);
            }
          }
        });
      });

      document.querySelectorAll('[data-mode-skin-ad]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const skId = btn.getAttribute('data-mode-skin-ad');
          const sk = getSkinById(modeId, skId);
          if (!sk || storage.isSkinUnlocked(skId)) return;
          const reqAds = storage.getRequiredAdsForSkin(sk, modeId === 'gunblaster');
          audio.playTap();
          const res = await adsBridge.showRewardedDetailed(`skin_unlock_${skId}`);
          if (res.earned) {
            const nextCount = storage.incrementAdUnlock(skId);
            if (nextCount >= reqAds) {
              storage.unlockSkin(skId);
              storage.selectSkin(modeId, skId);
              this.applySkinToActiveGame();
              audio.playJackpot();
              this.showCoinCongrats({
                amount: 0,
                title: `${sk.name} Unlocked!`,
                subtitle: `Equipped live for ${mode.shortName}!`,
                badge: `${sk.tier || 'PRO'} UNLOCK`,
              });
            } else {
              audio.playCoin();
              this.showToast(`Progress saved: ${nextCount}/${reqAds} Ads for ${sk.name}!`);
            }
            renderModeModal('skins');
          } else if (res.status === 'skipped') {
            this.showToast('Ad skipped — watch the full video for progress.');
          } else if (res.status === 'busy') {
            this.showToast('Please wait — ad is already loading.');
          } else {
            this.showToast('No Ads Available. Try Again Later.');
          }
        });
      });
    };

    renderModeModal(activeTab);
  }

  openChestResultModal(res) {
    const rankColor = res.xpRes?.rank?.hex || '#FFE600';
    const artDrop = res.unlockedArtifact;
    const artBannerHtml = artDrop?.artifact
      ? `
      <div class="win-artifact-banner" style="border-color:${artDrop.artifact.hex};">
        <div class="win-artifact-banner-icon">${renderArtifactSvg(artDrop.artifact, 42)}</div>
        <div>
          <div class="win-artifact-banner-title">${artDrop.isNew ? 'Artifact Unlocked!' : `Artifact Refined (x${artDrop.count})`}</div>
          <div class="win-artifact-banner-name">${artDrop.artifact.name} (${artDrop.artifact.tier})</div>
          <div class="win-artifact-banner-sub">${getModeById(artDrop.artifact.modeId).name} &bull; +${artDrop.artifact.coinBonusPct}% Coins</div>
        </div>
      </div>
    `
      : '';

    this.openModal(
      'chest-res',
      `
      <h2 class="modal-title">${res.chest.name} Opened!</h2>
      <p class="modal-sub">${
        res.unlockedSkin
          ? `NEW SKIN UNLOCKED &amp; EQUIPPED: ${res.unlockedSkin.skinName} (${res.unlockedSkin.modeName})!`
          : 'Bonus treasure coins and Rank XP collected!'
      }</p>
      ${artBannerHtml}
      <div class="win-coins-box">
        <span class="icon">${ICONS.coin}</span>
        <span>+${res.bonusCoins} Coins</span>
      </div>
      <div style="display:flex;justify-content:center;gap:8px;margin-bottom:16px;">
        <div class="win-xp-pill">+${res.xpGained} Rank XP</div>
        ${res.xpRes?.leveledUp ? `<div class="rank-chip" style="border-color:${rankColor};color:${rankColor};">RANK UP: Lv.${res.xpRes.newLevel}!</div>` : ''}
      </div>
      <div class="modal-stack">
        <button id="btn-chest-back" type="button" class="btn-primary">Awesome!</button>
      </div>
      `
    );

    $('btn-chest-back').addEventListener('click', () => {
      audio.playTap();
      this.openShopModal('chests');
    });
  }

  openArtifactsModal(initialFilter = 'all') {
    const renderVault = (filterModeId) => {
      const summary = storage.getTotalUniqueArtifactsCount();
      const bonuses = storage.getArtifactBonuses();
      const modesToShow =
        filterModeId && filterModeId !== 'all'
          ? GAME_MODES.filter((m) => m.id === filterModeId)
          : GAME_MODES;

      const filterPillsHtml = `
        <button type="button" class="vault-filter-pill${filterModeId === 'all' ? ' active' : ''}" data-vault-filter="all">All Worlds (${summary.count}/${summary.total})</button>
        ${GAME_MODES.map((m) => {
          const info = storage.getUnlockedArtifactsForMode(m.id);
          return `<button type="button" class="vault-filter-pill${filterModeId === m.id ? ' active' : ''}" data-vault-filter="${m.id}">${m.shortName} ${info.unlockedCount}/${info.totalCount}</button>`;
        }).join('')}
      `;

      const worldsHtml = modesToShow
        .map((mode) => {
          const info = storage.getUnlockedArtifactsForMode(mode.id);
          const cards = info.list
            .map((art) => {
              const entry = storage.getArtifactEntry(art.id);
              const owned = Boolean(entry && entry.count > 0);
              const countTag = owned && entry.count > 1 ? ` x${entry.count}` : '';
              return `
                <button
                  type="button"
                  class="artifact-card ${owned ? 'unlocked' : 'locked'}"
                  style="${owned ? `border-color:${art.hex}88;` : ''}"
                  data-art-inspect="${art.id}"
                >
                  <span class="artifact-tier-tag" style="color:${art.hex};">${art.tier}${countTag}</span>
                  ${renderArtifactSvg(art, 38)}
                  <span class="artifact-card-name">${art.name}</span>
                  <span class="artifact-card-buff">+${art.coinBonusPct}% Coin / +${art.xpBonusPct}% XP</span>
                </button>
              `;
            })
            .join('');

          return `
            <div class="vault-world-block">
              <div class="vault-world-head">
                <span style="color:${mode.accent};">${mode.name}</span>
                <span>${info.unlockedCount}/${info.totalCount} Relics</span>
              </div>
              <div class="vault-world-grid">${cards}</div>
            </div>
          `;
        })
        .join('');

      this.openModal(
        'artifacts',
        `
        <button id="btn-vault-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
        <h2 class="modal-title">Artifact Vault</h2>
        <div class="vault-hero-banner">
          <img class="vault-hero-img" src="img/artifacts-emblem.jpg" alt="Artifact Vault" />
          <div style="min-width:0;">
            <div style="font-size:13.5px;font-weight:900;color:#FFFFFF;">${summary.count} / ${summary.total} World Relics Collected</div>
            <div style="font-size:11px;color:#CFE4FF;margin-top:2px;">Win levels or open Mystery Chests to empower your passive bonuses across all 16 games.</div>
            <div class="vault-bonus-pills">
              <span class="vault-bonus-chip">+${bonuses.coinBonusPct}% Win Coins</span>
              <span class="vault-bonus-chip">+${bonuses.xpBonusPct}% Rank XP</span>
            </div>
          </div>
        </div>
        <div class="vault-filter-row">${filterPillsHtml}</div>
        <div class="shop-scroll" style="max-height:46dvh;">${worldsHtml}</div>
        <button id="btn-vault-done" type="button" class="btn-secondary">Close</button>
        `
      );

      $('btn-vault-close').addEventListener('click', () => {
        audio.playTap();
        this.closeModal();
      });
      $('btn-vault-done').addEventListener('click', () => {
        audio.playTap();
        this.closeModal();
      });

      document.querySelectorAll('[data-vault-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          renderVault(btn.getAttribute('data-vault-filter'));
        });
      });

      document.querySelectorAll('[data-art-inspect]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          const artId = btn.getAttribute('data-art-inspect');
          const art = WORLD_ARTIFACTS.find((a) => a.id === artId);
          if (!art) return;
          const owned = storage.isArtifactUnlocked(art.id);
          const worldName = getModeById(art.modeId).name;
          this.showToast(
            owned
              ? `${art.name}: ${art.desc}`
              : `${art.name} — Win levels in ${worldName} to unlock!`
          );
        });
      });
    };

    renderVault(initialFilter);
  }

  openTrophyRoadModal(activeTab = 'road') {
    const renderRoad = (tab) => {
      const totalStars = storage.getAllTotalStars();
      const acc = storage.getAccountProgress();

      const cardsHtml = TROPHY_ROAD_MILESTONES.map((m) => {
        const claimed = !!storage.data.claimedTrophyRoad[m.id];
        const ready = !claimed && totalStars >= m.stars;
        const cls = `trophy-card${ready ? ' ready' : ''}${claimed ? ' claimed' : ''}`;
        return `
          <div class="${cls}">
            <div>
              <div class="quest-title">${m.title} <span style="color:#FFD426;font-size:12px;">(${m.stars} Stars)</span></div>
              <div class="quest-desc">Reward: +${m.coins} Coins &bull; +${m.xp} XP</div>
            </div>
            <button
              type="button"
              class="quest-claim-btn"
              data-claim-trophy="${m.id}"
              ${ready ? '' : 'disabled'}
            >
              <span class="icon">${ICONS.coin}</span>
              <span>${claimed ? 'Claimed' : ready ? `Claim +${m.coins}` : `${totalStars}/${m.stars}`}</span>
            </button>
          </div>
        `;
      }).join('');

      const seasonHtml = SEASON_PASS_TIERS.map((tier) => {
        const claimed = !!storage.data.claimedSeasonTiers[tier.id];
        const ready = !claimed && totalStars >= tier.starsRequired;
        const cls = `trophy-card${ready ? ' ready' : ''}${claimed ? ' claimed' : ''}`;
        const boostTxt = tier.boosterId ? ' + Booster' : '';
        return `
          <div class="${cls}">
            <div>
              <div class="quest-title" style="color:${tier.accent};">${tier.title} <span style="color:#FFD426;font-size:12px;">(${tier.starsRequired} Stars)</span></div>
              <div class="quest-desc">+${tier.coins} Coins &bull; +${tier.xp} XP${boostTxt}</div>
            </div>
            <button
              type="button"
              class="quest-claim-btn"
              data-claim-season="${tier.id}"
              ${ready ? '' : 'disabled'}
            >
              <span class="icon">${ICONS.coin}</span>
              <span>${claimed ? 'Claimed' : ready ? `Claim +${tier.coins}` : `${totalStars}/${tier.starsRequired}`}</span>
            </button>
          </div>
        `;
      }).join('');

      this.openModal(
        'trophy-road',
        `
        <button id="btn-tr-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
        <h2 class="modal-title">${tab === 'season' ? 'Season Pass' : 'Trophy Road'}</h2>
        <p class="modal-sub">Rank: ${acc.rank.title} (Lv.${acc.accountLevel}) &bull; Total Stars: ${totalStars}</p>
        <div class="modal-tabs">
          <button type="button" class="modal-tab-btn${tab === 'road' ? ' active' : ''}" data-tr-tab="road">Trophy Road</button>
          <button type="button" class="modal-tab-btn${tab === 'season' ? ' active' : ''}" data-tr-tab="season">Season Pass (30)</button>
        </div>
        <div class="quest-list">${tab === 'season' ? seasonHtml : cardsHtml}</div>
        <button id="btn-tr-done" type="button" class="btn-secondary">Close</button>
        `
      );

      $('btn-tr-close').addEventListener('click', () => this.closeModal());
      $('btn-tr-done').addEventListener('click', () => this.closeModal());

      document.querySelectorAll('[data-tr-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playTap();
          renderRoad(btn.getAttribute('data-tr-tab'));
        });
      });

      document.querySelectorAll('[data-claim-trophy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mId = btn.getAttribute('data-claim-trophy');
          const res = storage.claimTrophyMilestone(mId);
          if (res) {
            if (res.xpRes?.leveledUp) audio.playLevelUpRank();
            else audio.playJackpot();
            this.confetti.start();
            this.syncCoinsUI();
            this.renderHome();
            this.showCoinCongrats({
              amount: res.milestone.coins,
              title: 'Trophy Milestone!',
              subtitle: `${res.milestone.title} • +${res.milestone.xp} XP`,
              badge: 'TROPHY ROAD',
            });
            renderRoad('road');
          }
        });
      });

      document.querySelectorAll('[data-claim-season]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tId = btn.getAttribute('data-claim-season');
          const res = storage.claimSeasonTier(tId);
          if (res) {
            if (res.xpRes?.leveledUp) audio.playLevelUpRank();
            else audio.playJackpot();
            this.syncCoinsUI();
            this.renderHome();
            this.showCoinCongrats({
              amount: res.tier.coins,
              title: `Season Tier ${res.tier.tier}!`,
              subtitle: `Unlocked +${res.tier.xp} XP bonus!`,
              badge: 'SEASON PASS',
            });
            renderRoad('season');
          }
        });
      });
    };

    renderRoad(activeTab);
  }

  openSettingsModal() {
    const s = storage.data.settings;
    const repoUrl = storage.data.githubRepo || 'https://github.com/hadier555/Appp';
    const gfxQuality = s.graphicsQuality === 'balanced' ? 'balanced' : 'high';
    const renderToggle = (key, label, value) => `
      <button type="button" class="setting-row" data-setting="${key}">
        <span class="setting-label">${label}</span>
        <span class="toggle-switch ${value ? 'on' : ''}"></span>
      </button>
    `;

    this.openModal(
      'settings',
      `
      <button id="btn-set-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Settings</h2>
      <p class="modal-sub">Customize audio, graphics, accessibility, GitHub APK builds, and save backup.</p>
      <div class="shop-scroll">
        <button type="button" class="setting-row" id="btn-open-sound-settings">
          <span class="setting-label" style="display:flex;align-items:center;gap:8px;"><span class="icon" style="color:#31F0FF;">${ICONS.volume}</span><span>Global Sound Settings</span></span>
          <span class="rank-chip" style="border-color:#31F0FF;color:#31F0FF;">OPEN</span>
        </button>
        ${renderToggle('sound', 'Sound Effects', s.sound)}
        ${renderToggle('music', 'Ambient Music', s.music)}
        ${renderToggle('vibration', 'Vibration Haptics', s.vibration)}
        ${renderToggle('colorBlind', 'Color-Blind Symbols', s.colorBlind)}
        ${renderToggle('showFps', 'Show 60 FPS Meter', s.showFps !== false)}
        ${renderToggle('reducedMotion', 'Reduced Motion', !!s.reducedMotion)}
        <button type="button" class="setting-row" id="btn-gfx-quality">
          <span class="setting-label">Graphics Quality</span>
          <span id="lbl-gfx-quality" class="rank-chip" style="border-color:#00F5E9;color:#00F5E9;">${gfxQuality === 'high' ? 'HIGH' : 'BALANCED'}</span>
        </button>
        <div class="github-hub-box">
          <div class="github-hub-header">
            <span class="icon">${ICONS.github}</span>
            <span>GitHub &amp; Save Backup Hub</span>
          </div>
          <div class="github-hub-hint">Tap Direct APK to download the Game Master APK without ZIP. If you download the Actions ZIP, extract the APK before installing.</div>
          <div class="github-input-row">
            <input id="input-github-repo" type="url" class="github-input" value="${repoUrl}" placeholder="https://github.com/user/repo" aria-label="GitHub Repository URL" />
            <button id="btn-save-github" type="button" class="github-mini-btn accent" style="flex:0 0 auto;min-width:74px;">Save</button>
          </div>
          <div class="github-actions-row">
            <button id="btn-open-releases" type="button" class="github-mini-btn accent">
              <span class="icon">${ICONS.download}</span>
              <span>Direct APK</span>
            </button>
            <button id="btn-open-actions" type="button" class="github-mini-btn">
              <span class="icon">${ICONS.external}</span>
              <span>Actions</span>
            </button>
            <button id="btn-copy-save" type="button" class="github-mini-btn">
              <span class="icon">${ICONS.upload}</span>
              <span>Export</span>
            </button>
            <button id="btn-import-save" type="button" class="github-mini-btn">
              <span class="icon">${ICONS.download}</span>
              <span>Import</span>
            </button>
          </div>
        </div>
        <div class="modal-stack" style="margin-top:12px;">
          <button id="btn-privacy" type="button" class="btn-secondary">Privacy Info</button>
          <button id="btn-reset-ask" type="button" class="danger-btn">Reset Progress</button>
        </div>
      </div>
      <div class="version-text">${GAME_NAME} v${APP_VERSION}</div>
      `
    );

    $('btn-set-close').addEventListener('click', () => this.closeModal());
    $('btn-open-sound-settings')?.addEventListener('click', () => {
      audio.playTap();
      this.closeModal();
      this.soundReturnTo = this.currentScreen || 'home';
      this.navigateTo('sound-settings');
    });

    const copyText = async (text, okMsg) => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          this.showToast(okMsg);
          return;
        }
      } catch (_) {
        // Fallback below
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        this.showToast(okMsg);
      } catch (_) {
        this.showToast('Copy not supported on this device');
      }
      document.body.removeChild(ta);
    };

    $('btn-gfx-quality').addEventListener('click', () => {
      audio.playTap();
      const next = storage.data.settings.graphicsQuality === 'balanced' ? 'high' : 'balanced';
      storage.updateSetting('graphicsQuality', next);
      this.applyRuntimePreferences();
      const lbl = $('lbl-gfx-quality');
      if (lbl) lbl.textContent = next === 'high' ? 'HIGH' : 'BALANCED';
      this.showToast(`Graphics: ${next.toUpperCase()}`);
    });

    $('btn-save-github').addEventListener('click', () => {
      audio.playTap();
      const val = $('input-github-repo').value;
      if (storage.setGithubRepo(val)) {
        $('input-github-repo').value = storage.data.githubRepo;
        audio.playCoin();
        this.showToast('GitHub repository saved!');
      } else {
        audio.playInvalid();
        this.showToast('Use valid URL: https://github.com/user/repo');
      }
    });

    $('btn-open-releases').addEventListener('click', () => {
      audio.playTap();
      const currentUrl = storage.data.githubRepo || 'https://github.com/hadier555/Appp';
      window.open(`${currentUrl}/releases/latest`, '_blank', 'noopener,noreferrer');
    });

    $('btn-open-actions').addEventListener('click', () => {
      audio.playTap();
      const currentUrl = storage.data.githubRepo || 'https://github.com/hadier555/Appp';
      window.open(`${currentUrl}/actions`, '_blank', 'noopener,noreferrer');
    });

    $('btn-copy-save').addEventListener('click', () => {
      audio.playTap();
      copyText(storage.exportSaveJson(), 'Save backup JSON copied!');
    });

    $('btn-import-save').addEventListener('click', () => {
      audio.playTap();
      this.openImportSaveModal();
    });

    document.querySelectorAll('[data-setting]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-setting');
        const nextVal = !storage.data.settings[key];
        storage.updateSetting(key, nextVal);
        btn.querySelector('.toggle-switch').classList.toggle('on', nextVal);
        audio.playTap();
        if (key === 'music') audio.syncMusic();
        if (key === 'reducedMotion') this.applyRuntimePreferences();
        if (key === 'colorBlind' && this.gameState) {
          this.gameState.colorBlind = nextVal;
        }
        if (key === 'showFps') {
          const fpsBadge = $('fps-badge');
          if (fpsBadge) {
            fpsBadge.style.display = this.currentScreen === 'game' && nextVal ? 'block' : 'none';
          }
        }
      });
    });

    $('btn-privacy').addEventListener('click', () => {
      audio.playTap();
      this.privacyReturnTo = 'settings';
      this.openPrivacyModal();
    });

    $('btn-reset-ask').addEventListener('click', () => {
      audio.playTap();
      this.openResetConfirmModal();
    });
  }

  openImportSaveModal() {
    this.openModal(
      'import-save',
      `
      <button id="btn-imp-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Restore Save JSON</h2>
      <p class="modal-sub">Paste your exported ${GAME_NAME} JSON backup below to restore coins, skins, weapons, and stars.</p>
      <textarea id="input-import-json" class="save-import-textarea" placeholder='{"coins": ...}' aria-label="Save Backup JSON"></textarea>
      <div class="modal-row">
        <button id="btn-imp-cancel" type="button" class="btn-secondary">Back</button>
        <button id="btn-imp-apply" type="button" class="btn-primary">Restore Save</button>
      </div>
      `
    );

    $('btn-imp-close').addEventListener('click', () => this.openSettingsModal());
    $('btn-imp-cancel').addEventListener('click', () => this.openSettingsModal());
    $('btn-imp-apply').addEventListener('click', () => {
      const raw = $('input-import-json').value;
      const res = storage.importSaveJson(raw);
      if (res.ok) {
        audio.playJackpot();
        this.applyRuntimePreferences();
        this.syncCoinsUI();
        this.syncProfilePill();
        this.refreshActiveHubPage();
        this.closeModal();
        this.showToast('Save backup restored!');
      } else {
        audio.playInvalid();
        this.showToast(res.error || 'Invalid backup JSON');
      }
    });
  }

  openPrivacyModal() {
    const returnToMe = this.privacyReturnTo === 'me';
    this.openModal(
      'privacy',
      `
      <button id="btn-priv-close" type="button" class="modal-close-x" aria-label="Close"><span class="icon">${ICONS.close}</span></button>
      <h2 class="modal-title">Privacy &amp; Offline Data</h2>
      <p class="modal-sub">${GAME_NAME} runs 100% offline with zero personal tracking.</p>
      <div class="tutorial-steps">
        <div class="tutorial-step-item">
          <span class="tutorial-step-num">1</span>
          <span>All coins, levels, unlocked skins, weapon upgrades, and profile settings are stored locally on your device.</span>
        </div>
        <div class="tutorial-step-item">
          <span class="tutorial-step-num">2</span>
          <span>You can export or restore your save backup JSON anytime inside Settings without an account.</span>
        </div>
      </div>
      <div class="modal-stack">
        <button id="btn-priv-back" type="button" class="btn-primary">${returnToMe ? 'Back to Profile' : 'Back to Settings'}</button>
      </div>
      `
    );
    const goBack = () => (returnToMe ? this.closeModal() : this.openSettingsModal());
    $('btn-priv-close').addEventListener('click', goBack);
    $('btn-priv-back').addEventListener('click', goBack);
  }

  openResetConfirmModal() {
    this.openModal(
      'reset-confirm',
      `
      <h2 class="modal-title">Reset Progress?</h2>
      <p class="modal-sub">All unlocked levels, stars, coins, and skins will be cleared.</p>
      <div class="modal-row">
        <button id="btn-reset-cancel" type="button" class="btn-secondary">Cancel</button>
        <button id="btn-reset-yes" type="button" class="danger-btn" style="flex:1;">Reset All</button>
      </div>
      `
    );
    $('btn-reset-cancel').addEventListener('click', () => this.openSettingsModal());
    $('btn-reset-yes').addEventListener('click', () => {
      storage.resetAll();
      audio.syncMusic();
      this.applyRuntimePreferences();
      this.syncProfilePill();
      this.closeModal();
      this.renderHome();
      this.navigateTo('home');
      this.showToast('Progress reset');
    });
  }

  openExitModal() {
    this.openModal(
      'exit',
      `
      <h2 class="modal-title">Exit Game?</h2>
      <p class="modal-sub">Your progress is saved automatically.</p>
      <div class="modal-row">
        <button id="btn-exit-no" type="button" class="btn-secondary">Stay</button>
        <button id="btn-exit-yes" type="button" class="btn-primary">Exit</button>
      </div>
      `
    );
    $('btn-exit-no').addEventListener('click', () => this.closeModal());
    $('btn-exit-yes').addEventListener('click', () => {
      this.closeModal();
      adsBridge.exitApp();
    });
  }

  // -------------------------
  // 60FPS ANIMATION LOOP
  // -------------------------
  loop(nowMs) {
    const rawDt = (nowMs - this.lastTimeMs) / 1000;
    this.lastTimeMs = nowMs;
    const dt = this.paused || this.modalOpen ? 0 : Math.min(0.05, Math.max(0, rawDt));
    this.totalTimeSec += dt;

    try {
      // Animate visible mini previews on Home & Skin Picker at smooth ~20Hz to lock gameplay at 60 FPS
      if ((this.currentScreen === 'skins' || this.currentScreen === 'home') && this.previewCanvases.length > 0) {
        this.previewAccum += dt > 0 ? dt : 0.016;
        if (this.previewAccum >= 0.05) {
          this.previewAccum = 0;
          for (const item of this.previewCanvases) {
            renderMiniPreview(item.canvas, item.modeId, item.skinId, this.totalTimeSec);
          }
        }
      }

      // Update & render active game board
      if (this.currentScreen === 'game' && this.gameState) {
        const st = this.gameState;

        if (st.modeId === 'screw') {
          for (const k of Object.keys(st.screwShakes)) {
            st.screwShakes[k] = Math.max(0, st.screwShakes[k] - dt * 3.8);
            if (st.screwShakes[k] === 0) delete st.screwShakes[k];
          }
          if (st.bufferShake > 0) {
            st.bufferShake = Math.max(0, st.bufferShake - dt * 3.5);
          }
          if (st.boxSlideAnims) {
            for (let b = 0; b < st.boxSlideAnims.length; b++) {
              if (st.boxSlideAnims[b] > 0) {
                st.boxSlideAnims[b] = Math.max(0, st.boxSlideAnims[b] - dt * 4.2);
              }
            }
          }
          for (let i = st.fallingPlates.length - 1; i >= 0; i--) {
            const fp = st.fallingPlates[i];
            fp.vy += 960 * dt;
            fp.x += fp.vx * dt;
            fp.y += fp.vy * dt;
            fp.angle += fp.vRot * dt;
            if (fp.y > this.renderer.height + 120) {
              st.fallingPlates.splice(i, 1);
            }
          }
          for (let i = st.activeScrewAnims.length - 1; i >= 0; i--) {
            const a = st.activeScrewAnims[i];
            a.progress += dt / a.duration;
            if (a.progress >= 1) {
              st.activeScrewAnims.splice(i, 1);
              this.finishScrewAnimation(a);
            }
          }
          if (st.visualScrewAnims) {
            for (let i = st.visualScrewAnims.length - 1; i >= 0; i--) {
              const va = st.visualScrewAnims[i];
              va.progress += dt / va.duration;
              if (va.progress >= 1) {
                st.visualScrewAnims.splice(i, 1);
              }
            }
          }
        } else if (st.modeId === 'candy') {
          if (st.swapAnim) {
            st.swapAnim.progress += dt / st.swapAnim.duration;
            if (st.swapAnim.progress >= 1) {
              const doneSwap = st.swapAnim;
              st.swapAnim = null;
              this.finishCandySwap(doneSwap);
            }
          } else if (st.fallAnim) {
            st.fallAnim.progress += dt / st.fallAnim.duration;
            if (st.fallAnim.progress >= 1) {
              st.fallAnim = null;
              this.finishCandyFall();
            }
          }
        } else if (st.modeId === 'blocks') {
          for (let r = 0; r < BLOCK_GRID; r++) {
            for (let c = 0; c < BLOCK_GRID; c++) {
              const cell = st.board[r][c];
              if (cell && cell.popScale && cell.popScale > 1) {
                cell.popScale = Math.max(1, cell.popScale - dt * 2.8);
              }
            }
          }
        } else if (st.modeId === 'flow') {
          // Flow animations are driven by timeSec inside renderFlowMode
        } else if (st.modeId === 'cube2048') {
          if (st.slideAnim) {
            st.slideAnim.progress += dt / st.slideAnim.duration;
            if (st.slideAnim.progress >= 1) {
              const done = st.slideAnim;
              st.slideAnim = null;
              this.finish2048SlideAnim(done);
            }
          } else {
            for (let r = 0; r < GRID_2048; r++) {
              for (let c = 0; c < GRID_2048; c++) {
                const cell = st.board[r][c];
                if (!cell) continue;
                if (cell.spawnScale < 1) {
                  cell.spawnScale = Math.min(1, cell.spawnScale + dt * 6.5);
                }
                if (cell.popScale > 1) {
                  cell.popScale = Math.max(1, cell.popScale - dt * 2.8);
                }
              }
            }
          }
        } else if (st.modeId === 'statewar') {
          this.updateStateWarSimulation(dt);
        } else if (st.modeId === 'agario') {
          this.updateAgarioSimulation(dt);
        } else if (st.modeId === 'gunblaster') {
          this.updateGunSimulation(dt);
        } else if (st.modeId === 'arrows') {
          if (!st.lost && !this.modalOpen && !this.paused) {
            const ev = stepArrowAnimations(st, dt);
            if (st.config?.isTimed && !st.won && !st.lost) {
              st.hudSyncAccum = (st.hudSyncAccum || 0) + dt;
              if (st.hudSyncAccum >= 0.25) {
                st.hudSyncAccum = 0;
                this.updateArcadeHud();
              }
            }
            if (ev.timedOut && !st.loseModalShown && !st.winModalShown) {
              this.updateArcadeHud();
              this.openArrowLoseModal();
            } else if (ev.wonNow && !st.winModalShown) {
              this.updateArcadeHud();
              this.handleLevelWin();
            }
          }
        } else if (st.modeId === 'ludo') {
          if (!st.won && !this.modalOpen && !this.paused) {
            const ldt = this.ludoFastBots ? dt * 2 : dt;
            if (st.ludoShake > 0) {
              st.ludoShake = Math.max(0, st.ludoShake - dt * 3.8);
            }
            if (st.diceRollAnim) {
              st.diceRollAnim.progress += ldt / st.diceRollAnim.duration;
              st.diceRollAnim.tickAccum += ldt;
              if (st.diceRollAnim.tickAccum >= 0.065) {
                st.diceRollAnim.tickAccum = 0;
                st.diceRollAnim.displayVal = 1 + Math.floor(Math.random() * 6);
              }
              if (st.diceRollAnim.progress >= 1) {
                const tv = st.diceRollAnim.targetVal;
                st.diceRollAnim = null;
                this.finishLudoDiceRoll(tv);
              }
            } else if (st.moveAnim) {
              st.moveAnim.progress += ldt / st.moveAnim.duration;
              const totalSegs = Math.max(1, st.moveAnim.steps.length - 1);
              const curHop = Math.min(totalSegs - 1, Math.floor(st.moveAnim.progress * totalSegs));
              if (curHop > st.moveAnim.lastHopStep && st.moveAnim.progress < 1) {
                st.moveAnim.lastHopStep = curHop;
                audio.playLudoHop(curHop);
              }
              if (st.moveAnim.progress >= 1) {
                const finishedMove = st.moveAnim;
                st.moveAnim = null;
                this.finishLudoTokenMove(finishedMove);
              }
            } else if (st.phase === 'no_move_wait') {
              st.botThinkTimer -= ldt;
              if (st.botThinkTimer <= 0) {
                this.advanceLudoTurn();
              }
            } else if (st.phase === 'auto_move' && st.autoMovePending) {
              st.botThinkTimer -= ldt;
              if (st.botThinkTimer <= 0) {
                const mv = st.autoMovePending;
                st.autoMovePending = null;
                this.startLudoTokenMove(mv);
              }
            } else if (st.phase === 'bot_choose') {
              st.botThinkTimer -= ldt;
              if (st.botThinkTimer <= 0) {
                const ap = st.players[st.currentPlayerIdx];
                const best = chooseBestBotMove(st.players, ap, st.diceValue);
                if (best) {
                  this.startLudoTokenMove(best);
                } else {
                  this.advanceLudoTurn();
                }
              }
            } else if (st.phase === 'wait_roll') {
              const ap = st.players[st.currentPlayerIdx];
              if (ap && ap.type === 'bot') {
                st.botThinkTimer -= ldt;
                if (st.botThinkTimer <= 0) {
                  this.rollLudoDice(false);
                }
              }
            }
          }
        } else if (st.modeId === 'barahtani' || st.modeId === 'teentani') {
          if (!this.modalOpen && !this.paused && st.tani?.outcome === 'ongoing') {
            st.elapsedSec = (st.elapsedSec || 0) + dt;
            const secNow = Math.floor(st.elapsedSec);
            if (secNow !== st.lastTimerShown) {
              st.lastTimerShown = secNow;
              this.syncTaniHeaderLabel();
            }
            if (st.moveAnim) {
              st.moveAnim.progress += dt / Math.max(0.1, st.moveAnim.duration);
              if (st.moveAnim.progress >= 1) {
                st.moveAnim = null;
                this.finishTaniMoveAnim();
              }
            } else if (st.aiThinking && !st.twoPlayer && st.tani.currentPlayer === 2) {
              st.aiThinkTimer -= dt;
              if (st.aiThinkTimer <= 0) {
                st.aiThinking = false;
                const mv = st.modeId === 'barahtani'
                  ? chooseBarahBotMove(st.tani, st.difficulty || 'medium')
                  : chooseTeenBotMove(st.tani, st.difficulty || 'medium');
                if (mv) {
                  this.commitTaniMove(mv);
                } else {
                  this.refreshTaniHighlights();
                }
              }
            }
          }
        } else {
          if (st.selectedTube !== -1 && st.selectAnim < 1) {
            st.selectAnim = Math.min(1, st.selectAnim + dt * 9.5);
          }

          // Update tube shakes & ball landing bounces
          for (const k of Object.keys(st.shakes)) {
            st.shakes[k] = Math.max(0, st.shakes[k] - dt * 3.5);
            if (st.shakes[k] === 0) delete st.shakes[k];
          }
          for (const k of Object.keys(st.bounces)) {
            st.bounces[k] = Math.max(0, st.bounces[k] - dt * 5.5);
            if (st.bounces[k] === 0) delete st.bounces[k];
          }

          // Update mystery reveal flips
          for (const k of Object.keys(st.flips)) {
            st.flips[k] = Math.min(1, st.flips[k] + dt * 3.8);
            if (st.flips[k] >= 1) delete st.flips[k];
          }

          // Update Time Rush timer
          if (st.modeId === 'timerush' && !st.won && !st.lost && !this.modalOpen && !this.paused) {
            st.timeLeft = Math.max(0, st.timeLeft - dt);
            this.updateTimerBar();
            if (st.timeLeft <= 0) {
              this.openTimesUpModal();
            }
          }

          // Advance active move animation
          if (st.activeAnim) {
            st.activeAnim.progress += dt / st.activeAnim.duration;
            if (st.activeAnim.progress >= 1) {
              const finished = st.activeAnim;
              st.activeAnim = null;
              this.finishMoveAnimation(finished);
            }
          }
        }

        this.renderer.render(st, dt, this.totalTimeSec);

        if (!this.paused && storage.data.settings.showFps !== false) {
          this.fpsFrames += 1;
          this.fpsAccum += Math.max(0, rawDt);
          if (this.fpsAccum >= 0.45) {
            const fps = Math.min(60, Math.max(1, Math.round(this.fpsFrames / this.fpsAccum)));
            const fpsBadge = $('fps-badge');
            if (fpsBadge) fpsBadge.textContent = `${fps} FPS`;
            this.fpsFrames = 0;
            this.fpsAccum = 0;
          }
        }
      }

      // Update confetti
      this.confetti.updateAndDraw(dt);
    } catch (err) {
      console.error('Frame loop guard caught error:', err);
    }

    requestAnimationFrame((ts) => this.loop(ts));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new ColorSortManiaApp();
});
