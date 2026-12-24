// Games Library & Game Details View Module — Bright Electric-Blue Game Master Redesign

import { GAME_CATEGORIES, GAME_MODES, getMaxLevelForMode, getModeById } from '../../config.js';
import { getImmediateCoverUrl, hydrateCoverImages } from '../artwork.js';
import { adsBridge } from '../bridge.js';
import { getGameMeta } from '../gameManager.js';
import { ICONS } from '../icons.js';
import { escapeHtml, renderCoverImgTag } from '../shared/ui.js';

export function filterGames(query, category) {
  const q = String(query || '').trim().toLowerCase();
  return GAME_MODES.filter((mode) => {
    const meta = getGameMeta(mode.id);
    if (category && category !== 'All Games') {
      if (meta.genre !== category) return false;
    }
    if (!q) return true;
    return (
      mode.name.toLowerCase().includes(q) ||
      mode.shortName.toLowerCase().includes(q) ||
      mode.subtitle.toLowerCase().includes(q) ||
      meta.genre.toLowerCase().includes(q) ||
      meta.description.toLowerCase().includes(q)
    );
  });
}

function renderShelfRow(title, iconSvg, modes, badgeLabel = '', badgeCls = '') {
  if (!modes.length) return '';
  return `
    <div class="gm-section-head">
      <span class="gm-section-title"><span class="icon" style="color:#FFD82E;">${iconSvg}</span> ${escapeHtml(title)}</span>
    </div>
    <div class="gm-shelf">
      ${modes.map((m) => `
        <button type="button" class="gm-shelf-card" data-card-details="${escapeHtml(m.id)}">
          <div class="gm-shelf-thumb-wrap">
            ${renderCoverImgTag(m, 'gm-cover-img', getImmediateCoverUrl(m.id))}
            ${badgeLabel ? `<span class="gm-tag-float ${badgeCls}">${escapeHtml(badgeLabel)}</span>` : ''}
          </div>
          <div class="gm-shelf-body">
            <div class="gm-card-title">${escapeHtml(m.name)}</div>
            <div class="gm-card-sub">${escapeHtml(getGameMeta(m.id).genre)}</div>
          </div>
        </button>
      `).join('')}
    </div>
  `;
}

export function renderGamesLibrary(ctx) {
  const { catBar, grid, emptyEl, countPill, query, category, storage, actions } = ctx;
  if (!catBar || !grid) return;

  const adBannerSlot = document.getElementById('games-ad-banner-slot');
  if (adBannerSlot) {
    const adLeft = Math.max(0, 6 - adsBridge.getDailyAdCount('games_watch_50'));
    const cdLeft = adsBridge.getCooldownLeftSec('games_watch_50', 25);
    adBannerSlot.innerHTML = `
      <div class="gm-games-promo">
        <div class="gm-promo-icon-box gold"><span class="icon">${ICONS.bolt}</span></div>
        <div style="flex:1;min-width:0;">
          <div class="gm-promo-title">PLAY MORE, <span>EARN +50</span></div>
          <div class="gm-promo-sub">${adLeft > 0 ? `Optional rewarded video • ${adLeft}/6 left` : 'All bonus videos claimed today!'}</div>
        </div>
        <button type="button" class="gm-gold-btn" id="gm-games-watch-ad-btn" ${adLeft <= 0 || cdLeft > 0 ? 'disabled' : ''}>
          <span>${cdLeft > 0 ? `${cdLeft}s` : adLeft > 0 ? 'Watch Ad' : 'Done'}</span>
        </button>
      </div>
    `;
    adBannerSlot.querySelector('#gm-games-watch-ad-btn')?.addEventListener('click', () => {
      if (typeof actions.watchRewardedOffer === 'function') {
        actions.watchRewardedOffer({
          id: 'games_watch_50',
          title: 'Games Hub Bonus',
          coins: 50,
          xp: 20,
          maxDaily: 6,
          cooldownSec: 25,
        });
      }
    });
  }

  catBar.innerHTML = GAME_CATEGORIES.map((cat) => {
    const active = category === cat ? ' active' : '';
    const shortLbl = cat === 'All Games' ? 'All' : cat;
    return `<button type="button" class="gm-cat-chip${active}" data-gm-cat="${escapeHtml(cat)}" role="tab" aria-selected="${category === cat}">${escapeHtml(shortLbl)}</button>`;
  }).join('');

  catBar.querySelectorAll('[data-gm-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.onCategoryChange(btn.getAttribute('data-gm-cat') || 'All Games');
    });
  });

  const filtered = filterGames(query, category);
  if (countPill) countPill.textContent = `${filtered.length}/${GAME_MODES.length}`;

  const extraEl = document.getElementById('games-extra-shelves');

  if (filtered.length === 0) {
    grid.style.display = 'none';
    if (extraEl) extraEl.innerHTML = '';
    if (emptyEl) {
      emptyEl.style.display = 'block';
      emptyEl.innerHTML = `
        <div class="gm-empty-card" style="display:flex;flex-direction:column;align-items:center;gap:10px;">
          <div style="font-size:15px;font-weight:900;color:#FFFFFF;">No matching games</div>
          <div>Try another keyword or clear your filter to browse all ${GAME_MODES.length} games.</div>
          <button type="button" class="gm-primary-btn" id="gm-reset-games-filter">Show All Games</button>
        </div>
      `;
      emptyEl.querySelector('#gm-reset-games-filter')?.addEventListener('click', () => actions.onResetFilter());
    }
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  grid.style.display = 'grid';

  grid.innerHTML = filtered.map((mode) => {
    const meta = getGameMeta(mode.id);
    const fav = storage.isFavorite(mode.id);
    const badge = meta.isNew
      ? '<span class="gm-tag-float new">NEW</span>'
      : meta.popular
      ? '<span class="gm-tag-float hot">HOT</span>'
      : '';
    return `
      <article class="gm-lib-card">
        <div class="gm-lib-thumb" data-card-details="${escapeHtml(mode.id)}">
          ${renderCoverImgTag(mode, 'gm-cover-img', getImmediateCoverUrl(mode.id))}
          ${badge}
          <button type="button" class="gm-fav-btn${fav ? ' active' : ''}" data-card-fav="${escapeHtml(mode.id)}" aria-label="Favorite ${escapeHtml(mode.name)}">
            <span class="gm-fav-pill"><span class="icon">${fav ? ICONS.heartFilled : ICONS.heart}</span></span>
          </button>
        </div>
        <div class="gm-lib-body">
          <div class="gm-card-title">${escapeHtml(mode.name)}</div>
          <div class="gm-lib-meta">${escapeHtml(meta.genre)}</div>
          <button type="button" class="gm-lib-play-btn" data-card-play="${escapeHtml(mode.id)}">
            <span>Play</span><span class="icon">${ICONS.play}</span>
          </button>
        </div>
      </article>
    `;
  }).join('');

  if (extraEl) {
    if (category === 'All Games' && !String(query || '').trim()) {
      const recentModes = storage.getRecentlyPlayed().map((r) => getModeById(r.modeId)).filter(Boolean);
      const popularModes = GAME_MODES.filter((m) => getGameMeta(m.id).popular);
      const newModes = GAME_MODES.filter((m) => getGameMeta(m.id).isNew)
        .sort((a, b) => getGameMeta(b.id).addedOrder - getGameMeta(a.id).addedOrder);
      extraEl.innerHTML =
        renderShelfRow('Recently Played', ICONS.history, recentModes, 'RECENT', '') +
        renderShelfRow('Popular Games', ICONS.flame, popularModes, 'HOT', 'hot') +
        renderShelfRow('New Arrivals', ICONS.sparkles, newModes, 'NEW', 'new');
    } else {
      extraEl.innerHTML = '';
    }
  }

  hydrateCoverImages(grid);
  if (extraEl) hydrateCoverImages(extraEl);

  grid.querySelectorAll('[data-card-fav]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      actions.onToggleFavorite(btn.getAttribute('data-card-fav'));
    });
  });
  document.querySelectorAll('#screen-games [data-card-details]').forEach((el) => {
    el.addEventListener('click', () => {
      actions.onOpenDetails(el.getAttribute('data-card-details'));
    });
  });
  grid.querySelectorAll('[data-card-play]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      actions.onPlayGame(btn.getAttribute('data-card-play'));
    });
  });
}

export function renderGameDetails(container, modeId, storage, actions) {
  if (!container) return;
  const mode = getModeById(modeId);
  const meta = getGameMeta(mode.id);
  const fav = storage.isFavorite(mode.id);
  const unlocked = storage.data.unlockedLevel[mode.id] || 1;
  const curLvl = storage.data.currentLevel[mode.id] || unlocked;
  const modeMax = getMaxLevelForMode(mode.id);
  const stars = storage.getTotalStars(mode.id);
  const best = storage.data.bestScores[mode.id] || 0;

  const isTani = mode.id === 'barahtani' || mode.id === 'teentani';
  const isBarah = mode.id === 'barahtani';

  container.innerHTML = `
    <div class="gm-details-hero">
      ${renderCoverImgTag(mode, 'gm-cover-img', getImmediateCoverUrl(mode.id))}
      <div class="gm-details-scrim" aria-hidden="true"></div>
      <div class="gm-details-overlay">
        <div style="min-width:0;">
          <span class="gm-badge-pill">${escapeHtml(meta.genre.toUpperCase())}</span>
          <h2 style="margin:6px 0 2px;font-size:24px;font-weight:900;color:#FFFFFF;">${escapeHtml(mode.name)}</h2>
          <div style="font-size:12px;color:#DCEBFF;">Rating ${escapeHtml(meta.rating)} &bull; ${isTani ? 'vs Bot &amp; Local 2P' : `${modeMax} Levels`}</div>
        </div>
        <button type="button" class="gm-fav-btn${fav ? ' active' : ''}" style="position:static;" id="gm-details-fav-btn" aria-label="Toggle Favorite">
          <span class="gm-fav-pill" style="width:42px;height:42px;"><span class="icon" style="width:20px;height:20px;">${fav ? ICONS.heartFilled : ICONS.heart}</span></span>
        </button>
      </div>
    </div>

    <div style="display:flex;gap:10px;margin-bottom:14px;">
      <button type="button" class="gm-gold-btn lg" style="flex:1;" id="gm-details-play-btn">
        <span class="icon">${ICONS.play}</span><span>${isTani ? 'Match Setup' : `Play Now (Lv ${curLvl})`}</span>
      </button>
      <button type="button" class="gm-secondary-btn" id="gm-details-levels-btn">
        <span>${isTani ? 'Rules &amp; Options' : 'Levels'}</span>
      </button>
    </div>

    <div class="gm-details-stats">
      <div class="gm-stat-box">
        <div class="gm-stat-val">${isTani ? 'AI / 2P' : `${unlocked}/${modeMax}`}</div>
        <div class="gm-stat-lbl">${isTani ? 'MODES' : 'PROGRESS'}</div>
      </div>
      <div class="gm-stat-box">
        <div class="gm-stat-val" style="color:#FFD82E;">${isTani ? (isBarah ? '5x5' : '3x3') : stars}</div>
        <div class="gm-stat-lbl">${isTani ? 'BOARD' : 'STARS'}</div>
      </div>
      <div class="gm-stat-box">
        <div class="gm-stat-val" style="color:#31F0FF;">${isTani ? '3 AI' : (best > 0 ? best.toLocaleString() : '-')}</div>
        <div class="gm-stat-lbl">${isTani ? 'DIFFICULTY' : 'BEST SCORE'}</div>
      </div>
    </div>

    <div class="gm-card">
      <div style="font-size:13px;font-weight:900;color:#FFFFFF;margin-bottom:6px;">About This Game</div>
      <div style="font-size:13px;color:#DCEBFF;line-height:1.5;">${escapeHtml(meta.description)}</div>
    </div>

    <div class="gm-highlight-list">
      ${meta.highlights.map((h) => `
        <div class="gm-highlight-item">
          <span class="icon">${ICONS.check}</span>
          <span>${escapeHtml(h)}</span>
        </div>
      `).join('')}
    </div>

    <button type="button" class="gm-secondary-btn" style="width:100%;" id="gm-details-skins-btn">
      <span class="icon">${ICONS.palette}</span>
      <span>Customize Skins &amp; Themes (${mode.skins.length})</span>
    </button>
  `;

  hydrateCoverImages(container);

  container.querySelector('#gm-details-fav-btn')?.addEventListener('click', () => {
    actions.onToggleFavorite(mode.id);
    renderGameDetails(container, mode.id, storage, actions);
  });
  container.querySelector('#gm-details-play-btn')?.addEventListener('click', () => actions.onPlayGame(mode.id, curLvl));
  container.querySelector('#gm-details-levels-btn')?.addEventListener('click', () => actions.onOpenLevels(mode.id));
  container.querySelector('#gm-details-skins-btn')?.addEventListener('click', () => actions.onOpenSkins(mode.id));
}
