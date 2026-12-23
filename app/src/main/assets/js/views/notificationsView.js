// Dedicated Notifications Page Module (Premium Dark Navy #090D18, Neon Blue #168BFF, Purple #9747FF)
// Backed by IndexedDB notification store with clean Firebase remote push hook.

import { dbCache } from '../dbCache.js';
import { ICONS } from '../icons.js';
import { escapeHtml } from '../shared/ui.js';

const NOTIF_SEEDED_KEY = 'gm_notif_seeded_v2';

export const NOTIFICATION_CATEGORIES = {
  new_game: {
    label: 'New Game Added',
    accent: '#00F5E9',
    bg: 'rgba(0, 245, 233, 0.16)',
    icon: ICONS.gamepad,
  },
  game_update: {
    label: 'Game Updated',
    accent: '#168BFF',
    bg: 'rgba(22, 139, 255, 0.18)',
    icon: ICONS.sparkles,
  },
  achievement: {
    label: 'Achievement Unlocked',
    accent: '#FFD82E',
    bg: 'rgba(255, 216, 46, 0.18)',
    icon: ICONS.trophy,
  },
  daily_challenge: {
    label: 'Daily Challenge',
    accent: '#9747FF',
    bg: 'rgba(151, 71, 255, 0.2)',
    icon: ICONS.calendar,
  },
  daily_reward: {
    label: 'Daily Reward',
    accent: '#2EE59D',
    bg: 'rgba(46, 229, 157, 0.18)',
    icon: ICONS.gift,
  },
  announcement: {
    label: 'Important Announcement',
    accent: '#FF9F1A',
    bg: 'rgba(255, 159, 26, 0.18)',
    icon: ICONS.bell,
  },
  maintenance: {
    label: 'Maintenance Alert',
    accent: '#FF4D6D',
    bg: 'rgba(255, 77, 109, 0.18)',
    icon: ICONS.shield,
  },
};

function formatDateTime(ts) {
  const d = new Date(Number(ts) || Date.now());
  const datePart = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const timePart = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${datePart} • ${timePart}`;
}

export async function ensureSeededNotifications() {
  const existing = await dbCache.getNotifications();
  const seeded = (() => {
    try { return localStorage.getItem(NOTIF_SEEDED_KEY) === '1'; } catch (_e) { return false; }
  })();
  if (seeded || existing.length > 0) return existing;

  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;
  const seeds = [
    {
      id: 'seed_new_game_gun',
      type: 'new_game',
      title: 'New Game Added: Gun Monsters',
      message: 'Battle 3 intense monster waves, collect glowing Gun Artifacts, and unlock rare weapons by watching ads.',
      targetScreen: 'game-details',
      targetModeId: 'gunblaster',
      read: false,
      createdAt: now - 12 * min,
    },
    {
      id: 'seed_update_statewar',
      type: 'game_update',
      title: 'Game Updated: State War',
      message: 'Smooth State.io style battlefield maps, brighter borders, live territory balance bar, and upgraded animations.',
      targetScreen: 'game-details',
      targetModeId: 'statewar',
      read: false,
      createdAt: now - 1 * hr,
    },
    {
      id: 'seed_daily_reward',
      type: 'daily_reward',
      title: 'Daily Reward Ready to Claim',
      message: 'Your daily coin bonus and free spin are waiting inside Rewards. Claim now to keep your streak alive.',
      targetScreen: 'rewards',
      read: false,
      createdAt: now - 2 * hr,
    },
    {
      id: 'seed_daily_challenge',
      type: 'daily_challenge',
      title: 'Daily Challenge Live Now',
      message: 'Complete today featured challenge mission to earn +160 Coins and +90 XP bonus rewards.',
      targetScreen: 'home',
      read: false,
      createdAt: now - 4 * hr,
    },
    {
      id: 'seed_achievement',
      type: 'achievement',
      title: 'Achievement Unlocked: Welcome Champion',
      message: 'You joined Game Master with 16 arcade worlds ready to play, upgrade, and customize.',
      targetScreen: 'me',
      read: true,
      createdAt: now - 10 * hr,
    },
    {
      id: 'seed_announcement',
      type: 'announcement',
      title: 'New Rarity Ad Unlock System',
      message: 'Unlock locked guns and skins across all games by watching rewarded ads—rarer gear unlocks more power.',
      targetScreen: 'games',
      read: true,
      createdAt: now - 22 * hr,
    },
    {
      id: 'seed_maintenance',
      type: 'maintenance',
      title: 'Smooth Performance Update',
      message: 'No downtime scheduled. All saves, coins, upgrades, and notification history are securely stored on device.',
      targetScreen: 'notifications',
      read: true,
      createdAt: now - 30 * hr,
    },
  ];

  for (const s of seeds) {
    await dbCache.addNotification(s);
  }
  try { localStorage.setItem(NOTIF_SEEDED_KEY, '1'); } catch (_e) { /* ignore */ }
  return dbCache.getNotifications();
}

export async function getUnreadNotificationCount() {
  const list = await ensureSeededNotifications();
  return list.filter((n) => !n.read).length;
}

export async function pushNotificationRecord(payload, onUpdated) {
  const saved = await dbCache.addNotification(payload);
  if (typeof onUpdated === 'function') {
    const unread = await getUnreadNotificationCount();
    onUpdated(unread, saved);
  }
  return saved;
}

// Clean hook for real Firebase Cloud Messaging / Firestore push integration
export function installFirebaseNotificationHook(onUpdated) {
  window.GameMasterNotifications = {
    pushRemoteNotification: (payload) =>
      pushNotificationRecord({ ...payload, source: 'firebase', read: false }, onUpdated),
    getUnreadCount: () => getUnreadNotificationCount(),
  };
}

export async function syncNativeNotifications() {
  try {
    if (!window.GameBridge || typeof window.GameBridge.consumeNativeNotifications !== 'function') {
      return 0;
    }
    const items = window.GameBridge.consumeNativeNotifications();
    if (!Array.isArray(items) || items.length === 0) return 0;
    let added = 0;
    for (const item of items) {
      if (!item || !item.title) continue;
      await dbCache.addNotification({
        id: item.id || `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: item.type || 'daily_challenge',
        title: String(item.title),
        message: String(item.message || ''),
        targetScreen: item.targetScreen || 'home',
        targetModeId: item.targetModeId || '',
        read: false,
        source: 'local_alarm',
        createdAt: Number(item.createdAt) || Date.now(),
      });
      added++;
    }
    return added;
  } catch (_e) {
    return 0;
  }
}

function getNativeNotifPrefs() {
  try {
    if (window.GameBridge && typeof window.GameBridge.getNotificationPrefs === 'function') {
      return window.GameBridge.getNotificationPrefs();
    }
  } catch (_e) {
    // ignore
  }
  return { supported: false, hasPermission: false, enabled: false, intervalHours: 3 };
}

let activeFilter = 'all';

export async function renderNotificationsPage(container, ctx) {
  if (!container) return;
  const { actions } = ctx;
  await syncNativeNotifications();
  const all = await ensureSeededNotifications();
  const unreadCount = all.filter((n) => !n.read).length;
  const readCount = all.length - unreadCount;
  const nativePrefs = getNativeNotifPrefs();

  // Sync header unread badge & Clear All button state
  const countPill = document.getElementById('notif-page-unread-pill');
  if (countPill) {
    countPill.textContent = unreadCount > 0 ? `${unreadCount} Unread` : 'All Read';
    countPill.classList.toggle('has-unread', unreadCount > 0);
  }
  const clearBtn = document.getElementById('btn-notif-clear-all');
  if (clearBtn) {
    clearBtn.disabled = all.length === 0;
  }
  if (typeof actions.syncUnreadBadge === 'function') {
    actions.syncUnreadBadge(unreadCount);
  }

  const filtered =
    activeFilter === 'unread'
      ? all.filter((n) => !n.read)
      : activeFilter === 'read'
      ? all.filter((n) => n.read)
      : all;

  const phoneCardHtml = nativePrefs.supported
    ? `
      <div class="gm-ntf-phone-card">
        <div class="gm-ntf-phone-top">
          <div style="min-width:0;">
            <div class="gm-ntf-phone-title">Phone Game Reminders</div>
            <div class="gm-ntf-phone-sub">
              ${
                !nativePrefs.hasPermission
                  ? 'Allow notifications so alerts appear on your phone.'
                  : nativePrefs.enabled
                  ? `Active &bull; Automatic alert every ${nativePrefs.intervalHours} hours`
                  : 'Paused &bull; Tap ON for automatic phone alerts'
              }
            </div>
          </div>
          ${
            !nativePrefs.hasPermission
              ? `<button type="button" class="gm-ntf-toggle-btn on" id="btn-ntf-allow">Allow</button>`
              : `<button type="button" class="gm-ntf-toggle-btn${nativePrefs.enabled ? ' on' : ''}" id="btn-ntf-toggle">${nativePrefs.enabled ? 'ON' : 'OFF'}</button>`
          }
        </div>
        <div class="gm-ntf-phone-row">
          <div class="gm-ntf-int-group" role="group" aria-label="Reminder interval">
            ${[2, 3, 6]
              .map(
                (h) =>
                  `<button type="button" class="gm-ntf-int-btn${Number(nativePrefs.intervalHours) === h ? ' active' : ''}" data-ntf-hours="${h}">${h}h</button>`
              )
              .join('')}
          </div>
          ${
            !nativePrefs.hasPermission
              ? `<button type="button" class="gm-ntf-test-btn" id="btn-ntf-settings">Settings</button>`
              : `<button type="button" class="gm-ntf-test-btn" id="btn-ntf-test">Send Test Alert</button>`
          }
        </div>
      </div>
    `
    : '';

  const filtersHtml = `
    ${phoneCardHtml}
    <div class="gm-ntf-filters" role="tablist" aria-label="Filter notifications">
      <button type="button" class="gm-ntf-filter-btn${activeFilter === 'all' ? ' active' : ''}" data-ntf-filter="all">
        All <span>${all.length}</span>
      </button>
      <button type="button" class="gm-ntf-filter-btn${activeFilter === 'unread' ? ' active' : ''}" data-ntf-filter="unread">
        Unread <span>${unreadCount}</span>
      </button>
      <button type="button" class="gm-ntf-filter-btn${activeFilter === 'read' ? ' active' : ''}" data-ntf-filter="read">
        Read <span>${readCount}</span>
      </button>
    </div>
  `;

  let bodyHtml = '';
  if (filtered.length === 0) {
    const emptyTitle =
      activeFilter === 'unread'
        ? 'No Unread Notifications'
        : activeFilter === 'read'
        ? 'No Read Notifications'
        : 'All Caught Up!';
    const emptySub =
      activeFilter === 'unread'
        ? 'You have read every update. New game alerts and rewards will appear here.'
        : 'Notifications about new games, updates, achievements, challenges, and rewards will appear here.';
    bodyHtml = `
      <div class="gm-ntf-empty">
        <div class="gm-ntf-empty-ring">
          <span class="icon">${ICONS.bell}</span>
        </div>
        <div class="gm-ntf-empty-title">${emptyTitle}</div>
        <div class="gm-ntf-empty-sub">${emptySub}</div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="gm-ntf-list">
        ${filtered
          .map((n, idx) => {
            const meta = NOTIFICATION_CATEGORIES[n.type] || NOTIFICATION_CATEGORIES.announcement;
            return `
              <article
                class="gm-ntf-card${n.read ? ' read' : ' unread'}"
                data-ntf-id="${escapeHtml(n.id)}"
                style="animation-delay:${Math.min(idx, 8) * 35}ms;"
              >
                <div class="gm-ntf-icon" style="color:${meta.accent};background:${meta.bg};border-color:${meta.accent}55;">
                  <span class="icon">${meta.icon}</span>
                </div>
                <div class="gm-ntf-content" data-ntf-open="${escapeHtml(n.id)}">
                  <div class="gm-ntf-top-row">
                    <span class="gm-ntf-cat" style="color:${meta.accent};">${escapeHtml(meta.label)}</span>
                    ${!n.read ? '<span class="gm-ntf-unread-dot" aria-label="Unread"></span>' : '<span class="gm-ntf-read-tag">Read</span>'}
                  </div>
                  <div class="gm-ntf-title">${escapeHtml(n.title)}</div>
                  <div class="gm-ntf-msg">${escapeHtml(n.message)}</div>
                  <div class="gm-ntf-time">${escapeHtml(formatDateTime(n.createdAt))}</div>
                </div>
                <div class="gm-ntf-actions">
                  ${
                    !n.read
                      ? `<button type="button" class="gm-ntf-action-btn read-btn" data-ntf-mark="${escapeHtml(n.id)}" aria-label="Mark as read">
                          <span class="icon">${ICONS.check}</span><span>Mark Read</span>
                        </button>`
                      : ''
                  }
                  <button type="button" class="gm-ntf-action-btn del-btn" data-ntf-del="${escapeHtml(n.id)}" aria-label="Delete notification">
                    <span class="icon">${ICONS.trash}</span><span>Delete</span>
                  </button>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  container.innerHTML = `${filtersHtml}${bodyHtml}`;

  container.querySelector('#btn-ntf-allow')?.addEventListener('click', () => {
    actions.onTap?.();
    try { window.GameBridge?.requestNotificationPermission?.(); } catch (_e) { /* ignore */ }
  });

  container.querySelector('#btn-ntf-settings')?.addEventListener('click', () => {
    actions.onTap?.();
    try { window.GameBridge?.openNotificationSettings?.(); } catch (_e) { /* ignore */ }
  });

  container.querySelector('#btn-ntf-toggle')?.addEventListener('click', () => {
    actions.onTap?.();
    const next = !nativePrefs.enabled;
    try { window.GameBridge?.setNotificationEnabled?.(next); } catch (_e) { /* ignore */ }
    actions.toast?.(next ? `Phone reminders ON (every ${nativePrefs.intervalHours}h)` : 'Phone reminders paused');
    renderNotificationsPage(container, ctx);
  });

  container.querySelectorAll('[data-ntf-hours]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const h = Number(btn.getAttribute('data-ntf-hours')) || 3;
      actions.onTap?.();
      try { window.GameBridge?.setNotificationIntervalHours?.(h); } catch (_e) { /* ignore */ }
      actions.toast?.(`Reminders set to every ${h} hours`);
      renderNotificationsPage(container, ctx);
    });
  });

  container.querySelector('#btn-ntf-test')?.addEventListener('click', async () => {
    actions.onTap?.();
    const ok = Boolean(window.GameBridge?.sendTestNotification?.());
    if (ok) {
      actions.toast?.('Heads-up notification sent! Check your status bar.');
      await renderNotificationsPage(container, ctx);
    } else {
      actions.toast?.('Enable notifications in Settings to receive alerts.');
    }
  });

  container.querySelectorAll('[data-ntf-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.getAttribute('data-ntf-filter') || 'all';
      actions.onTap?.();
      renderNotificationsPage(container, ctx);
    });
  });

  container.querySelectorAll('[data-ntf-mark]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-ntf-mark');
      if (!id) return;
      actions.onTap?.();
      await dbCache.markNotificationRead(id, true);
      renderNotificationsPage(container, ctx);
    });
  });

  container.querySelectorAll('[data-ntf-del]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-ntf-del');
      if (!id) return;
      actions.onTap?.();
      await dbCache.deleteNotification(id);
      actions.toast?.('Notification deleted');
      renderNotificationsPage(container, ctx);
    });
  });

  container.querySelectorAll('[data-ntf-open]').forEach((el) => {
    el.addEventListener('click', async () => {
      const id = el.getAttribute('data-ntf-open');
      const found = all.find((x) => x.id === id);
      if (!found) return;
      actions.onTap?.();
      if (!found.read) {
        await dbCache.markNotificationRead(found.id, true);
      }
      if (found.targetScreen === 'game-details' && found.targetModeId) {
        actions.openDetails?.(found.targetModeId);
      } else if (found.targetScreen && found.targetScreen !== 'notifications') {
        actions.openScreen?.(found.targetScreen);
      } else {
        renderNotificationsPage(container, ctx);
      }
    });
  });
}
