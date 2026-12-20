// Me / Gamer Profile Dashboard View Module for Game Master

import { ACHIEVEMENTS_LIST, APP_VERSION, GAME_NAME, getModeById, THEME_PRESETS } from '../../config.js';
import { getImmediateCoverUrl, hydrateCoverImages } from '../artwork.js';
import { dbCache } from '../dbCache.js';
import { gameManager } from '../gameManager.js';
import { ICONS } from '../icons.js';
import { escapeHtml, formatDuration, formatRelativeTime, renderCoverImgTag } from '../shared/ui.js';

export async function renderMeDashboard(container, ctx) {
  if (!container) return;
  const { storage, actions } = ctx;
  const prof = storage.getPlayerProfile();
  const acc = prof.progress;
  const s = storage.data.settings;
  const favIds = storage.getFavorites();
  const recentEntries = storage.getRecentlyPlayed();
  const favModes = favIds.map((id) => getModeById(id));
  const recentModes = recentEntries.map((r) => getModeById(r.modeId));

  const [history, cacheStats] = await Promise.all([
    dbCache.getHistoryEntries(12),
    dbCache.getCacheStats(),
  ]);

  const earnedAch = ACHIEVEMENTS_LIST.filter((a) => storage.getAchievementProgress(a) >= a.target);

  container.innerHTML = `
    <div class="gm-me-hero">
      <div class="gm-me-top">
        <div class="gm-avatar-btn" style="width:60px;height:60px;border-radius:18px;flex-shrink:0;">
          <div class="gm-avatar-inner" style="border-radius:16px;font-size:22px;">${escapeHtml(prof.name.charAt(0).toUpperCase() || 'G')}</div>
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:18px;font-weight:900;color:#FFFFFF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(prof.name)}</span>
            <button type="button" class="gm-badge-pill" id="gm-me-edit-name" style="cursor:pointer;">Edit</button>
          </div>
          <div style="font-size:11.5px;color:#A5B1C5;margin-top:2px;">ID: ${escapeHtml(storage.getPlayerIdCode())} &bull; ${escapeHtml(acc.rank.title)} Lv.${acc.accountLevel}</div>
        </div>
      </div>
      <div style="margin-top:12px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#A5B1C5;">
          <span>XP Progress</span>
          <span style="color:#00D9FF;">${acc.xp}/${acc.needed} XP</span>
        </div>
        <div class="gm-xp-track">
          <div class="gm-xp-fill" style="width:${Math.max(4, Math.min(100, acc.pct))}%;"></div>
        </div>
      </div>
    </div>

    <div class="gm-details-stats" style="margin-top:0;">
      <div class="gm-stat-box">
        <div class="gm-stat-val">${storage.data.totalGamesPlayed || 0}</div>
        <div class="gm-stat-lbl">PLAYED</div>
      </div>
      <div class="gm-stat-box">
        <div class="gm-stat-val" style="color:#FFC83D;">${favIds.length}</div>
        <div class="gm-stat-lbl">FAVORITES</div>
      </div>
      <div class="gm-stat-box">
        <div class="gm-stat-val" style="color:#00D9FF;">${storage.getWinRatePct()}%</div>
        <div class="gm-stat-lbl">WIN RATE</div>
      </div>
    </div>

    ${favModes.length > 0 ? `
      <div class="gm-section-head">
        <span class="gm-section-title">Favorite Games</span>
      </div>
      <div class="gm-shelf" style="margin-bottom:8px;">
        ${favModes.map((m) => `
          <button type="button" class="gm-shelf-card" style="width:128px;" data-me-open="${escapeHtml(m.id)}">
            <div class="gm-shelf-thumb-wrap" style="height:80px;">${renderCoverImgTag(m, 'gm-cover-img', getImmediateCoverUrl(m.id))}</div>
            <div class="gm-shelf-body" style="padding:7px 8px;"><div class="gm-card-title" style="font-size:12px;">${escapeHtml(m.name)}</div></div>
          </button>
        `).join('')}
      </div>
    ` : ''}

    ${recentModes.length > 0 ? `
      <div class="gm-section-head">
        <span class="gm-section-title">Recently Played</span>
      </div>
      <div class="gm-shelf" style="margin-bottom:8px;">
        ${recentModes.slice(0, 6).map((m) => `
          <button type="button" class="gm-shelf-card" style="width:128px;" data-me-open="${escapeHtml(m.id)}">
            <div class="gm-shelf-thumb-wrap" style="height:80px;">${renderCoverImgTag(m, 'gm-cover-img', getImmediateCoverUrl(m.id))}</div>
            <div class="gm-shelf-body" style="padding:7px 8px;"><div class="gm-card-title" style="font-size:12px;">${escapeHtml(m.name)}</div></div>
          </button>
        `).join('')}
      </div>
    ` : ''}

    <div class="gm-section-head">
      <span class="gm-section-title">Achievements &amp; Badges (${earnedAch.length}/${ACHIEVEMENTS_LIST.length})</span>
    </div>
    <div class="gm-card">
      <div class="gm-badge-grid">
        ${ACHIEVEMENTS_LIST.slice(0, 6).map((ach) => {
          const prog = Math.min(ach.target, storage.getAchievementProgress(ach));
          const earned = prog >= ach.target;
          return `
            <div class="gm-ach-card${earned ? ' earned' : ''}">
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
                <span class="icon" style="width:15px;height:15px;color:${earned ? '#FFC83D' : '#A5B1C5'};">${earned ? ICONS.medal : ICONS.lock}</span>
                <span style="font-size:11.5px;font-weight:900;color:#FFFFFF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(ach.title)}</span>
              </div>
              <div style="font-size:10px;color:#A5B1C5;">${prog}/${ach.target} &bull; ${earned ? 'Unlocked' : 'Locked'}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="gm-section-head">
      <span class="gm-section-title">Game History</span>
      ${history.length > 0 ? `<button type="button" class="gm-section-link" id="gm-clear-history-btn">Clear</button>` : ''}
    </div>
    <div class="gm-card">
      ${history.length === 0 ? `
        <div style="font-size:12px;color:#A5B1C5;text-align:center;padding:8px 0;">Play any game to record your session history offline.</div>
      ` : history.slice(0, 6).map((h) => {
        const m = getModeById(h.modeId);
        return `
          <div class="gm-history-row">
            <div style="min-width:0;">
              <div style="font-size:13px;font-weight:800;color:#FFFFFF;">${escapeHtml(m.name)} <span style="font-size:11px;color:#A5B1C5;">Lv ${h.level}</span></div>
              <div style="font-size:10.5px;color:#A5B1C5;">${formatRelativeTime(h.playedAt)} &bull; ${formatDuration(h.durationSec)}</div>
            </div>
            <span class="gm-badge-pill${h.result === 'win' ? ' gold' : ''}">${h.result === 'win' ? `WIN ${h.stars}*` : h.result.toUpperCase()}</span>
          </div>
        `;
      }).join('')}
    </div>

    <div class="gm-section-head">
      <span class="gm-section-title">Preferences &amp; Optimization</span>
    </div>
    <div class="gm-card">
      <div class="gm-setting-row">
        <div>
          <div style="font-size:13px;font-weight:800;color:#FFFFFF;">Sound Effects</div>
          <div style="font-size:11px;color:#A5B1C5;">Buttons, hits &amp; win chimes</div>
        </div>
        <button type="button" class="gm-toggle-btn${s.sound ? ' on' : ''}" data-gm-toggle="sound">${s.sound ? 'ON' : 'OFF'}</button>
      </div>
      <div class="gm-setting-row">
        <div>
          <div style="font-size:13px;font-weight:800;color:#FFFFFF;">Background Music</div>
          <div style="font-size:11px;color:#A5B1C5;">Dynamic synth arcade soundtrack</div>
        </div>
        <button type="button" class="gm-toggle-btn${s.music ? ' on' : ''}" data-gm-toggle="music">${s.music ? 'ON' : 'OFF'}</button>
      </div>
      <div class="gm-setting-row">
        <div>
          <div style="font-size:13px;font-weight:800;color:#FFFFFF;">Vibration</div>
          <div style="font-size:11px;color:#A5B1C5;">Tactile haptics on actions</div>
        </div>
        <button type="button" class="gm-toggle-btn${s.vibration ? ' on' : ''}" data-gm-toggle="vibration">${s.vibration ? 'ON' : 'OFF'}</button>
      </div>
      <div class="gm-setting-row">
        <div>
          <div style="font-size:13px;font-weight:800;color:#FFFFFF;">Performance Mode</div>
          <div style="font-size:11px;color:#A5B1C5;">Saves RAM &amp; battery on low-end Android</div>
        </div>
        <button type="button" class="gm-toggle-btn${s.performanceMode ? ' on' : ''}" data-gm-toggle="performanceMode">${s.performanceMode ? 'ON' : 'OFF'}</button>
      </div>
      <div style="padding-top:10px;">
        <div style="font-size:13px;font-weight:800;color:#FFFFFF;">Theme</div>
        <div class="gm-theme-row">
          ${THEME_PRESETS.map((t) => `
            <button type="button" class="gm-theme-btn${(s.theme || 'cyber') === t.id ? ' active' : ''}" data-gm-theme="${t.id}">
              <span class="gm-theme-dot" style="background:linear-gradient(90deg,${t.accent},${t.secondary});"></span>
              <span>${escapeHtml(t.name.split(' ')[0])}</span>
            </button>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="gm-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div>
          <div style="font-size:13px;font-weight:800;color:#FFFFFF;">Offline Asset Cache</div>
          <div style="font-size:11px;color:#A5B1C5;">${cacheStats.assetCount} cached covers (~${cacheStats.approxKb} KB) &bull; ${gameManager.getLoadedCount()} engine(s) loaded</div>
        </div>
        <button type="button" class="gm-secondary-btn" id="gm-clear-cache-btn" style="padding:0 12px;">
          <span class="icon">${ICONS.trash}</span><span>Clear</span>
        </button>
      </div>
    </div>

    <div class="gm-card">
      <div style="display:flex;align-items:center;gap:12px;">
        <div class="gm-about-logo"><img src="img/game-logo.jpg" alt="Game Master Logo" /></div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:16px;font-weight:900;color:#FFFFFF;">${escapeHtml(GAME_NAME)}</div>
          <div style="font-size:11.5px;color:#A5B1C5;">Version ${escapeHtml(APP_VERSION)} &bull; Smart Lazy-Loading Engine</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
        <button type="button" class="gm-secondary-btn" style="flex:1;" id="gm-me-backup-btn">Backup &amp; GitHub</button>
        <button type="button" class="gm-secondary-btn" style="flex:1;" id="gm-me-privacy-btn">Privacy</button>
      </div>
    </div>
  `;

  hydrateCoverImages(container);

  container.querySelector('#gm-me-edit-name')?.addEventListener('click', () => actions.openEditProfile());
  container.querySelectorAll('[data-me-open]').forEach((el) => {
    el.addEventListener('click', () => actions.openDetails(el.getAttribute('data-me-open')));
  });
  container.querySelectorAll('[data-gm-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-gm-toggle');
      actions.onToggleSetting(key);
    });
  });
  container.querySelectorAll('[data-gm-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.onSelectTheme(btn.getAttribute('data-gm-theme'));
    });
  });
  container.querySelector('#gm-clear-history-btn')?.addEventListener('click', () => actions.onClearHistory());
  container.querySelector('#gm-clear-cache-btn')?.addEventListener('click', () => actions.onClearCache());
  container.querySelector('#gm-me-backup-btn')?.addEventListener('click', () => actions.openSettings());
  container.querySelector('#gm-me-privacy-btn')?.addEventListener('click', () => actions.openPrivacy());
}
