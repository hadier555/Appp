// Me / Gamer Profile Dashboard View Module — Bright Electric-Blue Game Master Redesign

import { ACHIEVEMENTS_LIST, APP_VERSION, GAME_NAME, getModeById, THEME_PRESETS } from '../../config.js';
import { adsBridge } from '../bridge.js';
import { dbCache } from '../dbCache.js';
import { gameManager } from '../gameManager.js';
import { ICONS } from '../icons.js';
import { escapeHtml, formatDuration, formatRelativeTime } from '../shared/ui.js';

export async function renderMeDashboard(container, ctx) {
  if (!container) return;
  const { storage, actions } = ctx;
  const prof = storage.getPlayerProfile();
  const acc = prof.progress;
  const s = storage.data.settings;
  const [history, cacheStats] = await Promise.all([
    dbCache.getHistoryEntries(12),
    dbCache.getCacheStats(),
  ]);

  const earnedAch = ACHIEVEMENTS_LIST.filter((a) => storage.getAchievementProgress(a) >= a.target);
  const handleTag = `@${(prof.name || 'champion').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'player'}`;

  const meAdLeft = Math.max(0, 4 - adsBridge.getDailyAdCount('me_watch_100'));
  const meAdCd = adsBridge.getCooldownLeftSec('me_watch_100', 30);

  container.innerHTML = `
    <div class="gm-me-hero-blue">
      <div class="gm-me-crown-wrap">
        <span class="gm-me-crown icon">${ICONS.crown}</span>
        <div class="gm-me-avatar-xl">
          <img src="img/default-avatar.jpg" alt="${escapeHtml(prof.name)}" />
        </div>
      </div>
      <div class="gm-me-username">${escapeHtml(prof.name)}</div>
      <div class="gm-me-handle">${escapeHtml(handleTag)} &bull; ID ${escapeHtml(storage.getPlayerIdCode())}</div>
      <div class="gm-me-level-pill"><span class="icon">${ICONS.crown}</span><span>Lv.${acc.accountLevel} &bull; ${escapeHtml(acc.rank.title)}</span></div>
      <div class="gm-xp-row" style="width:100%;margin-top:8px;">
        <div class="gm-xp-track">
          <div class="gm-xp-fill" style="width:${Math.max(4, Math.min(100, acc.pct))}%;"></div>
        </div>
        <div class="gm-xp-caption">${acc.xp} / ${acc.needed} XP</div>
      </div>

      <div class="gm-me-stats-strip">
        <div class="gm-me-stat">
          <span class="icon" style="color:#31F0FF;">${ICONS.gamepad}</span>
          <div class="gm-stat-val">${storage.data.totalGamesPlayed || 0}</div>
          <div class="gm-stat-lbl">Games</div>
        </div>
        <div class="gm-me-stat">
          <span class="icon" style="color:#FFD82E;">${ICONS.trophy}</span>
          <div class="gm-stat-val">${earnedAch.length}</div>
          <div class="gm-stat-lbl">Achievements</div>
        </div>
        <div class="gm-me-stat">
          <span class="icon" style="color:#FFD82E;">${ICONS.coin}</span>
          <div class="gm-stat-val" style="color:#FFD82E;">${storage.data.coins}</div>
          <div class="gm-stat-lbl">Coins</div>
        </div>
      </div>
    </div>

    <div class="gm-me-menu">
      <button type="button" class="gm-menu-row" id="gm-me-row-profile">
        <span class="gm-menu-icon cyan"><span class="icon">${ICONS.user}</span></span>
        <span class="gm-menu-text"><strong>My Profile</strong><small>Edit username, avatar &amp; frame</small></span>
        <span class="icon gm-menu-chev">${ICONS.chevronRight}</span>
      </button>
      <button type="button" class="gm-menu-row" id="gm-me-row-rewards">
        <span class="gm-menu-icon gold"><span class="icon">${ICONS.gift}</span></span>
        <span class="gm-menu-text"><strong>My Rewards</strong><small>Daily streak, spin wheel &amp; bonus ads</small></span>
        <span class="icon gm-menu-chev">${ICONS.chevronRight}</span>
      </button>
      <button type="button" class="gm-menu-row" id="gm-me-row-ach">
        <span class="gm-menu-icon purple"><span class="icon">${ICONS.star}</span></span>
        <span class="gm-menu-text"><strong>Achievements</strong><small>${earnedAch.length}/${ACHIEVEMENTS_LIST.length} badges unlocked</small></span>
        <span class="icon gm-menu-chev">${ICONS.chevronRight}</span>
      </button>
      <button type="button" class="gm-menu-row" id="gm-me-row-history">
        <span class="gm-menu-icon blue"><span class="icon">${ICONS.history}</span></span>
        <span class="gm-menu-text"><strong>Game History</strong><small>${history.length} recent offline sessions</small></span>
        <span class="icon gm-menu-chev">${ICONS.chevronRight}</span>
      </button>
      <button type="button" class="gm-menu-row" id="gm-me-row-sound">
        <span class="gm-menu-icon purple"><span class="icon">${ICONS.volume}</span></span>
        <span class="gm-menu-text"><strong>Sound &amp; Audio</strong><small>Master, music, SFX sliders &amp; preview</small></span>
        <span class="icon gm-menu-chev">${ICONS.chevronRight}</span>
      </button>
      <button type="button" class="gm-menu-row" id="gm-me-row-settings">
        <span class="gm-menu-icon cyan"><span class="icon">${ICONS.gear}</span></span>
        <span class="gm-menu-text"><strong>Settings</strong><small>Audio, performance, backup &amp; themes</small></span>
        <span class="icon gm-menu-chev">${ICONS.chevronRight}</span>
      </button>
      <button type="button" class="gm-menu-row" id="gm-me-row-support">
        <span class="gm-menu-icon blue"><span class="icon">${ICONS.help}</span></span>
        <span class="gm-menu-text"><strong>Support</strong><small>Privacy policy &amp; player help</small></span>
        <span class="icon gm-menu-chev">${ICONS.chevronRight}</span>
      </button>
      <button type="button" class="gm-menu-row" id="gm-me-row-about">
        <span class="gm-menu-icon purple"><span class="icon">${ICONS.info}</span></span>
        <span class="gm-menu-text"><strong>About Us</strong><small>${escapeHtml(GAME_NAME)} v${escapeHtml(APP_VERSION)}</small></span>
        <span class="icon gm-menu-chev">${ICONS.chevronRight}</span>
      </button>
      <button type="button" class="gm-menu-row danger" id="gm-me-row-logout">
        <span class="gm-menu-icon pink"><span class="icon">${ICONS.back}</span></span>
        <span class="gm-menu-text"><strong>Logout</strong><small>Manage local session &amp; reset options</small></span>
        <span class="icon gm-menu-chev">${ICONS.chevronRight}</span>
      </button>
    </div>

    <div class="gm-card" id="gm-me-history-card">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
        <div style="font-size:13.5px;font-weight:900;color:#FFFFFF;">Recent History</div>
        ${history.length > 0 ? `<button type="button" class="gm-section-link" style="min-height:48px;" id="gm-clear-history-btn">Clear</button>` : ''}
      </div>
      ${history.length === 0 ? `
        <div style="font-size:12px;color:#DCEBFF;padding:6px 0;">Play any game to track your sessions here.</div>
      ` : history.slice(0, 5).map((h) => {
        const m = getModeById(h.modeId);
        return `
          <div class="gm-history-row">
            <div style="min-width:0;">
              <div style="font-size:13px;font-weight:800;color:#FFFFFF;">${escapeHtml(m.name)} <span style="font-size:11px;color:#DCEBFF;">Lv ${h.level}</span></div>
              <div style="font-size:10.5px;color:#DCEBFF;">${formatRelativeTime(h.playedAt)} &bull; ${formatDuration(h.durationSec)}</div>
            </div>
            <span class="gm-badge-pill${h.result === 'win' ? ' gold' : ''}">${h.result === 'win' ? `WIN ${h.stars}*` : h.result.toUpperCase()}</span>
          </div>
        `;
      }).join('')}
    </div>

    <div class="gm-card">
      <div style="font-size:13.5px;font-weight:900;color:#FFFFFF;margin-bottom:6px;">Quick Controls</div>
      <div class="gm-setting-row">
        <div>
          <div style="font-size:13px;font-weight:800;color:#FFFFFF;">Sound Effects</div>
          <div style="font-size:11px;color:#DCEBFF;">Buttons, hits &amp; win chimes</div>
        </div>
        <button type="button" class="gm-toggle-btn${s.sound ? ' on' : ''}" data-gm-toggle="sound">${s.sound ? 'ON' : 'OFF'}</button>
      </div>
      <div class="gm-setting-row">
        <div>
          <div style="font-size:13px;font-weight:800;color:#FFFFFF;">Background Music</div>
          <div style="font-size:11px;color:#DCEBFF;">Dynamic arcade soundtrack</div>
        </div>
        <button type="button" class="gm-toggle-btn${s.music ? ' on' : ''}" data-gm-toggle="music">${s.music ? 'ON' : 'OFF'}</button>
      </div>
      <div class="gm-setting-row">
        <div>
          <div style="font-size:13px;font-weight:800;color:#FFFFFF;">Performance Mode</div>
          <div style="font-size:11px;color:#DCEBFF;">Lightweight animations for low-end phones</div>
        </div>
        <button type="button" class="gm-toggle-btn${s.performanceMode ? ' on' : ''}" data-gm-toggle="performanceMode">${s.performanceMode ? 'ON' : 'OFF'}</button>
      </div>
      <div style="padding-top:10px;">
        <div style="font-size:12.5px;font-weight:800;color:#FFFFFF;">Blue Theme Style</div>
        <div class="gm-theme-row">
          ${THEME_PRESETS.map((t) => `
            <button type="button" class="gm-theme-btn${(s.theme || 'cyber') === t.id ? ' active' : ''}" data-gm-theme="${t.id}">
              <span class="gm-theme-dot" style="background:linear-gradient(90deg,${t.accent},${t.secondary});"></span>
              <span>${escapeHtml(t.name.split(' ')[0])}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.18);">
        <div style="font-size:11px;color:#DCEBFF;">Cache: ${cacheStats.assetCount} covers (~${cacheStats.approxKb} KB) &bull; ${gameManager.getLoadedCount()} loaded</div>
        <button type="button" class="gm-secondary-btn" id="gm-clear-cache-btn" style="padding:0 12px;">
          <span class="icon">${ICONS.trash}</span><span>Clear</span>
        </button>
      </div>
    </div>

    <div class="gm-reward-promo-strip bottom">
      <div class="gm-promo-icon-box"><span class="icon">${ICONS.gift}</span></div>
      <div style="flex:1;min-width:0;">
        <div class="gm-promo-title">Watch Rewarded Ad &amp; Get <span>+100 Coins</span></div>
        <div class="gm-promo-sub">${meAdLeft > 0 ? `${meAdLeft}/4 bonus ads left today` : 'All Me bonus ads claimed today!'}</div>
      </div>
      <button type="button" class="gm-gold-btn" id="gm-me-watch-ad-btn" ${meAdLeft <= 0 || meAdCd > 0 ? 'disabled' : ''}>
        <span>${meAdCd > 0 ? `${meAdCd}s` : meAdLeft > 0 ? 'Watch' : 'Done'}</span>
        ${meAdLeft > 0 && meAdCd <= 0 ? `<span class="icon">${ICONS.play}</span>` : ''}
      </button>
    </div>
  `;

  container.querySelector('#gm-me-row-profile')?.addEventListener('click', () => actions.openEditProfile());
  container.querySelector('#gm-me-row-rewards')?.addEventListener('click', () => actions.openScreen('rewards'));
  container.querySelector('#gm-me-row-ach')?.addEventListener('click', () => actions.openAchievements());
  container.querySelector('#gm-me-row-history')?.addEventListener('click', () => {
    document.getElementById('gm-me-history-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  container.querySelector('#gm-me-row-sound')?.addEventListener('click', () => actions.openScreen('sound-settings'));
  container.querySelector('#gm-me-row-settings')?.addEventListener('click', () => actions.openSettings());
  container.querySelector('#gm-me-row-support')?.addEventListener('click', () => actions.openPrivacy());
  container.querySelector('#gm-me-row-about')?.addEventListener('click', () => actions.openAbout());
  container.querySelector('#gm-me-row-logout')?.addEventListener('click', () => actions.openLogout());

  container.querySelector('#gm-me-watch-ad-btn')?.addEventListener('click', () => {
    actions.watchRewardedOffer({
      id: 'me_watch_100',
      title: 'Profile Bonus Coins',
      coins: 100,
      xp: 30,
      maxDaily: 4,
      cooldownSec: 30,
    });
  });

  container.querySelectorAll('[data-gm-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onToggleSetting(btn.getAttribute('data-gm-toggle')));
  });
  container.querySelectorAll('[data-gm-theme]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onSelectTheme(btn.getAttribute('data-gm-theme')));
  });
  container.querySelector('#gm-clear-history-btn')?.addEventListener('click', () => actions.onClearHistory());
  container.querySelector('#gm-clear-cache-btn')?.addEventListener('click', () => actions.onClearCache());
}
