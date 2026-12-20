// Home Dashboard View Module — Original Glowing Cube Master Design (Blue Theme)

import { GAME_MODES, getMaxLevelForMode, getModeById } from '../../config.js';
import { ICONS } from '../icons.js';
import { escapeHtml } from '../shared/ui.js';

const FEATURED_ORDER = [
  'blocks',
  'flow',
  'ludo',
  'cube2048',
  'statewar',
  'agario',
  'gunblaster',
  'arrows',
  'candy',
  'screw',
  'classic',
  'water',
  'mystery',
  'timerush',
];

const NEW_BADGE_IDS = new Set([
  'blocks',
  'flow',
  'ludo',
  'cube2048',
  'statewar',
  'agario',
  'gunblaster',
  'arrows',
]);

const HOT_BADGE_IDS = new Set(['candy', 'screw', 'timerush']);

function getOrderedModes() {
  const byId = new Map(GAME_MODES.map((m) => [m.id, m]));
  const ordered = [];
  for (const id of FEATURED_ORDER) {
    const mode = byId.get(id);
    if (mode) {
      ordered.push(mode);
      byId.delete(id);
    }
  }
  for (const rest of byId.values()) ordered.push(rest);
  return ordered;
}

function getCardBadgeHtml(modeId) {
  if (NEW_BADGE_IDS.has(modeId)) {
    return '<span class="badge-new-game">NEW GAME</span>';
  }
  if (HOT_BADGE_IDS.has(modeId)) {
    return '<span class="badge-hot-game">HOT</span>';
  }
  return '<span class="badge-best-game">TOP</span>';
}

function renderArcadeCard(mode, storage) {
  const maxLvl = getMaxLevelForMode(mode.id);
  const curLvl = Math.min(maxLvl, Math.max(1, storage.data.currentLevel[mode.id] || 1));
  const unlockedLvl = Math.min(maxLvl, Math.max(1, storage.data.unlockedLevel[mode.id] || 1));
  const stars = storage.getTotalStars(mode.id);
  const skinId = storage.data.selectedSkin?.[mode.id] || mode.skins?.[0]?.id || '';
  const art = storage.getUnlockedArtifactsForMode(mode.id);
  const isFullRelics = art.totalCount > 0 && art.unlockedCount >= art.totalCount;
  const accent = mode.accent || '#00E5FF';
  const progressPct = Math.max(2, Math.min(100, Math.round((unlockedLvl / Math.max(1, maxLvl)) * 100)));

  let dotsHtml = '';
  for (let i = 0; i < art.totalCount; i++) {
    const owned = i < art.unlockedCount;
    const dotHex = art.list?.[i]?.hex || accent;
    dotsHtml += `<span class="card-relic-dot${owned ? ' owned' : ''}"${owned ? ` style="background:${escapeHtml(dotHex)};color:${escapeHtml(dotHex)};"` : ''}></span>`;
  }

  return `
    <button
      type="button"
      class="featured-card cm-arcade-card"
      data-open-mode="${escapeHtml(mode.id)}"
      style="--card-accent:${escapeHtml(accent)};"
    >
      <div class="featured-card-top">
        <div class="featured-badges">${getCardBadgeHtml(mode.id)}</div>
        <span class="card-relic-pill${isFullRelics ? ' full' : ''}">
          <span class="card-relic-dots">${dotsHtml}</span>
          <span>${art.unlockedCount}/${art.totalCount}</span>
        </span>
      </div>
      <div class="featured-preview-wrap cm-preview-frame">
        <canvas
          class="mode-preview-canvas"
          data-preview-mode="${escapeHtml(mode.id)}"
          data-preview-skin="${escapeHtml(skinId)}"
        ></canvas>
      </div>
      <div class="featured-info">
        <div class="mode-card-name">${escapeHtml(mode.name)}</div>
        <div class="mode-card-meta">
          <span>Lv ${curLvl}/${maxLvl}</span>
          <span class="meta-stars"><span class="icon">${ICONS.star}</span>${stars}</span>
          <span class="card-play-badge">PLAY</span>
        </div>
        <div class="mode-progress-track">
          <div class="mode-progress-fill" style="width:${progressPct}%;background:linear-gradient(90deg,${escapeHtml(accent)},#FFFFFF);"></div>
        </div>
      </div>
    </button>
  `;
}

export function renderHomeDashboard(container, ctx) {
  if (!container) return;
  const { storage, actions } = ctx;
  const prof = storage.getPlayerProfile();
  const acc = prof.progress;
  const totalStars = storage.getAllTotalStars();
  const artSummary = storage.getTotalUniqueArtifactsCount();

  const lastModeId = storage.data.lastMode || 'statewar';
  const lastMode = getModeById(lastModeId) || GAME_MODES[0];
  const lastMax = getMaxLevelForMode(lastMode.id);
  const lastLevel = Math.min(lastMax, Math.max(1, storage.data.currentLevel[lastMode.id] || 1));

  const canDaily = storage.canClaimDaily();
  const canSpin = storage.canFreeSpin();
  const claimableQuests = storage.getClaimableQuestCount();
  const claimableTrophies = storage.getClaimableTrophyCount();

  const orderedModes = getOrderedModes();

  container.innerHTML = `
    <div class="home-hero-card cm-hero-card">
      <img class="home-hero-art" src="img/home-hero.jpg" alt="Cube Master" />
      <div class="home-hero-scrim" aria-hidden="true"></div>
      <div class="home-hero-content">
        <div class="home-logo-badge">
          <img class="home-logo-img" src="img/game-logo.jpg" alt="Cube Master logo" />
        </div>
        <div class="home-hero-text">
          <div class="home-brand-pill">${artSummary.total} WORLD RELICS &bull; ${GAME_MODES.length} HYPER WORLDS</div>
          <h2 class="home-logo-title">Cube Master</h2>
          <div class="home-stats-row">
            <span class="hero-stat-chip rank"><span class="icon">${ICONS.crown}</span><span>Lv.${acc.accountLevel} ${escapeHtml(acc.rank.title)}</span></span>
            <span class="hero-stat-chip star"><span class="icon">${ICONS.star}</span><span>${totalStars}</span></span>
            <span class="hero-stat-chip relic"><span class="icon">${ICONS.relic}</span><span>${artSummary.count}/${artSummary.total}</span></span>
          </div>
          <div class="tarakki-wrap">
            <div class="tarakki-label-row">
              <span>RANK XP &bull; ${escapeHtml(acc.rank.title.toUpperCase())}</span>
              <span>${acc.xp} / ${acc.needed} XP</span>
            </div>
            <div class="tarakki-track">
              <div class="tarakki-fill" style="width:${acc.pct}%;"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <button type="button" class="home-play-btn cm-play-btn" id="cm-hero-play-btn">
      <span class="home-play-pill-icon"><span class="icon">${ICONS.play}</span></span>
      <span class="cm-play-label">PLAY &bull; ${escapeHtml(lastMode.name.toUpperCase())} LV.${lastLevel}</span>
    </button>

    <div class="cm-quick-grid">
      <button type="button" class="cm-quick-tile shop" id="cm-quick-shop">
        <span class="icon">${ICONS.shop}</span>
        <span>Shop</span>
      </button>
      <button type="button" class="cm-quick-tile relics" id="cm-quick-relics">
        <span class="cm-tile-pill cyan">${artSummary.count}/${artSummary.total}</span>
        <span class="icon">${ICONS.relic}</span>
        <span>Relics</span>
      </button>
      <button type="button" class="cm-quick-tile road" id="cm-quick-road">
        ${claimableTrophies > 0 ? `<span class="cm-tile-pill gold">${claimableTrophies}</span>` : ''}
        <span class="icon">${ICONS.trophyRoad}</span>
        <span>Road</span>
      </button>
      <button type="button" class="cm-quick-tile streak" id="cm-quick-streak">
        ${canDaily ? '<span class="cm-tile-dot"></span>' : ''}
        <span class="icon">${ICONS.flame}</span>
        <span>Streak</span>
      </button>
      <button type="button" class="cm-quick-tile spin" id="cm-quick-spin">
        ${canSpin ? '<span class="cm-tile-dot"></span>' : ''}
        <span class="icon">${ICONS.wheel}</span>
        <span>Spin</span>
      </button>
      <button type="button" class="cm-quick-tile quests" id="cm-quick-quests">
        ${claimableQuests > 0 ? `<span class="cm-tile-pill gold">${claimableQuests}</span>` : ''}
        <span class="icon">${ICONS.crown}</span>
        <span>Quests</span>
      </button>
    </div>

    <div class="home-section-label cm-section-label">FEATURED ARCADE WORLDS</div>

    <div class="featured-row cm-arcade-grid">
      ${orderedModes.map((m) => renderArcadeCard(m, storage)).join('')}
    </div>
  `;

  // Register live mini-preview canvases so main.js draws frame 0 and animates smoothly
  const previewItems = [];
  container.querySelectorAll('.mode-preview-canvas').forEach((canvas) => {
    const modeId = canvas.getAttribute('data-preview-mode');
    const skinId = canvas.getAttribute('data-preview-skin') || '';
    if (modeId) previewItems.push({ canvas, modeId, skinId });
  });
  if (typeof actions.registerPreviewCanvases === 'function') {
    actions.registerPreviewCanvases(previewItems);
  }

  container.querySelector('#cm-hero-play-btn')?.addEventListener('click', () => {
    actions.playGame(lastMode.id, lastLevel);
  });
  container.querySelector('#cm-quick-shop')?.addEventListener('click', () => actions.openShop('upgrades'));
  container.querySelector('#cm-quick-relics')?.addEventListener('click', () => actions.openArtifacts());
  container.querySelector('#cm-quick-road')?.addEventListener('click', () => actions.openRoad());
  container.querySelector('#cm-quick-streak')?.addEventListener('click', () => actions.openDaily());
  container.querySelector('#cm-quick-spin')?.addEventListener('click', () => actions.openSpin());
  container.querySelector('#cm-quick-quests')?.addEventListener('click', () => actions.openQuests());

  container.querySelectorAll('[data-open-mode]').forEach((el) => {
    el.addEventListener('click', () => {
      const modeId = el.getAttribute('data-open-mode');
      if (modeId) actions.openLevels(modeId);
    });
  });
}
