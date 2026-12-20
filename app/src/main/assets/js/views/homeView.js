// Home Dashboard View Module for Game Master

import { GAME_MODES, getMaxLevelForMode, getModeById } from '../../config.js';
import { getImmediateCoverUrl, hydrateCoverImages } from '../artwork.js';
import { getGameMeta } from '../gameManager.js';
import { ICONS } from '../icons.js';
import { escapeHtml, renderCoverImgTag } from '../shared/ui.js';

function renderShelfCard(mode, badgeText = '', badgeClass = '') {
  const meta = getGameMeta(mode.id);
  const badgeHtml = badgeText
    ? `<span class="gm-tag-float ${badgeClass}">${escapeHtml(badgeText)}</span>`
    : '';
  return `
    <button type="button" class="gm-shelf-card" data-open-details="${escapeHtml(mode.id)}">
      <div class="gm-shelf-thumb-wrap">
        ${renderCoverImgTag(mode, 'gm-cover-img', getImmediateCoverUrl(mode.id))}
        ${badgeHtml}
      </div>
      <div class="gm-shelf-body">
        <div class="gm-card-title">${escapeHtml(mode.name)}</div>
        <div class="gm-card-sub">${escapeHtml(meta.genre)} &bull; ${escapeHtml(meta.rating)}</div>
      </div>
    </button>
  `;
}

export function renderHomeDashboard(container, ctx) {
  if (!container) return;
  const { storage, actions } = ctx;
  const prof = storage.getPlayerProfile();
  const acc = prof.progress;
  const lastModeId = storage.data.lastMode || GAME_MODES[0].id;
  const lastMode = getModeById(lastModeId);
  const lastLevel = storage.data.currentLevel[lastMode.id] || 1;
  const lastMax = getMaxLevelForMode(lastMode.id);

  const dailyModeId = storage.getDailyChallengeModeId();
  const dailyMode = getModeById(dailyModeId);
  const dailyDone = storage.isDailyChallengeCompleted(dailyModeId);

  const popularModes = GAME_MODES.filter((m) => getGameMeta(m.id).popular);
  const newModes = GAME_MODES.filter((m) => getGameMeta(m.id).isNew)
    .sort((a, b) => getGameMeta(b.id).addedOrder - getGameMeta(a.id).addedOrder);
  const recentIds = storage.getRecentlyPlayed().map((r) => r.modeId);
  const recentModes = recentIds.map((id) => getModeById(id));
  const favIds = storage.getFavorites();
  const favModes = favIds.map((id) => getModeById(id));

  const claimableCount =
    (storage.canClaimDaily() ? 1 : 0) +
    (storage.canFreeSpin() ? 1 : 0) +
    storage.getClaimableQuestCount() +
    storage.getClaimableTrophyCount() +
    (storage.canClaimFreeCoinDrop() ? 1 : 0);

  container.innerHTML = `
    <div class="gm-welcome-bar">
      <div style="min-width:0;">
        <div class="gm-welcome-name">Welcome back, ${escapeHtml(prof.name)}</div>
        <div class="gm-welcome-sub">${escapeHtml(acc.rank.title)} Lv.${acc.accountLevel} &bull; ${GAME_MODES.length} Games Ready</div>
      </div>
      <button type="button" class="gm-coin-chip" id="gm-home-coins-btn" aria-label="Coins and Rewards">
        <span class="icon">${ICONS.coin}</span>
        <span>${storage.data.coins}</span>
      </button>
    </div>

    <div class="gm-home-hero">
      <img class="gm-home-hero-img" src="img/home-hero.jpg" alt="Game Master Arena" />
      <div class="gm-home-hero-scrim" aria-hidden="true"></div>
      <div class="gm-home-hero-content">
        <span class="gm-badge-pill">FEATURED &bull; ACTION</span>
        <h2 class="gm-hero-heading">Gun Monsters</h2>
        <div class="gm-hero-desc">Upgrade 17 cyber weapons and crush massive bosses across neon corridors.</div>
        <div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap;">
          <button type="button" class="gm-primary-btn" id="gm-hero-play-btn">
            <span class="icon">${ICONS.play}</span><span>Play Now</span>
          </button>
          <button type="button" class="gm-secondary-btn" id="gm-hero-details-btn">Details</button>
        </div>
      </div>
    </div>

    <div class="gm-section-head">
      <span class="gm-section-title">Continue Playing</span>
      <button type="button" class="gm-section-link" data-nav-jump="games">View All <span class="icon" style="width:14px;height:14px;">${ICONS.chevronRight}</span></button>
    </div>
    <div class="gm-continue-card">
      ${renderCoverImgTag(lastMode, 'gm-continue-thumb', getImmediateCoverUrl(lastMode.id))}
      <div class="gm-continue-meta">
        <div class="gm-continue-title">${escapeHtml(lastMode.name)}</div>
        <div class="gm-continue-sub">Level ${lastLevel}/${lastMax} &bull; ${escapeHtml(getGameMeta(lastMode.id).genre)}</div>
      </div>
      <button type="button" class="gm-primary-btn" id="gm-continue-play-btn" style="padding:0 14px;">
        <span class="icon">${ICONS.play}</span><span>Resume</span>
      </button>
    </div>

    <div class="gm-quick-row">
      <button type="button" class="gm-quick-tile gold" id="gm-quick-rewards">
        ${claimableCount > 0 ? '<span class="gm-quick-dot"></span>' : ''}
        <span class="icon">${ICONS.gift}</span>
        <span>Rewards</span>
      </button>
      <button type="button" class="gm-quick-tile" id="gm-quick-shop">
        <span class="icon">${ICONS.shop}</span>
        <span>Shop</span>
      </button>
      <button type="button" class="gm-quick-tile purple" id="gm-quick-relics">
        <span class="icon">${ICONS.relic}</span>
        <span>Relics</span>
      </button>
      <button type="button" class="gm-quick-tile" id="gm-quick-ranks">
        <span class="icon">${ICONS.leaderboard}</span>
        <span>Ranks</span>
      </button>
    </div>

    <div class="gm-section-head">
      <span class="gm-section-title">Daily Gaming Challenge</span>
      <span class="gm-badge-pill gold">${dailyDone ? 'COMPLETED' : '+160 COINS'}</span>
    </div>
    <div class="gm-challenge-card">
      <div class="gm-challenge-icon">
        <span class="icon" style="width:22px;height:22px;">${ICONS.trophy}</span>
      </div>
      <div style="flex:1;min-width:0;">
        <div class="gm-card-title">${escapeHtml(dailyMode.name)}</div>
        <div class="gm-card-sub">${dailyDone ? 'Today challenge cleared! Return tomorrow.' : 'Win today challenge for +160 Coins & +90 XP.'}</div>
      </div>
      <button type="button" class="gm-primary-btn" id="gm-daily-challenge-btn" style="padding:0 13px;">
        <span>${dailyDone ? 'Replay' : 'Play'}</span>
      </button>
    </div>

    <div class="gm-section-head">
      <span class="gm-section-title">Popular Games</span>
      <button type="button" class="gm-section-link" data-filter-jump="Popular Games">More <span class="icon" style="width:14px;height:14px;">${ICONS.chevronRight}</span></button>
    </div>
    <div class="gm-shelf">
      ${popularModes.map((m) => renderShelfCard(m, 'HOT', 'hot')).join('')}
    </div>

    ${recentModes.length > 0 ? `
      <div class="gm-section-head">
        <span class="gm-section-title">Recently Played</span>
      </div>
      <div class="gm-shelf">
        ${recentModes.map((m) => renderShelfCard(m, 'RECENT', '')).join('')}
      </div>
    ` : ''}

    <div class="gm-section-head">
      <span class="gm-section-title">New Games</span>
      <button type="button" class="gm-section-link" data-filter-jump="Recently Added">More <span class="icon" style="width:14px;height:14px;">${ICONS.chevronRight}</span></button>
    </div>
    <div class="gm-shelf">
      ${newModes.map((m) => renderShelfCard(m, 'NEW', 'new')).join('')}
    </div>

    <div class="gm-section-head">
      <span class="gm-section-title">Favorite Games</span>
      <button type="button" class="gm-section-link" data-nav-jump="games">Manage</button>
    </div>
    ${favModes.length > 0 ? `
      <div class="gm-shelf">
        ${favModes.map((m) => renderShelfCard(m, 'FAV', 'hot')).join('')}
      </div>
    ` : `
      <div class="gm-empty-card">Tap the heart icon on any game in the Library to pin your favorites here.</div>
    `}

    <div style="margin-top:18px;">
      <button type="button" class="gm-primary-btn" style="width:100%;" data-nav-jump="games">
        <span class="icon">${ICONS.gamepad}</span>
        <span>View All ${GAME_MODES.length} Games</span>
      </button>
    </div>
  `;

  hydrateCoverImages(container);

  container.querySelector('#gm-home-coins-btn')?.addEventListener('click', () => actions.openShop('offers'));
  container.querySelector('#gm-hero-play-btn')?.addEventListener('click', () => actions.playGame('gunblaster'));
  container.querySelector('#gm-hero-details-btn')?.addEventListener('click', () => actions.openDetails('gunblaster'));
  container.querySelector('#gm-continue-play-btn')?.addEventListener('click', () => actions.playGame(lastMode.id, lastLevel));
  container.querySelector('#gm-daily-challenge-btn')?.addEventListener('click', () => actions.playDailyChallenge(dailyMode.id));

  container.querySelector('#gm-quick-rewards')?.addEventListener('click', () => actions.openScreen('rewards'));
  container.querySelector('#gm-quick-shop')?.addEventListener('click', () => actions.openShop('upgrades'));
  container.querySelector('#gm-quick-relics')?.addEventListener('click', () => actions.openArtifacts());
  container.querySelector('#gm-quick-ranks')?.addEventListener('click', () => actions.openScreen('leaderboard'));

  container.querySelectorAll('[data-open-details]').forEach((el) => {
    el.addEventListener('click', () => actions.openDetails(el.getAttribute('data-open-details')));
  });
  container.querySelectorAll('[data-nav-jump]').forEach((el) => {
    el.addEventListener('click', () => actions.openScreen(el.getAttribute('data-nav-jump')));
  });
  container.querySelectorAll('[data-filter-jump]').forEach((el) => {
    el.addEventListener('click', () => actions.openGamesCategory(el.getAttribute('data-filter-jump')));
  });
}
