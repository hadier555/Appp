// Games Library & Game Details View Module for Game Master

import { GAME_CATEGORIES, GAME_MODES, getMaxLevelForMode, getModeById } from '../../config.js';
import { getImmediateCoverUrl, hydrateCoverImages } from '../artwork.js';
import { getGameMeta } from '../gameManager.js';
import { ICONS } from '../icons.js';
import { escapeHtml, renderCoverImgTag } from '../shared/ui.js';

export function filterGames(query, category) {
  const q = String(query || '').trim().toLowerCase();
  let list = GAME_MODES.filter((mode) => {
    const meta = getGameMeta(mode.id);
    if (category && category !== 'All Games') {
      if (category === 'Popular Games') {
        if (!meta.popular) return false;
      } else if (category === 'Recently Added') {
        if (!meta.isNew) return false;
      } else if (meta.genre !== category) {
        return false;
      }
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

  if (category === 'Recently Added') {
    list = list.slice().sort((a, b) => getGameMeta(b.id).addedOrder - getGameMeta(a.id).addedOrder);
  }
  return list;
}

export function renderGamesLibrary(ctx) {
  const { catBar, grid, emptyEl, countPill, query, category, storage, actions } = ctx;
  if (!catBar || !grid) return;

  catBar.innerHTML = GAME_CATEGORIES.map((cat) => {
    const active = category === cat ? ' active' : '';
    return `<button type="button" class="gm-cat-chip${active}" data-gm-cat="${escapeHtml(cat)}" role="tab" aria-selected="${category === cat}">${escapeHtml(cat)}</button>`;
  }).join('');

  catBar.querySelectorAll('[data-gm-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.onCategoryChange(btn.getAttribute('data-gm-cat') || 'All Games');
    });
  });

  const filtered = filterGames(query, category);
  if (countPill) countPill.textContent = `${filtered.length}/${GAME_MODES.length}`;

  if (filtered.length === 0) {
    grid.style.display = 'none';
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
    const curLvl = storage.data.currentLevel[mode.id] || 1;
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
          <div class="gm-lib-meta">${escapeHtml(meta.genre)} &bull; Lv ${curLvl}</div>
          <div class="gm-card-title">${escapeHtml(mode.name)}</div>
          <div class="gm-lib-desc">${escapeHtml(meta.description)}</div>
          <button type="button" class="gm-lib-play-btn" data-card-play="${escapeHtml(mode.id)}">
            <span class="icon">${ICONS.play}</span><span>Play</span>
          </button>
        </div>
      </article>
    `;
  }).join('');

  hydrateCoverImages(grid);

  grid.querySelectorAll('[data-card-fav]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      actions.onToggleFavorite(btn.getAttribute('data-card-fav'));
    });
  });
  grid.querySelectorAll('[data-card-details]').forEach((el) => {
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

  container.innerHTML = `
    <div class="gm-details-hero">
      ${renderCoverImgTag(mode, 'gm-cover-img', getImmediateCoverUrl(mode.id))}
      <div class="gm-details-scrim" aria-hidden="true"></div>
      <div class="gm-details-overlay">
        <div style="min-width:0;">
          <span class="gm-badge-pill">${escapeHtml(meta.genre.toUpperCase())}</span>
          <h2 style="margin:6px 0 2px;font-size:24px;font-weight:900;color:#FFFFFF;">${escapeHtml(mode.name)}</h2>
          <div style="font-size:12px;color:#A5B1C5;">Rating ${escapeHtml(meta.rating)} &bull; ${modeMax} Levels</div>
        </div>
        <button type="button" class="gm-fav-btn${fav ? ' active' : ''}" style="position:static;" id="gm-details-fav-btn" aria-label="Toggle Favorite">
          <span class="gm-fav-pill" style="width:42px;height:42px;"><span class="icon" style="width:20px;height:20px;">${fav ? ICONS.heartFilled : ICONS.heart}</span></span>
        </button>
      </div>
    </div>

    <div style="display:flex;gap:10px;margin-bottom:14px;">
      <button type="button" class="gm-primary-btn" style="flex:1;" id="gm-details-play-btn">
        <span class="icon">${ICONS.play}</span><span>Play Now (Lv ${curLvl})</span>
      </button>
      <button type="button" class="gm-secondary-btn" id="gm-details-levels-btn">
        <span>Levels</span>
      </button>
    </div>

    <div class="gm-details-stats">
      <div class="gm-stat-box">
        <div class="gm-stat-val">${unlocked}/${modeMax}</div>
        <div class="gm-stat-lbl">PROGRESS</div>
      </div>
      <div class="gm-stat-box">
        <div class="gm-stat-val" style="color:#FFC83D;">${stars}</div>
        <div class="gm-stat-lbl">STARS</div>
      </div>
      <div class="gm-stat-box">
        <div class="gm-stat-val" style="color:#00D9FF;">${best > 0 ? best.toLocaleString() : '-'}</div>
        <div class="gm-stat-lbl">BEST SCORE</div>
      </div>
    </div>

    <div class="gm-card">
      <div style="font-size:13px;font-weight:900;color:#FFFFFF;margin-bottom:6px;">About This Game</div>
      <div style="font-size:13px;color:#A5B1C5;line-height:1.5;">${escapeHtml(meta.description)}</div>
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
