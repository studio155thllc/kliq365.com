/**
 * Kliq365 Cache Module
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 */

class Kliq365Cache {
  constructor(config) {
    this.config = config;
    this.cache = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      clears: 0
    };
    
    if (config.enabled) {
      this.startCleanupInterval();
    }

    console.log('[Kliq365 Cache] Initialized with TTL:', config.ttl);
  }

  generateKey(key) {
    return `kliq365:${key}`;
  }

  set(key, value, ttl) {
    if (!this.config.enabled) return false;

    const cacheKey = this.generateKey(key);
    const expiresAt = Date.now() + (ttl * 1000);

    this.cache.set(cacheKey, {
      value,
      expiresAt,
      createdAt: Date.now(),
      hits: 0
    });

    this.stats.sets++;
    return true;
  }

  get(key) {
    if (!this.config.enabled) return null;

    const cacheKey = this.generateKey(key);
    const item = this.cache.get(cacheKey);

    if (!item) {
      this.stats.misses++;
      return null;
    }

    if (Date.now() > item.expiresAt) {
      this.cache.delete(cacheKey);
      this.stats.misses++;
      return null;
    }

    item.hits++;
    item.lastAccessedAt = Date.now();
    this.stats.hits++;

    return item.value;
  }

  has(key) {
    const cacheKey = this.generateKey(key);
    const item = this.cache.get(cacheKey);

    if (!item) return false;
    if (Date.now() > item.expiresAt) {
      this.cache.delete(cacheKey);
      return false;
    }

    return true;
  }

  delete(key) {
    const cacheKey = this.generateKey(key);
    const deleted = this.cache.delete(cacheKey);
    
    if (deleted) {
      this.stats.deletes++;
    }

    return deleted;
  }

  clear() {
    this.cache.clear();
    this.stats.clears++;
    console.log('[Kliq365 Cache] Cache cleared');
  }

  clearPattern(pattern) {
    let count = 0;
    const regex = new RegExp(pattern);

    for (const [key] of this.cache) {
      if (regex.test(key)) {
        this.cache.delete(key);
        count++;
      }
    }

    console.log(`[Kliq365 Cache] Cleared ${count} items matching pattern: ${pattern}`);
    return count;
  }

  cleanup() {
    const now = Date.now();
    let expired = 0;

    for (const [key, item] of this.cache) {
      if (now > item.expiresAt) {
        this.cache.delete(key);
        expired++;
      }
    }

    if (expired > 0) {
      console.log(`[Kliq365 Cache] Cleaned up ${expired} expired items`);
    }

    return expired;
  }

  startCleanupInterval() {
    setInterval(() => {
      this.cleanup();
    }, 60000); // Run every minute

    console.log('[Kliq365 Cache] Cleanup interval started');
  }

  getStats() {
    const hitRate = this.stats.hits + this.stats.misses > 0
      ? (this.stats.hits / (this.stats.hits + this.stats.misses) * 100).toFixed(2)
      : 0;

    return {
      ...this.stats,
      size: this.cache.size,
      hitRate: `${hitRate}%`,
      enabled: this.config.enabled
    };
  }

  getSize() {
    return this.cache.size;
  }

  getAll() {
    const items = {};
    const now = Date.now();

    for (const [key, item] of this.cache) {
      if (now <= item.expiresAt) {
        items[key] = {
          value: item.value,
          expiresIn: Math.max(0, item.expiresAt - now),
          createdAt: item.createdAt,
          hits: item.hits,
          lastAccessedAt: item.lastAccessedAt
        };
      }
    }

    return items;
  }

  getItemInfo(key) {
    const cacheKey = this.generateKey(key);
    const item = this.cache.get(cacheKey);

    if (!item) return null;

    const now = Date.now();
    return {
      exists: true,
      expired: now > item.expiresAt,
      expiresIn: Math.max(0, item.expiresAt - now),
      createdAt: item.createdAt,
      age: now - item.createdAt,
      hits: item.hits,
      lastAccessedAt: item.lastAccessedAt
    };
  }
}

module.exports = Kliq365Cache;
