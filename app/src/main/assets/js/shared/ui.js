// Shared UI helpers for Game Master modular views.

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatRelativeTime(timestampMs) {
  const diffSec = Math.max(0, Math.floor((Date.now() - Number(timestampMs || 0)) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(timestampMs).toLocaleDateString();
}

export function formatDuration(seconds) {
  const sec = Math.max(0, Math.floor(Number(seconds) || 0));
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

export function isLowEndDevice() {
  try {
    const mem = Number(navigator.deviceMemory || 0);
    const cores = Number(navigator.hardwareConcurrency || 0);
    if (mem > 0 && mem <= 3) return true;
    if (cores > 0 && cores <= 4) return true;
  } catch (_err) {
    // ignore
  }
  return false;
}

export function renderCoverImgTag(mode, className = 'gm-cover-img', immediateUrl = null) {
  const alt = escapeHtml(`${mode.name} artwork`);
  const srcAttr = immediateUrl ? `src="${escapeHtml(immediateUrl)}"` : '';
  return `<img class="${escapeHtml(className)}" ${srcAttr} data-cover-mode="${escapeHtml(mode.id)}" alt="${alt}" loading="lazy" decoding="async" />`;
}
