import { AD_DEFAULTS } from '../config.js';

const AD_STATE_KEY = 'gm_rewarded_ad_state_v1';
const INTERSTITIAL_COUNTER_KEY = 'gm_interstitial_wins_v1';

function loadInterWins() {
  try {
    return Math.max(0, Math.floor(Number(localStorage.getItem(INTERSTITIAL_COUNTER_KEY) || 0) || 0));
  } catch (_e) {
    return 0;
  }
}

function saveInterWins(n) {
  try {
    localStorage.setItem(INTERSTITIAL_COUNTER_KEY, String(Math.max(0, Math.floor(n))));
  } catch (_e) {
    // Ignore storage issues safely
  }
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadAdState() {
  try {
    const raw = JSON.parse(localStorage.getItem(AD_STATE_KEY) || '{}');
    const today = todayKey();
    if (raw.day !== today) {
      return { day: today, counts: {}, lastShownAt: {}, claimedNonces: [] };
    }
    return {
      day: today,
      counts: raw.counts && typeof raw.counts === 'object' ? raw.counts : {},
      lastShownAt: raw.lastShownAt && typeof raw.lastShownAt === 'object' ? raw.lastShownAt : {},
      claimedNonces: Array.isArray(raw.claimedNonces) ? raw.claimedNonces.slice(-60) : [],
    };
  } catch (_err) {
    return { day: todayKey(), counts: {}, lastShownAt: {}, claimedNonces: [] };
  }
}

function saveAdState(st) {
  try {
    localStorage.setItem(AD_STATE_KEY, JSON.stringify(st));
  } catch (_err) {
    // Ignore storage quota issues safely
  }
}

function createMockBridge() {
  let activeOverlay = null;

  function setBannerMetrics(topPx, botPx) {
    document.documentElement.style.setProperty('--ad-top-h', `${topPx}px`);
    document.documentElement.style.setProperty('--ad-h', `${botPx}px`);
    window.dispatchEvent(
      new CustomEvent('gamebridge:banner', {
        detail: { top: topPx, bottom: botPx, height: botPx },
      })
    );
  }

  function removeOverlay() {
    if (activeOverlay && activeOverlay.parentNode) {
      activeOverlay.parentNode.removeChild(activeOverlay);
    }
    activeOverlay = null;
  }

  return {
    isNative: false,
    config: { ...AD_DEFAULTS },

    showBanner() {
      setBannerMetrics(0, 0);
    },

    hideBanner() {
      setBannerMetrics(0, 0);
    },

    setBannerPlacement(_mode) {
      setBannerMetrics(0, 0);
    },

    preloadRewarded() {
      // No-op in web preview
    },

    showInterstitial() {
      if (!this.config?.adsEnabled) return Promise.resolve();
      return new Promise((resolve) => {
        removeOverlay();
        const overlay = document.createElement('div');
        overlay.className = 'mock-ad-overlay';
        overlay.innerHTML = `
          <div class="mock-ad-card">
            <div class="mock-ad-badge">AD PREVIEW</div>
            <div class="mock-ad-title">Interstitial Ad</div>
            <div class="mock-ad-sub">Your game resumes right after this preview.</div>
            <button type="button" class="mock-ad-close" disabled>Close in 2s</button>
          </div>
        `;
        document.body.appendChild(overlay);
        activeOverlay = overlay;

        const btn = overlay.querySelector('.mock-ad-close');
        let sec = 2;
        const timer = window.setInterval(() => {
          sec -= 1;
          if (sec <= 0) {
            window.clearInterval(timer);
            btn.disabled = false;
            btn.textContent = 'Close Ad';
          } else {
            btn.textContent = `Close in ${sec}s`;
          }
        }, 1000);

        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          window.clearInterval(timer);
          removeOverlay();
          resolve();
        });
      });
    },

    showRewardedDetailed() {
      if (!this.config?.adsEnabled) {
        return Promise.resolve({ earned: false, status: 'unavailable' });
      }
      return new Promise((resolve) => {
        removeOverlay();
        const overlay = document.createElement('div');
        overlay.className = 'mock-ad-overlay';
        overlay.innerHTML = `
          <div class="mock-ad-card">
            <div class="mock-ad-badge">UNITY REWARDED PREVIEW</div>
            <div class="mock-ad-title">Watch to Earn Reward</div>
            <div class="mock-ad-sub">Complete countdown to confirm reward, or skip early (no reward).</div>
            <div class="mock-ad-countdown">3</div>
            <button type="button" class="mock-ad-close">Skip Ad (No Reward)</button>
          </div>
        `;
        document.body.appendChild(overlay);
        activeOverlay = overlay;

        const countEl = overlay.querySelector('.mock-ad-countdown');
        const btn = overlay.querySelector('.mock-ad-close');
        let sec = 3;
        let finished = false;

        const timer = window.setInterval(() => {
          sec -= 1;
          if (sec <= 0) {
            window.clearInterval(timer);
            finished = true;
            countEl.textContent = 'Reward Earned!';
            countEl.classList.add('ready');
            btn.textContent = 'Claim Reward';
            btn.classList.add('ready');
          } else {
            countEl.textContent = String(sec);
          }
        }, 1000);

        btn.addEventListener('click', () => {
          window.clearInterval(timer);
          removeOverlay();
          resolve({
            earned: finished,
            status: finished ? 'completed' : 'skipped',
          });
        });
      });
    },

    showRewarded() {
      return this.showRewardedDetailed().then((r) => Boolean(r && r.earned));
    },

    exitApp() {
      // Browser preview no-op
    },
  };
}

class BridgeManager {
  constructor() {
    if (!window.GameBridge) {
      window.GameBridge = createMockBridge();
    }
    this.winsSinceInterstitial = loadInterWins();
    this.lastInterstitialAt = 0;
    this.justWatchedRewarded = false;
    this.bannerPlacement = 'hidden';
    this.adInFlight = false;
    this.rewardedReady = !window.GameBridge?.isNative;
    this.adState = loadAdState();

    window.addEventListener('gamebridge:banner', (e) => {
      const top = Math.max(0, Number(e?.detail?.top) || 0);
      const bottom = Math.max(0, Number(e?.detail?.bottom ?? e?.detail?.height) || 0);
      document.documentElement.style.setProperty('--ad-top-h', `${top}px`);
      document.documentElement.style.setProperty('--ad-h', `${bottom}px`);
    });

    window.addEventListener('gamebridge:adstatus', (e) => {
      if (typeof e?.detail?.rewardedReady === 'boolean') {
        this.rewardedReady = e.detail.rewardedReady;
      }
    });
  }

  get bridge() {
    return window.GameBridge;
  }

  get config() {
    return this.bridge?.config || AD_DEFAULTS;
  }

  isAdsEnabled() {
    return this.config.adsEnabled !== false;
  }

  isRewardedReady() {
    if (!this.bridge?.isNative) return this.isAdsEnabled();
    return Boolean(this.rewardedReady);
  }

  refreshAdStateDay() {
    const today = todayKey();
    if (this.adState.day !== today) {
      this.adState = { day: today, counts: {}, lastShownAt: {}, claimedNonces: [] };
      saveAdState(this.adState);
    }
  }

  getDailyAdCount(offerId) {
    this.refreshAdStateDay();
    return Number(this.adState.counts[offerId] || 0);
  }

  getCooldownLeftSec(offerId, cooldownSec = 0) {
    if (!cooldownSec) return 0;
    const last = Number(this.adState.lastShownAt[offerId] || 0);
    if (!last) return 0;
    const left = Math.ceil((last + cooldownSec * 1000 - Date.now()) / 1000);
    return Math.max(0, left);
  }

  canOfferRewarded(offerId, { maxDaily = 0, cooldownSec = 0 } = {}) {
    if (!this.isAdsEnabled()) return { ok: false, reason: 'disabled' };
    if (maxDaily > 0 && this.getDailyAdCount(offerId) >= maxDaily) {
      return { ok: false, reason: 'daily_limit' };
    }
    const cd = this.getCooldownLeftSec(offerId, cooldownSec);
    if (cd > 0) return { ok: false, reason: 'cooldown', secondsLeft: cd };
    return { ok: true, reason: 'ready' };
  }

  recordRewardedClaim(offerId, nonce) {
    this.refreshAdStateDay();
    if (nonce && this.adState.claimedNonces.includes(nonce)) {
      return false; // Duplicate claim prevented
    }
    this.adState.counts[offerId] = (this.adState.counts[offerId] || 0) + 1;
    this.adState.lastShownAt[offerId] = Date.now();
    if (nonce) {
      this.adState.claimedNonces.push(nonce);
      if (this.adState.claimedNonces.length > 60) {
        this.adState.claimedNonces = this.adState.claimedNonces.slice(-60);
      }
    }
    saveAdState(this.adState);
    return true;
  }

  showBannerOnce() {
    this.setBannerPlacement('bottom');
  }

  setBannerVisible(show) {
    this.setBannerPlacement(show ? 'bottom' : 'hidden');
  }

  setBannerPlacement(mode) {
    if (!this.isAdsEnabled()) return;
    const normalized =
      mode === 'top' || mode === 'game_top' || mode === 'bottom' ? mode : 'hidden';
    if (this.bannerPlacement === normalized) return;
    this.bannerPlacement = normalized;
    try {
      if (typeof this.bridge.setBannerPlacement === 'function') {
        this.bridge.setBannerPlacement(normalized);
      } else if (normalized === 'hidden') {
        this.bridge.hideBanner();
      } else {
        this.bridge.showBanner();
      }
    } catch (_err) {
      // Ignore bridge errors safely
    }
  }

  preloadRewarded() {
    try {
      if (typeof this.bridge.preloadRewarded === 'function') {
        this.bridge.preloadRewarded();
      }
    } catch (_err) {
      // Ignore
    }
  }

  markRewardedWatched() {
    this.justWatchedRewarded = true;
  }

  resetWinRewardedFlag() {
    this.justWatchedRewarded = false;
  }

  async maybeShowInterstitialOnNext(completedLevel) {
    if (!this.isAdsEnabled()) return;

    const cfg = this.config;
    const firstLvl = Math.max(1, Number(cfg.firstInterstitialLevel ?? 1));
    const every = Math.max(1, Number(cfg.interstitialEvery ?? 5));
    const minGapMs = Math.max(0, Number(cfg.interstitialMinGapSec ?? 20)) * 1000;

    this.winsSinceInterstitial = Math.max(0, Number(this.winsSinceInterstitial) || 0) + 1;
    saveInterWins(this.winsSinceInterstitial);

    // Avoid firing interstitial immediately back-to-back after a rewarded video on the same screen;
    // keep the counter ready so the next level transition shows Inter_ad without losing count.
    if (this.justWatchedRewarded) {
      this.justWatchedRewarded = false;
      return;
    }

    if ((Number(completedLevel) || 1) < firstLvl) return;
    if (this.winsSinceInterstitial < every) return;

    const now = Date.now();
    if (this.lastInterstitialAt > 0 && now - this.lastInterstitialAt < minGapMs) {
      return;
    }

    this.winsSinceInterstitial = 0;
    saveInterWins(0);
    this.lastInterstitialAt = now;
    try {
      await Promise.race([
        Promise.resolve(this.bridge.showInterstitial()),
        new Promise((resolve) => window.setTimeout(resolve, 60000)),
      ]);
    } catch (_err) {
      // Always resolve safely so player proceeds to next level
    }
  }

  async showRewardedDetailed(offerId = 'generic') {
    if (!this.isAdsEnabled()) {
      return { earned: false, status: 'unavailable', nonce: null };
    }
    if (this.adInFlight) {
      return { earned: false, status: 'busy', nonce: null };
    }
    this.adInFlight = true;
    const nonce = `${offerId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      let res;
      if (typeof this.bridge.showRewardedDetailed === 'function') {
        res = await Promise.race([
          Promise.resolve(this.bridge.showRewardedDetailed()),
          new Promise((resolve) =>
            window.setTimeout(() => resolve({ earned: false, status: 'failed' }), 90000)
          ),
        ]);
      } else {
        const earned = await Promise.race([
          Promise.resolve(this.bridge.showRewarded()),
          new Promise((resolve) => window.setTimeout(() => resolve(false), 90000)),
        ]);
        res = { earned: Boolean(earned), status: earned ? 'completed' : 'skipped' };
      }

      const earned = Boolean(res && res.earned && res.status === 'completed');
      if (earned) {
        this.justWatchedRewarded = true;
      }
      return {
        earned,
        status: earned ? 'completed' : String(res?.status || 'failed'),
        nonce: earned ? nonce : null,
      };
    } catch (_err) {
      return { earned: false, status: 'failed', nonce: null };
    } finally {
      this.adInFlight = false;
      this.preloadRewarded();
    }
  }

  async showRewarded() {
    const res = await this.showRewardedDetailed('legacy');
    return Boolean(res.earned);
  }

  exitApp() {
    try {
      this.bridge.exitApp();
    } catch (_err) {
      // Ignore
    }
  }
}

export const adsBridge = new BridgeManager();
