import { AD_DEFAULTS } from '../config.js';

function createMockBridge() {
  let bannerEl = null;
  let activeOverlay = null;

  function setBannerHeight(px) {
    document.documentElement.style.setProperty('--ad-h', `${px}px`);
    window.dispatchEvent(
      new CustomEvent('gamebridge:banner', { detail: { height: px } })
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
      setBannerHeight(0);
    },

    hideBanner() {
      if (bannerEl && bannerEl.parentNode) {
        bannerEl.parentNode.removeChild(bannerEl);
        bannerEl = null;
      }
      setBannerHeight(0);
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
            <div class="mock-ad-title">Test Interstitial Ad</div>
            <div class="mock-ad-sub">Your game will continue right after this ad.</div>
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

    showRewarded() {
      if (!this.config?.adsEnabled) return Promise.resolve(false);
      return new Promise((resolve) => {
        removeOverlay();
        const overlay = document.createElement('div');
        overlay.className = 'mock-ad-overlay';
        overlay.innerHTML = `
          <div class="mock-ad-card">
            <div class="mock-ad-badge">REWARDED AD</div>
            <div class="mock-ad-title">Test Rewarded Ad</div>
            <div class="mock-ad-sub">Watch until countdown ends to claim reward.</div>
            <div class="mock-ad-countdown">3</div>
            <button type="button" class="mock-ad-close">Close Early (No Reward)</button>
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
          resolve(finished);
        });
      });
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
    this.winsSinceInterstitial = 0;
    this.lastInterstitialAt = 0;
    this.justWatchedRewarded = false;
    this.bannerShown = false;

    window.addEventListener('gamebridge:banner', (e) => {
      const h = Math.max(0, Number(e?.detail?.height) || 0);
      document.documentElement.style.setProperty('--ad-h', `${h}px`);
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

  showBannerOnce() {
    this.setBannerVisible(true);
  }

  setBannerVisible(show) {
    if (!this.isAdsEnabled()) return;
    const shouldShow = Boolean(show);
    if (this.bannerShown === shouldShow) return;
    this.bannerShown = shouldShow;
    try {
      if (shouldShow) this.bridge.showBanner();
      else this.bridge.hideBanner();
    } catch (_err) {
      // Ignore bridge error safely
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
    const firstLvl = Number(cfg.firstInterstitialLevel ?? 3);
    const every = Math.max(1, Number(cfg.interstitialEvery ?? 3));
    const minGapMs = Math.max(0, Number(cfg.interstitialMinGapSec ?? 90)) * 1000;

    this.winsSinceInterstitial += 1;

    // Never show interstitial right after a rewarded ad
    if (this.justWatchedRewarded) {
      this.justWatchedRewarded = false;
      return;
    }

    if (completedLevel < firstLvl) return;
    if (this.winsSinceInterstitial < every) return;

    const now = Date.now();
    if (this.lastInterstitialAt > 0 && now - this.lastInterstitialAt < minGapMs) {
      return;
    }

    this.winsSinceInterstitial = 0;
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

  async showRewarded() {
    if (!this.isAdsEnabled()) return false;
    try {
      const earned = await Promise.race([
        Promise.resolve(this.bridge.showRewarded()),
        new Promise((resolve) => window.setTimeout(() => resolve(false), 90000)),
      ]);
      if (earned) {
        this.justWatchedRewarded = true;
      }
      return Boolean(earned);
    } catch (_err) {
      return false;
    }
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
