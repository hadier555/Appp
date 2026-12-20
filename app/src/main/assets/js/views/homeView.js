// Home Dashboard View Module — Bright Electric-Blue Game Master Redesign

import { GAME_MODES, getMaxLevelForMode, getModeById } from '../../config.js';
import { getImmediateCoverUrl, hydrateCoverImages } from '../artwork.js';
import { adsBridge } from '../bridge.js';
import { getGameMeta } from '../gameManager.js';
import { ICONS } from '../icons.js';
import { escapeHtml, renderCoverImgTag } from '../shared/ui.js';

let heroSlideTimer = null;
let heroSlideIndex = 0;

function stopHeroSlider() {
  if (heroSlideTimer) {
    window.clearInterval(heroSlideTimer);
    heroSlideTimer = null;
  }
}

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
  stopHeroSlider();

  const { storage, actions } = ctx;
  const prof = storage.getPlayerProfile();
  const acc = prof.progress;
  const lastModeId = storage.data.lastMode || 'agario';
  const lastMode = getModeById(lastModeId) || GAME_MODES[0];
  const lastLevel = storage.data.currentLevel[lastMode.id] || 1;
  const lastMax = getMaxLevelForMode(lastMode.id);
  const lastProgressPct = Math.max(4, Math.min(100, Math.round((lastLevel / Math.max(1, lastMax)) * 100)));

  const dailyModeId = storage.getDailyChallengeModeId();
  const dailyMode = getModeById(dailyModeId);
  const dailyDone = storage.isDailyChallengeCompleted(dailyModeId);

  const featuredModes = ['gunblaster', 'agario', 'statewar', 'ludo', 'blocks']
    .map((id) => getModeById(id))
    .filter(Boolean);
  if (heroSlideIndex >= featuredModes.length) heroSlideIndex = 0;

  const popularModes = GAME_MODES.filter((m) => getGameMeta(m.id).popular);
  const newModes = GAME_MODES.filter((m) => getGameMeta(m.id).isNew)
    .sort((a, b) => getGameMeta(b.id).addedOrder - getGameMeta(a.id).addedOrder);

  const homeAdCount = adsBridge.getDailyAdCount('home_watch_50');
  const homeAdLeft = Math.max(0, 8 - homeAdCount);
  const homeAdCd = adsBridge.getCooldownLeftSec('home_watch_50', 20);
  const homeAdDisabled = homeAdLeft <= 0 || homeAdCd > 0;

  const claimableCount =
    (storage.canClaimDaily() ? 1 : 0) +
    (storage.canFreeSpin() ? 1 : 0) +
    storage.getClaimableQuestCount() +
    storage.getClaimableTrophyCount() +
    (storage.canClaimFreeCoinDrop() ? 1 : 0);

  const handleTag = `@${(prof.name || 'champion').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'player'}`;

  container.innerHTML = `
    <div class="gm-top-ad-spacer" aria-hidden="true"></div>

    <div class="gm-reward-promo-strip">
      <div class="gm-promo-icon-box">
        <span class="icon">${ICONS.gift}</span>
      </div>
      <div style="flex:1;min-width:0;">
        <div class="gm-promo-title">Watch Ad &amp; Get <span>+50 Coins</span></div>
        <div class="gm-promo-sub">${homeAdLeft > 0 ? `${homeAdLeft}/8 bonus ads left today${homeAdCd > 0 ? ` • Wait ${homeAdCd}s` : ''}` : 'Daily limit reached! Back tomorrow.'}</div>
      </div>
      <button type="button" class="gm-gold-btn" id="gm-home-watch-ad-btn" ${homeAdDisabled ? 'disabled' : ''}>
        <span>${homeAdCd > 0 ? `${homeAdCd}s` : homeAdLeft > 0 ? 'Watch Now' : 'Done'}</span>
        ${homeAdLeft > 0 && homeAdCd <= 0 ? `<span class="icon">${ICONS.play}</span>` : ''}
      </button>
    </div>

    <div class="gm-player-card">
      <div class="gm-player-top">
        <button type="button" class="gm-player-avatar-ring" id="gm-home-avatar-btn" aria-label="Edit Profile">
          <img src="img/default-avatar.jpg" alt="${escapeHtml(prof.name)}" />
        </button>
        <div style="flex:1;min-width:0;">
          <div class="gm-player-name">${escapeHtml(prof.name)}</div>
          <div class="gm-player-handle">${escapeHtml(handleTag)}</div>
          <div class="gm-rank-chip"><span class="icon">${ICONS.crown}</span><span>Lv.${acc.accountLevel} &bull; ${escapeHtml(acc.rank.title)}</span></div>
        </div>
        <button type="button" class="gm-coin-chip bright" id="gm-home-coins-btn" aria-label="Coins and Rewards">
          <span class="icon">${ICONS.coin}</span>
          <span id="gm-home-coins-val">${storage.data.coins}</span>
        </button>
      </div>
      <div class="gm-xp-row">
        <div class="gm-xp-track">
          <div class="gm-xp-fill" style="width:${Math.max(4, Math.min(100, acc.pct))}%;"></div>
        </div>
        <div class="gm-xp-caption">${acc.xp} / ${acc.needed} XP</div>
      </div>
    </div>

    <div class="gm-hero-slider" id="gm-hero-slider">
      <div class="gm-hero-slides" id="gm-hero-slides">
        ${featuredModes.map((mode, idx) => {
          const meta = getGameMeta(mode.id);
          return `
            <div class="gm-home-hero${idx === heroSlideIndex ? ' active' : ''}" data-slide-idx="${idx}">
              <img class="gm-home-hero-img" src="${idx === 0 ? 'img/home-hero.jpg' : (getImmediateCoverUrl(mode.id) || 'img/home-hero.jpg')}" ${idx !== 0 ? `data-cover-mode="${escapeHtml(mode.id)}"` : ''} alt="${escapeHtml(mode.name)}" />
              <div class="gm-home-hero-scrim" aria-hidden="true"></div>
              <div class="gm-home-hero-content">
                <span class="gm-badge-pill new">${meta.isNew ? 'NEW' : 'FEATURED'} &bull; ${escapeHtml(meta.genre.toUpperCase())}</span>
                <h2 class="gm-hero-heading">${escapeHtml(mode.name)}</h2>
                <div class="gm-hero-desc">${escapeHtml(mode.subtitle)}</div>
                <div class="gm-hero-actions">
                  <button type="button" class="gm-gold-btn lg" data-hero-play="${escapeHtml(mode.id)}">
                    <span>Play Now</span><span class="icon">${ICONS.play}</span>
                  </button>
                  <button type="button" class="gm-secondary-btn" data-hero-details="${escapeHtml(mode.id)}">Details</button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="gm-slider-dots" role="tablist" aria-label="Featured games">
        ${featuredModes.map((m, idx) => `
          <button type="button" class="gm-slider-dot${idx === heroSlideIndex ? ' active' : ''}" data-slide-dot="${idx}" aria-label="Show ${escapeHtml(m.name)}"></button>
        `).join('')}
      </div>
    </div>

    <div class="gm-section-head">
      <span class="gm-section-title"><span class="icon" style="color:#FFD82E;">${ICONS.trophy}</span> Continue Playing</span>
      <button type="button" class="gm-section-link" data-nav-jump="games">View All <span class="icon" style="width:14px;height:14px;">${ICONS.chevronRight}</span></button>
    </div>
    <div class="gm-continue-card">
      ${renderCoverImgTag(lastMode, 'gm-continue-thumb', getImmediateCoverUrl(lastMode.id))}
      <div class="gm-continue-meta">
        <div class="gm-continue-title">${escapeHtml(lastMode.name)}</div>
        <div class="gm-continue-sub">Level ${lastLevel} / ${lastMax} &bull; ${escapeHtml(getGameMeta(lastMode.id).genre)}</div>
        <div class="gm-mini-progress"><div style="width:${lastProgressPct}%;"></div></div>
      </div>
      <button type="button" class="gm-sky-btn" id="gm-continue-play-btn">
        <span>Resume</span><span class="icon">${ICONS.play}</span>
      </button>
    </div>

    <div class="gm-quick-row">
      <button type="button" class="gm-quick-tile gold" id="gm-quick-rewards">
        ${claimableCount > 0 ? `<span class="gm-quick-badge">${claimableCount}</span>` : ''}
        <span class="icon">${ICONS.gift}</span>
        <span>Rewards</span>
      </button>
      <button type="button" class="gm-quick-tile cyan" id="gm-quick-shop">
        <span class="icon">${ICONS.shop}</span>
        <span>Shop</span>
      </button>
      <button type="button" class="gm-quick-tile purple" id="gm-quick-achievements">
        <span class="icon">${ICONS.star}</span>
        <span>Achievements</span>
      </button>
      <button type="button" class="gm-quick-tile blue" id="gm-quick-ranks">
        <span class="icon">${ICONS.trophy}</span>
        <span>Ranks</span>
      </button>
    </div>

    <div class="gm-challenge-card">
      <div class="gm-challenge-top">
        <span class="gm-challenge-label"><span class="icon">${ICONS.calendar}</span> Daily Gaming Challenge</span>
        <span class="gm-badge-pill gold">${dailyDone ? 'DONE' : '+160 COINS'}</span>
      </div>
      <div class="gm-challenge-body">
        <div class="gm-challenge-icon">
          <span class="icon">${ICONS.trophy}</span>
        </div>
        <div style="flex:1;min-width:0;">
          <div class="gm-card-title">${escapeHtml(dailyMode.name)}</div>
          <div class="gm-card-sub">${dailyDone ? 'Completed today! Watch ad for extra bonus.' : 'Clear today mission to earn +160 Coins & +90 XP.'}</div>
          <div class="gm-mini-progress" style="margin-top:6px;"><div style="width:${dailyDone ? 100 : 35}%;"></div></div>
        </div>
        <button type="button" class="gm-purple-btn" id="gm-daily-challenge-btn">
          <span>${dailyDone ? 'Replay' : 'Go'}</span><span class="icon">${ICONS.play}</span>
        </button>
      </div>
      <div class="gm-challenge-ad-row">
        <span>Extra Daily Bonus via Rewarded Ad</span>
        <button type="button" class="gm-gold-mini-btn" id="gm-daily-ad-bonus-btn">
          <span class="icon">${ICONS.adTv}</span><span>+80 Coins</span>
        </button>
      </div>
    </div>

    <div class="gm-section-head">
      <span class="gm-section-title"><span class="icon" style="color:#FFB830;">${ICONS.flame}</span> Popular Games</span>
      <button type="button" class="gm-section-link" data-nav-jump="games">View All <span class="icon" style="width:14px;height:14px;">${ICONS.chevronRight}</span></button>
    </div>
    <div class="gm-shelf">
      ${popularModes.map((m) => renderShelfCard(m, 'HOT', 'hot')).join('')}
    </div>

    <div class="gm-section-head">
      <span class="gm-section-title"><span class="icon" style="color:#31F0FF;">${ICONS.sparkles}</span> New Games</span>
      <button type="button" class="gm-section-link" data-nav-jump="games">View All <span class="icon" style="width:14px;height:14px;">${ICONS.chevronRight}</span></button>
    </div>
    <div class="gm-shelf">
      ${newModes.map((m) => renderShelfCard(m, 'NEW', 'new')).join('')}
    </div>

    <div style="margin-top:16px;">
      <button type="button" class="gm-primary-btn" style="width:100%;" data-nav-jump="games">
        <span class="icon">${ICONS.gamepad}</span>
        <span>Explore All ${GAME_MODES.length} Games</span>
      </button>
    </div>
  `;

  hydrateCoverImages(container);

  const showSlide = (idx) => {
    heroSlideIndex = (idx + featuredModes.length) % featuredModes.length;
    container.querySelectorAll('.gm-home-hero').forEach((el) => {
      el.classList.toggle('active', Number(el.getAttribute('data-slide-idx')) === heroSlideIndex);
    });
    container.querySelectorAll('.gm-slider-dot').forEach((el) => {
      el.classList.toggle('active', Number(el.getAttribute('data-slide-dot')) === heroSlideIndex);
    });
  };

  container.querySelectorAll('[data-slide-dot]').forEach((dot) => {
    dot.addEventListener('click', () => {
      showSlide(Number(dot.getAttribute('data-slide-dot')) || 0);
    });
  });

  if (!storage.data.settings.performanceMode && featuredModes.length > 1) {
    heroSlideTimer = window.setInterval(() => {
      if (!container.isConnected || !document.getElementById('screen-home')?.classList.contains('active')) {
        stopHeroSlider();
        return;
      }
      showSlide(heroSlideIndex + 1);
    }, 4500);
  }

  container.querySelector('#gm-home-watch-ad-btn')?.addEventListener('click', () => {
    actions.watchRewardedOffer({
      id: 'home_watch_50',
      title: 'Home Bonus Coins',
      coins: 50,
      xp: 20,
      maxDaily: 8,
      cooldownSec: 20,
    });
  });

  container.querySelector('#gm-daily-ad-bonus-btn')?.addEventListener('click', () => {
    actions.watchRewardedOffer({
      id: 'daily_challenge_bonus_80',
      title: 'Daily Challenge Bonus',
      coins: 80,
      xp: 35,
      maxDaily: 2,
      cooldownSec: 30,
    });
  });

  container.querySelector('#gm-home-avatar-btn')?.addEventListener('click', () => actions.openScreen('me'));
  container.querySelector('#gm-home-coins-btn')?.addEventListener('click', () => actions.openShop('offers'));
  container.querySelector('#gm-continue-play-btn')?.addEventListener('click', () => actions.playGame(lastMode.id, lastLevel));
  container.querySelector('#gm-daily-challenge-btn')?.addEventListener('click', () => actions.playDailyChallenge(dailyMode.id));

  container.querySelector('#gm-quick-rewards')?.addEventListener('click', () => actions.openScreen('rewards'));
  container.querySelector('#gm-quick-shop')?.addEventListener('click', () => actions.openShop('upgrades'));
  container.querySelector('#gm-quick-achievements')?.addEventListener('click', () => actions.openAchievements());
  container.querySelector('#gm-quick-ranks')?.addEventListener('click', () => actions.openScreen('leaderboard'));

  container.querySelectorAll('[data-hero-play]').forEach((el) => {
    el.addEventListener('click', () => actions.playGame(el.getAttribute('data-hero-play')));
  });
  container.querySelectorAll('[data-hero-details]').forEach((el) => {
    el.addEventListener('click', () => actions.openDetails(el.getAttribute('data-hero-details')));
  });
  container.querySelectorAll('[data-open-details]').forEach((el) => {
    el.addEventListener('click', () => actions.openDetails(el.getAttribute('data-open-details')));
  });
  container.querySelectorAll('[data-nav-jump]').forEach((el) => {
    el.addEventListener('click', () => actions.openScreen(el.getAttribute('data-nav-jump')));
  });
}
