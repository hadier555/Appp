// IndexedDB persistent storage & reusable asset cache for Game Master.
// Gracefully falls back to in-memory storage if IndexedDB is unavailable.

const DB_NAME = 'gamemaster_db_v1';
const DB_VERSION = 1;
const STORE_HISTORY = 'gameHistory';
const STORE_ASSETS = 'assetCache';
const STORE_SNAPSHOTS = 'gameSnapshots';

class DbCacheManager {
  constructor() {
    this.db = null;
    this.openPromise = null;
    this.memoryAssets = new Map();
    this.memoryHistory = [];
    this.memorySnapshots = new Map();
    this.maxHistoryItems = 60;
  }

  isSupported() {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  }

  async open() {
    if (this.db) return this.db;
    if (this.openPromise) return this.openPromise;
    if (!this.isSupported()) return null;

    this.openPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE_HISTORY)) {
            const hs = db.createObjectStore(STORE_HISTORY, { keyPath: 'id', autoIncrement: true });
            hs.createIndex('playedAt', 'playedAt', { unique: false });
            hs.createIndex('modeId', 'modeId', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_ASSETS)) {
            db.createObjectStore(STORE_ASSETS, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
            db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'key' });
          }
        };
        req.onsuccess = (ev) => {
          this.db = ev.target.result;
          this.db.onversionchange = () => {
            try { this.db.close(); } catch (_err) { /* ignore */ }
            this.db = null;
            this.openPromise = null;
          };
          resolve(this.db);
        };
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
    return this.openPromise;
  }

  // -------------------------
  // ASSET CACHE (WebP / data URLs / cover art)
  // -------------------------
  async getCachedAsset(key) {
    if (this.memoryAssets.has(key)) {
      return this.memoryAssets.get(key);
    }
    const db = await this.open();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_ASSETS, 'readonly');
        const req = tx.objectStore(STORE_ASSETS).get(key);
        req.onsuccess = () => {
          const val = req.result?.value ?? null;
          if (val && this.memoryAssets.size < 24) {
            this.memoryAssets.set(key, val);
          }
          resolve(val);
        };
        req.onerror = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
  }

  async setCachedAsset(key, value, version = 1) {
    if (!key || !value) return false;
    if (this.memoryAssets.size >= 24) {
      const oldestKey = this.memoryAssets.keys().next().value;
      if (oldestKey) this.memoryAssets.delete(oldestKey);
    }
    this.memoryAssets.set(key, value);

    const db = await this.open();
    if (!db) return true;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_ASSETS, 'readwrite');
        tx.objectStore(STORE_ASSETS).put({
          key,
          value,
          version,
          size: typeof value === 'string' ? value.length : 0,
          updatedAt: Date.now(),
        });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_err) {
        resolve(false);
      }
    });
  }

  async clearAssetCache() {
    this.memoryAssets.clear();
    const db = await this.open();
    if (!db) return true;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_ASSETS, 'readwrite');
        tx.objectStore(STORE_ASSETS).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_err) {
        resolve(false);
      }
    });
  }

  trimMemoryCache(maxEntries = 8) {
    while (this.memoryAssets.size > maxEntries) {
      const oldestKey = this.memoryAssets.keys().next().value;
      if (!oldestKey) break;
      this.memoryAssets.delete(oldestKey);
    }
  }

  // -------------------------
  // GAME HISTORY
  // -------------------------
  async addHistoryEntry(entry) {
    const clean = {
      modeId: String(entry?.modeId || 'classic'),
      level: Math.max(1, Number(entry?.level) || 1),
      result: entry?.result === 'win' ? 'win' : entry?.result === 'loss' ? 'loss' : 'played',
      score: Math.max(0, Math.floor(Number(entry?.score) || 0)),
      stars: Math.max(0, Math.min(3, Math.floor(Number(entry?.stars) || 0))),
      durationSec: Math.max(0, Math.floor(Number(entry?.durationSec) || 0)),
      playedAt: Date.now(),
    };
    this.memoryHistory.unshift(clean);
    if (this.memoryHistory.length > this.maxHistoryItems) {
      this.memoryHistory.length = this.maxHistoryItems;
    }

    const db = await this.open();
    if (!db) return clean;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_HISTORY, 'readwrite');
        const store = tx.objectStore(STORE_HISTORY);
        store.add(clean);
        // Prune older entries beyond maxHistoryItems
        const countReq = store.count();
        countReq.onsuccess = () => {
          const excess = (countReq.result || 0) - this.maxHistoryItems;
          if (excess > 0) {
            let removed = 0;
            const cursorReq = store.openCursor();
            cursorReq.onsuccess = (ev) => {
              const cursor = ev.target.result;
              if (cursor && removed < excess) {
                cursor.delete();
                removed += 1;
                cursor.continue();
              }
            };
          }
        };
        tx.oncomplete = () => resolve(clean);
        tx.onerror = () => resolve(clean);
      } catch (_err) {
        resolve(clean);
      }
    });
  }

  async getHistoryEntries(limit = 30) {
    const db = await this.open();
    if (!db) return this.memoryHistory.slice(0, limit);
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_HISTORY, 'readonly');
        const idx = tx.objectStore(STORE_HISTORY).index('playedAt');
        const out = [];
        const req = idx.openCursor(null, 'prev');
        req.onsuccess = (ev) => {
          const cursor = ev.target.result;
          if (cursor && out.length < limit) {
            out.push(cursor.value);
            cursor.continue();
          } else {
            resolve(out);
          }
        };
        req.onerror = () => resolve(this.memoryHistory.slice(0, limit));
      } catch (_err) {
        resolve(this.memoryHistory.slice(0, limit));
      }
    });
  }

  async clearHistory() {
    this.memoryHistory = [];
    const db = await this.open();
    if (!db) return true;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_HISTORY, 'readwrite');
        tx.objectStore(STORE_HISTORY).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_err) {
        resolve(false);
      }
    });
  }

  // -------------------------
  // LARGE GAME SNAPSHOTS
  // -------------------------
  async setSnapshot(key, data) {
    this.memorySnapshots.set(key, data);
    const db = await this.open();
    if (!db) return true;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
        tx.objectStore(STORE_SNAPSHOTS).put({ key, data, updatedAt: Date.now() });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_err) {
        resolve(false);
      }
    });
  }

  async getSnapshot(key) {
    if (this.memorySnapshots.has(key)) return this.memorySnapshots.get(key);
    const db = await this.open();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
        const req = tx.objectStore(STORE_SNAPSHOTS).get(key);
        req.onsuccess = () => resolve(req.result?.data ?? null);
        req.onerror = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
  }

  async getCacheStats() {
    let assetCount = this.memoryAssets.size;
    let approxBytes = 0;
    let historyCount = this.memoryHistory.length;

    for (const v of this.memoryAssets.values()) {
      approxBytes += typeof v === 'string' ? v.length : 0;
    }

    const db = await this.open();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction([STORE_ASSETS, STORE_HISTORY], 'readonly');
          const aReq = tx.objectStore(STORE_ASSETS).getAll();
          aReq.onsuccess = () => {
            const rows = aReq.result || [];
            assetCount = rows.length;
            approxBytes = rows.reduce((acc, r) => acc + (r.size || 0), 0);
          };
          const hReq = tx.objectStore(STORE_HISTORY).count();
          hReq.onsuccess = () => {
            historyCount = hReq.result || 0;
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (_err) {
          resolve();
        }
      });
    }

    return {
      assetCount,
      approxKb: Math.round(approxBytes / 1024),
      historyCount,
    };
  }
}

export const dbCache = new DbCacheManager();
